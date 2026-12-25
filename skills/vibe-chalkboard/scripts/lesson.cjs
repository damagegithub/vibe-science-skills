// Hand-built chalk animation. Geometry lives in board coordinates. The camera and chalk are separate.
const assert=require('node:assert'), sharp=require('sharp'),{spawn}=require('node:child_process'),{once}=require('node:events')
process.chdir(__dirname)
const {max,min,round,floor,cos,sin,PI,hypot}=Math
const N=1080,L=N*N,FPS=30,U=82,X=564,Y=455
const P='#ff7760',B='#44e8fc',W='#fffce0',G='#ffdd53'
const rng=(s)=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
const clamp=x=>min(1,max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x)),sm=(t,a,b)=>smooth((t-a)/(b-a)),mix=(x,y,t)=>x+(y-x)*t
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const group=(x,y,a,g,sz=1,o=1)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${sz})" opacity="${o}">${g}</g>`
const path=(d,c,w=5,o=1,fill='none',ex='')=>`<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" opacity="${o}" ${ex}/>`
const dot=(x,y,r,c,opacity=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${opacity}"/>`
const svg=(s,n=N)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`)
let board,grit=new Float32Array(L),speck=new Float32Array(L),light=new Float32Array(L)
async function buildBoard(){
  let rnd=rng(19904)
  let b='<defs><radialGradient id="b" cx="40%" cy="23%" r="75%"><stop stop-color="#23544d"/><stop offset="0.58" stop-color="#173936"/><stop offset="1" stop-color="#081c20"/></radialGradient></defs><rect width="1080" height="1080" fill="url(#b)"/>'
  for(let i=0;i<170;i++){
    let x=rnd()*1400-480,y=rnd()*1450-220,u=280+590*rnd(),v=rnd()*360-180,w=rnd()*180-50
    let pale=rnd()<.58?'#b2c7a9':'#001619',d=`M${x} ${y}q${u*.4} ${v} ${u} ${w}`
    b+=path(d,pale,16+52*rnd(),.028)
    if(i<94)for(let j=0;j<15;j++)b+=group(0,rnd()*38-19,0,path(d,pale,rnd()*1.6+.3,.013+.032*rnd()))
  }
  b+=seq(4300,i=>dot(rnd()*N,rnd()*N,.15+rnd()**4*2.1,W,.01+rnd()*.18))
  // Faint erased compass construction under the triangle.
  b+=group(X,Y,0,'<circle cx="0" cy="0" r="205" fill="none" stroke="'+W+'" stroke-width="1.68" stroke-dasharray="12 8"/>'+path("M-232 0H232M0 -242V242M-12 -12L12 12M-12 12L12 -12",W,1.6),1,.135)
  board=await sharp(svg(b)).removeAlpha().raw().toBuffer()
  for(let i=0;i<L;i++){
    const x=i%N,y=floor(i/N),r=((x-488)/725)**2+((y-480)/814)**2
    light[i]=1.1-.28*r; speck[i]=(rnd()+rnd()-1)*20
    let q=speck[i]+1.6*sin(y*.4+x*.1)+2*cos(x*.8+y*.2)+1.7*sin(x*.11+y*.04)
    for(let k=0;k<3;k++)board[3*i+k]=max(2,(board[3*i+k]+q)*light[i])
    let p=rnd()
    grit[i]=p<.048?.10+rnd()*.13:Math.min(1,.61+.51*rnd()+speck[i]*.007)
    rnd();rnd() // preserve deterministic grain across revisions

  }
}
const ABC=[[X,Y-U*2.5],[X-U*2.4,Y-U*.7],[X,Y+U*2.5]]
const add=(a,b,s=1)=>[a[0]+s*b[0],a[1]+s*b[1]],lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]
let sq=[{a:ABC[0],u:[-.8,.6],v:[-.6,-.8],n:3,c:P},{a:ABC[1],u:[.6,.8],v:[-.8,.6],n:4,c:B},{a:ABC[0],u:[1,0],v:[0,1],n:5,c:G}]
for(let q of sq){
  q.xy=(x,y)=>add(add(q.a,q.u,U*x),q.v,U*y)
  assert(Math.abs(hypot(...q.u)-1)<1e-7&&Math.abs(hypot(...q.v)-1)<1e-7&&Math.abs(q.u[0]*q.v[0]+q.u[1]*q.v[1])<1e-7)
}
for(let k=0;k<2;k++)assert(hypot(...add(sq[k].xy(sq[k].n,0),ABC[k+1],-1))<1e-5)
const tiles=[]
for(let i=0;i<2;i++){
  let n=sq[i].n
  for(let k=0;k<n*n;k++){
    const x=k%n,y=floor(k/n)
    let gx=i===0?2-x:k<6?4-k%2:4-(k-6)%5, gy=i===0?2-y:k<6?floor(k/2):3+floor((k-6)/5)
    tiles.push({a:sq[i].xy(x+.5,y+.5),b:sq[2].xy(gx+.5,gy+.5),shade:sq[i].c,r:i?-36.87:53.13,
      enter:i?2.86+.028*k:2.25+.046*k,launch:i?4.50+.056*k:3.73+.056*k})
  }
}
assert.equal(new Set(tiles.map(o=>o.b.join('/'))).size,25)
const penCache=new Map()
async function makePen(col){
 let rnd=rng(19)
 const shape='M10 73L16 75L23 65L31 66L42 57L57 56L319 53Q343 53 348 81Q351 106 327 113L53 111L47 107L37 109L33 101L17 98L13 91L7 87Z'
 let art=`<svg xmlns="http://www.w3.org/2000/svg" width="394" height="208" viewBox="0 0 394 208">
 <defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${col}"/><stop offset=".20" stop-color="#fff9e9"/><stop offset=".43" stop-color="${col}"/><stop offset=".72" stop-color="${col}"/><stop offset="1" stop-color="#40392e"/></linearGradient><clipPath id="clip"><path d="${shape}"/></clipPath></defs>`
 art+=path(shape,'none',0,1,'url(#c)')+'<g clip-path="url(#clip)">'
 art+=path('M23 68L312 63L344 71L48 85Z','none',0,.43,col)
 for(let j=0;j<2300;j++){
   let x=rnd()*360,y=51+rnd()*66
   art+=path(`M${x} ${y}h${rnd()**5*4+.32}`,rnd()>.4?'#fffde7':'#513828',.4+rnd()*1.5,rnd()*.34)
 }
 art+=path('M6 88L23 65L50 57L31 85L17 96Z','none',0,.74,W)+path('M5 87L30 85L44 99L40 112L11 98Z','none',0,.6,col)
 art+=path('M31 84L42 78L47 68M8 87L22 92M44 101L56 110M88 55L92 59L102 62',W,2,.66)
 art+=path('M24 89L37 100M49 59L43 70M23 79L32 76L28 68M310 62L303 75L287 82','#44352c',1,.36)
 art+=seq(75,i=>dot(rnd()*62+8,61+rnd()*44,rnd()*1.8+.2,W,.65))
 art+='</g><ellipse cx="326" cy="83" rx="16" ry="29" fill="'+col+'"/><ellipse cx="326" cy="83" rx="16" ry="29" fill="#27312d" opacity=".24"/></svg>'
 let raw=await sharp(Buffer.from(art)).ensureAlpha().raw().toBuffer()
 penCache.set(col,raw)
}
function overlayPen(out,pose){
 let [x,y,col,angle,alpha]=pose,src=penCache.get(col)
 let co=cos(angle),si=sin(angle)
 const scale=.251
 const dx=co*328*scale,dy=si*328*scale
 const x0=max(0,floor(min(x,x+dx)-92*scale)),y0=max(0,floor(min(y,y+dy)-96*scale))
 const x1=min(1080,round(max(x,x+dx)+110*scale)),y1=min(1080,round(max(y,y+dy)+118*scale))
 for(let yy=y0;yy<y1;yy++)for(let xx=x0;xx<x1;xx++){
  let u=((xx-x)*co+(yy-y)*si)/scale,v=(-(xx-x)*si+(yy-y)*co)/scale
  let j=3*(xx+yy*N),ao=clamp(u/280),distance=(v-9-ao*42)**2+min(0,u)**2+max(0,u-345)**2
  let shadow=.73*alpha*max(0,1-distance/(1600+ao*6000))**2
  if(shadow>0){out[j]*=1-shadow;out[j+1]*=1-shadow;out[j+2]*=1-shadow}
  let sx=round(u)+8,sy=round(v)+84
  if(sx<0||sx>=394||sy<0||sy>=208)continue
  let a=4*(sy*394+sx),opacity=src[a+3]*alpha/255
  if(!opacity)continue
  for(let k=0;k<3;k++)out[j+k]+=opacity*(src[a+k]-out[j+k])
 }
}
const motifs=[]
for(let n=0;n<25;n++){
 const rnd=rng(n+410),col=n<9?P:B
 let m=path('M-35 -34L35 -35L35 34L-35 35Z','none',0,.39,col)
 m+=seq(8,i=>{
   let k=i*8-29
   return path(`M${k-1+rnd()*3} ${31-rnd()*3}l${rnd()*4-1} ${-62+rnd()*5}`,col,10+rnd()*3,.48+rnd()*.28)
 })
 m+=seq(22,i=>{
   let k=rnd()*61-30
   return path(`M${k} ${30-rnd()*16}l${rnd()*4-2} ${-47+rnd()*11}`,i%3?W:'#17474a',.6+rnd()*1.6,.12+rnd()*.18)
 })
 motifs.push(m)
}




