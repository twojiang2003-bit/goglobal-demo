import {slabOf, cylinder, iso, segment, pathOf} from "./vendor/anatomy/iso-kit.mjs";
import {mountStore} from "./campaign-store.mjs?v=23";

const root=document.querySelector("#world-scene");
const p={origin:[352,245],scale:2.08,azimuth:40,elevation:30};
const counterProjection={...p,azimuth:90,elevation:45};
const ink="#66576e", seam="#a48da8", chalk="#f1e4ee";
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
    <path d="${paths.top}" fill="${shades[3]}"/><path d="${paths.crease}" fill="none" stroke="${seam}" stroke-opacity=".72" stroke-width=".62"/>
    <path d="${paths.outline}" fill="none" stroke="${ink}" stroke-width=".75" stroke-linejoin="round"/>`;
}
function drawing(projection){
  return {
    project:point=>iso(point,projection),
    block:(x,y,z,w,d,h,tone,r=1)=>solid(slabOf({x,y,w,d,r},z,h,projection,4,.7),tone),
    pill:(x,y,z,r,h,tone)=>solid(cylinder(x,y,r,z,h,projection,21,0),tone),
    polygon:(points,fill,extra="")=>`<path d="${pathOf(points.map(q=>iso(q,projection)),true)}" fill="${fill}" ${extra}/>`,
    line:(a,b,stroke,width)=>`<path d="${segment(a,b,projection)}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"/>`
  };
}
const shopDrawing=drawing(p),counterDrawing=drawing(counterProjection);
const {block,pill,polygon,line}=shopDrawing;
function fallbackNeon(){
  const width=160,height=66;
  const [left,top]=iso([-39,5,117],p);
  const [right,rise]=iso([39,5,117],p);
  const [near,bottom]=iso([-39,5,91],p);
  return `<g class="fallback-roof-sign">
    ${[-28,0,28].map(x=>block(x,1,88,2.4,3,26,"box",.3)).join("")}
    <g transform="matrix(${(right-left)/width} ${(rise-top)/width} ${(near-left)/height} ${(bottom-top)/height} ${left} ${top})">
      <g fill="none" class="neon-letters" stroke="#ffba5d" stroke-width="1.5">
        <rect x="2" y="3" width="156" height="59" rx="29.5"/>
        <rect x="6" y="7" width="148" height="51" rx="25.5"/>
        <path d="M37 53h-4a21 21 0 0 1 0-42h5m85 0h4a21 21 0 0 1 0 42h-4"/>
        <text x="80" y="37" font-family="system-ui,sans-serif" font-weight="700" font-size="24" letter-spacing="1" text-anchor="middle">世界市場</text>
        <text x="80" y="53" font-family="system-ui,sans-serif" font-weight="650" font-size="12" letter-spacing="2" text-anchor="middle">美国营销</text>
      </g>
    </g></g>`;
}
const facade=(a,b,z,top,fill,y=28.2)=>polygon([[a,y,z],[b,y,z],[b,y,top],[a,y,top]],fill);
function canopy(rival){
  const end=44,z=48;
  const colors=rival?["#e9d7bc","#ad715e","#d7b89d","#8f5545"]:["#f2ddbc","#a2544a","#ebd3b3","#8e433a"];
  const awning=Array.from({length:10},(_,i)=>{
    const a=-58+i*11.6,b=a+11.6, fill=colors[i%2];
    return polygon([[a,28.4,66],[b,28.4,66],[b,end,z],[a,end,z]],fill);
  }).join("");
  const fringe=Array.from({length:10},(_,i)=>{
    const a=-58+i*11.6,b=a+11.6,m=(a+b)/2;
    return polygon([[a,end,z],[b,end,z],[b,end,z-2],[m,end,z-5],[a,end,z-2]],colors[2+i%2],`stroke="${ink}" stroke-width=".48" stroke-linejoin="round"`);
  }).join("");
  return `<g data-awning>${awning}${fringe}${line([-58,28.4,66],[-58,end,z],ink,.9)}${line([58,28.4,66],[58,end,z],ink,.9)}</g>`;
}
const frontWall={point:(along,depth,z)=>[along,28+depth,z],start:-60,end:60,fill:"#ede1cc"};
const sideWall={point:(along,depth,z)=>[60+depth,along,z],start:-28,end:28,fill:"#c6b49c"};
const wallWithOpenings=(wall,openings)=>{
  const {point,start,end,fill}=wall;
  const face=pathOf([point(start,0,5),point(end,0,5),point(end,0,82),point(start,0,82)].map(q=>iso(q,p)),true);
  return `<path d="${face}${openings.map(opening=>opening.cut).join("")}" fill="${fill}" fill-rule="evenodd" stroke="${ink}" stroke-width=".75" stroke-linejoin="round"/>`;
};

function recessedOpening(id,wall,from,to,bottom,top,depth,interior,trim){
  const {point}=wall;
  const corners=(offset)=>[point(from,offset,bottom),point(to,offset,bottom),point(to,offset,top),point(from,offset,top)];
  const outer=corners(0), inner=corners(-depth);
  const cut=pathOf(outer.map(q=>iso(q,p)),true);
  const jamb=wall===frontWall?[0,3]:[1,2];
  const [nearLow,nearHigh]=jamb;
  const stroke=`stroke="${ink}" stroke-width=".51" stroke-linejoin="round"`;
  const reveal=polygon([outer[0],outer[1],inner[1],inner[0]],"#c5aec8",stroke)
    +polygon([outer[nearLow],outer[nearHigh],inner[nearHigh],inner[nearLow]],"#a48caa",stroke);
  const markup=`<g data-opening="${id}">
    <clipPath id="${id}"><path d="${cut}"/></clipPath>
    <g clip-path="url(#${id})">
      <path d="${cut}" fill="#554860"/>${interior}${reveal}
    </g>${trim}
    </g>`;
  return {cut,markup};
}

function storefront(rival=false){
  const lot=rival?"rival":"main";
  const showcase=recessedOpening(`${lot}-showcase`,frontWall,-54,6,12,54,6,
    facade(-54,6,12,54,"#675771",22)
    +block(-53,18,28,58,5,1.4,"wall",.32)
    +block(-53,18,16,58,5,1.4,"wall",.32)
    +[[-47,17.4,6,9,"box"],[-39,17.4,7,7,"sage"],[-29,17.4,9,7,"trim"],[-15,17.4,9,8,"box"],
      [-45,29.4,7,7,"trim"],[-34,29.4,8,6,"box"],[-20,29.4,6,8,"sage"]].map(([x,z,w,h,tone])=>
        block(x,18.7,z,w,3.7,h,tone,.45)).join("")
    +facade(-54,6,12,54,"#89779955",22.6)
    +polygon([[-52,22.7,51],[-45,22.7,51],[-48,22.7,35],[-54,22.7,33]],"#fff4ed",'opacity=".22"'),
    block(-55,27,11,62,4.9,1.5,"wall",.35)+block(-55,27.5,53.3,62,2,1.7,"wall",.32)
    +block(-55,27.7,12.2,1.7,2,41.1,"trim",.25)+block(5,27.7,12.2,1.7,2,41.1,"trim",.25)
    +block(-26,26.6,12.2,1.9,2.7,41.1,"wall",.24));
  const entry=recessedOpening(`${lot}-entry`,frontWall,12,49,5,54,5.8,
    facade(12,49,5,54,rival?"#896c7e":"#6d5c7a",22.2)
    +facade(17,44,20,50,"url(#window-glass)",22.35)
    +polygon([[18,22.45,49],[25,22.45,49],[19,22.45,23],[17,22.45,24]],"#eee2f0",'opacity=".26"')
    +block(17,22,19.8,27,1.8,1.2,"trim",.2)+block(17,22,49.2,27,1.8,1.2,"trim",.2)
    +block(17,22,20.8,1.1,1.6,28.4,"trim",.2)+block(43,22,20.8,1.1,1.6,28.4,"trim",.2)
    +facade(18,43,8,15,"#806e8b",22.18)
    +block(37.2,22,17,2.3,1.8,9.1,"box",.5)
    +block(37.6,23.5,18,1.5,2.7,6.7,"box",.4),
    block(11,27.5,53.4,39,2.1,1.6,"wall",.34)
    +block(11,27.6,5,1.5,2.3,48.6,"wall",.3)+block(48.5,27.6,5,1.55,2.3,48.6,"wall",.3)
    +block(11.5,27.5,4.1,38,3.9,1.05,"wall",.28));
  const sideWindow=recessedOpening(`${lot}-side-window`,sideWall,-17,16,23,54,4.7,
    polygon([[55.3,-17,23],[55.3,16,23],[55.3,16,54],[55.3,-17,54]],"url(#window-glass)")
    +polygon([[55.4,10,53],[55.4,6,53],[55.4,14,28],[55.4,15,32]],"#f5e3ef",'opacity=".25"'),
    block(59.1,-18,22,4.4,35,1.5,"wall",.3)+block(59.3,-18,53.5,2,35,1.5,"wall",.2)
    +block(59.4,-18,23.5,2.05,1.6,30,"trim",.26)+block(59.4,15.4,23.5,2.05,1.6,30,"trim",.26)
    +block(57.3,-1.1,23.5,3.3,1.5,30,"wall",.23));
  const signFrame=facade(-51,51,69,80,ink,28.6)+facade(-50,50,70,79,chalk,28.75);
  const [sx,sy]=iso([0,28.8,72.3],p);
  const sign=`<text class="store-lettering" transform="translate(${sx} ${sy}) skewY(30.8)" text-anchor="middle" fill="${ink}">${rival?"MARKET GOODS":"GOGLOBAL"}</text>`;
  return block(-65,-33,2,130,66,3,"wall",2)
    +wallWithOpenings(sideWall,[sideWindow])+wallWithOpenings(frontWall,[showcase,entry])
    +sideWindow.markup+showcase.markup+entry.markup
    +block(-63,-31,81,126,62,6,"trim",2)+block(-59,-27,87,118,54,2,"trim",2)
    +signFrame+sign+canopy(rival)+block(11,28.7,2,40,7.8,2.1,"wall",1);
}
function planter(x,y){
  const leaf=(dx,dy,z,fill)=>polygon([[x,y,12.6],[x+dx,y+dy,z],[x+dx*.74,y+dy*.88,z+4],[x+dx*.35,y+dy*.43,z+2]],fill,
    `stroke="${ink}" stroke-width=".5" stroke-linejoin="round"`);
  const [sx,sy]=iso([x,y,2],p);
  return `<g data-planter="${x},${y}">
    <ellipse cx="${sx+2}" cy="${sy+1}" rx="16.2" ry="7.2" fill="#7d6984" opacity=".14"/>
    ${pill(x,y,2,5.8,9.8,"clay")}${pill(x,y,11.8,6.15,.7,"clay")}
    ${polygon(Array.from({length:20},(_,i)=>[x+4.7*Math.cos(i*Math.PI/10),y+4.7*Math.sin(i*Math.PI/10),12.5]),"#9c7d70")}
    ${leaf(-9,-1,23,"#739482")}${leaf(7,-3,26,"#869e88")}${leaf(6,5,20,"#a2b39a")}${leaf(-1,1,29,"#8baa91")}
    </g>`;
}
const storefrontPlanter=planter(95,-17);
function holidayForecourt(){
  const x=91,y=-17;
  const fir=[
    [10,43,15,"#435b40"],[24,54,12,"#526c4a"],[36,60,9,"#66805b"]
  ].map(([bottom,top,r,fill])=>polygon([[x-r,y,bottom],[x+r,y,bottom],[x,y,top]],fill,`stroke="#3e513b" stroke-width=".6"`)).join("");
  const lights=[[85,25],[98,30],[88,42],[94,45],[91,57],[99,20]].map(([px,z],i)=>{
    const [sx,sy]=iso([px,y+.3,z],p);
    return `<circle cx="${sx}" cy="${sy}" r="1.6" fill="${i%2?"#ffce77":"#b34c3b"}"/>`;
  }).join("");
  const garland=Array.from({length:23},(_,i)=>{
    const ax=-55+i*5, bx=ax+5, z=xx=>46-2.5*Math.sin(xx*Math.PI/26)**2;
    const [sx,sy]=iso([(ax+bx)/2,44.8,z((ax+bx)/2)-1],p);
    return line([ax,44.7,z(ax)],[bx,44.7,z(bx)],"#435a40",2)+`<circle cx="${sx}" cy="${sy}" r=".85" fill="#ffe29a"/>`;
  }).join("");
  return `<g class="holiday-forecourt">${pill(x,y,2,6.6,9,"clay")}${fir}${lights}
    ${block(x+6,y+6,2,9,8,6,"clay",.7)}${block(x-12,y+7,2,8,7,6,"sage",.6)}${garland}</g>`;
}
function parcels(orders){
  const count=Math.min(6,Math.ceil(Math.sqrt(Number(orders)||0)/2.8));
  const spots=[[75,27,2],[86,34,2],[75,37,2],[86,44,2],[75,37,9],[86,44,9]];
  return spots.slice(0,count).map(([x,y,z],i)=>{
    const n=i===1?8:10;
    return `<g class="shop-parcel">${block(x,y,z,n,8,7,"box",.5)}${line([x+n*.47,y,z+7.15],[x+n*.47,y+8,z+7.15],"#f6dbc0",1.1)}</g>`;
  }).join("");
}

