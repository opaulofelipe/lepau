export const colors=['#ffcb49','#61ceee','#ff8871','#a6db74','#b5a0ff','#ff9fcc'];
const paths={
 ano:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4m8-4v4M8 14h2v3m5-3h.01m1.5 3h.01"/>',
 lugar:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.4" ry="9.5"/><path d="M3.3 8.6h17.4M3.3 15.4h17.4"/>',
 ordem:'<path d="M3 6h9M3 12h7M3 18h5m10-14v16m-4-4 4 4 4-4"/>',
 bio:'<path d="M5 2c0 12 14 8 14 20M19 2c0 12-14 8-14 20M6 5h12M6 19h12M8 8h8m-8 8h8"/>',
 filme:'<path d="m3 10 18-4-1-4L2 6l1 4Zm0 0h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM7 5 6 9m7-5-1 4m6-5-1 4M5 14l2-4m4 4 2-4m4 4 2-4M3 14h18"/>',
 musica:'<path d="M9 17V6l12-3v12M9 10l12-3"/><ellipse cx="6" cy="18" rx="3" ry="2.5" fill="currentColor"/><ellipse cx="18" cy="16" rx="3" ry="2.5" fill="currentColor"/>',
 arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
 back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 check:'<path d="m4 12 5 5 11-11"/>',
 leave:'<path d="M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5"/>',
 close:'<path d="m5 5 14 14M19 5 5 19"/>',
 user:'<circle cx="12" cy="7.5" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/>',
 group:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 6 0 0 1 14 0M16 5a3 3 0 0 1 0 6m1 3a6 6 0 0 1 5 6"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
 sound:'<path d="M3 9v6h4l5 4V5L7 9ZM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 mute:'<path d="M3 9v6h4l5 4V5L7 9ZM16 10l5 5m0-5-5 5"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4 2.9c-1 .4-1 1.1-1 2M12 17h.01"/>',
 timer:'<circle cx="12" cy="13.5" r="8"/><path d="M10 2h4m-2 4V2m0 11 3-3m2-3 2-2"/>',
 crown:'<path d="M5 17 2 6l6 4 4-7 4 7 6-4-3 11H5Zm1 4h12"/>',
 up:'<path d="m6 15 6-6 6 6"/>',down:'<path d="m6 9 6 6 6-6"/>',
 grip:[7,12,17].map(y=>'<path d="M9 '+y+'h.01M15 '+y+'h.01" stroke-width="3.1"/>').join(''),
 home:'<circle cx="12" cy="12" r="7"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/>',
 refresh:'<path d="M3 4v6h6m12 10v-6h-6M3 10A9 9 0 0 1 20 8M21 14a9 9 0 0 1-17 2"/>',
 play:'<path d="m6 3 14 9-14 9Z" fill="currentColor"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 zoom:'<circle cx="10" cy="10" r="7"/><path d="m16 16 5 5M7 10h6m-3-3v6"/>',
 list:'<path d="M4 20h16M5 16v-5m7 5V4m7 12V8"/>'
};
export const icon=(name,w=21)=>'<svg width="'+w+'" height="'+w+'" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
const rad=x=>x*Math.PI/180;
const polar=(a,r)=>[Math.cos(rad(a))*r,Math.sin(rad(a))*r];
const star=(x,y,s,c)=>'<path d="M0 -24 Q3 -3 21 0 Q3 3 0 24 Q-3 3 -21 0 Q-3 -3 0 -24Z" transform="translate('+x+' '+y+') scale('+s+')" fill="'+c+'"/>';
export function wheel(){
  const names=['ano','lugar','ordem','bio','filme','musica'];
  let inner='';
  for(let i=0;i<6;i++){
    const a=i*60-98,[x,y]=polar(a,121);
    inner+='<path fill="'+colors[i]+'" d="M0 0 L'+polar(a-30,181)+' A181 181 0 0 1 '+polar(a+30,181)+'Z"/>';
    inner+='<g transform="translate('+x+' '+y+') rotate('+[-7,12,9,-9,-11,8][i]+') scale(2.9) translate(-12 -12)" stroke-width="1.85">'+paths[names[i]]+'</g>';
  }
  for(let i=0;i<36;i++)inner+='<circle r="'+(i%6===0?3.3:1.9)+'" fill="currentColor" transform="rotate('+(i*10+2)+') translate(193 0)" stroke="none"/>';
  return '<svg class="wheel" viewBox="0 0 534 482" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="4">'+
    '<g stroke-width="4.8"><path d="M55 141q10-28 38-51M66 160q13-26 25-37m376 224q-11 32-48 58m60-34q-9 20-28 36M196 34q21-9 47-10M79 362l-24 9m37 8-16 18"/>'+
    star(45,301,.9,'#ffcb49')+star(438,69,1.32,'#ff9fcc')+star(478,110,.53,'#ffcb49')+star(139,436,.65,'#61ceee')+
    '<circle cx="108" cy="58" r="7" fill="#b5a0ff"/><circle cx="499" cy="282" r="9" fill="#a6db74"/><circle cx="39" cy="232" r="5" fill="currentColor"/></g>'+
    '<g transform="translate(267 245)"><circle cy="10" cx="4" r="205" fill="currentColor"/><circle r="205" fill="#fffefa" stroke-width="5"/>'+
    '<g class="disk">'+inner+'</g><circle r="181"/><circle cy="5" r="62" fill="currentColor"/><circle r="62" fill="#fffefa" stroke-width="5"/>'+
    '<g transform="rotate(-11)"><ellipse cx="-17" cy="-11" rx="4.5" ry="12" fill="currentColor"/><path d="M9-7q9-18 19-2M-30 11Q0 51 32 8" stroke-width="7"/></g>'+
    '<path d="M-21-215Q-26-224-14-224H14Q26-224 21-215L4-166Q0-159-4-166Z" fill="currentColor"/><circle cy="-209" r="5" stroke="none" fill="#fffefa"/></g></svg>';
}
