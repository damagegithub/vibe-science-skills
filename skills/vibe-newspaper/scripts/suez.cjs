// Marseille to Bombay. Original copperplate illustration and an annotated chart.
// node suez.cjs preview | render
const sharp=require('sharp'),{once}=require('node:events'),{spawn}=require('node:child_process')
const {sin,cos,abs}=Math,K='#142528',P='#f2e5c4',I='#fff5d9',V='#bb2819',O='#b47c40',S='#695c47'
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
const svg=(w,h,body)=>`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`
const gp=(x,y,body,s=1,a=0,o=1)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})" opacity="${o}">${body}</g>`
const path=(d,c=K,w=1,f='none',more='')=>`<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}" ${more}/>`
const b=(x,y,w,h,f=K)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`
const ell=(x,y,rx,ry,f=K,st='none',w=0)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${st}" stroke-width="${w}"/>`
const txt=(x,y,content,sz,col=K,font='STZhongsong',sw=0,ls=0,wt=700)=>`<text x="${x}" y="${y}" font-size="${sz}" text-anchor="middle" font-family="${font}" font-weight="${wt}" fill="${col}" stroke="${col}" stroke-width="${sw}" letter-spacing="${ls}">${content}</text>`
function rough(w,h,j,seed=17){
 const r=rng(seed),N=Math.ceil(w/6),M=Math.ceil(h/7)
 return 'M'+seq(N,i=>(-w/2+i*w/N).toFixed(1)+' '+Math.round(-h/2+r()*j)+' ')+seq(M,i=>Math.round(w/2-r()*j)+' '+(-h/2+i*h/M).toFixed(1)+' ')+seq(N,i=>(w/2-i*w/N).toFixed(1)+' '+Math.round(h/2-r()*j)+' ')+seq(M,i=>Math.round(-w/2+r()*j)+' '+(h/2-i*h/M).toFixed(1)+' ')+'Z'
}
const E=(t,a,c)=>{let r=Math.min(1,Math.max(0,(t-a)/(c-a)));return r*r*(3-2*r)}
const land=(t,a,c)=>{let r=E(t,a,c);return r+1.35*r*r*(1-r)}
function veneer(w,h,f,seed=47){
 let d=rough(w,h,9,seed)
 return gp(10,18,path(d,'none',0,K),1,0,.2)+gp(5,9,path(d,'none',0,K),1,0,.34)+path(d,I,3,f)
}
function stamp(content,sz){
 const l=sz*content.length+48
 return b(-l/2,-sz*.71,l,sz*1.42,V)+b(-l/2+6,-sz*.71+6,l-12,3,I)+b(-l/2+6,sz*.71-9,l-12,3,I)+txt(0,sz*.342,content,sz,I,'STZhongsong',2.7)
}
const fs=require('fs'),sea='#92b6b3',cream='#e9dbb6',blue='#345457'
const geo=JSON.parse(fs.readFileSync(__dirname+'/ne_50m_land.geojson','utf8'))
const xy=([lng,lat])=>[257+lng*9.75,568-lat*9.75]
const paths=geo.features.flatMap(({geometry:g})=>g.type==='Polygon'?[g.coordinates]:g.coordinates).map(r=>r[0]).filter(r=>r.some(([x,y])=>x>-38&&x<96&&y>-57&&y<71))
// Coastlines are drawn at the scale of the overview. The routes are schematic.
const cape=[[5.34,43.28],[4,42],[2.4,40.4],[.4,38.2],[-2.6,36.4],[-5.7,35.97],[-8.3,35],[-16,32],[-20.5,26],[-19,19],[-19.3,14],[-17.8,8],[-13,1],[-3,-11],[8,-26],[13,-33],[17,-35.7],[22,-36.8],[29,-36],[43,-30],[50,-24],[56,-15],[64,2],[70,14.5],[72.8,18.93]]
const suez=[[5.34,43.28],[6.3,41.5],[8.4,38.1],[10.3,37.7],[11.4,37.36],[12.65,36.6],[13.5,35.8],[15.2,35.3],[21,34],[30.3,33.2],[32.31,31.27],[32.35,30.84],[32.29,30.58],[32.57,30.33],[32.57,29.94],[32.65,29.6],[33.05,28.9],[33.4,28.21],[33.91,27.65],[35.7,25.4],[37.6,22.2],[39.1,19],[41.36,15.52],[42.7,13.54],[43.33,12.63],[44.55,12.27],[48,12.6],[55,14.01],[66,16.6],[72.8,18.93]]
function onLand([x,y]){
 for(const r of paths){
  let inside=false
  for(let i=1;i<r.length;i++){
   let [a,c]=r[i-1],[b,d]=r[i]
   if((c>y)!=(d>y)&&x<(b-a)*(y-c)/(d-c)+a)inside=!inside
  }
  if(inside)return true
 }
 return false
}
function audit(){
 for(let route of [cape,suez]){
  for(let j=1;j<route.length;j++){
   let [x,y]=route[j-1],[X,Y]=route[j]
   let n=Math.ceil(Math.hypot(X-x,Y-y)*18)
   for(let i=0;i<=n;i++){
    let q=[x+i*(X-x)/n,y+i*(Y-y)/n]
    if(onLand(q)){console.log('Land intersect',j,q);break}
   }
  }
 }
}
if(process.argv[2]==='audit'){audit(); process.exit(0)}

