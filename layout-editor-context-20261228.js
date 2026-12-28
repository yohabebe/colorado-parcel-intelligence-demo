(function(root){
"use strict";
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), MIN=.08, LIMIT=32;
const USES=["","Bedroom","Bathroom","Living / recreation","Kitchen","Office","Storage","Mechanical","Circulation","Other"];
const EDGES=["top","right","bottom","left"];
function setRoom(t,id,name,use){const n=nodeAt(t,id);if(!n||n.axis||typeof name!=="string"||!USES.includes(use))return false;n.name=name.trim().slice(0,40);n.use=use;return true;}
function edgeSize(z,edge,w,d){return ["top","bottom"].includes(edge)?z.w*w:z.h*d;}
function isOutside(z,e){return Math.abs(({top:z.y,left:z.x,bottom:1-z.y-z.h,right:1-z.x-z.w})[e])<1e-8;}
function setOpening(t,id,z,edge,type,width,position,w,d){const n=nodeAt(t,id);if(!n||n.axis||!EDGES.includes(edge)||!["door","window"].includes(type)||!Number.isFinite(width)||width<.5||width>edgeSize(z,edge,w,d)||!Number.isFinite(position)||position<0||position>100||(type==="window"&&!isOutside(z,edge)))return false;const list=n.openings||[];n.openings=[...list.filter(x=>x.edge!==edge),{edge,type,width,position}];return true;}
const initial=()=>({axis:"x",ratio:.5,a:{},b:{}});
const clone=t=>JSON.parse(JSON.stringify(t));
function nodeAt(t,id){for(const bit of id.slice(1))t=t?.[bit==="0"?"a":"b"];return t;}
function geometry(t,w,d){
 const zones=[],lines=[];
 function walk(n,id,x,y,rw,rh){
  if(!n.axis){zones.push({id,x,y,w:rw,h:rh,area:rw*w*rh*d,name:n.name||'',use:n.use||'',openings:n.openings||[]});return;}
  lines.push({id,axis:n.axis,ratio:n.ratio,x,y,w:rw,h:rh});
  if(n.axis==="x"){const a=rw*n.ratio;walk(n.a,id+"0",x,y,a,rh);walk(n.b,id+"1",x+a,y,rw-a,rh);}
  else{const a=rh*n.ratio;walk(n.a,id+"0",x,y,rw,a);walk(n.b,id+"1",x,y+a,rw,rh-a);}
 }
 walk(t,"r",0,0,1,1);return {zones,lines};
}
function split(t,id,axis){
 const n=nodeAt(t,id);if(!n||n.axis||!["x","y"].includes(axis)||geometry(t,1,1).zones.length>=LIMIT)return false;
 if(n.openings?.length)return false;const a={};if(n.name)a.name=n.name;if(n.use)a.use=n.use;delete n.name;delete n.use;delete n.openings;Object.assign(n,{axis,ratio:.5,a,b:{}});return true;
}
function move(t,id,r){const n=nodeAt(t,id);if(!n?.axis||!Number.isFinite(r))return false;n.ratio=clamp(r,MIN,1-MIN);return true;}
function merge(t,id){const n=nodeAt(t,id);if(!n?.axis||n.a.axis||n.b.axis||n.a.openings?.length||n.b.openings?.length)return false;const name=n.a.name||n.b.name,use=n.a.use||n.b.use;delete n.axis;delete n.ratio;delete n.a;delete n.b;if(name)n.name=name;if(use)n.use=use;return true;}
function validTree(t){
 let count=0;function check(n,depth){if(!n||typeof n!=="object"||Array.isArray(n)||depth>31||++count>LIMIT*2-1)return false;if(!n.axis)return Object.keys(n).every(k=>["name","use","openings"].includes(k))&&(n.name===undefined||typeof n.name==="string"&&n.name.length<=40)&&(n.use===undefined||USES.includes(n.use))&&(n.openings===undefined||Array.isArray(n.openings)&&n.openings.length<=4&&new Set(n.openings.map(x=>x?.edge)).size===n.openings.length&&n.openings.every(x=>x&&EDGES.includes(x.edge)&&["door","window"].includes(x.type)&&Number.isFinite(x.width)&&x.width>=.5&&Number.isFinite(x.position)&&x.position>=0&&x.position<=100));return ["x","y"].includes(n.axis)&&Number.isFinite(n.ratio)&&n.ratio>0&&n.ratio<1&&check(n.a,depth+1)&&check(n.b,depth+1);}
 return check(t,0);
}
function migrate(data){
 const clean=xs=>Array.isArray(xs)?[...new Set(xs.filter(Number.isFinite).map(v=>clamp(v,.05,.95)))].sort((a,b)=>a-b).slice(0,4):[];
 const x=clean(data.x),y=clean(data.y);
 function chain(vals,axis,leaf,start=0){if(!vals.length)return leaf();const [v,...rest]=vals;return {axis,ratio:(v-start)/(1-start),a:leaf(),b:chain(rest,axis,leaf,v)};}
 return chain(x,"x",()=>chain(y,"y",()=>({})));
}
function mount(container,options={}){
 if(!container)return {setSize(){},snapshot(){return []}};
 if(container._urbnLayout)return container._urbnLayout;
 const key=options.key||"urbn-layout",roadmap=options.roadmap||["Site and measurement verification","Room program and dimension checks","Saved layouts and project reports"];
 const startingTree=()=>options.singleSpace?{}:initial();
 let tree=startingTree(),selected=options.singleSpace?"r":null,w=0,d=0,active=null,history=[];
 try{const data=JSON.parse(localStorage.getItem(key));if(data?.tree&&validTree(data.tree))tree=data.tree;else if(data&&Array.isArray(data.x)&&Array.isArray(data.y))tree=migrate(data);}catch{}
 if(tree.axis)selected=null;
 const fmt=n=>Math.round(n).toLocaleString("en-US"),ft=n=>n.toFixed(1);
 const persist=()=>{try{localStorage.setItem(key,JSON.stringify({version:3,tree}))}catch{}};
 function remember(){history.push({tree:clone(tree),selected});if(history.length>30)history.shift();}
 if(!document.getElementById("urbn-layout-style")){
  const style=document.createElement("style");style.id="urbn-layout-style";style.textContent="\n.urbn-layout{margin:16px 0;padding:18px;border:1px solid #d4ddd3;background:#fff;color:#253a30;border-radius:6px;min-width:0;font-family:inherit}.urbn-layout h3{margin:0 0 7px;font-size:19px}.urbn-layout p{margin:5px 0 12px;color:#596b60;font-size:13px;line-height:1.5}.ul-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(190px,.7fr);gap:16px;align-items:start}.ul-stage{padding:10px;background:#edf1e9;border:1px solid #d9e2d6;display:flex;justify-content:center;align-items:center;min-height:175px;overflow:hidden}.ul-plan{width:100%;max-width:100%;position:relative;background:#e3eadf;border:2px solid #3c6550;isolation:isolate;touch-action:none}.ul-zone{position:absolute;display:grid;place-content:center;overflow:hidden;white-space:nowrap;text-align:center;font-size:clamp(10px,1.6vw,12px);line-height:1.2;color:#254735;border:1px solid rgba(59,91,70,.24);pointer-events:auto;cursor:pointer}.ul-zone small{display:block;font-size:10px}.ul-divider{position:absolute;z-index:2;background:transparent;border:0!important;padding:0!important;margin:0!important;border-radius:0!important;touch-action:none;display:flex;align-items:center;justify-content:center;box-shadow:none!important}.ul-divider::before{content:\"\";display:block;position:absolute;background:#b85f33}.ul-divider.v{width:20px;transform:translateX(-50%);cursor:ew-resize}.ul-divider.v::before{width:3px;height:100%}.ul-divider.h{height:20px;transform:translateY(-50%);cursor:ns-resize}.ul-divider.h::before{height:3px;width:100%}.ul-divider::after{content:\"\";display:block;width:12px;height:12px;background:#fff;border:2px solid #b85f33;border-radius:50%;position:relative}.ul-divider:focus-visible,.ul-divider.dragging{outline:2px solid #b85f33;outline-offset:2px}.ul-buttons{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px}.ul-buttons button,.ul-row button{background:#fff;color:#294a38;border:1px solid #abbcae;padding:7px 9px!important;line-height:1.1;min-height:32px;width:auto!important;font-size:12px!important;cursor:pointer}.ul-buttons button:disabled{opacity:.45;cursor:not-allowed}.ul-row{display:grid;grid-template-columns:1fr auto;gap:7px;margin:7px 0;align-items:center}.ul-row label{font-size:12px;color:#3f5c4b;display:block}.ul-row input[type=range]{display:block;width:100%;padding:0!important;margin:4px 0 0!important;min-height:22px;accent-color:#376449;cursor:ew-resize}.ul-cap{font-size:12px;color:#506659;margin:8px 0;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}.ul-areas{max-height:150px;overflow:auto;border-top:1px solid #dce4d8;padding-top:5px;margin-top:10px;font-size:12px}.ul-area{display:flex;justify-content:space-between;padding:3px 0;gap:10px}.ul-roadmap{margin-top:14px;border-top:1px solid #dce4d8;padding-top:11px}.ul-roadmap strong{font-size:13px}.ul-roadmap ol{margin:6px 0;padding-left:20px;font-size:12px;color:#526359}.ul-roadmap li{margin:4px 0}@media(max-width:620px){.ul-grid{grid-template-columns:1fr}.urbn-layout{padding:13px}} .ul-zone{font-family:inherit;padding:2px!important;margin:0!important;border-radius:0!important;min-width:0;min-height:0;width:auto;box-shadow:none!important;z-index:1}.ul-zone[aria-pressed=true]{outline:3px solid #367358;outline-offset:-4px;background:#b6d4b5!important;z-index:1}.ul-zone:hover{filter:brightness(.97)}.ul-zone:focus-visible{outline:3px solid #255b42;outline-offset:-3px}.ul-area{width:100%;background:white;border:0;border-bottom:1px solid #e6ebe2;cursor:pointer;text-align:left;color:#294a38;font-family:inherit}.ul-area[aria-pressed=true]{background:#dcebd9;font-weight:bold}.ul-selected{padding:9px 10px;background:#edf2e8;border:1px solid #d4dfd3;margin:0 0 10px;font-size:13px;color:#2c513c;font-weight:600}.ul-plan button[hidden]{display:none!important}.ul-areas{max-height:210px}.ul-divider{min-height:0!important;min-width:0!important;max-width:none!important}.ul-divider::after{flex-shrink:0}.ul-sliders{max-height:340px;overflow:auto}.ul-row button:disabled{opacity:.5;cursor:not-allowed}";style.textContent+=".ul-room{border:1px solid #d4dfd3;padding:10px;margin:10px 0;background:#f5f7f2}.ul-room label{display:block;font-size:12px;margin:5px 0}.ul-room input,.ul-room select,.ul-precise{width:100%;box-sizing:border-box;padding:5px!important;min-height:30px;font-size:12px}.ul-room-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}.ul-room [data-ul-message]{font-size:12px;min-height:16px;margin:4px 0}.ul-mark{position:absolute;z-index:3;pointer-events:none;background:#21698c;border:1px solid white;box-sizing:border-box}.ul-mark.door{background:#c77a36}.ul-mark.invalid{background:#be273c}.ul-zone .ul-name{white-space:normal;overflow-wrap:anywhere;max-width:100%}.ul-room button{width:auto!important}.ul-precise{margin:4px 0}";document.head.appendChild(style);
 }
 container.classList.add("urbn-layout");container.innerHTML='<h3>Interactive space layout</h3><p>1. Select a space in the plan. 2. Add a vertical or horizontal divider. 3. Drag the orange handle or enter a precise distance. Name spaces and place conceptual opening markers.</p><div class="ul-grid"><div><div class="ul-stage"><div class="ul-plan" role="group" aria-label="Editable conceptual layout"></div></div><div class="ul-cap"><span data-ul-dim></span><strong data-ul-total></strong></div><div class="ul-areas" aria-label="Select a space"></div></div><div><div class="ul-selected" role="status">Select a space to add a divider.</div><div class="ul-buttons"><button type="button" data-ul-add="x">Add vertical</button><button type="button" data-ul-add="y">Add horizontal</button><button type="button" data-ul-undo>Undo</button><button type="button" data-ul-reset>Reset dividers</button></div><div class="ul-room"><strong>Selected room</strong><label>Name<input type="text" data-ul-name maxlength="40" placeholder="e.g. Bedroom 1"></label><label>Function<select data-ul-use></select></label><div class="ul-buttons"><button type="button" data-ul-apply>Apply room details</button></div><strong>Opening marker</strong><div class="ul-room-grid"><label>Edge<select data-ul-edge><option value="top">Top</option><option value="right">Right</option><option value="bottom">Bottom</option><option value="left">Left</option></select></label><label>Type<select data-ul-type><option value="door">Door</option><option value="window">Window</option></select></label><label>Width (ft)<input type="number" data-ul-width min=".5" step=".1" value="3"></label><label>Position (%)<input type="number" data-ul-pos min="0" max="100" step="1" value="50"></label></div><div class="ul-buttons"><button type="button" data-ul-opening>Add / replace</button><button type="button" data-ul-clear-opening>Remove on edge</button></div><p data-ul-message aria-live="polite"></p><p>Orange = door; blue = window. Windows only on the exterior perimeter. Markers do not model wall thickness, swings, egress or code clearance.</p></div><div class="ul-sliders"></div><div class="ul-buttons"><button type="button" data-ul-export>Download layout</button></div><p>Each divider stays within the selected space. Moving a parent divider resizes its connected subspaces. Schematic only: excludes wall thickness, structure, stairs and code clearances.</p></div></div><div class="ul-roadmap"><strong>Next release • test → deploy → review → fix</strong><ol></ol></div>';
 const $=s=>container.querySelector(s),plan=$(".ul-plan"),stage=$(".ul-stage"),sliders=$(".ul-sliders"),areas=$(".ul-areas"),dim=$("[data-ul-dim]"),total=$("[data-ul-total]"),selection=$(".ul-selected");
 roadmap.forEach(t=>{const li=document.createElement("li");li.textContent=t;$(".ul-roadmap ol").append(li)});
 USES.forEach(u=>{const o=document.createElement("option");o.value=u;o.textContent=u||"Not specified";$("[data-ul-use]").append(o)});
 const roomName=$("[data-ul-name]"),roomUse=$("[data-ul-use]"),roomMessage=$("[data-ul-message]");
 function syncRoom(){const n=selected&&nodeAt(tree,selected);roomName.value=n&&!n.axis?n.name||"":"";roomUse.value=n&&!n.axis?n.use||"":"";roomMessage.textContent="";}
 const zoneEls=new Map(),areaEls=new Map(),lineEls=new Map();
 const valid=()=>w>0&&d>0;
 const state=()=>geometry(tree,w,d);
 const label=(axis)=>axis==="x"?"Vertical":"Horizontal";
 const make=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt)x.textContent=txt;return x;};
 function select(id){if(!valid()||!state().zones.some(z=>z.id===id))return;selected=id;syncRoom();paint();}
 function add(axis){if(!valid()||!selected||nodeAt(tree,selected)?.axis)return;if(state().zones.length>=LIMIT)return;remember();if(split(tree,selected,axis)){selected+="0";rebuild();persist();}else history.pop();}
 function adjust(id,val){if(!valid())return;if(move(tree,id,val)){paint();persist();}}
 function rebuild(){
  active=null;plan.replaceChildren();sliders.replaceChildren();areas.replaceChildren();zoneEls.clear();areaEls.clear();lineEls.clear();
  const {zones,lines}=state();
  zones.forEach((z,i)=>{
   const name="Space "+(i+1),b=make("button","ul-zone"),nm=make("span","ul-name"),sm=make("small"),row=make("button","ul-area"),rn=make("span"),value=make("strong");
   b.type=row.type="button";b.dataset.space=z.id;row.dataset.spaceList=z.id;b.append(nm,sm);row.append(rn,value);
   b.onclick=row.onclick=()=>select(z.id);plan.append(b);areas.append(row);zoneEls.set(z.id,{b,sm,nm,name});areaEls.set(z.id,{row,value,rn});
  });
  lines.forEach((l,i)=>{
   const name=label(l.axis)+" divider "+(i+1),b=make("button","ul-divider "+(l.axis==="x"?"v":"h")),row=make("div","ul-row"),lab=make("label",null,name+" "),out=make("span"),range=make("input"),precise=make("input","ul-precise"),rem=make("button",null,"Remove");
   b.type=rem.type="button";b.dataset.line=l.id;b.setAttribute("aria-label",name);range.type="range";range.min=MIN*100;range.max=(1-MIN)*100;range.step=".5";range.dataset.range=l.id;range.setAttribute("aria-label",name+" position");rem.setAttribute("aria-label","Remove "+name);precise.type="number";precise.step=".01";precise.setAttribute("aria-label",name+" precise distance in feet");precise.title="Distance from selected parent space edge in feet";
   b.addEventListener("pointerdown",e=>{if(!valid()||(e.pointerType==="mouse"&&e.button!==0))return;remember();active={id:l.id,pointer:e.pointerId};b.setPointerCapture(e.pointerId);b.classList.add("dragging");e.preventDefault();});
   b.addEventListener("pointermove",e=>{if(active?.id!==l.id||active.pointer!==e.pointerId)return;const p=state().lines.find(v=>v.id===l.id),r=plan.getBoundingClientRect(),innerW=plan.clientWidth,innerH=plan.clientHeight;if(!p||!innerW||!innerH)return;const x=(e.clientX-r.left-plan.clientLeft)/innerW,y=(e.clientY-r.top-plan.clientTop)/innerH;adjust(l.id,l.axis==="x"?(x-p.x)/p.w:(y-p.y)/p.h);});
   const end=()=>{if(active?.id===l.id){active=null;b.classList.remove("dragging");paint();}};b.addEventListener("pointerup",end);b.addEventListener("pointercancel",end);b.addEventListener("lostpointercapture",end);
   b.addEventListener("keydown",e=>{if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)&&valid()){e.preventDefault();remember();adjust(l.id,nodeAt(tree,l.id).ratio+(["ArrowLeft","ArrowUp"].includes(e.key)?-.01:.01));}});
   range.addEventListener("pointerdown",()=>remember());range.addEventListener("keydown",e=>{if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End","PageUp","PageDown"].includes(e.key))remember();});range.addEventListener("input",()=>adjust(l.id,+range.value/100));
   precise.onchange=()=>{const p=state().lines.find(v=>v.id===l.id),extent=p&&(p.axis==="x"?w*p.w:d*p.h);if(!extent||precise.value===""||!Number.isFinite(+precise.value)){paint();return;}remember();adjust(l.id,+precise.value/extent);precise.value=(extent*nodeAt(tree,l.id).ratio).toFixed(2);paint();};
   rem.onclick=()=>{const n=nodeAt(tree,l.id);if(n.a.axis||n.b.axis||n.a.openings?.length||n.b.openings?.length)return;remember();if(merge(tree,l.id)){selected=l.id;rebuild();persist();}else history.pop();};
   lab.append(out,range,precise);row.append(lab,rem);sliders.append(row);plan.append(b);lineEls.set(l.id,{b,range,precise,out,rem,name});
  });
  syncRoom();paint();
 }
 function paint(){
  const ok=valid(),{zones,lines}=state();dim.textContent=ok?ft(w)+" × "+ft(d)+" ft":"Set valid dimensions";total.textContent=ok?fmt(w*d)+" SF gross":"0 SF";
  const width=Math.max(48,stage.clientWidth-24||320),s=ok?Math.min(width/w,310/d):1;
  plan.style.width=(ok?Math.max(1,w*s):Math.min(width,260))+"px";plan.style.height=(ok?Math.max(1,d*s):140)+"px";
  const picked=zones.find(z=>z.id===selected);
  zones.forEach((z,i)=>{
   const entry=zoneEls.get(z.id),{b,sm,nm}=entry,{row,value,rn}=areaEls.get(z.id);const name=z.name||z.use||"Space "+(i+1);entry.name=name;nm.textContent=name;rn.textContent=name+(z.name&&z.use?" · "+z.use:"");
   Object.assign(b.style,{left:z.x*100+"%",top:z.y*100+"%",width:z.w*100+"%",height:z.h*100+"%",background:["#dbe8d9","#c9dece","#e8eddd","#bcd5c0"][i%4]});b.hidden=row.hidden=!ok;
   const on=selected===z.id;b.setAttribute("aria-pressed",on);row.setAttribute("aria-pressed",on);
   sm.textContent=value.textContent=fmt(z.area)+" SF";b.querySelectorAll(".ul-mark").forEach(x=>x.remove());for(const o of z.openings){const edge=edgeSize(z,o.edge,w,d);if(!edge)continue;const fraction=Math.min(100,o.width/edge*100),start=(100-fraction)*o.position/100;const mark=make("span","ul-mark "+o.type+(o.width>edge?" invalid":""));mark.title=o.type+" "+ft(o.width)+" ft"+(o.width>edge?" — exceeds edge; revise":"");if(["top","bottom"].includes(o.edge))Object.assign(mark.style,{left:start+"%",width:fraction+"%",height:"6px",[o.edge]:"0"});else Object.assign(mark.style,{top:start+"%",height:fraction+"%",width:"6px",[o.edge]:"0"});b.append(mark);}b.setAttribute("aria-label",name+", "+fmt(z.area)+" square feet");row.setAttribute("aria-label","Select "+name+", "+fmt(z.area)+" square feet");
  });
  lines.forEach(l=>{
   const {b,range,precise,out,rem}=lineEls.get(l.id),n=nodeAt(tree,l.id);
   if(l.axis==="x"){Object.assign(b.style,{left:(l.x+l.w*l.ratio)*100+"%",top:l.y*100+"%",height:l.h*100+"%"});}
   else{Object.assign(b.style,{left:l.x*100+"%",top:(l.y+l.h*l.ratio)*100+"%",width:l.w*100+"%"});}
   b.hidden=!ok;range.disabled=!ok;range.value=l.ratio*100;out.textContent=ft((l.axis==="x"?w*l.w:d*l.h)*l.ratio)+" ft · "+Math.round(l.ratio*100)+"%";
   const extent=l.axis==="x"?w*l.w:d*l.h;precise.min=(extent*MIN).toFixed(3);precise.max=(extent*(1-MIN)).toFixed(3);precise.disabled=!ok;if(document.activeElement!==precise)precise.value=(extent*l.ratio).toFixed(2);b.setAttribute("aria-valuetext",out.textContent);rem.disabled=!!(n.a.axis||n.b.axis||n.a.openings?.length||n.b.openings?.length);rem.title=rem.disabled?"Remove nested dividers or opening markers first":"Merge adjacent spaces (combine labels)";
  });
  selection.textContent=!ok?"Enter valid dimensions to edit.":picked?zoneEls.get(picked.id).name+" selected · "+ft(picked.w*w)+" × "+ft(picked.h*d)+" ft · "+fmt(picked.area)+" SF":"Select a space to add a divider.";
  container.querySelectorAll("[data-ul-add]").forEach(b=>{b.disabled=!ok||!picked||zones.length>=LIMIT||!!picked.openings.length;b.title=picked?.openings.length?"Remove opening markers before subdividing this room":"";});
  container.querySelectorAll(".ul-room input,.ul-room select,.ul-room button").forEach(el=>el.disabled=!ok||!picked);
  if(picked?.openings.some(o=>o.width>edgeSize(picked,o.edge,w,d)))roomMessage.textContent="An opening is wider than its current edge. Revise the marker or room dimensions.";
  $("[data-ul-undo]").disabled=!history.length;$("[data-ul-export]").disabled=!ok;
 }
 $("[data-ul-apply]").onclick=()=>{if(!selected||!valid())return;remember();if(setRoom(tree,selected,roomName.value,roomUse.value)){paint();persist();roomMessage.textContent="Room details saved.";}else history.pop();};
 $("[data-ul-opening]").onclick=()=>{const z=state().zones.find(x=>x.id===selected);if(!z||!valid())return;const edge=$("[data-ul-edge]").value,type=$("[data-ul-type]").value,width=Number($("[data-ul-width]").value),pos=$("[data-ul-pos]").value;
  remember();if(pos!==""&&setOpening(tree,selected,z,edge,type,width,Number(pos),w,d)){paint();persist();roomMessage.textContent="Marker placed on "+edge+" edge.";}else{history.pop();roomMessage.textContent="Choose a valid width and position; windows must touch the exterior perimeter.";paint();}};
 $("[data-ul-clear-opening]").onclick=()=>{const n=selected&&nodeAt(tree,selected);if(!n||n.axis)return;const edge=$("[data-ul-edge]").value;if(!n.openings?.some(o=>o.edge===edge)){roomMessage.textContent="No marker on that edge.";return;}remember();n.openings=n.openings.filter(o=>o.edge!==edge);roomMessage.textContent="Marker removed.";paint();persist();};
 container.querySelectorAll("[data-ul-add]").forEach(b=>b.onclick=()=>add(b.dataset.ulAdd));
 $("[data-ul-reset]").onclick=()=>{remember();tree=startingTree();selected=options.singleSpace?"r":null;rebuild();persist();};
 $("[data-ul-undo]").onclick=()=>{const prev=history.pop();if(!prev)return;tree=prev.tree;selected=prev.selected;rebuild();persist();};
 $("[data-ul-export]").onclick=()=>{if(!valid())return;const {zones,lines}=state(),data=["URBNinfill | Conceptual layout",ft(w)+" × "+ft(d)+" ft; gross "+fmt(w*d)+" SF",...zones.map((z,i)=>(z.name||"Space "+(i+1))+(z.use?" ("+z.use+")":"")+": "+ft(z.w*w)+" × "+ft(z.h*d)+" ft; "+fmt(z.area)+" SF"+z.openings.map(o=>"; "+o.type+" on "+o.edge+", "+ft(o.width)+" ft, position "+o.position+"%"+(o.width>edgeSize(z,o.edge,w,d)?" [WIDTH EXCEEDS EDGE]":"")).join("")),...lines.map((l,i)=>label(l.axis)+" divider "+(i+1)+": "+ft((l.axis==="x"?w*l.w:d*l.h)*l.ratio)+" ft from local space edge ("+Math.round(l.ratio*100)+"%)"),"Concept only. Not a measured plan, legal or code determination, or construction document."];
 URBNReport.download("URBNinfill_Concept_Layout.pdf",{title:"Conceptual Space Layout",subtitle:"URBNinfill / preliminary layout",sections:[{title:"Space plan and divider schedule",figure:URBNReport.planFigure(zones,w,d),notes:data},URBNReport.professionalSection("layout",["Review room dimensions, circulation, openings, structure and applicable residential codes."])]});};
 if(typeof ResizeObserver!=="undefined")new ResizeObserver(paint).observe(stage);
 const api={setSize(a,b){const nw=Math.max(0,Number(a)||0),nd=Math.max(0,Number(b)||0);if(nw!==w||nd!==d){w=nw;d=nd;paint();}},snapshot:()=>state().zones,reset(){tree=startingTree();selected=options.singleSpace?"r":null;history=[];rebuild();persist();}};container._urbnLayout=api;rebuild();return api;
}
const api={mount,geometry,split,move,merge,initial,migrate,validTree,setRoom,setOpening,edgeSize,isOutside};if(typeof module==="object"&&module.exports)module.exports=api;else root.URBNLayout=api;
})(typeof globalThis!=="undefined"?globalThis:this);

