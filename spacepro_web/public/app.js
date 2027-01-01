"use strict";
const D=window.SPACEPRO_DATA;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const COLORS={LEO:"#66e7f1",GEO:"#a992ff",MEO:"#f4b463",Elliptical:"#f284ab",Unknown:"#7086a0"};
const SEG=["#66e7f1","#a992ff","#f4b463","#f284ab"];
const ORBITS=["LEO","MEO","GEO","Elliptical"];
const fmt=(n,d=0)=>Number.isFinite(n)?n.toLocaleString("en-US",{maximumFractionDigits:d}):"—";
const pct=n=>Number.isFinite(n)?(100*n).toFixed(1)+"%":"—";
const node=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
const add=(parent,...els)=>{els.forEach(e=>parent.append(e));return parent};
function selectOptions(el, values, first){el.replaceChildren();if(first!=null)el.add(new Option(first,""));values.forEach(v=>el.add(new Option(v,v)))}
function tag(text){const e=node("span",text,"orbit-tag");e.style.setProperty("--accent",COLORS[text]||COLORS.Unknown);return e}
function tableRow(body,row){const tr=node("tr");row.forEach(v=>{const td=node("td");if(v instanceof Node)td.append(v);else td.textContent=v==null?"—":String(v);tr.append(td)});body.append(tr)}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=node("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function csvEscape(v){return '"'+String(v??"").replaceAll('"','""')+'"'}
function exportCSV(name,headers,rows){download(name,[headers,...rows].map(row=>row.map(csvEscape).join(",")).join("\r\n"),"text/csv;charset=utf-8")}
if(!D){document.body.prepend(node("p","Missing data.js. Restore the complete motion_site folder.","notice"));throw new Error("Missing saved data");}

let reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
let motion=!reduced;
try{if(localStorage.getItem("spacepro-motion")==="off")motion=false}catch{}
let orbitPlaying=true, selectedOrbit="LEO", speed=1, pointer={x:0,y:0,seen:false}, cursor={x:0,y:0};
let lastFrame=0, tHero=0,tLab=0;const aura=$(".cursor-aura");
const sparks=Array.from({length:7},(_,i)=>{const e=node("i",null,"cursor-spark");e.style.width=e.style.height=(6-i*.6)+"px";e.style.opacity=String(.5-i*.054);document.body.append(e);return {e,x:0,y:0}});
function setMotion(v){motion=v;document.body.classList.toggle("motion-off",!v);document.body.classList.toggle("js-motion",v);$("#motion-toggle").setAttribute("aria-pressed",v);$("#motion-label").textContent=v?"Motion on":"Motion off";try{localStorage.setItem("spacepro-motion",v?"on":"off")}catch{}if(!v){$$(".reveal").forEach(e=>e.classList.add("visible"));setCounters(true)}renderScenes(performance.now(),true)}
$("#motion-toggle").onclick=()=>setMotion(!motion);
document.addEventListener("pointermove",e=>{if(e.pointerType==="touch")return;pointer={x:e.clientX,y:e.clientY,seen:true};if(motion){aura.style.opacity="1";aura.classList.toggle("hot",!!e.target.closest("button,a,input,select"));if(!cursor.x&&!cursor.y)cursor={x:e.clientX,y:e.clientY}}});
document.addEventListener("pointerleave",()=>{pointer.seen=false;aura.style.opacity="0";sparks.forEach(k=>k.e.style.visibility="hidden")});
document.addEventListener("scroll",()=>{const total=document.documentElement.scrollHeight-innerHeight;$(".reading-progress").style.width=(total>0?100*scrollY/total:0)+"%"},{passive:true});
$$(".button").forEach(b=>b.addEventListener("pointerdown",e=>{if(!motion||b.disabled)return;const r=b.getBoundingClientRect(),p=node("i",null,"ripple");p.style.left=e.clientX-r.left+"px";p.style.top=e.clientY-r.top+"px";b.append(p);setTimeout(()=>p.remove(),750)}));
$$(".tilt").forEach(p=>{p.addEventListener("pointermove",e=>{if(!motion||e.pointerType==="touch")return;const r=p.getBoundingClientRect();p.style.setProperty("--rx",((r.y+r.height/2-e.clientY)/r.height*5)+"deg");p.style.setProperty("--ry",((e.clientX-r.x-r.width/2)/r.width*5)+"deg")});p.addEventListener("pointerleave",()=>{p.style.setProperty("--rx","0deg");p.style.setProperty("--ry","0deg")})});
$$(".magnetic").forEach(p=>{p.addEventListener("pointermove",e=>{if(!motion||e.pointerType==="touch")return;const r=p.getBoundingClientRect();p.style.transform="translate("+((e.clientX-r.x-r.width/2)*.07)+"px,"+((e.clientY-r.y-r.height/2)*.12)+"px)"});p.addEventListener("pointerleave",()=>p.style.transform="")});
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add("visible");observer.unobserve(e.target)}}),{threshold:.07});
$$(".reveal").forEach(e=>observer.observe(e));
const navObserver=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){const id=e.target.id;$$(".header nav a").forEach(a=>a.classList.toggle("active",a.getAttribute("href")==="#"+id))}},{rootMargin:"-18% 0px -64% 0px"});
["home","orbit-lab","analytics","models","prediction"].forEach(id=>navObserver.observe(document.getElementById(id)));
function setCounters(immediate=false){const values=[D.catalogue.length,ORBITS.length,D.analysis.length,D.source.consensus_flags];$$("[data-count]").forEach((e,i)=>{const end=values[i];e.dataset.count=end;if(immediate||!motion){e.textContent=fmt(end);return}const start=performance.now();function n(now){if(!motion){e.textContent=fmt(end);return}const f=Math.min(1,(now-start)/1200);e.textContent=fmt(Math.round(end*(1-Math.pow(1-f,3))));if(f<1)requestAnimationFrame(n)}requestAnimationFrame(n)})}