function insideCounter(draw,selection=false){
  const {block,polygon,line}=draw;
  const wallEdge=`stroke="${seam}" stroke-width=".78" stroke-linejoin="round"`;
  const back=polygon([[-89,-63,1],[89,-63,1],[89,-63,90],[-89,-63,90]],"#f5eae5",wallEdge);
  const sideWall=polygon([[-89,-63,1],[-89,45,1],[-89,45,90],[-89,-63,90]],"#e7dceb",wallEdge);
  const panel=(a,b,z,top,color)=>polygon([[a,-62.8,z],[b,-62.8,z],[b,-62.8,top],[a,-62.8,top]],color);
  const window=panel(-57,-16,34,78,seam)+panel(-56,-17,35,77,"#ddc9df")+panel(-54,-19,37,75,"#f5edf5")
    +panel(-39,-37,37,75,seam)+panel(-54,-19,55,57,seam)
    +line([-54,-62.6,74],[-20,-62.6,74],"#fff9e6",1.2);
  const shelves=block(25,-57,23,48,9,2.8,"wall",1)+block(25,-57,53,48,9,2.8,"wall",1);
  const cabinetry=block(-57,-8,3,117,53,33.5,"wall",2);
  const slats=Array.from({length:9},(_,i)=>line([-54+i*11.5,45.2,5],[-54+i*11.5,45.2,33],"#9d937c",.62)).join("");
  const worktop=block(-61,-12,36.5,125,61,6,"trim",2.2);
  const pad=polygon([[-52,-2,42.6],[49,-2,42.6],[49,38,42.6],[-52,38,42.6]],"#efe2f2",'stroke="#bda8c7" stroke-width=".65" stroke-dasharray="3 2"');
  const trim=line([-88,44,7],[-88,-62,7],seam,.85)+line([-88,-62.5,7],[89,-62.5,7],seam,.85);
  const floor=block(-93,-66,-3,186,130,5,"tile",7);
  if(selection){
    const clothTop=polygon([[-61,-12,42.6],[64,-12,42.6],[64,49,42.6],[-61,49,42.6]],"#fffcf4",wallEdge);
    const clothSide=polygon([[-61,49,42.6],[64,49,42.6],[64,49,7],[-61,49,7]],"#f7f1e5",wallEdge);
    const folds=Array.from({length:18},(_,i)=>{
      const x=-60+i*6.9;
      return line([x,49.1,42],[x+.91,50,7],i%3===0?"#d7c7b2":"#eae0d0",i%3===0?.82:1.24);
    }).join("");
    return floor+`<g class="counter-backdrop">${sideWall}${back}${trim}</g>`+clothSide+folds+clothTop;
  }
  return floor+sideWall+back+trim+window+shelves+
    block(47,-52,55.8,14,7,12,"clay",1.2)+block(30,-55,25.8,12,7,13,"sage",1.2)+
    block(45,-53.5,25.8,15,7,10,"trim",1.3)+cabinetry+slats+worktop+pad;
}
const motion=matchMedia("(prefers-reduced-motion: reduce)");
const frame=root.closest(".arena-frame");
const el=id=>document.getElementById(id);
const bodies=[
  {x:145,y:278,yaw:-.12,coat:"#b09cc2",shade:"#886f9e",slacks:"#655970"},
  {x:216,y:316,yaw:-.32,coat:"#a8b8a1",shade:"#788d76",slacks:"#62576c"},
  {x:292,y:349,yaw:-.49,coat:"#d6a294",shade:"#ac796f",slacks:"#705a6f"}
];
const figures=["head","core","tail"];
const shelf=[-42,-4,34].map(x=>iso([x,14,42.7],counterProjection));
const exchange=iso([0,38,27],counterProjection);
const board={x:338,y:244,w:137,h:156,slope:.15};
const laptop={x:319,y:119,w:223,h:144,slope:.105};
const frames={
  opening:[-415,-103,1120,630],shop:[12,-61,692,520],counter:[126,9,452,326],audience:[28,119,399,273],
  price:[215,103,245,282],plan:[174,11,291,248],
  rival:[542,-59,637,477],attention:[51,-23,602,452],fatigue:[174,11,291,248]
};
const interior=new Set(["counter","plan","fatigue"]);
let view=frames.opening.slice(), camera="opening", target=frames.opening, queuedFrame=0, previousOrders, inventory="", handItem="", previousFigures="";
let svg, shopModel, latest={orders:0,camera:"shop"};

