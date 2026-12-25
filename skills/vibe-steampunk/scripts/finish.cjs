// Composite the vent plume from projected 3D stack coordinates.
// Requires the PNG sequence, stack.json, Node.js, sharp, ffmpeg.
const fs=require('node:fs')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const sharp=require('sharp')
const stack=require('./stack.json')
process.chdir(__dirname)
const {min,max,round,floor,sin,cos,exp,abs}=Math
const width=1080,height=1080,raw={width,height,channels:3}
const noise=new Float32Array(256*256)
let seed=268
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
for(let n=0;n<noise.length;n++)noise[n]=random()*2-1
function p(x,y){return noise[(x&255)+256*(y&255)]}
function smooth(t){return t*t*(3-2*t)}
function clamp(t){return t>1?1:t<0?0:t}
function field(x,y){
 const a=floor(x),b=floor(y)
 const dx=smooth(x-a),dy=smooth(y-b)
 return (1-dy)*((1-dx)*p(a,b)+dx*p(a+1,b))+dy*((1-dx)*p(a,b+1)+dx*p(a+1,b+1))
}
function fractal(x,y){
 return .62*field(x,y)+.28*field(2.4*x+17,2.43*y)+.15*field(4.67*x,4.8*y)
}
function plume(data,i){
 const [cx,cy,h]=stack[i]
 const t=i/30,drift=.28+.12*sin(2*t)
 for(let y=max(0,floor(cy-1.85*h));y<min(height,cy);y++){
  const v=(cy-y)/h,Y=v*3.8-5.2*t
  const bend=drift*v*v+.063*v*sin(7*v-6*t)
  const radius=.058+.142*v
  const cutoff=smooth(clamp(1-v/1.85))*smooth(clamp(v/.085))
  const pulse=.395+.075*cos(5.38*t-3.84*v)
  const base=cx+h*bend
  for(let x=max(0,floor(base-4*radius*h));x<min(width,base+4*radius*h);x++){
   const u=(x-base)/h
   const f=fractal(u*4+4.2,Y*.72)
   const g=fractal(u*6+12-1.53*f,Y+.51*f)
   const z=u/radius+(.43+1.66*v)*g
   const r=fractal(z*2+6*f+42,1.24*Y+2.63*g)
   const detail=clamp(.66+.52*f+.44*r+.14*g)
   const fog=pulse*cutoff*(.28*exp(-.44*z*z)+.88*exp(-z*z)*detail)
   const k=(y*width+x)*3
   data[k]=round(data[k]*(1-fog)+fog*228)
   data[k+1]=round(data[k+1]*(1-fog)+fog*227)
   data[k+2]=round(data[k+2]*(1-fog)+fog*215)
  }
 }
}
const lens=new Float32Array(width*height)
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 let r2=((x-540)**2+(y-547)**2)/(540*540)
 lens[x+y*width]=1.018-.086*r2**1.53
}
function grade(data){
 for(let n=0,j=0;n<lens.length;n++,j+=3){
   const v=lens[n]
   const dark=clamp(1-(data[j]*.25+data[j+1]*.65+data[j+2]*.1)/100)
   data[j]=min(255,round(data[j]*v))
   data[j+1]=min(255,round(data[j+1]*v+dark*1.15))
   data[j+2]=min(255,round(data[j+2]*v+dark*2.2))
 }
}
async function prepare(i){
 const filename='frames/f'+String(i+1).padStart(4,'0')+'.png'
 const {data,info}=await sharp(filename).removeAlpha().raw().toBuffer({resolveWithObject:true})
 if(info.width!==width||info.height!==height||info.channels!==3)throw Error('Incorrect dimensions: '+filename)
 plume(data,i)
 grade(data)
 return data
}
async function main(){
 if(stack.length!==300)throw Error('Expected 300 tracking samples')
 const pilot=process.argv[2]==='pilot',count=pilot?32:300; if(!pilot && process.argv[2]!=='run'){
   for(let i of [7,22,43,61]){
     let img=sharp(await prepare(i),{raw})
     if(i===7)await img.clone().resize(810).png().toFile('proof.png')
     await img.extract({left:126,top:0,width:480,height:330}).png().toFile('wisp'+i+'.png')
   }
   return
 }
 if(!fs.existsSync('frames/f'+String(count).padStart(4,'0')+'.png'))throw Error('Render must finish before encode')
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-video_size','1080x1080','-framerate','30','-i','-','-vf','format=yuv444p,atadenoise=0a=.036:0b=.071:1a=.021:1b=.05:2a=.021:2b=.05:s=5,format=yuv420p','-an','-c:v','libx264','-threads','6','-crf','14','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',pilot?'pilot.mp4':'clip.mp4'],{windowsHide:true,stdio:['pipe','inherit','inherit']})
 const done=once(ff,'close')
 for(let i=0;i<count;i+=4)for(const frame of await Promise.all([0,1,2,3].map(n=>prepare(i+n))))if(!ff.stdin.write(frame))await once(ff.stdin,'drain')
 ff.stdin.end()
 if((await done)[0])throw Error('FFmpeg failed')
}
main().catch(e=>{console.error(e);process.exitCode=1})
