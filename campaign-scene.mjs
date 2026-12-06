import {slabOf, cylinder, iso, segment, pathOf} from "./vendor/anatomy/iso-kit.mjs";

const root=document.querySelector("#world-scene");
const p={origin:[352,245],scale:2.08,azimuth:40,elevation:30};
const palettes={
  tile:["#c5bcd6","#c9bfdb","#dbd3e8","#e9e2f1","#f4eef8"],
  wall:["#cabead","#c7b49d","#dfcbb5","#eee0d0","#f7efe5"],
  trim:["#b4a3c2","#b09dbf","#d9c8e5","#eddeef","#f8f1f8"],
  sage:["#779488","#829f93","#a1b9a7","#bdcdb7","#dbe6cf"],
  box:["#ae8f6a","#af8a66","#c8a586","#e4c7a1","#f2d7b3"],
  clay:["#ae7772","#b88172","#ce9884","#e4b399","#ecc5aa"]
};
function solid(paths,tone){
  const [base,...shades]=palettes[tone];
  return `<path d="${paths.fill}" fill="${base}"/>${paths.shades.map((d,i)=>d?`<path d="${d}" fill="${shades[i]}"/>`:"").join("")}
    <path d="${paths.top}" fill="${shades[3]}"/><path d="${paths.crease}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".7"/>
    <path d="${paths.outline}" fill="none" stroke="#766779" stroke-width=".55" stroke-linejoin="round"/>`;
}
const block=(x,y,z,w,d,h,tone,r=1)=>solid(slabOf({x,y,w,d,r},z,h,p,4,.7),tone);
const pill=(x,y,z,r,h,tone)=>solid(cylinder(x,y,r,z,h,p,21,0),tone);
const polygon=(points,fill,extra="")=>`<path d="${pathOf(points.map(q=>iso(q,p)),true)}" fill="${fill}" ${extra}/>`;
const facade=(a,b,z,top,fill,y=28.2)=>polygon([[a,y,z],[b,y,z],[b,y,top],[a,y,top]],fill);
const side=(a,b,z,top,fill,x=60.1)=>polygon([[x,a,z],[x,b,z],[x,b,top],[x,a,top]],fill);
const line=(a,b,stroke,width)=>`<path d="${segment(a,b,p)}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"/>`;
function canopy(){
  const end=44,z=48;
  const awning=Array.from({length:12},(_,i)=>{
    const a=-58+i*9.65,b=a+9.65, fill=i%2?"#ae8dc7":"#f2e4f1";
    return polygon([[a,28.4,66],[b,28.4,66],[b,end,z],[a,end,z]],fill);
  }).join("");
  const fringe=Array.from({length:12},(_,i)=>{
    const a=-58+i*9.65,b=a+9.65,m=(a+b)/2;
    return polygon([[a,end,z],[b,end,z],[b,end,z-2],[m,end,z-5],[a,end,z-2]],i%2?"#9c7db5":"#e9d8eb");
  }).join("");
  return awning+fringe+line([-58,end,z],[58,end,z],"#9b7bae",.6);
}
function storefront(){
  let front=facade(-54,6,11,54,"#b69eaa")+facade(-51,3,15,51,"url(#window-glass)",28.35)
    +facade(12,49,3,54,"#a28a9e")+facade(15,46,5,51,"#5e526e",28.35)
    +facade(18,43,17,49,"url(#window-glass)",28.46)
    +facade(18,43,7,15,"#71617c",28.48)+facade(-52,4,15,17,"#e1c6ad",28.53)
    +facade(-52,4,28,30,"#c0a28e",28.58)
    +facade(-52,4,40,41,"#d1b4a2",28.58);
  for(const [x,z,w,h,fill] of [[-45,17,5,10,"#d7b584"],[-38,17,6,8,"#b7b6cc"],[-29,17,10,7,"#eed3b0"],
    [-14,17,5,10,"#cdc3da"],[-5,17,5,11,"#a8b8a3"],[-41,30,5,8,"#aaa3c2"],[-28,30,8,8,"#c6a68a"],[-15,30,7,7,"#b7c0ab"]]){
    front+=facade(x,x+w,z,z+h,fill,28.65);
  }
  front+=facade(-24,-22,15,51,"#ddc6bd",28.75)
    +line([37,28.8,26],[37,28.8,23],"#f2dcb0",2.2)
    +facade(26,34,37,43,"#eee3cb",28.52)
    +polygon([[-49,28.74,49],[-39,28.74,49],[-51,28.74,35],[-51,28.74,43]],"#f6f0f7",'opacity=".35"')
    +facade(-51,51,69,80,"#aa8eb8",28.6)+facade(-49,49,71,78,"#efe3f0",28.75);
  const sign=[-12,-6,0,6,12].map((x,i)=>facade(x-2,x+2,73,75+(i%2),i===2?"#9b7db4":"#ba9fc8",28.8)).join("");
  return block(-65,-33,2,130,66,3,"wall",2)+block(-60,-28,5,120,56,77,"wall",1)
    +side(-16,15,23,52,"#b395aa")+side(-13,12,26,49,"url(#window-glass)",60.25)
    +side(-2,0,26,49,"#dec8bb",60.45)
    +block(-63,-31,81,126,62,6,"trim",2)+block(-59,-27,87,118,54,2,"trim",2)
    +front+sign+canopy()+block(12,28.5,2,38,7,2.4,"wall",1);
}
function planter(x,y){
  const leaf=(dx,dy,z,fill)=>polygon([[x,y,14],[x+dx,y+dy,z],[x+dx*.74,y+dy*.88,z+4],[x+dx*.35,y+dy*.43,z+2]],fill);
  return pill(x,y,3,5.8,8.7,"clay")+
    leaf(-9,-1,23,"#739482")+leaf(7,-3,26,"#869e88")+leaf(6,5,20,"#a2b39a")+leaf(-1,1,29,"#8baa91");
}
function parcels(orders){
  const count=Math.min(6,Math.ceil(Math.sqrt(Number(orders)||0)/2.8));
  const spots=[[75,27,2],[86,34,2],[75,37,2],[86,44,2],[75,37,9],[86,44,9]];
  return spots.slice(0,count).map(([x,y,z],i)=>{
    const n=i===1?8:10;
    return `<g class="shop-parcel">${block(x,y,z,n,8,7,"box",.5)}${line([x+n*.47,y,z+7.15],[x+n*.47,y+8,z+7.15],"#f6dbc0",1.1)}</g>`;
  }).join("");
}