function littleItem(key,scale=.81,draw=shopDrawing){
  const {block,pill,polygon,line,project}=draw;
  const box=(x,y,z,w,d,h,color,r=1.4)=>block(x,y,z,w,d,h,color,r);
  const label=(x,y,z,w,h,fill)=>polygon([[x,y,z],[x+w,y,z],[x+w,y,z+h],[x,y,z+h]],fill);
  const point=coords=>project(coords).map(n=>n.toFixed(1)).join(" ");
  const leaf=(from,to,middle,fill)=>polygon([from,to,middle],fill,`stroke="${ink}" stroke-width=".6" stroke-linejoin="round"`);
  const features={
    sachet:()=>box(-9,-5,0,18,9,18,"box",1.5)+line([-7,4.1,14],[7,4.1,14],"#8f6744",1.1),
    tube:()=>pill(0,0,0,4.4,5,"box")+pill(0,0,4.7,5,16,"wall")+box(-5,-2,20,10,4,1.8,"clay",.4),
    mascara:()=>pill(-4,0,0,2.8,17,"trim")+pill(4,0,0,2.8,8,"wall")+
      line([4,0,8],[4,0,24],"#624854",1.1)+line([4,0,20],[4,0,26],"#69494c",2.9),
    balm:()=>pill(-4,0,0,5,13,"clay")+pill(-4,0,13,3.9,5.4,"wall")+pill(6,0,0,4.8,7.7,"trim"),
    pens:()=>box(-11,-3,0,22,9,14,"box",1.3)+[-7,-2,3,8].map((x,i)=>pill(x,7,0,2.1,16,["clay","box","sage","trim"][i])).join(""),
    trimmer:()=>box(-4,-3,0,8,6,18,"clay",2.1)+box(-2,-2,18,4,4,7,"wall",.6)+line([-3,2.3,24],[3,2.3,24],"#5e4d4e",1.7),
    lip:()=>box(-3,-3,0,6,6,13,"clay",1)+box(-3,-3,13,6,6,8,"box",1.1),
    oral:()=>box(-7,-4,0,14,8,19,"sage",2.1)+pill(0,0,19,3.8,5,"wall"),
    mask:()=>box(-10,-4,0,20,10,17,"trim",1.8)+label(-8,6.1,4,16,9,"#e6d4e4"),
    trio:()=>box(-12,-7,0,24,14,3,"clay",1.2)+[-7,0,7].map((x,i)=>pill(x,0,3,2.9,11+2*i,["trim","clay","box"][i])+pill(x,0,14+2*i,2.5,2.1,"wall")).join(""),
    compact:()=>pill(0,2,0,10,3.2,"trim")+pill(0,2,3.2,8.2,1.1,"clay")+
      polygon([[-9,-6,4],[9,-6,4],[8.5,-8,20],[-8.5,-8,20]],"#594844")+
      polygon([[-7,-5.9,6],[7,-5.9,6],[6.8,-7.7,18],[-6.8,-7.7,18]],"#c6c7bd"),
    speaker:()=>box(-13,-7,0,25,17,5,"wall",2)+line([-10,9.8,2.1],[8,9.8,2.1],"#72554e",1.45)+
      polygon([[-7,4,5],[7,4,5],[7,-3,26],[-7,-3,26]],"#493f3b")+
      polygon([[-5.7,4.1,7],[5.7,4.1,7],[5.7,-2.7,23],[-5.7,-2.7,23]],"#92a393"),
    battery:()=>box(-7,-4,0,14,8,19,"wall",2)+line([-3,4.1,14],[3,4.1,14],"#647b5f",1.5),
    toy:()=>pill(0,0,0,11,4,"box")+pill(0,0,4,8.1,2.4,"sage")+pill(0,0,6.4,4.4,2,"sage"),
    serum:()=>pill(0,0,0,5.7,15,"trim")+pill(0,0,15,4.0,3,"wall")+pill(0,0,18,2.8,4,"clay"),
    spray:()=>pill(0,0,0,6.2,20,"sage")+pill(0,0,20,4.2,4,"wall")+box(-1.8,-2.2,24,8.3,4.6,2.4,"trim",.8),
    jar:()=>pill(0,0,0,9,9.2,"wall")+pill(0,0,9.2,9.4,2.4,"trim"),
    kit:()=>box(-10,-5,0,20,10,9,"clay")+pill(-5,0,9,3.1,4,"wall")+pill(3,-1,9,3.7,5,"trim"),
    wear:()=>box(-11,-7,0,22,14,4,"wall",2)+box(-10,-6,4,19,12,3,"trim",2),
    tablet:()=>box(-12,-7,0,24,14,2.3,"trim",1.7)+box(-10,-5,2.3,20,10,.65,"sage",1.4),
    bottle:()=>pill(0,0,0,7.4,24,"trim")+pill(0,0,23,7.2,6,"wall")+pill(0,0,29,5.5,1.3,"clay")+
      `<path d="M${point([-3.6,0,29.5])} Q${point([-4,0,36.5])} ${point([0,0,37.2])} Q${point([4,0,36.9])} ${point([3.6,0,29.5])}" fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round"/>`+
      line([-2.5,7.1,11],[2.5,7.1,11],"#f7f4df",2.2),
    lamp:()=>box(-11,-5,0,22,13,3.5,"sage")+line([-7,0,3],[-4,-2,22],ink,3.5)+line([-4,-2,22],[9,-2,31],seam,3.5)+
      box(5,-7,29,18,10,4,"trim",2)+line([7,3,29],[19,3,29],"#e2b98e",2),
    stand:()=>box(-11,-7,0,22,17,3,"trim",2)+box(-6,-2,3,12,5,10,"wall",1)+
      polygon([[-8,4,8],[8,4,8],[9,-3,34],[-9,-3,34]],ink)+
      polygon([[-6,4,10],[6,4,10],[7,-3,32],[-7,-3,32]],"#e4d5e9")+line([-8,7,8],[8,7,8],seam,2.5),
    pouch:()=>box(-13,-9,0,26,18,15,"clay",5)+line([-9,9.1,11],[9,9.1,11],"#725568",1.4)+
      line([7,9.1,11],[7,9.1,8],"#f9e2cc",2.1)+line([-7,-3,15.1],[8,-3,15.1],"#fff3e6",1.2),
    brush:()=>box(-10,-7,0,20,14,7,"sage",3)+box(-5,-3,7,10,6,19,"trim",2)+box(-3,-2,25,6,4,10,"wall",1.3)+
      line([-4,3.1,12],[4,3.1,12],"#a187a6",1.4),
    planter:()=>pill(0,0,0,10,3,"sage")+pill(0,0,3,8.7,16,"clay")+pill(0,0,19,7.7,.6,"box")+
      leaf([0,0,19.8],[-8,1,33],[-3,2,32],"#899d82")+leaf([0,0,19.8],[8,0,34],[6,-3,32],"#96a687")+
      leaf([0,0,19.8],[1,-2,37],[-2,-1,33],"#739482"),
    mat:()=>box(-15,-10,0,30,22,2.3,"clay",4)+box(-13,-8,2.3,26,18,.8,"wall",3)+
      pill(-5,0,3.2,5,3,"trim")+pill(6,0,3.2,5,3,"sage")+pill(-5,0,6.2,3.5,.2,"wall")+pill(6,0,6.2,3.5,.2,"wall"),
    organizer:()=>box(-14,-8,0,28,16,12,"wall",3)+box(-14,-8,12,28,16,2,"sage",3)+
      line([-6,8.2,8],[6,8.2,8],"#725f77",2)+line([-7,3,14],[7,3,14],"#f3e9dc",1.6),
    clip:()=>box(-12,-7,0,24,14,5,"sage",3)+box(-10,-7,5,20,9,4,"trim",2)+pill(8,-2,6,3.2,2.4,"clay"),
    box:()=>box(-10,-7,0,20,14,15,"trim",2)+label(-5,7.1,6,10,4,"#f7eaec")+line([-3,7.2,8],[3,7.2,8],"#b395ab",.9),
  };
  return `<g transform="scale(${scale}) translate(-352 -245)">${(features[key]??features.box)()}</g>`;
}
const skinTones=[
  ["#e6b695","#bd8c75"],["#f0c7ac","#cd9d88"],["#ce9c81","#a87562"],["#efc0aa","#cc9989"],
  ["#c08e76","#956355"],["#af7c68","#895c55"],["#d4a78d","#a97363"],["#edc3ad","#c4947d"]
];
const hairTones=["#534152","#493c53","#483a47","#846059","#403641","#554454","#7d5950","#4d3e56"];
const productOverhang={mat:10,pouch:8,organizer:8,stand:7,lamp:7,planter:5,bottle:4,clip:6,brush:5};
const skinFor=index=>skinTones[index]??skinTones[0];
const presentPalm=[12.7,4,20.2];

