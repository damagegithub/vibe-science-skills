// Sand table, top view. Pressure strokes accumulate in a persistent density field.
const sharp=require('sharp'),fs=require('fs'),{spawn}=require('child_process'),{once}=require('events')
process.chdir(__dirname)
const {sin,cos,PI,sqrt,abs,min,max,floor,ceil,round,exp,hypot}=Math,W=1080,N=W*W
const clip=t=>min(1,max(0,t)),mix=(a,b,u)=>a+(b-a)*u,ease=t=>clip(t)**2*(3-2*clip(t)),ramp=(t,a,b)=>ease((t-a)/(b-a))
const rng=s=>()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
const random=rng(872),grain=new Float32Array(N),sand=new Float32Array(N),glass=new Float32Array(N),edge=new Float32Array(N),warp=new Int8Array(N),pal=Buffer.alloc(3*256),tray=Buffer.alloc(3*N)
const colors=[[0,255,250,220],[.12,255,221,146],[.25,255,183,79],[.47,177,86,26],[.69,93,40,14],[.91,39,16,8],[1,18,9,7]]
for(let i=0;i<256;i++){
 let k=1,t=i/255;while(t>colors[k][0])k++
 const l=colors[k-1],h=colors[k],a=(t-l[0])/(h[0]-l[0])
 for(let j=0;j<3;j++)pal[i*3+j]=round(mix(l[j+1],h[j+1],a))
}
const poses=[]
async function init(){
 for(let j=0;j<=12;j++){
    const src='poses/h'+j+'.png'
    const data=await sharp(src).ensureAlpha().raw().toBuffer()
    const shadow=await sharp(src).extractChannel(3).blur(9).raw().toBuffer()
    poses.push({data,shadow})
 }
 for(let y=0,i=0;y<W;y++)for(let x=0;x<W;x++,i++){
    const d=hypot(x-550,y-467)/681
    const g=random()+random()+random()-1.5
    const n=sin(y*.044+.076*x+3*sin(x*.017))+sin(x*.18-y*.21)+cos(y*.53+sin(.02*x)*5)
    grain[i]=g*.293+.013*n
    warp[i]=round(3.6*g+sin(.031*x+y*.046)+sin(y*.08))
    glass[i]=.102*d*d+.011*n+.015*cos(y*.027+x*.011)
    sand[i]=.633+.026*sin(.029*y+.005*x)+.015*cos(.13*x+.033*y)+.014*n
    const dx=max(0,abs(x-540)-472),dy=max(0,abs(y-540)-472)
    const dist=41-hypot(dx,dy)
    edge[i]=dist
    if(dist<0){
      const j=i*3
      let v=26+10*sin(.72*dist+sin(.03*(x+y)))+9*g+14*cos(.28*dist)
      if(dist>-4)v=15
      if(dist<-6&&dist>-9)v=89+24*g
      if(dist<-22)v=9
      tray[j]=v;tray[j+1]=v*.55;tray[j+2]=v*.286
    }else if(dist<30)sand[i]+= .28*(1-dist/30)
 }
}
function dune(x){return x<552?788-260*clip((x-50)/502)**1.36:528+.636*(x-552)}
function far(x){return 413-46*cos(.008*x-1)+27*sin(.015*x-2)}
const strokes=[]
const add=(start,end,kind,fn)=>strokes.push({start,end,kind,fn})
const gl=t=>.34*t+.66*ease(t)
add(5,39,'sky',u=>{const x=-350+1540*gl(u);return [x,158+28*cos(x*.006),-.18-.16*sin(u*PI),0]})
add(40,67,'far',u=>{const x=1190-1430*gl(u);return [x,far(x)-138,-.49+.24*u,0]})
add(77,109,'sun',u=>{let a=-.64*PI+u*PI*5.85,d=91*(1-clip((u-.35)/.65));return [726+d*cos(a),235+d*sin(a),-.45+.15*cos(a),1]})
add(120,165,'ridge',u=>{const x=29+1013*gl(u);return [x,dune(x),-.51+.48*u,1]})
add(170,197,'rake',u=>{let x=1021-1020*gl(u);return [x,853-40*sin(x*.008)-28*cos(x*.003),-1.07+.33*u,0]})
add(205,234,'wind',u=>{let x=63+535*gl(u);return [x,540-120*gl(u)-55*sin(u*PI),-.58+.21*u,1]})
add(234,241,'wind',u=>[598-63*u,420-40*u,-.37,1])
add(244,250,'wind',u=>[598-65*u,420+32*u,-.37,1])
add(250,273,'drift',u=>[533+690*ease(u),452+302*ease(u)-23*sin(PI*u),-.37-.35*u,1-u*.81])
function pose(f){
  let prev={end:0,fn:()=>[-590,250,-.28,0]}
  for(let s of strokes){
    if(f<s.start){
      const q=(f-prev.end)/(s.start-prev.end),u=ease(q)
      const p=prev.fn(1),v=s.fn(0)
      return [...p.map((x,j)=>mix(x,v[j],u)-(j===1?45*sin(PI*q):0)),sin(q*PI)]
    }
    if(f<=s.end)return [...s.fn((f-s.start)/(s.end-s.start)),0]
    prev=s
  }
  return [1600,1210,0,0,1]
}
// A moving palm carries a rim of denser grains, with ridges at each finger.
function sweep(x,y,s){
 const l=round(x),r=l
 for(let X=l;X<=r;X++){
   let center=s==='sky'?y+117:far(X)-56
   for(let Y=0;Y<670;Y++){
     const xx=round(X+(s==="sky"?1:-1)*(48-abs(Y-center)*.21+7*sin(Y*.07)))
     if(xx<0||xx>=W)continue
     let i=Y*W+xx,h=Y-center+3*sin(Y*.12+X*.04)
     if(s==='sky'){
       let f=1-ramp(abs(h),145,235),bands=.018*cos(h*.153+X*.021)+.009*sin(h*.648)
       const val=.27+.06*sin(.01*X)-.097*exp(-((X-711)**2)/51000)+bands
       sand[i]=mix(sand[i],val,f)+.06*exp(-(((abs(h)-207)/21)**2))
     }else{
       let s1=far(xx)-32-44*cos(.0069*xx),s2=far(xx)+31,mid=Y-s2
       const q=.032*cos(.17*h+sin(.015*X))
       if(Y<s1)sand[i]=mix(sand[i],.24+q*.48,ramp(Y,s1-137,s1-5))-.075*exp(-(((Y-s1+3)/4)**2))
       else if(mid<0)sand[i]=.362+q*.56-.18*exp(-(((mid+6)/5)**2))
       else sand[i]=mix(.51+.04*sin(mid*.148),sand[i],ramp(mid,11,106))+.18*exp(-((mid/9)**2))
     }
   }
 }
}
function gouge(x,y,r,depth,rim,ratio=1){
  let w=r*1.56
  for(let Y=max(0,floor(y-w*ratio));Y<=min(1079,ceil(y+w*ratio));Y++){
    const dy=(Y-y)/ratio
    for(let X=max(0,floor(x-w));X<=min(1079,ceil(x+w));X++){
       const i=Y*W+X,q=hypot(X-x,dy)/r
       if(q>1.55)continue
       const c=1-ramp(q,.56,1.16)
       sand[i]=max(0,mix(sand[i],min(sand[i],depth+.064*q*q),c)) + rim*max(0,1-abs(q-1.21)*4)
       sand[i]=min(1,sand[i])
    }
  }
}
function stroke(f){
 for(let s of strokes){
   if(f<s.start||f>s.end)continue
   const v=(f-s.start)/(s.end-s.start),v0=clip((f-1-s.start)/(s.end-s.start))
   const [x0,y0]=s.fn(v0),[x1,y1]=s.fn(v)
   const steps=max(1,ceil(hypot(x1-x0,y1-y0)/(s.kind==='sun'?2.3:.89)))
   for(let i=0;i<=steps;i++){
     const u=mix(v0,v,i/steps),[x,y,a]=s.fn(u),k=s.kind
     if(k==='sky'||k==='far'){
        if(x>-72&&x<1152)sweep(x,y,k)
     }else if(k==='sun')gouge(x,y,29,.003,.002)
     else if(k==='ridge'){
       const X=round(x)
       if(X<1||X>1079)continue
       for(let Y=max(5,floor(y-15));Y<=min(1079,y+305);Y++){
          const t=Y-y,idx=Y*W+X,p=clip(t/270)
          let q=.15+.46*p+.038*sin(t*.184+x*.011)+.021*sin(t*.57)
          const crest=552+23*sin(t*.018)-.3*t
          if(X>crest)q=.81+.06*sin(t*.062+X*.047)+.04*cos(.174*t)
          sand[idx]=mix(sand[idx],q,ramp(t,-14,12)*(1-ramp(t,153,292)))
       }
       gouge(x,y,14+4*sin(u*pi),.02,.023)
     }else if(k==='rake'){
       const points=[[0,0],[67,-17],[144,14],[200,72]]
       for(let j=0;j<4;j++){
         const [dx,dy]=points[j]
         gouge(x+dx*cos(a)-dy*sin(a),y+dx*sin(a)+dy*cos(a),[13,12,9,7][j],.24+.068*j,.019)
       }
     }else if(k==='wind')gouge(x,y,10+3*sin(u*pi),.018,.019)
   }
 }
}
const pi=PI
function hand(buf,f,p){
 const [x,y,a,k,l]=p,j=round(k*12),{data,shadow}=poses[j]
 const scale=1+.083*l,ca=cos(a)/scale,sa=sin(a)/scale,ay=92+172-sqrt(167**2-(46+51*j/12)**2)+11,ax=264
 const off=4+l*22
 for(let Y=max(0,floor(y-313));Y<W;Y++){
    let sx=ax+(Y-y)*sa-x*ca,sy=ay+(Y-y)*ca+x*sa
    for(let X=0;X<W;X++,sx+=ca,sy-=sa){
       if(sx<0||sx>=575||sy<0||sy>=1559)continue
       let idx=(sy|0)*576+(sx|0),q=idx*4,ii=(Y*W+X)*3
       let v=data[q+3]/255,s=shadow[idx-round(off)*577]||0
       if(s+v===0)continue
       let mult=(1-.38*(s/255))*(1-v)
       buf[ii]=data[q]*v+buf[ii]*mult;buf[ii+1]=data[q+1]*v+buf[ii+1]*mult;buf[ii+2]=data[q+2]*v+buf[ii+2]*mult
    }
 }
}
function frame(f){
 stroke(f)
 let buf=Buffer.allocUnsafe(3*N),p=pose(f),m=ramp(f,217,288)
 for(let Y=0,i=0;Y<W;Y++)for(let X=0;X<W;X++,i++){
   let k=3*i
   if(edge[i]<=0){buf[k]=tray[k];buf[k+1]=tray[k+1];buf[k+2]=tray[k+2];continue}
   let sx=X-round(114*m*ramp(Y,471,525)*(1-ramp(Y,661,788))*ramp(X,58,401)*(1-ramp(X,728,975)))
   let idx=Y*W+sx+warp[i]+W*warp[i-27],d=sand[idx],g=grain[i]
   let v=d+glass[i]+g*(.37+1.23*sqrt(d*(1-d)))+.24*(1-ramp(edge[i],0,24))

   let j=round(clip(v)*255)*3
   buf[k]=pal[j];buf[k+1]=pal[j+1];buf[k+2]=pal[j+2]
 }
 function dot(x,y,r,v){
   const j=round(clip(v)*255)*3
   for(let Y=floor(y-r);Y<=ceil(y+r);Y++)for(let X=floor(x-r);X<=ceil(x+r);X++){
     if(X<32||X>1048||Y<32||Y>1048||(X-x)**2+(Y-y)**2>r*r)continue
     let k=3*(Y*W+X);buf[k]=pal[j];buf[k+1]=pal[j+1];buf[k+2]=pal[j+2]
   }
 }
 if(f>199){
    const R=rng(803),n=3800*ramp(f,208,245)
    for(let j=0;j<n;j++){
       let u=(R()+(f-201)*(.009+.008*R()))%1,x=108+u*697
       let h=dune(x),shift=114*m*ramp(x,58,401)*(1-ramp(x,728,975)); for(let a=0;a<4;a++)shift=114*m*ramp(x+shift,58,401)*(1-ramp(x+shift,728,975))*(1-ramp(h,661,788))
       let a=(u*(4+4*R())+R())%1,y=h-(x<=552?4*a*(1-a)*(18+R()**3*86):R()*8)
       dot(x+shift,y,.75+1.7*R()**4,x>552?.04:.97*R())
    }
 }
 if(f<274)hand(buf,f,p)
 return buf
}
async function main(){
 await init()
 const raw={width:W,height:W,channels:3},test=process.argv[2]==='test'
 if(test){
    for(let j=0;j<300;j++){
      if([1,19,34,54,87,116,137,159,181,215,252,292].includes(j))await sharp(frame(j),{raw}).resize(350).toFile('p'+j+'.png')
      else stroke(j)
    }
    return
 }
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1080','-r','30','-i','-','-an','-c:v','libx264','-crf','15','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart','clip.mp4'],{windowsHide:true,stdio:['pipe','inherit','inherit']})
 const done=once(ff,'close')
 for(let j=0;j<300;j++)if(!ff.stdin.write(frame(j)))await once(ff.stdin,'drain')
 ff.stdin.end();if((await done)[0])throw Error('encode')
}
main().catch(e=>{console.error(e);process.exitCode=1})