function insideCounter(){
  const back=polygon([[-89,-63,1],[89,-63,1],[89,-63,90],[-89,-63,90]],"#f5ece8");
  const sideWall=polygon([[-89,-63,1],[-89,45,1],[-89,45,90],[-89,-63,90]],"#e4d8e9");
  const panel=(a,b,z,top,color)=>polygon([[a,-62.8,z],[b,-62.8,z],[b,-62.8,top],[a,-62.8,top]],color);
  const window=panel(-57,-16,34,78,"#cfbad8")+panel(-55,-18,37,75,"#f4eaf2")
    +panel(-39,-37,37,75,"#d8c7e1")+panel(-55,-18,55,57,"#d8c7e1");
  const shelves=block(25,-57,23,48,9,2.8,"wall",1)+block(25,-57,53,48,9,2.8,"wall",1);
  const cabinetry=block(-57,-8,3,117,53,33.5,"wall",2);
  const slats=Array.from({length:9},(_,i)=>line([-54+i*11.5,45.2,5],[-54+i*11.5,45.2,33],"#d6baa8",.55)).join("");
  const worktop=block(-61,-12,36.5,125,61,6,"trim",2.2);
  const pad=polygon([[-38,1,42.6],[21,1,42.6],[21,37,42.6],[-38,37,42.6]],"#f6eff7");
  return block(-93,-66,-3,186,130,5,"tile",7)+sideWall+back+window+shelves+
    block(47,-52,55.8,14,7,12,"clay",1.2)+block(30,-55,25.8,12,7,13,"sage",1.2)+
    block(45,-53.5,25.8,15,7,10,"trim",1.3)+cabinetry+slats+worktop+pad;
}
const motion=matchMedia("(prefers-reduced-motion: reduce)");
const frame=root.closest(".arena-frame");
const el=id=>document.getElementById(id);
const bodies=[
  {x:145,y:278,coat:"#9a87b3",shade:"#76628e",slacks:"#554961"},
  {x:216,y:316,coat:"#94aa93",shade:"#667d65",slacks:"#524e62"},
  {x:292,y:349,coat:"#d29a89",shade:"#ad756a",slacks:"#665165"}
];
const figures=["head","core","tail"];
const shelf=[[-44,25,42.7],[-3,7,42.7],[39,-7,42.7]].map(q=>iso(q,p));
const exchange=[509,210];
const board={x:338,y:272,w:137,h:106,slope:.15};
const laptop={x:319,y:119,w:223,h:144,slope:.065};
const frames={
  opening:[-415,-103,1120,630],shop:[12,-61,692,520],counter:[151,24,408,248],audience:[28,119,399,273],
  price:[215,148,245,226],plan:[174,11,291,248],
  rival:[542,-59,637,477],attention:[51,-23,602,452],fatigue:[174,11,291,248]
};
const interior=new Set(["counter","plan","fatigue"]);
let view=frames.opening.slice(), camera="opening", target=frames.opening, queuedFrame=0, previousOrders, inventory="", handItem="", previousFaces="";
let svg, latest={orders:0,camera:"shop"};