// Original pen paths in local units. Each row is one uninterrupted hand gesture.
// Pairs start the nib, subsequent sextets are cubic control points and the endpoint.
const letters={
 '1':[[1,17,7,14,16,10,25,0,26,2,14,48,16,58],[0,58,6,56,26,55,30,56]],
 '2':[[0,13,12,-7,45,-1,31,19,25,29,6,43,-3,53,-7,58,-6,59,0,57,14,51,26,61,36,52]],
 '3':[[0,10,8,3,38,-6,36,3,34,10,23,15,12,25,10,28,12,28,17,26,54,11,31,61,5,58,-3,58,-5,52,-4,49]],
 '4':[[31,1,23,13,5,26,0,36,-5,43,19,37,42,35],[33,4,28,16,23,41,20,58]],
 '5':[[11,4,8,11,6,18,3,26,1,30,3,30,6,27,33,5,45,42,17,55,4,61,-3,56,-3,49],[10,4,16,1,33,5,42,-2]],
 '6':[[35,-1,18,4,5,21,1,43,-2,60,18,62,27,49,42,27,15,16,2,40]],
 '9':[[33,10,34,-10,-2,3,1,24,4,38,27,29,33,11,35,-1,35,22,26,38,20,52,10,57,3,59]],
 '+':[[0,28,5,28,30,26,40,25],[22,8,21,17,16,44,17,49]],
 '=':[[1,21,6,20,28,17,42,18],[0,39,11,37,30,37,40,36]],
}
const actions=[],marks=[]
let order=0
function addStroke(pts,start,end,c,w,manual=true,pressure=true){
 const steps=[0]
 for(let i=1;i<pts.length;i++)steps.push(steps[i-1]+hypot(...add(pts[i],pts[i-1],-1)))
 const length=steps.at(-1),seed=++order
 for(let l=0,j=1;l<=length+.45;l+=.56){
   while(steps[j]<l&&j<pts.length-1)j++
   const [x,y]=lerp(pts[j-1],pts[j],clamp((l-steps[j-1])/(steps[j]-steps[j-1]||1)))
   const s=clamp(l/length),p=pressure?(.82+.11*sin(s*11+seed)+.14*sin(s*7)+.21*Math.exp(-s*21)-.49*s**11):1
   const r=w*.5*p*(1+.096*sin(l*.26+seed)+.036*cos(l*.84))
   const time=start+(end-start)*(.64*s+.36*(.5-Math.asin(1-2*s)/PI))
   marks.push({x:x+.53*sin(l*.078+seed)+.18*cos(l*.89),y:y+.4*sin(l*.135+seed)+.32*cos(l*.37),r,time,c,manual})
 }
 if(manual)actions.push({start,end,pts,steps,length,c})
}
function draw(data,x,y,size,a,b,c,w){
 const id=order+1
 for(let j=0;j<data.length;j++){
   const d=data[j],pts=[]
   let u=d[0],v=d[1]
   for(let i=2;i<d.length;i+=6){
     for(let k=0;k<=36;k++){
       let t=k/36,h=1-t
       let px=u*h**3+3*d[i]*h*h*t+3*d[i+2]*h*t*t+d[i+4]*t**3
       let py=v*h**3+3*d[i+1]*h*h*t+3*d[i+3]*h*t*t+d[i+5]*t**3
       pts.push([x+size*(px+.025*sin(id)*py+sin(py*.08+id)*.72),y+size*(py-.054*px+.64*cos(id+px*.1))])
     }
     u=d[i+4];v=d[i+5]
   }
   const split=data.length===1?b:a+(b-a)*(.57)
   addStroke(pts,j?split+1.7:a,j?b:split,c,w||size*8.1)
 }
}
function num(d,...args){draw(letters[d],...args)}
// Write one side, lift, then label it. Extending the grids is a separate construction.
const [a,m,b]=ABC
addStroke([a,m],-1,8,P,9,true,false)
num(3,459,354,1.05,11,21,P)
addStroke([m,b],24,33,B,9,true,false)
num(4,484,492,1.04,36,47,B)
addStroke([b,a],50,59,G,9,true,false)
num(5,507,409,1.02,62,73,G)
const corner=[sq[0].xy(2.58,0),sq[1].xy(.42,0)]
addStroke([corner[0],add(corner[0],sq[1].u,.42*U),corner[1]],29,34,W,5,false,false)
for(let j=0;j<3;j++){
 const {n,c,xy}=sq[j],t=56+8*j
 for(let k=0;k<=n;k++){
   let w=k===0||k===n?6:2.9
   if(j<2||k)addStroke([xy(k,0),xy(k,n)],t+k,t+k+14,c,w,false,false)
   if(j===2||k)addStroke([xy(0,k),xy(n,k)],t+3+k,t+17+k,c,w,false,false)
 }
}
num(9,108,147,1.91,77,90,P)
num(1,76,762,1.42,94,104,B)
num(6,144,758,1.44,106,118,B)
num(2,717,94,1.92,167,179,G)
num(5,824,90,1.98,181,195,G)
num(3,161,907,1.86,199,210,P)
num(2,254,882,1.02,212,218,P)
num('+',353,890,1.88,220,228,W)
num(4,490,889,1.93,230,242,B)
num(2,587,855,1.02,244,250,B)
num('=',658,889,1.79,252,260,W)
num(5,789,890,1.92,262,274,G)
num(2,892,856,1.05,276,282,G)
addStroke([[762,1020],[830,1015],[962,1012]],284,287,G,6)
marks.sort((a,b)=>a.time-b.time)
const sprites=[]
async function prepareTiles(){
 for(let i=0;i<25;i++)sprites.push(await sharp(svg(group(40,40,0,motifs[i]),80)).ensureAlpha().raw().toBuffer())
}
const colors={}
for(let col of [P,W,B,G])colors[col]=col.slice(1).match(/../g).map(s=>parseInt(s,16))
const rand=rng(2965)
let next=0
function paint(f){
 while(next<marks.length&&marks[next].time<=f){
   let {x,y,r,c}=marks[next++],col=colors[c],range=r+1.25
   for(let yy=floor(y-range);yy<=y+range;yy++)for(let xx=floor(x-range);xx<=x+range;xx++){
     let i=yy*N+xx,d=(xx-x)**2+(yy-y)**2
     if(d>range*range)continue
     let a=clamp((r+rand()*1.7-.77-Math.sqrt(d))*.91)*grit[i]
     if(a<=0)continue
     let k=3*i
     for(let j=0;j<3;j++)board[k+j]=max(board[k+j],col[j]*a)
   }
   if(rand()<.68){
     let k=3*(round(y+(rand()-.5)*r*5)*N+round(x+(rand()-.5)*r*5))
     for(let j=0;j<3;j++)board[k+j]=max(board[k+j],col[j]*rand()*.84)
   }
 }
}
function paste(out,i,t){
 const o=tiles[i],enter=sm(t,o.enter,o.enter+.16),u=sm(t,o.launch,o.launch+.75)
 if(enter<=0)return
 const pos=lerp(o.a,o.b,u),h=4*u*(1-u)
 pos[1]-=h*(i<9?75:89)
 let sz=enter*(1-.17*h),a=o.r*(1-u)*PI/180,co=cos(a)/sz,si=sin(a)/sz
 let src=sprites[i]
 const x0=round(pos[0])-56,x1=x0+112,y0=round(pos[1])-54,y1=y0+116
 for(let yy=y0;yy<y1;yy++)for(let xx=x0;xx<x1;xx++){
   let x=xx-pos[0],y=yy-pos[1],u=x*co+y*si,v=-x*si+y*co
   let px=round(u)+40,py=round(v)+40,i=yy*N+xx,k=i*3
   if(h>.03&&Math.abs(u-h*5)<37&&Math.abs(v-h*10)<37){
     let fade=1-.56*h;out[k]*=fade;out[k+1]*=fade;out[k+2]*=fade
   }
   if(px<0||px>=80||py<0||py>=80)continue
   let j=(py*80+px)*4,m=src[j+3]/255*grit[i]
   if(m<=.01)continue
   for(let q=0;q<3;q++)out[k+q]+=m*(src[j+q]-out[k+q])
 }
}
function position(f){
 let prev=null
 for(const s of actions){
   if(f>=s.start&&f<=s.end){
     let t=(f-s.start)/(s.end-s.start),lo=0,hi=1
     for(let j=0;j<12;j++){
       let x=(lo+hi)/2
       if(.64*x+.36*(.5-Math.asin(1-2*x)/PI)<t)lo=x;else hi=x
     }
     let d=s.length*(lo+hi)/2,j=1
     while(s.steps[j]<d&&j<s.pts.length-1)j++
     const p=lerp(s.pts[j-1],s.pts[j],(d-s.steps[j-1])/(s.steps[j]-s.steps[j-1]||1))
     return [...p,s.c,1,true]
   }
   if(f<s.start){
     if(!prev)return null
     let gap=s.start-prev.end,p=(f-prev.end)/gap
     if(gap<=4){
       let [x,y]=lerp(prev.pts.at(-1),s.pts[0],smooth(p))
       return [x+8*sin(p*PI),y-14*sin(p*PI),p<.5?prev.c:s.c,1-.7*sin(p*PI),false]
     }
     if(s.start-f<4){let u=(s.start-f)/4;return [s.pts[0][0]+22*u,s.pts[0][1]-35*u,s.c,1-u,false]}
     break
   }
   prev=s
 }
 if(!prev||f-prev.end>4)return null
 let u=(f-prev.end)/4,p=prev.pts.at(-1)
 return [p[0]+24*u,p[1]-27*u,prev.c,1-u,false]
}
function dust(out,f){
 for(let j=0;j<15;j++){
   const pose=position(f-j)
   if(!pose||!pose[4])continue
   const rnd=rng(4598+(f-j)*999)
   for(let p=0;p<14;p++){
     let x=round(pose[0]+(rnd()-.5)*(10+2.8*j)),y=round(pose[1]+j*j*.11+rnd()*j*1.6)
     let a=(1-j/15)*rnd()*.8,col=colors[p%4?pose[2]:W]
     for(let k=0;k<(p<4?4:1);k++){
       let n=3*((y+(k>>1))*N+x+k%2)
       for(let c=0;c<3;c++)out[n+c]+=a*(col[c]-out[n+c])
     }
   }
 }
}
async function frame(f){
 paint(f)
 let out=Buffer.from(board)
 for(let i=0;i<25;i++)paste(out,i,f/FPS)
 dust(out,f)
 const zoom=1+.68*(1-sm(f,27,85))+.45*(1-sm(f,5,39)),width=round(N/zoom),left=round((N-width)*.409),top=round((N-width)*(.098+.21*sm(f,10,38)))
 if(width<N)out=await sharp(out,{raw:{width:N,height:N,channels:3}}).extract({left,top,width,height:width}).resize(N,N).raw().toBuffer()
 const pen=position(f)
 if(pen){
   let [x,y,c,opacity]=pen
   overlayPen(out,[(x-left)*N/width,(y-top)*N/width,c,-.63+.16*sin(f*.197)+.48*(1-sm(f,8,18)),opacity])
 }
 return out
}





