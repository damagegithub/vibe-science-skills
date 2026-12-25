// Preservation of paper microtexture after OptiX denoising.
const sharp=require('sharp')
const {once}=require('node:events')
const {spawn}=require('node:child_process')
const fs=require('node:fs')
process.chdir(__dirname)
const w=1080, count=w*w, paper=new Float32Array(count)
let seed=1471
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
for(let i=0;i<count;i++)paper[i]=(rand()+rand()+rand()-1.5)*10
for(let i=0;i<68000;i++){
 const u=rand()*6.283185, dx=Math.cos(u),dy=Math.sin(u), x=rand()*w,y=rand()*w,len=2+rand()*11,value=rand()<.5?8:-8
 for(let j=0;j<len;j++){
  const px=Math.round(x+j*dx),py=Math.round(y+j*dy+.7*Math.sin(j*.58))
  if(px>=0&&py>=0&&px<w&&py<w)paper[py*w+px]+=value*Math.sin(Math.PI*j/len)
 }
}
const raw={width:w,height:w,channels:3}
async function prepare(f){
 let {data,info}=await sharp('frames/'+f).removeAlpha().raw().toBuffer({resolveWithObject:true})
 if(info.width!==w||info.height!==w||info.channels!==3)throw new Error('Source frame dimensions')
 for(let n=0,k=0;n<count;n++){
   const v=paper[n]
   for(let j=0;j<3;j++,k++)data[k]=Math.min(255,Math.max(0,Math.round(data[k]+v)))
 }
 return data
}
async function main(){
 if(process.argv[2]==='test')return sharp(await prepare('f0034.png'),{raw}).png().toFile('texture.png')
 const files=Array.from({length:120},(_,i)=>'f'+String(i+1).padStart(4,'0')+'.png')
 if(!files.every(f=>fs.existsSync('frames/'+f)))throw Error('Missing 12 fps source frames')
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-framerate','12','-video_size','1080x1080','-pix_fmt','rgb24','-i','-','-vf','fps=30','-an','-c:v','libx264','-crf','14','-preset','veryfast','-threads','5','-pix_fmt','yuv420p','-movflags','+faststart','clip.mp4'],{windowsHide:true,stdio:['pipe','inherit','inherit']})
 const done=once(ff,'close')
 for(let f of files)if(!ff.stdin.write(await prepare(f)))await once(ff.stdin,'drain')
 ff.stdin.end();if((await done)[0])throw Error('FFmpeg failed')
}
main().catch(e=>{console.error(e);process.exitCode=1})