const defs=`<defs>
<pattern width="6" height="6" id="etch" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">${b(0,0,2,6,K)}</pattern>
<pattern width="7" height="7" id="dots" patternUnits="userSpaceOnUse" patternTransform="rotate(33)">${ell(3,3,1.4,1.4,K)}</pattern>
<pattern width="5" height="5" id="water" patternUnits="userSpaceOnUse">${b(0,0,5,1.1,'#6b918e')}</pattern>
<pattern width="15" height="15" id="ground" patternUnits="userSpaceOnUse">${ell(4,5,.8,.8,'#95855e')+ell(9,12,.9,.9,'#95855e')}</pattern>
</defs>`
function mast(h,w,flag){
 let s=b(-4,-h,8,h)+b(-1,-h,2,h,P)
 s+=path('M0 -'+(h-28)+'L-152 -15 M0 -'+(h-69)+'L183 -20',K,2)
 s+=seq(7,i=>path('M0 -'+(h*.74)+'L'+(-53+i*17)+' -2',K,1.7))
 s+=seq(18,i=>b(-2-i*2.5,-h*.74+i*h*.04,5+i*4.8,1.7))
 if(flag)s+=path('M0 -'+h+'q-21 -12 -40 2t-60 3q37 31 59 15t41 5Z',K,2,V)
 for(let i=0;i<3;i++){
 const W=w*(.54+i*.22),H=h*(.16+i*.012)
 let d=`M${-W/2} 0h${W}q-24 ${H*.5} 7 ${H}Q0 ${H*.55} ${-W/2+10} ${H}q-22 ${-H*.4} -10 ${-H}Z`
 s+=gp(0,-h*(.83-i*.192),path(d,K,3,I)+b(-W*.62,-3,W*1.23,4)+seq(11,j=>path(`M${-W*.47+W*.09*j} 4q-7 ${H*.46} 7 ${H*.74}`,K,j<3?2.7:1))+path(`M${-W/2+9} ${H-5}Q0 ${H*.51} ${W/2} ${H-5}`,K,4))
 }
 return s
}
function steamer(t){
 let ship=''
 for(let j=0;j<2;j++){
  let x=-67+j*109
  // Smoke expands and disperses downwind.
  for(let i=0;i<22;i++){
   let f=((i+t*10)%22)/22
   ship+=gp(x-f*404,-226-103*f+16*sin(f*13+j),ell(0,0,28+68*f,19+41*f,'url(#dots)')+ell(-14,2,32+44*f,14+25*f,K),1,-14,(1-f)*.87)
  }
  ship+=gp(x,-8,b(-26,-223,52,218)+b(-22,-187,44,157,V)+b(-22,-187,44,157,'url(#etch)')+b(-18,-183,6,155,P)+b(-31,-226,62,8)+b(-31,-204,62,4,P),1,-7)
 }
 ship+=gp(-272,0,mast(320,145,true))+gp(205,0,mast(414,195,true))
 ship+=path('M-418 -30L-272 -276Q-7 -116 202 -359L464 -94 M-274 -226 Q68 -57 204 -290 M212 -317L449 -74',K,2.6)
 ship+=path('M233 -264L421 -91L308 -102Z',K,3,I)+path('M256 -239L414 -95L317 -106Z',K,1,'url(#etch)')
 ship+=path('M266 -34L471 -97',K,7)
 ship+=b(-330,-54,550,61,K)+b(-328,-49,546,35,I)+b(-191,-97,336,43,K)+b(-189,-91,331,33,P)+b(-210,-100,372,7)
 ship+=seq(29,i=>b(-321+i*18,-47,11,24))+seq(17,i=>b(-183+i*19,-90,13,28))
 ship+=seq(4,i=>gp(-247+i*133,-18,path('M-60 -18H48Q35 10 -42 1Z',K,3,I)+path('M-54 -14H40M-51 -8H34',K,2.8)))
 ship+=path('M-443 -29Q-132 -5 429 -60L362 58Q51 90 -354 63Z',K,4,K)
 ship+=seq(8,i=>path(`M${-429+i*8} ${-21+i*10}Q-73 ${-5+i*14} ${414-i*5} ${-48+i*13}`,i===0||i===3?P:blue,i===3?4:1.6))
 ship+=seq(38,i=>ell(-375+19.9*i,15-i*i*.023,4.3,4.3,P))
 ship+=path('M-368 54Q8 74 371 35L361 57Q21 92 -348 63Z',K,3,V)
 ship+=gp(339,-16,ell(0,0,10,10,'none',P,4)+path('M0 10v25m-15 -14q16 25 31 -1',P,4))
 return ship
}
function waves(t){
 let r=rng(2399)
 let s=b(-80,0,1240,220,sea)+b(-80,0,1240,220,'url(#water)')
 s+=seq(200,i=>{
 let x=r()*1260-80,y=r()*188-7,w=15+94*r()
 return gp(x+34*sin(i+t*2),y+6*sin(i+t*4),path(`M0 0q${w*.35} -11 ${w} 0q${w*.6} 5 ${w*1.4} -7`,i%4?K:I,1+r()*4))
 })
 s+=seq(80,i=>gp(805+168*r()+t*18,2-65*r()+9*sin(i+t*5),ell(0,0,r()*15+1,r()*4+1,I),1,25))
 return s
}
function front(t){
 let s=b(-180,-180,1440,1420,P)
 s+=b(44,55,992,5)+b(44,130,992,4)+b(44,139,992,1.8)
 s+=txt(538,108,'THE   MARITIME   GAZETTE',46,K,'Georgia',1,4)
 s+=txt(540,255,'苏伊士运河通航',115,K,'STZhongsong',4,4)+b(44,283,992,3)
 s+=txt(540,354,'如何改写欧亚航线？',64,K,'STZhongsong',2)
 s+=ell(531,662,271,271,V)+ell(531,662,260,260,'none',P,2)+ell(531,662,249,249,'url(#dots)')
 s+=seq(8,i=>gp(59+i*131+24*sin(t),412+26*(i%4),path('M-23 0q19 -3 24 12q11 -13 24 -13',K,3),.5+(i%4)*.23))
 s+=gp(486+39*t,816+5*sin(5*t),steamer(t),1.07,1.4*sin(4*t))
 s+=gp(0,872,waves(t))+b(0,1009,1080,3)
 let punch=land(t,.41,.76)
 s+=gp(783,455,stamp('1869年11月17日',40),1+(1-punch)*1.1,-9,E(t,.42,.63))
 return s
}

