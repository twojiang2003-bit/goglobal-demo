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
  const fresh=()=>({view:0,maxView:0,product:null,deck:[],persona:"head",pitch:0,pitchBrief:null,wording:"",price:null,manual:false,priceTrials:[],
    route:"steady",tasks:{},seed:crypto.getRandomValues(new Uint32Array(1))[0],runId:null,replay:null,records:[],speed:2});
  function load(){
    try{
      const stored=JSON.parse(localStorage.getItem(key));
      return {...fresh(),...stored};
    }catch{return fresh();}
  }
  let state=load(), run=null, personas=[], pricing=null, outcome=null, busy=false, booted=false;
  let opening=true, entering=false, booting=null;
  let clock=0, playing=false, problem="", pricingVersion=0, coachResult=null, coachLoading=false;
  let evidenceResult=null, evidenceLoading=false;
  let planDrag=null, suppressTagClick=false, selectedTask="", shuffling=false;
  let status=null, taskData=null, tagBusy=false, briefRequest=null, tasksRevision=0;
  let leavingCounter=false, priceTesting=false, priceTrialError="", pricingError=false;
  if(!state.runId&&!state.manual&&state.view<4)state.price=null;
  if(state.pitchBrief?.version!==2)state.pitchBrief=null;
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
  const persona=()=>personas.find(item=>item.id===state.persona);
  const appearance=row=>["female","male"].includes(row.look)?row.look:"neutral";
  const concepts=[[/开罐|消音器|开瓶|夹扣|opener|clip/i,"clip"],[/杯|水瓶|bottle/i,"bottle"],[/灯|lamp/i,"lamp"],[/收纳包|pouch/i,"pouch"]];
  const conceptFor=text=>concepts.find(([pattern])=>pattern.test(text))?.[1]??"box";
  const choice=(action,value,label,cls="",pressed,extra="")=>`<button type="button" data-action="${action}"${value===undefined?"":` data-value="${safe(value)}"`} class="${cls}"${pressed===undefined?"":` aria-pressed="${pressed}"`} ${extra}>${label}</button>`;
  const heading=(text,badge)=>`<div class="panel-head"><h2 tabindex="-1">${text}</h2><span class="badge">${badge}</span></div>`;
  const prompt=(text,sub)=>`<div class="prompt"><h3 tabindex="-1">${text}</h3><p>${sub}</p></div>`;
  const disabled=()=>busy?"disabled":"";
  function plan(){
    const {title,category,description,unit_cost,fulfillment}=state.product;
    return {product:{title,category,description,unit_cost,fulfillment},sample:state.product.id?.startsWith("tt-")?null:state.product.id??null,
      persona:state.persona,pitch:state.pitch,pitch_copy:state.pitchBrief?.part_labels[state.pitch]??state.replayPitchCopy??"",
      wording:state.wording.trim(),price:state.price??1,route:state.route,seed:state.seed,tasks:state.tasks};
  }
  async function api(path,body){
    const timeout=["/status","/products"].includes(path)?95000:path==="/leaderboard"?70000:30000;
    const options={signal:AbortSignal.timeout(timeout)};
    if(body!==undefined)Object.assign(options,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    const res=await fetch("/v1/training"+path,options);
    if(!res.ok){
      const error=new Error(res.status===503?"服务暂时无法连接":"本次操作没有完成");
      error.status=res.status;throw error;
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
        <thead><tr><th scope="col">客群</th><th scope="col">买家占比</th><th scope="col">加购选竞品</th></tr></thead>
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
  const contributionMoney=value=>(Number(value)>0?"+":"")+dollars(value);

  function priceScale(){
    const base=Number(pricing?.cost.total??(Number(state.product?.unit_cost||0)+Number(state.product?.fulfillment||0)));
    const low=Number(pricing?.competitors.low||0), high=Number(pricing?.competitors.high||0);
    return [Math.max(1,Math.min(Math.floor((low||base||2)*.55),Math.floor(base),state.price??5000)),
      Math.min(5000,Math.max(16,Math.ceil(base*2.5),Math.ceil(high*1.45),state.price??1))];
  }
  function priceMarks(min,max){
    const own=pricing?.cost.total??Number(state.product.unit_cost||0)+Number(state.product.fulfillment||0);
    const peer=pricing?.competitors;
    const spot=value=>Math.max(0,Math.min(100,100*(Number(value)-min)/(max-min)));
    return `<div class="price-mark cost" style="--from:${spot(own)}%;--to:${spot(own)}%"><i aria-hidden="true"></i><span>成本 ${dollars(own)}</span></div>
      ${peer?`<div class="price-mark peers" style="--from:${spot(peer.low)}%;--to:${spot(peer.high)}%"><i aria-hidden="true"></i>
        <span>示例竞品 ${money(peer.low,2)}–${money(peer.high,2).replace("$","")}</span></div>`:pricingError?'<small>竞品价暂不可用</small>':""}`;
  }
  function priceStep(){
    const [min,max]=priceScale(), price=state.price;
    const buyer=pricing?.buyer??persona();
    const benefit=state.wording.trim()||state.pitchBrief?.part_labels[state.pitch]||state.replayPitchCopy||buyer?.need||"";
    return `<div class="pricing-product"><strong>${safe(state.product.title)}</strong>
      ${choice("pricing-help",undefined,"定价依据","pricing-help")}</div>
      <div class="buyer-value"><strong>${safe(buyer?.label??"目标客群")}</strong>
        <small title="${safe(benefit)}">${safe(benefit)}</small></div>
      <div class="pricing-control"><label class="pricing-amount"><span>你的售价</span><span class="price-value">$ <input id="number-price" type="number" min="1" max="5000" step=".01"
        placeholder="—" inputmode="decimal" value="${price??""}" aria-label="每件售价（美元）"></span></label>
        <div class="price-scale"><input id="price-slider" type="range" min="${min}" max="${max}" step=".01"
          value="${price??(min+max)/2}" aria-label="拖动选择售价（美元）">
          <div class="price-scale-labels"><span id="price-scale-min">${money(min,2)}</span><span id="price-scale-max">${money(max,2)}</span></div>
          <div id="price-marks">${priceMarks(min,max)}</div>
        </div>
      </div>
      <div class="pricing-result">
        <div><span>每单贡献</span><output id="unit-margin">—</output></div>
        <div><span>价位</span><output id="price-position">—</output></div>
      </div>`;
  }
  function pricingHelpMarkup(){
    const cost=pricing?.cost;
    const figures=cost?[
      ["每件进货",dollars(cost.unit)],["每件打包和配送",dollars(cost.fulfillment)],
      ["成交后按售价扣费",`${Math.round(Number(cost.fee_rate)*10000)/100}%`],
      ["不算广告的保本价",dollars(Math.ceil(Number(cost.total)*100/(1-Number(cost.fee_rate)))/100)],
    ]:[];
    return `<dl class="pricing-help-costs">${figures.map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join("")}</dl>
      <p class="price-trial-conditions">每卖一件，售价扣掉进货、配送和按比例收取的费用，剩下的是每单贡献。保本价是每单贡献刚好约为零的售价，广告费另外算。</p>`;
  }
  function updatePrice(){
    const margin=el("unit-margin"), position=el("price-position"), price=state.price;
    if(!margin)return;
    const cost=pricing?.cost, peer=pricing?.competitors;
    const cents=Number.isFinite(price)?Math.round(price*100):null;
    const result=cost&&cents!==null?(cents-Math.round(cents*Number(cost.fee_rate))-Math.round(Number(cost.total)*100))/100:null;
    margin.textContent=result===null?"—":contributionMoney(result);
    margin.classList.toggle("loss",result!==null&&result<0);
    position.textContent=peer&&cents!==null?(price<Number(peer.low)?"低于竞品":price>Number(peer.high)?"高于竞品":"主流价位"):"—";
  }
  function priceScenario(){
    const {product,sample,persona,pitch,pitch_copy,wording,seed}=plan();
    return JSON.stringify({product,sample,persona,pitch,pitch_copy,wording,seed});
  }
  function pricingTrialMarkup(){
    if(priceTesting)return '<p class="price-trial-status" role="status">正在试卖 5 天…</p>';
    if(priceTrialError)return `<p class="error" role="alert">${safe(priceTrialError)}</p>
      <div class="footer">${choice("price-test",undefined,"重试","primary")}</div>`;
    const rows=state.priceTrials.filter(item=>item.scope===priceScenario());
    const current=rows.find(item=>Number(item.price)===state.price);
    if(!current)return "";
    const prior=rows.find(item=>item!==current);
    const options=prior?[prior,current]:[current];
    const lesson=prior?trialLesson(prior,current):"试完一个价，再换个价对比，看看订单和每单贡献怎样变化。";
    return `<p class="price-trial-conditions">同一客群、卖点和竞品，每个价格试卖 ${current.days} 天 · 广告费 ${dollars(current.ad_spend)}</p>
      <div class="price-trial-results">${options.map(row=>`<section>
        <h3>${dollars(row.price)}${row===current?" <small>当前售价</small>":""}</h3>
        <dl><div><dt>成交订单</dt><dd>${fmt(row.orders)} 单</dd></div>
        <div><dt>每单贡献</dt><dd>${row.orders?contributionMoney(Number(row.contribution)/row.orders):"—"}</dd></div>
        <div><dt>总贡献 · 广告前</dt><dd>${contributionMoney(row.contribution)}</dd></div></dl>
      </section>`).join("")}</div>
      <p class="price-trial-lesson">${lesson}</p>
      <p class="price-trial-scope">教学情景结果。贡献扣除采购、履约和结账费，未扣广告、退货与固定成本。</p>
      <div class="footer">${choice("close",undefined,"再试一个价格","ghost")}${choice("price-continue",undefined,"用这个价去排计划","primary")}</div>`;
  }
  function trialLesson(prior,current){
    const orders=Number(current.orders)-Number(prior.orders);
    const contribution=Number(current.contribution)-Number(prior.contribution);
    const higher=Number(current.price)>Number(prior.price);
    if(!current.orders&&!prior.orders)return "两个价格都没有成交。先试一个差异更大的价格，再看买家是否响应。";
    if(higher&&orders<0&&contribution>0)return "提价后订单少了，但每单多赚的部分补回了减少的订单，总贡献反而更高。";
    if(higher&&orders<0)return "提价后订单减少。多出来的单价没有补回流失的订单。";
    if(!higher&&orders>0&&contribution<0)return "降价带来了更多订单，但每单贡献变少，总贡献反而下降。";
    if(!higher&&orders>0)return "降价带来了更多订单。可以对照每单贡献，看看多卖的部分抵消了多少让利。";
    if(!orders)return "换价后订单数一样。对比每单贡献，就能看出这两次试卖的差别。";
    return "这次换价后，订单和贡献的变化不一样。结合销量和每单贡献，再判断哪个价格适合你的目标。";
  }
  async function testPrice(){
    if(priceTesting||state.view!==3||!Number.isFinite(state.price)||state.price<1||state.price>5000
      ||!el("number-price")?.validity.valid)return;
    const scope=priceScenario(), price=state.price;
    priceTrialError="";
    if(state.priceTrials.some(row=>row.scope===scope&&Number(row.price)===price)){openDialog("pricing-trial");return;}
    priceTesting=true;openDialog("pricing-trial");
    try{
      const result=await api("/price-test",plan());
      if(state.view===3&&priceScenario()===scope){
        state.priceTrials=[{...result,scope},...state.priceTrials].slice(0,12);save();
      }
    }catch{priceTrialError="这次试卖没完成。你的售价已保留，可以重试。";}
    finally{
      priceTesting=false;
      if(dialog.open&&dialog.dataset.mode==="pricing-trial")openDialog("pricing-trial");
    }
  }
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
        i===1&&!personas.length?(busy?"正在分析客群…":"重试客群分析"):i===3?"确认价格并试卖":"下一步 "+draw("arrow"),"primary",undefined,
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
    if(i===3){priceNode.innerHTML=priceStep();priceNode.classList.remove("label-only");updatePrice();}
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
      actor:pending?.actor,running:Boolean(run)&&!opening,priceLabel:run&&!opening?money(state.price,2):"",ranking:rankingPreview()};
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
    const situation=safeNarrative(pending.observation??pending.impact);
    panel.innerHTML=`<div class="event panel-body">
      <div class="event-heading"><span class="event-emblem">${draw(eventIllustrations[currentShot()]??"spark")}</span>
      ${prompt(safeNarrative(pending.title),situation)}</div>
      <div class="choices">${pending.options.map(([id,title,tradeoff])=>choice("event",id,
        `<i>${draw(eventActions[id]??"spark")}</i><span><b>${safeNarrative(title)}</b>${pending.strategy_track&&tradeoff?`<small>${safeNarrative(tradeoff)}</small>`:""}</span>`,
        "choose",undefined,disabled())).join("")}</div>
      ${alertBox()}</div>`;
  }
  function end(){
    const rows=outcome?.ranking.map((row,i)=>`<li class="${row.you?"current":""}"><span>${i+1}</span><b>${safe(row.name)}</b><strong>${money(row.net)}</strong></li>`).join("");
    const best=outcome?.best;
    panel.innerHTML=heading(draw("book")+" 赛后复盘","")
      +`<div class="panel-body"><div id="coach-output" class="inline-coach" aria-live="polite">${coachMarkup()}</div>
      ${rows?`<details class="review-ranking"><summary>同场策略对照</summary><ol class="rank">${rows}</ol></details>`:""}
      ${alertBox()}<div class="footer">${choice("review",undefined,"查看漏斗","ghost")}
      ${best?choice("replay",undefined,"带着一项改动复投 →","primary"):problem?choice("results",undefined,"重试排行","ghost"):""}</div>
      <div class="footer">${choice("share",undefined,draw("paper")+" 带着复盘去知乎","ghost")}${choice("new",undefined,"换商品开新局","ghost")}</div></div>`;
  }
  function coachMarkup(){
    if(!coachResult)return coachLoading?'<p class="micro">正在回看你的策略选择…</p>':choice("coach",undefined,"重试生成复盘","ghost");
    const {rounds=[],lessons={},observation,experiment,evidence_check,source}=coachResult;
    return `<small class="coach-source">${source==="deepseek"?"AI 教练 · 同局对照":"同局对照"}</small>
      <p>${safeNarrative(observation)}</p><ol class="coach-rounds">${rounds.map(row=>`<li><details>
      <summary><small>第 ${row.day} 天</small><b>${row.played.id===row.suggested.id?"保持":"改选"} · ${safeNarrative(row.suggested.title)}</b></summary>
      <p><small>${safeNarrative(row.event)}</small>${safeNarrative(lessons[row.day]??row.suggested.detail)}${row.delta>0?` 本局三天利润多 ${money(row.delta,2)}。`:""}</p></details></li>`).join("")}</ol>
      ${experiment?`<p><b>下一局</b> ${safeNarrative(experiment)}</p>`:""}${evidence_check?`<p class="micro">${safeNarrative(evidence_check)}</p>`:""}`;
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
    el("intro-status").textContent=entering?"正在准备赛场，首次打开可能需要一点时间。":problem||"";
  }
  async function enterGame(){
    if(fromFile){location.assign(publishedPlay);return;}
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
  async function loadSegments(useAI=true){
    const product=state.product;
    const result=await api("/segments?include_budget=false&ai="+Boolean(useAI&&(status?.persona_ai_configured??status?.deepseek_configured)),plan());
    if(state.product!==product)return;
    personas=result.personas;
    el("buyer-distribution")?.remove();
    el("scene-people").dataset.source=result.source??"engine";
  }
  function select(product){
    state.product=product;state.persona="head";state.pitch=0;state.wording="";state.price=null;state.priceTrials=[];
    delete state.replayPitchCopy;
    state.manual=false;state.maxView=1;state.tasks={};state.pitchBrief=null;pricing=null;problem="";taskData=null;tasksRevision++;
  }
  async function enter(index){
    if(busy||!state.product&&index>0)return;
    const needsPersonas=index===1&&!personas.length;
    state.view=index;state.maxView=Math.max(index,state.maxView);problem="";
    if(needsPersonas)busy=true;
    render({focus:true});
    if(needsPersonas){
      try{await loadSegments(false);}
      catch{problem="读取买家画像失败，请重试。";}
      finally{busy=false;render();}
      if(status?.persona_ai_configured)void loadSegments().then(()=>{if(state.view===1&&!run)render();}).catch(()=>{});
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
    if(busy||!state.price||state.price<1||state.price>5000||!planAllowed())return;
    busy=true;problem="";render();
    try{
      const previous=state.replay?.runId;
      run=await api(previous?"/runs?replay_from="+encodeURIComponent(previous):"/runs",plan());
      state.runId=run.id;playing=true;save();render({focus:true});
    } catch{problem="开赛失败，请检查商品信息和售价后重试。";}
    finally{busy=false;render();schedule();}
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
      playing=false;render({focus:true});void results();void fetchRanking(true);
    } else if(run.pending&&!replayAction()){
      playing=false;render({focus:true});
    }else if(playing&&oldDay<run.day&&!action&&!run.pending){
      score();save();
    }else render({focus:Boolean(action)});
    if(run.day>oldDay)animate();
    schedule();
  }
  async function results(){
    void coach();
    try{
      outcome=await api(`/runs/${state.runId}/review`);
      if(!state.records.some(row=>row.id===run.id)){
        state.records=[{id:run.id,title:state.product.title,net:Number(run.ledger.pretax_contribution)},...state.records].slice(0,12);
      }
    }catch{problem="同场策略对照暂时未能返回。";}
    render();
  }
  function switchMatch(same){
    const previous=state, best=outcome?.best, retained=run;
    state={...fresh(),deck:previous.deck,records:previous.records,speed:previous.speed};
    run=null;outcome=null;pricing=null;coachResult=null;coachLoading=false;
    evidenceResult=null;problem="";playing=false;clearTimeout(clock);pricingVersion++;taskData=null;briefRequest=null;
    if(same&&best){
      const p=best.plan;
      Object.assign(state,{product:previous.product,view:4,maxView:4,replay:{runId:retained.id,decisions:retained.decisions},
        persona:p.persona,pitch:p.pitch,replayPitchCopy:p.pitch_copy,wording:p.wording,price:Number(p.price),route:p.route,tasks:p.tasks??{},seed:p.seed,manual:true});
      render({focus:true});void getTasks(!Object.keys(state.tasks).length);
    }else{
      personas=[];render({focus:true});
      const nextMatch=state;
      void api("/products").then(deck=>{
        if(state!==nextMatch||state.view!==0||state.product||shuffling)return;
        state.deck=deck;render();
      }).catch(()=>{});
    }
  }
  function openDialog(mode){
    const title={help:"美国营销训练",leaderboard:"排行榜",review:"本局营销漏斗",custom:"自定义商品",share:"带着复盘去知乎",
      "pricing-trial":"5 天价格试卖","pricing-help":"定价依据"}[mode];
    let content="";
    if(mode==="custom")content=productForm();
    if(mode==="pricing-trial")content=pricingTrialMarkup();
    if(mode==="pricing-help")content=pricingHelpMarkup();
    if(mode==="help")content='<ol class="lesson-path"><li><span>1</span><div><b>做四个决定</b><small>选商品、客群、卖点和价格</small></div></li><li><span>2</span><div><b>应对市场变化</b><small>美国赛场推进 30 天，事件来时暂停</small></div></li><li><span>3</span><div><b>用同场重跑做复盘</b><small>查看利润、换一个策略、再跑一局</small></div></li></ol>';
    if(mode==="leaderboard")content=leaderboardMarkup();
    if(mode==="share"&&run?.day===30)content=`<label class="share-label">发布前可编辑<textarea id="share-draft" rows="11">${safe(shareDraft())}</textarea></label>
      <div class="footer share-actions">${choice("copy-share",undefined,"复制复盘","primary")}
      <a href="https://www.zhihu.com/" target="_blank" rel="noopener noreferrer">打开知乎 ↗</a><span id="copy-status" role="status"></span></div>`;
    if(mode==="review"&&run){
      const f=run.funnel;
      content=`<div class="funnel">${[["发现",f.discovered],["访问",f.clicked],["加购",f.own_added_to_cart],["成交",f.own_units]].map(([label,n])=>{
        const share=f.discovered?Math.min(100,n/f.discovered*100):0;
        return `<div><small>${label}</small><span class="funnel-track" aria-hidden="true"><i style="--fill:${share}%"></i></span><strong>${fmt(n)}</strong></div>`;
      }).join("")}</div>
        <div class="note">利润为扣商品、履约、平台费和广告后的税前贡献。当前客群是教学设定，采纳 AI 建议前先核验当地数据或同条件对照。</div>
        <div class="footer">${status?.zhihu_configured?choice("evidence",undefined,evidenceLoading?"搜索中…":"查知乎经验","ghost",undefined,evidenceLoading?"disabled":""):""}</div>
        <div id="review-sources" aria-live="polite"></div>`;
    }
    el("dialog-content").innerHTML=`<div class="modal-head"><h2>${title}</h2>${choice("close",undefined,draw("close"),"quiet",undefined,'aria-label="关闭"')}</div>${content}`;
    if(el("review-sources")&&evidenceResult){
      const rows=evidenceResult.sources??[];
      el("review-sources").innerHTML=rows.length?`<div class="note">知乎经验 · 定性资料</div><ul class="modal-list evidence-links">${rows.slice(0,4).map(row=>
        `<li><a href="${safe(row.url)}" target="_blank" rel="noopener noreferrer">${safe(row.title)} ↗</a>${row.excerpt?`<small>${safe(row.excerpt)}</small>`:""}</li>`).join("")}</ul>`:
        `<p class="note">${evidenceResult.error?"本次没有取到知乎资料。":"本次没有找到相关内容。"}</p>`;
    }
    dialog.dataset.mode=mode;
    if(!dialog.open)dialog.showModal();
  }
  function leaderboardMarkup(){
    const leaderboard=ranking?.entries;
    if(!leaderboard&&rankRequest)return `<p class="micro" role="status">${rankSlow?"赛场正在启动，排行榜就绪后会自动显示。":"正在读取排行榜…"}</p>`;
    if(!leaderboard)return `<p class="micro">暂时无法读取排行榜。</p>${choice("leaderboard-retry",undefined,"重试","ghost")}`;
    if(!leaderboard.length)return '<p class="micro">还没有玩家完成 30 天。</p>';
    return `<p class="micro">按 30 天净利润排序${rankRequest?" · 正在更新":Date.now()-ranking.at>45000?" · 上次加载":""}</p><ol class="rank player-rank">${leaderboard.map((row,i)=>
      `<li><span>${i+1}</span><b>${safe(row.player)} <small>${fmt(row.orders)} 单</small></b><strong>${money(row.net_profit,2)}</strong></li>`).join("")}</ol>`;
  }
  function rankingPreview(){
    return {names:ranking?.entries.slice(0,3).map(row=>String(row.player||"访客")),
      message:ranking?"暂无成绩":rankRequest?"正在加载":"点此查看"};
  }
  function fetchRanking(force=false){
    if(rankRequest||(!force&&ranking&&Date.now()-ranking.at<45000))return rankRequest;
    const repaint=()=>{
      const preview=rankingPreview();
      if(globalThis.campaignHud)globalThis.campaignHud.ranking=preview;
      window.dispatchEvent(new CustomEvent("campaign:ranking",{detail:preview}));
      if(rankingOpen)el("leaderboard-rows").innerHTML=leaderboardMarkup();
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
    el("leaderboard-rows").innerHTML=leaderboardMarkup();
    window.addEventListener("campaign:arrived",()=>el("leave-leaderboard").focus({preventScroll:true}),{once:true});
    render();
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
    const title=state.product?.title||"这个商品", crowd=persona()?.label||"本局目标客群";
    const rounds=coachResult?.rounds?.map(row=>
      `第 ${row.day} 天 · ${narrative(row.event)}，我选择「${narrative(row.played.title)}」。同状态重跑三天，「${narrative(row.suggested.title)}」的利润变化为 ${signed(row.delta)}。`);
    const choices=rounds??(run.decision_log??[]).map(row=>`第 ${row.day} 天 · ${narrative(row.event)}，我选择「${narrative(row.choice)}」。`);
    const comparison=outcome?.best?`\n同场对照 · ${narrative(outcome.best.note)}，30 天利润变化为 ${signed(outcome.best.delta)}。`:"";
    return [`在美国推广${title}，怎么验证这个营销策略？`,
      `我在 GoGlobal 做了 30 天营销训练，目标客群是${crowd}，定价 ${money(state.price,2)}，主打「${state.wording||run?.selected_pitch||personas[state.pitch]?.pitch||"本局选定卖点"}」。`,
      `训练结果 · ${fmt(run.funnel.own_units)} 单，净利润 ${money(run.ledger.pretax_contribution,2)}，投放 ${money(run.ledger.promotion_usd,2)}。`,
      ...choices,comparison,
      `仍想请教 · ${narrative(coachResult?.experiment)||"如果在美国实际小额测试，你会先验证卖点、客群还是预算？"} 哪些条件会改变这个判断？欢迎分享有对照或数据支持的经验。`,
      "以上为本局训练结果。"].filter(Boolean).join("\n\n");
  }
  async function coach(){
    const current=state.runId;
    if(!current||coachLoading||coachResult||run?.day!==30)return;
    coachLoading=true;
    if(el("coach-output"))el("coach-output").innerHTML=coachMarkup();
    try{
      const reply=await api(`/runs/${current}/coach`,{});
      if(state.runId===current)coachResult=reply;
    }catch{
      if(state.runId===current)coachResult=null;
    }finally{
      if(state.runId===current){
        coachLoading=false;
        if(el("coach-output"))el("coach-output").innerHTML=coachMarkup();
      }
    }
  }
  async function sources(){
    const id=state.runId;
    if(evidenceLoading||!id)return;
    evidenceLoading=true;openDialog("review");
    try{
      const reply=await api(`/runs/${id}/evidence`,{});
      if(state.runId===id)evidenceResult=reply;
    }catch{if(state.runId===id)evidenceResult={error:true};}
    finally{evidenceLoading=false;if(dialog.open&&dialog.dataset.mode==="review")openDialog("review");}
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
      if(state.product)await loadSegments(false);
      if(state.runId){
        try{run=await api(`/runs/${state.runId}`);}catch(error){
          if(![401,404].includes(error.status))throw error;
          state.runId=null;
        }
      }
      booted=true;$("#connection").textContent=status.engine+" · "+(status.deepseek_configured?"DeepSeek 可用":"引擎情景模式");
      if(!run&&state.product&&status.persona_ai_configured)void loadSegments().then(()=>{if(state.view===1&&!run)render();}).catch(()=>{});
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
      if(rankingOpen)el("leaderboard-rows").innerHTML=leaderboardMarkup();
      else openDialog("leaderboard");
      return;
    }
    if(action==="intro"){void enterGame();return;}
    if(action==="zhihu-login"){void signIn();return;}
    if(["review","custom","share","pricing-help"].includes(action)){openDialog(action);return;}
    if(action==="copy-share"){
      const draft=el("share-draft");
      const feedback=el("copy-status");
      Promise.resolve().then(()=>navigator.clipboard.writeText(draft.value)).then(()=>{feedback.textContent="已复制";}).catch(()=>{
        draft.focus();draft.select();feedback.textContent="文字已选中，可手动复制。";
      });return;
    }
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
      case "next":if(state.view===3)void testPrice();else void enter(state.view===1&&!personas.length?1:state.view+1);break;
      case "persona":choosePersona(value);break;
      case "pitch":
        state.pitch=Number(value);state.wording="";pricing=null;pricingVersion++;
        for(const node of el("scene-pitch").querySelectorAll("[data-action=pitch]"))node.setAttribute("aria-pressed",String(node.dataset.value===value));
        el("pitch-wording").value="";
        subjectScene();save();break;
      case "price-test":void testPrice();break;
      case "price-continue":{
        if(state.view===3&&state.priceTrials.some(row=>row.scope===priceScenario()&&Number(row.price)===state.price)){
          dialog.close();void enter(4);
        }
        break;
      }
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
      case "replay":switchMatch(true);break;
      case "new":switchMatch(false);break;
      case "results":void results();break;
      case "coach":void coach();break;
      case "evidence":void sources();break;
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
    if(["number-price","price-slider"].includes(input.id)){
      state.price=input.value===""?null:Number(input.value);
      state.manual=true;
      if(input.id==="price-slider")el("number-price").value=state.price;
      else{
        const slider=el("price-slider"), [min,max]=priceScale();
        slider.min=min;slider.max=max;slider.value=state.price??(min+max)/2;
        el("price-scale-min").textContent=money(min,2);
        el("price-scale-max").textContent=money(max,2);
        el("price-marks").innerHTML=priceMarks(min,max);
      }
      updatePrice();
      panel.querySelector('[data-action="next"]').disabled=!state.price||state.price<1||state.price>5000||!el("number-price").validity.valid;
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
  if(fromFile){$(".nav .brand").href=publishedPlay;render();}
  else{render();void boot();void fetchRanking();}
  if(authNotes[authResult])showAccountNote(authNotes[authResult]);
})();
