(() => {
  const $=s=>document.querySelector(s), el=id=>document.getElementById(id);
  const panel=$("#console"), game=$(".game"), dialog=$("#dialog");
  const key="goglobal.training.us.1", fromFile=location.protocol==="file:";
  const publishedPlay="https://goglobal-engine.onrender.com/play/";
  const steps=["商品","客群","卖点","定价","计划"];

  const phases=["试投","正式投放","优化收尾"], periods=["01–05","06–20","21–30"];
  const slots=["trial","launch","close"], cap=1200;
  const format=new Intl.NumberFormat("en-US",{maximumFractionDigits:0}), fmt=number=>format.format(number||0);
  const money=(number,digits=0)=>{
    number=Number(number||0);
    const value=digits?number.toLocaleString("en-US",{maximumFractionDigits:digits}):fmt(Math.abs(number));
    return `${number<0?"−":""}$${number<0?value.replace(/^-/, ""):value}`;
  };
  const signed=num=>(num>0?"+":"")+money(num);
  const safe=value=>String(value??"").replace(/[&<>"']/g, char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
  const narrative=value=>String(value??"").replaceAll("模拟","推演");
  const safeNarrative=value=>safe(narrative(value));
  const inkIcons={
    store:'<path d="M3 10h18l-2-5H5zm2 0v10h14V10M8 20v-6h4v6m-5-10 1-5m4 5V5m4 5-1-5m0 9h2v3h-2z"/>',
    box:'<path d="m3 7 9-5 9 5v10l-9 5-9-5zm0 0 9 5 9-5m-9 5v10M8 4l9 5v4"/>',
    people:'<path d="M3 20v-2c0-3 3-5 6-5s6 2 6 5v2m1-6q5 1 5 5v1"/><circle cx="9" cy="7" r="3"/><path d="M16 4q5 1 4 5-1 2-4 2"/>',
    spark:'<path d="M12 2c.8 6.5 3.5 9 10 10-6.5.8-9.2 3.5-10 10C11 15.5 8.5 12.8 2 12c6.5-1 9-3.5 10-10Z"/>',
    tag:'<path d="M3 4h8l10 10-7 7L3 10zm5 3v1"/>',
    plan:'<path d="M4 5h16v15H4zm0 5h16M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2"/>',
    trophy:'<path d="M8 4h8v6a4 4 0 0 1-8 0zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-4 1h8"/>',
    arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
    back:'<path d="M20 12H5m6-6-6 6 6 6"/>',
    cycle:'<path d="M19 8a8 8 0 0 0-14-1l-2 3m0-5v5h5m-3 6a8 8 0 0 0 14 1l2-3m0 5v-5h-5"/>',
    chart:'<path d="M4 4v16h16M7 15l4-5 4 2 5-6"/>',
    book:'<path d="M4 4h6l2 2 2-2h6v15h-6l-2 2-2-2H4zm8 2v15m-5-11h2m6 0h2m-10 4h2m6 0h2"/>',
    minus:'<path d="M5 12h14"/>',
    pause:'<path d="M9 5v14m6-14v14"/>',
    play:'<path d="m8 5 11 7-11 7z"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    paper:'<path d="m4 5 16 7-16 7 2-7zm2 7h7"/>'
  };
  const draw=name=>'<svg class="ink-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+inkIcons[name]+'</svg>';
  const stepIcons=["box","people","spark","tag","plan"];
  const storefronts={main:"主街商铺",brick:"布鲁克林红砖",diner:"加州公路餐吧",flagship:"曼哈顿旗舰店"};
  const firstProgress={unlocked:["main"],completed:0,best_net:null,profitable_products:0,best_lift:null};
  const fresh=()=>({view:0,maxView:0,skin:"main",product:null,deck:[],persona:"head",pitch:0,pitchBrief:null,wording:"",price:null,manual:false,
    route:"steady",tasks:{},seed:crypto.getRandomValues(new Uint32Array(1))[0],runId:null,replay:null,records:[],speed:2});
  function load(){
    try{
      const stored=JSON.parse(localStorage.getItem(key));
      return {...fresh(),...stored};
    }catch{return fresh();}
  }
  let state=load(), run=null, personas=[], pricing=null, busy=false, booted=false;
  let opening=true, entering=false, booting=null;
  let clock=0, playing=false, problem="", pricingVersion=0, coachResult=null, coachLoading=false;
  const eventCopy=new Map();
  let planDrag=null, suppressTagClick=false, selectedTask="", shuffling=false;
  let status=null, taskData=null, tagBusy=false, briefRequest=null, tasksRevision=0, personaRefinement=null;
  let leavingCounter=false, pricingError=false;
  if(!state.runId&&!state.manual&&state.view<4)state.price=null;
  if(state.pitchBrief&&state.pitchBrief.version!==4){
    if(state.view>=3)state.replayPitchCopy??=state.pitchBrief.part_labels?.[state.pitch];
    state.pitchBrief=null;
  }
  const entryUrl=new URL(location.href);
  let requestedSkin=entryUrl.searchParams.get("skin");
  if(requestedSkin&&entryUrl.protocol!=="file:"){
    entryUrl.searchParams.delete("skin");
    history.replaceState(null,"",entryUrl);
  }
  if(!unlockedSkins().includes(state.skin))state.skin="main";
  const rankKey="goglobal.rank.cache.v1";
  let ranking=null, rankRequest=null, rankSlow=false;
  let rankingOpen=false, rankingTrigger;
  try{
    const cached=JSON.parse(localStorage.getItem(rankKey));
    if(Array.isArray(cached?.entries)&&Date.now()-cached.at<86400000)ranking=cached;
  }catch{}
  const authResult=new URLSearchParams(location.search).get("zhihu");
  if(authResult)history.replaceState(null,"",location.pathname);
  let accountNotice=0;
  const authNotes={state:"登录已过期，请再试一次。",unavailable:"当前试玩可直接以访客身份游玩。",failed:"登录未完成，请再试一次。",
    exchange:"未能完成知乎授权，请再试一次。",profile:"暂未取得知乎资料，可继续匿名游玩。",cancelled:"已取消知乎登录。"};
  const taskDefaults={
    test:{id:"test",label:"小预算试投",icon:"◉"},
    reach:{id:"reach",label:"投放流量",icon:"↗"},
    proof:{id:"proof",label:"做产品演示",icon:"◇"},
    return:{id:"return",label:"追踪意向客",icon:"◎"},
    offer:{id:"offer",label:"限时优惠",icon:"%"}
  };
  const taskInfo=id=>taskData?.find(task=>task.id===id)??taskDefaults[id];
  const plannedSpend=()=>Object.values(state.tasks).reduce((total,task)=>total+Number(task.budget),0);
  const planAllowed=()=>Object.keys(state.tasks).length>0&&plannedSpend()>0&&plannedSpend()<=cap;
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(state));}catch{}};
  function unlockedSkins(){
    const unlocked=state.achievements?.unlocked;
    return Object.keys(storefronts).filter(id=>id==="main"||Array.isArray(unlocked)&&unlocked.includes(id));
  }
  function acceptAchievements(latest, afterGame=false){
    if(!Array.isArray(latest?.unlocked))return;
    const prior=unlockedSkins();
    state.achievements=latest;
    const unlocked=unlockedSkins();
    if(afterGame){
      const awarded=unlocked.filter(id=>!prior.includes(id));
      if(awarded.length)state.lastAwards=awarded;
    }
    if(!unlocked.includes(state.skin))state.skin="main";
    if(!state.runId&&unlocked.includes(requestedSkin))state.skin=requestedSkin;
    requestedSkin=null;
    save();
  }
  function skinGoal(){
    const {completed,best_net,profitable_products,best_lift,target_lift}=state.achievements??firstProgress;
    const unlocked=unlockedSkins();
    if(!unlocked.includes("brick"))return {name:"布鲁克林红砖",rule:"完成首局 30 天",progress:`${completed}/1 局`};
    if(!unlocked.includes("diner"))return {name:"加州公路餐吧",rule:"单局净利润为正",progress:`最佳 ${money(best_net,2)}`};
    if(!unlocked.includes("flagship"))return {name:"曼哈顿旗舰店",
      rule:`用两款商品分别盈利，其中一局比不调整策略多赚 ${money(target_lift/100)}`,
      progress:`${Math.min(profitable_products,2)}/2 款盈利 · 最佳策略增益 ${money(Math.max(0,best_lift??0)/100,2)}`};
    return null;
  }
  const persona=()=>personas.find(item=>item.id===state.persona);
  const appearance=row=>["female","male"].includes(row.look)?row.look:"neutral";
  const concepts=[[/开罐|消音器|开瓶|夹扣|opener|clip/i,"clip"],[/杯|水瓶|bottle/i,"bottle"],[/灯|lamp/i,"lamp"],[/收纳包|pouch/i,"pouch"]];
  const conceptFor=text=>concepts.find(([pattern])=>pattern.test(text))?.[1]??"box";
  const choice=(action,value,label,cls="",pressed,extra="")=>`<button type="button" data-action="${action}"${value===undefined?"":` data-value="${safe(value)}"`} class="${cls}"${pressed===undefined?"":` aria-pressed="${pressed}"`} ${extra}>${label}</button>`;
  const heading=(text,badge)=>`<div class="panel-head"><h2 tabindex="-1">${text}</h2><span class="badge">${badge}</span></div>`;
  const prompt=(text,sub)=>`<div class="prompt"><h3 tabindex="-1">${text}</h3><p>${sub}</p></div>`;
  const disabled=()=>busy?"disabled":"";
  function plan(){
    const {title,category,description,unit_cost,fulfillment,trend}=state.product;
    return {product:{title,category,description,unit_cost,fulfillment,market_item:trend?.name?.slice(0,160)??""},sample:state.product.id?.startsWith("tt-")?null:state.product.id??null,
      persona:state.persona,pitch:state.pitch,pitch_copy:state.pitchBrief?.part_labels[state.pitch]??state.replayPitchCopy??"",
      wording:state.wording.trim(),price:state.price===null?1:Number(Number(state.price).toFixed(2)),route:state.route,seed:state.seed,tasks:state.tasks};
  }
  async function api(path,body){
    const endpoint=path.split("?",1)[0];
    const timeout=["/status","/products","/runs"].includes(endpoint)?95000:endpoint==="/leaderboard"?70000:30000;
    const options={signal:AbortSignal.timeout(timeout)};
    const publicRank=fromFile&&endpoint==="/leaderboard";
    if(publicRank)options.credentials="omit";
    if(body!==undefined)Object.assign(options,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    const url=(publicRank?new URL(publishedPlay).origin:"")+"/v1/training"+path;
    const res=await fetch(url,options);
    if(!res.ok){
      const error=new Error(res.status===503?"服务暂时无法连接":"本次操作没有完成");
      error.status=res.status;
      if(res.status===422)error.detail=(await res.json().catch(()=>null))?.detail;
      throw error;
    }
    return res.json();
  }

  function productForm(){
    const any=state.product&&!state.product.id?state.product:{};
    return `<form id="product-form" class="custom-form">
      <label>商品名称<input name="title" required maxlength="120" placeholder="例如 易拉罐开瓶消音器" value="${safe(any.title)}"></label>
      <label>用途或卖点（选填）<input name="description" maxlength="240" placeholder="例如 在办公室开罐时减少声音" value="${safe(any.description)}"></label>
      <details class="product-costs">
        <summary>调整成本（选填）</summary>
        <div class="product-cost-fields">
          <label>每件进货成本（美元）<input name="unit_cost" type="number" min="0" max="5000" step=".01" placeholder="8" value="${safe(any.unit_cost)}"></label>
          <label>每件打包与配送（美元）<input name="fulfillment" type="number" min="0" max="5000" step=".01" placeholder="3" value="${safe(any.fulfillment)}"></label>
        </div>
        <small>空白时按每件 $8 进货、$3 打包配送试算。</small>
      </details>
      <button class="primary" type="submit">使用这个商品</button>
    </form>`;
  }
  function buyerStep(){
    if(!personas.length)return "";
    const bar=(value,tone)=>{
      const percent=Math.max(0,Math.min(100,Math.round(Number(value)||0)));
      return `<td><div class="buyer-meter ${tone}"><span aria-hidden="true" style="--percent:${percent}%"></span><b>${percent}%</b></div></td>`;
    };
    return `<details id="buyer-distribution"><summary>客群分布</summary>
      <div class="inset-distribution"><table>
        <thead><tr><th scope="col">客群</th><th scope="col">买家占比</th><th scope="col" title="同参照价货架的本局试算">竞品加购 · 试算</th></tr></thead>
        <tbody>${personas.map(row=>`<tr><th scope="row">${safe(row.label)}</th>${bar(row.share,"market-share")}${bar(row.competition,"rival-share")}</tr>`).join("")}</tbody>
      </table></div>
    </details>`;
  }
  function paintPersona(id){
    const group=el("scene-people"), row=personas.find(item=>item.id===id);
    const details=el("persona-labels"), spotlight=el("persona-spotlight");
    spotlight.hidden=!row;
    if(!row){
      details.replaceChildren();delete details.dataset.target;delete details.dataset.persona;return;
    }
    for(const button of group.querySelectorAll("[data-action=persona]")){
      button.setAttribute("aria-pressed",String(button.dataset.value===id));
    }
    const signature=JSON.stringify(row);
    if(details.dataset.target===signature)return;
    details.dataset.target=signature;
    details.innerHTML=`<article class="persona-profile">
        <header class="persona-tag identity"><div class="persona-profile-name">
          <h3>${safe(row.label)}</h3><span>${safe(row.name)} · ${safe(row.age)}</span></div></header>
        <div class="persona-tag motive"><small>为什么买</small><strong>${safeNarrative(row.need)}</strong></div>
        <div class="persona-tag context"><small>使用场景</small><strong>${safeNarrative(row.context)}</strong></div>
        <div class="persona-tag habit"><small>购物习惯</small><strong>${safeNarrative(row.habit)}</strong></div>

      </article>`;
    details.dataset.persona=id;
    window.dispatchEvent(new Event("campaign:layout"));
  }
  function choosePersona(id){
    if(state.persona===id||!personas.some(row=>row.id===id))return;
    state.persona=id;pricing=null;pricingVersion++;
    save();score();
  }
  function pitchOptions(){
    return (state.pitchBrief?.part_labels??[]).map((text,i)=>
      text?choice("pitch",i,safe(text),"tile",i===state.pitch&&!state.wording.trim()):"").join("");
  }
  function pitchSource(){
    if(!state.pitchBrief)return "正在整理卖点…";
    if(!state.pitchBrief.part_labels.some(Boolean))return "还缺少商品特点，可以直接写下你的卖点";
    return "";
  }
  function pitchStep(){
    return `<div class="story">${pitchOptions()}</div>
      <label class="pitch-label"><span class="visually-hidden">自定义卖点</span><input id="pitch-wording" maxlength="120" value="${safe(state.wording)}" placeholder="写一句自己的卖点"></label>`;
  }
  const priceMoney=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});
  const dollars=value=>priceMoney.format(Number(value)||0);
  function priceRange(cost, market){
    const points=[cost,market?.low,market?.high,pricing?.reference,state.product.anchor,
      Number(state.product.unit_cost)+Number(state.product.fulfillment)].map(Number).filter(n=>Number.isFinite(n)&&n>0);
    const low=points.length?Math.min(...points):1;
    const high=points.length?Math.max(...points):1;
    const min=Math.max(1,Math.min(4999,Math.floor(low*.62),Math.floor(state.price??5000)));
    const max=Math.min(5000,Math.max(min+1,Math.ceil(high*1.4),Math.ceil(state.price??1)));
    return [min,max];
  }
  function priceStep(){
    const price=state.price, market=pricing?.competitors;
    const cost=pricing?.cost?.break_even==null?null:Number(pricing.cost.break_even);
    const [min,max]=priceRange(cost,market);
    const at=value=>Math.max(0,Math.min(100,100*(Number(value)-min)/(max-min)));
    const marketLow=market?at(market.low):0, marketHigh=market?at(market.high):0;
    const marketMiddle=(marketLow+marketHigh)/2;
    return `<header class="chalk-menu-head"><div class="chalk-menu-title" lang="en">Price Menu</div>
        <strong>${safe(state.product.title)}</strong></header>
      <div class="chalk-price-card"><div class="chalk-price"><label class="visually-hidden" for="price-slider">你的售价</label>
        <output id="price-value" for="price-slider">${price===null?"—":dollars(price)}</output></div>
      <div class="chalk-axis" style="--cost-at:${at(cost)}%;--market-from:${marketLow}%;--market-to:${marketHigh}%;--market-mid:${marketMiddle}%">
        <div class="chalk-limits" id="chalk-amounts">
          <span data-axis-at="0" aria-label="最低价 ${money(min,2)}">${money(min,2)}</span>
          ${cost===null?"":`<span class="chalk-cost-amount" data-axis-at="${at(cost)}" aria-label="成本线 ${dollars(cost)}">${dollars(cost)}</span>`}
          ${market?`<span class="chalk-market-amount" data-axis-at="${marketMiddle}" aria-label="市场价格带 ${dollars(market.low)} 至 ${dollars(market.high)}">${dollars(market.low)}–${dollars(market.high)}</span>`:""}
          <span data-axis-at="100" aria-label="最高价 ${money(max,2)}">${money(max,2)}</span>
        </div>
        <div class="chalk-rail">
          <div class="chalk-track" aria-hidden="true">${market?'<i class="chalk-band"></i>':""}${cost===null?"":'<i class="chalk-cost-tick"></i>'}</div>
          ${market?'<i class="chalk-market-bracket" aria-hidden="true"></i>':""}
          <input id="price-slider" type="range" min="${min}" max="${max}" step=".01"
            value="${price??((min+max)/2).toFixed(2)}" aria-describedby="chalk-amounts" aria-valuetext="${price===null?"尚未选定":dollars(price)}">
        </div>
        <div class="chalk-notes" id="chalk-notes">
          ${cost===null?"":'<div class="chalk-note chalk-cost-label">成本线</div>'}
          ${market?'<div class="chalk-note chalk-market-label">市场价格带</div>':""}
          ${pricing?"":`<small class="chalk-status" role="status">${pricingError?"暂时无法读取定价参考":"正在读取定价参考…"}</small>`}
        </div>
      </div></div>`;
  }
  function layoutPriceAmounts(){
    const row=el("chalk-amounts"), width=row?.clientWidth;
    if(!width)return;
    const labels=Array.from(row.children).sort((a,b)=>Number(a.dataset.axisAt)-Number(b.dataset.axisAt));
    const axisWidth=row.parentElement.clientWidth, inset=(width-axisWidth)/2, gap=4;
    const notes=el("chalk-notes"), [costNote,marketNote]=notes.querySelectorAll(".chalk-note");
    if(costNote&&marketNote){
      const cost=costNote.getBoundingClientRect(),market=marketNote.getBoundingClientRect();
      notes.classList.toggle("notes-side-by-side",cost.right+gap<market.left||market.right+gap<cost.left);
    }
    row.style.removeProperty("font-size");
    let sizes=labels.map(label=>label.offsetWidth);
    const fontRatio=(width-gap*(labels.length-1))/sizes.reduce((sum,size)=>sum+size,0);
    if(fontRatio<1){
      row.style.fontSize=parseFloat(getComputedStyle(row).fontSize)*Math.max(.65,fontRatio)+"px";
      sizes=labels.map(label=>label.offsetWidth);
    }
    let leftEdge=0, remaining=sizes.reduce((sum,size)=>sum+size,0)+gap*(labels.length-1);
    labels.forEach((label,index)=>{
      const preferred=inset+axisWidth*Number(label.dataset.axisAt)/100-sizes[index]/2;
      const left=Math.max(leftEdge,Math.min(width-remaining,preferred));
      label.style.left=left+"px";
      leftEdge=left+sizes[index]+gap;
      remaining-=sizes[index]+gap;
    });
  }
  new ResizeObserver(layoutPriceAmounts).observe(el("scene-price"));
  function planStep(){
    const catalog=taskData??Object.values(taskDefaults);
    const spent=plannedSpend();
    return `<div class="memo-head"><b>30 天投放拼图</b>${choice("generate",undefined,tagBusy?"试算中…":status?.deepseek_configured?"AI 排计划":"生成计划","memo-ai",undefined,tagBusy?"disabled":"")}</div>
      <div class="budget-meter"><b id="planned-budget">${money(spent)} / ${money(cap)}</b><div class="budget-track"><i id="plan-bar" style="width:${Math.min(100,spent/cap*100)}%"></i></div>
      <span id="remaining" class="visually-hidden">${spent>cap?"超预算":"预算剩余 "+money(cap-spent)}</span></div>
      <div class="tag-tray" aria-label="营销任务">${catalog.map(item=>choice("tag",item.id,safe(item.label),"task-tag",selectedTask===item.id,
        `draggable="true" title="${safe(item.hint??"")}"`)).join("")}</div>
      <div class="phase-track">${slots.map((id,i)=>{
        const item=state.tasks[id], info=item?taskInfo(item.action):null;
        const right=i<2?"V23 C95 26 96 27 99 27 C106 27 106 41 99 41 C96 41 95 42 95 45":"V45";
        const left=i>0?"V44 C5 42 7 41 9 41 C17 41 17 27 9 27 C7 27 5 26 5 24":"V24";
        return `<div class="drop-phase ${item?"filled":""}" data-slot="${id}">
          <svg class="puzzle-edge" aria-hidden="true" viewBox="0 0 100 68" preserveAspectRatio="none"><path d="M9 1 H91 Q95 1 95 5 ${right} V63 Q95 67 91 67 H9 Q5 67 5 63 ${left} V5 Q5 1 9 1Z"/></svg>
          ${choice("slot",id,`<small>${periods[i]}</small><b>${info?safe(info.label):"＋ 拼入任务"}</b>`,"memo-slot",undefined,`aria-label="${phases[i]}，${info?safe(info.label):"放入任务"}" ${item?`draggable="true" data-move-slot="${id}"`:""}`)}
          ${item?`<label>$ <input type="number" class="phase-budget" data-phase="${id}" min="0" max="1200" step="1" value="${item.budget}" aria-label="${phases[i]}预算"></label>${choice("remove",id,"×","slot-remove",undefined,'aria-label="移除此任务"')}`:""}
        </div>`;
      }).join("")}</div>`;
  }
  function setup(){
    const i=state.view;
    const next=choice(i===4?"start":"next",undefined,
      i===4?(busy&&status?.opening_ai_configured?"AI 正在准备赛局…":"开始 30 天 "+draw("play")):
        i===1&&!personas.length?(busy?"正在分析客群…":"重试客群分析"):i===3?"确认定价":"下一步 "+draw("arrow"),"primary",undefined,
      busy||!state.product||i===3&&!(state.price>=1&&state.price<=5000)||i===4&&!planAllowed()?"disabled":"");
    panel.innerHTML=`${alertBox()}<div class="stage-nav"><span><i class="step-emblem">${draw(stepIcons[i])}</i><small>0${i+1} / 05</small><strong>${steps[i]}</strong></span>
      ${i>0?choice("go",i-1,draw("back")+" 上一步","stage-back",undefined,disabled()):""}${next}</div>`;
    const pitchNode=el("scene-pitch"), priceNode=el("scene-price"), memo=el("scene-memo"), people=el("scene-people");
    pitchNode.hidden=i!==2;priceNode.hidden=i!==3;memo.hidden=i!==4;people.hidden=i!==1;
    if(i===1){
      el("persona-hit-targets").innerHTML=personas.map((row,i)=>choice("persona",row.id,"","persona-hit",row.id===state.persona,
        `data-person-index="${i}" tabindex="-1" aria-label="选择${safe(row.label)}"`)).join("");
      const bar=el("persona-targets");
      bar.hidden=!personas.length;
      bar.innerHTML=personas.map(row=>choice("persona",row.id,
          `<img src="./vendor/open-peeps/${appearance(row)}.svg" alt="" width="41" height="41">`,
          "buyer-point",row.id===state.persona,`aria-label="${safe(row.label)}"`)).join("");
      if(!el("buyer-distribution"))people.insertAdjacentHTML("beforeend",buyerStep());
    }
    if(i===2)pitchNode.innerHTML=pitchStep()+'<small id="pitch-source" role="status">'+safe(pitchSource())+'</small>';
    if(i===3){priceNode.innerHTML=priceStep();priceNode.classList.remove("label-only");layoutPriceAmounts();}
    if(i===4)memo.innerHTML=planStep();
  }
  const alertBox=()=>problem?`<div class="error" role="alert">${safe(problem)}</div>`:"";


  const shots=["counter","audience","pitch","price","plan"];
  const eventShots={rival:"rival",questions:"buyer-event",attention:"attention",fatigue:"fatigue"};
  function currentShot(){
    if(rankingOpen)return "leaderboard";
    if(opening)return "opening";
    if(run)return run.pending?.camera??eventShots[run.pending?.type]??"shop";
    return !booted||fromFile?"shop":shots[state.view]??"shop";
  }
  function updateShelf(){
    const shelf=el("counter-options");
    const open=currentShot()==="counter"||leavingCounter;
    const fingerprint=open?state.deck.map(item=>item.id).join("|"):"";
    shelf.hidden=!open;
    if(shelf.dataset.items!==fingerprint){
      shelf.dataset.items=fingerprint;
      const trend=state.deck[0]?.trend;
      const url=trend?.window_days===1?"https://deviantly.ai/trending/products/today":"https://deviantly.ai/trending/products";
      const source=trend?`<a class="counter-source" href="${url}" target="_blank" rel="noopener noreferrer"
        title="查看美国 TikTok Shop 商品榜单。来源按其追踪到的销量变化排序。">美国热榜来源 ↗</a>`:"";
      shelf.innerHTML=open?state.deck.map((item,i)=>choice("sample",item.id,`<b>${safe(item.title)}</b>`,"counter-option",false,
        `data-slot-index="${i}" title="${safe(item.title)}"`)).join("")
        +source+`<div id="counter-refresh">${choice("shuffle",undefined,draw("cycle")+" 换一批","",undefined,disabled())}${choice("custom",undefined,"自定义","custom-product")}</div>`:"";
    }
    shelf.classList.toggle("defocused",shuffling);
    for(const node of shelf.querySelectorAll("button")){
      node.disabled=busy||shuffling||leavingCounter;
      if(node.dataset.action==="sample")node.setAttribute("aria-pressed",String(node.dataset.value===state.product?.id));
    }
  }
  function syncScene(){
    const dock=el("scene-controls"), shot=currentShot();
    if(game.dataset.scene==="counter"&&shot==="audience")leavingCounter=true;
    game.dataset.scene=shot;
    game.classList.toggle("ranking-open",rankingOpen);
    $(".leaderboard-link").setAttribute("aria-expanded",String(rankingOpen));
    el("scene-leaderboard").hidden=!rankingOpen;
    game.classList.toggle("preparing",!opening&&!run&&booted&&!fromFile);
    game.classList.toggle("has-event",!opening&&Boolean(run?.pending));
    const parent=run?game:dock;
    if(panel.parentNode!==parent)parent.append(panel);
    updateShelf();
    if(run&&!opening){
      for(const id of ["scene-people","scene-pitch","scene-memo"])el(id).hidden=true;
      const sign=el("scene-price");
      sign.hidden=!["shop","price"].includes(shot);
      if(!sign.hidden){sign.classList.add("label-only");sign.textContent=money(state.price,2);}
    }
    if(rankingOpen){
      for(const id of ["scene-people","scene-pitch","scene-price","scene-memo"])el(id).hidden=true;
    }
  }
  function subjectScene(segment=state.persona){
    const shot=currentShot(), pending=run?.pending;
    const current=shot==="buyer-event"?(personas.find(row=>row.avatar===pending.actor.avatar)??persona()):personas.find(row=>row.id===segment);
    if(shot==="audience")paintPersona(segment);
    const memo=el("scene-memo");
    memo.classList.toggle("armed",Boolean(selectedTask));
    for(const piece of memo.querySelectorAll("[data-move-slot]")){
      piece.setAttribute("aria-pressed",String(selectedTask==="slot:"+piece.dataset.moveSlot));
    }
    const marker=el("scene-event-marker");
    marker.hidden=!pending||!["rival","buyer-event"].includes(shot);
    if(!marker.hidden){
      const name=shot==="rival"?pending.actor.brand??pending.actor.name:current?.name??pending.actor.name;
      marker.querySelector("strong").textContent=name;
      marker.querySelector("small").textContent=shot==="rival"?pending.actor.name:"";
      el("rival-avatar").hidden=shot!=="rival";
    }
    const hud={day:run?.day??0,orders:run?.funnel.own_units??0,camera:shot,
      people:personas.map(row=>({...row,look:appearance(row)})),segment:current?.id,products:state.deck,product:state.product,shuffling,
      actor:pending?.actor,event:pending?.type??"",ended:run?.day===30,playing,running:Boolean(run)&&!opening,priceLabel:run&&!opening?money(state.price,2):"",ranking:rankingPreview(),skin:state.skin};
    globalThis.campaignHud=hud;
    window.dispatchEvent(new CustomEvent("campaign:hud",{detail:hud}));
  }
  const eventActions={boost:"chart",hold:"minus",clarify:"book",discount:"tag",differentiate:"spark",refresh:"cycle",
    trim:"minus",broaden:"people",pause_spend:"pause",intro_offer:"tag",value_focus:"spark",broad_creative:"cycle",
    evidence_led:"book",retarget:"people"};
  const eventIllustrations={rival:"store","buyer-event":"people",attention:"chart",fatigue:"plan"};
  function gameplay(){
    const pending=run.pending;
    if(!pending){panel.innerHTML="";return;}
    const situation=safeNarrative(pending.observation??pending.impact), key=state.runId+":"+pending.day;
    const options=eventCopy.get(key)?.options??pending.options;
    if(status?.deepseek_configured&&!eventCopy.has(key)){
      eventCopy.set(key,null);
      void api(`/runs/${state.runId}/events/${pending.day}?ai=true`,{}).then(copy=>{
        if(copy.source!=="deepseek")return;
        eventCopy.set(key,copy);
        if(key!==state.runId+":"+run?.pending?.day)return;
        const details=new Map(copy.options.map(([id,,detail])=>[id,detail]));
        for(const button of panel.querySelectorAll("[data-action=event]")){
          const caption=button.querySelector("small"), detail=details.get(button.dataset.value);
          if(caption&&detail)caption.textContent=narrative(detail);
        }
      }).catch(()=>{});
    }
    panel.innerHTML=`<div class="event panel-body">
      <div class="event-heading"><span class="event-emblem">${draw(eventIllustrations[currentShot()]??"spark")}</span>
      ${prompt(safeNarrative(pending.title),situation)}</div>
      <div class="choices">${options.map(([id,title,tradeoff])=>choice("event",id,
        `<i>${draw(eventActions[id]??"spark")}</i><span><b>${safeNarrative(title)}</b>${pending.strategy_track&&tradeoff?`<small>${safeNarrative(tradeoff)}</small>`:""}</span>`,
        "choose",undefined,disabled())).join("")}</div>
      ${alertBox()}</div>`;
  }
  function end(){
    const awards=(state.lastAwards??[]).filter(id=>unlockedSkins().includes(id));
    const goal=skinGoal();
    panel.innerHTML=heading("赛后复盘","")
      +`<div class="panel-body recap">${awards.length?`<div class="skin-award" role="status">${draw("trophy")}<div><b>解锁新店铺</b><span>${awards.map(id=>storefronts[id]).join("、")}</span></div></div>`:""}
      ${goal?`<p class="recap-skin-goal"><b>下一目标</b> ${goal.rule} <small>${goal.progress}</small></p>`:""}
      <div id="coach-output" class="inline-coach" aria-live="polite">${coachMarkup()}</div>
      <div class="footer recap-actions">${choice("share-zhihu",undefined,`${draw("paper")} 去知乎发布`,"ghost",undefined,'aria-haspopup="dialog"')}
        ${choice("new",undefined,"新开一局","primary")}</div></div>`;
  }
  function coachMarkup(){
    if(!coachResult)return `<p class="micro">${coachLoading?"正在整理这局的关键选择…":"30 天结束。可以分享本局结果，或开启新赛局。"}</p>`;
    const {rounds=[],lessons={},experiment}=coachResult;
    return `<ol class="coach-rounds">${rounds.map(row=>`<li><small>第 ${row.day} 天 · ${safeNarrative(row.event)}</small>
      <b>${row.played.id===row.suggested.id?"继续":"可以改成"} · ${safeNarrative(row.suggested.title)}</b>
      <p>${safeNarrative(lessons[row.day]??row.suggested.detail)}</p></li>`).join("")}</ol>
      ${experiment?`<p class="recap-next"><b>下局可试</b><br>${safeNarrative(experiment)}</p>`:""}`;
  }
  function score(){
    el("day").textContent=String(run?.pending?.day??run?.day??0).padStart(2,"0");
    const control=el("clock-switch");
    control.hidden=!run||Boolean(run.pending)||run.day===30;
    control.innerHTML=draw(playing?"pause":"play");
    control.setAttribute("aria-label",playing?"暂停投放":"继续投放");
    const net=run?.ledger.pretax_contribution??0;
    el("profit").textContent=money(net);
    el("profit").classList.toggle("loss",Number(net)<0);
    el("orders").innerHTML=`${fmt(run?.funnel.own_units)} <small>单</small>`;
    el("budget").textContent=money(run?.ledger.promotion_usd);
    el("run-result").hidden=run?.day!==30;
    if(run?.day===30&&el("run-result").dataset.run!==run.id)showFinish(net);
    subjectScene();
  }
  function showFinish(net){
    const result=el("run-result"), layer=el("finish-celebration");
    result.dataset.run=run.id;
    result.innerHTML=`<h2>${draw("trophy")} 30 天成绩</h2><div class="result-profit"><strong class="${Number(net)<0?"loss":""}">${money(net)}</strong><small>净利润</small></div>
      <dl><div><dt>成交订单</dt><dd>${fmt(run.funnel.own_units)} 单</dd></div><div><dt>投放花费</dt><dd>${money(run.ledger.promotion_usd)}</dd></div></dl>`;
    const seenKey="goglobal.lastCelebration";
    try{
      if(sessionStorage.getItem(seenKey)===run.id)return;
      sessionStorage.setItem(seenKey,run.id);
    }catch{}
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const color=["#ac8fc1","#d79583","#dfbd79","#94ab8e","#c8afcf"];
    const burst=[];
    for(let i=0;i<30;i++){
      const angle=(i/30)*Math.PI*2, spread=(.3+Math.random()*.7);
      const piece=document.createElement("i");
      piece.style.cssText=`--x:${Math.cos(angle)*spread*44}cqw;--y:${Math.sin(angle)*spread*28-9}cqh;--spin:${120+i*29}deg;
        --color:${color[i%color.length]};--delay:${i%5*24}ms`;
      burst.push(piece);
    }
    layer.replaceChildren(...burst);
    setTimeout(()=>burst.forEach(piece=>piece.remove()),1860);
  }
  function render({focus=false}={}){
    game.classList.toggle("opening",opening);
    game.classList.toggle("playing",!opening&&Boolean(run&&run.day<30));
    game.classList.toggle("ended",!opening&&run?.day===30);
    el("intro-actions").hidden=!opening;
    paintAccount();
    if(opening)paintIntro();
    else if(!booted)panel.innerHTML=heading("连接赛场","US")+alertBox()+(problem?choice("boot",undefined,"重新连接","ghost"):'<p class="micro">正在连接美国引擎… 首次启动可能需要约一分钟。</p>');
    else if(run?.day===30)end();
    else if(run)gameplay();
    else setup();
    panel.hidden=opening||Boolean(run&&!run.pending&&run.day<30);
    syncScene();
    if(focus)panel.querySelector("h2,h3")?.focus({preventScroll:true});
    panel.classList.toggle("has-task",Boolean(selectedTask));
    score();save();
  }
  function paintAccount(){
    const profile=status?.zhihu_profile,account=el("intro-account");
    const name=profile?.name;
    const login=status?.zhihu_login_origin===location.origin;
    const markup=name?`<span class="account-profile" title="${safe(name)}">
      <span class="avatar-fallback" aria-hidden="true">${safe(Array.from(name)[0])}${profile.avatar?`<img src="${safe(profile.avatar)}" alt="" referrerpolicy="no-referrer">`:""}</span>
      <strong>${safe(name)}</strong></span>`:login?`<a class="account-link" href="/auth/zhihu">${draw("people")}<span>知乎登录</span></a>`:
      choice("zhihu-login",undefined,`${draw("people")}<span>${status||fromFile?"访客":"知乎登录"}</span>`,
        "account-link",undefined,'aria-describedby="account-status"');
    if(account.dataset.markup!==markup){
      account.innerHTML=markup;account.dataset.markup=markup;
      account.querySelector("img")?.addEventListener("error",event=>{event.currentTarget.hidden=true;},{once:true});
    }
  }
  function showAccountNote(message){
    const note=el("account-status");
    clearTimeout(accountNotice);
    note.textContent=message;note.hidden=!message;
    if(message)accountNotice=setTimeout(()=>{note.hidden=true;},5200);
  }
  async function signIn(){
    if(!booted&&!fromFile){showAccountNote("正在连接赛场…");await boot();}
    if(status?.zhihu_login_origin===location.origin){location.assign("/auth/zhihu");return;}
    showAccountNote(authNotes.unavailable);
  }
  function paintIntro(){
    const button=el("intro-start");
    const label=fromFile?"在线游玩":entering?"正在连接":run||state.runId||state.view>0?"继续游玩":"开始游玩";
    const target=button.querySelector(".intro-label");
    if(target.textContent!==label)target.textContent=label;
    button.disabled=entering;
    const grid=$(".intro-skins"), unlocked=unlockedSkins();
    grid.hidden=unlocked.length<2;
    const markup=unlocked.map(id=>choice("skin",id,storefronts[id],"",id===state.skin,entering?"disabled":"")).join("");
    if(grid.dataset.markup!==markup){
      const focused=grid.contains(document.activeElement)?document.activeElement.dataset.value:null;
      grid.innerHTML=markup;grid.dataset.markup=markup;
      if(focused)grid.querySelector(`[data-value="${focused}"]`)?.focus({preventScroll:true});
    }
    const goal=skinGoal(), hint=el("skin-goal");
    const hintMarkup=goal?`<strong>下个店铺 · ${goal.name}</strong><span>${goal.rule}</span>${unlocked.length>1?`<small>${goal.progress}</small>`:""}`:"";
    if(hint.dataset.markup!==hintMarkup){hint.innerHTML=hintMarkup;hint.dataset.markup=hintMarkup;}
    hint.hidden=!goal;
    el("intro-status").textContent=entering?"正在准备赛场，首次打开可能需要一点时间。":problem||"";
  }
  async function enterGame(){
    if(fromFile){const url=new URL(publishedPlay);url.searchParams.set("skin",state.skin);location.assign(url);return;}
    if(entering)return;
    if(!booted){
      entering=true;paintIntro();
      await boot();
      entering=false;
      if(!booted){paintIntro();return;}
    }
    opening=false;render({focus:true});
    if(run?.day===30)void results();
    else if(!run&&state.view===3&&state.product)void loadPricing();
    else if(!run&&state.view===4&&state.product)void getTasks(!Object.keys(state.tasks).length);
    else if(!run&&state.view===2&&state.product)void modelBrief();
    if(!run&&currentShot()==="counter"){
      const focusProduct=()=>{
        if(currentShot()==="counter"&&document.activeElement===document.body){
          el("counter-options").querySelector("button")?.focus({preventScroll:true});
        }
      };
      if(game.querySelector(".arena-frame[data-entering]"))window.addEventListener("campaign:arrived",focusProduct,{once:true});
      else focusProduct();
    }
  }
  function reportError(text){problem=text;render();}
  async function loadSegments(useAI=false){
    const product=state.product,seed=state.seed,people=el("scene-people");
    const result=await api("/segments?include_budget=false&ai="+useAI,plan());
    if(state.product!==product||state.seed!==seed||run)return false;
    if(result.source!=="deepseek"&&personas.length&&people.dataset.source==="deepseek")return false;
    personas=result.personas;
    const chart=el("buyer-distribution");
    if(chart){
      const open=chart.open;
      chart.outerHTML=buyerStep();
      el("buyer-distribution").open=open;
    }
    people.dataset.source=result.source??"engine";
    return true;
  }
  function refinePersonas(){
    const product=state.product;
    if(!product||!status?.persona_ai_configured||personaRefinement===product||
        personas.length&&el("scene-people").dataset.source==="deepseek")return;
    personaRefinement=product;
    void loadSegments(true).then(changed=>{
      if(changed&&state.view===1&&!busy&&!run)render();
    }).catch(()=>{}).finally(()=>{
      if(personaRefinement===product)personaRefinement=null;
    });
  }
  function select(product){
    personas=[];
    delete el("scene-people").dataset.source;
    el("buyer-distribution")?.remove();
    state.product=product;state.persona="head";state.pitch=0;state.wording="";state.price=null;
    delete state.replayPitchCopy;
    state.manual=false;state.maxView=1;state.tasks={};state.pitchBrief=null;pricing=null;problem="";taskData=null;tasksRevision++;
  }
  async function enter(index){
    if(busy||!state.product&&index>0)return;
    const needsPersonas=index===1&&!personas.length;
    state.view=index;state.maxView=Math.max(index,state.maxView);problem="";
    if(needsPersonas)busy=true;
    render({focus:true});
    if(index===1)refinePersonas();
    if(needsPersonas){
      try{await loadSegments(false);}
      catch{if(!personas.length)problem="读取买家画像失败，请重试。";}
      finally{busy=false;render();}
    }
    if(index===3&&!pricing)void loadPricing();
    if(index===2&&!state.pitchBrief)void modelBrief();
    if(index===4&&!taskData)void getTasks(!Object.keys(state.tasks).length);
  }
  async function loadPricing(){
    const request=++pricingVersion;
    pricingError=false;
    try{
      const context=await api("/price-context",plan());
      if(request===pricingVersion&&!run)pricing=context;
    }catch{
      if(request===pricingVersion)pricingError=true;
    }finally{
      if(request===pricingVersion&&!run&&state.view===3)render();
    }
  }

  async function modelBrief(){
    const product=state.product;
    if(state.pitchBrief||briefRequest===product)return;
    briefRequest=product;
    try{
      const answer=await api("/model-brief?ai="+Boolean(status?.deepseek_configured),plan());
      if(state.product!==product||run)return;
      state.pitchBrief=answer;
      if(!answer.part_labels[state.pitch]){
        const first=answer.part_labels.findIndex(Boolean);
        if(first>=0)state.pitch=first;
      }
      pricing=null;pricingVersion++;save();
      if(state.view===3)void loadPricing();
      if(state.view===2){
        el("scene-pitch").querySelector(".story").innerHTML=pitchOptions();
        el("pitch-source").textContent=pitchSource();
        window.dispatchEvent(new Event("campaign:layout"));
      }
    }catch{
      if(state.product===product&&state.view===2)el("pitch-source").textContent="暂时无法整理卖点，可以自己填写";
    }finally{if(briefRequest===product)briefRequest=null;}
  }
  async function getTasks(apply=true){
    if(tagBusy||!state.product)return;
    const product=state.product, version=tasksRevision;tagBusy=true;
    if(state.view===4)render();
    try{
      const answer=await api("/campaign-plan?ai="+Boolean(status?.deepseek_configured),plan());
      if(state.product!==product||run)return;
      taskData=answer.catalog;
      if(apply&&version===tasksRevision)state.tasks=answer.tasks;
      problem="";
    }catch{problem="计划暂时无法试算，可以手动放入营销任务。";}
    finally{tagBusy=false;if(!run&&state.view===4)render();}
  }
  function placeTask(slot,id){
    const task=taskInfo(id);
    if(!task||!slots.includes(slot))return;
    const fallback={test:180,reach:480,proof:240,return:300,offer:320};
    state.tasks[slot]={action:id,budget:task.budget??fallback[id]};tasksRevision++;
    selectedTask="";problem="";render();
    el("scene-memo").querySelector(`[data-action="slot"][data-value="${slot}"]`)?.focus({preventScroll:true});
  }
  function dropTask(slot,action){
    if(!slots.includes(slot))return;
    if(!action.startsWith("slot:")){placeTask(slot,action);return;}
    const before=action.slice(5), piece=state.tasks[before];
    if(before===slot||!slots.includes(before)||!piece)return;
    const replaced=state.tasks[slot];
    state.tasks[slot]=piece;
    if(replaced)state.tasks[before]=replaced;
    else delete state.tasks[before];
    tasksRevision++;selectedTask="";render();
  }
  function showPlannedBudget(){
    const spent=plannedSpend(), remaining=cap-spent;
    el("planned-budget").textContent=money(spent)+" / "+money(cap);
    el("planned-budget").classList.toggle("loss",remaining<0);
    el("plan-bar").style.width=Math.min(100,100*spent/cap)+"%";
    el("plan-bar").classList.toggle("over",remaining<0);
    el("remaining").textContent=remaining<0?"超额 "+money(-remaining):"剩余 "+money(remaining);
    panel.querySelector("[data-action=start]").disabled=!planAllowed();
    save();
  }
  async function shuffle(){
    if(shuffling)return;
    shuffling=true;updateShelf();subjectScene();
    const wait=matchMedia("(prefers-reduced-motion: reduce)").matches?0:300;
    try{
      const after=Math.max(0,...state.deck.map(item=>item.trend?.rank??0));
      const [deck]=await Promise.all([api("/products?after="+after+"&exclude="+encodeURIComponent(state.deck.map(item=>item.id).join(","))),
        new Promise(resolve=>setTimeout(resolve,wait))]);
      state.deck=deck;select(deck[0]);personas=[];problem="";
    }
    catch{problem="商品列表读取失败，请重试。";}
    finally{shuffling=false;render();}
  }
  async function begin(){
    if(busy||!Number.isFinite(state.price)||state.price<1||state.price>5000||!planAllowed())return;
    busy=true;problem="";render();
    const previous=state.replay?.runId;
    const path=previous?"/runs?replay_from="+encodeURIComponent(previous):"/runs";
    try{
      const payload=plan();
      try{run=await api(path,payload);}
      catch(error){
        if(error.status!==401)throw error;
        status=await api("/status");
        run=await api(path,payload);
      }
      state.runId=run.id;playing=true;save();
    }catch(error){
      if(previous&&(error.status===404||error.status===409||error.detail==="复投需要使用同一商品和情境")){
        state.replay=null;save();
        problem="原赛局无法复投。当前计划已保留，再点一次可开始新赛局。";
      }else if(error.status===401){
        problem="访客会话无法保存。请允许此网站使用 Cookie，然后重试。";
      }else if(error.status===422){
        const fields=Array.isArray(error.detail)?error.detail.map(issue=>issue.loc?.[1]):[];
        problem=fields.includes("price")?"请在定价页重新选择售价。":fields.includes("product")?"商品资料无法读取，请返回商品页检查名称和成本。":"当前投放计划无法提交，请检查阶段任务和预算。";
      }else{
        problem="暂时无法连接赛场，当前计划已保留。请稍后重试。";
      }
    }finally{busy=false;render({focus:Boolean(run)});schedule();}
  }
  function schedule(){
    clearTimeout(clock);
    const automatic=replayAction();
    if(!rankingOpen&&playing&&run&&run.day<30&&(!run.pending||automatic))clock=setTimeout(()=>advance(automatic),700/state.speed);
  }
  function replayAction(){
    const event=run?.pending, remembered=state.replay?.decisions[event?.day];
    return event?.options.some(([id])=>id===remembered)?remembered:undefined;
  }
  function animate(){
    const pulse=el("pulse");pulse.classList.remove("on");
    requestAnimationFrame(()=>pulse.classList.add("on"));
  }
  async function advance(action){
    if(busy||!run||run.day===30||run.pending&&!action)return;
    problem="";busy=true;
    if(!playing||run.pending)render();
    const oldDay=run.day;
    try{
      run=await api(`/runs/${state.runId}/step`,{expected_day:oldDay,action:action??null});
    } catch(error){
      if(error.status===409){
        try{run=await api(`/runs/${state.runId}`);}catch{problem="同步进度失败。"}
      }else problem="引擎暂时没有响应。你的进度已保留。";
      playing=false;
    } finally{
      busy=false;
    }
    if(run.day===30){
      acceptAchievements(run.achievements,true);
      playing=false;render({focus:true});void results();void fetchRanking(true);
    } else if(run.pending&&!replayAction()){
      playing=false;render({focus:true});
    }else if(playing&&oldDay<run.day&&!action&&!run.pending){
      score();save();
    }else render({focus:Boolean(action)});
    if(run.day>oldDay)animate();
    schedule();
  }
  function results(){
    if(!state.records.some(row=>row.id===run.id)){
      state.records=[{id:run.id,title:state.product.title,net:Number(run.ledger.pretax_contribution)},...state.records].slice(0,12);
      save();
    }
    void coach();
  }
  function switchMatch(){
    const {deck,records,speed,skin,achievements,lastAwards}=state;
    const chosen=lastAwards?.at(-1)??skin;
    state={...fresh(),deck,records,speed,achievements,skin:unlockedSkins().includes(chosen)?chosen:"main"};
    opening=true;
    run=null;pricing=null;coachResult=null;coachLoading=false;eventCopy.clear();
    problem="";playing=false;clearTimeout(clock);pricingVersion++;taskData=null;briefRequest=null;
    personas=[];render({focus:true});
    const nextMatch=state;
    void api("/products").then(deck=>{
      if(state!==nextMatch||state.view!==0||state.product||shuffling)return;
      state.deck=deck;render();
    }).catch(()=>{});
  }
  function openDialog(mode){
    const title={help:"美国营销训练",leaderboard:"排行榜",custom:"自定义商品",share:"知乎发布草稿"}[mode];
    let content="";
    if(mode==="custom")content=productForm();
    if(mode==="help")content='<ol class="lesson-path"><li><span>1</span><div><b>做四个决定</b><small>选商品、客群、卖点和价格</small></div></li><li><span>2</span><div><b>应对市场变化</b><small>美国赛场推进 30 天，事件来时暂停</small></div></li><li><span>3</span><div><b>用同场重跑做复盘</b><small>查看利润、换一个策略、再跑一局</small></div></li></ol>';
    if(mode==="leaderboard")content=leaderboardMarkup();
    if(mode==="share")content=shareMarkup();
    el("dialog-content").innerHTML=`<div class="modal-head"><h2 id="dialog-title">${title}</h2>${choice("close",undefined,draw("close"),"quiet",undefined,'aria-label="关闭"')}</div>${content}`;
    dialog.setAttribute("aria-labelledby","dialog-title");
    dialog.dataset.mode=mode;
    if(!dialog.open)dialog.showModal();
  }
  function leaderboardMarkup(){
    const leaderboard=ranking?.entries;
    if(!leaderboard&&rankRequest)return `<p class="micro" role="status">${rankSlow?"赛场正在启动，排行榜就绪后会自动显示。":"正在读取排行榜…"}</p>`;
    if(!leaderboard)return `<p class="micro">暂时无法读取排行榜。</p>${choice("leaderboard-retry",undefined,"重试","ghost")}`;
    if(!leaderboard.length)return '<p class="micro">还没有玩家完成 30 天。</p>';
    return `<p class="micro">按 30 天净利润排序${rankRequest?" · 正在更新":Date.now()-ranking.at>45000?" · 上次加载":""}</p><ol class="rank player-rank">${leaderboard.map((row,i)=>{
      const avatar=rankAvatar(row.avatar);
      return `<li><span class="rank-number" aria-hidden="true">${i+1}</span><b>${avatar?`<img class="rank-avatar" src="${safe(avatar)}" referrerpolicy="no-referrer" alt="">`:""}${safe(row.player)} <small>${fmt(row.orders)} 单</small></b><strong>${money(row.net_profit,2)}</strong></li>`;
    }).join("")}</ol>`;
  }
  function rankAvatar(value){
    if(!value)return "";
    try{
      const url=new URL(value);
      return url.protocol==="https:"&&url.hostname.endsWith(".zhimg.com")&&!url.username&&!url.password?url.href:"";
    }catch{return "";}
  }
  function rankingPreview(){
    return {rows:ranking?.entries.map(row=>({name:String(row.player||"访客"),avatar:rankAvatar(row.avatar),profit:money(row.net_profit,2)})),
      message:ranking?"暂无成绩":rankRequest?"正在加载":"点此查看"};
  }
  function renderRankingList(){
    const list=el("leaderboard-rows"), markup=leaderboardMarkup();
    if(list.dataset.markup===markup)return;
    const offset=list.scrollTop;
    list.innerHTML=markup;list.dataset.markup=markup;
    list.scrollTop=offset;
  }
  function fetchRanking(force=false){
    if(rankRequest||(!force&&ranking&&Date.now()-ranking.at<45000))return rankRequest;
    const repaint=()=>{
      const preview=rankingPreview();
      if(globalThis.campaignHud)globalThis.campaignHud.ranking=preview;
      window.dispatchEvent(new CustomEvent("campaign:ranking",{detail:preview}));
      if(rankingOpen)renderRankingList();
      if(dialog.open&&dialog.dataset.mode==="leaderboard")openDialog("leaderboard");
    };
    rankSlow=false;
    const wait=setTimeout(()=>{rankSlow=true;repaint();},3000);
    rankRequest=api("/leaderboard").then(({entries})=>{
      if(!Array.isArray(entries))return;
      ranking={at:Date.now(),entries};
      try{localStorage.setItem(rankKey,JSON.stringify(ranking));}catch{}
    }).catch(()=>{}).finally(()=>{clearTimeout(wait);rankRequest=null;repaint();});
    repaint();
    return rankRequest;
  }
  function showLeaderboard(trigger){
    if(game.querySelector(".arena-frame[data-entering]"))return;
    if(rankingOpen){closeLeaderboard();return;}
    if(!$("#world-scene[data-live-store]")){
      void fetchRanking();openDialog("leaderboard");return;
    }
    if(dialog.open)dialog.close();
    rankingTrigger=trigger;
    rankingOpen=true;clearTimeout(clock);
    void fetchRanking();
    renderRankingList();
    window.addEventListener("campaign:arrived",()=>el("leave-leaderboard").focus({preventScroll:true}),{once:true});
    render();
    el("leaderboard-rows").scrollTop=0;
  }
  function closeLeaderboard(){
    if(!rankingOpen||game.querySelector(".arena-frame[data-entering]"))return;
    rankingOpen=false;
    window.addEventListener("campaign:arrived",()=>{
      const trigger=rankingTrigger?.getClientRects().length?rankingTrigger:$(".leaderboard-link");
      rankingTrigger=null;
      trigger.focus({preventScroll:true});
      schedule();
    },{once:true});
    render();
  }
  function shareDraft(){
    const product=state.product?.title||"这个商品", crowd=persona()?.label;
    const pitch=run.selected_pitch||state.wording;
    const price=run.pricing_feedback?.initial_price??state.price;
    const setup=[crowd&&`目标客群是${crowd}`,price>0&&`售价设为 ${money(price,2)}`,pitch&&`主打「${pitch}」`].filter(Boolean);
    const choices=(run.decision_log??[]).map(row=>`第 ${row.day} 天 · ${narrative(row.event)}，我选择「${narrative(row.choice)}」。`);
    const strongest=(coachResult?.rounds??[]).reduce((best,row)=>row.delta>(best?.delta??0)?row:best,null);
    const contrast=strongest&&`我还回到第 ${strongest.day} 天，用同样的起始条件重跑。相比我选的「${narrative(strongest.played.title)}」，「${narrative(strongest.suggested.title)}」在接下来三天多赚 ${money(strongest.delta,2)}。`;
    const experiment=narrative(coachResult?.experiment).trim().replace(/[。！？.!?]+$/u,"");
    const body=[`我用 GoGlobal 练习在美国推广${product}，跑了一场 30 天的营销训练。${setup.length?`开局${setup.join("，")}。`:""}`,
      `这局成交 ${fmt(run.funnel.own_units)} 单，投放花费 ${money(run.ledger.promotion_usd,2)}，净利润 ${money(run.ledger.pretax_contribution,2)}。`,
      choices.length&&`遇到市场变化时，我是这样选的\n${choices.join("\n")}`,
      contrast,
      `${experiment?`下一轮想做个对照，${experiment}。`:""}如果到了真实的美国市场，你会怎样用小预算验证？会优先看订单、转化率还是每单利润？欢迎结合你的实战场景分享。`,
      "文中数字来自 GoGlobal 的教学情景。"].filter(Boolean).join("\n\n");
    return {title:`在美国怎么推广${product}？我的 30 天营销复盘`,body};
  }
  function shareMarkup(){
    const generated=shareDraft(), edited=state.shareDraft?.runId===run.id?state.shareDraft:{};
    const field=(id,label,input)=>`<div class="share-field">
      <div class="share-field-head"><label for="share-${id}">${label}</label>${choice("copy-share",id,`复制${label}`,"quiet")}</div>${input}</div>`;
    return `<div class="share-draft">
      ${field("title","标题",`<textarea id="share-title" data-share-field="title" rows="2">${safe(edited.title??generated.title)}</textarea>`)}
      ${field("body","正文",`<textarea id="share-body" data-share-field="body" rows="10">${safe(edited.body??generated.body)}</textarea>`)}
      <p id="share-copy-status" role="status">把标题和正文分别复制到知乎编辑器。</p>
      <a class="primary share-open" href="https://zhuanlan.zhihu.com/write" target="_blank" rel="noopener">打开知乎编辑器 ${draw("arrow")}</a>
    </div>`;
  }
  async function copyShare(field){
    const input=el(`share-${field}`), note=el("share-copy-status");
    const label=field==="title"?"标题":"正文";
    if(!input||!note)return;
    if(!input.value.trim()){note.textContent=`请先填写${label}。`;input.focus();return;}
    try{
      await navigator.clipboard.writeText(field==="title"?input.value.replace(/\s*\n\s*/g," "):input.value);
      note.textContent=`${label}已复制，可到知乎粘贴。`;
    }catch{
      if(!input.isConnected||!dialog.open)return;
      input.focus();input.select();
      note.textContent=`已选中${label}，请手动复制。`;
    }
  }
  async function coach(){
    const current=state.runId;
    if(!current||coachLoading||coachResult||run?.day!==30)return;
    coachLoading=true;
    if(el("coach-output"))el("coach-output").innerHTML=coachMarkup();
    try{
      const reply=await api(`/runs/${current}/coach`,{});
      if(state.runId===current){
        coachResult=reply;
        const body=el("share-body");
        const edited=state.shareDraft?.runId===current&&state.shareDraft.body!==undefined;
        if(dialog.open&&dialog.dataset.mode==="share"&&body&&document.activeElement!==body&&!edited)body.value=shareDraft().body;
      }
    }catch{
      if(state.runId===current)coachResult=null;
    }finally{
      if(state.runId===current){
        coachLoading=false;
        if(el("coach-output"))el("coach-output").innerHTML=coachMarkup();
      }
    }
  }
  async function boot(){
    if(booting)return booting;
    booting=loadGame();
    try{await booting;}finally{booting=null;}
  }
  async function loadGame(){
    problem="";
    try{
      const hasChineseDeck=state.deck.length&&state.deck.every(item=>!item.trend||!/[A-Za-z]/.test(item.title));
      const [server,deck]=await Promise.all([api("/status"),hasChineseDeck&&(state.product||state.runId)?state.deck:api("/products")]);
      status=server;state.deck=deck;
      const latest=server.achievements;
      if(state.product)await loadSegments(false);
      if(state.runId){
        try{run=await api(`/runs/${state.runId}`);}catch(error){
          if(![401,404].includes(error.status))throw error;
          state.runId=null;
        }
      }
      acceptAchievements(run?.achievements??latest,run?.day===30);
      booted=true;$("#connection").textContent=status.engine+" · "+(status.deepseek_configured?"DeepSeek 可用":"引擎情景模式");
      if(!run)refinePersonas();
    }catch{problem="还没有连接上美国引擎。请重新连接。";}
    render();
  }
  function clicks(event){
    const button=event.target.closest("button[data-action]");
    if(!button||button.disabled)return;
    const {action,value}=button.dataset;
    if(action==="leaderboard"){showLeaderboard(button);return;}
    if(action==="leaderboard-close"){closeLeaderboard();return;}
    if(action==="leaderboard-retry"){
      void fetchRanking(true);
      if(rankingOpen)renderRankingList();
      else openDialog("leaderboard");
      return;
    }
    if(action==="intro"){void enterGame();return;}
    if(action==="skin"&&opening&&unlockedSkins().includes(value)){
      state.skin=value;paintIntro();subjectScene();save();return;
    }
    if(action==="zhihu-login"){void signIn();return;}
    if(action==="custom"){openDialog("custom");return;}
    if(action==="close"){dialog.close();return;}
    if(fromFile)return;
    switch(action){
      case "boot":void boot();break;
      case "shuffle":void shuffle();break;
      case "sample":{
        const product=state.deck.find(item=>item.id===value);
        if(product&&state.product?.id!==value){
          pricingVersion++;personas=[];select(product);
          updateShelf();
          panel.querySelector("[data-action=next]").disabled=false;score();save();
        }
        break;
      }
      case "go":void enter(Number(value));break;
      case "next":
        if(state.view!==3||Number.isFinite(state.price)&&state.price>=1&&state.price<=5000)void enter(state.view===1&&!personas.length?1:state.view+1);
        break;
      case "persona":choosePersona(value);break;
      case "pitch":
        state.pitch=Number(value);state.wording="";pricing=null;pricingVersion++;
        for(const node of el("scene-pitch").querySelectorAll("[data-action=pitch]"))node.setAttribute("aria-pressed",String(node.dataset.value===value));
        el("pitch-wording").value="";
        subjectScene();save();break;
      case "tag":
        if(suppressTagClick)break;
        selectedTask=selectedTask===value?"":value;
        for(const node of el("scene-memo").querySelectorAll("[data-action=tag]"))node.setAttribute("aria-pressed",String(node.dataset.value===selectedTask));
        subjectScene();break;
      case "slot":{
        if(suppressTagClick)break;
        if(selectedTask){dropTask(value,selectedTask);if(selectedTask==="slot:"+value){selectedTask="";subjectScene();}}
        else if(state.tasks[value]){selectedTask="slot:"+value;subjectScene();}
        break;
      }
      case "remove":delete state.tasks[value];tasksRevision++;render();break;
      case "generate":void getTasks();break;
      case "start":void begin();break;
      case "toggle":playing=!playing;render();schedule();break;
      case "event":playing=true;void advance(value);break;
      case "share-zhihu":if(run?.day===30)openDialog("share");break;
      case "copy-share":if(value==="title"||value==="body")void copyShare(value);break;
      case "new":switchMatch();break;
    }
  }
  document.addEventListener("click",clicks);
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape"&&rankingOpen){event.preventDefault();closeLeaderboard();}
  });
  el("scene-price").addEventListener("pointerdown",event=>{
    if(event.target.id==="price-slider"&&state.price===null){
      event.target.dispatchEvent(new Event("input",{bubbles:true}));
    }
  });
  window.addEventListener("campaign:counter-clear",()=>{leavingCounter=false;updateShelf();});
  dialog.addEventListener("input",event=>{
    const field=event.target.dataset.shareField;
    if((field!=="title"&&field!=="body")||run?.day!==30)return;
    if(state.shareDraft?.runId!==run.id)state.shareDraft={runId:run.id};
    state.shareDraft[field]=event.target.value;
    save();
  });
  dialog.addEventListener("submit",event=>{
    if(event.target.id!=="product-form")return;
    event.preventDefault();
    const data=new FormData(event.target);
    const title=data.get("title").trim(),description=data.get("description").trim();
    if(!title){event.target.elements.title.focus();return;}
    const product={title,category:"general merchandise",description,
      unit_cost:data.get("unit_cost")===""?8:Number(data.get("unit_cost")),
      fulfillment:data.get("fulfillment")===""?3:Number(data.get("fulfillment")),geometry:conceptFor(title+" "+description)};
    pricingVersion++;personas=[];select(product);dialog.close();void enter(1);
  });
  game.addEventListener("input",event=>{
    const input=event.target;
    if(input.classList.contains("phase-budget")){
      state.tasks[input.dataset.phase].budget=Math.max(0,Math.min(cap,Math.round(Number(input.value)||0)));tasksRevision++;
      if(Number(input.value)>cap)input.value=cap;
      showPlannedBudget();return;
    }
    if(input.id==="price-slider"){
      state.price=Number(input.value);
      state.manual=true;
      const label=dollars(state.price);
      el("price-value").textContent=label;
      input.setAttribute("aria-valuetext",label);
      panel.querySelector('[data-action="next"]').disabled=false;
      save();
    }
    if(input.id==="pitch-wording"){
      state.wording=input.value;pricing=null;pricingVersion++;save();
      for(const node of el("scene-pitch").querySelectorAll("[data-action=pitch]")){
        node.setAttribute("aria-pressed",String(!state.wording.trim()&&Number(node.dataset.value)===state.pitch));
      }
    }
  });
  const memo=el("scene-memo");
  memo.addEventListener("dragstart",event=>{
    const item=event.target.closest(".task-tag,[data-move-slot]");
    if(item){
      event.dataTransfer.setData("text/plain",item.dataset.moveSlot?"slot:"+item.dataset.moveSlot:item.dataset.value);
      event.dataTransfer.effectAllowed=item.dataset.moveSlot?"move":"copy";
    }
  });
  memo.addEventListener("dragover",event=>{if(event.target.closest(".drop-phase"))event.preventDefault();});
  memo.addEventListener("drop",event=>{
    const target=event.target.closest(".drop-phase");
    if(target){event.preventDefault();dropTask(target.dataset.slot,event.dataTransfer.getData("text/plain"));}
  });
  memo.addEventListener("pointerdown",event=>{
    const tag=event.target.closest(".task-tag,[data-move-slot]");
    if(tag&&event.pointerType==="touch"){
      planDrag={id:event.pointerId,tag:tag.dataset.moveSlot?"slot:"+tag.dataset.moveSlot:tag.dataset.value,x:event.clientX,y:event.clientY};
      tag.setPointerCapture(event.pointerId);
    }
  });
  memo.addEventListener("pointerup",event=>{
    if(planDrag?.id!==event.pointerId)return;
    const target=document.elementFromPoint(event.clientX,event.clientY)?.closest(".drop-phase");
    if(target&&Math.hypot(event.clientX-planDrag.x,event.clientY-planDrag.y)>12){
      suppressTagClick=true;setTimeout(()=>suppressTagClick=false,0);
      dropTask(target.dataset.slot,planDrag.tag);
    }
    planDrag=null;
  });
  memo.addEventListener("pointercancel",()=>{planDrag=null;});
  if(fromFile)$(".nav .brand").href=publishedPlay;
  render();
  // Browsers block module imports from file URLs. The local bundle uses the same scene source.
  const scene=document.createElement("script");
  if(!fromFile)scene.type="module";
  scene.src=fromFile?"./campaign-local-preview.js?v=5":"./campaign-scene.mjs?v=37";
  document.head.append(scene);
  void fetchRanking();
  if(!fromFile)void boot();
  if(authNotes[authResult])showAccountNote(authNotes[authResult]);
})();
