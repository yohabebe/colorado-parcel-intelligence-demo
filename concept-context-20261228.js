"use strict";
const $ = id => document.getElementById(id);
const names = {house:"Single-family home",duplex:"Duplex",townhomes:"Three attached homes",adu:"Home + accessory dwelling concept"};
const keys=["width","depth","front","rear","left","right","height","floors","far","coverage"];
let currentStep=1;
function number(id){const e=$(id);return Math.min(Number(e.max),Math.max(Number(e.min),Number.isFinite(e.valueAsNumber)?e.valueAsNumber:Number(e.min)));}
function sf(n){return Math.round(n).toLocaleString("en-US")+" SF";}
function ft(n){return Number(n.toFixed(1))+" ft";}
function calculate(){
 const W=number("width"),D=number("depth"),F=number("front"),R=number("rear"),L=number("left"),S=number("right"),H=number("height"),request=Math.floor(number("floors")),far=number("far"),cov=number("coverage")/100,lot=W*D,ew=Math.max(0,W-L-S),ed=Math.max(0,D-F-R),envelope=ew*ed;
 const floors=Math.min(request,Math.floor(H/10));const possible=floors>0&&envelope>0&&far>0&&cov>0;
 const maxArea=possible?Math.min(envelope,lot*cov,lot*far/floors):0;
 const scale=possible?Math.sqrt(maxArea/envelope):0,bw=ew*scale,bd=ed*scale,bx=L+(ew-bw)/2,by=R+(ed-bd)/2;
 const gfa=maxArea*floors;
 const limiting= !possible?"No positive building volume under the selected fictional constraints.":(floors<request?"Height reduces the requested floor count. ":"")+(Math.abs(maxArea-envelope)<.01?"Setback envelope limits the footprint.":Math.abs(maxArea-lot*cov)<.01?"Lot coverage limits the footprint.":"FAR limits the footprint.");
 return {W,D,F,R,L,S,H,request,far,cov,lot,ew,ed,envelope,floors:possible?floors:0,maxArea,bw,bd,bx,by,gfa,limiting,possible,type:$("type").value};
}
function label(ctx,t,x,y,color="#485c50",size=12,align="center"){ctx.fillStyle=color;ctx.font=size+"px Arial";ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillText(t,x,y);}
function plan(m){const c=$("site"),ctx=c.getContext("2d"),w=c.width,h=c.height;ctx.clearRect(0,0,w,h);const s=Math.min((w-98)/m.W,(h-95)/m.D),x=(w-m.W*s)/2,y=40;const rect=(a,b,c,d)=>[x+a*s,y+b*s,c*s,d*s];
 ctx.fillStyle="#e7ece4";ctx.fillRect(...rect(0,0,m.W,m.D));ctx.strokeStyle="#829389";ctx.lineWidth=1.5;ctx.strokeRect(...rect(0,0,m.W,m.D));
 if(m.envelope>0){ctx.fillStyle="#cdddcf";ctx.fillRect(...rect(m.L,m.R,m.ew,m.ed));ctx.strokeStyle="#6c8f72";ctx.setLineDash([5,4]);ctx.strokeRect(...rect(m.L,m.R,m.ew,m.ed));ctx.setLineDash([]);}
 if(m.possible){ctx.fillStyle="#527b65";ctx.fillRect(...rect(m.bx,m.by,m.bw,m.bd));ctx.strokeStyle="#315741";ctx.strokeRect(...rect(m.bx,m.by,m.bw,m.bd));let units=m.type==="duplex"?2:m.type==="townhomes"?3:1;if(units>1){ctx.strokeStyle="#edf5ef";for(let i=1;i<units;i++){ctx.beginPath();ctx.moveTo(x+(m.bx+m.bw*i/units)*s,y+m.by*s);ctx.lineTo(x+(m.bx+m.bw*i/units)*s,y+(m.by+m.bd)*s);ctx.stroke();}}if(m.bw*s>70&&m.bd*s>35){label(ctx,"BUILDING",x+(m.bx+m.bw/2)*s,y+(m.by+m.bd/2)*s,"#fff",11);}}
 label(ctx,ft(m.W),w/2,19);ctx.save();ctx.translate(Math.max(14,x-17),y+m.D*s/2);ctx.rotate(-Math.PI/2);label(ctx,ft(m.D),0,0);ctx.restore();
 ctx.fillStyle="#d6dadd";ctx.fillRect(Math.max(7,x-12),y+m.D*s+13,Math.min(w-14,m.W*s+24),27);label(ctx,"FRONT / STREET",w/2,y+m.D*s+26,"#52615d",10);
 if(!m.possible)label(ctx,"No modeled footprint",w/2,h/2,"#7b4838",14);
}
function mass(m){const c=$("mass"),ctx=c.getContext("2d"),w=c.width,h=c.height;ctx.clearRect(0,0,w,h);const top=m.floors*10;
 const s=Math.min(330/(.78*m.W+.66*m.D),290/(.37*m.W+.37*m.D+top*.76));
 const project=(x,y,z=0)=>[(x*.78-y*.66)*s,(x*.37+y*.37-z*.76)*s];
 const all=[project(0,0),project(m.W,0),project(m.W,m.D),project(0,m.D),project(m.bx,m.by,top),project(m.bx+m.bw,m.by,top),project(m.bx+m.bw,m.by+m.bd,top),project(m.bx,m.by+m.bd,top)];
 const minX=Math.min(...all.map(p=>p[0])),maxX=Math.max(...all.map(p=>p[0])),minY=Math.min(...all.map(p=>p[1])),maxY=Math.max(...all.map(p=>p[1]));
 const ox=(w-minX-maxX)/2,oy=(h-minY-maxY)/2;const p=(x,y,z=0)=>{let q=project(x,y,z);return [q[0]+ox,q[1]+oy];};
 function poly(pts,fill,stroke){ctx.beginPath();pts.forEach((q,i)=>i===0?ctx.moveTo(...q):ctx.lineTo(...q));ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=1.4;ctx.stroke();}
 poly([p(0,0),p(m.W,0),p(m.W,m.D),p(0,m.D)],"#e6ebe2","#85958a");
 if(m.envelope>0)poly([p(m.L,m.R),p(m.L+m.ew,m.R),p(m.L+m.ew,m.R+m.ed),p(m.L,m.R+m.ed)],"#cdddcf","#8ba38d");
 if(m.possible){const x=m.bx,y=m.by,a=m.bw,b=m.bd;
 poly([p(x+a,y),p(x+a,y+b),p(x+a,y+b,top),p(x+a,y,top)],"#41634e","#315741");
 poly([p(x,y+b),p(x+a,y+b),p(x+a,y+b,top),p(x,y+b,top)],"#658873","#315741");
 poly([p(x,y,top),p(x+a,y,top),p(x+a,y+b,top),p(x,y+b,top)],"#9bb9a2","#315741");
 ctx.strokeStyle="#c6dacb";ctx.lineWidth=1;
 for(let z=10;z<top;z+=10){ctx.beginPath();ctx.moveTo(...p(x,y+b,z));ctx.lineTo(...p(x+a,y+b,z));ctx.lineTo(...p(x+a,y,z));ctx.stroke();}
 let units=m.type==="duplex"?2:m.type==="townhomes"?3:1;for(let i=1;i<units;i++){let xx=x+a*i/units;ctx.strokeStyle="#385f47";ctx.beginPath();ctx.moveTo(...p(xx,y,top));ctx.lineTo(...p(xx,y+b,top));ctx.lineTo(...p(xx,y+b,0));ctx.stroke();}
 label(ctx,ft(top)+" modeled height",w/2,25,"#42634e",13);}
 else label(ctx,"No modeled building",w/2,25,"#7b4838",13);
 label(ctx,"CONCEPTUAL VOLUME • NOT AN APPROVED DESIGN",w/2,h-15,"#65796b",10);
}
const layoutEditor=URBNLayout.mount(document.getElementById('layoutEditor'),{"key": "urbn-layout-parcel-public", "roadmap": ["Verify Denver/Aurora parcel lookup and identity against assessor records", "Add measured irregular parcel envelopes, actual frontage and placement controls", "Compare multiple building types; export dimensioned layouts and development opportunity reports"]});
function render(){const m=calculate();layoutEditor.setSize(m.bw,m.bd);const ratio=m.gfa/m.lot,coverage=m.maxArea/m.lot*100;const vals={conceptName:names[m.type],lotArea:sf(m.lot),envelopeArea:sf(m.envelope),footArea:sf(m.maxArea),gfa:sf(m.gfa),modelHeight:ft(m.floors*10),modelFloors:String(m.floors),modelFar:ratio.toFixed(2),modelCover:coverage.toFixed(1)+"%",constraintNote:m.limiting+(m.type==="adu"?" Accessory dwelling placement is not separately modeled.":""),decision:m.possible?"Concept fits within the entered geometric assumptions only.":"No positive building volume under the entered assumptions.",reportType:names[m.type],reportLot:sf(m.lot),reportGfa:sf(m.gfa),reportHeight:m.floors+" / "+ft(m.floors*10)};Object.entries(vals).forEach(([k,v])=>$(k).textContent=v);plan(m);mass(m);return m;}
function step(n){currentStep=n;document.querySelectorAll(".step").forEach(x=>x.hidden=x.id!=="step"+n);document.querySelectorAll(".steps button").forEach(x=>{const active=Number(x.dataset.step)===n;x.classList.toggle("active",active);if(active)x.setAttribute("aria-current","step");else x.removeAttribute("aria-current");});render();}
document.querySelectorAll("[data-step]").forEach(b=>b.addEventListener("click",()=>step(Number(b.dataset.step))));
document.querySelectorAll("[data-lot]").forEach(b=>b.addEventListener("click",()=>{const [w,d]=b.dataset.lot.split(",");$("width").value=w;$("depth").value=d;document.querySelectorAll("[data-lot]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));render();}));
keys.forEach(k=>{$(k).addEventListener("input",()=>{if(k==="width"||k==="depth")document.querySelectorAll("[data-lot]").forEach(x=>x.setAttribute("aria-pressed","false"));render();});$(k).addEventListener("change",()=>{$(k).value=number(k);render();});});$("type").addEventListener("change",render);
function download(name,content){const url=URL.createObjectURL(new Blob([content],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$("brief").addEventListener("click",()=>{const m=render();URBNReport.download("URBNinfill-concept-brief.pdf",{title:"Residential Concept Brief",subtitle:"Fictional lot - original sample study",sections:[{title:"Development scenario",figure:URBNReport.envelopeFigure({width:m.W,depth:m.D,side:(m.L+m.S)/2,left:m.L,front:m.F,rear:m.R},{ew:Math.max(0,m.W-m.L-m.S),ed:Math.max(0,m.D-m.F-m.R),envelope:m.envelope,footprint:m.maxArea,usableFloors:m.floors,height:m.floors*10,gross:m.gfa}),notes:["URBNINFILL | COLORADO PARCEL INTELLIGENCE","ILLUSTRATIVE CONCEPT BRIEF — NOT FOR PERMIT OR CONSTRUCTION","","Building concept: "+names[m.type],"Fictional lot: "+ft(m.W)+" x "+ft(m.D)+" | "+sf(m.lot),"Setbacks (front/rear/left/right): "+[m.F,m.R,m.L,m.S].map(ft).join(" / "),"Assumptions: height "+ft(m.H)+", requested floors "+m.request+", FAR "+m.far+", lot coverage "+(m.cov*100)+"%","Setback envelope: "+sf(m.envelope),"Modeled footprint: "+sf(m.maxArea),"Gross floor area: "+sf(m.gfa),"Modeled floors: "+m.floors+"; modeled height: "+ft(m.floors*10),"Effective FAR: "+(m.gfa/m.lot).toFixed(2),"Limiting condition: "+m.limiting,"","DUE DILIGENCE","Verify survey, existing site conditions, official zoning and building code, allowed uses, access, parking, easements, utilities and engineering.","No live property records, approvals, costs, unit yield or professional feasibility analysis included."]},URBNReport.professionalSection("concept",["Fictional scenario only. Begin with a verified property before requesting site-specific feasibility."])]});});
$("feedbackDownload").addEventListener("click",()=>download("URBNinfill-parcel-demo-feedback.txt",["Colorado Parcel Intelligence | Public demo feedback","Role: "+$("role").value,"Usefulness: "+$("rating").value,"Feedback: "+$("comments").value].join("\n")));
render();