let chart=''
async function prepare(){
 const spec=paths.map(r=>'M'+r.map(xy).map(([x,y])=>x.toFixed(2)+' '+y.toFixed(2)).join(' ')+'Z').join('')
 let s=b(-60,-60,1200,1200,sea)+b(-60,-60,1200,1200,'url(#water)')
 for(let w of [25,18,11,5])s+=path(spec,w===5?blue:'#729691',w)+path(spec,'#a7c2b8',w-1.6)
 s+=path(spec,K,1.9,cream)+path(spec,'none',0,'url(#ground)')
 s+=gp(0,0,seq(16,i=>b(xy([(i-4)*10,0])[0],-75,1,1250,K)+b(-80,xy([0,(i-7)*10])[1],1240,1,K)),1,0,.16)
 const data=await sharp(Buffer.from(svg(2400,2400,defs+gp(120,120,s,2)))).jpeg({quality:93}).toBuffer()
 chart='<image x="-60" y="-60" width="1200" height="1200" xlink:href="data:image/jpeg;base64,'+data.toString("base64")+'"/>'
}
function rose(){
 let s=ell(0,0,67,67,'none',K,2.5)+ell(0,0,59,59,'none',K,1.8)
 s+=seq(72,i=>gp(0,0,b(-.7,-66,1.4,4+i%2*6),1,i*5))
 s+=seq(8,i=>gp(0,0,path('M-13 -13L0 -97L13 -13Z',K,2,I)+path('M0 -97L13 -13L0 0Z',K,1,i===0?V:K),i%2?.5:1,i*45))
 return s+ell(0,0,8,8,P,K,3)+txt(0,-104,'N',29,K,'Georgia')
}
function label(x,y,name,sz,col=K,angle=0,o=1){
 return gp(x,y,txt(0,sz*.34,name,sz,I,'STZhongsong',sz*.21)+txt(0,sz*.34,name,sz,col,'STZhongsong',sz*.024),1,angle,o)
}
function track(points,f,color,zoom,dashed=false){
 if(f<=0)return ''
 const pts=points.map(xy),L=(q,i)=>i>0?Math.hypot(q[0]-pts[i-1][0],q[1]-pts[i-1][1]):0
 let remain=pts.map(L).reduce((x,y)=>x+y)*f
 let d='M'+pts[0].join(' '),end=pts[0]
 for(let i=1;i<pts.length;i++){
  let q=pts[i],p=pts[i-1],l=L(q,i),a=Math.min(1,remain/l)
  end=[p[0]+(q[0]-p[0])*a,p[1]+(q[1]-p[1])*a]
  d+='L'+end.join(' ')
  remain-=l
  if(remain<=0)break
 }
 let s=path(d,I,(dashed?12:14)/zoom)+path(d,color,(dashed?7:9)/zoom,'none',dashed?'stroke-dasharray="'+16/zoom+' '+13/zoom+'"':'')
 if(f<1)s+=gp(...end,ell(0,0,20,20,'none',color,3)+ell(0,0,12,12,color,I,3),1/zoom)
 return s
}
function atlas(t){
 let focus=E(t,4.85,5.99)-E(t,7.18,8.44),z=1+2.55*focus
 let dx=540-32*focus
 const xform=([x,y])=>[dx+(x-540)*z-34*focus,540+(y-(540-241*focus))*z]
 const [x0,y0]=xform([0,0])
 let old=E(t,2.36,4.54),now=.36*E(t,5,6.13)+.055*E(t,6.13,6.84)+.585*E(t,6.84,8.6)
 let s=chart+track(cape,old,K,z,true)+track(suez,now,V,z)
 for(let key of [0,cape.length-1])s+=gp(...xy(cape[key]),ell(0,0,13,13,I,K,4)+ell(0,0,7,7,V),1/z)
 s=gp(x0,y0,s,z)
 function tag(lng,lat,name,sz,col=K,angle=0,o=1,x=0,y=0){
  let [a,c]=xform(xy([lng,lat]))
  s+=label(a+x,c+y,name,sz,col,angle,o)
 }
 tag(5.34,43.28,'马赛',47,K,0,1,-108,14)
 tag(72.8,18.93,'孟买',47,K,0,1,0,-53)
 tag(13,9,'非  洲',59,S,0,.78*(1-E(focus,.34,.59)))
 tag(69,-12,'印度洋',43,blue,-14,.9)
 tag(25,44,'欧  洲',32,S,0,.8*(1-E(t,4.75,5.1)))
 tag(18.45,-34.35,'好望角',43,K,0,E(t,3.15,3.7),-135,-3)
 tag(22,35.8,'地中海',42,blue,7,E(focus,.88,1))
 tag(38,20.9,'红海',42,blue,53,focus,85,0)
 const [sx,sy]=xform(xy([32.4,30.5]))
 const mark=E(t,5.63,6.11)
 if(mark){
  const lift=Math.min(112,sy-160)
  s+=gp(sx,sy,ell(0,0,21+focus*25,21+focus*25,'none',V,4)+ell(0,0,6,6,V),1,0,mark)
  s+=gp(sx,sy,path('M24 -20L80 '+(-lift+32)+'H300',V,3.4)+label(193,-lift,'苏伊士运河',46,V),1,0,mark)
 }
 s+=gp(...xform([130,803]),rose(),.94,0,1-focus)
 if(t>=8.1)s+=gp(852+35*(t-8.1),930+5*sin(t*4),steamer(t),.31,-5,E(t,8.1,8.52))
 let headline=t<5?'旧航线绕过好望角':t<7.43?'运河连通地中海与红海':'新航线不必绕行非洲南端'
 let w=t<5?622:t<7.43?756:898
 let slip=E(t,4.79,5)-E(t,5,5.23)+E(t,7.22,7.43)-E(t,7.43,7.67)
 s+=gp(540,63-153*slip,veneer(w,106,t<5?K:V)+txt(0,20,headline,59,P,'STZhongsong',1.7),1,-1.3)
 s+=b(0,1008,1080,72,P)+b(0,1008,1080,5)+b(0,1018,1080,1.8)+txt(540,1059,'马赛至孟买    •    航线示意    •    1869',32,K,'STZhongsong',.6,3)
 return s
}
function frame(n){
 const t=n/30
 let s=t<2.14?gp(540,540,gp(-540,-540,front(t)),1.036+.027*sin(t*2),-1.2+1.1*t):atlas(t)
 if(t>1.85&&t<2.46){
  const x=1730-3460*E(t,1.85,2.46)
  s+=gp(x,540,b(-915,-860,1800,1720,P)+b(-915,-860,130,1720,'url(#etch)')+b(-759,-860,4,1720)+b(802,-860,6,1720)+b(824,-860,1,1720)+gp(0,0,txt(0,48,'1869',165,K,'Georgia',3,12)+b(-360,-138,720,6)+b(-360,93,720,6)+txt(0,165,'PORT  SAID     •     SUEZ',44,V,'Georgia',1,4)),1,17)
 }
 return svg(1080,1080,defs+s)
}
const N=1080*1080
let seed=3721
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const raster=new Int8Array(N)
for(let y=0,i=0;y<1080;y++){
 const fiber=rand()*2
 for(let x=0;x<1080;x++,i++){
  let shade=-(Math.pow((x-540)/540,6)+Math.pow((y-540)/540,6))*12
  raster[i]=(rand()+rand()-1)*18+shade+fiber+2*Math.cos(y*.09+x*.05)+2*Math.sin(x*.014+y*.002)+(rand()<.004?-rand()*47:0)
 }
}
async function render(n){
 let data=await sharp(Buffer.from(frame(n))).removeAlpha().raw().toBuffer()
 let bytes=new Uint8ClampedArray(data.buffer,data.byteOffset,data.length)
 for(let i=0,k=0;i<N;i++){
  let grain=raster[i]+raster[(i+Math.floor(n/3)*13531)%N]*.24
  bytes[k]+=grain;k++;bytes[k]+=grain;k++;bytes[k]+=grain;k++
 }
 return data
}
async function run(){
 await prepare()
 if(process.argv[2]!=='render'){
   for(let n of [36,134,197,278])await sharp(await render(n),{raw:{width:1080,height:1080,channels:3}}).resize(540).png().toFile('check'+n+'.png')
   return
 }
 let ff=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pixel_format','rgb24','-video_size','1080x1080','-framerate','30','-i','-','-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','clip.mp4'],{windowsHide:true,stdio:['pipe','inherit','inherit']})
 let done=once(ff,'exit')
 for(let n=0;n<300;n+=3){
  for(const data of await Promise.all([0,1,2].map(k=>render(n+k))))if(!ff.stdin.write(data))await once(ff.stdin,'drain')
 }
 ff.stdin.end();if((await done)[0]!==0)throw Error('ffmpeg failure')
}
run().catch(e=>{console.error(e);process.exitCode=1})
