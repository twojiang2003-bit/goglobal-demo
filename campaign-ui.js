(() => {
  const $=s=>document.querySelector(s), el=id=>document.getElementById(id);
  const panel=$("#console"), game=$(".game"), dialog=$("#dialog");
  const key="goglobal.training.us.1", fromFile=location.protocol==="file:";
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
  const fresh=()=>({view:0,maxView:0,product:null,deck:[],persona:"head",pitch:0,wording:"",price:null,manual:false,
    route:"steady",tasks:{},seed:crypto.getRandomValues(new Uint32Array(1))[0],runId:null,replay:null,records:[],speed:2});
  function load(){
    try{
      const stored=JSON.parse(localStorage.getItem(key));
      return {...fresh(),...stored};
    }catch{return fresh();}
  }
  let state=load(), run=null, personas=[], quote=null, outcome=null, busy=false, booted=false;
  let opening=true, entering=false, booting=null;
  let clock=0, playing=false, problem="", quoteVersion=0, coachResult=null, coachLoading=false;
  let evidenceResult=null, evidenceLoading=false;
  let planDrag=null, suppressTagClick=false, selectedTask="", hoverPersona="", shuffling=false;
  let status=null, taskData=null, tagBusy=false, figureBrief=null, tasksRevision=0, eventInfo=null, eventLoading=null;
  const rankKey="goglobal.rank.cache.v1";
  let ranking=null, rankRequest=null, rankSlow=false;
  try{
    const cached=JSON.parse(localStorage.getItem(rankKey));
    if(Array.isArray(cached?.entries)&&Date.now()-cached.at<86400000)ranking=cached;
  }catch{}
  const authResult=new URLSearchParams(location.search).get("zhihu");
  if(authResult)history.replaceState(null,"",location.pathname);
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
  const isMobilePointer=()=>matchMedia("(hover: none)").matches;
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(state));}catch{}};
  const cashCost=()=>Number(state.product?.unit_cost||0)+Number(state.product?.fulfillment||0);
  const persona=()=>personas.find(item=>item.id===state.persona);
  const concepts=[[/开罐|消音器|开瓶|夹扣|opener|clip/i,"clip"],[/杯|水瓶|bottle/i,"bottle"],[/灯|lamp/i,"lamp"],[/收纳包|pouch/i,"pouch"]];
  const conceptFor=text=>concepts.find(([pattern])=>pattern.test(text))?.[1]??"box";
  const choice=(action,value,label,cls="",pressed,extra="")=>`<button type="button" data-action="${action}"${value===undefined?"":` data-value="${safe(value)}"`} class="${cls}"${pressed===undefined?"":` aria-pressed="${pressed}"`} ${extra}>${label}</button>`;
  const heading=(text,badge)=>`<div class="panel-head"><h2 tabindex="-1">${text}</h2><span class="badge">${badge}</span></div>`;
  const prompt=(text,sub)=>`<div class="prompt"><h3 tabindex="-1">${text}</h3><p>${sub}</p></div>`;
  const disabled=()=>busy?"disabled":"";
  function plan(){
    const {title,category,description,unit_cost,fulfillment}=state.product;
    return {product:{title,category,description,unit_cost,fulfillment},sample:state.product.id??null,
      persona:state.persona,pitch:state.pitch,wording:state.wording.trim(),price:state.price??1,route:state.route,seed:state.seed,tasks:state.tasks};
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
      <label>商品名称<input name="title" maxlength="120" placeholder="例如 易拉罐开瓶消音器" value="${safe(any.title)}"></label>
      <label>品类<input name="category" maxlength="120" value="${safe(any.category)}"></label>
      <label>商品特征<input name="description" maxlength="240" value="${safe(any.description)}"></label>
      <label>单件成本<input name="unit_cost" type="number" min="0" max="5000" step=".01" value="${safe(any.unit_cost??8)}"></label>
      <label>单件履约<input name="fulfillment" type="number" min="0" max="5000" step=".01" value="${safe(any.fulfillment??3)}"></label>
      <button class="primary" type="submit">使用这个商品</button>
    </form>`;
  }
  function buyerStep(){
    const rows=personas;
    if(!rows.length)return "";
    const x=[44,142,239], y=value=>85-Number(value)*.7;
    const curve=field=>rows.map((row,i)=>`${i?"L":"M"}${x[i]} ${y(row[field])}`).join(" ");
    return `<details id="buyer-distribution"><summary>客群分布</summary>
      <div class="inset-distribution"><svg viewBox="0 0 278 106" role="img" aria-label="买家类别、占比与竞品购物车份额">
        <path d="M20 15v70h248M20 50h248" fill="none" stroke="#d6cbd9"/>
        <path d="${curve("share")} L239 85 H44 Z" fill="#e6d8ed" stroke="#a286b1" />
        <path d="${curve("competition")}" fill="none" stroke="#5f826d" stroke-width="2"/>
        ${rows.map((row,i)=>`<text x="${x[i]}" y="102" text-anchor="middle">${safe(row.label)}</text>`).join("")}
      </svg><small>紫色面积 · 买家占比　绿色折线 · 竞品购物车份额</small>
      <small>${el("scene-people").dataset.source==="deepseek"?"DeepSeek 画像 · 引擎情境分布":"引擎情境画像与分布"}</small></div>
    </details>`;
  }
  function paintPersona(id){
    const group=el("scene-people"), row=personas.find(item=>item.id===id);
    if(!row)return;
    for(const button of group.querySelectorAll("[data-action=persona]")){
      button.setAttribute("aria-pressed",String(button.dataset.value===state.persona));
      button.classList.toggle("previewed",button.dataset.value===id);
    }
    const details=el("persona-labels");
    details.innerHTML=[
      ["买家",`${row.name} · ${row.age}`], ["使用场景",row.context], ["购物习惯",row.habit],
      ["情境预算",money(row.wallet)]
    ].map(([label,value])=>`<div class="persona-label"><small>${label}</small><strong>${safe(value)}</strong></div>`).join("");
  }
  function pitchStep(){
    const rows=personas.map((item,i)=>choice("pitch",i,safe(figureBrief?.part_labels[i]??item.pitch),"tile",i===state.pitch)).join("");
    return `<div class="story">${rows}</div>
      <label class="pitch-label"><span class="visually-hidden">自定义卖点</span><input id="pitch-wording" maxlength="120" value="${safe(state.wording)}" placeholder="写一句自己的卖点"></label>`;
  }
  function unit(){
    const price=Number(state.price||0), cost=cashCost();
    return {price,cost,margin:price-cost};
  }
  function priceStep(){
    const {price}=unit(), recommended=quote?.recommended_price;
    const max=Math.min(5000,Math.max(32,Math.ceil(price*1.25),Math.ceil((recommended??0)*1.5)));
    const marker=recommended?`<span class="recommend-marker" style="--recommend:${Math.max(8,Math.min(92,100*(recommended-1)/(max-1)))}%">
        ${choice("accept-price",undefined,`${quote.source==="deepseek"?"AI":"建议"} ${money(recommended)} ↓`,"",undefined,'aria-label="使用推荐价"')}</span>`:"";
    return `<label class="price-value">$ <input id="number-price" type="number" min="1" max="5000" step=".01" value="${price||""}" aria-label="每件售价"></label>
      <div class="price-scale">${marker}<input id="price-slider" type="range" min="1" max="${max}" step=".01" value="${price||1}" aria-label="拖动调整售价"></div>
      <div class="price-economics"><div id="chalk-pie" aria-hidden="true"></div><dl><div><dt>单件成本</dt><dd>${money(cashCost(),2)}</dd></div>
      <div><dt>单件贡献</dt><dd id="unit-margin"></dd></div></dl></div>`;
  }
  function updatePrice(){
    const {price,cost,margin}=unit(), pie=el("chalk-pie"), result=el("unit-margin");
    if(!pie||!result)return;
    pie.style.setProperty("--cost-ratio",Math.min(100,Math.round(100*cost/Math.max(1,price)))+"%");
    pie.classList.toggle("loss",margin<0);
    result.textContent=money(margin,2);
  }
  function planStep(){
    const catalog=taskData??Object.values(taskDefaults);
    const spent=plannedSpend();
    return `<div class="memo-head"><b>30 天投放</b>${choice("generate",undefined,tagBusy?"试算中…":status?.deepseek_configured?"AI 排计划":"生成计划","memo-ai",undefined,tagBusy?"disabled":"")}</div>
      <div class="budget-meter"><b id="planned-budget">${money(spent)} / ${money(cap)}</b><div class="budget-track"><i id="plan-bar" style="width:${Math.min(100,spent/cap*100)}%"></i></div>
      <span id="remaining" class="visually-hidden">${spent>cap?"超预算":"预算剩余 "+money(cap-spent)}</span></div>
      <div class="tag-tray" aria-label="营销任务">${catalog.map(item=>choice("tag",item.id,safe(item.label),"task-tag",selectedTask===item.id,
        `draggable="true" title="${safe(item.hint??"")}"`)).join("")}</div>
      <div class="phase-track">${slots.map((id,i)=>{
        const item=state.tasks[id], info=item?taskInfo(item.action):null;
        return `<div class="drop-phase" data-slot="${id}">
          ${choice("slot",id,`<small>${periods[i]}</small><b>${info?safe(info.label):"＋ 放任务"}</b>`,"memo-slot",undefined,`aria-label="${phases[i]}，${info?safe(info.label):"放入任务"}"`)}
          ${item?`<label>$ <input type="number" class="phase-budget" data-phase="${id}" min="0" max="1200" step="1" value="${item.budget}" aria-label="${phases[i]}预算"></label>${choice("remove",id,"×","slot-remove",undefined,'aria-label="移除此任务"')}`:""}
        </div>`;
      }).join("")}</div>`;
  }
  function setup(){
    const i=state.view;
    const next=choice(i===4?"start":"next",undefined,
      i===4?"开始 30 天":"下一步 →","primary",undefined,
      busy||!state.product||i===3&&!(state.price>=1&&state.price<=5000)||i===4&&!planAllowed()?"disabled":"");
    panel.innerHTML=`${alertBox()}<div class="stage-nav"><span><small>0${i+1} / 05</small><strong>${steps[i]}</strong></span>
      ${i>0?choice("go",i-1,"← 上一步","stage-back",undefined,disabled()):""}${next}</div>`;
    const pitchNode=el("scene-pitch"), priceNode=el("scene-price"), memo=el("scene-memo"), people=el("scene-people");
    pitchNode.hidden=i!==2;priceNode.hidden=i!==3;memo.hidden=i!==4;people.hidden=i!==1;
    if(i===1){
      el("persona-targets").innerHTML=personas.map(row=>choice("persona",row.id,safe(row.label),"buyer-point",row.id===state.persona)).join("");
      if(!el("buyer-distribution"))people.insertAdjacentHTML("beforeend",buyerStep());
    }
    if(i===2)pitchNode.innerHTML=pitchStep();
    if(i===3){priceNode.innerHTML=priceStep();priceNode.classList.remove("label-only");updatePrice();}
    if(i===4)memo.innerHTML=planStep();
  }
  const alertBox=()=>problem?`<div class="error" role="alert">${safe(problem)}</div>`:"";


  const shots=["counter","audience","pitch","price","plan"];
  const eventShots={rival:"rival",questions:"buyer-event",attention:"attention",fatigue:"fatigue"};
  function currentShot(){
    if(opening)return "opening";
    if(run)return run.pending?.camera??eventShots[run.pending?.type]??"shop";
    return !booted||fromFile?"shop":shots[state.view]??"shop";
  }
  function updateShelf(){
    const shelf=el("counter-options");
    const open=currentShot()==="counter";
    const fingerprint=open?state.deck.map(item=>item.id).join("|"):"";
    shelf.hidden=!open;
    if(shelf.dataset.items!==fingerprint){
      shelf.dataset.items=fingerprint;
      shelf.innerHTML=open?state.deck.map((item,i)=>choice("sample",item.id,`<b>${safe(item.title)}</b>`,"counter-option",false,`data-slot-index="${i}"`)).join("")
        +`<div id="counter-refresh">${choice("shuffle",undefined,"↻ 换一批","",undefined,disabled())}${choice("custom",undefined,"自定义","custom-product")}</div>`:"";
    }
    shelf.classList.toggle("defocused",shuffling);
    for(const node of shelf.querySelectorAll("button")){
      node.disabled=busy||shuffling;
      if(node.dataset.action==="sample")node.setAttribute("aria-pressed",String(node.dataset.value===state.product?.id));
    }
  }
  function syncScene(){
    const dock=el("scene-controls"), shot=currentShot();
    game.dataset.scene=shot;
    game.classList.toggle("preparing",!opening&&!run&&booted&&!fromFile);
    game.classList.toggle("has-event",!opening&&Boolean(run?.pending));
    const parent=run?game:dock;
    if(panel.parentNode!==parent)parent.append(panel);
    updateShelf();
    if(run&&!opening){
      for(const id of ["scene-people","scene-pitch","scene-memo"])el(id).hidden=true;
      const sign=el("scene-price");
      sign.hidden=shot!=="shop";
      if(!sign.hidden){sign.classList.add("label-only");sign.textContent=money(state.price,2);}
    }
  }
  function subjectScene(segment=hoverPersona||state.persona){
    const shot=currentShot(), pending=eventInfo?.day===run?.pending?.day?eventInfo:run?.pending;
    const current=shot==="buyer-event"?(personas.find(row=>row.avatar===pending.actor.avatar)??persona()):personas.find(row=>row.id===segment);
    if(shot==="audience")paintPersona(segment);
    const memo=el("scene-memo");
    memo.classList.toggle("armed",Boolean(selectedTask));
    const marker=el("scene-event-marker");
    marker.hidden=!pending||!["rival","buyer-event","attention","fatigue"].includes(shot);
    if(!marker.hidden){
      const name=shot==="rival"?pending.actor.brand??pending.actor.name:shot==="buyer-event"?current?.name??pending.actor.name:
        shot==="attention"?(pending.type==="incrementality"?"投放增量试验":"搜索热度 ↑"):"素材吸引力 ↓";
      marker.querySelector("strong").textContent=name;
      marker.querySelector("small").textContent=shot==="rival"?pending.actor.name:"";
      el("rival-avatar").hidden=shot!=="rival";
    }
    const hud={day:run?.day??0,orders:run?.funnel.own_units??0,camera:shot,
      people:personas,segment:current?.id,products:state.deck,product:state.product,shuffling,actor:pending?.actor};
    globalThis.campaignHud=hud;
    window.dispatchEvent(new CustomEvent("campaign:hud",{detail:hud}));
  }
  const actionLabel={boost:"↗",hold:"−",clarify:"◇",discount:"%",differentiate:"✦",refresh:"↻",trim:"½"};
  function gameplay(){
    if(!run.pending){panel.innerHTML="";return;}
    const pending=eventInfo?.day===run.pending.day?eventInfo:run.pending;
    panel.innerHTML=`<div class="event panel-body">
      ${prompt(safe(pending.title),safe(pending.impact))}
      <div class="choices">${pending.options.map(([id,title,detail])=>choice("event",id,`<i>${actionLabel[id]}</i><span><b>${safe(title)}</b><small>${safe(detail)}</small></span>`,"choose",undefined,disabled())).join("")}</div>${alertBox()}</div>`;
  }
  async function getEvent(){
    const event=run?.pending, id=run?.id;
    if(!event||!status?.deepseek_configured||eventInfo?.day===event.day||eventLoading)return;
    const requested={id,day:event.day};
    eventLoading=requested;
    try{
      const result=await api(`/runs/${id}/events/${event.day}?ai=${Boolean(status?.deepseek_configured)}`,{});
      if(run?.id===id&&run.pending?.day===event.day&&!busy)eventInfo=result;
    }catch{}
    finally{
      if(eventLoading===requested){
        eventLoading=null;
        if(run?.id===id&&run.pending?.day===event.day&&eventInfo&&!busy)render();
      }
    }
  }
  function end(){
    const rows=outcome?.ranking.map((row,i)=>`<li class="${row.you?"current":""}"><span>${i+1}</span><b>${safe(row.name)}</b><strong>${money(row.net)}</strong></li>`).join("");
    const best=outcome?.best;
    panel.innerHTML=heading("赛后复盘","")
      +`<div class="panel-body"><div id="coach-output" class="inline-coach" aria-live="polite">${coachMarkup()}</div>
      ${rows?`<details class="review-ranking"><summary>同场策略对照</summary><ol class="rank">${rows}</ol></details>`:""}
      ${alertBox()}<div class="footer">${choice("review",undefined,"查看漏斗","ghost")}
      ${best?choice("replay",undefined,"带着一项改动复投 →","primary"):problem?choice("results",undefined,"重试排行","ghost"):""}</div>
      <div class="footer">${choice("share",undefined,"带着复盘去知乎","ghost")}${choice("new",undefined,"换商品开新局","ghost")}</div></div>`;
  }
  function coachMarkup(){
    if(!coachResult)return coachLoading?'<p class="micro">正在回看你的策略选择…</p>':choice("coach",undefined,"重试生成复盘","ghost");
    const {rounds=[],lessons={},observation,experiment,evidence_check,source}=coachResult;
    return `<small class="coach-source">${source==="deepseek"?"AI 教练 · 同局模拟":"引擎对照 · 同局模拟"}</small>
      <p>${safe(observation)}</p><ol class="coach-rounds">${rounds.map(row=>`<li><small>第 ${row.day} 天 · ${safe(row.event)}</small>
      <b>${row.played.id===row.suggested.id?"可以保持：":"当时可选："}${safe(row.suggested.title)}</b>
      <p>${safe(lessons[row.day]??row.suggested.detail)}${row.delta>0?` 本局三天模拟利润多 ${money(row.delta,2)}。`:""}</p></li>`).join("")}</ol>
      ${experiment?`<p><b>下一局</b> ${safe(experiment)}</p>`:""}${evidence_check?`<p class="micro">${safe(evidence_check)}</p>`:""}`;
  }
  function localGate(){
    $("#connection").textContent="本机引擎模式";
    panel.innerHTML=heading("美国营销训练","本机版")+prompt("连接本机引擎","这局的客群、投放和利润由 GoGlobal 美国引擎计算。")
      +'<div class="footer"><a class="primary launch-local" href="http://127.0.0.1:8420/play/">打开本机试玩 →</a></div>';
  }
  function score(){
    el("day").textContent=String(run?.pending?.day??run?.day??0).padStart(2,"0");
    const control=el("clock-switch");
    control.hidden=!run||Boolean(run.pending)||run.day===30;
    control.textContent=playing?"Ⅱ":"▷";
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
    result.innerHTML=`<h2>30 天成绩</h2><div class="result-profit"><strong class="${Number(net)<0?"loss":""}">${money(net)}</strong><small>净利润</small></div>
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
    el("game-intro").inert=!opening;
    if(opening)paintIntro();
    else if(fromFile)localGate();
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
  function paintIntro(){
    const button=el("intro-start"), profile=status?.zhihu_profile, account=el("intro-account");
    const name=profile?.name;
    const login=status?.zhihu_login_origin===location.origin;
    const markup=name?`${profile.avatar?`<img src="${safe(profile.avatar)}" alt="" referrerpolicy="no-referrer">`:`<span class="avatar-fallback" aria-hidden="true">${safe(Array.from(name)[0])}</span>`}<strong>${safe(name)}</strong>`:
      `<span>匿名玩家</span>${login?'<a href="/auth/zhihu">登录知乎</a>':'<button type="button" class="quiet" data-action="zhihu-login">登录知乎</button>'}`;
    if(account.dataset.markup!==markup){account.innerHTML=markup;account.dataset.markup=markup;}
    button.innerHTML=entering?"正在连接…":`${run||state.runId||state.view>0?"继续游玩":"开始"} <span aria-hidden="true">→</span>`;
    button.disabled=entering;
    const notes={state:"知乎未返回有效授权校验，仍可匿名游玩。",unavailable:"知乎登录暂时未开放，可匿名游玩。",failed:"知乎登录未完成，请重新授权。",exchange:"知乎授权凭证未能换取，请重新授权。",profile:"知乎授权已返回，但未取得有效的账号资料。",cancelled:"已取消知乎登录。"};
    if(!el("intro-status").dataset.manual)el("intro-status").textContent=entering?"赛场首次启动可能需要一点时间。":problem||notes[authResult]||"";
  }
  async function enterGame(){
    if(entering)return;
    entering=true;el("intro-status").dataset.manual="";paintIntro();
    if(!booted&&!fromFile)await boot();
    entering=false;
    if(!booted&&!fromFile){paintIntro();return;}
    opening=false;render({focus:true});
    if(run?.day===30)void results();
    else if(run?.pending)void getEvent();
    else if(!run&&state.view===3&&state.product)void getQuote();
    else if(!run&&state.view===4&&state.product)void getTasks(!Object.keys(state.tasks).length);
    else if(!run&&state.view===2&&state.product)void modelBrief();
    if(!run)el("counter-options").querySelector("button")?.focus({preventScroll:true});
  }
  function reportError(text){problem=text;render();}
  async function loadSegments(useAI=true){
    const result=await api("/segments?ai="+Boolean(useAI&&status?.deepseek_configured),plan());personas=result.personas;
    el("buyer-distribution")?.remove();
    el("scene-people").dataset.source=result.source??"engine";
  }
  function select(product){
    state.product=product;state.persona="head";state.pitch=0;state.wording="";state.price=Number(product.anchor||0)||null;
    state.manual=false;state.maxView=1;state.tasks={};quote=null;problem="";taskData=null;figureBrief=null;tasksRevision++;
    hoverPersona="";
  }
  async function enter(index){
    if(busy||!state.product&&index>0)return;
    if(index===1&&!personas.length){
      busy=true;render();
      panel.querySelector('[data-action="next"]').textContent="正在分析客群…";
      try{await loadSegments();}catch{busy=false;reportError("读取买家画像失败，请重试。");return;}
      busy=false;
    }
    state.view=index;state.maxView=Math.max(index,state.maxView);problem="";render({focus:true});
    if(index===3&&!quote)void getQuote();
    if(index===2&&!figureBrief)void modelBrief();
    if(index===4&&!taskData)void getTasks(!Object.keys(state.tasks).length);
  }
  async function getQuote(){
    const current=++quoteVersion;
    try{
      const result=await api("/price?ai=true",plan());
      if(current!==quoteVersion||run)return;
      quote=result;
      if(!state.manual)state.price=quote.recommended_price;
    } catch{
      if(current===quoteVersion&&state.view===3)problem="暂时取不到推荐价格。你可以直接输入售价。";
    } finally {
      if(current===quoteVersion&&!run&&state.view===3)render();
    }
  }

  async function modelBrief(){
    const product=state.product;
    try{
      const answer=await api("/model-brief?ai="+Boolean(status?.deepseek_configured),plan());
      if(state.product!==product||run)return;
      figureBrief=answer;
      if(state.view===2){
        for(const item of el("scene-pitch").querySelectorAll("[data-action=pitch]"))item.textContent=answer.part_labels[item.dataset.value];
      }
    }catch{}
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
    const wait=matchMedia("(prefers-reduced-motion: reduce)").matches?0:240;
    try{
      const [deck]=await Promise.all([api("/products?exclude="+encodeURIComponent(state.deck.map(item=>item.id).join(","))),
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
    if(playing&&run&&run.day<30&&(!run.pending||automatic))clock=setTimeout(()=>advance(automatic),700/state.speed);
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
      if(status?.studio_scenes>=2)void getEvent();
    }else if(playing&&oldDay<run.day&&!action&&!run.pending){
      eventInfo=null;score();save();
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
    run=null;outcome=null;quote=null;coachResult=null;coachLoading=false;eventInfo=null;eventLoading=null;
    evidenceResult=null;problem="";playing=false;clearTimeout(clock);quoteVersion++;taskData=null;figureBrief=null;
    if(same&&best){
      const p=best.plan;
      Object.assign(state,{product:previous.product,view:4,maxView:4,replay:{runId:retained.id,decisions:retained.decisions},
        persona:p.persona,pitch:p.pitch,wording:p.wording,price:Number(p.price),route:p.route,tasks:p.tasks??{},seed:p.seed,manual:true});
      render({focus:true});void getTasks(!Object.keys(state.tasks).length);
    }else{
      personas=[];render({focus:true});
    }
  }
  function openDialog(mode){
    const title={help:"美国营销训练",leaderboard:"排行榜",review:"本局营销漏斗",custom:"自定义商品",share:"带着复盘去知乎"}[mode];
    let content="";
    if(mode==="custom")content=productForm();
    if(mode==="help")content='<ol class="lesson-path"><li><span>1</span><div><b>做四个决定</b><small>选商品、客群、卖点和价格</small></div></li><li><span>2</span><div><b>应对市场变化</b><small>美国赛场推进 30 天，事件来时暂停</small></div></li><li><span>3</span><div><b>用同场重跑做复盘</b><small>查看利润、换一个策略、再跑一局</small></div></li></ol>';
    if(mode==="leaderboard")content=leaderboardMarkup();
    if(mode==="share"&&run?.day===30)content=`<label class="share-label">发布前可编辑<textarea id="share-draft" rows="11">${safe(shareDraft())}</textarea></label>
      <div class="footer share-actions">${choice("copy-share",undefined,"复制复盘","primary")}
      <a href="https://www.zhihu.com/" target="_blank" rel="noopener noreferrer">打开知乎 ↗</a><span id="copy-status" role="status"></span></div>`;
    if(mode==="review"&&run){
      const f=run.funnel;
      content=`<div class="funnel">${[["发现",f.discovered],["访问",f.clicked],["加购",f.own_added_to_cart],["成交",f.own_units]].map(([label,n])=>`<div><strong>${fmt(n)}</strong><small>${label}</small></div>`).join("")}</div>
        <div class="note">利润为扣商品、履约、平台费和广告后的税前贡献。当前客群是教学设定，采纳 AI 建议前先核验当地数据或同条件对照。</div>
        <div class="footer">${status?.zhihu_configured?choice("evidence",undefined,evidenceLoading?"搜索中…":"查知乎经验","ghost",undefined,evidenceLoading?"disabled":""):""}</div>
        <div id="review-sources" aria-live="polite"></div>`;
    }
    el("dialog-content").innerHTML=`<div class="modal-head"><h2>${title}</h2>${choice("close",undefined,"关闭","quiet")}</div>${content}`;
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
    if(!leaderboard)return `<p class="micro">暂时无法读取排行榜。</p>${choice("leaderboard",undefined,"重试","ghost")}`;
    if(!leaderboard.length)return '<p class="micro">还没有玩家完成 30 天。</p>';
    return `<p class="micro">按 30 天模拟净利润排序${rankRequest?" · 正在更新":Date.now()-ranking.at>45000?" · 上次加载":""}</p><ol class="rank player-rank">${leaderboard.map((row,i)=>
      `<li><span>${i+1}</span><b>${safe(row.player)} <small>${fmt(row.orders)} 单</small></b><strong>${money(row.net_profit,2)}</strong></li>`).join("")}</ol>`;
  }
  function fetchRanking(force=false){
    if(rankRequest||(!force&&ranking&&Date.now()-ranking.at<45000))return rankRequest;
    const repaint=()=>{if(dialog.open&&dialog.dataset.mode==="leaderboard")openDialog("leaderboard");};
    rankSlow=false;
    const wait=setTimeout(()=>{rankSlow=true;repaint();},3000);
    rankRequest=api("/leaderboard").then(({entries})=>{
      if(!Array.isArray(entries))return;
      ranking={at:Date.now(),entries};
      try{localStorage.setItem(rankKey,JSON.stringify(ranking));}catch{}
    }).catch(()=>{}).finally(()=>{clearTimeout(wait);rankRequest=null;repaint();});
    return rankRequest;
  }
  function showLeaderboard(){
    void fetchRanking();openDialog("leaderboard");
  }
  function shareDraft(){
    const title=state.product?.title||"这个商品", crowd=persona()?.label||"本局目标客群";
    const rounds=coachResult?.rounds?.map(row=>
      `第 ${row.day} 天 · ${row.event}，我选择「${row.played.title}」。同状态重跑三天，「${row.suggested.title}」的模拟利润变化为 ${signed(row.delta)}。`);
    const choices=rounds??(run.decision_log??[]).map(row=>`第 ${row.day} 天 · ${row.event}，我选择「${row.choice}」。`);
    const comparison=outcome?.best?`\n同场对照 · ${outcome.best.note}，30 天模拟利润变化为 ${signed(outcome.best.delta)}。`:"";
    return [`在美国推广${title}，怎么验证这个营销策略？`,
      `我在 GoGlobal 做了 30 天教学模拟，目标客群是${crowd}，定价 ${money(state.price,2)}，主打「${state.wording||run?.selected_pitch||personas[state.pitch]?.pitch||"本局选定卖点"}」。`,
      `模拟结果 · ${fmt(run.funnel.own_units)} 单，模拟净利润 ${money(run.ledger.pretax_contribution,2)}，投放 ${money(run.ledger.promotion_usd,2)}。`,
      ...choices,comparison,
      `仍想请教 · ${coachResult?.experiment||"如果在美国实际小额测试，你会先验证卖点、客群还是预算？"} 哪些条件会改变这个判断？欢迎分享有对照或数据支持的经验。`,
      "以上为教学情境模拟。"].filter(Boolean).join("\n\n");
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
      const [server,deck]=await Promise.all([api("/status"),state.deck.length?state.deck:api("/products")]);
      status=server;state.deck=deck;
      if(state.product)await loadSegments(false);
      if(state.runId){
        try{run=await api(`/runs/${state.runId}`);}catch(error){
          if(![401,404].includes(error.status))throw error;
          state.runId=null;
        }
      }
      booted=true;$("#connection").textContent=status.engine+" · "+(status.deepseek_configured?"DeepSeek 可用":"引擎情景模式");
    }catch{problem="还没有连接上美国引擎。请重新连接。";}
    render();
  }
  function clicks(event){
    const button=event.target.closest("button[data-action]");
    if(!button||button.disabled)return;
    const {action,value}=button.dataset;
    if(action==="leaderboard"){void showLeaderboard();return;}
    if(action==="intro"){void enterGame();return;}
    if(action==="zhihu-login"){
      const message=el("intro-status");message.dataset.manual="yes";
      message.textContent=booted?"知乎登录暂时未开放，可匿名游玩。":"正在连接赛场，请稍后。";
      return;
    }
    if(["review","custom","share"].includes(action)){openDialog(action);return;}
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
          quoteVersion++;personas=[];select(product);
          updateShelf();
          panel.querySelector("[data-action=next]").disabled=false;score();save();
        }
        break;
      }
      case "go":void enter(Number(value));break;
      case "next":void enter(state.view+1);break;
      case "persona":state.persona=value;hoverPersona="";quote=null;quoteVersion++;
        save();score();break;
      case "pitch":
        state.pitch=Number(value);state.wording="";quote=null;quoteVersion++;
        for(const node of el("scene-pitch").querySelectorAll("[data-action=pitch]"))node.setAttribute("aria-pressed",String(node.dataset.value===value));
        el("pitch-wording").value="";el("pitch-wording").placeholder=personas[state.pitch].pitch;
        subjectScene();save();break;
      case "quote":void getQuote();break;
      case "accept-price":{
        const input=el("number-price");
        if(input&&quote){input.value=quote.recommended_price;input.dispatchEvent(new Event("input",{bubbles:true}));state.manual=false;save();}
        break;
      }
      case "tag":
        if(suppressTagClick)break;
        selectedTask=selectedTask===value?"":value;
        for(const node of el("scene-memo").querySelectorAll("[data-action=tag]"))node.setAttribute("aria-pressed",String(node.dataset.value===selectedTask));
        subjectScene();break;
      case "slot":if(selectedTask)placeTask(value,selectedTask);break;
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
  dialog.addEventListener("submit",event=>{
    if(event.target.id!=="product-form")return;
    event.preventDefault();
    const data=new FormData(event.target), category=data.get("category").trim();
    const title=data.get("title").trim()||category;
    if(!title){event.target.elements.title.focus();return;}
    const product={title,category:category||"general merchandise",description:data.get("description").trim(),
      unit_cost:data.get("unit_cost")===""?8:Number(data.get("unit_cost")),
      fulfillment:data.get("fulfillment")===""?3:Number(data.get("fulfillment")),geometry:conceptFor(title+" "+category)};
    quoteVersion++;personas=[];select(product);dialog.close();void enter(1);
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
      else el("price-slider").value=state.price??1;
      updatePrice();
      panel.querySelector('[data-action="next"]').disabled=!state.price||state.price<1||state.price>5000||!el("number-price").validity.valid;
      save();
    }
    if(input.id==="pitch-wording"){state.wording=input.value;quote=null;quoteVersion++;save();}
  });
  const group=el("scene-people");
  group.addEventListener("pointerover",event=>{
    const point=event.target.closest(".buyer-point");
    if(point&&!isMobilePointer()&&!point.contains(event.relatedTarget)){hoverPersona=point.dataset.value;subjectScene();}
  });
  group.addEventListener("pointerout",event=>{
    const point=event.target.closest(".buyer-point");
    if(point&&!point.contains(event.relatedTarget)){hoverPersona="";subjectScene();}
  });
  const memo=el("scene-memo");
  memo.addEventListener("dragstart",event=>{
    const item=event.target.closest(".task-tag");
    if(item){event.dataTransfer.setData("text/plain",item.dataset.value);event.dataTransfer.effectAllowed="copy";}
  });
  memo.addEventListener("dragover",event=>{if(event.target.closest(".drop-phase"))event.preventDefault();});
  memo.addEventListener("drop",event=>{
    const target=event.target.closest(".drop-phase");
    if(target){event.preventDefault();placeTask(target.dataset.slot,event.dataTransfer.getData("text/plain"));}
  });
  memo.addEventListener("pointerdown",event=>{
    const tag=event.target.closest(".task-tag");
    if(tag&&event.pointerType==="touch"){
      planDrag={id:event.pointerId,tag:tag.dataset.value,x:event.clientX,y:event.clientY};
      tag.setPointerCapture(event.pointerId);
    }
  });
  memo.addEventListener("pointerup",event=>{
    if(planDrag?.id!==event.pointerId)return;
    const target=document.elementFromPoint(event.clientX,event.clientY)?.closest(".drop-phase");
    if(target&&Math.hypot(event.clientX-planDrag.x,event.clientY-planDrag.y)>12){
      suppressTagClick=true;setTimeout(()=>suppressTagClick=false,0);
      placeTask(target.dataset.slot,planDrag.tag);
    }
    planDrag=null;
  });
  memo.addEventListener("pointercancel",()=>{planDrag=null;});
  if(fromFile)render();
  else{render();void boot();void fetchRanking();}
})();