// Validate continuity and nib contact numerically on the sampled output timeline.
for(let i=1;i<actions.length;i++)assert(actions[i].start>actions[i-1].end)
let maxGap=0,contacts=0
for(let f=0;f<300;f++){
 const pen=position(f)
 if(!pen||!pen[4])continue
 contacts++
 const last=marks.findLast(q=>q.manual&&q.time<=f&&q.c===pen[2])
 assert(last)
 maxGap=max(maxGap,hypot(last.x-pen[0],last.y-pen[1]))
}
assert(maxGap<2)
console.log({contacts,maxGap})



async function main(){
 await Promise.all([buildBoard(),prepareTiles(),...[B,G,P,W].map(makePen)])
 if(process.argv[2]!=='render'){
  const rows=[11,17,35,57,83,108,156,194,215,234,274,298]
  for(let i of rows)await sharp(await frame(i),{raw:{width:N,height:N,channels:3}}).resize(495).png().toFile('f'+i+'.png')
  return
 }
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-video_size','1080x1080','-framerate','30','-i','pipe:0','-an','-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-crf','15','-movflags','+faststart','clip.mp4'],{stdio:['pipe','inherit','inherit'],windowsHide:true})
 const done=once(ff,'close')
 for(let i=0;i<300;i+=1){
   let group=[await frame(i)]
   for(let g of group)if(!ff.stdin.write(g))await once(ff.stdin,'drain')
   if(i%30===0)console.log(i)
 }
 ff.stdin.end();assert.equal((await done)[0],0)
}
main().catch(e=>{console.error(e);process.exitCode=1})