function size(c){const r=c.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.max(1,r.width),h=Math.max(1,r.height);if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}const ctx=c.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);return {ctx,w,h}}
function rng(seed){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
const random=rng(147),stars=Array.from({length:180},()=>[random(),random(),random()*.9+.25,random()*6.28]);const dust=Array.from({length:600},()=>[Math.acos(2*random()-1)-Math.PI/2,(random()-.5)*Math.PI*2,random()]);
function drawStars(t){const {ctx,w,h}=size($("#stars"));ctx.clearRect(0,0,w,h);for(const [x,y,r,p] of stars){const offset=motion&&pointer.seen?(pointer.x/innerWidth-.5)*8:0;ctx.fillStyle="rgba(165,200,231,"+(.16+.27*(.5+.5*Math.sin(t*.0007+p)))+")";ctx.beginPath();ctx.arc(x*w+offset,y*h,r,0,Math.PI*2);ctx.fill()}}

const orbitConfig={
 LEO:{color:COLORS.LEO,a:1.42,b:.55,rot:-.36,phase:.5,vel:1.08,shift:0},
 MEO:{color:COLORS.MEO,a:1.87,b:.69,rot:.52,phase:3.1,vel:.63,shift:0},
 GEO:{color:COLORS.GEO,a:2.46,b:.78,rot:-.05,phase:4.45,vel:.35,shift:0},
 Elliptical:{color:COLORS.Elliptical,a:2.37,b:.83,rot:-.92,phase:1.3,vel:.46,shift:.33}
};
function orbitalPoint(c,a,r){const x=r*(c.a*Math.cos(a)+c.shift),y=r*c.b*Math.sin(a);return [x*Math.cos(c.rot)-y*Math.sin(c.rot),x*Math.sin(c.rot)+y*Math.cos(c.rot),Math.sin(a)]}
function drawTrack(ctx,c,cx,cy,r,front,highlight){ctx.strokeStyle=c.color;ctx.globalAlpha=highlight?.65:.25;ctx.lineWidth=highlight?1.5:1;ctx.setLineDash(highlight?[]:[3,5]);ctx.beginPath();let active=false;for(let i=0;i<=150;i++){const a=i/150*Math.PI*2,p=orbitalPoint(c,a,r);if((p[2]>=0)===front){if(!active)ctx.moveTo(cx+p[0],cy+p[1]);else ctx.lineTo(cx+p[0],cy+p[1]);active=true}else active=false}ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1}
function project(lat,lon,r,spin){lon+=spin;let x=r*Math.cos(lat)*Math.sin(lon),y=-r*Math.sin(lat),z=r*Math.cos(lat)*Math.cos(lon);const tilt=.23;return [x*Math.cos(tilt)-y*Math.sin(tilt),x*Math.sin(tilt)+y*Math.cos(tilt),z]}
function globe(ctx,cx,cy,r,spin){ctx.save();ctx.shadowBlur=35;ctx.shadowColor="#2dbad36b";ctx.fillStyle="#0b3348";ctx.beginPath();ctx.arc(cx,cy,r,0,2*Math.PI);ctx.fill();ctx.shadowBlur=0;const grad=ctx.createRadialGradient(cx-r*.43,cy-r*.53,r*.08,cx+r*.35,cy+r*.27,r*1.43);grad.addColorStop(0,"#246782");grad.addColorStop(.36,"#16425d");grad.addColorStop(.74,"#08192b");grad.addColorStop(1,"#030912");ctx.fillStyle=grad;ctx.fill();ctx.save();ctx.clip();for(const [lat,lon,s] of dust){const p=project(lat,lon,r,spin);if(p[2]<0)continue;ctx.fillStyle="rgba(108,219,234,"+(.02+.2*s*(p[2]/r)) +")";ctx.fillRect(cx+p[0],cy+p[1],1.2,1.2)}ctx.lineWidth=.75;ctx.strokeStyle="#6fcddd32";function line(fn){ctx.beginPath();let prev=false;for(let i=0;i<=100;i++){const p=fn(i/100);if(p[2]>0){if(prev)ctx.lineTo(cx+p[0],cy+p[1]);else ctx.moveTo(cx+p[0],cy+p[1]);prev=true}else prev=false}ctx.stroke()}for(let i=-4;i<=4;i++)line(t=>project(i*Math.PI/10,(t-.5)*Math.PI*2,r,spin));for(let i=0;i<18;i++)line(t=>project((t-.5)*Math.PI,i*Math.PI/9,r,spin));ctx.restore();ctx.strokeStyle="#78c9df9b";ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();ctx.strokeStyle="#69d7f124";ctx.lineWidth=5;ctx.stroke();ctx.restore()}
function satellite(ctx,x,y,c,angle,visible){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=visible?1:.72;ctx.shadowBlur=15;ctx.shadowColor=c;ctx.fillStyle=c;ctx.fillRect(-3.5,-4,7,8);ctx.shadowBlur=0;ctx.fillStyle="#173b53";ctx.strokeStyle=c;ctx.lineWidth=.8;ctx.fillRect(-15,-3.5,10,7);ctx.strokeRect(-15,-3.5,10,7);ctx.fillRect(5,-3.5,10,7);ctx.strokeRect(5,-3.5,10,7);ctx.beginPath();ctx.moveTo(-10,-3.5);ctx.lineTo(-10,3.5);ctx.moveTo(10,-3.5);ctx.lineTo(10,3.5);ctx.stroke();ctx.restore()}
function drawOrbitScene(canvas,t,sel,hero){const {ctx,w,h}=size(canvas);ctx.clearRect(0,0,w,h);const r=Math.min(w/5.35,h/4.4), rect=canvas.getBoundingClientRect();
 const par=motion&&pointer.seen?Math.max(-1,Math.min(1,(pointer.x-(rect.x+w/2))/w)):0;
 const pay=motion&&pointer.seen?Math.max(-1,Math.min(1,(pointer.y-(rect.y+h/2))/h)):0;
 const cx=w*.5+par*11,cy=h*.5+pay*9;
 ctx.lineWidth=1;ctx.strokeStyle="#5c789b21";for(let i=1;i<=3;i++){ctx.beginPath();ctx.arc(cx,cy,r*(1.15+i*.5),0,Math.PI*2);ctx.stroke()}
 ctx.setLineDash([2,8]);ctx.beginPath();ctx.moveTo(cx-2.5*r,cy);ctx.lineTo(cx+2.5*r,cy);ctx.moveTo(cx,cy-1.5*r);ctx.lineTo(cx,cy+1.5*r);ctx.stroke();ctx.setLineDash([]);
 for(const key of ORBITS)drawTrack(ctx,orbitConfig[key],cx,cy,r,false,hero||key===sel);
 function sats(front){for(const key of ORBITS){const c=orbitConfig[key],a=c.phase+t*c.vel,p=orbitalPoint(c,a,r);if((p[2]>=0)!==front)continue;if(!hero&&key!==sel)ctx.globalAlpha=.4;const next=orbitalPoint(c,a+.03,r);satellite(ctx,cx+p[0],cy+p[1],c.color,Math.atan2(next[1]-p[1],next[0]-p[0]),front);ctx.globalAlpha=1}}
 sats(false);globe(ctx,cx,cy,r,t*.19);for(const key of ORBITS)drawTrack(ctx,orbitConfig[key],cx,cy,r,true,hero||key===sel);sats(true);
 if(hero){ctx.font="600 11px ui-monospace,monospace";const keys=[["LEO",.32],["GEO",-.12],["MEO",3.05],["Elliptical",2.75]];for(const [key,a] of keys){const p=orbitalPoint(orbitConfig[key],a,r),px=cx+p[0],py=cy+p[1];ctx.fillStyle=orbitConfig[key].color;ctx.beginPath();ctx.arc(px,py,2.2,0,Math.PI*2);ctx.fill();const label=key.toUpperCase(),len=ctx.measureText(label).width;const tx=Math.max(7,Math.min(w-len-7,px+(p[0]>0?8:-len-8))),ty=Math.max(37,Math.min(h-32,py+(key==="GEO"?16:-9)));ctx.fillText(label,tx,ty)}}}
function renderScenes(now,force=false){if(!force&&now-lastFrame<33)return;const dt=Math.min(.05,(now-lastFrame)/1000||0);lastFrame=now;if(motion){tHero+=dt*.55;if(orbitPlaying)tLab+=dt*.65*speed;if(pointer.seen){cursor.x+=(pointer.x-cursor.x)*.22;cursor.y+=(pointer.y-cursor.y)*.22;aura.style.left=cursor.x+"px";aura.style.top=cursor.y+"px";let px=cursor.x,py=cursor.y;for(const k of sparks){if(!k.x&&!k.y){k.x=px;k.y=py}k.x+=(px-k.x)*.36;k.y+=(py-k.y)*.36;k.e.style.left=k.x+"px";k.e.style.top=k.y+"px";k.e.style.visibility="visible";px=k.x;py=k.y}}else{sparks.forEach(k=>k.e.style.visibility="hidden")}}else if(!force)return;
 drawStars(now);
 for(const [c,t,sel,hero] of [[$("#hero-orbits"),tHero,selectedOrbit,true],[$("#lab-orbits"),tLab,selectedOrbit,false]]){const r=c.getBoundingClientRect();if(force||(r.bottom>0&&r.top<innerHeight))drawOrbitScene(c,t,sel,hero)}
}
function loop(t){renderScenes(t);requestAnimationFrame(loop)}
const orbitInfo={LEO:["Low Earth Orbit","Lower-altitude, relatively short-period orbits. A large share of this catalogue consists of communication and Earth-observation missions."],MEO:["Medium Earth Orbit","Often associated with navigation constellations, situated between low Earth and geostationary orbital regions."],GEO:["Geostationary Orbit","Near-equatorial, Earth-synchronous orbital region frequently used by communications and weather missions."],Elliptical:["Elliptical Orbit","A non-circular path with changing altitude; these rarely represented catalogue records may have unusual orbital characteristics."]};
function updateOrbit(){const c=D.orbit_counts[selectedOrbit]||0,total=ORBITS.reduce((s,k)=>s+(D.orbit_counts[k]||0),0),box=$("#orbit-detail");box.replaceChildren();box.style.setProperty("--accent",COLORS[selectedOrbit]);add(box,node("div",selectedOrbit,"overline"),node("h3",orbitInfo[selectedOrbit][0]),node("div",fmt(c)+"  ·  "+pct(c/total),"big"),node("p",orbitInfo[selectedOrbit][1]));$$("#orbit-select button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.orbit===selectedOrbit));drawOrbitScene($("#lab-orbits"),tLab,selectedOrbit,false)}
for(const key of ORBITS){const b=node("button",key);b.dataset.orbit=key;b.type="button";b.style.setProperty("--accent",COLORS[key]);b.onclick=()=>{selectedOrbit=key;updateOrbit()};$("#orbit-select").append(b)}
for(const key of ORBITS){const v=D.orbit_counts[key]||0, row=node("div",null,"mini-row"), dot=node("i"), track=node("div",null,"mini-track"),bar=node("span");row.style.setProperty("--accent",COLORS[key]);bar.style.width=(100*v/Math.max(...ORBITS.map(x=>D.orbit_counts[x]||0)))+"%";track.append(bar);add(row,dot,node("span",key),track,node("strong",fmt(v)));$("#orbit-distribution").append(row)}
$("#speed").oninput=e=>{speed=Number(e.target.value);$("#speed-value").textContent=speed.toFixed(2).replace(/0$/,"")+"×"};
$("#orbit-play").onclick=()=>{orbitPlaying=!orbitPlaying;$("#orbit-play").textContent=orbitPlaying?"Ⅱ Pause":"▶ Resume";$("#orbit-play").setAttribute("aria-pressed",orbitPlaying)};
function barList(container,rows,{max,color=COLORS.LEO,format=fmt}={}){container.replaceChildren();if(!rows.length)return;max=max||Math.max(1,...rows.map(r=>r[1]||0));rows.forEach(([label,v,c],i)=>{const row=node("div",null,"bar-row");const name=node("span",label,"bar-label");name.title=label;const track=node("div",null,"bar-track"),fill=node("div",null,"bar-fill");fill.style.setProperty("--pct",(Number.isFinite(v)?Math.min(100,100*v/max):0)+"%");fill.style.setProperty("--accent",c||color);fill.style.setProperty("--delay",Math.min(250,i*36)+"ms");track.append(fill);add(row,name,track,node("strong",format(v)));container.append(row)})}
barList($("#countries-chart"),Object.entries(D.countries).slice(0,7));
barList($("#purpose-chart"),Object.entries(D.purposes),{color:COLORS.GEO});
function drawGrowth(){const {ctx,w,h}=size($("#growth-chart"));ctx.clearRect(0,0,w,h);if(w<20)return;const x0=52,y0=18,x1=w-22,y1=h-32,years=D.years,min=years[0][0],max=years.at(-1)[0],top=Math.ceil(years.at(-1)[1]/1000)*1000;const x=y=>x0+(y-min)/(max-min)*(x1-x0),y=v=>y1-v/top*(y1-y0);ctx.font="11px Segoe UI";ctx.fillStyle="#879fb7";ctx.strokeStyle="#244155";for(let v=0;v<=top;v+=1000){ctx.beginPath();ctx.moveTo(x0,y(v));ctx.lineTo(x1,y(v));ctx.stroke();ctx.fillText(fmt(v),5,y(v)+4)}const step=w<500?15:10;for(let yr=Math.ceil(min/step)*step;yr<=max;yr+=step)ctx.fillText(yr,x(yr)-13,y1+20);const g=ctx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,"#66e7f155");g.addColorStop(1,"#66e7f100");ctx.beginPath();ctx.moveTo(x(min),y1);years.forEach(([yr,v])=>ctx.lineTo(x(yr),y(v)));ctx.lineTo(x(max),y1);ctx.closePath();ctx.fillStyle=g;ctx.fill();ctx.beginPath();years.forEach(([yr,v],i)=>i?ctx.lineTo(x(yr),y(v)):ctx.moveTo(x(yr),y(v)));ctx.strokeStyle=COLORS.LEO;ctx.lineWidth=2.4;ctx.stroke();ctx.fillStyle=COLORS.LEO;ctx.beginPath();ctx.arc(x(max),y(years.at(-1)[1]),5,0,Math.PI*2);ctx.fill();ctx.fillText(fmt(years.at(-1)[1]),Math.max(x0,x(max)-47),y(years.at(-1)[1])-11)}
// Interactive catalogue
selectOptions($("#orbit-filter"),[...ORBITS,"Unknown"],"All orbits");selectOptions($("#country-filter"),Object.keys(D.countries).sort(),"All countries");
let page=0,matches=[];const pageSize=8;
function filterCatalogue(){const q=$("#search").value.trim().toLowerCase(),o=$("#orbit-filter").value,c=$("#country-filter").value;matches=D.catalogue.filter(r=>(!q||(r[0]+" "+r[1]).toLowerCase().includes(q))&&(!o||r[3]===o)&&(!c||r[2]===c));page=0;renderCatalogue()}
function renderCatalogue(){const body=$("#catalogue-body");body.replaceChildren();const maxpage=Math.max(1,Math.ceil(matches.length/pageSize));page=Math.min(page,maxpage-1);matches.slice(page*pageSize,(page+1)*pageSize).forEach(r=>tableRow(body,[r[0],r[2],tag(r[3]),r[4],r[5],fmt(r[6],1)]));if(!matches.length)tableRow(body,["No matching records","","","","",""]);$("#match-count").textContent=fmt(matches.length)+" matching satellites";$("#page-status").textContent=(page+1)+" / "+maxpage;$("#prev-page").disabled=page===0;$("#next-page").disabled=page>=maxpage-1}
["#search","#orbit-filter","#country-filter"].forEach(s=>$(s).addEventListener(s==="#search"?"input":"change",filterCatalogue));$("#reset-filter").onclick=()=>{$("#search").value="";$("#orbit-filter").value="";$("#country-filter").value="";filterCatalogue()};$("#prev-page").onclick=()=>{page--;renderCatalogue()};$("#next-page").onclick=()=>{page++;renderCatalogue()};$("#export-catalogue").onclick=()=>exportCSV("spacepro_catalogue_selection.csv",D.fields,matches);

// Segmentation scatter and profiles
let segment=-1,points=[];
for(const id of [-1,0,1,2,3]){const b=node("button",id<0?"All":("Segment "+id));b.type="button";b.setAttribute("aria-pressed",id===segment);b.style.setProperty("--accent",SEG[id]||COLORS.LEO);b.onclick=()=>{segment=id;$$("#segment-filters button").forEach((x,i)=>x.setAttribute("aria-pressed",i===id+1));drawScatter()};$("#segment-filters").append(b)}
function drawScatter(){const {ctx,w,h}=size($("#scatter"));ctx.clearRect(0,0,w,h);if(w<20)return;const left=56,right=w-17,top=12,bottom=h-38;const X=v=>left+(Math.log10(v)-1)/(5-1)*(right-left),Y=v=>bottom-(Math.log10(v)+1)/(5+1)*(bottom-top);ctx.font="10px Segoe UI";ctx.fillStyle="#91a9be";ctx.strokeStyle="#294155";for(const v of [10,100,1000,10000,100000]){const x=X(v);ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,bottom);ctx.stroke();ctx.fillText(v>=1000?(v/1000)+"k":v,x-7,bottom+14)}for(const v of [.1,1,10,100,1000,10000,100000]){const y=Y(v);ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillText(v>=1000?(v/1000)+"k":v,12,y+3)}ctx.fillText("Perigee (km) · log scale",Math.max(left,w/2-65),h-5);ctx.save();ctx.translate(8,h/2+50);ctx.rotate(-Math.PI/2);ctx.fillText("Launch mass (kg)",0,0);ctx.restore();points=[];ctx.save();ctx.beginPath();ctx.rect(left,top,right-left,bottom-top);ctx.clip();for(const r of D.analysis){if(segment!==-1&&r[6]!==segment)continue;const x=X(r[3]),y=Y(r[5]);if(x<left||x>right||y<top||y>bottom)continue;ctx.globalAlpha=.6;ctx.fillStyle=SEG[r[6]];ctx.fillRect(x-1.6,y-1.6,3.2,3.2);points.push([x,y,r])}ctx.restore();ctx.globalAlpha=1}
$("#scatter").onpointermove=e=>{const r=e.target.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best=null,dist=100;for(const p of points){const dd=(p[0]-x)**2+(p[1]-y)**2;if(dd<dist){dist=dd;best=p}}const tip=$("#scatter-tip");if(best){tip.hidden=false;tip.textContent=best[2][0]+" · "+best[2][2]+" · Segment "+best[2][6];tip.style.left=Math.min(r.width-180,Math.max(0,x+12))+"px";tip.style.top=Math.max(0,y-40)+"px"}else tip.hidden=true};$("#scatter").onpointerleave=()=>$("#scatter-tip").hidden=true;
for(const p of D.profiles){const id=p.Segment,wrap=node("div",null,"profile-row"),head=node("div",null,"profile-head"),l=node("span"),dot=node("i");wrap.style.setProperty("--accent",SEG[id]);add(l,dot,node("b","Segment "+id));add(head,l,node("strong",fmt(p.Records)+" records"));add(wrap,head,node("p","Median perigee "+fmt(p["Perigee (km)"],1)+" km · mass "+fmt(p["Launch Mass (kg.)"],1)+" kg"));$("#profiles").append(wrap)}
$("#consensus-count").textContent=fmt(D.source.consensus_flags);barList($("#detector-chart"),D.detector_comparison.map(r=>[r.Detector,r.Flagged]),{color:COLORS.MEO});
selectOptions($("#anomaly-filter"),["Consensus (3+ votes)",...D.detectors]);let anomalySelected=[];
function updateAnomalies(){const choice=$("#anomaly-filter").value,idx=D.detectors.indexOf(choice);anomalySelected=D.analysis.filter(r=>idx<0?r[7]>=3:r[8+idx]).sort((a,b)=>b[7]-a[7]||b[4]-a[4]);const body=$("#anomaly-body");body.replaceChildren();anomalySelected.slice(0,15).forEach(r=>tableRow(body,[r[0],tag(r[2]),r[7]]));if(!anomalySelected.length)tableRow(body,["No records","",0])}
$("#anomaly-filter").onchange=updateAnomalies;$("#export-anomaly").onclick=()=>exportCSV("spacepro_anomalies.csv",["Name","Operator","Class of Orbit","Perigee (km)","Apogee (km)","Launch Mass (kg)","Segment","Votes",...D.detectors],anomalySelected);

// Supervised model evaluation
const schemes=[...new Set(D.model_report.map(r=>r.scheme))];selectOptions($("#scheme"),schemes);$("#scheme").value=schemes.find(s=>s.startsWith("Unseen operators"))||schemes[0];
function updateModels(){const scheme=$("#scheme").value,metric=$("#metric").value,rows=D.model_report.filter(r=>r.scheme===scheme).sort((a,b)=>(b[metric]??-1)-(a[metric]??-1));const best=rows.find(r=>r.model!=="Majority baseline");$("#leader-name").textContent=best?.model||"—";$("#leader-score").textContent=best?metric.replaceAll("_"," ")+" · "+fmt(best[metric],3):"—";barList($("#model-chart"),rows.map((r,i)=>[r.model,r[metric],r.model==="Majority baseline"?"#778da3":i===0?COLORS.LEO:COLORS.GEO]),{max:1,format:v=>fmt(v,3)})}
$("#scheme").onchange=updateModels;$("#metric").onchange=updateModels;

// Final trained model evaluation (reported scores, not browser-side training).
$("#final-f1").textContent=fmt(D.final_model.metrics.unseen_operators_macro_F1_mean,4);
$("#final-accuracy").textContent=pct(D.final_results.at(-1).accuracy);
barList($("#final-comparison"),D.final_results.map((r,i)=>[r.model,r.macro_F1,i===2?COLORS.LEO:COLORS.GEO]),{max:1,format:v=>fmt(v,3)});
barList($("#final-recall"),Object.entries(D.final_model.metrics.partition0_recall).map(([k,v])=>[k,v,COLORS[k]]),{max:1,format:pct});

// Prediction API — exact final notebook schema, inference happens on the server.
const categories=[["Country of Operator/Owner","Operator country"],["Users","User category"],["Purpose Group","Mission purpose"],["Launch Site","Launch site"],["Launch Vehicle","Launch vehicle"]];
const numerics=[["Launch Mass (kg.)","Launch mass (kg)",.01,1000000,"any"],["Launch Year","Launch year",1957,2100,1],["Expected Lifetime","Expected lifetime (years)",0,1000,"any"],["Batch Size","Satellites in launch batch",1,1000000,1],["Operator Size","Known operator satellite count",1,1000000,1],["Name Stem Count","Known name-stem count",1,1000000,1]];
for(const [key,label] of categories){const wrapper=node("label",label),sel=node("select");sel.name=key;sel.add(new Option("Not supplied","__missing__"));D.categories[key].forEach(v=>sel.add(new Option(v,v)));add(wrapper,sel);$("#prediction-fields").append(wrapper)}
for(const [key,label,min,max,step] of numerics){const wrapper=node("label",label),n=node("input");Object.assign(n,{type:"number",name:key,min,max,step,placeholder:"Median: "+D.defaults[key]});if(key==="Name Stem Count")n.title="Number of catalogue satellites sharing the same name stem";add(wrapper,n);$("#prediction-fields").append(wrapper)}
let mission=null,result=null,ready=false,busy=false,requestId=0;
const form=$("#prediction-form"),status=$("#model-status"),feedback=$("#prediction-feedback"),predictButton=$("#predict-button");
function updateButton(){predictButton.disabled=!ready||busy;}
function invalidate(){requestId++;mission=null;result=null;busy=false;updateButton();$("#export-mission").disabled=true;$("#result-scores").hidden=true;$("#score-note").hidden=true;$("#view-predicted").hidden=true;$("#prediction-warnings").replaceChildren();$("#result-orbit").textContent="Ready for a mission";$("#result-orbit").style.color="";$("#result-detail").textContent="Submit your profile to calculate its orbit class.";feedback.textContent="";}
form.addEventListener("input",invalidate);
$("#example-mission").onclick=()=>{Object.entries(D.example_mission).forEach(([k,v])=>{form.elements.namedItem(k).value=v??""});invalidate();feedback.textContent="Example from the catalogue loaded. Edit values before predicting your own mission."};
async function checkModel(){
  if(location.protocol==="file:"){status.textContent="Static preview";feedback.textContent="Open the Flask website to enable live predictions.";return}
  try{const r=await fetch("api/health",{cache:"no-store"}),j=await r.json();ready=r.ok&&j.ready===true;}catch{ready=false}
  status.textContent=ready?"Model online":"Model unavailable";status.classList.toggle("warn",!ready);updateButton();
  if(!ready)feedback.textContent="Prediction server unavailable. Analytics are still accessible.";
}
form.onsubmit=async e=>{
  e.preventDefault();if(!ready||busy)return;
  invalidate();const seq=++requestId;const f=new FormData(form);mission={};
  categories.forEach(([k])=>mission[k]=f.get(k));
  numerics.forEach(([k])=>mission[k]=f.get(k)===""?null:Number(f.get(k)));
  busy=true;updateButton();feedback.textContent="Calculating with the trained model…";$("#result-orbit").textContent="Analysing mission";
  try{
    const r=await fetch("api/predict",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(mission)});
    const j=await r.json();if(seq!==requestId)return;if(!r.ok)throw new Error(j.error||"Prediction failed.");
    if(!ORBITS.includes(j.orbit)||!j.scores||ORBITS.some(k=>!Number.isFinite(j.scores[k])))throw new Error("Invalid response from model.");
    result=j;$("#result-orbit").textContent=j.orbit;$("#result-orbit").style.color=COLORS[j.orbit];$("#result-detail").textContent=orbitInfo[j.orbit][0]+" · predicted orbit class";
    $("#result-scores").hidden=false;$("#score-note").hidden=false;barList($("#result-scores"),ORBITS.map(k=>[k,j.scores[k],COLORS[k]]),{max:1,format:v=>(100*v).toFixed(2)+"%"});
    if(j.warnings?.length){const list=node("ul",null,"warning-list");j.warnings.forEach(w=>list.append(node("li",w)));$("#prediction-warnings").append(list)}
    $("#view-predicted").hidden=false;$("#export-mission").disabled=false;feedback.textContent="Prediction completed using the final trained model.";
  }catch(err){if(seq===requestId){$("#result-orbit").textContent="Prediction unavailable";feedback.textContent=err.message||"Unable to reach the prediction server.";}}
  finally{if(seq===requestId){busy=false;updateButton();}}
};
$("#view-predicted").onclick=()=>{if(result){selectedOrbit=result.orbit;updateOrbit();location.hash="orbit-lab"}};
$("#export-mission").onclick=()=>{if(mission&&result)download("spacepro_mission_prediction.json",JSON.stringify({features:mission,prediction:result,model_source_commit:D.model_source_commit},null,2),"application/json")};
checkModel();
function sizeCharts(){drawGrowth();drawScatter();renderScenes(performance.now(),true)}
const resizeWatch=new ResizeObserver(()=>{sizeCharts()});["#hero-orbits","#lab-orbits","#growth-chart","#scatter"].forEach(s=>resizeWatch.observe($(s)));
filterCatalogue();updateOrbit();updateAnomalies();updateModels();setMotion(motion);setCounters();sizeCharts();requestAnimationFrame(loop);