function figureProjection({x,y,yaw}){
  const projection={...p,origin:[x,y]};
  const sin=Math.sin(yaw),cos=Math.cos(yaw);
  return ([u,v,z])=>iso([u*cos-v*sin,u*sin+v*cos,z],projection);
}
const productPalm=body=>figureProjection(body)(presentPalm);
function figureVolume(project,lower,upper,[front,side,top]){
  const floor=lower.map(project),roof=upper.map(project);
  const faces=roof.flatMap((point,i)=>{
    const j=(i+1)%roof.length;
    if(roof[j][0]>=point[0])return [];
    const fill=i===4||i===5?front:side;
    return `<path d="${pathOf([floor[i],floor[j],roof[j],point],true)}" fill="${fill}"/>`;
  });
  return faces.join("")+`<path d="${pathOf(roof,true)}" fill="${top}"/>`;
}
function figureSlice(x,y,z,w,d){
  const notch=Math.min(w,d)*.31;
  return [[x-w+notch,y-d,z],[x+w-notch,y-d,z],[x+w,y-d+notch,z],[x+w,y+d-notch,z],
    [x+w-notch,y+d,z],[x-w+notch,y+d,z],[x-w,y+d-notch,z],[x-w,y-d+notch,z]];
}
function figureLine(project,points,stroke,width=.7,extra=""){
  return `<path d="${pathOf(points.map(project))}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
}
function figureLimb(project,points,fill,stroke,width,highlight){
  const outline=figureLine(project,points,stroke,width+1.05);
  const volume=figureLine(project,points,fill,width);
  return outline+volume+figureLine(project,points,highlight,width*.3,'transform="translate(-.54 -.42)" opacity=".32"');
}
function figureHand(project,position,avatar,open=false){
  const [x,y,z]=position,[fill,shade]=skinFor(avatar);
  const palm=figureVolume(project,figureSlice(x,y,z-.75,.78,.8),figureSlice(x+.15,y-.1,z+.7,.77,.68),[fill,shade,fill]);
  const thumb=figureLine(project,[[x-.8,y+.4,z-.02],[x-1.1,y+.8,z+.52]],fill,1.7);
  const fingers=open?figureLine(project,[[x-.3,y+.8,z-.3],[x+.6,y+1.18,z-.1],[x+.9,y+.8,z+.32]],shade,.56):"";
  return `<g class="person-hand">${palm}${thumb}${fingers}</g>`;
}
function figureHead(project,avatar,look){
  const [skin,shade]=skinFor(avatar),hair=hairTones[avatar]??hairTones[0];
  const at=(x,y,z)=>project([x,y,z]).map(n=>n.toFixed(1)).join(" ");
  const leftJaw=at(-2.45,2.5,26.8),chin=at(.25,3.15,26.15),rightJaw=at(2.75,2.8,27.1);
  const leftBrow=at(-3.6,2.65,31.9),rightBrow=at(3.55,2.7,32.2);
  const sideEar=at(3.85,.15,29.7),sideTemple=at(3.45,.75,33.55);
  const brow=avatar%3===0?at(-1.55,3.75,32.5):at(.45,3.72,32.05);
  const neck=figureVolume(project,figureSlice(0,0,24.2,1.7,1.35),figureSlice(0,.1,27.4,1.55,1.2),[skin,shade,skin]);
  return `<g class="drawn-face">${neck}
    ${look==="female"?`<path d="M${at(-3.1,1.6,34)} Q${at(-5.2,2.4,32.9)} ${at(-4.2,2.1,25)} Q${at(0,.8,23)} ${at(4.6,.8,25.1)} L${at(3.3,.5,34)} Z" fill="${hair}"/>`:""}
    <path d="M${rightBrow} Q${at(4.45,-.05,33.4)} ${sideTemple} Q${at(4.9,-.6,32.2)} ${sideEar} Q${at(4.0,1.1,27.6)} ${rightJaw} Z" fill="${shade}"/>
    <path d="M${leftBrow} Q${at(-1,3.25,35.4)} ${rightBrow} Q${at(4.25,2.9,28.7)} ${rightJaw} Q${at(1.5,3.1,25.9)} ${chin} Q${at(-1.35,3.0,26.05)} ${leftJaw} Q${at(-4.2,2.85,28.4)} ${leftBrow}Z" fill="${skin}"/>
    <path d="M${at(-3.55,2.1,29.6)} Q${at(-5.05,1.8,33.1)} ${at(-3.55,1.4,34.7)} Q${at(-.15,-1.3,37)} ${at(3.1,.05,35.15)} Q${at(5.0,-1.15,34.55)} ${sideEar}
      L${at(3.62,1.1,29.5)} Q${at(3.95,2.4,31.2)} ${rightBrow} Q${brow} ${at(-2.55,3.16,33.45)} Q${at(-2.95,3.14,30.6)} ${at(-3.55,2.1,29.6)}Z" fill="${hair}"/>
    <path d="M${at(-3.15,1.8,34.25)} Q${at(-.8,1.0,36.0)} ${at(1.85,.5,35.05)}" fill="none" stroke="#b6a2b6" stroke-opacity=".55" stroke-width=".71"/>
    ${figureLine(project,[[-1.92,3.38,30.5],[-1.57,3.48,30.5]],"#473a50",.95)}
    ${figureLine(project,[[1.09,3.52,30.5],[1.44,3.48,30.5]],"#473a50",.95)}
    ${figureLine(project,[[.04,3.6,30.35],[.13,4.03,29.3],[.57,3.7,29.15]],shade,.68)}
    <path d="M${at(-.95,3.42,28.22)} Q${at(.2,3.82,27.6)} ${at(1.18,3.45,28.34)}" fill="none" stroke="#775568" stroke-width=".62" stroke-linecap="round"/>
    ${avatar%4===1?`<path d="M${at(-2.9,3.22,31.0)} L${at(-.67,3.57,31.0)} L${at(-.62,3.67,29.86)} L${at(-2.54,3.32,29.82)}Z
      M${at(.35,3.68,31)} L${at(2.71,3.12,31)} L${at(2.44,3.22,29.83)} L${at(.37,3.61,29.82)}Z
      M${at(-.65,3.61,30.6)} L${at(.35,3.68,30.6)}" fill="none" stroke="#6b5369" stroke-width=".57"/>`:""}
    </g>`;
}
const stances=[
  {stance:[[-2.3,1.7],[2.0,-1]],left:[[-6.1,1.1,19],[-6.4,2.8,15]],right:[[6.4,-.3,19],[6.4,1.4,17]],bag:true},
  {stance:[[-2.6,-.45],[2.65,1.1]],left:[[-5.85,-1.8,18.8],[-6.1,-1,15.3]],right:[[7.1,1.7,18],[10.1,3.6,20.2]]},
  {stance:[[-2.1,.6],[2.2,.15]],left:[[-6.65,1.3,19],[-3.8,3.3,16.1]],right:[[6.4,.8,19],[4.2,2.5,15.8]]}
];
function person(body,index,avatar=index,presenting=false,active=false,look="neutral"){
  const {x,y,coat,shade,slacks}=body,pose=stances[index],project=figureProjection(body);
  const left=[[-4.4,0,23.2],...pose.left];
  const right=[[4.4,0,23.2],...(presenting?[[7.9,1.5,18.1],presentPalm]:pose.right)];
  const sleeve=arm=>figureLimb(project,arm,coat,"#65556e",7.0,"#f2e7ed");
  const shoes=pose.stance.map(([footX,footY],i)=>{
    const thigh=[i===0?-2.25:2.25,0,13.2];
    const leg=figureLimb(project,[thigh,[footX,footY,2.45]],slacks,"#554958",8.0,"#d6bbc8");
    const shoe=figureVolume(project,figureSlice(footX,footY+.95,.15,1.66,2.35),figureSlice(footX,footY+.52,2.34,1.59,1.99),
      ["#4b4151","#392f41","#685c71"]);
    return leg+shoe+figureLine(project,[[footX-.99,footY+2.24,2.18],[footX+.75,footY+2.2,2.18]],"#c5b5c5",.54);
  });
  const jacket=figureVolume(project,figureSlice(0,0,13.5,4.25,2.2),figureSlice(0,0,23.8,4.55,2.65),[coat,shade,"#d8c9d7"]);
  const folds=figureLine(project,[[-3.3,2.25,14.4],[3.3,2.25,14.4]],"#f4e9e7",.77)+
    figureLine(project,[[-1.84,2.64,23.55],[0,2.81,21.95],[1.87,2.64,23.55]],shade,.84);
  const bag=pose.bag&&!presenting?figureVolume(project,figureSlice(-6.35,2.9,6.8,2.0,1.48),figureSlice(-6.35,2.9,12.4,2.15,1.57),
    ["#d6ae89","#b88871","#eacaaa"])+figureLine(project,[[-7.5,3.0,12.2],[-7.3,3.0,14.1],[-5.6,3.0,14.15],[-5.2,3.0,12.2]],"#87717a",.8):"";
  const backArm=sleeve(left)+bag+figureHand(project,left[2],avatar);
  const frontArm=sleeve(right)+(presenting?"":figureHand(project,right[2],avatar,index===1));
  return `<g class="street-person${active?" active":""}" data-person="${index}">
    <ellipse cx="${x+1}" cy="${y}" rx="18.8" ry="5.3" fill="#84728d" opacity=".15" stroke="none"/>
    <ellipse class="person-selection" cx="${x+1}" cy="${y}" rx="20.6" ry="6.5"/>
    <g class="person-ink">${backArm}${shoes.join("")}${jacket}${folds}
      ${frontArm}
      ${figureHead(project,avatar,look)}
    </g></g>`;
}
function alley(){
  const joints=Array.from({length:10},(_,i)=>line([-111+i*26,63,1.5],[-111+i*26,73,1.5],seam,.48)).join("");
  return block(-119,62,-7,258,57,8,"tile",9)+joints+
    polygon([[-119,74,1.3],[139,74,1.3],[139,102,1.3],[-119,102,1.3]],"#e9e0ea")+
    line([-116,74,1.5],[136,74,1.5],seam,.65)+line([-116,102,1.5],[136,102,1.5],seam,.65)+
    Array.from({length:9},(_,i)=>line([-110+i*27,88,1.5],[-99+i*27,88,1.5],"#fff9ea",1.6)).join("");
}
function laptopDrawing(){
  return `<g transform="translate(${laptop.x} ${laptop.y})"><g transform="matrix(1 ${laptop.slope} 0 1 0 0)">
    <path d="M-118 76h236l27 28H-151z" fill="#d4c7dd" stroke="${ink}" stroke-width="1"/>
    <path d="M-151 104h296l-7 5h-283z" fill="#b4a0c3" stroke="${ink}" stroke-width=".8"/>
    <path d="M-115-83h232q6 0 6 6V75l-5 5-1-155h-237z" fill="#9e8cae" stroke="${ink}" stroke-width=".85"/>
    <rect x="-119" y="-82" width="238" height="160" rx="6" fill="#63536e" stroke="${ink}"/>
    <rect x="-111.5" y="-72" width="223" height="144" rx="3" fill="#faf3f8" stroke="${ink}"/>
    <g class="laptop-listing" stroke="${seam}" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round">
      <rect x="-92" y="-27" width="72" height="76" rx="4" fill="#eee4f0"/>
      <path d="M-87 32h61m-61 6h61m-61 6h61" stroke-dasharray="1 2" opacity=".65"/>
      <g id="laptop-product" transform="translate(-56 34)"></g>
      <path d="M-3-18h79M-3-7h61m-61 11h72m-72 11h42" fill="none"/>
      <rect x="-3" y="27" width="46" height="11" rx="3" fill="#e5d7eb"/>
    </g>
    <path d="M-96 85H96M-104 90H104" stroke="${seam}" stroke-dasharray="4 2" fill="none"/>
    <path d="M-23 94h46l6 7h-58z" stroke="${seam}" stroke-width=".65" fill="#e6dbe9"/>
    <circle cx="0" cy="-77" r="1.1" fill="#dccde2"/>
    </g></g>`;
}
function priceStand(){
  return `<g class="street-price" transform="translate(${board.x} ${board.y})">
    <ellipse cx="9" cy="109" rx="75" ry="15" fill="#795d72" opacity=".13"/>
    <g transform="matrix(1 ${board.slope} 0 1 0 0)" stroke="${ink}" stroke-width="1" stroke-linejoin="round">
      <path d="M50-67l35 174-8 4L39-60z" fill="#a78573"/>
      <path d="M-73 69l-3 39 8 2 5-39m123-2 6 37 9-.8-7-39" fill="#ae8b75"/>
      <path d="M-77-86h153l7 5V86H-77z" fill="#a68876"/>
      <rect x="-77" y="-86" width="154" height="172" rx="4" fill="#c9ab90"/>
      <rect x="-69" y="-78" width="138" height="156" rx="2" fill="#263a30"/>
      <path d="M-74-82h149M-72 83h145" stroke="#f2dabb" opacity=".8"/>
    </g></g>`;
}
function selectedIndex(hud=latest){return Math.max(0,figures.indexOf(hud.segment));}
function shotFrame(shot,hud){
  const body=bodies[selectedIndex(hud)];
  const narrow=frame.clientWidth<680;
  if(shot==="opening"){
    const aspect=frame.clientWidth/Math.max(1,frame.clientHeight);
    if(aspect<1.15){
      const width=550, height=width/Math.max(.35,aspect);
      return [50,154-height*.49,width,height];
    }
    const width=Math.max(1020,530*aspect), height=width/aspect;
    return [355-width*.50,160-height*.48,width,height];
  }
  if(shot==="pitch")return narrow?[body.x-50,body.y-79,190,237]:[body.x-86,body.y-135,305,245];
  if(shot==="buyer-event")return [body.x-128,body.y-125,326,280];
  if(shot==="audience")return narrow?[49,103,382,365]:frames.audience;
  if(shot==="shop"&&narrow)return [65,-24,550,486];
  if(shot==="counter"&&narrow)return [136,4,431,333];
  if(shot==="price"&&narrow)return [238,111,205,270];
  if((shot==="plan"||shot==="fatigue")&&narrow)return [171,2,296,270];
  return frames[shot]??frames.shop;
}
function project(anchor){
  const matrix=svg?.getScreenCTM();if(!matrix)return null;
  const {x,y}=new DOMPoint(anchor[0],anchor[1]).matrixTransform(matrix);
  const rect=frame.getBoundingClientRect();
  return {x:x-rect.left,y:y-rect.top,scale:Math.hypot(matrix.a,matrix.b),rect};
}
function place(node,x,y){
  node.style.setProperty("--prop-x",x+"px");
  node.style.setProperty("--prop-y",y+"px");
}
const sceneText={
  counter:"counter-options",audience:"scene-people",pitch:"scene-pitch",price:"scene-price",plan:"scene-memo",
  rival:"scene-event-marker","buyer-event":"scene-event-marker"
};
let cameraFlight;
const showProp=node=>Boolean(node&&(!node.hidden||node.hasAttribute("data-camera-outgoing")));
function startCameraFlight(previous,next){
  clearCameraFlight();
  const incoming=el(sceneText[next]), previousText=el(sceneText[previous]);
  const outgoing=previousText!==incoming&&previousText?.children.length&&!previousText.classList.contains("label-only")
    ?previousText:null;
  cameraFlight={outgoing,incoming,previous,progress:0};
  frame.dataset.entering="";
  if(outgoing)outgoing.dataset.cameraOutgoing="";
  for(const node of [outgoing,incoming]){
    if(node){node.dataset.cameraText="";node.inert=true;}
  }
  placeProps(0);
}
function clearCameraFlight(){
  if(!cameraFlight)return;
  for(const node of [cameraFlight.outgoing,cameraFlight.incoming]){
    if(!node)continue;
    delete node.dataset.cameraOutgoing;delete node.dataset.cameraText;
    node.style.removeProperty("--camera-text-opacity");
    node.style.removeProperty("--camera-prop-visible");
    node.inert=false;
  }
  cameraFlight=null;
}
function textFade(progress,start,end){
  const amount=Math.max(0,Math.min(1,(progress-start)/(end-start)));
  return amount*amount*(3-2*amount);
}
function attach(node,coordinate,size){
  if(!showProp(node))return;
  const point=project(coordinate);if(!point)return;
  place(node,node.id==="counter-refresh"?Math.min(point.rect.width-36,point.x):point.x,point.y);
  if(size){
    node.style.setProperty("--plane-width",size.w*point.scale+"px");
    node.style.setProperty("--plane-height",size.h*point.scale+"px");
    node.style.setProperty("--plane-tilt",Math.atan(size.slope)+"rad");
  }
}
function attachPlane(node,area){
  if(!showProp(node))return;
  if(cameraFlight){
    const visible=area.facing>.24&&area.width>42&&area.height>32;
    node.style.setProperty("--camera-prop-visible",visible?"1":"0");
    if(!visible)return;
  }
  const rect=frame.getBoundingClientRect(),bounds=root.getBoundingClientRect();
  place(node,area.x+bounds.left-rect.left,area.y+bounds.top-rect.top);
  node.style.setProperty("--plane-width",area.width+"px");
  node.style.setProperty("--plane-height",area.height+"px");
  node.style.setProperty("--plane-tilt",area.tilt+"rad");
}
function placePeople(model=null){
  if(!showProp(el("scene-people")))return;
  el("persona-targets").querySelectorAll(".buyer-point img").forEach((img,i)=>{
    if(model){
      const rendered=model.portrait(i);
      if(rendered&&img.dataset.portrait!==rendered.key){img.src=rendered.url;img.dataset.portrait=rendered.key;}
    }else{
      const avatar=Number(latest.people?.[i]?.avatar??i), look=latest.people?.[i]?.look??"neutral";
      const person=bodies[i], key=`svg:${i}:${avatar}:${look}`;
      if(img.dataset.portrait===key)return;
      const projection=figureProjection({...person,x:23,y:73,yaw:0});
      const thumbnail=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 46 46"><rect width="46" height="46" fill="#f1e0cc"/>
        <g transform="translate(0,-3)">${figureHead(projection,avatar,look)}</g></svg>`;
      img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(thumbnail);
      img.dataset.portrait=key;
    }
  });
  const rect=frame.getBoundingClientRect();
  const index=selectedIndex(), body=bodies[index];
  const bounds=model?root.getBoundingClientRect():null;
  const guest=height=>{
    const [x,y]=model.guestPoint(index,height);
    return {x:x+bounds.left-rect.left,y:y+bounds.top-rect.top};
  };
  const top=model?guest(1.64):project([body.x,body.y-72]);
  const ground=model?guest(.020):project([body.x,body.y+3]);
  for(const hit of el("persona-hit-targets").children){
    const i=Number(hit.dataset.personIndex), person=bodies[i];
    const toFrame=([x,y])=>({x:x+bounds.left-rect.left,y:y+bounds.top-rect.top});
    const high=model?toFrame(model.guestPoint(i,1.63)):project([person.x,person.y-73]);
    const low=model?toFrame(model.guestPoint(i,.020)):project([person.x,person.y+1]);
    if(!high||!low)continue;
    const height=Math.max(40,low.y-high.y), width=Math.max(42,height*.52);
    Object.assign(hit.style,{left:high.x-width/2+"px",top:high.y-5+"px",width:width+"px",height:height+7+"px"});
  }
  const profile=el("persona-labels").firstElementChild;
  if(!top||!ground||!profile)return;
  const x=top.x, tall=ground.y-top.y;
  const headLine=Math.min(...bodies.map((person,i)=>{
    if(!model)return project([person.x,person.y-76])?.y??top.y;
    const [,y]=model.guestPoint(i,1.70);
    return y+bounds.top-rect.top;
  }));
  const width=profile.offsetWidth, height=profile.offsetHeight;
  const profileX=Math.max(9,Math.min(rect.width-width-9,x-width/2));
  const profileY=Math.max(45,headLine-height-25);
  profile.style.setProperty("--profile-x",profileX+"px");
  profile.style.setProperty("--profile-y",profileY+"px");
  const lineX=Math.max(profileX+12,Math.min(profileX+width-12,x));
  const lineY=profileY+height;
  const targetY=top.y-7;
  el("people-wires").querySelector("path").setAttribute("d",targetY>lineY+4?
    `M${lineX} ${lineY} V${(lineY+targetY)*.5} H${x} V${targetY}`:"");
  const spot=el("persona-spotlight"), start=Math.max(10,top.y-tall*.60), bottom=ground.y-1;
  spot.style.setProperty("--spot-x",x+"px");
  spot.style.setProperty("--spot-y",(top.y+tall*.33)+"px");
  spot.style.setProperty("--spot-w",Math.max(52,tall*.48)+"px");
  spot.style.setProperty("--spot-h",Math.max(90,tall*.92)+"px");
  const radius=Math.max(30,tall*.282);
  const key=Math.max(3,tall*.033);
  spot.querySelector(".spot-cone").setAttribute("d",`M${x-key} ${start} Q${x} ${start-5} ${x+key} ${start} L${x+radius} ${bottom} Q${x} ${bottom+tall*.075} ${x-radius} ${bottom} Z`);
  for(const [selector,cx,cy,rx,ry] of [[".spot-mouth",x,start,key*1.16,4],[".floor-light",x,bottom,radius,tall*.071]]){
    const ellipse=spot.querySelector(selector);
    for(const [field,val] of Object.entries({cx,cy,rx,ry}))ellipse.setAttribute(field,val);
  }
}
function placeStoreProps(){
  const modelBounds=root.getBoundingClientRect(), frameBounds=frame.getBoundingClientRect();
  const offsetX=modelBounds.left-frameBounds.left,offsetY=modelBounds.top-frameBounds.top;
  el("counter-options").querySelectorAll("[data-slot-index]").forEach(node=>{
    const hit=shopModel.plateBounds(Number(node.dataset.slotIndex));
    place(node,hit.x+offsetX,hit.y+offsetY);
    for(const size of ["width","height","rise"])node.style.setProperty("--plate-hit-"+size,hit[size]+"px");
  });
  const refresh=el("counter-refresh");
  if(refresh){
    const [x,y]=shopModel.counterActions();
    place(refresh,x+offsetX,y+offsetY);
  }
}
function placeProps(progress){
  if(!svg)return;
  if(cameraFlight){
    if(typeof progress==="number")cameraFlight.progress=progress;
    const {outgoing,incoming,progress:beat}=cameraFlight;
    outgoing?.style.setProperty("--camera-text-opacity",1-textFade(beat,.06,.54));
    incoming?.style.setProperty("--camera-text-opacity",textFade(beat,.48,.92));
  }
  const standHit=el("ranking-stand-hit");
  standHit.hidden=!shopModel||!root.hasAttribute("data-live-store")||Boolean(cameraFlight)||!["opening","shop"].includes(camera);
  if(!standHit.hidden){
    const bounds=shopModel.rankingHitBounds();
    standHit.hidden=bounds.facing<.18||bounds.width<10||bounds.height<10;
    if(!standHit.hidden)attachPlane(standHit,bounds);
  }
  if(camera==="opening")return;
  if(shopModel&&root.hasAttribute("data-live-store")&&!root.hasAttribute("data-handoff")){
    if(showProp(el("counter-options")))placeStoreProps();
    if(showProp(el("scene-people")))placePeople(shopModel);
    if(showProp(el("scene-price")))attachPlane(el("scene-price"),shopModel.priceBounds());
    if(showProp(el("scene-memo")))attachPlane(el("scene-memo"),shopModel.memoBounds());
    if(showProp(el("scene-leaderboard")))attachPlane(el("scene-leaderboard"),shopModel.rankingBounds());
    const eventMarker=el("scene-event-marker");
    if(showProp(eventMarker)){
      const shot=eventMarker===cameraFlight?.outgoing?cameraFlight.previous:camera;
      const [x,y]=shopModel.eventPoint(shot);
      const rect=frame.getBoundingClientRect(),bounds=root.getBoundingClientRect();
      place(eventMarker,Math.max(68,Math.min(bounds.width-68,x))+bounds.left-rect.left,
        Math.max(92,y)+bounds.top-rect.top);
    }
    if(showProp(el("scene-pitch"))){
      const pitch=el("scene-pitch");
      const [handX,handY,handBottom]=shopModel.gripOnScreen(), rect=frame.getBoundingClientRect(), bounds=root.getBoundingClientRect();
      const x=handX+bounds.left-rect.left,y=handY+bounds.top-rect.top;
      const narrow=rect.width<680;
      place(pitch,narrow?rect.width*.5:Math.min(rect.width-248,x+rect.width*.23),
        narrow?Math.max(10,Math.min(rect.height-pitch.offsetHeight-10,handBottom+bounds.top-rect.top+12)):y);
    }
    return;
  }
  const body=bodies[selectedIndex()];
  el("counter-options").querySelectorAll("[data-slot-index]").forEach(node=>{
    const [x,y]=shelf[Number(node.dataset.slotIndex)];attach(node,[x,y+24]);
  });
  attach(el("counter-refresh"),[exchange[0],exchange[1]+(frame.clientWidth<680?-6:0)]);
  placePeople();
  const hand=productPalm(body);
  attach(el("scene-pitch"),frame.clientWidth<680?[hand[0]+8,hand[1]+58]:[hand[0]+72,hand[1]-9]);
  attach(el("scene-price"),[board.x,board.y],board);
  attach(el("scene-memo"),[laptop.x,laptop.y],laptop);
  attach(el("scene-event-marker"),camera==="rival"?[885,24]:camera==="attention"?[325,4]:camera==="buyer-event"?[body.x+16,body.y-91]:[laptop.x,laptop.y-42]);
}
function setView(value){view=value;svg.setAttribute("viewBox",value.join(" "));placeProps();}
function showCamera(shot){
  root.dataset.camera=shot;
  root.classList.toggle("interior",interior.has(shot));
  root.classList.toggle("street-close",["audience","pitch","buyer-event"].includes(shot));
  root.classList.toggle("office-close",["plan","fatigue"].includes(shot));
}
let resumeFade;
function clearResumeFade(){
  resumeFade?.cancel();resumeFade=null;
  delete root.dataset.handoff;
  shopModel.hide();
  delete root.dataset.liveStore;
}
function finishStoreEntry(shot){
  clearCameraFlight();
  delete frame.dataset.entering;
  showCamera(shot);
  frame.toggleAttribute("data-look-around",Boolean(latest.running)&&shot!=="leaderboard");
  if(!latest.running&&!["opening","counter","audience","pitch","price","plan","leaderboard"].includes(shot)){
    if(motion.matches)clearResumeFade();
    else{
      root.dataset.handoff="";
      const canvas=root.querySelector(".live-store");
      resumeFade=canvas.animate([{opacity:1},{opacity:0}],{duration:260,easing:"ease-in-out",fill:"forwards"});
      resumeFade.onfinish=()=>{clearResumeFade();placeProps();};
    }
  }
  placeProps();
  window.dispatchEvent(new Event("campaign:arrived"));
}
function useStore(next,previous){
  if(shopModel&&(next==="leaderboard"||previous==="leaderboard")){
    if(resumeFade)clearResumeFade();
    root.dataset.liveStore="";
    startCameraFlight(previous,next);
    delete frame.dataset.lookAround;
    shopModel.moveLeaderboard(next,previous,motion.matches);
    return true;
  }
  if(shopModel&&latest.running){
    root.dataset.liveStore="";
    startCameraFlight(previous,next);
    delete frame.dataset.lookAround;
    shopModel.moveRun(next,previous,motion.matches);
    return true;
  }
  if(!shopModel||previous!=="opening"&&!["opening","counter","audience","pitch","price","plan"].includes(next))return false;
  delete frame.dataset.lookAround;
  if(resumeFade)clearResumeFade();
  root.dataset.liveStore="";
  if(previous==="opening"&&next!=="opening"){
    startCameraFlight(previous,next);
    if(["counter","plan","fatigue"].includes(next))shopModel.start(motion.matches,next);
    else shopModel.approach(motion.matches,next);
  }else if(previous==="counter"&&next==="audience"){
    frame.dataset.counterExit="";
    startCameraFlight(previous,next);
    shopModel.exit(motion.matches);
  }else if(previous==="audience"&&next==="pitch"||previous==="pitch"&&next==="audience"){
    startCameraFlight(previous,next);
    shopModel.moveToPitch(motion.matches,next==="pitch");
  }else if(previous==="pitch"&&next==="price"||previous==="price"&&next==="pitch"){
    startCameraFlight(previous,next);
    shopModel.moveToPrice(motion.matches,next==="price");
  }else if(previous==="price"&&next==="plan"||previous==="plan"&&next==="price"){
    startCameraFlight(previous,next);
    shopModel.moveToPlan(motion.matches,next==="plan");
  }else if(next==="opening"){
    showCamera(next);
    shopModel.opening();
  }else if(next==="counter"){
    showCamera(next);
    shopModel.counter();
  }else if(next==="pitch"){
    showCamera(next);
    shopModel.pitch();
  }else if(next==="price"){
    showCamera(next);
    shopModel.price();
  }else if(next==="plan"){
    showCamera(next);
    shopModel.plan();
  }else{
    showCamera(next);
    shopModel.audience();
  }
  return true;
}
function moveCamera(next,hud){
  const destination=shotFrame(next,hud);
  if(next===camera&&destination.every((n,i)=>n===target[i]))return;
  const previous=camera;
  const crossed=interior.has(next)!==interior.has(camera);
  cancelAnimationFrame(queuedFrame);
  if(next===previous&&frame.hasAttribute("data-entering"))return;
  camera=next;target=destination;
  root.style.removeProperty("--camera-filter");
  if(useStore(next,previous)){setView(destination);return;}
  if(previous==="counter"&&next==="audience")clearCounterLabels();
  if(shopModel&&root.hasAttribute("data-live-store")){
    clearCameraFlight();
    clearResumeFade();
    delete frame.dataset.entering;
  }
  showCamera(next);
  if(motion.matches||previous==="opening"&&next==="counter"){setView(destination);return;}
  const origin=view.slice(), start=performance.now(), duration=crossed?710:510;
  const step=time=>{
    const u=Math.max(0,Math.min(1,(time-start)/duration)), smooth=u*u*(3-2*u);
    const pull=crossed?Math.sin(Math.PI*u)*.08:0;
    const mixed=origin.map((value,i)=>value+(destination[i]-value)*smooth);
    mixed[0]-=mixed[2]*pull/2;mixed[1]-=mixed[3]*pull/2;mixed[2]*=1+pull;mixed[3]*=1+pull;
    if(crossed)root.style.setProperty("--camera-filter",`blur(${Math.sin(Math.PI*u)*2}px)`);
    setView(mixed);
    if(u<1)queuedFrame=requestAnimationFrame(step);
    else root.style.removeProperty("--camera-filter");
  };
  queuedFrame=requestAnimationFrame(step);
}
function clearCounterLabels(){
  delete frame.dataset.counterExit;
  window.dispatchEvent(new Event("campaign:counter-clear"));
}
function show(){
  root.innerHTML=`<svg viewBox="${view.join(" ")}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs><linearGradient id="window-glass" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#817389"/><stop offset="1" stop-color="#534960"/></linearGradient>
    <filter id="shop-shadow" x="-40%" y="-80%" width="200%" height="270%"><feGaussianBlur stdDeviation="12"/></filter></defs>
    <g class="shop-state"><ellipse cx="345" cy="333" rx="184" ry="39" fill="#6f5b8a" opacity=".13" filter="url(#shop-shadow)"/>
      ${block(-103,-71,-7,212,139,9,"tile",11)}
      ${polygon([[-61,37,2.2],[55,37,2.2],[55,60,2.2],[-61,60,2.2]],"#efe6ee")}
      ${alley()}
      <g data-storefront>${storefront()}</g>${holidayForecourt()}<g id="shipping-orders"></g>
      ${fallbackNeon()}
      <g class="shop-price">${priceStand()}</g>
      <g class="street-people"><g id="street-figures"></g><g id="hand-item"></g></g>
      <g class="rival-store" transform="translate(535 -34)">
        <ellipse cx="345" cy="333" rx="182" ry="38" fill="#71637b" opacity=".16" filter="url(#shop-shadow)"/>
        ${block(-103,-71,-7,212,139,9,"tile",11)}${storefront(true)}${storefrontPlanter}
      </g>
      <path d="M510 310q68 38 142 0t144-12" fill="none" stroke="#a68daf" stroke-width="1.35" stroke-dasharray="4 4" opacity=".72"/>
    </g><g class="counter-state"><g id="counter-display">${insideCounter(counterDrawing,true)}<g id="table-items"></g></g><g class="office-laptop">${insideCounter(shopDrawing)}${laptopDrawing()}</g></g></svg>`;
  svg=root.firstElementChild;
  root.dataset.camera=camera;
  shopModel=mountStore(root,{onArrival:finishStoreEntry,onLayout:placeProps,onCounterClear:clearCounterLabels,onGuestMotion:active=>{
    frame.toggleAttribute("data-guest-moving",active);
  }});
  if(shopModel){root.dataset.liveStore="";shopModel.opening();}
  new ResizeObserver(()=>{moveCamera(camera,latest);placeProps();}).observe(frame);
  let pointer=null;
  frame.addEventListener("pointerdown",event=>{
    if(!frame.hasAttribute("data-look-around")||event.button!==0||event.target.closest("button,a,input,summary"))return;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY};
    frame.setPointerCapture(event.pointerId);
  });
  frame.addEventListener("pointermove",event=>{
    if(pointer?.id!==event.pointerId)return;
    shopModel.orbit(event.clientX-pointer.x,event.clientY-pointer.y);
    pointer.x=event.clientX;pointer.y=event.clientY;
  });
  frame.addEventListener("lostpointercapture",()=>{pointer=null;});
}
function update(hud){
  latest=hud;
  const {orders=0,camera:next="shop",people=[],products=[],product,shuffling}=hud;
  shopModel?.update({products,product,shuffling,people,selectedGuest:selectedIndex(),actor:hud.actor,orders,running:hud.running,
    priceLabel:hud.priceLabel,event:hud.event??"",playing:Boolean(hud.playing),ended:Boolean(hud.ended),skin:hud.skin});
  shopModel?.paintRanking(hud.ranking);
  moveCamera(next,hud);
  if(orders!==previousOrders){previousOrders=orders;el("shipping-orders").innerHTML=parcels(orders);}
  const batch=products.map(item=>item.id).join("|");
  if(inventory!==batch){
    inventory=batch;
    el("table-items").innerHTML=products.map((item,i)=>{
      const [x,y]=shelf[i];
      return `<g class="table-item" data-stock="${i}" transform="translate(${x} ${y})">
        <ellipse class="item-glow" rx="28" ry="11" cy="2"/><ellipse rx="19" ry="5" cy="2" fill="#85738d" opacity=".16"/>
        ${littleItem(item.geometry??item.id,.91,counterDrawing)}
      </g>`;
    }).join("");
  }
  el("table-items").classList.toggle("defocused",Boolean(shuffling));
  el("table-items").querySelectorAll(".table-item").forEach((node,i)=>node.classList.toggle("active",products[i].id===product?.id));
  const index=selectedIndex();
  const presenting=next==="pitch";
  const avatars=bodies.map((_,i)=>Number(people[i]?.avatar??i));
  const figureKey=`${avatars.join("|")}:${people.map(row=>row.look).join("|")}:${index}:${presenting}`;
  if(figureKey!==previousFigures){
    previousFigures=figureKey;
    el("street-figures").innerHTML=bodies.map((body,i)=>
      person(body,i,avatars[i],presenting&&index===i,index===i,people[i]?.look)).join("");
  }
  const geometry=product?.geometry??product?.id??"box";
  const avatar=avatars[index];
  const identity=geometry+":"+index+":"+avatar;
  if(handItem!==identity){
    handItem=identity;
    el("laptop-product").innerHTML=littleItem(geometry,.72);
    const [x,y]=productPalm(bodies[index]);
    const [skin,shade]=skinFor(avatar);
    const overhang=productOverhang[geometry]??7;
    el("hand-item").innerHTML=`<g transform="translate(${x} ${y})">
      <path class="holding-hand" d="M-4-1q1-3 5-3l6 2 2 3q-1 3-5 3l-7-1Z" fill="${shade}"/>
      <g transform="translate(${overhang} -3.2)">${littleItem(geometry,.52)}</g>
      <g class="holding-hand" fill="${skin}">
        <path d="M-4-2q2-1 4-.3l2 1.2q.9 1-.1 1.8H.2q1.3 1 3.5.8L8 .4q1.5 0 1.4 1.2-.4 1.7-3.1 3-5.4 1.4-8.6-.7l-2-2Z"/>
        <path d="M3.5 2.4 7 1.8m-2.7 2L7 3" fill="none" stroke-width=".46"/>
      </g></g>`;
  }
  if(next==="rival"){
    root.querySelector(".rival-store .store-lettering").textContent=hud.actor?.brand?.slice(0,22).toUpperCase()??"MARKET GOODS";
  }
  const rival=el("rival-avatar");
  const actor=Number(hud.actor?.avatar??0);
  if(rival&&rival.dataset.variant!==String(actor)){
    rival.dataset.variant=String(actor);
    const portraitProjection=figureProjection({x:0,y:70,yaw:-.32});
    rival.innerHTML=`<svg viewBox="-16 -17 32 34" aria-hidden="true"><rect x="-16" y="-17" width="32" height="34" rx="4" fill="#eaddeb"/>
      <g stroke="#65556e" stroke-width=".68" stroke-linecap="round" stroke-linejoin="round">${figureHead(portraitProjection,actor)}</g></svg>`;
  }
  placeProps();
}
view=target=shotFrame("opening",latest);
show();
window.addEventListener("campaign:hud",event=>update(event.detail));
window.addEventListener("campaign:layout",placeProps);
window.addEventListener("campaign:ranking",event=>shopModel?.paintRanking(event.detail));
el("leaderboard-rows").addEventListener("scroll",event=>{
  const list=event.currentTarget;
  const range=list.scrollHeight-list.clientHeight;
  shopModel?.scrollRanking(range>0?list.scrollTop/range:0);
});
update(globalThis.campaignHud??{orders:0,camera:"opening"});
