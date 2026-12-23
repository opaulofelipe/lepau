// Projeção ortográfica do globo. A textura vetorial é gerada uma única vez a partir de Natural Earth.
import {readFile} from './engine.js';
const DEG=Math.PI/180,wrap=a=>((a+540)%360)-180,limit=(x,a,b)=>Math.max(a,Math.min(b,x));
const W=2880,H=W/2;
let texture;
export function atlas(){
  if(!texture)texture=readFile('assets/terra.json').then(raw=>{
    const land=JSON.parse(raw);
    const c=document.createElement('canvas');c.width=W;c.height=H;
    const x=c.getContext('2d',{willReadFrequently:true});
    x.fillStyle='#3169b5';x.fillRect(0,0,W,H);
    x.lineWidth=1.7;x.lineJoin='round';x.strokeStyle='#35736c';
    for(const ring of land){
      x.beginPath();
      for(const [lon,lat] of ring)x.lineTo((lon+180)*W/360,(90-lat)*H/180);
      x.closePath();x.fillStyle='#a7d992';x.fill();x.stroke();
    }
    for(let a=0;a<360;a+=15){
      x.fillStyle=a%90?'#e2faff35':'#e2faff80';
      x.fillRect(a*W/360,0,1.6,H);
      if(a<180)x.fillRect(0,a*H/180,W,1.6);
    }
    return {c,pixels:new Uint32Array(x.getImageData(0,0,W,H).data.buffer)};
  }).catch(e=>{texture=null;throw e});
  return texture;
}
export function invert(x,y,center){
  const d=x*x+y*y;
  if(d>1)return null;
  const z=Math.sqrt(1-d),a=center.lat*DEG,si=Math.sin(a),co=Math.cos(a);
  return {lat:Math.asin(limit(si*z+co*y,-1,1))/DEG,lng:wrap(center.lng+Math.atan2(x,co*z-si*y)/DEG)};
}
export function project(p,center){
  const a=p.lat*DEG,b=(p.lng-center.lng)*DEG,c=center.lat*DEG;
  return {x:Math.cos(a)*Math.sin(b),y:Math.cos(c)*Math.sin(a)-Math.sin(c)*Math.cos(a)*Math.cos(b),z:Math.sin(c)*Math.sin(a)+Math.cos(c)*Math.cos(a)*Math.cos(b)};
}
export function globe(box,{onPick,markers=[],initial=null,center={lat:12,lng:-18}}={}){
  const canvas=box.querySelector('canvas'),ctx=canvas.getContext('2d');
  let map,dead=false,frame=0,flat=false,zoom=1,lon=center.lng,lat=center.lat,selected=initial,moving=false;
  let width,height,cx,cy,radius,rect,worldW,worldH,ox,oy;
  const contact=new Map();
  const report=box.querySelector('.map-info');
  const pos=()=>({lat,lng:lon});
  const btn=action=>box.querySelector('[data-map="'+action+'"]');
  function dimensions(){
    const b=canvas.getBoundingClientRect();width=b.width;height=b.height;
    if(!width||!height)return false;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    const scale=moving?Math.min(1,345/Math.max(width,height)):Math.min(dpr,1050/Math.max(width,height));
    const w=Math.round(width*scale),h=Math.round(height*scale);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    ctx.setTransform(w/width,0,0,h/height,0,0);
    cx=width/2;cy=height/2;radius=Math.min(cx,cy)*.94*zoom;
    worldW=Math.min(width,height*2)*zoom;worldH=worldW/2;
    ox=cx-(lon+180)*worldW/360;
    oy=worldH<=height?cy-worldH/2:limit(cy-(90-lat)*worldH/180,height-worldH,0);
    return true;
  }
  function screen(p){
    if(flat)return {x:cx+wrap(p.lng-lon)*worldW/360,y:oy+(90-p.lat)*worldH/180};
    const v=project(p,pos());
    return v.z>=0?{x:cx+v.x*radius,y:cy-v.y*radius}:null;
  }
  function point(x,y){
    if(flat){
      if(y<oy||y>oy+worldH||Math.abs(x-cx)>worldW/2)return null;
      return {lat:90-(y-oy)*180/worldH,lng:wrap(lon+(x-cx)*360/worldW)};
    }
    return invert((x-cx)/radius,(cy-y)/radius,pos());
  }
  function sphere(){
    const w=canvas.width,h=canvas.height,im=ctx.createImageData(w,h),out=new Uint32Array(im.data.buffer);
    const co=Math.cos(lat*DEG),si=Math.sin(lat*DEG),u=width/(w*radius),v=height/(h*radius);
    const scale=W/(2*Math.PI),ofs=(lon+180)*W/360+W;
    for(let j=0;j<h;j++){
      const y=(h/2-j-.5)*v,t=1-y*y;
      if(t<0)continue;
      const half=Math.sqrt(t)/u,end=Math.min(w,Math.floor(w/2+half));
      for(let i=Math.max(0,Math.ceil(w/2-half));i<end;i++){
        const x=(i-w/2)*u,z=Math.sqrt(Math.max(0,t-x*x));
        const row=limit(Math.floor(H/2-Math.asin(limit(si*z+co*y,-1,1))*scale),0,H-1);
        const col=Math.floor(ofs+Math.atan2(x,co*z-si*y)*scale)%W;
        out[j*w+i]=map.pixels[row*W+col];
      }
    }
    ctx.putImageData(im,0,0);
    const shade=ctx.createRadialGradient(cx-.32*radius,cy-.37*radius,.06*radius,cx,cy,radius);
    shade.addColorStop(0,'rgba(235,255,255,.15)');shade.addColorStop(.67,'rgba(9,21,44,.02)');
    shade.addColorStop(.95,'rgba(6,17,51,.30)');shade.addColorStop(1,'rgba(8,28,63,.5)');
    ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);ctx.fillStyle=shade;ctx.fill();
    ctx.strokeStyle='#b3ceff';ctx.lineWidth=1.4;ctx.stroke();
  }
  function dot(p,color,answer=false){
    const at=screen(p);if(!at)return;
    ctx.beginPath();ctx.arc(at.x,at.y,answer?10:7,0,Math.PI*2);
    ctx.fillStyle=color;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#121528';ctx.stroke();
    ctx.beginPath();ctx.arc(at.x,at.y,answer?4:2,0,Math.PI*2);ctx.fillStyle=answer?'#161823':'white';ctx.fill();
  }
  function draw(){
    frame=0;if(dead||!map||!dimensions())return;
    ctx.clearRect(0,0,width,height);
    if(flat){
      ctx.save();ctx.beginPath();ctx.rect(cx-worldW/2,oy,worldW,worldH);ctx.clip();
      for(const f of [-1,0,1])ctx.drawImage(map.c,ox+worldW*f,oy,worldW,worldH);
      ctx.restore();
    }else sphere();
    if(markers.length){
      const target=markers[0],a=screen(target);
      for(const mark of markers.slice(1)){
        const b=screen(mark);
        if(a&&b&&(!flat||Math.abs(a.x-b.x)<worldW/2)){
          ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=mark.color;ctx.lineWidth=2;ctx.stroke();
        }
        dot(mark,mark.color);
      }
      dot(target,'#ffcf48',true);
    }else if(selected)dot(selected,'#ff674d');
    btn('in').disabled=zoom>=8;btn('out').disabled=zoom<=1;
    btn('view').textContent=flat?'Globo':'Mapa';
  }
  function paint(){if(!frame&&!dead)frame=requestAnimationFrame(draw)}
  function aim(p){
    if(!p||!onPick)return;
    selected=p;onPick(p);paint();
  }
  function stop(e){
    if(!contact.has(e.pointerId))return;
    const last=contact.get(e.pointerId);
    if(Math.hypot(last.sx-e.clientX,last.sy-e.clientY)>5)moving=true;
    if(!moving&&e.type==='pointerup'&&map)aim(point(e.clientX-rect.left,e.clientY-rect.top));
    contact.delete(e.pointerId);
    if(!contact.size){moving=false;paint()}
  }
  function adjust(z){zoom=limit(z,1,8);paint()}
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||!map)return;
    rect=canvas.getBoundingClientRect();
    contact.set(e.pointerId,{sx:e.clientX,sy:e.clientY,x:e.clientX,y:e.clientY});
    if(contact.size>1)moving=true;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    const p=contact.get(e.pointerId);if(!p)return;
    if(!moving&&Math.hypot(e.clientX-p.sx,e.clientY-p.sy)<5)return;
    moving=true;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(contact.size===2){
      const other=[...contact.values()].find(q=>q!==p);
      const before=Math.hypot(p.x-other.x,p.y-other.y);
      if(before>2)adjust(zoom*Math.hypot(e.clientX-other.x,e.clientY-other.y)/before);
    }else{
      const unit=flat?360/worldW:62/radius;
      lon=wrap(lon-dx*unit);lat=limit(lat+dy*unit,-90,90);
      if(flat&&worldH<=height)lat=0;
    }
    p.x=e.clientX;p.y=e.clientY;paint();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,stop);
  canvas.addEventListener('wheel',e=>{e.preventDefault();adjust(zoom*Math.exp(-e.deltaY*.0016))},{passive:false});
  canvas.addEventListener('keydown',e=>{
    if(!map)return;
    const u=8/zoom;
    if(e.key==='ArrowUp')lat=limit(lat+u,-90,90);
    else if(e.key==='ArrowDown')lat=limit(lat-u,-90,90);
    else if(e.key==='ArrowLeft')lon=wrap(lon-u);
    else if(e.key==='ArrowRight')lon=wrap(lon+u);
    else if(e.key==='Enter'||e.key===' ')aim(point(cx,cy));
    else return;
    e.preventDefault();paint();
  });
  btn('in').onclick=()=>adjust(zoom*1.45);btn('out').onclick=()=>adjust(zoom/1.45);
  btn('view').onclick=()=>{flat=!flat;zoom=1;if(flat)lat=lon=0;paint()};
  btn('home').onclick=()=>{lat=center.lat;lon=center.lng;flat=false;adjust(1)};
  const obs=new ResizeObserver(paint);obs.observe(canvas);
  atlas().then(a=>{map=a;report.hidden=true;paint()}).catch(()=>{
    report.textContent='Não foi possível abrir o mapa. Confira assets/terra.json.';
  });
  return {dispose(){dead=true;cancelAnimationFrame(frame);obs.disconnect()},focus(p){lat=p.lat;lon=p.lng;flat=false;adjust(1.5)}};
}