function littleItem(key,scale=.81){
  const box=(x,y,z,w,d,h,color,r=1.4)=>block(x,y,z,w,d,h,color,r);
  const label=(x,y,z,w,h,fill)=>polygon([[x,y,z],[x+w,y,z],[x+w,y,z+h],[x,y,z+h]],fill);
  const features={
    bottle:()=>pill(0,0,0,7.4,24,"trim")+pill(0,0,23,7.2,6,"wall")+pill(0,0,29,5.5,1.3,"clay")+
      `<path d="M344.5 182q-4-19 6-22 9-2 9 17" fill="none" stroke="#736079" stroke-width="2.7" stroke-linecap="round"/><path d="M343 210l11 1" stroke="#fff8ec" stroke-width="2.8" stroke-linecap="round"/>`,
    lamp:()=>box(-11,-5,0,22,13,3.5,"sage")+line([-7,0,3],[-4,-2,22],"#645776",4)+line([-4,-2,22],[9,-2,31],"#9b80a0",4)+
      box(5,-7,29,18,10,4,"trim",2)+line([7,3,29],[19,3,29],"#e2b98e",2),
    stand:()=>box(-11,-7,0,22,17,3,"trim",2)+box(-6,-2,3,12,5,10,"wall",1)+
      polygon([[-8,4,8],[8,4,8],[9,-3,34],[-9,-3,34]],"#5c516a",'stroke="#634d6f" stroke-width="1"')+
      polygon([[-6,4,10],[6,4,10],[7,-3,32],[-7,-3,32]],"#d6c9df")+line([-8,7,8],[8,7,8],"#b190ad",3),
    pouch:()=>box(-13,-9,0,26,18,15,"clay",5)+line([-9,9.1,11],[9,9.1,11],"#725568",1.4)+
      line([7,9.1,11],[7,9.1,8],"#f9e2cc",2.1)+line([-7,-3,15.1],[8,-3,15.1],"#fff3e6",1.2),
    brush:()=>box(-10,-7,0,20,14,7,"sage",3)+box(-5,-3,7,10,6,19,"trim",2)+box(-3,-2,25,6,4,10,"wall",1.3)+
      line([-4,3.1,12],[4,3.1,12],"#a187a6",1.4),
    planter:()=>pill(0,0,0,10,3,"sage")+pill(0,0,3,8.7,16,"clay")+pill(0,0,19,7.7,.6,"box")+
      `<path d="M351 203q-8-8-11-20m11 20q2-13 11-20m-10 19q1-15-3-25" fill="none" stroke="#6e8e72" stroke-width="2" stroke-linecap="round"/><path d="M340 185q-10-5-6-10 7 1 8 10zm20 2q4-11 10-11-1 8-10 11zm-11-7q-6-7-1-12 4 4 1 12z" fill="#899d82" stroke="#6b826c" stroke-width=".7"/>`,
    mat:()=>box(-15,-10,0,30,22,2.3,"clay",4)+box(-13,-8,2.3,26,18,.8,"wall",3)+
      pill(-5,0,3.2,5,3,"trim")+pill(6,0,3.2,5,3,"sage")+pill(-5,0,6.2,3.5,.2,"wall")+pill(6,0,6.2,3.5,.2,"wall"),
    organizer:()=>box(-14,-8,0,28,16,12,"wall",3)+box(-14,-8,12,28,16,2,"sage",3)+
      line([-6,8.2,8],[6,8.2,8],"#725f77",2)+line([-7,3,14],[7,3,14],"#f3e9dc",1.6),
    clip:()=>box(-12,-7,0,24,14,5,"sage",3)+box(-10,-7,5,20,9,4,"trim",2)+pill(8,-2,6,3.2,2.4,"clay"),
    box:()=>box(-10,-7,0,20,14,15,"trim",2)+label(-5,7.1,6,10,4,"#f7eaec")+line([-3,7.2,8],[3,7.2,8],"#b395ab",.9),
  };
  return `<g transform="scale(${scale}) translate(-352 -245)">${(features[key]??features.box)()}</g>`;
}
function portrait(index){
  const skin=["#d9a88e","#edc2a7","#c7967c","#ecb6a2","#b9846f","#a77766","#d0a48c","#ecc1ac"][index%8];
  const hair=["#54404c","#4c3f54","#4e3c44","#8b665b","#423743","#4b3b50","#866358","#4c3e56"][index%8];
  const cuts=[
    "M-10 1q-3-11 7-15 13-3 14 10l-3 4-1-6Q0-3-5-8l-4 10z",
    "M-11-1q-3-10 7-13 12-2 15 8l-2 8-3-9Q0-2-8-5l-1 6z",
    "M-11-2q-1-12 10-12 10-1 12 10l-3 4-1-7Q-1-3-7-8l-2 10z",
    "M-12 4q-3-13 6-17 9-5 16 4l2 15-4 4V-7Q3-3-4-9L-8 8z"
  ];
  const glasses=index===1?'M-7 0h5v3h-5zm9 0h5v3H2zM-2 1h4':"";
  return `<path d="M-4 6h8l2 7-6 2-6-2z" fill="${skin}"/><ellipse cy="-1" rx="9.5" ry="11.3" fill="${skin}"/>
    <path d="${cuts[index%cuts.length]}" fill="${hair}"/>
    <path d="M-5 1h.6m8.4 0h.6M-2 7q2 1.5 4-.2" fill="none" stroke="#5a4457" stroke-width=".86"/>
    <path d="${glasses}" fill="none" stroke="#675466" stroke-width=".6"/>`;
}
const stances=[
  {arm:"M-12-48q-13 9-13 19l7 2 7-13M14-48q8 1 11 12l-4 2-6-5",legs:"M-13-25l10-.4-1 21-10 3zM3-25h11l1 20-9 2z",feet:"M-14-5h10l-3 6h-14l1-3zm20 0h9l6 3v3H6z",bag:true},
  {arm:"M-12-48q-11 8-10 20l7 2 7-13M14-49q11 2 11 15l11-1 3 6q-12 6-20 2l-5-11",legs:"M-12-25l9 0 1 23-10 1zM3-25l10 0 3 21-10 1z",feet:"M-12-5h10l1 6h-17v-3zm18 0 9-1 6 4v3H6z"},
  {arm:"M-13-48q-7 4-8 14l10 9 4-5-8-7 3-5M14-49q8 3 7 16l-6 4-4-12",legs:"M-12-25l10-.2 4 22-9 2zM4-25l9 0-1 23-9-.8z",feet:"M-7-6l8 1 1 6h-15v-3zm10 0 9-1 6 4v4H4z"}
];
function person({x,y,coat,shade,slacks},index){
  const pose=stances[index];
  return `<g class="street-person" data-person="${index}" transform="translate(${x} ${y})">
    <ellipse cx="2" cy="-1" rx="23" ry="6.5" fill="#81738a" opacity=".17" stroke="none"/>
    <g class="person-ink">
    <path d="${pose.legs}" fill="${slacks}"/><path d="${pose.feet}" fill="#554954"/>
    <path d="M-13-49Q1-60 16-49l3 24-34 .5z" fill="${coat}"/>
    <path d="M-11-29q15 3 28-.3" fill="none" stroke="#f5e9e5" stroke-width=".75"/>
    <g class="idle-arms"><path d="${pose.arm}" fill="${shade}"/>
    ${pose.bag?'<path d="M-27-24q2-10 7-4l3 5m-12 0h15l-1 14h-14z" fill="#d4ad8b"/>':""}</g>
    <g class="product-arms"><path d="M-12-47q-10 4-10 12l7 4 5-9M13-49q9 1 12 14l12-2 2 7q-12 6-21 1l-7-12" fill="${shade}"/>
    <path d="M35-36q5-3 7 2t-2 6l-4-1z" fill="#d5ab91"/></g>
    <g transform="translate(1 -62)" class="drawn-face">${portrait(index)}</g>
    </g></g>`;
}
function alley(){
  return block(-119,62,-7,258,57,8,"tile",9)+
    polygon([[-119,74,1.3],[139,74,1.3],[139,102,1.3],[-119,102,1.3]],"#ece4e9")+
    line([-110,94,1.5],[127,94,1.5],"#fbf6ef",2.2);
}
function laptopDrawing(){
  return `<g transform="translate(${laptop.x} ${laptop.y})"><g transform="matrix(1 ${laptop.slope} 0 1 0 0)">
    <path d="M-118 76h236l27 28H-151z" fill="#cabdd4" stroke="#84728f" stroke-width="1"/>
    <path d="M-151 104h296l-7 4h-283z" fill="#a390b1" stroke="#84728f" stroke-width=".7"/>
    <rect x="-119" y="-82" width="238" height="160" rx="6" fill="#6c5b74" stroke="#5e4e68"/>
    <rect x="-111.5" y="-72" width="223" height="144" rx="3" fill="#f9f4ee" stroke="#59497a"/>
    <path d="M-96 85H96m-90 11H39m-78 0H6" stroke="#a08aa8" stroke-dasharray="4 2" fill="none"/>
    <circle cx="0" cy="-77" r="1.1" fill="#e0d0e2"/>
    </g></g>`;
}
function priceStand(){
  return `<g class="street-price" transform="translate(${board.x} ${board.y})">
    <ellipse cx="9" cy="81" rx="75" ry="15" fill="#795d72" opacity=".13"/>
    <g transform="matrix(1 ${board.slope} 0 1 0 0)" stroke="#79616d" stroke-width="1" stroke-linejoin="round">
      <path d="M50-46l35 125-8 4L39-39z" fill="#a78573"/>
      <path d="M-73 41l-3 39 8 2 5-39m123-2 6 37 9-.8-7-39" fill="#ae8b75"/>
      <path d="M-77-61h153l7 5V57H-77z" fill="#a68876"/>
      <rect x="-77" y="-61" width="154" height="117" rx="4" fill="#c9ab90"/>
      <rect x="-69" y="-53" width="138" height="107" rx="2" fill="#343238"/>
      <path d="M-74-57h149M-72 54h145" stroke="#ead1b2" opacity=".8"/>
    </g></g>`;
}
function selectedIndex(hud=latest){return Math.max(0,figures.indexOf(hud.segment));}
function shotFrame(shot,hud){
  const body=bodies[selectedIndex(hud)];
  const narrow=frame.clientWidth<680;
  if(shot==="opening"){
    const aspect=frame.clientWidth/Math.max(1,frame.clientHeight);
    if(aspect<1.15){
      const width=720, height=width/Math.max(.35,aspect);
      return [0,160-height*.68,width,height];
    }
    const width=Math.max(1020,530*aspect), height=width/aspect;
    return [355-width*.71,160-height*.52,width,height];
  }
  if(shot==="pitch")return narrow?[body.x-50,body.y-79,190,237]:[body.x-86,body.y-135,305,245];
  if(shot==="buyer-event")return [body.x-128,body.y-125,326,280];
  if(shot==="audience"&&narrow)return [19,121,385,335];
  if(shot==="counter"&&narrow)return [151,19,400,260];
  if(shot==="price"&&narrow)return [238,157,205,237];
  if((shot==="plan"||shot==="fatigue")&&narrow)return [171,2,296,270];
  return frames[shot]??frames.shop;
}
function project(anchor){
  const matrix=svg?.getScreenCTM();if(!matrix)return null;
  const {x,y}=new DOMPoint(anchor[0],anchor[1]).matrixTransform(matrix);
  const rect=frame.getBoundingClientRect();
  return {x:x-rect.left,y:y-rect.top,scale:Math.hypot(matrix.a,matrix.b),rect};
}
function attach(node,coordinate,size){
  if(!node||node.hidden)return;
  const point=project(coordinate);if(!point)return;
  node.style.setProperty("--prop-x",point.x+"px");
  node.style.setProperty("--prop-y",point.y+"px");
  if(node.id==="counter-refresh")node.style.setProperty("--prop-x",Math.min(point.rect.width-36,point.x)+"px");
  if(size){
    node.style.setProperty("--plane-width",size.w*point.scale+"px");
    node.style.setProperty("--plane-height",size.h*point.scale+"px");
    node.style.setProperty("--plane-tilt",Math.atan(size.slope)+"rad");
  }
}
function placePeople(body){
  if(el("scene-people").hidden)return;
  el("scene-people").querySelectorAll("[data-action=persona]").forEach((node,index)=>{
    const other=bodies[index];attach(node,[other.x,other.y+3]);
  });
  const graphic=el("people-wires"), points=[];
  const narrow=frame.clientWidth<680;
  const labels=[...el("persona-labels").querySelectorAll(".persona-label")];
  labels.forEach((node,index)=>{
    const anchor=project([body.x+(index%2?10:-10),body.y-56+index*8]);if(!anchor)return;
    const left=index%2===0, offset=narrow?57:85;
    const width=node.offsetWidth||95;
    const tall=frame.clientHeight;
    const ideal=anchor.x+(left?-offset-width:offset);
    const x=Math.max(8,Math.min(anchor.rect.width-width-8,ideal));
    const y=Math.max(26,Math.min(tall-43,anchor.y+(index<2?-43:22)));
    node.style.left=x+"px";node.style.top=y+"px";
    const to=left?x+width:x;
    points.push(`M${anchor.x} ${anchor.y} L${anchor.x+(left?-11:11)} ${y+11} H${to}`);
  });
  graphic.querySelector("path").setAttribute("d",points.join(" "));
}
function placeProps(){
  if(!svg)return;
  const body=bodies[selectedIndex()];
  el("counter-options").querySelectorAll("[data-slot-index]").forEach(node=>{
    const [x,y]=shelf[Number(node.dataset.slotIndex)];attach(node,[x,y+24]);
  });
  attach(el("counter-refresh"),[exchange[0],exchange[1]+(frame.clientWidth<680?15:0)]);
  placePeople(body);
  const hand=[body.x+37,body.y-35];
  attach(el("scene-pitch"),frame.clientWidth<680?[hand[0]+8,hand[1]+58]:[hand[0]+72,hand[1]-9]);
  attach(el("scene-price"),[board.x,board.y],board);
  attach(el("scene-memo"),[laptop.x,laptop.y],laptop);
  attach(el("scene-event-marker"),camera==="rival"?[885,24]:camera==="attention"?[325,4]:camera==="buyer-event"?[body.x+16,body.y-91]:[laptop.x,laptop.y]);
}
function setView(value){view=value;svg.setAttribute("viewBox",value.join(" "));placeProps();}
function moveCamera(next,hud){
  const destination=shotFrame(next,hud);
  if(next===camera&&destination.every((n,i)=>n===target[i]))return;
  const crossed=interior.has(next)!==interior.has(camera);
  cancelAnimationFrame(queuedFrame);
  camera=next;target=destination;
  root.dataset.camera=camera;
  root.classList.toggle("interior",interior.has(next));
  root.classList.toggle("street-close",["audience","pitch","buyer-event"].includes(next));
  root.classList.toggle("office-close",["plan","fatigue"].includes(next));
  if(motion.matches){root.style.removeProperty("--cut-blur");setView(destination);return;}
  const origin=view.slice(), start=performance.now(), duration=crossed?710:510;
  const step=time=>{
    const u=Math.max(0,Math.min(1,(time-start)/duration)), smooth=u*u*(3-2*u);
    const pull=crossed?Math.sin(Math.PI*u)*.08:0;
    const mixed=origin.map((value,i)=>value+(destination[i]-value)*smooth);
    mixed[0]-=mixed[2]*pull/2;mixed[1]-=mixed[3]*pull/2;mixed[2]*=1+pull;mixed[3]*=1+pull;
    root.style.setProperty("--cut-blur",crossed?Math.sin(Math.PI*u)*2+"px":"0px");
    setView(mixed);
    if(u<1)queuedFrame=requestAnimationFrame(step);
  };
  queuedFrame=requestAnimationFrame(step);
}
function show(){
  root.innerHTML=`<svg viewBox="${view.join(" ")}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs><linearGradient id="window-glass" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#796783"/><stop offset="1" stop-color="#524b65"/></linearGradient>
    <filter id="shop-shadow" x="-40%" y="-80%" width="200%" height="270%"><feGaussianBlur stdDeviation="12"/></filter></defs>
    <g class="shop-state"><ellipse cx="345" cy="333" rx="184" ry="39" fill="#6f5b8a" opacity=".13" filter="url(#shop-shadow)"/>
      ${block(-103,-71,-7,212,139,9,"tile",11)}
      ${polygon([[-61,37,2.2],[55,37,2.2],[55,60,2.2],[-61,60,2.2]],"#eee4ee")}
      ${alley()}
      ${planter(77,-15)}<g data-storefront>${storefront()}</g>${planter(-73,42)}<g id="shipping-orders"></g>
      <g class="shop-price">${priceStand()}</g>
      <g class="street-people">${bodies.map(person).join("")}<g id="hand-item"></g></g>
      <g class="rival-store" transform="translate(535 -34)">
        <ellipse cx="345" cy="333" rx="182" ry="38" fill="#71637b" opacity=".16" filter="url(#shop-shadow)"/>
        ${block(-103,-71,-7,212,139,9,"tile",11)}${storefront()}${planter(-72,40)}${planter(78,-11)}
      </g>
      <path d="M510 310q68 38 142 0t144-12" fill="none" stroke="#cabdd4" stroke-width="6" stroke-dasharray="18 10" opacity=".56"/>
    </g><g class="counter-state">${insideCounter()}<g id="table-items"></g><g class="office-laptop">${laptopDrawing()}</g></g></svg>`;
  svg=root.firstElementChild;
  root.dataset.camera=camera;
  new ResizeObserver(()=>{moveCamera(camera,latest);placeProps();}).observe(frame);
}
function update(hud){
  latest=hud;
  const {orders=0,camera:next="shop",people=[],products=[],product,shuffling}=hud;
  moveCamera(next,hud);
  if(orders!==previousOrders){previousOrders=orders;el("shipping-orders").innerHTML=parcels(orders);}
  const batch=products.map(item=>item.id).join("|");
  if(inventory!==batch){
    inventory=batch;
    el("table-items").innerHTML=products.map((item,i)=>{
      const [x,y]=shelf[i];
      return `<g class="table-item" data-stock="${i}" transform="translate(${x} ${y})">
        <ellipse class="item-glow" rx="27" ry="11" cy="2"/><ellipse rx="19" ry="5" cy="2" fill="#806481" opacity=".14"/>
        ${littleItem(item.geometry??item.id,.91)}
      </g>`;
    }).join("");
  }
  el("table-items").classList.toggle("defocused",Boolean(shuffling));
  el("table-items").querySelectorAll(".table-item").forEach((node,i)=>node.classList.toggle("active",products[i].id===product?.id));
  const eyes=people.map(row=>row.avatar).join("|");
  if(eyes!==previousFaces){
    previousFaces=eyes;
    root.querySelectorAll(".drawn-face").forEach((face,index)=>{face.innerHTML=portrait(Number(people[index]?.avatar??index));});
  }
  const index=selectedIndex();
  root.querySelectorAll(".street-person").forEach((marker,i)=>marker.classList.toggle("active",i===index));
  const geometry=product?.geometry??product?.id??"box";
  const identity=geometry+":"+index;
  if(handItem!==identity){
    handItem=identity;
    const body=bodies[index];
    el("hand-item").innerHTML=`<g transform="translate(${body.x+43} ${body.y-31})">${littleItem(geometry,.55)}
      <path d="M-10-3q2-2 5-2l4 2-1 3-6 1zM-7-1l4-.3" fill="#d5ab91" stroke="#775e69" stroke-width=".7" stroke-linejoin="round"/></g>`;
  }
  const rival=el("rival-avatar");
  const actor=Number(hud.actor?.avatar??0);
  if(rival&&rival.dataset.variant!==String(actor)){
    rival.dataset.variant=String(actor);
    rival.innerHTML=`<svg viewBox="-15 -16 30 31" aria-hidden="true"><rect x="-15" y="-16" width="30" height="31" rx="6" fill="#e9daeb"/>${portrait(actor)}</svg>`;
  }
  placeProps();
}
view=target=shotFrame("opening",latest);
show();
window.addEventListener("campaign:hud",event=>update(event.detail));
update(globalThis.campaignHud??{orders:0,camera:"opening"});
