/* creading · 页面与交互 */
"use strict";

/* ================= 布局：侧栏收起与调宽 ================= */
const UI=Object.assign({nav:216,navC:false,outline:220,outlineC:false,notes:360,notesC:false,detail:300,detailC:false},SET.ui||{});
function applyUI(){
  const r=document.documentElement;
  r.style.setProperty("--side-w",(UI.navC?64:UI.nav)+"px");
  r.style.setProperty("--outline-w",(UI.outlineC?0:UI.outline)+"px");
  r.style.setProperty("--notes-w",(UI.notesC?0:UI.notes)+"px");
  r.style.setProperty("--detail-w",(UI.detailC?0:UI.detail)+"px");
  ["navC","outlineC","notesC","detailC"].forEach(k=>r.classList.toggle(k.replace("C","-c"),UI[k]));
  document.querySelectorAll("[data-toggle]").forEach(b=>b.setAttribute("aria-pressed",!UI[b.dataset.toggle]));
}
let uiT; function saveUI(){SET.ui=Object.assign({},UI);clearTimeout(uiT);uiT=setTimeout(()=>{uiT=0;saveSet();},300);}
addEventListener("pagehide",()=>{if(uiT){clearTimeout(uiT);uiT=0;saveSet();}});
function toggleUI(k){UI[k]=!UI[k];applyUI();saveUI();afterLayout();}
function afterLayout(){clearTimeout(afterLayout.t);afterLayout.t=setTimeout(()=>dispatchEvent(new Event("resize")),280);}
document.addEventListener("click",e=>{const b=e.target.closest("[data-toggle]");if(b){e.preventDefault();toggleUI(b.dataset.toggle);}});
document.addEventListener("pointerdown",e=>{
  const h=e.target.closest(".rz"); if(!h||e.button!==0) return; e.preventDefault();
  const k=h.dataset.k,dir=+h.dataset.dir,min=+h.dataset.min,max=+h.dataset.max,x0=e.clientX;
  if(UI[k+"C"]){UI[k+"C"]=false;}
  const w0=UI[k]; h.setPointerCapture(e.pointerId); document.body.classList.add("resizing");
  const mv=ev=>{UI[k]=Math.round(Math.max(min,Math.min(max,w0+dir*(ev.clientX-x0))));applyUI();};
  const up=()=>{h.removeEventListener("pointermove",mv);document.body.classList.remove("resizing");saveUI();afterLayout();};
  h.addEventListener("pointermove",mv); h.addEventListener("pointerup",up,{once:true}); h.addEventListener("pointercancel",up,{once:true});
});
document.addEventListener("keydown",e=>{const h=e.target.closest&&e.target.closest(".rz");if(!h)return;
  const d={ArrowLeft:-16,ArrowRight:16}[e.key];if(!d)return;e.preventDefault();const k=h.dataset.k;
  UI[k]=Math.max(+h.dataset.min,Math.min(+h.dataset.max,UI[k]+d*+h.dataset.dir));applyUI();saveUI();afterLayout();});
document.addEventListener("dblclick",e=>{const h=e.target.closest(".rz");if(h)toggleUI(h.dataset.k+"C");});
const rz=(k,dir,min,max,label)=>`<div class="rz" data-k="${k}" data-dir="${dir}" data-min="${min}" data-max="${max}" role="separator" aria-orientation="vertical" aria-label="${label}（拖动调宽，双击收起）" tabindex="0" title="拖动调整宽度，双击收起"></div>`;
const fmtDate=ts=>{const d=new Date(ts);return `${d.getMonth()+1}-${d.getDate()}`;};

/* ================= 视图：检索 ================= */
let sState={q:"",tag:"全部",sort:"rel",shelfOnly:false,src:"local",osort:SET.osort||"rel",yr:SET.yr||"all",yFrom:"",yTo:"",mode:"all",entity:null};
const PH={all:"标题、摘要、关键词中的任意词",title:"论文标题（可以只写一部分）",author:"作者姓名，例如 David Card",topic:"研究主题（英文效果更好），例如 minimum wage",journal:"期刊名，例如 American Economic Review",doi:"DOI，例如 10.1257/aer.91.5.1369"};
const YRS=[["all","不限年份"],["1","近 1 年"],["3","近 3 年"],["5","近 5 年"],["10","近 10 年"],["custom","自定义…"]];
function yearRange(){const y=new Date().getFullYear();if(sState.yr==="custom")return {from:+sState.yFrom||null,to:+sState.yTo||null};if(sState.yr==="all")return {from:null,to:null};return {from:y-(+sState.yr)+1,to:y};}
function yearCtl(){return `<label class="sr" for="f-yr">年份</label><select id="f-yr">${YRS.map(([v,l])=>`<option value="${v}" ${sState.yr===v?"selected":""}>${l}</option>`).join("")}</select>${sState.yr==="custom"?`<span class="yrange"><input id="y-from" inputmode="numeric" maxlength="4" placeholder="起" value="${esc(sState.yFrom)}" aria-label="起始年份">–<input id="y-to" inputmode="numeric" maxlength="4" placeholder="止" value="${esc(sState.yTo)}" aria-label="截止年份"></span>`:""}`;}
function bindYear(after){$("#f-yr").onchange=e=>{sState.yr=e.target.value;SET.yr=sState.yr;saveSet();viewSearch();};const f=$("#y-from"),t=$("#y-to");if(f){const go=()=>{sState.yFrom=f.value.trim();sState.yTo=t.value.trim();after();};f.onchange=go;t.onchange=go;}}
function viewSearch(q){
  if(q!==undefined) sState.q=q;
  const tags=["全部",...new Set(ALL().filter(p=>!p.oa||inShelf(p.id)).flatMap(p=>p.tags||[]))].slice(0,18);
  $("#view").innerHTML=`
  <div class="search-head">
    <div><h1 class="h1">检索文献</h1><p class="sub">搜索本地知识库，或在线检索 OpenAlex、Crossref、Semantic Scholar、Europe PMC、arXiv 并一键导入。</p></div>
    <div class="seg" id="srcseg" role="group" aria-label="检索范围">
      <button data-src="local" aria-pressed="${sState.src==="local"}">${icon("shelf")}本地知识库</button>
      <button data-src="online" aria-pressed="${sState.src==="online"}">${icon("globe")}在线数据库</button>
    </div>
    <div class="smode" role="radiogroup" aria-label="搜索范围"><span class="small-m">搜索范围</span>${Object.entries(MODES).filter(([k])=>sState.src==="local"?k!=="doi":(SOURCES[SET.srcs]||SOURCES.openalex).modes.includes(k)).map(([k,l])=>`<button class="mchip" data-mode="${k}" role="radio" aria-checked="${sState.mode===k}">${l}</button>`).join("")}</div>
    <form class="bigq" id="bigq" role="search">
      ${icon("search")}<label class="sr" for="bigq-in">检索</label>
      <input id="bigq-in" value="${esc(sState.q)}" placeholder="${PH[sState.mode]||PH.all}" autocomplete="off">
      <button class="btn primary" type="submit">检索</button>
    </form>
    ${sState.src==="local"?`<div class="filters" id="filters">
      ${tags.map(t=>`<button class="chip" data-tag="${esc(t)}" aria-pressed="${sState.tag===t}">${esc(t)}</button>`).join("")}
      <span class="sep"></span>
      <button class="chip" id="f-shelf" aria-pressed="${sState.shelfOnly}">只看书架</button>
      <label class="sr" for="f-sort">排序</label>
      <select id="f-sort">${[["rel","按相关度"],["ai","按 AI 评分"],["core","按核心度"],["cites","按引用数"],["new","最新发表"],["old","最早发表"]].map(([v,l])=>`<option value="${v}" ${sState.sort===v?"selected":""}>${l}</option>`).join("")}</select>${yearCtl()}</div>`
    :`<div class="filters" id="srcchips" role="radiogroup" aria-label="数据源">${Object.entries(SOURCES).map(([k,v])=>`<button class="chip" data-s="${k}" role="radio" aria-pressed="${SET.srcs===k}" title="${esc(v.desc)}">${v.name}${k==="arxiv"&&!SET.proxy?"（需代理）":""}</button>`).join("")}
        <span class="sep"></span><label class="sr" for="o-sort">排序</label><select id="o-sort">${(SOURCES[SET.srcs]||SOURCES.openalex).sorts.map(k=>`<option value="${k}" ${sState.osort===k?"selected":""}>${k==="rel"?"按相关度":"按"+SORTS[k]}</option>`).join("")}</select>${yearCtl()}
        <span class="sep"></span><button class="chip" id="econ" aria-pressed="${SET.econ}" title="OpenAlex 和 Semantic Scholar 只返回${fieldName()}领域">只看${fieldName()}</button><a class="chip ghost-chip" href="#/sources">更多资源 →</a></div>
      <p class="hint">${esc(SOURCES[SET.srcs]?.desc||"")}。${SET.srcs==="openalex"&&!(SET.oaKey||SET.proxy)?`未填写 OpenAlex Key 时额度很少，失败会自动改用 Crossref。<a href="#/settings">去设置填写（免费）</a>`:""}</p>`}
  </div>
  <div class="s-grid">
    <section aria-label="检索结果"><div class="result-meta" id="rmeta"></div><div class="results" id="results"></div></section>
    <aside>${recoBlock()}${recentBlock()}</aside>
  </div>`;
  $("#srcseg").onclick=e=>{const b=e.target.closest("[data-src]");if(b){sState.src=b.dataset.src;sState.entity=null;viewSearch();}};
  document.querySelector(".smode").onclick=e=>{const b=e.target.closest("[data-mode]");if(b){sState.mode=b.dataset.mode;sState.entity=null;viewSearch();$("#bigq-in").focus();}};
  $("#bigq").onsubmit=e=>{e.preventDefault();if($("#bigq-in").value!==sState.q)sState.entity=null;sState.q=$("#bigq-in").value;history.replaceState(null,"","#/search/"+encodeURIComponent(sState.q));viewSearch();};
  if(sState.src==="local"){
    $("#filters").onclick=e=>{const b=e.target.closest("[data-tag]");if(b){sState.tag=b.dataset.tag;viewSearch();}};
    $("#f-shelf").onclick=()=>{sState.shelfOnly=!sState.shelfOnly;viewSearch();};
    $("#f-sort").onchange=e=>{sState.sort=e.target.value;renderLocal(false);};bindYear(()=>renderLocal(false));
    renderLocal(!!sState.q);
  } else {
    $("#srcchips").onclick=e=>{const b=e.target.closest("[data-s]");if(b){SET.srcs=b.dataset.s;saveSet();sState.entity=null;if(!SOURCES[SET.srcs].modes.includes(sState.mode))sState.mode="all";viewSearch();}};
    $("#econ").onclick=()=>{SET.econ=!SET.econ;saveSet();viewSearch();};
    $("#o-sort").onchange=e=>{sState.osort=SET.osort=e.target.value;saveSet();renderOnline();};bindYear(()=>renderOnline());
    renderOnline();
  }
  bindReco();
}
function resultCard(p,q,online){
  const sh=SHELF[p.id],pr=pagerank(),sc=SCORES[p.id];
  return `<article class="card">
    <div class="callno mono">${[esc(callno(p)),venueYear(p)].filter(Boolean).join('<span class="dot"></span>')}${sh?`<span class="dot"></span><span class="status ${sh.st}" style="font-family:var(--font-ui)">${STLABEL[sh.st]}</span>`:""}</div>
    <h3>${online&&!sh?hi(p.title,q):`<a href="#/read/${esc(p.id)}">${hi(p.title,q)}</a>`}</h3>
    <div class="authors">${hi(p.authors,q)}</div>
    <p class="abstract">${hi(p.sum,q)}</p>
    <div class="cite"><b class="num">${fmt(p.cites)}</b><small>次引用</small>${sc?`<span class="mini-score" title="AI 评分：${esc(sc.verdict)}">AI ${sc.overall.toFixed(1)}</span>`:""}</div>${online?outLinks(p,true):""}
    <div class="row">
      <div class="tags">${online?`<span class="tag src">${esc(SOURCES[p.src||"openalex"]?.name||"")}</span>`:""}${(p.tags||[]).map(t=>`<span class="tag">${esc(t)}</span>`).join("")}${online?"":`<span class="tag" title="在本地引用网络中的 PageRank 排名">核心度 #${pr.rank[p.id]}</span>`}</div>
      ${dlBtn(p)}
      ${online&&!sh?`<button class="btn primary" data-import="${esc(p.id)}">${icon("plus")}导入书架</button>`
        :`<a class="btn" href="#/lineage/${esc(p.id)}">${icon("lineage")}脉络</a><a class="btn primary" href="#/read/${esc(p.id)}">${icon("book")}阅读</a>`}
    </div></article>`;
}
const skeleton=()=>[0,1,2].map(()=>`<div class="card"><div class="skel" style="width:40%;grid-column:1/-1"></div><div class="skel" style="width:80%;height:20px;margin-top:8px"></div><div class="skel" style="width:55%;margin-top:8px"></div><div class="skel" style="width:95%;margin-top:12px"></div></div>`).join("");
function renderLocal(withSkeleton){
  const box=$("#results"),meta=$("#rmeta");if(!box)return;
  const q=sState.q.trim().toLowerCase(),pr=pagerank();
  let list=ALL().filter(p=>{
    if(p.oa&&!inShelf(p.id)&&!q) return false;
    if(sState.tag!=="全部"&&!(p.tags||[]).includes(sState.tag)) return false;
    if(sState.shelfOnly&&!inShelf(p.id)) return false;
    const yrg=yearRange();if((yrg.from&&(p.year||0)<yrg.from)||(yrg.to&&(p.year||9999)>yrg.to)) return false;
    if(!q) return true;
    const hay=({title:[p.title],author:[p.authors],topic:[(p.tags||[]).join(" "),p.sum],journal:[p.venue]}[sState.mode]||[p.title,p.authors,p.arxiv,p.doi,p.venue,p.sum,(p.tags||[]).join(" ")]).join(" ").toLowerCase();
    return q.split(/\s+/).every(w=>hay.includes(w));
  });
  const s=sState.sort,rel=p=>(p.title.toLowerCase().includes(q)?3:0)+(inShelf(p.id)?1:0)+pr.score[p.id];
  list.sort((a,b)=>s==="new"?(b.year||0)-(a.year||0):s==="old"?(a.year||9999)-(b.year||9999):s==="cites"?(b.cites||0)-(a.cites||0):s==="core"?pr.score[b.id]-pr.score[a.id]:s==="ai"?(SCORES[b.id]?.overall??-1)-(SCORES[a.id]?.overall??-1):rel(b)-rel(a));
  const draw=()=>{
    meta.innerHTML=`<span class="num">${list.length} 篇结果${sState.q?`，关键词“${esc(sState.q)}”`:""}</span><span>本地知识库 · 示例数据的引用数为近似值</span>`;
    if(!list.length){box.innerHTML=`<div class="empty"><h4>本地没有匹配的论文</h4><p>试试在线数据库，找到后可直接导入书架。</p><button class="btn primary" id="go-online">${icon("globe")}在线检索“${esc(sState.q)}”</button>${outLinks({title:sState.q})}</div>`;
      $("#go-online").onclick=()=>{sState.src="online";viewSearch();};return;}
    box.innerHTML=list.map(p=>resultCard(p,sState.q,false)).join("");
  };
  if(withSkeleton){box.innerHTML=skeleton();setTimeout(draw,200);}else draw();
}
async function renderOnline(){
  const box=$("#results"),meta=$("#rmeta");let key=SET.srcs in SOURCES?SET.srcs:"openalex";
  if(!sState.q.trim()){meta.innerHTML="";box.innerHTML=`<div class="empty"><h4>在线检索 ${SOURCES[key].name}</h4><p>输入关键词后回车。结果可直接导入书架；有 DOI 的论文导入时会用 OpenAlex 补全引用关系。</p></div>`;return;}
  box.innerHTML=skeleton();meta.innerHTML=`<span>正在检索 ${SOURCES[key].name}…</span>`;
  const q=sState.q;let note="",res;const yrg=yearRange();
  const so=(SOURCES[key].sorts||[]).includes(sState.osort)?sState.osort:"rel";const md=(SOURCES[key].modes||["all"]).includes(sState.mode)?sState.mode:"all";const opt={sort:so,from:yrg.from,to:yrg.to,mode:md,entity:sState.entity};
  try{res=await SOURCES[key].search(q,opt);}
  catch(e){
    if(key==="openalex"){note=`OpenAlex 未成功（${e.message}），已改用 Crossref。`;key="crossref";
      try{res=await SOURCES.crossref.search(q,Object.assign({},opt,{mode:SOURCES.crossref.modes.includes(md)?md:"all",entity:null}));}catch(e2){res=null;note=e.message+"；Crossref 也未成功："+e2.message;}}
    else note=e.message;
  }
  if(!$("#results")||sState.q!==q) return;
  if(!res){meta.innerHTML="";box.innerHTML=`<div class="empty"><h4>在线检索没有成功</h4><p>${esc(note)}</p><div class="empty-acts"><a class="btn primary" href="#/settings">打开设置</a></div>${outLinks({title:q})}</div>`;return;}
  const list=res.list.filter(p=>p.title);if(res.note)note=(note?note+" ":"")+res.note;
  putCache(list.filter(p=>!inShelf(p.id)));
  meta.innerHTML=`<span class="num">${res.total!=null?`约 ${(+res.total).toLocaleString()} 篇，`:""}显示前 ${list.length} 篇 · ${md!=="all"?"按"+MODES[md]+"检索 · ":""}${so==="rel"?(md==="all"?"按相关度":"按引用数"):"按"+SORTS[so]}${yrg.from||yrg.to?` · ${yrg.from||"…"}–${yrg.to||"…"} 年`:""}</span><span>数据来源 ${SOURCES[key].name}${SET.econ&&md==="all"&&(key==="openalex"||key==="s2")?" · 仅"+fieldName():""}</span>`;
  const entKind={author:"作者",topic:"主题",journal:"期刊"}[md];
  const entHTML=res.entities&&res.entities.length?`<div class="ents"><span class="small-m">匹配到的${entKind}（点选切换）</span>${res.entities.map(x=>`<button class="ent" data-ent="${esc(x.id)}" aria-pressed="${x.id===res.entity}"><b>${esc(x.name)}</b>${x.sub?`<small>${esc(x.sub)}</small>`:""}<small class="mono">${x.count!=null?fmt(x.count)+" 篇":""}${x.cites!=null?" · "+fmt(x.cites)+" 引用":""}</small></button>`).join("")}</div>`:"";
  box.innerHTML=entHTML+(note?`<p class="src-note">${esc(note)}</p>`:"")+(list.length?list.map(p=>resultCard(p,q,true)).join(""):`<div class="empty"><h4>没有找到结果</h4><p>换个关键词或换一个数据源试试，英文关键词通常结果更多。</p>${outLinks({title:q})}</div>`);
  box.querySelectorAll("[data-ent]").forEach(b=>b.onclick=()=>{sState.entity=b.dataset.ent;renderOnline();});
  box.querySelectorAll("[data-import]").forEach(b=>b.onclick=async()=>{b.disabled=true;b.textContent="导入中…";const p=await importAny(P[b.dataset.import]);toast(`已导入：${p.title}`);renderOnline();});
}
function recoBlock(){
  const rs=recommend(3);if(!rs.length)return "";
  return `<div class="aside-block"><h2 class="section-label">为你推荐<a href="#/graph">在关系网中查看</a></h2><ul class="recent">${rs.map(({p,r})=>`
    <li><a href="#/lineage/${esc(p.id)}">${esc(p.title)}</a>
    <div class="why">${esc(r.why[0]||"")}${r.why.length>1?`；${esc(r.why[1])}`:""}</div>
    <div class="meta"><span class="mono small-m">${yr(p)} · ${fmt(p.cites)} 引用</span><button class="btn ghost sm" data-add="${esc(p.id)}">${icon("bookmark")}想看</button></div></li>`).join("")}</ul></div>`;
}
function bindReco(){document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{addToShelf(b.dataset.add);toast("已加入想看："+P[b.dataset.add].title);route();});}
function recentBlock(){
  const ids=Object.entries(SHELF).filter(([id,s])=>s.st==="reading"&&P[id]).map(([id])=>id).slice(0,4);if(!ids.length)return "";
  return `<div class="aside-block"><h2 class="section-label">继续阅读<a href="#/shelf">书架</a></h2><ul class="recent">${ids.map(id=>{const p=P[id],s=SHELF[id];return `
    <li><a href="#/read/${esc(id)}">${esc(p.title)}</a><div class="meta"><span class="mono small-m">${yr(p)} · ${NOTES.filter(n=>n.paper===id).length} 条笔记</span><span class="pgline"><span class="bar"><i style="width:${s.pg}%"></i></span><span class="num small-m">${s.pg}%</span></span></div></li>`}).join("")}</ul></div>`;
}

/* ================= 视图：书架（可视化 + 专题） ================= */
let shelfFilter="all",colFilter="all",shelfView=SET.shelfView||"spine",editCol=null;
function heatmap(){
  const weeks=16,end=new Date();end.setHours(0,0,0,0);const start=end.getTime()-(weeks*7-1)*DAY-((end.getDay()+6)%7)*0;
  const c={};[...NOTES,...IDEAS].forEach(x=>{if(!x.ts)return;const d=new Date(x.ts);d.setHours(0,0,0,0);c[d.getTime()]=(c[d.getTime()]||0)+1;});
  const first=new Date(end.getTime()-(weeks*7-1)*DAY);const pad=(first.getDay()+6)%7;const cells=[];
  for(let i=-pad;i<weeks*7;i++){const t=first.getTime()+i*DAY;const v=i<0?null:(c[t]||0);cells.push(v);}
  const total=Object.entries(c).filter(([t])=>+t>=first.getTime()).reduce((a,[,v])=>a+v,0);
  return `<div class="stat heat"><div class="stat-h"><span>阅读活动</span><b class="num">${total}</b><small>近 16 周的笔记与想法</small></div>
    <div class="hm" role="img" aria-label="近 16 周共 ${total} 条记录">${cells.map(v=>v===null?`<i class="pad"></i>`:`<i class="l${Math.min(4,v)}" title="${v} 条"></i>`).join("")}</div></div>`;
}
function decadeChart(ids){
  const c={};ids.forEach(id=>{const y=P[id].year;if(y){const d=Math.floor(y/10)*10;c[d]=(c[d]||0)+1;}});
  const ks=Object.keys(c).sort();if(!ks.length)return "";const mx=Math.max(...Object.values(c));
  return `<div class="stat dec"><div class="stat-h"><span>年代分布</span></div><div class="decs">${ks.map(k=>`<div class="dcol" title="${k} 年代：${c[k]} 篇"><span class="num">${c[k]}</span><i style="height:${Math.round(8+48*c[k]/mx)}px"></i><small>${String(k).slice(2)}s</small></div>`).join("")}</div></div>`;
}
function book(id,i){
  const p=P[id],s=SHELF[id],pr=pagerank(),sc=SCORES[id];
  const imp=sc?sc.overall/10:pr.score[id];const w=Math.round(70+30*Math.sqrt(imp));
  const keys=topicKeys(),ci=keys.indexOf((p.tags||[])[0]);const col=ci>=0&&ci<6?`var(--c${ci+1})`:"var(--faint)";
  const off=((id.length*7+i*13)%5-2)*4;
  return `<a class="book st-${s.st}" href="#/read/${esc(id)}" draggable="true" data-bk="${esc(id)}" style="--w:${w}%;--sc:${col};--pg:${s.pg};--off:${off}px" title="${esc(p.title)}">
    <span class="bk-t">${esc(p.title)}</span>
    <span class="bk-m"><span>${esc((p.authors||"").split(",")[0].split(" ").pop())} · ${yr(p)}</span><span class="bk-st">${STLABEL[s.st]}${s.st==="reading"?` ${s.pg}%`:""}</span>${sc?`<span class="bk-s num" title="AI 评分">${sc.overall.toFixed(1)}</span>`:""}</span>
    <span class="bk-pg"></span><button class="iconbtn bk-x" data-rm="${esc(id)}" title="移出书架" aria-label="把《${esc(shortTitle(p))}》移出书架">${icon("x")}</button></a>`;
}
function viewShelf(){
  const all=Object.keys(SHELF).filter(id=>P[id]);
  const ids=all.filter(id=>(shelfFilter==="all"||SHELF[id].st===shelfFilter)&&(colFilter==="all"||(SHELF[id].cols||[]).includes(colFilter))).sort((a,b)=>(P[a].year||0)-(P[b].year||0));
  const n=k=>all.filter(id=>k==="all"||SHELF[id].st===k).length;
  const cn=c=>all.filter(id=>(SHELF[id].cols||[]).includes(c)).length;
  const unscored=all.filter(id=>!SCORES[id]).length;
  const groups=colFilter==="all"?[...COLS.map(c=>({name:c.name,ids:ids.filter(id=>(SHELF[id].cols||[]).includes(c.id))})),{name:"未归入专题",ids:ids.filter(id=>!(SHELF[id].cols||[]).length)}].filter(g=>g.ids.length):[{name:(COLS.find(c=>c.id===colFilter)||{}).name,ids}];
  $("#view").innerHTML=`
  <div class="toolbar"><div><h1 class="h1">书架</h1><p class="sub">每个专题是一摞书。书越长越重要（有 AI 评分时按评分，否则按引用网络核心度），书脊颜色表示学科，底部细线表示阅读进度。</p></div>
    <div class="tb-acts"><button class="btn" id="add-open">${icon("plus")}添加文献</button><button class="btn" data-expand>${icon("compass")}AI 补充书目</button>${all.length?`<button class="btn" id="organize">${icon("shelf")}自动整理专题</button>`:""}${all.some(k=>SHELF[k].pg||SHELF[k].st!=="todo")?`<button class="btn" id="clearall">${icon("x")}清空阅读进度</button>`:""}${unscored?`<button class="btn" id="batch">${icon("gauge")}AI 评分（${unscored} 篇未评）</button>`:""}
    <div class="seg" id="vseg"><button data-v="spine" aria-pressed="${shelfView==="spine"}">书堆</button><button data-v="table" aria-pressed="${shelfView==="table"}">表格</button></div></div></div>
  <div class="kpis">
    <div class="stat"><div class="stat-h"><span>收藏</span><b class="num">${all.length}</b><small>篇论文</small></div>
      <div class="stack">${["done","reading","todo"].map(k=>`<i class="st-${k}" style="flex:${n(k)||0.0001}" title="${STLABEL[k]} ${n(k)}"></i>`).join("")}</div>
      <div class="stack-l">${["done","reading","todo"].map(k=>`<span><i class="st-${k}"></i>${STLABEL[k]} ${n(k)}</span>`).join("")}</div></div>
    <div class="stat"><div class="stat-h"><span>笔记 · 想法</span><b class="num">${NOTES.length}<em> · ${IDEAS.length}</em></b><small>条记录</small></div>
      <div class="mini-list">${Object.entries(NOTES.reduce((a,x)=>(a[x.paper]=(a[x.paper]||0)+1,a),{})).filter(([k])=>P[k]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>`<a href="#/notes/${esc(k)}"><span>${esc(shortTitle(P[k]))}</span><b class="num">${v}</b></a>`).join("")}</div></div>
    ${decadeChart(all)}${heatmap()}
  </div>
  <div class="addbox" id="addbox" hidden>
    <form id="add-id"><label for="add-in">通过 DOI、arXiv 编号或 OpenAlex ID 导入</label>
      <div class="addrow"><input id="add-in" placeholder="例如 10.2307/1879431 或 2005.14165"><button class="btn primary" type="submit">导入</button></div>
      <p class="hint" id="add-msg">会从 OpenAlex 补全标题、作者、摘要、引用关系和开放获取 PDF 链接。</p></form>
    <div class="drop" id="drop"><input type="file" id="add-file" accept="application/pdf" hidden>
      ${icon("up")}<div><b>导入本地 PDF</b><span>拖入文件或<button class="linkbtn" id="pick">选择文件</button>。PDF 保存在本浏览器的 IndexedDB 中，可在设置里管理</span></div></div>
  </div>
  <div class="shelf-grid">
    <nav class="facet" id="colnav" aria-label="专题"><h2 class="section-label">专题</h2>
      <button data-c="all" aria-pressed="${colFilter==="all"}"><span>全部论文</span><span class="num">${all.length}</span></button>
      ${COLS.map(c=>editCol===c.id?`<form class="newcol" data-rename="${c.id}"><input value="${esc(c.name)}" aria-label="重命名专题" autofocus></form>`
        :`<div class="colitem"><button data-c="${c.id}" aria-pressed="${colFilter===c.id}"><span>${esc(c.name)}</span><span class="num">${cn(c.id)}</span></button><span class="colacts"><button class="iconbtn" data-pick="${c.id}" title="从书架挑选文章" aria-label="向专题 ${esc(c.name)} 添加文章">${icon("plus")}</button><button class="iconbtn" data-ren="${c.id}" title="重命名" aria-label="重命名专题 ${esc(c.name)}">${icon("pen")}</button><button class="iconbtn" data-delc="${c.id}" title="删除专题" aria-label="删除专题 ${esc(c.name)}">${icon("x")}</button></span></div>`).join("")}
      <form id="newcol" class="newcol"><label class="sr" for="newcol-in">新建专题</label><input id="newcol-in" placeholder="+ 新建专题"></form>
      <p class="hint small-m">把书拖到专题名上即可归入；悬停专题可挑选文章、重命名或删除。删除专题不会删除论文。</p>
    </nav>
    <div>${colFilter!=="all"&&COLS.some(c=>c.id===colFilter)?`<div class="colbar"><b>${esc(COLS.find(c=>c.id===colFilter).name)}</b><span class="small-m">${ids.length} 篇</span><span class="grow"></span><button class="btn sm primary" data-pick="${colFilter}">${icon("plus")}从书架挑选文章</button></div>`:""}
      ${!ids.length?(colFilter!=="all"&&all.length?`<div class="table-wrap"><div class="empty"><h4>这个专题还是空的</h4><p>点上面的“从书架挑选文章”，把书架上已有的论文放进来；也可以把书直接拖到左侧专题名上。</p></div></div>`:`<div class="table-wrap"><div class="empty"><h4>这一栏还是空的</h4><p>点右上角“添加文献”，或在检索结果里导入。</p></div></div>`):
      shelfView==="spine"?`<div class="spine-legend">${topicKeys().slice(0,6).map((t,i)=>`<span><i style="background:var(--c${i+1})"></i>${esc(t)}</span>`).join("")}</div><div class="stacks">${groups.map(g=>`<section class="stack-col"><h3>${esc(g.name)} <span class="num">${g.ids.length} 本</span></h3><div class="pile">${g.ids.slice().sort((a,b)=>(P[b].year||0)-(P[a].year||0)).map(book).join("")}</div><div class="plank"></div></section>`).join("")}</div>`
      :`<div class="table-wrap"><table><thead><tr><th>论文</th><th>年份</th><th>状态</th><th>进度</th><th>专题</th><th class="r">AI 评分</th><th class="r">核心度</th><th class="r">引用</th><th>PDF</th><th><span class="sr">操作</span></th></tr></thead><tbody>
      ${ids.map(id=>{const p=P[id],s=SHELF[id],sc=SCORES[id];return `<tr data-id="${esc(id)}">
        <td class="t">${esc(p.title)}<small>${esc((p.authors||"").split(",")[0])}${(p.authors||"").includes(",")?" 等":""} · ${esc(p.venue||"")}</small></td>
        <td class="mono">${yr(p)}</td>
        <td><select class="stsel" data-st="${esc(id)}" aria-label="阅读状态">${Object.entries(STLABEL).map(([k,l])=>`<option value="${k}" ${s.st===k?"selected":""}>${l}</option>`).join("")}</select></td>
        <td><span class="pgline"><span class="bar"><i style="width:${s.pg}%"></i></span><span class="num small-m">${s.pg}%</span></span></td>
        <td class="colcell">${(s.cols||[]).map(c=>COLS.find(x=>x.id===c)).filter(Boolean).map(c=>`<span class="tag">${esc(c.name)}</span>`).join("")}
          <select class="colsel" data-col="${esc(id)}" aria-label="加入或移出专题"><option value="">＋</option>${COLS.map(c=>`<option value="${c.id}">${(s.cols||[]).includes(c.id)?"✓ ":""}${esc(c.name)}</option>`).join("")}</select></td>
        <td class="r">${sc?`<span class="mini-score p-${sc.priority}" title="${esc(sc.verdict)}">${sc.overall.toFixed(1)}</span>`:`<span class="muted-s">—</span>`}</td>
        <td class="r mono">#${pagerank().rank[id]}</td>
        <td class="r mono">${fmt(p.cites)}</td>
        <td>${s.dl?`<span class="ok-s">已保存</span>`:dlBtn(p,"下载")}</td>
        <td class="r"><span class="rowact"><a class="btn ghost" href="#/lineage/${esc(id)}" title="查看脉络">${icon("lineage")}</a><button class="btn ghost" data-rm="${esc(id)}" title="移出书架">移出</button></span></td></tr>`}).join("")}</tbody></table></div>`}
    </div>
  </div>`;
  const v=$("#view");
  $("#vseg").onclick=e=>{const b=e.target.closest("[data-v]");if(b){shelfView=SET.shelfView=b.dataset.v;saveSet();viewShelf();}};
  $("#colnav").onclick=e=>{
    const r=e.target.closest("[data-ren]"),d=e.target.closest("[data-delc]"),b=e.target.closest("[data-c]");
    if(r){editCol=r.dataset.ren;viewShelf();const i=v.querySelector("[data-rename] input");i.focus();i.select();return;}
    if(d){const c=COLS.find(x=>x.id===d.dataset.delc),idx=COLS.indexOf(c),had=Object.keys(SHELF).filter(k=>(SHELF[k].cols||[]).includes(c.id));
      COLS.splice(idx,1);had.forEach(k=>SHELF[k].cols=SHELF[k].cols.filter(x=>x!==c.id));store.set("cols",COLS);saveShelf();if(colFilter===c.id)colFilter="all";viewShelf();
      toastUndo(`已删除专题“${c.name}”`,()=>{COLS.splice(idx,0,c);had.forEach(k=>SHELF[k].cols.push(c.id));store.set("cols",COLS);saveShelf();viewShelf();});return;}
    if(b){colFilter=b.dataset.c;viewShelf();}
  };
  v.querySelectorAll("[data-pick]").forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();pickDialog(b.dataset.pick);});
  // 拖书到专题
  v.querySelectorAll("[data-bk]").forEach(bk=>bk.ondragstart=e=>{e.dataTransfer.setData("text/x-creading",bk.dataset.bk);e.dataTransfer.effectAllowed="copy";document.body.classList.add("dragbook");});
  v.addEventListener("dragend",()=>document.body.classList.remove("dragbook"));
  v.querySelectorAll("#colnav [data-c]").forEach(t=>{if(t.dataset.c==="all")return;
    t.ondragover=e=>{if(e.dataTransfer.types.includes("text/x-creading")){e.preventDefault();t.classList.add("drop-on");}};
    t.ondragleave=()=>t.classList.remove("drop-on");
    t.ondrop=e=>{e.preventDefault();t.classList.remove("drop-on");document.body.classList.remove("dragbook");const id=e.dataTransfer.getData("text/x-creading");if(!SHELF[id])return;
      const cs=SHELF[id].cols=SHELF[id].cols||[],c=COLS.find(x=>x.id===t.dataset.c);if(cs.includes(c.id)){toast(`已经在“${c.name}”里了`);return;}
      cs.push(c.id);saveShelf();viewShelf();toastUndo(`已把《${shortTitle(P[id])}》放进“${c.name}”`,()=>{SHELF[id].cols=SHELF[id].cols.filter(x=>x!==c.id);saveShelf();viewShelf();});};});
  const rf=v.querySelector("[data-rename]");if(rf){const done=()=>{const c=COLS.find(x=>x.id===rf.dataset.rename);const val=rf.querySelector("input").value.trim();if(c&&val)c.name=val;store.set("cols",COLS);editCol=null;viewShelf();};
    rf.onsubmit=e=>{e.preventDefault();done();};rf.querySelector("input").onblur=done;rf.querySelector("input").onkeydown=e=>{if(e.key==="Escape"){editCol=null;viewShelf();}};}
  $("#newcol").onsubmit=e=>{e.preventDefault();const val=$("#newcol-in").value.trim();if(!val)return;const c={id:"c"+Date.now().toString(36),name:val};COLS.push(c);store.set("cols",COLS);colFilter=c.id;viewShelf();};
  if($("#organize"))$("#organize").onclick=organizeDialog;
  $("#add-open").onclick=()=>{const b=$("#addbox");b.hidden=!b.hidden;if(!b.hidden)$("#add-in").focus();};
  if($("#batch")) $("#batch").onclick=async e=>{if(!aiReady()){location.hash="#/settings";return;}const b=e.currentTarget;const list=all.filter(id=>!SCORES[id]);b.disabled=true;
    for(let i=0;i<list.length;i++){b.textContent=`评分中 ${i+1}/${list.length}…`;try{await scorePaper(list[i]);}catch(err){toast(err.message);break;}}
    if(location.hash.startsWith("#/shelf"))viewShelf();};
  $("#add-id").onsubmit=async e=>{e.preventDefault();const msg=$("#add-msg");msg.textContent="正在从 OpenAlex 获取…";
    try{const p=await importById($("#add-in").value);toast("已导入："+p.title);viewShelf();}catch(err){msg.textContent=err.message;msg.classList.add("err");}};
  const fileIn=$("#add-file");$("#pick").onclick=()=>fileIn.click();
  const doFile=async f=>{try{const id=await importLocalPdf(f);location.hash="#/read/"+id;}catch(err){toast(err.message)}};
  fileIn.onchange=()=>doFile(fileIn.files[0]);
  const drop=$("#drop");drop.ondragover=e=>{e.preventDefault();drop.classList.add("over")};drop.ondragleave=()=>drop.classList.remove("over");
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove("over");doFile(e.dataTransfer.files[0]);};
  v.querySelectorAll(".stsel").forEach(s=>{s.onclick=e=>e.stopPropagation();s.onchange=()=>{SHELF[s.dataset.st].st=s.value;if(s.value==="done")SHELF[s.dataset.st].pg=100;saveShelf();viewShelf();}});
  v.querySelectorAll(".colsel").forEach(s=>{s.onclick=e=>e.stopPropagation();s.onchange=()=>{if(!s.value)return;const c=SHELF[s.dataset.col].cols=SHELF[s.dataset.col].cols||[];const i=c.indexOf(s.value);i<0?c.push(s.value):c.splice(i,1);saveShelf();viewShelf();}});
  if($("#clearall"))$("#clearall").onclick=()=>{const ids=all.filter(k=>SHELF[k].pg||SHELF[k].st!=="todo");
    openModal(`<h2 id="mtitle">清空阅读进度</h2><p>会把书架上 ${ids.length} 篇论文的进度归零、状态改回“想读”，并忘记上次读到的位置。笔记、高亮和 PDF 都不受影响，清空后 5 秒内可以撤销。</p><div class="field-row" style="justify-content:flex-end"><button class="btn" id="cp-no">取消</button><button class="btn primary" id="cp-yes">清空</button></div>`);
    $("#cp-no").onclick=closeModal;$("#cp-yes").onclick=()=>{closeModal();clearProgress(ids);};};
  v.querySelectorAll("[data-del]").forEach(b=>b.onclick=e=>{e.stopPropagation();const id=b.dataset.del,keep=SHELF[id];delete SHELF[id];saveShelf();PR=null;viewShelf();toastUndo("已移出书架",()=>{SHELF[id]=keep;saveShelf();viewShelf();});});
  v.querySelectorAll("tbody tr").forEach(tr=>tr.onclick=e=>{if(!e.target.closest("a,button,select"))location.hash="#/read/"+tr.dataset.id;});
}
/* 从书架挑选文章放进专题（也可在这里移出） */
function pickDialog(cid){
  const c=COLS.find(x=>x.id===cid);if(!c)return;
  const all=Object.keys(SHELF).filter(id=>P[id]).sort((a,b)=>(P[b].year||0)-(P[a].year||0));
  if(!all.length){toast("书架上还没有论文，先去检索或添加文献");return;}
  const sel=new Set(all.filter(id=>(SHELF[id].cols||[]).includes(cid)));const before=new Set(sel);
  openModal(`<h2 id="mtitle">往“${esc(c.name)}”里放文章</h2>
    <div class="pick-tools"><input id="pk-q" type="search" placeholder="按标题、作者、年份筛选" aria-label="筛选"><label class="chk"><input type="checkbox" id="pk-free"> 只看未归入专题的</label></div>
    <ul class="pick-list" id="pk-list">${all.map(id=>{const p=P[id],others=(SHELF[id].cols||[]).filter(x=>x!==cid).map(x=>COLS.find(y=>y.id===x)?.name).filter(Boolean);
      return `<li data-id="${esc(id)}" data-free="${(SHELF[id].cols||[]).length?0:1}" data-k="${esc((p.title+" "+(p.authors||"")+" "+yr(p)).toLowerCase())}"><label><input type="checkbox" value="${esc(id)}" ${sel.has(id)?"checked":""}><span class="pk-t">${esc(p.title)}<small>${esc((p.authors||"").split(",")[0])} · ${yr(p)}${others.length?` · 已在：${esc(others.join("、"))}`:""}</small></span></label></li>`;}).join("")}</ul>
    <div class="field-row" style="justify-content:space-between;align-items:center"><span class="small-m" id="pk-n"></span><span><button class="btn" id="pk-no">取消</button> <button class="btn primary" id="pk-ok">保存</button></span></div>`);
  const cnt=()=>{const add=[...sel].filter(x=>!before.has(x)).length,rm=[...before].filter(x=>!sel.has(x)).length;$("#pk-n").textContent=`已选 ${sel.size} 篇${add?`，新加入 ${add}`:""}${rm?`，移出 ${rm}`:""}`;};cnt();
  $("#pk-list").onchange=e=>{const b=e.target;if(b.type!=="checkbox")return;b.checked?sel.add(b.value):sel.delete(b.value);cnt();};
  const filt=()=>{const q=$("#pk-q").value.trim().toLowerCase(),free=$("#pk-free").checked;$("#pk-list").querySelectorAll("li").forEach(li=>li.hidden=!!(q&&!li.dataset.k.includes(q))||free&&li.dataset.free!=="1"&&!sel.has(li.dataset.id));};
  $("#pk-q").oninput=filt;$("#pk-free").onchange=filt;$("#pk-q").focus();
  $("#pk-no").onclick=closeModal;
  $("#pk-ok").onclick=()=>{const snap=JSON.stringify(Object.fromEntries(all.map(id=>[id,SHELF[id].cols||[]])));
    all.forEach(id=>{const cs=(SHELF[id].cols||[]).filter(x=>x!==cid);if(sel.has(id))cs.push(cid);SHELF[id].cols=cs;});saveShelf();closeModal();colFilter=cid;viewShelf();
    toastUndo(`“${c.name}”现在有 ${sel.size} 篇`,()=>{const o=JSON.parse(snap);Object.entries(o).forEach(([k,cs])=>{if(SHELF[k])SHELF[k].cols=cs;});saveShelf();viewShelf();});};
}
function toastUndo(msg,undo){const t=$("#toast");t.innerHTML=`${esc(msg)} <button class="linkbtn" id="undo">撤销</button>`;t.classList.add("on");clearTimeout(toastT);
  $("#undo").onclick=()=>{undo();t.classList.remove("on")};toastT=setTimeout(()=>t.classList.remove("on"),5000);}

/* ================= 视图：阅览 ================= */
let curPaper=SET.lastRead&&P[SET.lastRead]?SET.lastRead:null,pendingQuote=null;
const aiHist={};let aiCtrl=null;
function paperContext(id){
  const p=P[id],page=$("#page");let text=page?page.innerText:"";text=text.replace(/\n{3,}/g,"\n\n").slice(0,14000);
  const up=(p.refs||[]).filter(x=>P[x]).map(x=>`《${P[x].title}》(${yr(P[x])})`).slice(0,12).join("；");
  const down=citers(id).map(x=>`《${P[x].title}》(${yr(P[x])})`).slice(0,12).join("；");
  return `你是一位耐心、严谨的${fieldName()}论文阅读助教。用中文回答；先给一句话结论，再分点解释；遇到模型和公式要说明每个变量的经济含义，必要时给出直觉和现实例子；数学公式一律用 LaTeX：行内写成 $…$，独立公式写成 $$…$$，不要用代码块包公式，也不要用 Unicode 拼凑上下标；可以联系相关文献，但不要编造引用或数据，论文中没有的内容要明确说“原文未提及”。${p.mine?"这是读者自己写的文章，回答时可以指出论证漏洞并给出修改建议。":""}

【论文】${p.title}
【作者】${p.authors}
【发表】${p.venue||""} ${p.year||""}
【摘要】${p.sum}
【它引用的（上游）】${up||"未知"}
【引用它的（下游）】${down||"未知"}
【当前页面文本（可能不完整）】
${text}`;
}
let TABS=(SET.tabs||[]).filter(k=>P[k]);
function closeTab(id){const i=TABS.indexOf(id);if(i<0)return;TABS.splice(i,1);SET.tabs=TABS;saveSet();
  if(curPaper===id&&location.hash.startsWith("#/read/")){const nx=TABS[Math.min(i,TABS.length-1)];location.hash=nx?"#/read/"+nx:"#/read";}
  else if(location.hash.startsWith("#/read"))route();}
async function viewRead(id){
  const p=P[id];if(!p)return notFound();
  curPaper=id;SET.lastRead=id;
  if(!TABS.includes(id)){TABS.push(id);if(TABS.length>8)TABS.shift();}SET.tabs=TABS;saveSet();
  if(!SHELF[id])addToShelf(id,"reading");
  SHELF[id].at=Date.now();if(SHELF[id].st==="todo")SHELF[id].st="reading";saveShelf();
  const body=BODY[id];
  $("#view").innerHTML=`
  <div class="reader">
    <nav class="r-outline" aria-label="章节目录">${rz("outline",1,160,380,"目录栏宽度")}
      <div class="r-scroll">
      <h4>目录</h4>
      <ol id="outline">${body?body.outline.map(([a,t,l])=>`<li><a href="#" data-sec="${a}" class="${l?"lvl2":""}">${t}</a></li>`).join(""):`<li class="muted-s">导入 PDF 后显示页码目录</li>`}</ol>
      <h4 class="mt">AI 重要性评分</h4><div id="scorebox">${scoreBlock(id)}</div>
      <h4 class="mt">本文信息</h4>
      <div class="meta-s"><div class="mono">${esc(callno(p))}</div>${esc(p.venue||"")}<br>引用 <span class="num">${fmt(p.cites)}</span> · 核心度 #${pagerank().rank[id]}<br>上游 ${(p.refs||[]).filter(x=>P[x]).length} · 下游 ${citers(id).length}</div>
      <h4 class="mt">其他来源</h4>${outLinks(p)}
      ${COLS.length&&SHELF[id]?`<h4 class="mt">专题</h4><div class="rcols">${COLS.map(c=>`<button class="mchip" data-rcol="${c.id}" aria-pressed="${(SHELF[id].cols||[]).includes(c.id)}">${esc(c.name)}</button>`).join("")}</div>`:""}
      <h4 class="mt">阅读进度</h4><div class="meta-s" id="progbox">${progLine(id)}</div>
      <p class="mt"><button class="linkbtn danger" data-rm="${esc(id)}">移出书架</button></p>
      </div>
    </nav>
    <div class="r-stage" id="stage">
      <div class="r-bar">
        <button class="btn ghost icon-only" data-toggle="outlineC" title="收起/展开目录栏" aria-label="收起或展开目录栏">${icon("panel-l")}</button>
        <div class="rtabs" role="tablist" aria-label="打开的论文">${TABS.map(k=>`<div class="rtab${k===id?" on":""}" role="tab" aria-selected="${k===id}"><a href="#/read/${esc(k)}" title="${esc(P[k].title)}">${esc(shortTitle(P[k]))}</a><button class="iconbtn" data-close="${esc(k)}" aria-label="关闭 ${esc(shortTitle(P[k]))}" title="关闭">${icon("x")}</button></div>`).join("")}
          <a class="rtab add" href="#/read" title="回到阅览台" aria-label="回到阅览台">${icon("plus")}</a></div>
        <label class="btn ghost icon-only" title="导入本地 PDF 到这篇论文" aria-label="导入本地 PDF">${icon("up")}<input type="file" id="pdf-in" accept="application/pdf" hidden></label>
        <a class="btn ghost icon-only" href="#/lineage/${esc(id)}" title="查看知识脉络" aria-label="查看知识脉络">${icon("lineage")}</a>
        ${dlBtn(p,"")}
        <button class="btn ghost icon-only hide-m" data-toggle="notesC" title="收起/展开右侧栏" aria-label="收起或展开右侧栏">${icon("panel")}</button>
        <button class="btn notes-toggle" id="ntog">${icon("panel")}笔记</button>
      </div>
      <article class="page" id="page">
        <h1 class="p-title">${esc(p.title)}</h1>
        <div class="p-auth">${esc(p.authors)}<br><span class="mono">${venueYear(p)}</span></div>
        ${body?body.html:`<p class="abs"><b>摘要。</b>${esc(p.sum)}</p><div id="pdfslot">${pdfUrl(p)||p.doi?`<div class="online-box"><b>${pdfUrl(p)?"这篇论文有开放获取全文":"在线查找全文"}</b><p class="hint">${pdfUrl(p)?"可以不下载，直接在这里阅读，划词翻译、高亮和提问照常可用。":"会依次查找 OpenAlex、Unpaywall、Semantic Scholar 等来源里的免费版本（预印本、作者主页、机构仓储）。"}</p>
          ${p.arxiv?`<div class="field-row"><button class="btn primary" id="readarxiv">${icon("book")}阅读 arXiv 官方网页版</button><span class="hint">结构和公式最准确，需要代理</span></div>`:""}<div class="field-row"><button class="btn ${p.arxiv?"":"primary"}" id="readonline">${icon("book")}在线阅读 PDF</button><label class="wz-check small"><input type="checkbox" id="savecopy"> 同时保存到本地</label><a class="linkbtn" href="${esc(pdfUrl(p)||absUrl(p))}" target="_blank" rel="noopener">在新标签页打开原文</a></div><p class="hint" id="onlinemsg"></p></div>`
        :`<p class="note-pdf">这篇论文没有找到开放获取全文。点上方“导入 PDF”选择你已有的文件，就能在这里阅读、划词翻译和批注；也可以用右侧“其他来源”去知网、Google 学术等处查找。</p>`}</div>`}
      </article>
    </div>
    <aside class="r-notes" id="rnotes" aria-label="笔记、想法、AI 助读与上下游">${rz("notes",-1,260,620,"右侧栏宽度")}
      <div class="tabs" role="tablist">
        <button role="tab" aria-selected="true" data-tab="notes">笔记 <span class="num" id="ncount"></span></button>
        <button role="tab" aria-selected="false" data-tab="ideas">想法 <span class="num" id="icount"></span></button>
        <button role="tab" aria-selected="false" data-tab="ai">AI 助读</button>
        <button role="tab" aria-selected="false" data-tab="refs">上下游</button>
      </div>
      <div class="n-list" id="nlist"></div>
      <form class="composer" id="composer">
        <label class="sr" for="ntext">输入</label>
        <textarea id="ntext" placeholder="写下想法……"></textarea>
        <div class="crow"><span id="qhint"></span><span class="crow-acts"><button class="btn" type="button" id="stopbtn" hidden>停止</button><button class="btn primary" type="submit" id="sendbtn">保存</button></span></div>
      </form>
    </aside>
  </div>`;
  if(body)applyHighlights(id);
  setTab("notes");
  const v=$("#view");
  v.querySelectorAll("[data-sec]").forEach(a=>a.onclick=e=>{e.preventDefault();const t=$("#"+a.dataset.sec);t&&t.scrollIntoView({behavior:"smooth",block:"start"});});
  bindScore($("#scorebox"),()=>{$("#scorebox").innerHTML=scoreBlock(id);bindScore($("#scorebox"));});
  $("#page").addEventListener("click",e=>{const r=e.target.closest(".ref");if(r){location.hash="#/lineage/"+r.dataset.p;return;}
    const m=e.target.closest("mark.hl");if(m){setTab("notes");focusNote(m.dataset.n);}});
  v.querySelector(".tabs").onclick=e=>{const b=e.target.closest("[data-tab]");if(b){if(UI.notesC)toggleUI("notesC");setTab(b.dataset.tab);}};
  $("#composer").onsubmit=e=>{e.preventDefault();const tab=$("#rnotes").dataset.tab,t=$("#ntext").value.trim();
    if(tab==="ai"){if(t)askAI(t);return;}
    if(tab==="ideas"){if(!t)return;const lines=t.split("\n");IDEAS.unshift({id:"i"+Date.now(),type:"idea",title:lines[0].slice(0,40),body:t,papers:[id],tags:[],ts:Date.now()});saveIdeas();$("#ntext").value="";renderPanel(id,"ideas");toast("想法已保存，可在“写作”里继续展开");return;}
    if(!t&&!pendingQuote){$("#ntext").focus();return;}
    addNote(id,pendingQuote,t||"（仅高亮）");$("#ntext").value="";pendingQuote=null;};
  $("#ntext").onkeydown=e=>{if(e.key==="Enter"&&(e.metaKey||e.ctrlKey)){e.preventDefault();$("#composer").requestSubmit();}};
  $("#stopbtn").onclick=()=>aiCtrl&&aiCtrl.abort();
  $("#ntog").onclick=()=>$("#rnotes").classList.toggle("open");
  v.querySelectorAll("[data-close]").forEach(b=>b.onclick=e=>{e.preventDefault();closeTab(b.dataset.close);});
  const on=v.querySelector(".rtab.on");if(on)on.scrollIntoView({block:"nearest",inline:"nearest"});
  $("#pdf-in").onchange=async e=>{try{await importLocalPdf(e.target.files[0],id);toast("PDF 已导入");viewRead(id);}catch(err){toast(err.message)}};
  bindProg(id);selToolDock();
  document.querySelectorAll("[data-rcol]").forEach(b=>b.onclick=()=>{const cs=SHELF[id].cols=SHELF[id].cols||[],i=cs.indexOf(b.dataset.rcol);i<0?cs.push(b.dataset.rcol):cs.splice(i,1);saveShelf();b.setAttribute("aria-pressed",i<0);toast(i<0?`已放进“${COLS.find(c=>c.id===b.dataset.rcol).name}”`:"已移出专题");});
  const st=$("#stage");st.onscroll=()=>{trackProgress(id,st);
    let cur=null;st.querySelectorAll(".page h2,.page h3,.page h4,.pdfpage").forEach(h=>{if(h.getBoundingClientRect().top<160)cur=h.id;});
    v.querySelectorAll("[data-sec]").forEach(a=>a.classList.toggle("on",a.dataset.sec===cur));};
  if($("#readonline"))$("#readonline").onclick=()=>readOnline(id);
  if($("#readarxiv"))$("#readarxiv").onclick=()=>{if(SHELF[id]){SHELF[id].view="web";SHELF[id].engine="arxiv";saveShelf();}renderWeb(null,id,"arxiv");};
  if(!body){const blob=await getPdf(id);
    if(blob&&curPaper===id)renderPdf(blob,id);
    else if(!blob&&p.arxiv&&SHELF[id]?.engine==="arxiv"&&await idb.meta("arxiv:"+id).catch(()=>null))renderWeb(null,id,"arxiv");
    else if(fsx.handle&&SHELF[id]?.dl&&!(await fsx.ok(false))&&$("#pdfslot")){$("#pdfslot").insertAdjacentHTML("afterbegin",`<div class="online-box"><b>这篇的 PDF 在你的本地文件夹里</b><p class="hint">浏览器重启后需要你点一下，才能再次读取文件夹“${esc(fsx.name)}”。</p><div class="field-row"><button class="btn primary" id="grantread">授权并打开</button></div></div>`);
      $("#grantread").onclick=async()=>{if(await fsx.ok(true)){const b2=await getPdf(id);b2?renderPdf(b2,id):toast("文件夹里没有找到这篇的 PDF");}};}}
}
async function readOnline(id){
  const p=P[id],msg=$("#onlinemsg"),btn=$("#readonline"),save=$("#savecopy")?.checked;
  btn.disabled=true;btn.textContent="正在获取全文…";
  const got=await fetchPaperPdf(p,t=>{if(msg)msg.textContent=t;});if(curPaper!==id)return;
  if(!got.fail){if(save){const w=await storePdf(id,got.blob);SHELF[id].dl=true;saveShelf();toast(w==="folder"?"已保存到本地文件夹":"已保存在浏览器中");}
    renderPdf(got.blob,id);return;}
  showPdfFallback(id,got);
}
function showPdfFallback(id,got){
  const p=P[id],url=got.open;
  $("#pdfslot").innerHTML=`<div class="online-box fallback"><b>${got.tried?`试了 ${got.tried} 个来源，都没能直接取到 PDF`:"没有找到免费的全文"}</b>
    <p class="hint">${got.tried?"常见原因：出版社有防爬虫验证，或全文需要登录、机构订阅。":"这篇可能还没有开放获取版本，需要通过学校图书馆或出版社获取。"}${SET.proxy?"":"部署代理后能多试出版社页面，成功率会高不少。"}</p>
    <ol class="fb-steps"><li>${url?`<a href="${esc(url)}" target="_blank" rel="noopener">打开原文页面</a>，`:""}在浏览器里下载 PDF（学校网络或机构登录通常可以）</li><li>把下载好的 PDF 拖到下面，或点击选择；它会挂到这篇论文上，不会变成新条目</li></ol>
    <label class="dropzone" id="fbdrop"><input type="file" accept="application/pdf,.pdf" id="fbfile" hidden>${icon("down")}<span>拖入 PDF，或点击选择文件</span></label></div>
    ${url&&/\.pdf($|\?)/i.test(url)?`<details class="fb-frame"><summary>试试用浏览器自带阅读器打开（不能划词）</summary><iframe class="pdfframe" data-src="${esc(url)}" title="${esc(p.title)} 全文"></iframe></details>`:""}`;
  const fr=$(".fb-frame");if(fr)fr.ontoggle=()=>{const f=fr.querySelector("iframe");if(fr.open&&!f.src)f.src=f.dataset.src;};
  const attach=async f=>{try{await importLocalPdf(f,id);toast("PDF 已挂到这篇论文");viewRead(id);}catch(err){toast(err.message)}};
  $("#fbfile").onchange=e=>attach(e.target.files[0]);
  const dz=$("#fbdrop");dz.ondragover=e=>{e.preventDefault();dz.classList.add("over");};dz.ondragleave=()=>dz.classList.remove("over");
  dz.ondrop=e=>{e.preventDefault();e.stopPropagation();dz.classList.remove("over");attach(e.dataTransfer.files[0]);};
}
/* ---------- 阅读进度：按正文实际读到的位置计算 ---------- */
// PDF：视口中线所在的页（总页数取自文档，不受逐页加载影响）；网页版：正文区域读过的比例。
// 只看到标题和摘要、或 PDF 还没加载时不计；停留 1.5 秒才记录，点目录一跳而过不算。
function readPos(st){
  const slot=$("#pdfslot");if(!slot)return null;
  const box=st.getBoundingClientRect(),y=box.top+st.clientHeight*0.5,atEnd=st.scrollTop+st.clientHeight>=st.scrollHeight-4;
  if(slot.dataset.mode==="pdf"){const n=+slot.dataset.pages||0,pages=slot.querySelectorAll(".pdfpage");if(!n||!pages.length)return null;
    let page=1,frac=0;pages.forEach(el=>{const r=el.getBoundingClientRect();if(r.top<=y){page=+el.id.slice(2);frac=Math.min(1,(y-r.top)/r.height);}});
    const done=atEnd&&pages.length===n;return {mode:"pdf",page,pct:done?100:Math.round(100*Math.min(1,(page-1+frac)/n))};}
  const t=slot.querySelector(".webtext");if(!t||t.textContent.length<400)return null;
  const r=t.getBoundingClientRect();if(r.top>y)return {mode:"web",pct:0};
  return {mode:"web",pct:atEnd?100:Math.round(100*Math.min(1,(y-r.top)/r.height))};
}
function trackProgress(id,st){
  clearTimeout(st._t);st._t=setTimeout(()=>{
    const s=SHELF[id],pos=readPos(st);if(!s||!pos||curPaper!==id)return;
    s.pos=pos;if(pos.pct>(s.pg||0))s.pg=pos.pct;saveShelf();
    const pb=$("#progbox");if(pb){pb.innerHTML=progLine(id);bindProg(id);}
    if(s.pg>=98&&s.st!=="done"&&!s.askedDone){s.askedDone=true;saveShelf();toastAct("读到结尾了，标记为已读？","标记已读",()=>{s.st="done";s.pg=100;saveShelf();const pb=$("#progbox");if(pb){pb.innerHTML=progLine(id);bindProg(id);}});}
  },1500);
}
function progLine(id){const s=SHELF[id];if(!s)return "";
  return `<span class="pgline"><span class="bar"><i style="width:${s.pg||0}%"></i></span><span class="num small-m">${s.pg||0}%</span></span>${s.pos&&s.pos.pct>2&&s.pos.pct<98?`<button class="linkbtn" data-resume>回到上次位置</button> · `:""}${s.pg||s.st!=="todo"?`<button class="linkbtn" data-clearprog>清空进度</button>`:""}`;}
function bindProg(id){const pb=$("#progbox");if(!pb)return;
  pb.querySelector("[data-resume]")&&(pb.querySelector("[data-resume]").onclick=()=>resumePos(id));
  pb.querySelector("[data-clearprog]")&&(pb.querySelector("[data-clearprog]").onclick=()=>clearProgress([id]));}
function clearProgress(ids){
  const keep=ids.map(k=>[k,JSON.stringify(SHELF[k]||{})]);
  ids.forEach(k=>{const s=SHELF[k];if(!s)return;s.pg=0;delete s.pos;delete s.askedDone;if(s.st==="done"||s.st==="reading")s.st="todo";});saveShelf();
  const redraw=()=>{if(location.hash.startsWith("#/read/")){const pb=$("#progbox");if(pb){pb.innerHTML=progLine(curPaper);bindProg(curPaper);}}else route();};redraw();
  toastUndo(ids.length>1?`已清空 ${ids.length} 篇的阅读进度`:"已清空阅读进度",()=>{keep.forEach(([k,j])=>{if(SHELF[k])SHELF[k]=JSON.parse(j);});saveShelf();redraw();});
}
function resumePos(id){const s=SHELF[id],pos=s?.pos,slot=$("#pdfslot"),st=$("#stage");if(!pos||!slot||!st)return;
  if(slot.dataset.mode==="pdf"){const n=+slot.dataset.pages||1,page=pos.mode==="pdf"?pos.page:Math.max(1,Math.round(pos.pct/100*n));const el=$("#pg"+page);
    if(el)el.scrollIntoView({block:"start"});else{slot._want=page;toast(`第 ${page} 页还在加载，载入后自动跳转`);}}
  else{const t=slot.querySelector(".webtext");if(!t)return;st.scrollTop+=t.getBoundingClientRect().top-st.getBoundingClientRect().top+t.offsetHeight*pos.pct/100-st.clientHeight*0.5;}
}
function offerResume(id){const pos=SHELF[id]?.pos;if(!pos||pos.pct<=3||pos.pct>=97)return;
  toastAct(`上次读到${pos.mode==="pdf"?`第 ${pos.page} 页`:`约 ${pos.pct}%`}`,"回到这里",()=>resumePos(id),7000);}
function toastAct(msg,label,fn,ms=6000){const t=$("#toast");t.innerHTML=`${esc(msg)} <button class="linkbtn" id="tact">${esc(label)}</button>`;t.classList.add("on");clearTimeout(toastT);
  $("#tact").onclick=()=>{fn();t.classList.remove("on")};toastT=setTimeout(()=>t.classList.remove("on"),ms);}

/* ---------- PDF：原版 / 网页版 ---------- */
let curBlob=null;
const viewMode=id=>SHELF[id]?.view||SET.defaultView||"pdf";
async function renderPdf(blob,id,opt={}){
  curBlob=blob;
  const bar=$(".r-bar");if(bar&&!$("#viewseg")){bar.querySelector(".rtabs").insertAdjacentHTML("afterend",`<div class="seg viewseg" id="viewseg" role="group" aria-label="阅读模式"><button data-vm="pdf">原版</button><button data-vm="web">网页版</button></div><div class="fsz" id="fsz"><button class="iconbtn" data-fs="-1" aria-label="缩小">${icon("minus")}</button><button class="zlab num" id="zlab" title="恢复默认大小">100%</button><button class="iconbtn" data-fs="1" aria-label="放大">${icon("plus")}</button></div>`);
    $("#viewseg").onclick=e=>{const b=e.target.closest("[data-vm]");if(!b)return;if(SHELF[id]){SHELF[id].view=b.dataset.vm;saveShelf();}renderPdf(curBlob,id);};
    $("#fsz").onclick=e=>{if(e.target.closest("#zlab"))return zoomReset();const b=e.target.closest("[data-fs]");if(b)zoomStep(+b.dataset.fs);};}
  const m=opt.mode||viewMode(id);
  $("#viewseg")?.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.vm===m));
  zoomLabel(m);
  return m==="web"?renderWeb(blob,id):renderOriginal(blob,id,opt.page);
}
async function renderOriginal(blob,id,toPage){
  const slot=$("#pdfslot");if(!slot)return;slot.innerHTML=`<p class="note-pdf">正在载入 PDF…</p>`;
  try{
    const doc=await loadPdfDoc(blob,id);const lib=window.pdfjsLib;if(curPaper!==id)return;
    slot.innerHTML="";slot.dataset.mode="pdf";$(".page").classList.add("has-pdf");$(".page").classList.remove("web");
    slot.dataset.pages=doc.numPages;if(!toPage)setTimeout(()=>offerResume(id),300);
    $("#outline").innerHTML=Array.from({length:doc.numPages},(_,i)=>`<li><a href="#" data-sec="pg${i+1}">第 ${i+1} 页</a></li>`).join("");
    $("#outline").querySelectorAll("[data-sec]").forEach(a=>a.onclick=e=>{e.preventDefault();$("#"+a.dataset.sec)?.scrollIntoView({behavior:"smooth"});});
    for(let n=1;n<=doc.numPages;n++){
      if(curPaper!==id)return;
      const page=await doc.getPage(n),vp0=page.getViewport({scale:1}),scale=pdfWidth()/vp0.width,vp=page.getViewport({scale});
      const wrap=document.createElement("div");wrap.className="pdfpage";wrap.id="pg"+n;wrap.dataset.w0=vp0.width;wrap.dataset.h0=vp0.height;wrap.dataset.rs=scale;wrap.style.width=vp.width+"px";wrap.style.height=vp.height+"px";
      const cv=document.createElement("canvas"),dpr=window.devicePixelRatio||1;cv.width=vp.width*dpr;cv.height=vp.height*dpr;
      const tl=document.createElement("div");tl.className="textLayer";tl.style.setProperty("--scale-factor",scale);
      wrap.append(cv,tl);if(!slot.isConnected||slot.dataset.mode==="web")return;slot.appendChild(wrap);
      await page.render({canvasContext:cv.getContext("2d"),viewport:vp,transform:dpr!==1?[dpr,0,0,dpr,0,0]:null}).promise;
      const tc=await page.getTextContent();await lib.renderTextLayer({textContentSource:tc,container:tl,viewport:vp,textDivs:[]}).promise;
      if(toPage===n||slot._want===n){wrap.scrollIntoView({block:"start"});slot._want=0;}
    }
    applyHighlights(id);
  }catch(e){slot.innerHTML=`<p class="note-pdf">PDF 载入失败：${esc(e.message)}</p>`;}
}
/* ---------- 只缩放阅读内容（不缩放整个网页） ---------- */
// 原版 PDF：先按比例拉伸已有画面（即时），停手 0.3 秒后按新分辨率重绘，可见页优先；文字层随 --scale-factor 同步。
// 网页版：调整正文字号。Ctrl/⌘ + 滚轮、触控板双指捏合、Ctrl/⌘ + 加减号 都只作用于阅读区。
const ZMIN=0.5,ZMAX=3;
function pdfWidth(){const st=$("#stage");const pad=innerWidth<720?32:96;return Math.max(260,Math.min(((st&&st.clientWidth)||760)-pad,900))*(SET.pdfZoom||1);}
function readerMode(){const s=$("#pdfslot");return s&&location.hash.startsWith("#/read")?s.dataset.mode:null;}
function zoomLabel(m=readerMode()){const z=$("#fsz");if(!z)return;z.hidden=!m;
  $("#zlab").textContent=m==="web"?Math.round((SET.webFs||17)/17*100)+"%":Math.round((SET.pdfZoom||1)*100)+"%";
  z.title=m==="web"?"网页版字号（Ctrl/⌘ + 滚轮也可以）":"缩放 PDF（Ctrl/⌘ + 滚轮或触控板捏合也可以）";}
let zSaveT;addEventListener("pagehide",()=>{if(zSaveT){clearTimeout(zSaveT);zSaveT=0;saveSet();}});
function setWebFs(fs){SET.webFs=Math.max(12,Math.min(28,Math.round(fs)));document.documentElement.style.setProperty("--web-fs",SET.webFs+"px");clearTimeout(zSaveT);zSaveT=setTimeout(saveSet,400);zoomLabel();}
function zoomStep(dir){const m=readerMode();if(m==="web")return setWebFs((SET.webFs||17)+dir);if(m==="pdf")zoomPdf((SET.pdfZoom||1)*(dir>0?1.15:1/1.15));}
function zoomReset(){const m=readerMode();if(m==="web")return setWebFs(17);if(m==="pdf")zoomPdf(1);}
let sharpT,sharpGen=0;
function zoomPdf(z,cx,cy){
  const st=$("#stage"),slot=$("#pdfslot");if(!st||!slot)return;
  const old=SET.pdfZoom||1;z=Math.max(ZMIN,Math.min(ZMAX,z));if(Math.abs(z-old)<0.001)return;
  const r=st.getBoundingClientRect(),ax=cx==null?st.clientWidth/2:cx-r.left,ay=cy==null?st.clientHeight/2:cy-r.top;
  // 记住锚点所在页和页内位置，缩放后让它留在原处
  let anchor=null;for(const el of slot.querySelectorAll(".pdfpage")){const b=el.getBoundingClientRect();if(b.bottom>=r.top+ay){anchor={el,fy:(r.top+ay-b.top)/b.height,fx:(r.left+ax-b.left)/b.width};break;}}
  SET.pdfZoom=z;clearTimeout(zSaveT);zSaveT=setTimeout(saveSet,400);
  const w=pdfWidth();
  slot.querySelectorAll(".pdfpage").forEach(el=>{const w0=+el.dataset.w0,h0=+el.dataset.h0;el.style.width=w+"px";el.style.height=w*h0/w0+"px";el.querySelector(".textLayer")?.style.setProperty("--scale-factor",w/w0);});
  if(anchor){const b=anchor.el.getBoundingClientRect();st.scrollTop+=b.top+anchor.fy*b.height-(r.top+ay);st.scrollLeft+=b.left+anchor.fx*b.width-(r.left+ax);}
  zoomLabel("pdf");clearTimeout(sharpT);sharpT=setTimeout(sharpenPdf,300);
}
async function sharpenPdf(){
  const slot=$("#pdfslot"),st=$("#stage"),id=curPaper;if(!slot||slot.dataset.mode!=="pdf"||!curBlob)return;
  const gen=++sharpGen,doc=await loadPdfDoc(curBlob,id),dpr=window.devicePixelRatio||1,sr=st.getBoundingClientRect();
  const pages=[...slot.querySelectorAll(".pdfpage")].map(el=>{const b=el.getBoundingClientRect();return {el,d:b.bottom<sr.top?sr.top-b.bottom:b.top>sr.bottom?b.top-sr.bottom:0};}).sort((a,b)=>a.d-b.d);
  for(const {el} of pages){
    if(gen!==sharpGen||curPaper!==id||!el.isConnected)return;
    const scale=parseFloat(el.style.width)/+el.dataset.w0;if(Math.abs(scale-+el.dataset.rs)<0.01)continue;
    const page=await doc.getPage(+el.id.slice(2)),vp=page.getViewport({scale});
    const cv=document.createElement("canvas");cv.width=vp.width*dpr;cv.height=vp.height*dpr;
    await page.render({canvasContext:cv.getContext("2d"),viewport:vp,transform:dpr!==1?[dpr,0,0,dpr,0,0]:null}).promise;
    if(gen!==sharpGen||!el.isConnected)return;
    el.querySelector("canvas").replaceWith(cv);el.dataset.rs=scale;
  }
}
// 拦截浏览器缩放手势，只在阅读区生效
let wheelAcc=0;
document.addEventListener("wheel",e=>{
  if(!(e.ctrlKey||e.metaKey)||!e.target.closest||!e.target.closest("#stage"))return;const m=readerMode();if(!m)return;
  e.preventDefault();const d=Math.max(-60,Math.min(60,e.deltaMode===1?e.deltaY*16:e.deltaY));
  if(m==="pdf")zoomPdf((SET.pdfZoom||1)*Math.exp(-d*0.004),e.clientX,e.clientY);
  else{wheelAcc+=d;if(Math.abs(wheelAcc)>=40){setWebFs((SET.webFs||17)-Math.sign(wheelAcc));wheelAcc=0;}}
},{passive:false});
let gStart=1;// Safari 触控板捏合
document.addEventListener("gesturestart",e=>{if(!e.target.closest?.("#stage")||readerMode()!=="pdf")return;e.preventDefault();gStart=SET.pdfZoom||1;},{passive:false});
document.addEventListener("gesturechange",e=>{if(!e.target.closest?.("#stage")||readerMode()!=="pdf")return;e.preventDefault();zoomPdf(gStart*e.scale,e.clientX,e.clientY);},{passive:false});
document.addEventListener("keydown",e=>{
  if(!(e.ctrlKey||e.metaKey)||e.altKey||!readerMode())return;
  if(e.target.closest&&e.target.closest("input,textarea,[contenteditable]"))return;
  if(e.key==="="||e.key==="+"){e.preventDefault();zoomStep(1);}else if(e.key==="-"||e.key==="_"){e.preventDefault();zoomStep(-1);}else if(e.key==="0"){e.preventDefault();zoomReset();}
});

/* ---------- 网页版：多种排版来源 ---------- */
const ENGINES={rule:"规则排版",ai:"AI 精排",mineru:"MinerU",arxiv:"arXiv 官方"};
const ENG_DESC={rule:"按字号和位置自动重排，免费、即时，复杂版面容易出错",ai:"AI 整理断句和标题，原文逐词比对，需连接 AI",mineru:"专业论文解析：公式、表格、图片都能还原，需 MinerU Token",arxiv:"arXiv 用作者的 LaTeX 源文件生成，结构和公式最准确"};
function enginesFor(id,blob){const p=P[id],e=[];if(blob){e.push("rule","ai","mineru");}if(p?.arxiv)e.push("arxiv");return e;}
async function engineCache(id,eng,blob){
  if(eng==="rule"||eng==="ai"){const d=await idb.meta("web:"+id).catch(()=>null);if(!d||d.v!==2||(blob&&d.size!==blob.size))return null;return eng==="ai"?(d.ai?d:null):d;}
  return await idb.meta(eng+":"+id).catch(()=>null);
}
async function renderWeb(blob,id,force){
  const slot=$("#pdfslot");if(!slot)return;slot.dataset.mode="web";
  const avail=enginesFor(id,blob);if(!avail.length){slot.innerHTML=`<p class="note-pdf">这篇论文没有 PDF，也不是 arXiv 论文，无法生成网页版。</p>`;return;}
  const cached={};for(const e of avail)cached[e]=!!(await engineCache(id,e,blob));
  let eng=force||SHELF[id]?.engine;if(!avail.includes(eng))eng=cached.arxiv?"arxiv":cached.mineru?"mineru":cached.ai?"ai":avail[0];
  if(SHELF[id]&&SHELF[id].engine!==eng){SHELF[id].engine=eng;saveShelf();}
  const bar=`<div class="engbar" role="radiogroup" aria-label="排版来源"><span class="small-m">排版来源</span>${avail.map(e=>`<button class="eng" data-eng="${e}" role="radio" aria-checked="${e===eng}" title="${esc(ENG_DESC[e])}">${ENGINES[e]}${cached[e]||e==="rule"?"":`<small>生成</small>`}</button>`).join("")}<span class="grow"></span><span class="small-m" id="engmsg"></span></div>`;
  slot.innerHTML=bar+`<div id="webbody"><p class="note-pdf">准备中…</p></div>`;
  slot.querySelectorAll("[data-eng]").forEach(b=>b.onclick=()=>renderWeb(blob,id,b.dataset.eng));
  const msg=t=>{const m=$("#engmsg");if(m)m.textContent=t;};
  const body=$("#webbody");
  try{
    let html="",pageMarks=false,note="";
    if(eng==="rule"||eng==="ai"){
      let data=await engineCache(id,"rule",blob);
      if(!data){msg("正在转换…");const doc=await loadPdfDoc(blob,id);if(curPaper!==id)return;data=await pdfToBlocks(doc,(n,t)=>msg(`正在转换… ${n}/${t} 页`));data.size=blob.size;idb.meta("web:"+id,data).catch(()=>{});}
      if(eng==="ai"&&!data.ai){if(!aiReady()){body.innerHTML=`<p class="note-pdf">AI 精排需要先在<a href="#/settings">设置</a>中连接 AI。</p>`;return;}
        msg("AI 排版中…");data.ai=await aiReflow(data,(d,t)=>msg(`AI 排版中… ${d}/${t} 段`));idb.meta("web:"+id,data).catch(()=>{});
        if(data.ai.fallback.length)toast(`AI 排版完成；第 ${data.ai.fallback.join("、")} 页未通过原文比对，保留规则排版`);}
      autoTitle(id,data);
      const src=eng==="ai"?data.ai.blocks:data.blocks;pageMarks=true;
      html=src.map(b=>{
        if(b.type==="page")return `<div class="pg-mark" id="wp${b.n}"><span>第 ${b.n} 页</span><button class="linkbtn" data-topdf="${b.n}">看原版</button></div>`;
        if(b.type==="h"){const tg=b.level===1?"h2":b.level===3?"h4":"h3";return `<${tg} class="wh">${esc(b.text)}</${tg}>`;}
        if(b.type==="eq")return `<div class="tex disp" data-tex="${esc(b.text)}"></div>`;
        const t=eng==="ai"?esc(b.text).replace(/\$([^$\n]{1,200})\$/g,'<span class="tex" data-tex="$1"></span>'):esc(b.text);
        return `<p class="${b.small?"wsmall":""}${b.ref?" wref":""}${b.table?" wtable":""}${b.rule&&eng==="ai"?" wrule":""}">${t}</p>`;}).join("");
      note=eng==="ai"?`AI 精排（${esc(data.ai.model||"")}），原文用词经逐词比对${data.ai.fallback?.length?`；第 ${data.ai.fallback.join("、")} 页未通过比对，用规则排版（浅色）`:""}。<button class="linkbtn" id="redo">重新生成</button>`:"按规则自动重排，断句或标题可能出错；图表与复杂公式请点该页的“看原版”。";
    }else if(eng==="mineru"){
      let r=await engineCache(id,"mineru",blob);
      if(!r){if(!SET.mineruKey&&!SET.proxy){body.innerHTML=`<div class="online-box"><b>用 MinerU 解析这篇论文</b><p class="hint">MinerU 是专门解析论文的服务，能还原公式、表格和图片。需要在 <a href="https://mineru.net/apiManage" target="_blank" rel="noopener">mineru.net</a> 申请 API Token，再填到设置里。PDF 会上传到 MinerU 的服务器进行解析。</p><div class="field-row"><a class="btn primary" href="#/settings">去设置</a></div></div>`;return;}
        r=await mineruParse(blob,P[id]?.title||"paper",msg);idb.meta("mineru:"+id,r).catch(()=>{});}
      html=renderMarkdown(r.md,r.images);note=`由 MinerU 解析（${new Date(r.ts).toLocaleDateString()}）。<button class="linkbtn" id="redo">重新解析</button>`;
    }else if(eng==="arxiv"){
      let r=await engineCache(id,"arxiv");
      if(!r){msg("正在获取 arXiv 网页版…");r=await fetchArxivHTML(P[id].arxiv);idb.meta("arxiv:"+id,r).catch(()=>{});}
      html=`<div class="arxiv-html">${r.html}</div>`;note=`来自 <a href="${esc(r.src)}" target="_blank" rel="noopener">arXiv 官方网页版</a>，由作者的 LaTeX 源文件生成。<button class="linkbtn" id="redo">重新获取</button>`;
    }
    if(curPaper!==id)return;
    msg("");slot.querySelector(`[data-eng="${eng}"] small`)?.remove();$(".page").classList.remove("has-pdf");$(".page").classList.add("web");
    body.innerHTML=`<div class="web-note">${note}</div><div class="webtext eng-${eng}">${html}</div>`;
    // 目录：用正文里的标题
    const heads=[...body.querySelectorAll(".webtext h1,.webtext h2,.webtext h3,.webtext h4,.arxiv-html .ltx_title_section,.arxiv-html .ltx_title_subsection")].filter(h=>h.textContent.trim().length>1&&!h.closest(".ltx_title_document"));
    heads.forEach((h,i)=>{if(!h.id)h.id="wh"+i;});
    $("#outline").innerHTML=heads.length?heads.map(h=>{const t=h.textContent.replace(/\s+/g," ").trim();const sub=/H4|subsection/i.test(h.tagName+h.className);return `<li><a href="#" data-sec="${h.id}" class="${sub?"lvl2":""}">${esc(t.length>60?t.slice(0,58)+"…":t)}</a></li>`;}).join("")
      :(pageMarks?[...body.querySelectorAll(".pg-mark")].map(m=>`<li><a href="#" data-sec="${m.id}">${m.querySelector("span").textContent}</a></li>`).join(""):"");
    $("#outline").querySelectorAll("[data-sec]").forEach(a=>a.onclick=e=>{e.preventDefault();$("#"+a.dataset.sec)?.scrollIntoView({behavior:"smooth",block:"start"});});
    body.querySelectorAll("[data-topdf]").forEach(b=>b.onclick=()=>{slot.dataset.mode="pdf";renderPdf(curBlob,id,{mode:"pdf",page:+b.dataset.topdf});});
    if($("#redo"))$("#redo").onclick=async()=>{if(eng==="ai"){const d=await engineCache(id,"rule",blob);if(d){delete d.ai;await idb.meta("web:"+id,d);}}else await idb.meta(eng+":"+id,null);renderWeb(blob,id,eng);};
    renderMath(body);
    applyHighlights(id);offerResume(id);
  }catch(e){msg("");body.innerHTML=`<p class="note-pdf">${esc(ENGINES[eng])}没有成功：${esc(e.message)}</p>`+(blob&&eng!=="rule"?`<p><button class="btn sm" id="torule">改用规则排版</button></p>`:"");
    if($("#torule"))$("#torule").onclick=()=>renderWeb(blob,id,"rule");}
}
function autoTitle(id,data){
  const p=P[id],firstH=data.blocks.find(b=>b.type==="h"&&b.level===1)||data.blocks.find(b=>b.type==="h");
  if(p&&p.local&&!p.titleFixed&&firstH&&firstH.text.length>8&&firstH.text.length<220){p.title=firstH.text;p.titleFixed=true;store.set("imported",IMPORTED);rebuild();
    $(".p-title")&&($(".p-title").textContent=p.title);const tab=$(".rtab.on a");if(tab){tab.textContent=shortTitle(p);tab.title=p.title;}toast("已用识别到的论文标题替换文件名");}
}
function setTab(tab){
  const rn=$("#rnotes");if(!rn)return;rn.dataset.tab=tab;
  rn.querySelectorAll("[data-tab]").forEach(x=>x.setAttribute("aria-selected",x.dataset.tab===tab));
  $("#composer").style.display=tab==="refs"?"none":"";
  $("#sendbtn").textContent=tab==="ai"?"提问":"保存";
  $("#ntext").placeholder={ai:"向 AI 提问，例如：这个模型的关键假设是什么？（⌘/Ctrl+Enter 发送）",ideas:"写下你自己的想法、研究点子……第一行会作为标题",notes:"写笔记……选中正文可引用原句"}[tab]||"";
  $("#qhint").textContent=tab==="ai"?`模型：${SET.aiModel||"未设置"}`:tab==="ideas"?"想法会同步到“写作”栏":"划词可翻译、高亮、提问";
  renderPanel(curPaper,tab);
}
const noteHTML=(n,del)=>`<div class="note" id="note-${esc(n.id)}">
  ${n.quote?`<blockquote data-n="${esc(n.id)}"><span>${esc(n.quote)}</span></blockquote>`:""}
  <div class="nbody">${n.ai?md(n.text):`<p>${esc(n.text)}</p>`}</div>
  <div class="nm"><span class="tag">${esc(n.tag)}</span><span><span class="mono">${fmtDate(n.ts)}</span>${del?` <button class="linkbtn" data-dn="${esc(n.id)}">删除</button>`:""}</span></div></div>`;
function renderPanel(id,tab){
  const box=$("#nlist"),mine=NOTES.filter(n=>n.paper===id),ideas=IDEAS.filter(x=>(x.papers||[]).includes(id));
  $("#ncount").textContent=mine.length;$("#icount").textContent=ideas.length||"";
  if(tab==="refs"){
    const p=P[id],row=(x,dir)=>`<li><span class="dir ${dir}">${dir==="up"?"被本文引用":"引用了本文"}</span> · <span class="mono small-m">${yr(P[x])}</span><br><a href="#/read/${esc(x)}">${esc(P[x].title)}</a></li>`;
    const ups=(p.refs||[]).filter(x=>P[x]),downs=citers(id);
    box.innerHTML=(ups.length||downs.length)?`<ul class="refs-list">${ups.map(x=>row(x,"up")).join("")}${downs.map(x=>row(x,"down")).join("")}</ul>`:`<div class="empty sm"><h4>还没有已知的上下游</h4><p>${p.oa?"到脉络页从 OpenAlex 展开。":"用 DOI 导入的论文可以在线展开上下游。"}</p></div>`;
    box.insertAdjacentHTML("beforeend",`<a class="btn" style="margin-top:12px" href="#/lineage/${esc(id)}">${icon("lineage")}在脉络图中查看</a>`);return;
  }
  if(tab==="ai")return renderAI(id);
  if(tab==="ideas"){
    box.innerHTML=ideas.length?ideas.map(x=>`<a class="idea-card" href="#/write/${esc(x.id)}"><span class="tag">${x.type==="draft"?"文稿":"想法"}</span><b>${esc(x.title||"未命名")}</b><p>${esc((x.body||"").replace(/[#*>\-]/g,"").slice(0,90))}</p><small class="mono">${fmtDate(x.updated||x.ts)}</small></a>`).join("")
      :`<div class="empty sm"><h4>还没有关于这篇的想法</h4><p>读到有启发的地方，就在下面写下来。它会出现在“写作”栏，并自动关联这篇论文。</p></div>`;return;
  }
  box.innerHTML=mine.length?mine.map(n=>noteHTML(n,true)).join(""):`<div class="empty sm"><h4>还没有笔记</h4><p>在正文中选中文字，可以翻译、高亮、写笔记或问 AI。</p></div>`;
  box.querySelectorAll("blockquote").forEach(b=>b.onclick=()=>{const m=$(`mark.hl[data-n="${b.dataset.n}"]`);if(m){m.scrollIntoView({behavior:"smooth",block:"center"});flash(m);}});
  box.querySelectorAll("[data-dn]").forEach(b=>b.onclick=()=>{const n=NOTES.find(x=>x.id===b.dataset.dn);NOTES=NOTES.filter(x=>x!==n);saveNotes();renderPanel(id,"notes");
    const m=$(`mark.hl[data-n="${n.id}"]`);if(m)m.replaceWith(...m.childNodes);toastUndo("已删除笔记",()=>{NOTES.push(n);saveNotes();if($("#page"))viewRead(id);});});
}
function renderAI(id){
  const box=$("#nlist"),h=aiHist[id]||[];
  const quick=["用三句话说清这篇论文的研究问题、核心机制和结论","把核心模型讲给本科生听：关键假设、均衡、直觉","它和上游的关键文献相比，主要推进在哪里？后来的文献如何发展它？","出 3 道自测题，并附答案"];
  box.innerHTML=`${!aiReady()?`<div class="empty sm"><h4>先连接一个 AI 模型</h4><p>在设置里填写 DeepSeek 或其他 OpenAI 兼容接口的 API Key。Key 只保存在这台设备的浏览器里。</p><a class="btn primary" href="#/settings">去设置</a></div>`:""}
    <div class="chat" id="chat">${h.filter(m=>m.role!=="system").map((m,i)=>m.role==="user"?`<div class="u-msg">${esc(m.show||m.content)}</div>`:`<div class="a-msg">${m.think?`<details class="think"><summary>思考过程</summary>${esc(m.think)}</details>`:""}${md(m.content)}<div class="a-acts"><button class="linkbtn" data-save="${i}">存为笔记</button></div></div>`).join("")}</div>
    ${aiReady()&&!h.length?`<div class="quick">${quick.map(q=>`<button class="chip" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>`:""}`;
  box.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>askAI(b.dataset.q));
  box.querySelectorAll("[data-save]").forEach(b=>b.onclick=()=>{const msgs=h.filter(m=>m.role!=="system"),a=msgs[+b.dataset.save],q=msgs[+b.dataset.save-1];
    NOTES.push({id:"n"+Date.now(),paper:id,quote:q?.quote||null,text:a.content,tag:"AI 解答",ai:true,ts:Date.now()});saveNotes();toast("已存为笔记");});
  box.scrollTop=box.scrollHeight;
}
async function askAI(question,quote){
  const id=curPaper;if(!aiReady()){setTab("ai");return;}if(aiCtrl)return;
  const h=aiHist[id]=aiHist[id]||[{role:"system",content:paperContext(id)}];
  const content=quote?`关于论文中的这段话：「${quote}」\n\n${question}`:question;
  h.push({role:"user",content,show:quote?`「${quote.slice(0,80)}${quote.length>80?"…":""}」\n${question}`:question,quote});
  const ans={role:"assistant",content:"",think:""};h.push(ans);
  $("#ntext").value="";setTab("ai");
  const el=$("#chat").lastElementChild;el.innerHTML=`<span class="typing">正在思考…</span>`;
  const box=$("#nlist");let follow=true;box.onscroll=()=>{follow=box.scrollHeight-box.scrollTop-box.clientHeight<40;};
  aiCtrl=new AbortController();$("#stopbtn").hidden=false;$("#sendbtn").disabled=true;
  let raf=0;const paint=()=>{raf=0;el.innerHTML=(ans.think?`<details class="think" ${ans.content?"":"open"}><summary>思考过程</summary>${esc(ans.think)}</details>`:"")+md(ans.content||"");if(follow)box.scrollTop=box.scrollHeight;};
  try{await aiStream(h.filter(m=>m!==ans).map(({role,content})=>({role,content})),(d,k)=>{k==="think"?ans.think+=d:ans.content+=d;if(!raf)raf=requestAnimationFrame(paint);},aiCtrl.signal);}
  catch(e){if(e.name==="AbortError")ans.content+=(ans.content?"\n\n":"")+"（已停止）";
    else{h.splice(h.indexOf(ans)-1,2);el.innerHTML=`<div class="ai-err">${esc(e.message)}</div>`;aiCtrl=null;$("#stopbtn").hidden=true;$("#sendbtn").disabled=false;return;}}
  aiCtrl=null;if(!ans.content)ans.content="（没有返回内容）";if($("#stopbtn")){$("#stopbtn").hidden=true;$("#sendbtn").disabled=false;}
  if(curPaper===id&&$("#rnotes")?.dataset.tab==="ai")renderAI(id);
}
function focusNote(nid){const n=$("#note-"+nid);if(!n)return;$("#rnotes").classList.add("open");n.scrollIntoView({behavior:"smooth",block:"nearest"});flash(n);}
function flash(el){el.classList.add("flash");setTimeout(()=>el.classList.remove("flash"),900);}
function applyHighlights(id){const page=$("#page");NOTES.filter(n=>n.paper===id&&n.quote).forEach(n=>wrapText(page,n.quote,n.id));}
function wrapText(root,quote,nid){
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;
  while(node=w.nextNode()){const i=node.nodeValue.indexOf(quote);if(i<0||node.parentNode.closest("mark"))continue;
    const r=document.createRange();r.setStart(node,i);r.setEnd(node,i+quote.length);const m=document.createElement("mark");m.className="hl";m.dataset.n=nid;try{r.surroundContents(m)}catch(e){return false}return true;}
  return false;
}
function addNote(paper,quote,text,tag="笔记"){
  const n={id:"n"+Date.now(),paper,quote:quote||null,text,tag,ts:Date.now()};
  NOTES.push(n);saveNotes();if(quote)wrapText($("#page"),quote,n.id);setTab("notes");focusNote(n.id);return n;
}

/* ---------- 划词工具条与翻译 ---------- */
let selRect=null;
/* 选中的文字：渲染好的公式（MathML）取回它的 LaTeX 原文，不然复制出来是一堆乱码 */
function selText(sel){
  try{const frag=sel.getRangeAt(0).cloneContents();
    if(!frag.querySelector("math,.tex[data-tex]")){const a=sel.anchorNode?.parentElement?.closest?.("math,.tex");if(!a)return sel.toString();}
    frag.querySelectorAll(".tex[data-tex]").forEach(el=>el.replaceWith(`$${el.dataset.tex}$`));
    frag.querySelectorAll("math").forEach(m=>{const t=m.querySelector('annotation[encoding="application/x-tex"]')?.textContent||m.getAttribute("alttext");m.replaceWith(t?`$${t.trim()}$`:m.textContent);});
    const d=document.createElement("div");d.append(frag);return d.textContent||sel.toString();
  }catch(e){return sel.toString();}
}
/* 拖动：按住把手移动，松开后记住位置 */
function makeDraggable(el,handle,onEnd,only){
  handle.addEventListener("pointerdown",e=>{if(e.button!==0||e.target.closest("button,a,input")||only&&!e.target.closest(only))return;e.preventDefault();
    const r=el.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;el.classList.add("dragging");handle.setPointerCapture(e.pointerId);
    const mv=ev=>{const x=Math.max(4,Math.min(innerWidth-el.offsetWidth-4,ev.clientX-dx)),y=Math.max(4,Math.min(innerHeight-40,ev.clientY-dy));el.style.left=x+"px";el.style.top=y+"px";};
    const up=()=>{handle.removeEventListener("pointermove",mv);handle.removeEventListener("pointerup",up);handle.removeEventListener("pointercancel",up);el.classList.remove("dragging");
      onEnd({x:parseFloat(el.style.left),y:parseFloat(el.style.top)});};
    handle.addEventListener("pointermove",mv);handle.addEventListener("pointerup",up);handle.addEventListener("pointercancel",up);});
}
const clampPos=(el,p)=>({x:Math.max(4,Math.min(innerWidth-(el.offsetWidth||320)-4,p.x)),y:Math.max(4,Math.min(innerHeight-40,p.y))});
/* 划词工具栏：默认跟着选区出现；固定后停在同一位置，阅读时一直显示 */
function selToolDock(){const tool=$("#seltool");tool.classList.toggle("pinned",!!UI.selPin);
  $("#st-pin").setAttribute("aria-pressed",!!UI.selPin);$("#st-pin").title=UI.selPin?"取消固定：工具栏改回跟随选中的文字":"固定在当前位置";
  if(UI.selPin&&$("#page")){const p=clampPos(tool,UI.selPos||{x:innerWidth-420,y:72});tool.style.left=p.x+"px";tool.style.top=p.y+"px";tool.classList.add("on");tool.classList.toggle("idle",!tool.dataset.q);}
}
makeDraggable($("#seltool"),$("#st-grip"),pos=>{UI.selPos=pos;UI.selPin=true;saveUI();selToolDock();toast("划词工具栏已固定在这里");});
document.addEventListener("mouseup",e=>setTimeout(()=>{
  if(e.target.closest&&e.target.closest("#tpop,#seltool"))return;
  const tool=$("#seltool"),sel=getSelection(),page=$("#page");
  const off=()=>{tool.dataset.q="";if(UI.selPin&&page)selToolDock();else tool.classList.remove("on");};
  if(!page||!sel.rangeCount||sel.isCollapsed||!page.contains(sel.anchorNode))return off();
  const text=selText(sel).replace(/\s+/g," ").trim();if(text.length<2)return off();
  const rc=sel.getRangeAt(0).getBoundingClientRect();selRect=rc;tool.dataset.q=text;
  if(UI.selPin)return selToolDock();
  tool.style.left=Math.max(8,Math.min(innerWidth-tool.offsetWidth-8||innerWidth-380,rc.left+rc.width/2-180))+"px";tool.style.top=Math.max(64,rc.top-46)+"px";tool.classList.add("on");tool.classList.remove("idle");
},0));
$("#seltool").onmousedown=e=>e.preventDefault();
$("#seltool").onclick=e=>{const b=e.target.closest("button");if(!b)return;const q=$("#seltool").dataset.q;
  if(b.dataset.act==="pin"){UI.selPin=!UI.selPin;if(UI.selPin){const r=$("#seltool").getBoundingClientRect();UI.selPos={x:r.left,y:r.top};}saveUI();selToolDock();if(!UI.selPin&&!q)$("#seltool").classList.remove("on");return;}
  if(!q){toast("先在正文中选中一段文字");return;}
  $("#seltool").dataset.q="";if(UI.selPin)selToolDock();else $("#seltool").classList.remove("on");
  if(b.dataset.act==="tr"){translate(q,selRect);return;}
  getSelection().removeAllRanges();
  if(b.dataset.act==="hl")addNote(curPaper,q,"（仅高亮）","高亮");
  else if(b.dataset.act==="ask"){$("#rnotes").classList.add("open");if(UI.notesC)toggleUI("notesC");if(aiReady())askAI("请解释这段话：它在说什么、背后的直觉是什么、需要哪些背景知识？",q);else setTab("ai");}
  else{pendingQuote=q;if(UI.notesC)toggleUI("notesC");setTab("notes");$("#rnotes").classList.add("open");$("#qhint").textContent="已引用所选文字";$("#ntext").focus();}
};
let trCtrl=null;
async function translate(text,rect){
  const pop=$("#tpop"),word=isWord(text);
  const place=()=>{const w=Math.min(UI.tpW||420,innerWidth-16);pop.style.width=w+"px";
    if(UI.tpPin&&UI.tpPos||pop._moved){const p=clampPos(pop,pop._moved||UI.tpPos);pop.style.left=p.x+"px";pop.style.top=p.y+"px";return;}
    const left=Math.max(8,Math.min(innerWidth-w-8,(rect?rect.left+rect.width/2:innerWidth/2)-w/2));
    let top=rect?rect.bottom+10:120;const ph=pop.offsetHeight||200;if(top+ph>innerHeight-12&&rect)top=Math.max(64,rect.top-ph-10);pop.style.left=left+"px";pop.style.top=top+"px";};
  const g=`https://translate.google.com/?sl=auto&tl=zh-CN&text=${encodeURIComponent(text)}&op=translate`,dl=`https://www.deepl.com/translator#en/zh/${encodeURIComponent(text)}`;
  pop.innerHTML=`<div class="tp-h"><b>${word?"词义":"翻译"}</b><span class="tp-src">${esc(text.length>120?text.slice(0,118)+"…":text)}</span><button class="iconbtn tp-pin" id="tp-pin" aria-pressed="${!!UI.tpPin}" title="${UI.tpPin?"取消固定":"固定：停在这个位置，点别处也不关闭，下次翻译还在这里"}" aria-label="固定翻译窗口">${icon("pin")}</button><button class="iconbtn" id="tp-x" aria-label="关闭">${icon("x")}</button></div>
    <div class="tp-b" id="tp-b">${aiReady()?`<span class="typing">翻译中…</span>`:`<p class="hint">连接 AI 后可在这里直接翻译，词语还会给出${fieldName()}语境下的释义。现在可以先用外部翻译：</p>`}</div>
    <div class="tp-f"><a href="${esc(g)}" target="_blank" rel="noopener">Google 翻译</a><a href="${esc(dl)}" target="_blank" rel="noopener">DeepL</a><span class="grow"></span>${aiReady()?`<button class="btn sm" id="tp-copy" disabled>复制</button><button class="btn sm primary" id="tp-save" disabled>存为笔记</button>`:`<a class="btn sm primary" href="#/settings">连接 AI</a>`}</div>`;
  if(!pop.classList.contains("on"))pop._moved=null;
  pop.classList.add("on");pop.classList.toggle("pinned",!!UI.tpPin);place();
  $("#tp-x").onclick=closeTr;
  $("#tp-pin").onclick=()=>{UI.tpPin=!UI.tpPin;if(UI.tpPin){const r=pop.getBoundingClientRect();UI.tpPos={x:r.left,y:r.top};}saveUI();
    $("#tp-pin").setAttribute("aria-pressed",!!UI.tpPin);pop.classList.toggle("pinned",!!UI.tpPin);toast(UI.tpPin?"翻译窗口已固定":"已取消固定");};
  pop.querySelector(".tp-h").title="按住标题栏可拖动";
  if(!aiReady())return;
  if(trCtrl)trCtrl.abort();trCtrl=new AbortController();let out="",raf=0;
  try{await aiStream([{role:"system",content:translatePrompt(text)},{role:"user",content:text}],(d,k)=>{if(k!=="text")return;out+=d;if(!raf)raf=requestAnimationFrame(()=>{raf=0;$("#tp-b").innerHTML=md(out);place();});},trCtrl.signal);}
  catch(e){if(e.name!=="AbortError"){$("#tp-b").innerHTML=`<p class="ai-err">${esc(e.message)}</p>`;}return;}
  $("#tp-b").innerHTML=md(out);place();
  $("#tp-copy").disabled=false;$("#tp-save").disabled=false;
  $("#tp-copy").onclick=async()=>{try{await navigator.clipboard.writeText(out);toast("已复制");}catch(e){toast("复制失败，请手动选择文字复制");}};
  $("#tp-save").onclick=()=>{if(!curPaper)return;NOTES.push({id:"n"+Date.now(),paper:curPaper,quote:text,text:out,tag:"翻译",ai:true,ts:Date.now()});saveNotes();if($("#page")){wrapText($("#page"),text,NOTES[NOTES.length-1].id);if($("#rnotes")?.dataset.tab==="notes")renderPanel(curPaper,"notes");}toast("已存为笔记");closeTr();};
}
function closeTr(){$("#tpop").classList.remove("on");$("#tpop")._moved=null;if(trCtrl){trCtrl.abort();trCtrl=null;}}
document.addEventListener("mousedown",e=>{if($("#tpop").classList.contains("on")&&!UI.tpPin&&!e.target.closest("#tpop,#seltool"))closeTr();});
// 拖动标题栏：本次停在拖到的位置；已固定时同时更新固定位置
makeDraggable($("#tpop"),$("#tpop"),pos=>{$("#tpop")._moved=pos;if(UI.tpPin){UI.tpPos=pos;saveUI();}},".tp-h");


/* ---------- 下载 PDF：存到电脑并放进 creading ---------- */
function toastLink(msg,url,label){const t=$("#toast");t.innerHTML=`${esc(msg)} <a class="linkbtn" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;t.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("on"),7000);}
document.addEventListener("click",async e=>{
  const b=e.target.closest("[data-dl]");if(!b)return;e.preventDefault();e.stopPropagation();
  const id=b.dataset.dl,p=P[id];if(!p)return;const old=b.innerHTML;b.disabled=true;b.textContent="下载中…";
  const got=await fetchPaperPdf(p);
  if(got.fail){b.disabled=false;b.innerHTML=old;if(curPaper===id&&$("#pdfslot")&&location.hash.startsWith("#/read/"))showPdfFallback(id,got);
    else if(got.open)toastLink("没能直接取到 PDF。请在原文页面下载，再拖进这篇论文的阅读页。",got.open,"打开原文");else toast("没有找到免费的全文");return;}
  addToShelf(id,"todo");const where=await storePdf(id,got.blob);SHELF[id].dl=true;saveShelf();
  if(where!=="folder")download(fsx.fileName(id),got.blob);
  toast(where==="folder"?`已保存到本地文件夹“${fsx.name}/creading”，可以直接在 creading 里阅读`:"已下载到电脑，并放进了 creading，可以直接阅读");
  b.disabled=false;b.innerHTML=`${icon("down")}已下载`;
  if(curPaper===id&&$("#pdfslot")&&location.hash.startsWith("#/read/"))renderPdf(got.blob,id);
});


/* ================= 对话框 ================= */
function openModal(html){const m=$("#modal"),c=$("#modalc");c.innerHTML=html;m.hidden=false;document.body.classList.add("modal-open");
  setTimeout(()=>{const f=c.querySelector("input,textarea,button.primary,button");f&&f.focus();},30);}
function closeModal(){$("#modal").hidden=true;document.body.classList.remove("modal-open");}
$("#modal").addEventListener("mousedown",e=>{if(e.target.id==="modal")closeModal();});
addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("#modal").hidden)closeModal();});
const mHead=(t,sub)=>`<div class="m-head"><h2 id="mtitle">${t}</h2><button class="iconbtn" onclick="closeModal()" aria-label="关闭">${icon("x")}</button></div>${sub?`<p class="sub">${sub}</p>`:""}`;
window.closeModal=closeModal;

/* 移出书架（任何位置的 data-rm 按钮） */
document.addEventListener("click",e=>{const b=e.target.closest("[data-rm]");if(!b)return;e.preventDefault();e.stopPropagation();
  const id=b.dataset.rm,t=P[id]?.title||"";const keep=removeFromShelf(id);TABS=TABS.filter(k=>k!==id);
  if(location.hash.startsWith("#/read/"+id)){const nx=TABS[0];location.hash=nx?"#/read/"+nx:"#/read";}else route();
  toastUndo(`已移出书架：${t.slice(0,40)}`,()=>{SHELF[id]=keep;saveShelf();PR=null;route();});});

/* AI 补充书目 */
document.addEventListener("click",e=>{if(e.target.closest("[data-expand]")){e.preventDefault();expandDialog();}});
let EXP={subs:null};
function expandDialog(){
  const oa=SET.oaKey||SET.proxy;
  openModal(`${mHead("往书架上补几本书","AI 会看一遍你现有的书架，找出最值得补充的几个子方向；勾选确认后，从 OpenAlex 取各方向被引最多的论文放进“想看”。")}
    <div class="m-body">
      <div class="field"><label for="ex-hint"><b>这次想补什么？</b> <span class="small-m">可留空，让 AI 自己判断</span></label><input id="ex-hint" placeholder="例如：多补一些近五年的实证研究；或者：平台经济" ></div>
      <div class="field-row"><button class="btn primary" id="ex-go">${aiReady()?"让 AI 提方案":"按研究方向生成方案"}</button>${aiReady()?"":`<span class="hint">未连接 AI，将使用引导时的子方向或书架标签。</span>`}</div>
      <div id="ex-list"></div>
    </div>
    <div class="m-foot"><label class="small-m">每个方向 <select id="ex-per"><option>2</option><option selected>3</option><option>5</option></select> 篇</label><span class="grow"></span>
      <button class="btn ghost" onclick="closeModal()">取消</button><button class="btn primary" id="ex-add" disabled>放上书架</button></div>
    ${oa?"":`<p class="hint err m-note">需要先在设置中填写 OpenAlex Key 才能取论文。</p>`}`);
  const draw=()=>{const l=$("#ex-list");if(!EXP.subs){l.innerHTML="";return;}
    l.innerHTML=EXP.subs.length?`<div class="sf-list">${EXP.subs.map((x,i)=>`<div class="sf ${x.on?"":"off"}"><label class="sf-h"><input type="checkbox" data-sf="${i}" ${x.on?"checked":""}><b>${esc(x.name)}</b></label>${x.why?`<p class="hint">${esc(x.why)}</p>`:""}<input class="sf-q" data-sq="${i}" value="${esc(x.query)}" aria-label="检索词"></div>`).join("")}</div>`:`<p class="hint">没有得到方案，换个说法再试。</p>`;
    l.querySelectorAll("[data-sf]").forEach(c=>c.onchange=()=>{EXP.subs[+c.dataset.sf].on=c.checked;c.closest(".sf").classList.toggle("off",!c.checked);});
    l.querySelectorAll("[data-sq]").forEach(i=>i.oninput=()=>EXP.subs[+i.dataset.sq].query=i.value.trim());
    $("#ex-add").disabled=!oa||!EXP.subs.some(x=>x.on);};
  EXP.subs=null;draw();
  $("#ex-go").onclick=async e=>{const b=e.currentTarget;b.disabled=true;b.textContent="正在分析书架…";
    try{EXP.subs=aiReady()?await aiExpand($("#ex-hint").value.trim()):(SET.profile?.res?.subfields||[]).map(x=>({...x,on:true})).concat(SET.profile?[]:topicKeys().slice(0,4).map(t=>({name:t,query:t,why:"来自书架标签；中文词请改成英文检索词",on:true})));}
    catch(err){toast(err.message);EXP.subs=[];}b.disabled=false;b.textContent="重新生成方案";draw();};
  $("#ex-add").onclick=async e=>{const b=e.currentTarget;const subs=EXP.subs.filter(x=>x.on&&x.query);b.disabled=true;
    try{const n=await buildStarter(subs,+$("#ex-per").value,sf=>{b.textContent=`正在检索“${sf.name}”…`;});closeModal();toast(`已放上 ${n} 本，都在“想看”里`);exploreSet=null;route();}
    catch(err){toast(err.message);b.disabled=false;b.textContent="放上书架";}};
}

/* 自动整理专题 */
let ORG=null;
async function organizeDialog(){
  ORG={groups:null,mode:"merge"};
  openModal(`${mHead("自动整理专题",aiReady()?"AI 正在阅读书架并提出分组方案，确认前不会改动任何东西。":"未连接 AI，先按论文的学科标签分组；连接 AI 后能按研究主题更细地分。")}<div class="m-body" id="org-body"><div class="wz-busy"><span class="typing">整理中…</span></div></div>
    <div class="m-foot"><label class="small-m"><input type="radio" name="orgm" value="merge" checked> 合并到现有专题</label><label class="small-m"><input type="radio" name="orgm" value="replace"> 清空后重新分组</label><span class="grow"></span>
      <button class="btn ghost" onclick="closeModal()">取消</button><button class="btn primary" id="org-apply" disabled>应用</button></div>`);
  try{ORG.groups=aiReady()?await aiOrganize():ruleOrganize();}catch(e){toast(e.message+"，已改用按标签分组");ORG.groups=ruleOrganize();}
  if($("#modal").hidden)return;
  const sub=$("#modalc>.sub");if(sub)sub.textContent=aiReady()?"这是 AI 的分组方案，点“应用”之前不会改动任何东西；应用后也可以撤销。":"按论文的学科标签分组；连接 AI 后能按研究主题更细地分。";
  const n=ORG.groups.reduce((a,g)=>a+g.ids.length,0),total=Object.keys(SHELF).filter(k=>P[k]).length;
  $("#org-body").innerHTML=`<p class="hint">分成 ${ORG.groups.length} 个专题，覆盖 ${n}/${total} 篇。专题名可以直接修改，不想要的组可以取消勾选。</p><div class="org-list">${ORG.groups.map((g,i)=>`<div class="org"><label class="sf-h"><input type="checkbox" data-og="${i}" checked><input class="org-name" data-on="${i}" value="${esc(g.name)}" aria-label="专题名"></label>${g.why?`<p class="hint">${esc(g.why)}</p>`:""}<ul>${g.ids.map(id=>`<li>${esc(shortTitle(P[id]))} <span class="small-m">${yr(P[id])}</span></li>`).join("")}</ul></div>`).join("")}</div>`;
  ORG.groups.forEach(g=>g.on=true);
  $("#org-body").querySelectorAll("[data-og]").forEach(c=>c.onchange=()=>{ORG.groups[+c.dataset.og].on=c.checked;c.closest(".org").classList.toggle("off",!c.checked);});
  $("#org-body").querySelectorAll("[data-on]").forEach(i=>i.oninput=()=>ORG.groups[+i.dataset.on].name=i.value.trim());
  document.querySelectorAll("input[name=orgm]").forEach(r=>r.onchange=()=>ORG.mode=r.value);
  $("#org-apply").disabled=false;
  $("#org-apply").onclick=()=>{const before={cols:JSON.parse(JSON.stringify(COLS)),shelf:JSON.parse(JSON.stringify(SHELF))};
    applyOrganize(ORG.groups.filter(g=>g.on&&g.name),ORG.mode);closeModal();colFilter="all";route();
    toastUndo("专题已整理",()=>{COLS=before.cols;SHELF=before.shelf;store.set("cols",COLS);saveShelf();route();});};
}

/* ================= 视图：阅览台 ================= */
let exploreSet=null,exploreOnlineRes=null;
function hubCard(p,extra,cls=""){
  const s=SHELF[p.id];
  return `<article class="hcard ${cls}"><div class="callno mono">${[esc((p.authors||"").split(",")[0]),yr(p),esc(p.venue||"")].filter(Boolean).join('<span class="dot"></span>')}</div>
    <h3><a href="#/read/${esc(p.id)}">${esc(p.title)}</a></h3>${extra||""}
    <div class="hc-acts">${s?`<span class="status ${s.st}">${STLABEL[s.st]}${s.st==="reading"?` ${s.pg}%`:""}</span>`:`<button class="btn ghost sm" data-want="${esc(p.id)}">${icon("bookmark")}想看</button>`}
      <a class="btn ghost sm" href="#/lineage/${esc(p.id)}">${icon("lineage")}脉络</a><a class="btn sm primary" href="#/read/${esc(p.id)}">${icon("book")}阅读</a></div></article>`;
}
function viewHub(){
  const all=Object.keys(SHELF).filter(k=>P[k]);
  const recent=all.filter(k=>SHELF[k].st==="reading"||SHELF[k].at).sort((a,b)=>(SHELF[b].at||SHELF[b].added||0)-(SHELF[a].at||SHELF[a].added||0)).slice(0,6);
  const want=all.filter(k=>SHELF[k].st==="todo").sort((a,b)=>(SHELF[b].added||0)-(SHELF[a].added||0));
  if(!exploreSet)exploreSet=exploreSample(3);
  const last=recent[0]&&P[recent[0]];
  if(!all.length){$("#view").innerHTML=`<div class="toolbar"><div><h1 class="h1">阅览台</h1><p class="sub">这里会显示继续阅读、想看、自由探索和 AI 推荐。</p></div></div>
    <div class="starter">
      <a class="st-card" href="#/welcome">${icon("compass")}<b>回答几个问题，生成入门书架</b><span>AI 归纳你的学科和子方向，再从 OpenAlex 找各方向的高被引论文。</span></a>
      <a class="st-card" href="#/search">${icon("search")}<b>检索并导入论文</b><span>在 OpenAlex、Crossref、Semantic Scholar 等数据库中搜索，一键放进书架。</span></a>
      <a class="st-card" href="#/shelf">${icon("up")}<b>导入本地 PDF 或 DOI</b><span>已有的 PDF 直接拖进来；有 DOI 的会自动补全信息和引用关系。</span></a>
      <a class="st-card" href="#/write">${icon("write")}<b>先写点想法</b><span>写作栏可以记录研究点子、写文稿，或导入你自己的文章。</span></a>
    </div>`;return;}
  $("#view").innerHTML=`
  <div class="toolbar"><div><h1 class="h1">阅览台</h1><p class="sub">从这里继续读、挑下一篇，或者沿着引用网络随便走走。打开的论文会以标签页形式留在阅读器顶部，随时可以关闭。</p></div>
    <div class="tb-acts"><a class="btn ghost" href="#/welcome" title="回答几个问题，重新生成入门书架">${icon("compass")}研究方向：${fieldName()}</a><a class="btn" href="#/search">${icon("search")}找新论文</a></div></div>
  ${last?`<a class="continue" href="#/read/${esc(last.id)}"><span class="c-l">继续阅读</span><b>${esc(last.title)}</b><span class="c-m">${esc(last.authors.split(",")[0])} · ${yr(last)} · 已读 ${SHELF[last.id].pg}% · ${NOTES.filter(n=>n.paper===last.id).length} 条笔记</span><span class="bar big"><i style="width:${SHELF[last.id].pg}%"></i></span></a>`:""}
  ${TABS.length?`<div class="opentabs"><span class="small-m">已打开</span>${TABS.map(k=>`<span class="pchip"><a href="#/read/${esc(k)}">${esc(shortTitle(P[k]).slice(0,32))}</a><button class="iconbtn" data-close="${esc(k)}" aria-label="关闭">${icon("x")}</button></span>`).join("")}<button class="linkbtn" id="closeall">全部关闭</button></div>`:""}
  <div class="hub">
    <section class="hsec"><h2 class="section-label">最近阅读<a href="#/shelf">书架</a></h2>
      ${recent.length?`<div class="hlist">${recent.slice(last?1:0).map(k=>`<a class="hrow" href="#/read/${esc(k)}"><span class="hr-t">${esc(P[k].title)}</span><span class="pgline"><span class="bar"><i style="width:${SHELF[k].pg}%"></i></span><span class="num small-m">${SHELF[k].pg}%</span></span></a>`).join("")||`<p class="hint">只有上面这一篇。</p>`}</div>`:`<p class="hint">还没有开始读的论文。</p>`}</section>
    <section class="hsec"><h2 class="section-label">想看 <span class="num small-m">${want.length}</span><a href="#/shelf">管理</a></h2>
      ${want.length?`<div class="hlist">${want.slice(0,6).map(k=>`<a class="hrow" href="#/read/${esc(k)}"><span class="hr-t">${esc(P[k].title)}</span><span class="small-m">${esc(P[k].authors.split(",")[0].split(" ").pop())} ${yr(P[k])}${SCORES[k]?` · AI ${SCORES[k].overall.toFixed(1)}`:""}</span></a>`).join("")}</div>`:`<p class="hint">在任何论文卡片上点“想看”，就会出现在这里。</p>`}</section>
    <section class="hsec wide"><h2 class="section-label">自由探索<span class="hs-acts"><button class="linkbtn" id="reroll">换一批</button>${SET.oaKey||SET.proxy?`<button class="linkbtn" id="exonline">在线发现</button>`:""}</span></h2>
      <p class="hint">从你的书架出发，沿引用网络走一步，随机遇见几篇还没读过的论文。</p>
      ${exploreSet.length?"":`<p class="hint">书架里的论文还没有已知的引用邻居。用 DOI 或 OpenAlex 导入的论文会带来引用关系。</p>`}<div class="hgrid">${exploreSet.map(x=>hubCard(x.p,x.via?`<p class="why">${x.dir==="up"?"被":"引用了"}你书架里的《${esc(shortTitle(P[x.via]))}》${x.dir==="up"?"引用":""}</p>`:`<p class="why">来自知识库</p>`,"ex")).join("")}</div>
      <div id="exres"></div></section>
    <section class="hsec wide"><h2 class="section-label">AI 推荐<span class="hs-acts">${AIREC&&AIREC.picks.some(x=>!inShelf(x.id))?`<button class="linkbtn" id="addall">全部加入想看</button>`:""}<button class="linkbtn" data-expand>往书架补几本</button><button class="linkbtn" id="airec">${AIREC?"重新生成":"生成推荐"}</button></span></h2>
      <div id="airecbox">${aiRecHTML()}</div></section>
  </div>`;
  bindHub();
}
function aiRecHTML(){
  if(!AIREC) return aiReady()?`<p class="hint">让 AI 读一遍你的书架，从关系网里挑出最适合下一步读的论文，并给出几个值得探索的方向。</p>`:`<p class="hint">需要先在<a href="#/settings">设置</a>中连接 AI。也可以看检索页右侧基于引用网络的“为你推荐”。</p>`;
  return `<div class="hgrid">${AIREC.picks.map(x=>hubCard(P[x.id],`<p class="why ai">${esc(x.reason)}</p>`,"ai")).join("")}</div>
    ${AIREC.directions.length?`<h3 class="dh">值得探索的方向</h3><div class="dirs">${AIREC.directions.map(d=>`<button class="dir-btn" data-q="${esc(d.query)}"><b>${esc(d.title)}</b><span>${esc(d.why)}</span><small class="mono">${esc(d.query)} →</small></button>`).join("")}</div>`:""}
    <p class="hint small-m">生成于 ${new Date(AIREC.ts).toLocaleString()} · 模型 ${esc(SET.aiModel)}</p>`;
}
function bindHub(){
  const v=$("#view");
  v.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>{closeTab(b.dataset.close);viewHub();});
  if($("#closeall"))$("#closeall").onclick=()=>{TABS=[];SET.tabs=[];saveSet();viewHub();};
  v.querySelectorAll("[data-want]").forEach(b=>b.onclick=()=>{addToShelf(b.dataset.want,"todo");toast("已加入想看");viewHub();});
  $("#reroll").onclick=()=>{exploreSet=exploreSample(3);viewHub();};
  if($("#addall"))$("#addall").onclick=()=>{let n=0;AIREC.picks.forEach(x=>{if(!inShelf(x.id)){addToShelf(x.id,"todo");n++;}});toast(`已把 ${n} 篇加入想看`);viewHub();};
  if($("#exonline"))$("#exonline").onclick=async e=>{const b=e.currentTarget;b.textContent="发现中…";
    try{const r=await exploreOnline();$("#exres").innerHTML=`<h3 class="dh">从《${esc(shortTitle(r.seed))}》出发，在 OpenAlex 发现</h3><div class="hgrid">${r.list.map(p=>hubCard(p,`<p class="why">${fmt(p.cites)} 次引用</p>`,"ex")).join("")||'<p class="hint">没有找到新的论文。</p>'}</div>`;bindHub();}
    catch(err){toast(err.message);}b.textContent="在线发现";};
  $("#airec").onclick=async e=>{if(!aiReady()){location.hash="#/settings";return;}const b=e.currentTarget;b.textContent="AI 正在挑选…";b.disabled=true;
    try{await aiRecommend();$("#airecbox").innerHTML=aiRecHTML();bindHub();b.textContent="重新生成";}catch(err){toast(err.message);b.textContent="重试";}b.disabled=false;};
  v.querySelectorAll(".dir-btn").forEach(b=>b.onclick=()=>{sState.src="online";sState.q=b.dataset.q;location.hash="#/search/"+encodeURIComponent(b.dataset.q);});
}


/* ================= 视图：新用户引导 ================= */
const WZ={step:1,a:{role:"",picked:"",want:"",base:"",goal:""},res:null,keepSeed:null,busy:false};
const ROLES=["本科生","硕士生","博士生","教师 / 研究者","从业者","兴趣自学"],GOALS=["写毕业论文","做研究 / 发论文","备考 / 课程","系统了解一个领域","工作需要"];
const POPULAR=[20,14,33,32,17,26,27,28,31,22,23,12];
function viewWelcome(){
  const a=WZ.a,st=WZ.step,chips=(list,key)=>list.map(x=>`<button class="chip" data-k="${key}" data-v="${esc(x)}" aria-pressed="${a[key]===x}">${esc(x)}</button>`).join("");
  $("#view").innerHTML=`<div class="wz">
  <div class="wz-steps">${["关于你","连接服务","AI 分析","生成书架"].map((t,i)=>`<span class="${i+1===st?"on":i+1<st?"done":""}"><i class="num">${i+1}</i>${t}</span>`).join("")}</div>
  ${st===1?`<section class="wz-card">
    <h1 class="h1">你想读哪个方向的论文？</h1><p class="sub">回答几个问题，creading 会帮你归纳学科、拆出几个子方向，并从 OpenAlex 找来各方向的高被引论文，作为你的入门书架。之后随时可以在设置里重新设定。</p>
    <div class="wz-q"><b>你的身份</b><div class="filters">${chips(ROLES,"role")}</div></div>
    <div class="wz-q"><b>大致学科 <span class="small-m">（可选，不确定就跳过）</span></b><div class="filters">${POPULAR.map(id=>{const f=FIELDS.find(x=>x.id===id);return `<button class="chip" data-k="picked" data-v="${f.zh}" aria-pressed="${a.picked===f.zh}">${f.zh}</button>`;}).join("")}<select id="wz-more" aria-label="更多学科"><option value="">更多学科…</option>${FIELDS.filter(f=>!POPULAR.includes(f.id)).map(f=>`<option ${a.picked===f.zh?"selected":""}>${f.zh}</option>`).join("")}</select></div></div>
    <div class="wz-q"><label for="wz-want"><b>具体想学什么？</b> <span class="small-m">越具体越好，中英文都可以</span></label><textarea id="wz-want" rows="3" placeholder="例如：平台经济里的反垄断问题，尤其是数据和网络效应怎么影响竞争">${esc(a.want)}</textarea></div>
    <div class="wz-q"><label for="wz-base"><b>已有基础</b> <span class="small-m">（可选）读过的书、上过的课、会的方法</span></label><textarea id="wz-base" rows="2" placeholder="例如：学过中级微观和计量，读过《产业组织理论》">${esc(a.base)}</textarea></div>
    <div class="wz-q"><b>主要目标</b><div class="filters">${chips(GOALS,"goal")}</div></div>
    <div class="wz-nav"><button class="btn ghost" id="wz-skip">跳过，自己检索导入</button><button class="btn primary" id="wz-next">下一步</button></div>
  </section>`:""}
  ${st===2?`<section class="wz-card">
    <h1 class="h1">连接两个服务</h1><p class="sub">AI 负责理解你的兴趣；OpenAlex 负责找真实存在的论文（不会让 AI 编书单）。Key 只保存在这台设备的浏览器里，两个都可以稍后再填。</p>
    <div class="wz-two">
      <div class="wz-svc ${aiReady()?"ok":""}"><b>AI 模型 ${aiReady()?"✓ 已连接":""}</b><p class="hint">推荐 DeepSeek（deepseek-flash），在 platform.deepseek.com 创建 Key。</p>
        <input id="wz-ai" type="password" placeholder="sk-…" value="${esc(SET.aiKey)}" aria-label="AI API Key"></div>
      <div class="wz-svc ${SET.oaKey||SET.proxy?"ok":""}"><b>OpenAlex ${SET.oaKey||SET.proxy?"✓ 已连接":""}</b><p class="hint">免费。在 <a href="https://openalex.org/settings/api" target="_blank" rel="noopener">openalex.org/settings/api</a> 注册后复制 Key。</p>
        <input id="wz-oa" type="password" placeholder="OpenAlex API Key" value="${esc(SET.oaKey)}" aria-label="OpenAlex API Key"></div>
    </div>
    <p class="hint">没有 AI 也能继续：会直接使用你选的学科，并把你填写的内容作为检索词。</p>
    <div class="wz-nav"><button class="btn ghost" id="wz-back">上一步</button><button class="btn primary" id="wz-next">${aiReady()?"开始分析":"继续"}</button></div>
  </section>`:""}
  ${st===3?`<section class="wz-card">
    <h1 class="h1">${WZ.busy?"正在分析你的兴趣…":"这是 AI 的理解，你可以修改"}</h1>
    ${WZ.busy?`<div class="wz-busy"><span class="typing">AI 正在归纳学科和子方向</span></div>`:WZ.res?`
    <p class="wz-sum">${esc(WZ.res.summary||"")}</p>
    <div class="wz-q"><label for="wz-field"><b>学科</b></label><select id="wz-field">${FIELDS.map(f=>`<option value="${f.id}" ${f.id===WZ.res.field?"selected":""}>${f.zh}</option>`).join("")}</select>
      <span class="small-m">${WZ.res.level?`建议起点：${esc(WZ.res.level)}`:""}</span></div>
    <div class="wz-q"><b>子方向</b> <span class="small-m">每个子方向会成为书架上的一个专题；可以修改英文检索词</span>
      <div class="sf-list">${WZ.res.subfields.map((x,i)=>`<div class="sf ${x.on?"":"off"}"><label class="sf-h"><input type="checkbox" data-sf="${i}" ${x.on?"checked":""}><b>${esc(x.name)}</b></label><p class="hint">${esc(x.why||"")}</p><input class="sf-q" data-sq="${i}" value="${esc(x.query)}" aria-label="${esc(x.name)} 的检索词"></div>`).join("")}
      <button class="btn ghost sm" id="sf-add">${icon("plus")}添加子方向</button></div></div>
    ${WZ.res.advice?`<div class="review"><h4>学习路径建议</h4><p>${esc(WZ.res.advice)}</p></div>`:""}`:`<p class="ai-err">${esc(WZ.err||"")}</p>`}
    <div class="wz-nav"><button class="btn ghost" id="wz-back">上一步</button>${WZ.busy?"":`<button class="btn primary" id="wz-next">下一步</button>`}</div>
  </section>`:""}
  ${st===4?`<section class="wz-card">
    <h1 class="h1">生成你的入门书架</h1>
    <p class="sub">方向：<b>${esc(fieldName())}</b>。将为 ${WZ.res.subfields.filter(x=>x.on).length} 个子方向各找 3 篇高被引论文，放进“想看”。</p>
    <label class="wz-check"><input type="checkbox" id="wz-keep" ${WZ.keepSeed?"checked":""}> 同时载入经济学示例库（27 篇演示用经典与示例笔记）</label>
    ${SET.oaKey||SET.proxy?"":`<p class="hint err">还没有 OpenAlex Key，无法自动找论文。会先建好专题，你可以稍后在检索中导入；或<button class="linkbtn" id="wz-back2">返回填写</button>。</p>`}
    <div id="wz-log" class="wz-log"></div>
    <div class="wz-nav"><button class="btn ghost" id="wz-back">上一步</button><button class="btn primary" id="wz-go">${SET.oaKey||SET.proxy?"生成书架":"完成设置"}</button></div>
  </section>`:""}
  </div>`;
  bindWelcome();
}
function bindWelcome(){
  const v=$("#view"),a=WZ.a;
  v.querySelectorAll(".chip[data-k]").forEach(b=>b.onclick=()=>{a[b.dataset.k]=a[b.dataset.k]===b.dataset.v?"":b.dataset.v;viewWelcome();});
  if($("#wz-more"))$("#wz-more").onchange=e=>{a.picked=e.target.value;};
  const keep=()=>{if($("#wz-want"))a.want=$("#wz-want").value.trim();if($("#wz-base"))a.base=$("#wz-base").value.trim();
    if($("#wz-ai")&&$("#wz-ai").value.trim()!==SET.aiKey){SET.aiKey=$("#wz-ai").value.trim();if(!SET.aiPreset)SET.aiPreset="deepseek";}
    if($("#wz-oa"))SET.oaKey=$("#wz-oa").value.trim();
    if(WZ.res){v.querySelectorAll("[data-sq]").forEach(i=>WZ.res.subfields[+i.dataset.sq].query=i.value.trim());if($("#wz-field"))WZ.res.field=+$("#wz-field").value;}
    saveSet();counts();};
  if($("#wz-skip"))$("#wz-skip").onclick=()=>{SET.onboarded=true;saveSet();location.hash="#/read";};
  if($("#wz-back"))$("#wz-back").onclick=()=>{keep();WZ.step--;viewWelcome();};
  if($("#wz-back2"))$("#wz-back2").onclick=()=>{WZ.step=2;viewWelcome();};
  v.querySelectorAll("[data-sf]").forEach(c=>c.onchange=()=>{keep();WZ.res.subfields[+c.dataset.sf].on=c.checked;viewWelcome();});
  if($("#sf-add"))$("#sf-add").onclick=()=>{keep();WZ.res.subfields.push({name:"新方向 "+(WZ.res.subfields.length+1),query:"",why:"",on:true});viewWelcome();};
  if($("#wz-next"))$("#wz-next").onclick=async()=>{keep();
    if(WZ.step===1){if(!a.want&&!a.picked){toast("至少选一个学科，或写一句想学什么");return;}WZ.step=2;viewWelcome();return;}
    if(WZ.step===2){WZ.step=3;WZ.err="";
      if(aiReady()){WZ.busy=true;viewWelcome();try{WZ.res=await aiProfile(a);}catch(e){WZ.err=e.message+"。已改用你的选择继续。";WZ.res=null;}WZ.busy=false;}
      if(!WZ.res){const f=FIELDS.find(x=>x.zh===a.picked)||FIELDS[0];const parts=(a.want||f.en).split(/[,，、;；\n]/).map(x=>x.trim()).filter(Boolean).slice(0,4);
        WZ.res={field:f.id,summary:a.want?`你想了解：${a.want}`:`方向：${f.zh}`,level:"",advice:"",subfields:parts.map(x=>({name:x.slice(0,12),query:/[一-鿿]/.test(x)?f.en:x,why:/[一-鿿]/.test(x)?"中文关键词在 OpenAlex 检索效果较差，建议改成英文":"",on:true}))};}
      viewWelcome();return;}
    if(WZ.step===3){SET.field=WZ.res.field;saveSet();if(WZ.keepSeed===null)WZ.keepSeed=false;WZ.step=4;viewWelcome();}
  };
  if($("#wz-keep"))$("#wz-keep").onchange=e=>{WZ.keepSeed=e.target.checked;};
  if($("#wz-go"))$("#wz-go").onclick=async e=>{const b=e.currentTarget;b.disabled=true;
    setSeedOff(!WZ.keepSeed);
    const subs=WZ.res.subfields.filter(x=>x.on&&x.query);const log=$("#wz-log");
    if(SET.oaKey||SET.proxy){try{const n=await buildStarter(subs,3,sf=>{log.insertAdjacentHTML("beforeend",`<p>正在检索「${esc(sf.name)}」：<span class="mono">${esc(sf.query)}</span></p>`);});
        log.insertAdjacentHTML("beforeend",`<p class="ok-s">已加入 ${n} 篇论文 ✓</p>`);}catch(err){log.insertAdjacentHTML("beforeend",`<p class="ai-err">${esc(err.message)}</p>`);}}
    else{subs.forEach(sf=>{if(!COLS.some(c=>c.name===sf.name))COLS.push({id:"c"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),name:sf.name});});store.set("cols",COLS);}
    SET.onboarded=true;SET.profile={a:WZ.a,res:WZ.res,ts:Date.now()};SET.econ=true;saveSet();AIREC=null;store.set("airec",null);exploreSet=null;rebuild();counts();
    setTimeout(()=>{location.hash="#/shelf";},SET.oaKey||SET.proxy?900:0);};
}

/* ================= 视图：脉络（代际） ================= */
let linSel=null;
function generations(f){
  const seen=new Set([f]);const take=arr=>{const out=[...new Set(arr)].filter(x=>P[x]&&!seen.has(x));out.forEach(x=>seen.add(x));
    return out.sort((a,b)=>(P[b].cites||0)-(P[a].cites||0)).slice(0,14).sort((a,b)=>(P[a].year||0)-(P[b].year||0));};
  const g={};g[-1]=take(P[f].refs||[]);g[1]=take(citers(f));g[-2]=take(g[-1].flatMap(x=>P[x].refs||[]));g[2]=take(g[1].flatMap(citers));g[0]=[f];return g;
}
function viewLineage(id){
  const p=P[id];if(!p)return notFound();
  $("#nav-lin").href="#/lineage/"+id;linSel=id;
  SET.linHist=[id,...(SET.linHist||[]).filter(x=>x!==id&&P[x])].slice(0,6);saveSet();
  const g=generations(id);
  const COLSG=[[-2,"祖辈","上游第 2 代"],[-1,"父辈","本文引用"],[0,"本文",""],[1,"子代","引用本文"],[2,"孙代","下游第 2 代"]];
  const total=Object.values(g).flat().length;
  $("#view").innerHTML=`
  <div class="lin-head">
    <div><h1 class="h1">知识脉络</h1><p class="sub">以《${esc(p.title)}》为中心：向上追溯它引用的文献，向下展开引用它的文献，当前 <span class="num">${total}</span> 篇。<b>双击任意节点</b>即可把它设为新的中心。</p></div>
    <div class="lin-acts">${p.oa?`<button class="btn" id="expand">${icon("globe")}从 OpenAlex 展开上下游</button>`:""}
      <div class="legend"><span><i style="background:var(--up)"></i>上游</span><span><i style="background:var(--accent)"></i>下游</span></div>
      <button class="btn ghost icon-only" data-toggle="detailC" title="收起/展开详情栏" aria-label="收起或展开详情栏">${icon("panel")}</button></div>
  </div>
  <div class="center-bar">
    <form id="cform" class="g-find wide">${icon("target")}<label class="sr" for="cin">切换中心论文</label><input id="cin" list="clist" placeholder="切换中心：输入标题、作者或年份…" autocomplete="off"><datalist id="clist">${ALL().map(q=>`<option value="${esc(q.title)}">${esc((q.authors||"").split(",")[0])} · ${yr(q)}</option>`).join("")}</datalist></form>
    <div class="hist">${(SET.linHist||[]).filter(x=>x!==id).map(x=>`<a class="chip" href="#/lineage/${esc(x)}" title="${esc(P[x].title)}">↺ ${esc(shortTitle(P[x]).slice(0,22))}</a>`).join("")}</div>
  </div>
  <div class="lin-wrap">
    <div class="canvas" id="canvas">
      <svg class="edges" id="edges" aria-hidden="true"></svg>
      <div class="cols">${COLSG.map(([k,name,desc])=>`
        <div class="col"><div class="col-h"><b>${name}</b><span>${desc} <span class="num">${g[k].length||""}</span></span></div>
        <div class="colbody">${g[k].length?g[k].map(x=>{const q=P[x],dir=k<0?"up":k>0?"down":"focus";return `
          <button class="node ${dir}${inShelf(x)?" mine":""}" data-id="${esc(x)}" data-g="${k}" title="单击查看详情，双击设为中心"><span class="y"><span>${yr(q)}</span><span>${SCORES[x]?"AI "+SCORES[x].overall.toFixed(1):fmt(q.cites)}</span></span><span class="n">${esc(shortTitle(q))}</span></button>`}).join(""):`<p class="muted-s" style="text-align:center">${k===0?"":"暂无已知文献"}</p>`}</div></div>`).join("")}
      </div>
    </div>
    <aside class="detail" id="detail" aria-live="polite">${rz("detail",-1,240,520,"详情栏宽度")}<div id="dbody"></div></aside>
  </div>`;
  const cv=$("#canvas");
  cv.querySelectorAll(".node").forEach(n=>{
    n.onmouseenter=n.onfocus=()=>lightPath(n.dataset.id);
    n.onmouseleave=n.onblur=()=>cv.classList.remove("dim");
    n.onclick=()=>{linSel=n.dataset.id;renderDetail(id);if(UI.detailC)toggleUI("detailC");};
    n.ondblclick=()=>{if(n.dataset.id!==id)location.hash="#/lineage/"+n.dataset.id;};
  });
  $("#cform").onsubmit=e=>{e.preventDefault();const v=$("#cin").value.trim().toLowerCase();if(!v)return;
    const hit=ALL().find(q=>q.title.toLowerCase()===v)||ALL().find(q=>(q.title+" "+q.authors+" "+q.year).toLowerCase().includes(v));
    if(hit)location.hash="#/lineage/"+hit.id;else toast("没有找到这篇论文，可先在检索中导入");};
  $("#cin").onchange=()=>$("#cform").requestSubmit();
  if($("#expand"))$("#expand").onclick=()=>expandOnline(id);
  requestAnimationFrame(()=>{drawEdges(g,true);renderDetail(id);});
}
async function expandOnline(id){
  const b=$("#expand");b.disabled=true;b.innerHTML=`${icon("globe")}正在获取…`;
  try{const p=P[id],refs=(p.refs||[]).slice(0,50);
    const [up,down]=await Promise.all([refs.length?oa("works",{filter:"openalex_id:"+refs.join("|"),per_page:50,select:OA_SELECT}):{results:[]},oa("works",{filter:"cites:"+id,sort:"cited_by_count:desc",per_page:30,select:OA_SELECT})]);
    putCache([...up.results,...down.results].map(mapWork));toast(`已获取 ${up.results.length} 篇上游、${down.results.length} 篇下游文献`);viewLineage(id);
  }catch(e){toast(e.message);b.disabled=false;b.innerHTML=`${icon("globe")}重试展开`;}
}
const shortTitle=q=>{const t=q.title.split(/:\s/)[0];return t.length>58?t.slice(0,56)+"…":t;};
function edgeList(g){const e=[];for(const k of [-2,-1,0,1])for(const a of g[k])for(const b of g[k+1])if((P[b].refs||[]).includes(a))e.push([a,b,k<0?"up":"down",k]);return e;}
function drawEdges(g,animate){
  const cv=$("#canvas"),svg=$("#edges");if(!cv)return;const cols=cv.querySelector(".cols");svg.style.width=cols.scrollWidth+"px";svg.style.height=cols.scrollHeight+"px";
  const base=cols.getBoundingClientRect();
  const pos=id=>{const r=cv.querySelector(`.node[data-id="${CSS.escape(id)}"]`).getBoundingClientRect();return{l:r.left-base.left,r:r.right-base.left,y:r.top-base.top+r.height/2};};
  svg.innerHTML=edgeList(g).map(([a,b,dir,k])=>{const A=pos(a),B=pos(b),x1=A.r,x2=B.l,dx=(x2-x1)*.5;
    return `<path class="${dir}${animate?" draw":""}" data-a="${esc(a)}" data-b="${esc(b)}" pathLength="1" style="animation-delay:${(k+2)*120}ms" d="M${x1},${A.y} C${x1+dx},${A.y} ${x2-dx},${B.y} ${x2},${B.y}"/>`;}).join("");
}
function lightPath(id){
  const cv=$("#canvas");cv.classList.add("dim");const paths=[...cv.querySelectorAll("svg.edges path")],up=new Set([id]),down=new Set([id]);let grew=true;
  while(grew){grew=false;paths.forEach(p=>{if(up.has(p.dataset.b)&&!up.has(p.dataset.a)){up.add(p.dataset.a);grew=true;}if(down.has(p.dataset.a)&&!down.has(p.dataset.b)){down.add(p.dataset.b);grew=true;}});}
  const lit=new Set([...up,...down]);cv.querySelectorAll(".node").forEach(n=>n.classList.toggle("lit",lit.has(n.dataset.id)));
  paths.forEach(p=>p.classList.toggle("lit",(up.has(p.dataset.a)&&up.has(p.dataset.b))||(down.has(p.dataset.a)&&down.has(p.dataset.b))));
}
function detailHTML(q,relTag,focus){
  const pr=pagerank(),rel=relevance(q.id),nn=NOTES.filter(n=>n.paper===q.id).length;
  return `${relTag}<h3>${esc(q.title)}</h3><div class="d-auth">${esc(q.authors)}</div>
    <div class="stats3"><div><b>${fmt(q.cites)}</b><small>引用</small></div><div><b>#${pr.rank[q.id]}</b><small title="在 ${pr.n} 篇已知文献中的 PageRank 排名">核心度</small></div><div><b>${rel.score?rel.score.toFixed(1):"—"}</b><small>关联度</small></div></div>
    ${rel.why.length&&!inShelf(q.id)?`<p class="why">${rel.why.map(esc).join("；")}</p>`:""}
    <div class="d-score">${scoreBlock(q.id,true)}</div>
    <p class="d-sum">${esc(q.sum)}</p>
    <dl><dt>发表</dt><dd>${venueYear(q)}</dd><dt>编号</dt><dd class="mono">${esc(callno(q))}</dd><dt>书架</dt><dd>${inShelf(q.id)?STLABEL[SHELF[q.id].st]+(nn?` · ${nn} 条笔记`:""):"未收藏"}</dd></dl>
    <div class="acts">${inShelf(q.id)?`<a class="btn primary" href="#/read/${esc(q.id)}">${icon("book")}阅读</a>`:`<button class="btn primary" data-add="${esc(q.id)}">${icon("bookmark")}想看</button>`}
      ${q.id!==focus?`<a class="btn" href="#/lineage/${esc(q.id)}">${icon("target")}设为中心</a>`:""}${dlBtn(q)}</div>${outLinks(q,true)}`;
}
function renderDetail(focus){
  const q=P[linSel],d=$("#dbody");if(!d)return;
  $("#canvas").querySelectorAll(".node").forEach(n=>n.classList.toggle("sel",n.dataset.id===linSel));
  const g=+(($("#canvas").querySelector(`.node[data-id="${CSS.escape(linSel)}"]`)||{dataset:{g:0}}).dataset.g);
  const rel=g<0?["up",g===-1?"被本文直接引用":"上游第 2 代"]:g>0?["down",g===1?"直接引用了本文":"下游第 2 代"]:["self","当前中心"];
  d.innerHTML=detailHTML(q,`<span class="rel ${rel[0]}">${rel[1]}</span>`,focus);
  d.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{addToShelf(b.dataset.add);toast("已加入书架");renderDetail(focus);});
  bindScore(d,()=>renderDetail(focus));
}
let rzT;addEventListener("resize",()=>{clearTimeout(rzT);rzT=setTimeout(()=>{const m=location.hash.match(/^#\/lineage\/([^/]+)/);if(m&&P[decodeURIComponent(m[1])])drawEdges(generations(decodeURIComponent(m[1])),false);if(location.hash.startsWith("#/graph"))buildGraph();},150);});

/* ================= 视图：关系网（论文 / 学者 / 学科） ================= */
const G={mode:"paper",size:"core",color:"status",scope:"near",cluster:false,time:false,sel:null,q:""};
let sim=null;
let _topics=null;function topicKeys(){if(_topics)return _topics;const c={};ALL().filter(p=>!p.oa||inShelf(p.id)).forEach(p=>{const t=(p.tags||[])[0];if(t)c[t]=(c[t]||0)+1});return _topics=Object.keys(c).sort((a,b)=>c[b]-c[a]);}
const canonName=n=>{const s=SCHOLARS[n];return s&&s.alias?s.alias:n;};
const authorsOf=p=>(p.authors||"").split(/,\s*/).map(x=>x.trim()).filter(x=>x&&!/^et al\.?$/.test(x)&&x!=="我"&&x!=="本地导入").map(canonName);
function peopleGraph(){
  const people={},links={};const L=(a,b,k)=>{if(a===b)return;const key=a<b?a+"|"+b:b+"|"+a;const l=links[key]=links[key]||{source:a<b?a:b,target:a<b?b:a,co:0,cite:0};l[k]++;};
  const papers=ALL().filter(p=>!p.oa||inShelf(p.id)||G.scope==="all");
  papers.forEach(p=>{const au=authorsOf(p);au.forEach(a=>{const x=people[a]=people[a]||{id:a,papers:[],cites:0,fields:{}};x.papers.push(p.id);x.cites+=p.cites||0;(p.tags||[]).forEach(t=>x.fields[t]=(x.fields[t]||0)+1);});
    for(let i=0;i<au.length;i++)for(let j=i+1;j<au.length;j++)L(au[i],au[j],"co");});
  papers.forEach(p=>(p.refs||[]).forEach(r=>{if(!P[r])return;authorsOf(p).forEach(a=>authorsOf(P[r]).forEach(b=>{if(people[a]&&people[b])L(a,b,"cite")}));}));
  return {nodes:Object.values(people),links:Object.values(links)};
}
function fieldGraph(){
  const F={},links={};const L=(a,b,k)=>{if(a===b)return;const key=a<b?a+"|"+b:b+"|"+a;const l=links[key]=links[key]||{source:a<b?a:b,target:a<b?b:a,co:0,cite:0};l[k]++;};
  const papers=ALL().filter(p=>!p.oa||inShelf(p.id));
  papers.forEach(p=>{const ts=p.tags||[];ts.forEach(t=>{const f=F[t]=F[t]||{id:t,papers:[],cites:0};f.papers.push(p.id);f.cites+=p.cites||0;});for(let i=0;i<ts.length;i++)for(let j=i+1;j<ts.length;j++)L(ts[i],ts[j],"co");});
  papers.forEach(p=>(p.refs||[]).forEach(r=>{if(!P[r])return;(p.tags||[]).forEach(a=>(P[r].tags||[]).forEach(b=>{if(F[a]&&F[b])L(a,b,"cite")}));}));
  return {nodes:Object.values(F),links:Object.values(links)};
}
async function viewGraph(){
  const M={paper:"论文",person:"学者",field:"学科"};
  const sub={paper:"每个圆点是一篇论文，连线表示引用。圆点越大越重要；黄色虚线圈是根据书架推荐的文献。",
    person:"每个圆点是一位学者，实线表示合作，虚线表示学术影响（一方的论文引用了另一方）。圆点大小表示所著论文的总引用；金色描边为诺贝尔经济学奖得主。",
    field:"每个圆点是一个学科方向，连线表示同一篇论文横跨两个方向，或一个方向的论文引用另一个方向。圆点大小表示论文数。"};
  $("#view").innerHTML=`
  <div class="lin-head"><div><h1 class="h1">关系网</h1><p class="sub">${sub[G.mode]} 拖动节点、滚轮缩放、点击查看详情。</p></div>
    <div class="lin-acts"><div class="seg" id="gmode">${Object.entries(M).map(([k,v])=>`<button data-m="${k}" aria-pressed="${G.mode===k}">${v}</button>`).join("")}</div>
    <button class="btn ghost icon-only" data-toggle="detailC" title="收起/展开详情栏" aria-label="收起或展开详情栏">${icon("panel")}</button></div></div>
  <div class="g-tools" id="gtools">
    ${G.mode==="paper"?`<label>大小 <select id="g-size"><option value="core">核心度（PageRank）</option><option value="ai">AI 评分</option><option value="cites">引用数</option><option value="rel">与我的书架关联</option></select></label>
    <label>着色 <select id="g-color"><option value="status">阅读状态</option><option value="topic">学科</option><option value="year">年代</option></select></label>
    <div class="seg" id="g-scope" role="group" aria-label="视野">${[["mine","我的书架"],["near","+ 引用邻居"],["all","+ 学科经典"]].map(([k,l])=>`<button data-sc="${k}" aria-pressed="${G.scope===k}">${l}</button>`).join("")}</div>
    <button class="chip" id="g-cluster" aria-pressed="${G.cluster}">按学科聚拢</button>
    <button class="chip" id="g-time" aria-pressed="${G.time}">按年份排布</button>`:`<span class="hint">数据来自你的知识库：导入的论文越多，${G.mode==="person"?"学者":"学科"}网络越完整。</span>`}
    <span class="grow"></span>
    <label class="g-find">${icon("search")}<span class="sr">在关系网中查找</span><input id="g-q" placeholder="查找${M[G.mode]}" value="${esc(G.q)}"></label>
  </div>
  <div class="lin-wrap">
    <div class="gbox" id="gbox"><div class="empty" id="gload"><h4>正在绘制关系网…</h4></div><div class="g-legend" id="glegend"></div></div>
    <aside class="detail" id="gdetail" aria-live="polite">${rz("detail",-1,240,520,"详情栏宽度")}<div id="dbody"></div></aside>
  </div>`;
  $("#gmode").onclick=e=>{const b=e.target.closest("[data-m]");if(b){G.mode=b.dataset.m;G.sel=null;G.q="";viewGraph();}};
  if(G.mode==="paper"){
    $("#g-scope").onclick=async e=>{const b=e.target.closest("[data-sc]");if(!b)return;G.scope=b.dataset.sc;$("#g-scope").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));
      if(G.scope==="all"&&!CACHE.some(p=>p.ctx)&&(SET.oaKey||SET.proxy)){toast(`正在从 OpenAlex 载入${fieldName()}高被引经典…`);try{const n=await loadClassics();toast(`已载入 ${n} 篇经典`);}catch(err){toast(err.message);}}
      else if(G.scope==="all"&&!(SET.oaKey||SET.proxy))toast("填写 OpenAlex Key 后，“学科经典”会载入该学科被引最多的 100 篇论文");
      buildGraph();};
    $("#g-cluster").onclick=e=>{G.cluster=!G.cluster;e.currentTarget.setAttribute("aria-pressed",G.cluster);buildGraph();};
    ["size","color"].forEach(k=>{const s=$("#g-"+k);s.value=G[k];s.onchange=()=>{G[k]=s.value;k==="color"?redrawGraphColors():buildGraph();};});
    $("#g-time").onclick=e=>{G.time=!G.time;e.currentTarget.setAttribute("aria-pressed",G.time);buildGraph();};}
  $("#g-q").oninput=e=>{G.q=e.target.value;markFind();};
  try{await loadScript(D3);}catch(e){$("#gload").innerHTML=`<h4>关系网组件加载失败</h4><p>${esc(e.message)}，请检查网络后刷新。</p>`;return;}
  buildGraph();
}
function nodeColor(d){
  if(G.mode==="person"){const f=Object.entries(d.fields||{}).sort((a,b)=>b[1]-a[1])[0]?.[0];const i=topicKeys().indexOf(f);return i>=0&&i<6?`var(--c${i+1})`:"var(--faint)";}
  if(G.mode==="field"){const i=topicKeys().indexOf(d.id);return i>=0&&i<6?`var(--c${i+1})`:"var(--faint)";}
  const p=d.p;
  if(G.color==="status"){const s=SHELF[p.id];return s?(s.st==="done"?"var(--accent)":s.st==="reading"?"var(--c3)":"var(--up)"):"var(--surface-2)";}
  if(G.color==="topic"){const t=(p.tags||[])[0];if(!t)return "var(--surface-2)";const i=topicKeys().indexOf(t);return i>=0&&i<6?`var(--c${i+1})`:"var(--faint)";}
  const y=p.year||2000,k=Math.max(0,Math.min(1,(y-1930)/(2026-1930)));return `color-mix(in oklab, var(--up) ${Math.round((1-k)*100)}%, var(--accent))`;
}
function legendHTML(){
  if(G.mode==="person")return topicKeys().slice(0,6).map((t,i)=>`<span><i style="background:var(--c${i+1})"></i>${esc(t)}</span>`).join("")+`<span><i class="ring gold"></i>诺奖得主</span><span><i class="ln"></i>合作</span><span><i class="ln dash"></i>影响</span>`;
  if(G.mode==="field")return `<span>圆点大小 = 论文数；连线粗细 = 关联强度</span>`;
  if(G.color==="status")return [["var(--accent)","已读"],["var(--c3)","在读"],["var(--up)","待读"],["var(--surface-2)","未收藏"]].map(([c,l])=>`<span><i style="background:${c}"></i>${l}</span>`).join("")+`<span><i class="ring"></i>推荐</span>`;
  if(G.color==="topic")return topicKeys().slice(0,6).map((t,i)=>`<span><i style="background:var(--c${i+1})"></i>${esc(t)}</span>`).join("")+`<span><i style="background:var(--faint)"></i>其他</span>`;
  return `<span><i style="background:var(--up)"></i>较早</span><span><i style="background:var(--accent)"></i>较新</span>`;
}
function buildGraph(){
  const box=$("#gbox");if(!box||!window.d3)return;if(sim)sim.stop();_topics=null;
  const d3=window.d3,pr=pagerank();let nodes,links;
  if(G.mode==="paper"){
    const reco=new Set(recommend(6).map(x=>x.p.id)),mineSet=new Set(Object.keys(SHELF).filter(k=>P[k]));let list;
    if(G.scope==="mine")list=ALL().filter(p=>mineSet.has(p.id));
    else if(G.scope==="near"){const s=new Set([...mineSet,...reco]);mineSet.forEach(k=>{(P[k].refs||[]).forEach(r=>{if(P[r])s.add(r)});citers(k).forEach(c=>s.add(c));});list=ALL().filter(p=>s.has(p.id));}
    else list=ALL();
    const ids=new Set(list.map(p=>p.id)),maxC=Math.max(1,...list.map(p=>p.cites||0)),maxR=Math.max(1,...list.map(p=>relevance(p.id).score));
    const rOf=p=>{let k=G.size==="core"?pr.score[p.id]:G.size==="cites"?Math.log1p(p.cites||0)/Math.log1p(maxC):G.size==="ai"?(SCORES[p.id]?SCORES[p.id].overall/10:.05):inShelf(p.id)?.45:relevance(p.id).score/maxR;return 5+22*Math.sqrt(Math.max(0,k));};
    nodes=list.map(p=>{const m=mineSet.has(p.id);return {id:p.id,p,label:shortTitle(p),r:rOf(p)*(m?1:.72),cls:(reco.has(p.id)?" reco":"")+(m?" mine":" ctx")};});
    links=[];nodes.forEach(n=>(n.p.refs||[]).forEach(t=>{if(ids.has(t))links.push({source:n.id,target:t,w:1,kind:"cite"})}));
  }else{
    const gdata=G.mode==="person"?peopleGraph():fieldGraph();const mx=Math.max(1,...gdata.nodes.map(n=>G.mode==="person"?n.cites:n.papers.length));
    nodes=gdata.nodes.map(n=>Object.assign(n,{label:n.id,r:(G.mode==="person"?6:10)+(G.mode==="person"?20:26)*Math.sqrt((G.mode==="person"?n.cites:n.papers.length)/mx),cls:G.mode==="person"&&(SCHOLARS[n.id]?.nobel)?" nobel":""}));
    links=gdata.links.map(l=>Object.assign(l,{w:l.co*2+l.cite,kind:l.co?"co":"cite"}));
  }
  const W=box.clientWidth,H=box.clientHeight;box.querySelector("svg")?.remove();$("#gload")?.remove();
  if(!nodes.length){box.insertAdjacentHTML("afterbegin",`<div class="empty" id="gload"><h4>这里还没有节点</h4><p>${Object.keys(SHELF).length?"切换到更大的视野，或导入更多带引用关系的论文。":"先往书架里放几篇论文。"}</p><a class="btn primary" href="${Object.keys(SHELF).length?"#/search":"#/welcome"}">${Object.keys(SHELF).length?"检索论文":"生成入门书架"}</a></div>`);$("#glegend").innerHTML="";$("#dbody").innerHTML="";return;}
  const svg=d3.select(box).insert("svg",":first-child").attr("class","gsvg mode-"+G.mode).attr("width",W).attr("height",H).attr("role","img").attr("aria-label",`关系网：${nodes.length} 个节点，${links.length} 条连线`);
  svg.append("defs").html(`<marker id="arr" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--line-strong)"/></marker>`);
  const root=svg.append("g");
  const zoom=d3.zoom().scaleExtent([.3,4]).on("zoom",e=>{root.attr("transform",e.transform);svg.classed("zoomed",e.transform.k>1.4);});
  svg.call(zoom).on("dblclick.zoom",null);
  const fit=ms=>{if(!nodes.length)return;const xs=nodes.map(n=>n.x),ys=nodes.map(n=>n.y),x0=Math.min(...xs)-50,x1=Math.max(...xs)+50,y0=Math.min(...ys)-40,y1=Math.max(...ys)+50;
    const k=Math.max(.3,Math.min(1.6,.92*Math.min(W/(x1-x0),H/(y1-y0))));svg.transition().duration(ms).call(zoom.transform,d3.zoomIdentity.translate(W/2-k*(x0+x1)/2,H/2-k*(y0+y1)/2).scale(k));};
  const maxW=Math.max(1,...links.map(l=>l.w));
  const link=root.append("g").attr("class","glinks").selectAll("line").data(links).join("line").attr("class",d=>"k-"+d.kind).attr("stroke-width",d=>G.mode==="paper"?1:1+3*d.w/maxW);
  const node=root.append("g").selectAll("g").data(nodes).join("g").attr("class",d=>"gnode"+d.cls).attr("tabindex",0).attr("role","button").attr("aria-label",d=>d.label);
  const lblN=G.mode==="field"?99:G.mode==="person"?14:8,cut=[...nodes].sort((a,b)=>b.r-a.r)[Math.min(nodes.length-1,lblN-1)]?.r||0;
  node.classed("lbl",d=>G.mode==="paper"?(d.cls.includes("mine")&&nodes.length<60)||d.r>=cut:d.r>=cut);
  node.append("circle").attr("r",d=>d.r);
  node.append("text").attr("dy",d=>d.r+13).attr("text-anchor","middle").text(d=>d.label.length>28?d.label.slice(0,27)+"…":d.label);
  const years=nodes.map(n=>n.p?.year).filter(Boolean),x=d3.scaleLinear().domain([Math.min(...years,1930),Math.max(...years,2024)]).range([70,W-70]);
  const time=G.mode==="paper"&&G.time;
  const clu=G.mode==="paper"&&G.cluster&&!time,ck=topicKeys().slice(0,6),R=Math.min(W,H)*.32;
  const cpos=t=>{const i=ck.indexOf(t);if(i<0)return {x:W/2,y:H/2};const a=-Math.PI/2+i*2*Math.PI/ck.length;return {x:W/2+R*1.25*Math.cos(a),y:H/2+R*Math.sin(a)};};
  if(clu){const cl=root.insert("g",":first-child").attr("class","clabels");ck.forEach(t=>{const c=cpos(t);cl.append("text").attr("x",c.x).attr("y",c.y-R*.42).attr("text-anchor","middle").text(t);});}
  sim=d3.forceSimulation(nodes).alphaDecay(.035)
    .force("link",d3.forceLink(links).id(d=>d.id).distance(d=>60+d.source.r+d.target.r).strength(G.mode==="paper"?.2:.35))
    .force("charge",d3.forceManyBody().strength(d=>-280-d.r*18))
    .force("collide",d3.forceCollide(d=>d.r+12))
    .force("x",d3.forceX(d=>time&&d.p?.year?x(d.p.year):clu?cpos((d.p?.tags||[])[0]).x:W/2).strength(time?.9:clu?.22:.05))
    .force("y",d3.forceY(d=>clu?cpos((d.p?.tags||[])[0]).y:H/2).strength(time?.08:clu?.22:.06));
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tick=()=>{link.attr("x1",d=>d.source.x).attr("y1",d=>d.source.y)
      .attr("x2",d=>{if(G.mode!=="paper")return d.target.x;const dx=d.target.x-d.source.x,dy=d.target.y-d.source.y,l=Math.hypot(dx,dy)||1;return d.target.x-dx/l*(d.target.r+2)})
      .attr("y2",d=>{if(G.mode!=="paper")return d.target.y;const dx=d.target.x-d.source.x,dy=d.target.y-d.source.y,l=Math.hypot(dx,dy)||1;return d.target.y-dy/l*(d.target.r+2)});
    node.attr("transform",d=>`translate(${d.x},${d.y})`);};
  if(reduce){sim.stop();for(let i=0;i<300;i++)sim.tick();tick();fit(0);}else{sim.on("tick",tick);let fitted=false;sim.on("tick.fit",()=>{if(!fitted&&sim.alpha()<.12){fitted=true;fit(500);}});}
  node.call(d3.drag().on("start",(e,d)=>{if(!e.active)sim.alphaTarget(.2).restart();d.fx=d.x;d.fy=d.y;}).on("drag",(e,d)=>{d.fx=e.x;d.fy=e.y;}).on("end",(e,d)=>{if(!e.active)sim.alphaTarget(0);d.fx=null;d.fy=null;}));
  const nb=id=>{const s=new Set([id]);links.forEach(l=>{const a=l.source.id,b=l.target.id;if(a===id)s.add(b);if(b===id)s.add(a)});return s;};
  node.on("mouseenter focus",(e,d)=>{const s=nb(d.id);svg.classed("dim",true);node.classed("lit",n=>s.has(n.id));link.classed("lit",l=>l.source.id===d.id||l.target.id===d.id);})
      .on("mouseleave blur",()=>svg.classed("dim",false))
      .on("click keydown",(e,d)=>{if(e.type==="keydown"&&e.key!=="Enter")return;G.sel=d.id;node.classed("sel",n=>n.id===d.id);graphDetail(nodes);if(UI.detailC)toggleUI("detailC");});
  if(G.mode==="paper")link.attr("marker-end","url(#arr)");
  G.node=node;redrawGraphColors();markFind();
  if(!G.sel||!nodes.some(n=>n.id===G.sel))G.sel=[...nodes].sort((a,b)=>b.r-a.r)[0]?.id;
  node.classed("sel",n=>n.id===G.sel);graphDetail(nodes);
}
function redrawGraphColors(){if(!G.node)return;G.node.select("circle").style("fill",d=>nodeColor(d));const lg=$("#glegend");if(lg)lg.innerHTML=legendHTML();}
window.redrawGraphColors=redrawGraphColors;
function markFind(){if(!G.node)return;const q=G.q.trim().toLowerCase();G.node.classed("found",d=>!!q&&(d.label+" "+(d.p?.authors||"")).toLowerCase().includes(q));}
function graphDetail(nodes){
  const d=$("#dbody");if(!d)return;
  if(G.mode==="paper"){const q=P[G.sel];if(!q)return;const rel=relevance(q.id);
    const tag=inShelf(q.id)?`<span class="rel down">书架 · ${STLABEL[SHELF[q.id].st]}</span>`:rel.score?`<span class="rel reco">推荐 · 关联度 ${rel.score.toFixed(1)}</span>`:`<span class="rel self">未收藏</span>`;
    d.innerHTML=detailHTML(q,tag,null)+`<a class="btn ghost" style="margin-top:8px" href="#/lineage/${esc(q.id)}">${icon("lineage")}查看代际脉络</a>`;
    d.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{addToShelf(b.dataset.add);toast("已加入书架");buildGraph();});bindScore(d,()=>graphDetail(nodes));return;}
  const n=nodes.find(x=>x.id===G.sel);if(!n)return;
  const links=sim.force("link").links().filter(l=>l.source.id===n.id||l.target.id===n.id).map(l=>({o:l.source.id===n.id?l.target.id:l.source.id,co:l.co,cite:l.cite})).sort((a,b)=>(b.co*2+b.cite)-(a.co*2+a.cite));
  const plist=n.papers.slice().sort((a,b)=>(P[b].cites||0)-(P[a].cites||0)).map(id=>`<li><a href="#/read/${esc(id)}">${esc(P[id].title)}</a> <span class="mono small-m">${yr(P[id])} · ${fmt(P[id].cites)}</span></li>`).join("");
  if(G.mode==="person"){const nb=SCHOLARS[n.id]?.nobel;const fs=Object.entries(n.fields).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
    d.innerHTML=`<span class="rel ${nb?"reco":"self"}">${nb?`${nb} 年诺贝尔经济学奖`:"学者"}</span><h3>${esc(n.id)}</h3>
      <div class="stats3"><div><b>${n.papers.length}</b><small>本库论文</small></div><div><b>${fmt(n.cites)}</b><small>总引用</small></div><div><b>${links.length}</b><small>关联学者</small></div></div>
      <p class="d-sum">研究方向：${fs.map(esc).join("、")||"未知"}</p>
      <h4 class="dh">论文</h4><ul class="dlist">${plist}</ul>
      ${links.length?`<h4 class="dh">学术关系</h4><ul class="dlist">${links.slice(0,10).map(l=>`<li><button class="linkbtn" data-go="${esc(l.o)}">${esc(l.o)}</button> <span class="small-m">${[l.co?`合作 ${l.co} 篇`:"",l.cite?`引用往来 ${l.cite} 次`:""].filter(Boolean).join(" · ")}</span></li>`).join("")}</ul>`:""}
      <div class="outlinks"><span>查看学者：</span><a href="https://scholar.google.com/scholar?q=${encodeURIComponent('author:"'+n.id+'"')}" target="_blank" rel="noopener">Google 学术</a><a href="https://ideas.repec.org/cgi-bin/htsearch?q=${encodeURIComponent(n.id)}" target="_blank" rel="noopener">RePEc/IDEAS</a><a href="https://openalex.org/authors?search=${encodeURIComponent(n.id)}" target="_blank" rel="noopener">OpenAlex</a></div>`;
  }else{
    d.innerHTML=`<span class="rel self">学科方向</span><h3>${esc(n.id)}</h3>
      <div class="stats3"><div><b>${n.papers.length}</b><small>论文</small></div><div><b>${fmt(n.cites)}</b><small>总引用</small></div><div><b>${links.length}</b><small>相关方向</small></div></div>
      ${links.length?`<h4 class="dh">相关方向</h4><ul class="dlist">${links.map(l=>`<li><button class="linkbtn" data-go="${esc(l.o)}">${esc(l.o)}</button> <span class="small-m">${[l.co?`交叉 ${l.co} 篇`:"",l.cite?`引用 ${l.cite} 次`:""].filter(Boolean).join(" · ")}</span></li>`).join("")}</ul>`:""}
      <h4 class="dh">代表论文</h4><ul class="dlist">${plist}</ul>
      <a class="btn" href="#/search" id="fsearch">${icon("search")}在检索中筛选此方向</a>`;
    const fs=$("#fsearch");if(fs)fs.onclick=()=>{sState.tag=n.id;sState.src="local";};
  }
  d.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{G.sel=b.dataset.go;G.node.classed("sel",x=>x.id===G.sel);graphDetail(nodes);});
}

/* ================= 视图：笔记（先文章、后标签） ================= */
let noteTag="全部";
function viewNotes(pid){
  const papers=[...new Set(NOTES.map(n=>n.paper))].filter(k=>P[k]).sort((a,b)=>Math.max(...NOTES.filter(n=>n.paper===b).map(n=>n.ts))-Math.max(...NOTES.filter(n=>n.paper===a).map(n=>n.ts)));
  const sel=pid&&P[pid]?pid:"all";
  const pool=NOTES.filter(n=>P[n.paper]&&(sel==="all"||n.paper===sel));
  const tags=["全部",...new Set(pool.map(n=>n.tag))];if(!tags.includes(noteTag))noteTag="全部";
  const list=pool.filter(n=>noteTag==="全部"||n.tag===noteTag).sort((a,b)=>b.ts-a.ts);
  const byPaper={};list.forEach(n=>(byPaper[n.paper]=byPaper[n.paper]||[]).push(n));
  $("#view").innerHTML=`
  <div class="toolbar"><div><h1 class="h1">笔记</h1><p class="sub">先按文章归档，再按标签筛选。包括高亮、批注、翻译和保存的 AI 解答。</p></div>
    <button class="btn" id="exp">${icon("down")}导出 Markdown</button></div>
  <div class="notes-grid">
    <nav class="facet" aria-label="按文章"><h2 class="section-label">文章</h2>
      <a class="fbtn" href="#/notes" aria-current="${sel==="all"}"><span>全部文章</span><span class="num">${NOTES.filter(n=>P[n.paper]).length}</span></a>
      ${papers.map(k=>`<a class="fbtn" href="#/notes/${esc(k)}" aria-current="${sel===k}" title="${esc(P[k].title)}"><span>${esc(shortTitle(P[k]))}<small>${esc((P[k].authors||"").split(",")[0].split(" ").pop())} ${yr(P[k])}</small></span><span class="num">${NOTES.filter(n=>n.paper===k).length}</span></a>`).join("")}
    </nav>
    <div>
      ${sel!=="all"?`<div class="n-head"><h2><a href="#/read/${esc(sel)}">${esc(P[sel].title)}</a></h2><span class="mono small-m">${esc((P[sel].authors||"").split(",")[0])} · ${yr(P[sel])}</span></div>`:""}
      <div class="filters" id="ntags" role="group" aria-label="按标签筛选">${tags.map(t=>`<button class="chip" data-t="${esc(t)}" aria-pressed="${noteTag===t}">${esc(t)} <span class="num">${t==="全部"?pool.length:pool.filter(n=>n.tag===t).length}</span></button>`).join("")}</div>
      ${Object.keys(byPaper).length?Object.entries(byPaper).map(([k,ns])=>`
        <section class="n-group">${sel==="all"?`<h3><a href="#/notes/${esc(k)}">${esc(P[k].title)}</a></h3><div class="gm mono">${yr(P[k])} · ${ns.length} 条</div>`:""}
        ${ns.map(n=>noteHTML(n,false)).join("")}</section>`).join("")
      :`<div class="empty"><h4>这里还没有笔记</h4><p>打开任意论文，划词即可开始记录。</p><a class="btn primary" href="${curPaper?"#/read/"+esc(curPaper):"#/read"}">去阅读</a></div>`}
    </div>
  </div>`;
  $("#ntags").onclick=e=>{const b=e.target.closest("[data-t]");if(b){noteTag=b.dataset.t;viewNotes(pid);}};
  $("#exp").onclick=()=>{const mdx=Object.entries(byPaper).map(([k,ns])=>`## ${P[k].title}\n\n`+ns.map(n=>(n.quote?`> ${n.quote}\n\n`:"")+`${n.text}  \`#${n.tag}\``).join("\n\n")).join("\n\n");
    download("creading-notes.md",`# creading 笔记导出\n\n${mdx}\n`,"text/markdown");};
}
function download(name,text,type){const a=document.createElement("a");a.href=URL.createObjectURL(text instanceof Blob?text:new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);}

/* ================= 视图：写作（想法 / 文稿 / 我的论文） ================= */
let wFilter="all",wPreview=false;
function viewWrite(id){
  const mine=IMPORTED.filter(p=>p.mine);
  const list=IDEAS.filter(x=>wFilter==="all"||x.type===wFilter).sort((a,b)=>(b.updated||b.ts)-(a.updated||a.ts));
  const cur=IDEAS.find(x=>x.id===id)||(wFilter!=="mine"?list[0]:null);
  $("#view").innerHTML=`
  <div class="toolbar"><div><h1 class="h1">写作</h1><p class="sub">记录自己的想法、写文稿，或导入自己写的文章。内容自动保存在本机，可以关联到正在读的论文。</p></div>
    <div class="tb-acts"><button class="btn" data-new="idea">${icon("plus")}新想法</button><button class="btn" data-new="draft">${icon("pen")}新文稿</button>
      <label class="btn">${icon("up")}导入文件<input type="file" id="w-imp" accept=".md,.txt,.markdown,application/pdf" hidden></label></div></div>
  <div class="write-grid">
    <nav class="wlist" aria-label="文稿列表">
      <div class="seg" id="wseg">${[["all","全部"],["idea","想法"],["draft","文稿"],["mine","我的文章"]].map(([k,l])=>`<button data-f="${k}" aria-pressed="${wFilter===k}">${l}</button>`).join("")}</div>
      ${wFilter==="mine"?(mine.length?mine.map(p=>`<a class="witem" href="#/read/${esc(p.id)}"><span class="tag">PDF</span><b>${esc(p.title)}</b><small>${NOTES.filter(n=>n.paper===p.id).length} 条批注</small></a>`).join(""):`<p class="hint pad">还没有导入自己的文章。点“导入文件”选择 PDF，就能像读论文一样批注它，并让 AI 帮你挑问题。</p>`)
      :list.length?list.map(x=>`<a class="witem${cur&&cur.id===x.id?" on":""}" href="#/write/${esc(x.id)}"><span class="tag ${x.type}">${x.type==="draft"?"文稿":"想法"}</span><b>${esc(x.title||"未命名")}</b><small>${esc((x.body||"").replace(/[#*>\-\n]/g," ").slice(0,50))}</small><small class="mono">${fmtDate(x.updated||x.ts)}${(x.papers||[]).length?` · 关联 ${(x.papers||[]).length} 篇`:""}</small></a>`).join("")
      :`<p class="hint pad">还没有内容。阅读时在右侧“想法”标签写下的内容也会出现在这里。</p>`}
    </nav>
    <section class="editor">${cur&&wFilter!=="mine"?`
      <div class="ed-top"><input id="w-title" class="w-title" value="${esc(cur.title||"")}" placeholder="标题" aria-label="标题">
        <div class="ed-acts"><span class="hint" id="w-saved">已保存</span><div class="seg"><button id="w-edit" aria-pressed="${!wPreview}">编辑</button><button id="w-prev" aria-pressed="${wPreview}">预览</button></div>
        <button class="btn ghost" id="w-ai" title="让 AI 帮忙看看">${icon("chat")}AI 点评</button><button class="btn ghost" id="w-exp">${icon("down")}导出</button><button class="btn ghost danger" id="w-del">删除</button></div></div>
      <div class="ed-meta"><select id="w-type" aria-label="类型"><option value="idea" ${cur.type==="idea"?"selected":""}>想法</option><option value="draft" ${cur.type==="draft"?"selected":""}>文稿</option></select>
        <span class="chips">${(cur.papers||[]).filter(k=>P[k]).map(k=>`<span class="pchip"><a href="#/read/${esc(k)}">${esc(shortTitle(P[k]).slice(0,30))}</a><button class="iconbtn" data-unlink="${esc(k)}" aria-label="取消关联">${icon("x")}</button></span>`).join("")}</span>
        <form id="w-link" class="g-find">${icon("plus")}<label class="sr" for="w-lin">关联论文</label><input id="w-lin" list="w-plist" placeholder="关联论文…"><datalist id="w-plist">${ALL().filter(p=>!p.oa||inShelf(p.id)).map(p=>`<option value="${esc(p.title)}">`).join("")}</datalist></form>
        <input id="w-tags" class="w-tags" value="${esc((cur.tags||[]).join("，"))}" placeholder="标签，用逗号分隔" aria-label="标签"></div>
      ${wPreview?`<article class="w-preview">${md(cur.body||"")||'<p class="hint">（空）</p>'}</article>`:`<textarea id="w-body" class="w-body" placeholder="开始写…支持 Markdown：## 标题、**加粗**、- 列表">${esc(cur.body||"")}</textarea>`}
      <div id="w-review"></div>`
      :`<div class="empty"><h4>${wFilter==="mine"?"我的文章":"选择或新建一篇"}</h4><p>${wFilter==="mine"?"导入的 PDF 会出现在左侧，点击即可在阅览页打开。":"左侧选择已有内容，或点右上角新建。"}</p></div>`}
    </section>
  </div>`;
  const v=$("#view");
  v.querySelectorAll("[data-new]").forEach(b=>b.onclick=()=>{const x={id:"i"+Date.now(),type:b.dataset.new,title:"",body:"",papers:[],tags:[],ts:Date.now()};IDEAS.unshift(x);saveIdeas();wFilter="all";wPreview=false;location.hash="#/write/"+x.id;setTimeout(()=>$("#w-title")?.focus(),50);});
  $("#wseg").onclick=e=>{const b=e.target.closest("[data-f]");if(b){wFilter=b.dataset.f;viewWrite();}};
  $("#w-imp").onchange=async e=>{const f=e.target.files[0];if(!f)return;
    if(/pdf$/i.test(f.type||f.name)){try{const pid=await importLocalPdf(f,null,true);location.hash="#/read/"+pid;}catch(err){toast(err.message)}return;}
    const text=await f.text();const x={id:"i"+Date.now(),type:"draft",title:f.name.replace(/\.(md|txt|markdown)$/i,""),body:text,papers:[],tags:["导入"],ts:Date.now()};IDEAS.unshift(x);saveIdeas();location.hash="#/write/"+x.id;};
  if(!cur||wFilter==="mine")return;
  let t;const save=(msg)=>{cur.updated=Date.now();saveIdeas();$("#w-saved").textContent=msg||"已保存";};
  const later=()=>{$("#w-saved").textContent="保存中…";clearTimeout(t);t=setTimeout(()=>save(),500);};
  $("#w-title").oninput=e=>{cur.title=e.target.value;later();};
  if($("#w-body"))$("#w-body").oninput=e=>{cur.body=e.target.value;later();};
  $("#w-type").onchange=e=>{cur.type=e.target.value;save();viewWrite(cur.id);};
  $("#w-tags").onchange=e=>{cur.tags=e.target.value.split(/[,，]/).map(s=>s.trim()).filter(Boolean);save();};
  $("#w-edit").onclick=()=>{wPreview=false;viewWrite(cur.id);};$("#w-prev").onclick=()=>{wPreview=true;viewWrite(cur.id);};
  $("#w-link").onsubmit=e=>{e.preventDefault();const val=$("#w-lin").value.trim().toLowerCase();const hit=ALL().find(p=>p.title.toLowerCase()===val)||ALL().find(p=>p.title.toLowerCase().includes(val));
    if(hit){cur.papers=[...new Set([...(cur.papers||[]),hit.id])];save();viewWrite(cur.id);}else toast("没有找到这篇论文");};
  $("#w-lin").onchange=()=>$("#w-link").requestSubmit();
  v.querySelectorAll("[data-unlink]").forEach(b=>b.onclick=()=>{cur.papers=cur.papers.filter(k=>k!==b.dataset.unlink);save();viewWrite(cur.id);});
  $("#w-exp").onclick=()=>download((cur.title||"未命名")+".md",`# ${cur.title||"未命名"}\n\n${cur.body||""}\n`,"text/markdown");
  $("#w-del").onclick=()=>{const i=IDEAS.indexOf(cur);IDEAS.splice(i,1);saveIdeas();location.hash="#/write";toastUndo("已删除",()=>{IDEAS.splice(i,0,cur);saveIdeas();location.hash="#/write/"+cur.id;});};
  $("#w-ai").onclick=async()=>{const box=$("#w-review");if(!aiReady()){box.innerHTML=`<p class="hint">需要先在<a href="#/settings">设置</a>中连接 AI。</p>`;return;}
    const ctx=(cur.papers||[]).filter(k=>P[k]).map(k=>`- ${P[k].title}（${P[k].authors}，${yr(P[k])}）：${P[k].sum}`).join("\n");let out="";box.innerHTML=`<div class="review"><h4>AI 点评</h4><div id="w-rv"><span class="typing">阅读中…</span></div></div>`;
    try{await aiStream([{role:"system",content:`你是一位${fieldName()}方向的研究生导师。阅读学生的想法或文稿，用中文给出简洁、具体、有建设性的反馈：1) 一句话概括其核心论点；2) 最值得发展的地方；3) 逻辑或识别上的主要漏洞；4) 建议补读的经典文献方向（不要编造具体文献信息）；5) 下一步可操作的建议。`},{role:"user",content:`标题：${cur.title}\n关联论文：\n${ctx||"无"}\n\n正文：\n${(cur.body||"").slice(0,12000)}`}],(d,k)=>{if(k==="text"){out+=d;$("#w-rv").innerHTML=md(out);}});}
    catch(e){$("#w-rv").innerHTML=`<p class="ai-err">${esc(e.message)}</p>`;}};
}

/* ================= 视图：资源导航 ================= */
const DIRECTORY=[
 {g:"经济学专库",econ:true,items:[
  ["RePEc / IDEAS","https://ideas.repec.org","经济学最大的开放文献索引，含工作论文、作者排名"],
  ["EconPapers","https://econpapers.repec.org","基于 RePEc 的经济学论文检索"],
  ["NBER Working Papers","https://www.nber.org/papers","美国国家经济研究局工作论文，前沿实证研究集中地"],
  ["SSRN","https://www.ssrn.com","经济、金融、法律预印本"],
  ["EconLit","https://www.aeaweb.org/econlit","美国经济学会的权威文献索引（多需机构订阅）"],
  ["AEA 期刊","https://www.aeaweb.org/journals","AER、JEP、JEL、AEJ 系列"],
  ["CEPR","https://cepr.org","欧洲经济政策研究中心讨论稿"],
  ["IMF eLibrary","https://www.elibrary.imf.org","国际货币基金组织报告与工作论文"],
  ["World Bank 开放知识库","https://openknowledge.worldbank.org","世界银行研究报告与政策论文"]]},
 {g:"经济数据",econ:true,items:[
  ["FRED","https://fred.stlouisfed.org","圣路易斯联储经济数据库"],
  ["国家统计局","https://www.stats.gov.cn","中国官方统计数据"],
  ["World Bank Data","https://data.worldbank.org","世界发展指标"],
  ["Our World in Data","https://ourworldindata.org","长时段跨国数据与图表"]]},
 {g:"综合检索",items:[
  ["Google 学术","https://scholar.google.com","覆盖最广的学术搜索，含引用追踪；国内访问可能受限"],
  ["百度学术","https://xueshu.baidu.com","中文友好，聚合知网、万方等来源"],
  ["Semantic Scholar","https://www.semanticscholar.org","AI 驱动，提供 TLDR 摘要","s2"],
  ["OpenAlex","https://openalex.org","完全开放的学术图谱，本站默认数据源","openalex"],
  ["Crossref","https://search.crossref.org","DOI 注册机构的元数据检索","crossref"],
  ["BASE","https://www.base-search.net","开放获取学术搜索"],
  ["CORE","https://core.ac.uk","全球开放获取论文全文聚合"]]},
 {g:"中文数据库",items:[
  ["中国知网 CNKI","https://www.cnki.net","中文期刊、学位论文、会议的主要来源，多数需机构订阅"],
  ["万方数据","https://www.wanfangdata.com.cn","中文期刊、学位论文与标准"],
  ["维普","https://www.cqvip.com","中文科技期刊"],
  ["国家科技图书文献中心 NSTL","https://www.nstl.gov.cn","国家级科技文献保障平台"]]},
 {g:"预印本与其他学科",items:[
  ["arXiv","https://arxiv.org","含 econ.EM、econ.TH、q-fin 等经济金融分类","arxiv"],
  ["JSTOR","https://www.jstor.org","人文社科期刊与图书，经济学经典论文多"],
  ["PubMed","https://pubmed.ncbi.nlm.nih.gov","生物医学文献索引"],
  ["Europe PMC","https://europepmc.org","生命科学文献","epmc"]]},
 {g:"开放获取与工具",items:[
  ["Unpaywall","https://unpaywall.org","按 DOI 查找合法的免费全文版本"],
  ["Connected Papers","https://www.connectedpapers.com","以一篇论文为种子生成相似论文图"],
  ["Litmaps","https://www.litmaps.com","文献引用地图与追踪"],
  ["ResearchRabbit","https://www.researchrabbit.ai","文献发现与合集"],
  ["Zotero","https://www.zotero.org","免费的文献管理软件"]]}
];
function viewSources(){
  $("#view").innerHTML=`
  <div class="toolbar"><div><h1 class="h1">学术资源</h1><p class="sub">${curField().id===20?"以经济学为主的":""}常用数据库、数据源与工具。${curField().id!==20?`当前方向：${fieldName()}。`:""}标有“已接入”的可以直接在本站检索，其余在新标签页打开。</p></div></div>
  ${DIRECTORY.filter(d=>!d.econ||curField().id===20).map(d=>`<section class="dir-sec"><h2>${d.g}</h2><div class="dir-grid">${d.items.map(([n,u,desc,k])=>`
    <a class="dir-card" href="${esc(u)}" target="_blank" rel="noopener"><b>${esc(n)}</b>${k?`<span class="tag on">已接入</span>`:""}<small>${esc(desc)}</small><span class="host mono">${esc(new URL(u).host.replace(/^www\./,""))}</span></a>`).join("")}</div></section>`).join("")}
  <p class="hint">需要机构订阅的数据库（如知网、EconLit），通过学校图书馆入口或校园网访问即可下载全文。</p>`;
}

/* ================= 视图：设置 ================= */
async function viewSettings(){
  const pr=PRESETS[SET.aiPreset]?SET.aiPreset:"custom";
  $("#view").innerHTML=`
  <div class="toolbar"><div><h1 class="h1">设置</h1><p class="sub">外观、数据源、AI 模型和本地文件。所有 Key 只保存在这台设备的浏览器中，不会写进网站代码或上传到 GitHub。</p></div></div>
  <div class="set-grid">
    <section class="set-sec"><h2>配色主题</h2>
      <div class="theme-cards" role="radiogroup" aria-label="配色主题">${THEMES.map(t=>`
        <button class="theme-card" data-theme-pick="${t.id}" role="radio" aria-checked="${SET.theme===t.id}">
          <span class="tc-prev" style="background:${t.sw[0]}"><i style="background:${t.sw[1]}"></i><i style="background:${t.sw[2]}"></i><i style="background:${t.sw[3]}"></i></span>
          <b>${t.name}</b><small>${t.desc}</small></button>`).join("")}</div>
      <div class="field-row"><span class="hint">研究方向：<b>${fieldName()}</b></span><a class="btn sm" href="#/welcome">${icon("compass")}重新设定方向</a></div>
      <div class="field-row"><span class="hint">PDF 默认打开为：</span><div class="seg" id="dview"><button data-dv="pdf" aria-pressed="${(SET.defaultView||"pdf")==="pdf"}">原版</button><button data-dv="web" aria-pressed="${SET.defaultView==="web"}">网页版</button></div><span class="hint">每篇论文也可以在阅读器顶部单独切换。</span></div>
      <div class="field-row"><span class="hint">布局：</span><button class="btn sm" id="ui-reset">恢复默认栏宽</button><span class="hint">各侧栏边缘可以拖动调宽，双击收起。</span></div>
    </section>
    <section class="set-sec"><h2>文献数据源 · OpenAlex</h2>
      <p class="hint">OpenAlex 是免费开放的学术元数据库。自 2026 年 2 月起调用需要 API Key（免费）：在 <a href="https://openalex.org/settings/api" target="_blank" rel="noopener">openalex.org/settings/api</a> 注册后复制。</p>
      <div class="field"><label for="s-oakey">OpenAlex API Key</label><input id="s-oakey" type="password" autocomplete="off" value="${esc(SET.oaKey)}" placeholder="粘贴你的 Key"></div>
      <div class="field"><label for="s-mail">联系邮箱（可选）</label><input id="s-mail" type="email" value="${esc(SET.oaMail)}" placeholder="用于 OpenAlex / Crossref 的礼貌访问池，可留空"></div>
      <div class="field-row"><button class="btn" id="t-oa">测试连接</button><span class="hint" id="m-oa"></span></div>
    </section>
    <section class="set-sec"><h2>AI 模型（助读、翻译、评分）</h2>
      <div class="field"><label for="s-preset">服务商</label><select id="s-preset">${Object.entries(PRESETS).map(([k,v])=>`<option value="${k}" ${pr===k?"selected":""}>${v.name}</option>`).join("")}</select></div>
      <div class="field"><label for="s-base">接口地址（Base URL）</label><input id="s-base" value="${esc(SET.aiBase)}" placeholder="https://api.deepseek.com"></div>
      <div class="field"><label for="s-key">API Key</label><input id="s-key" type="password" autocomplete="off" value="${esc(SET.aiKey)}" placeholder="sk-…"></div>
      <div class="field"><label for="s-model">模型 <span class="hint" style="display:inline">（DeepSeek 推荐 deepseek-flash：快、便宜）</span></label><input id="s-model" list="models" value="${esc(SET.aiModel)}"><datalist id="models"></datalist></div>
      <div class="field-row"><button class="btn" id="t-ai">获取模型列表并测试</button><span class="hint" id="m-ai"></span></div>
    </section>
    <section class="set-sec"><h2>MinerU 论文解析（可选）</h2>
      <p class="hint">网页版的“MinerU”排版来源：专门解析学术论文，能还原公式、表格和图片。在 <a href="https://mineru.net/apiManage" target="_blank" rel="noopener">mineru.net</a> 登录后申请 API Token。使用时 PDF 会上传到 MinerU 的服务器。浏览器直连可能被跨域拦截，届时需要部署代理。</p>
      <div class="field"><label for="s-mineru">MinerU API Token</label><input id="s-mineru" type="password" autocomplete="off" value="${esc(SET.mineruKey||"")}" placeholder="粘贴 Token"></div>
    </section>
    <section class="set-sec"><h2>本地文件夹 <span class="tag on">推荐</span></h2>
      <p class="hint">连接电脑上的一个文件夹后，导入或保存的 PDF 会同时写进 <code>文件夹/creading/</code>，书架、笔记、写作也会自动备份成 <code>creading-data.json</code>。这些是普通文件，可以用任何软件打开，也可以放进网盘同步。</p>
      <div id="fsbox">${fsx.supported()?`<p class="hint">读取中…</p>`:`<p class="hint err">当前浏览器不支持（需要电脑上的 Chrome 或 Edge）。可以用下面的“导出备份”手动保存。</p>`}</div>
    </section>
    <section class="set-sec"><h2>浏览器内的 PDF</h2>
      <p class="hint">没有连接本地文件夹时，PDF 存在浏览器的 IndexedDB 数据库里。它<b>同样占用你的硬盘空间</b>（在浏览器的资料目录里），但只有本网站在这个浏览器里能读取：不是能双击打开的文件，换浏览器看不到，清除网站数据会一起删掉。连接本地文件夹并选择“只存在文件夹里”，就只保留一份普通文件。</p>
      <div id="pdfs" class="pdfs"><p class="hint">读取中…</p></div>
    </section>
    <section class="set-sec"><h2>代理（可选）</h2>
      <p class="hint">arXiv 检索必须经过代理。如果浏览器拦截了跨域请求，或你不想在浏览器里保存 Key，可以部署仓库中的 <code>worker/proxy.js</code> 到 Cloudflare Workers（免费），把 Key 存在 Worker 里，然后在这里填写 Worker 地址。填写后，上面的 Key 不会再被使用。</p>
      <div class="field"><label for="s-proxy">代理地址</label><input id="s-proxy" value="${esc(SET.proxy)}" placeholder="https://creading-proxy.你的子域.workers.dev"></div>
    </section>
    <section class="set-sec"><h2>示例库</h2>
      <p class="hint">27 篇经济学经典与示例笔记，用来体验脉络、关系网等功能。它们是演示数据：引用数为近似值，引用关系为示意。</p>
      <div class="field-row"><button class="btn" id="seedtoggle">${SET.seedOff?"载入示例库":"移除示例库"}</button><span class="hint">移除时不会影响你自己导入的论文和写的笔记。</span></div>
    </section>
    <section class="set-sec"><h2>数据备份 <span class="small-m mono">creading v${APP_VER}</span></h2>
      <p class="hint">书架、笔记、专题、写作、AI 评分都在这台设备的浏览器里。换设备前请先导出备份（PDF 需单独导出）。</p>
      <div class="field-row"><button class="btn" id="b-exp">${icon("down")}导出备份</button><label class="btn">${icon("up")}导入备份<input type="file" id="b-imp" accept="application/json" hidden></label><button class="btn danger" id="b-clear">清除本地数据</button></div>
      <p class="hint" id="m-data"></p>
    </section>
  </div>`;
  const v=$("#view");
  v.querySelectorAll("[data-theme-pick]").forEach(b=>b.onclick=()=>applyTheme(b.dataset.themePick));
  $("#dview").onclick=e=>{const b=e.target.closest("[data-dv]");if(b){SET.defaultView=b.dataset.dv;saveSet();viewSettings();}};
  $("#ui-reset").onclick=()=>{Object.assign(UI,{nav:216,navC:false,outline:220,outlineC:false,notes:360,notesC:false,detail:300,detailC:false});applyUI();saveUI();toast("已恢复默认栏宽");};
  const bind=(id,key)=>{$(id).onchange=()=>{SET[key]=$(id).value.trim();saveSet();counts();};};
  bind("#s-oakey","oaKey");bind("#s-mail","oaMail");bind("#s-base","aiBase");bind("#s-key","aiKey");bind("#s-model","aiModel");bind("#s-proxy","proxy");bind("#s-mineru","mineruKey");
  $("#s-preset").onchange=e=>{SET.aiPreset=e.target.value;const p=PRESETS[SET.aiPreset];if(p.base){SET.aiBase=p.base;SET.aiModel=p.model;}saveSet();viewSettings();};
  $("#t-oa").onclick=async()=>{const m=$("#m-oa");m.textContent="测试中…";m.className="hint";
    try{const j=await oa("works",{search:"market for lemons",per_page:1,select:"id,display_name"});m.textContent="连接正常 ✓ 示例结果："+(j.results?.[0]?.display_name||"无");m.className="hint ok";}catch(e){m.textContent=e.message;m.className="hint err";}};
  $("#t-ai").onclick=async()=>{const m=$("#m-ai");m.textContent="测试中…";m.className="hint";
    try{const r=await aiFetch("/models");
      if(!r.ok)throw new Error(aiErr(r)+`。本次${AI_LAST_ROUTE}，使用的 Key：${maskKey(SET.aiKey)}`+(SET.aiKey&&cleanKey(SET.aiKey)!==SET.aiKey?"（已自动去掉 Key 里多余的空格或符号）":""));const j=await r.json();const ms=(j.data||[]).map(x=>x.id);
      $("#models").innerHTML=ms.map(x=>`<option value="${esc(x)}">`).join("");
      m.textContent=`连接正常 ✓ 可用模型：${ms.join("、")||"（未返回）"}${ms.length&&!ms.includes(SET.aiModel)?"。当前模型名不在列表中，请改选一个。":""}`;m.className="hint "+(!ms.length||ms.includes(SET.aiModel)?"ok":"err");
    }catch(e){m.textContent=(e.message==="Failed to fetch"?"无法连接（可能被浏览器跨域拦截，可改用代理）":e.message);m.className="hint err";}};
  $("#b-exp").onclick=()=>download("creading-backup.json",JSON.stringify({v:4,imported:IMPORTED,shelf:SHELF,cols:COLS,notes:NOTES,ideas:IDEAS,scores:SCORES},null,1),"application/json");
  $("#b-imp").onchange=async e=>{try{const j=JSON.parse(await e.target.files[0].text());if(!j.shelf||!j.notes)throw new Error("文件格式不对");
    IMPORTED=j.imported||[];SHELF=j.shelf;COLS=j.cols||SEED_COLS;NOTES=j.notes;IDEAS=j.ideas||IDEAS;SCORES=j.scores||SCORES;
    ["imported","shelf","cols","notes","ideas","scores"].forEach(k=>store.set(k,{imported:IMPORTED,shelf:SHELF,cols:COLS,notes:NOTES,ideas:IDEAS,scores:SCORES}[k]));rebuild();counts();$("#m-data").textContent="已导入备份 ✓";}
    catch(err){$("#m-data").textContent="导入失败："+err.message;}};
  $("#b-clear").onclick=e=>{const b=e.currentTarget;if(b.dataset.confirm!=="1"){b.dataset.confirm="1";b.textContent="再点一次确认清除（不可撤销）";setTimeout(()=>{b.dataset.confirm="";b.textContent="清除本地数据"},4000);return;}
    ["imported","cache","shelf","cols","notes","ideas","scores"].forEach(k=>{try{localStorage.removeItem("wenmai."+k)}catch(e){}});location.reload();};
  $("#seedtoggle").onclick=()=>{setSeedData(SET.seedOff);TABS=(SET.tabs||[]).filter(k=>P[k]);curPaper=SET.lastRead&&P[SET.lastRead]?SET.lastRead:null;counts();toast(SET.seedOff?"已移除示例库":"已载入示例库");viewSettings();};
  // 本地文件夹
  if(fsx.supported()){const fb=$("#fsbox");const granted=await fsx.ok(false);
    fb.innerHTML=fsx.handle?`<p class="hint ${granted?"ok":""}">已连接文件夹：<b>${esc(fsx.name)}</b>${granted?" ✓ 自动保存中":"（浏览器重启后需要重新授权）"}</p>
      ${granted?`<div class="field"><span class="small-m">PDF 保存方式</span>
        <label class="wz-check small"><input type="radio" name="pst" value="folder" ${SET.pdfStore!=="both"?"checked":""}> 只存在文件夹里（推荐，不重复占用空间）</label>
        <label class="wz-check small"><input type="radio" name="pst" value="both" ${SET.pdfStore==="both"?"checked":""}> 文件夹和浏览器各存一份（浏览器重启后不用授权也能打开）</label></div>`:""}
      <div class="field-row">${granted?`<button class="btn" id="fs-now">${icon("down")}立即备份</button><button class="btn" id="fs-all">把浏览器里的 PDF 移到文件夹（释放空间）</button>`:`<button class="btn primary" id="fs-grant">重新授权</button>`}<button class="btn ghost" id="fs-pick">换一个文件夹</button><button class="btn ghost danger" id="fs-forget">断开</button></div>`
      :`<div class="field-row"><button class="btn primary" id="fs-pick">${icon("up")}选择文件夹</button><span class="hint">建议新建一个专用文件夹，例如“文档/论文库”。</span></div>`;
    const re=()=>viewSettings();
    if($("#fs-pick"))$("#fs-pick").onclick=async()=>{try{await fsx.pick();if(!SET.pdfStore){SET.pdfStore="folder";saveSet();}toast("已连接文件夹，并写入了一份备份");re();}catch(e){if(e.name!=="AbortError")toast(e.message);}};
    if($("#fs-grant"))$("#fs-grant").onclick=async()=>{if(await fsx.ok(true)){await fsx.backup();toast("已授权");}re();};
    if($("#fs-forget"))$("#fs-forget").onclick=async()=>{await fsx.forget();toast("已断开，文件夹里的文件不会被删除");re();};
    if($("#fs-now"))$("#fs-now").onclick=async()=>{await fsx.backup();toast("已备份到文件夹");};
    if($("#fs-all"))$("#fs-all").onclick=async e=>{const b=e.currentTarget;try{const n=await movePdfsToFolder((i,t)=>{b.textContent=`移动中 ${i}/${t}…`;});toast(`已把 ${n} 个 PDF 移到文件夹，浏览器里的副本已删除`);re();}catch(err){toast(err.message);}};
    fb.querySelectorAll("input[name=pst]").forEach(r=>r.onchange=()=>{SET.pdfStore=r.value;saveSet();});
  }
  // 本地 PDF 列表
  const keys=await idb.keys();const box=$("#pdfs");if(!box)return;
  let est="";try{const q=await navigator.storage?.estimate?.();const per=await navigator.storage?.persisted?.();if(q)est=`本站已用 ${(q.usage/1048576).toFixed(1)} MB，浏览器允许约 ${(q.quota/1073741824).toFixed(1)} GB。${per?"已开启持久存储，浏览器不会自动清理。":"尚未开启持久存储，空间紧张时浏览器可能清理。"}`;}catch(e){}
  if(!keys.length){box.innerHTML=`<p class="hint">还没有导入 PDF。${est}</p>`;return;}
  const rows=await Promise.all(keys.map(async k=>{const b=await idb.get(k);return {k,size:b?b.size:0,name:P[k]?.title||b?.name||k};}));
  box.innerHTML=`<p class="hint">${rows.length} 个文件，共 ${(rows.reduce((a,r)=>a+r.size,0)/1048576).toFixed(1)} MB。${est}</p><ul class="pdflist">${rows.map(r=>`<li><span>${esc(r.name)}</span><span class="mono small-m">${(r.size/1048576).toFixed(1)} MB</span><a class="linkbtn" href="#/read/${esc(r.k)}">打开</a><button class="linkbtn" data-pexp="${esc(r.k)}">导出</button><button class="linkbtn danger" data-pdel="${esc(r.k)}">删除</button></li>`).join("")}</ul>`;
  box.querySelectorAll("[data-pexp]").forEach(b=>b.onclick=async()=>{const bl=await idb.get(b.dataset.pexp);if(bl)download((P[b.dataset.pexp]?.title||"paper").slice(0,80)+".pdf",bl);});
  box.querySelectorAll("[data-pdel]").forEach(b=>b.onclick=async()=>{if(b.dataset.c!=="1"){b.dataset.c="1";b.textContent="确认删除？";return;}await idb.del(b.dataset.pdel);if(SHELF[b.dataset.pdel]){SHELF[b.dataset.pdel].dl=false;saveShelf();}viewSettings();});
}
function emptyLib(where){$("#view").innerHTML=`<div class="empty big-empty"><h4>书架还是空的</h4><p>${where}需要先有论文。可以回答几个问题让 creading 生成入门书架，或者直接去检索导入。</p><div class="empty-acts"><a class="btn primary" href="#/welcome">${icon("compass")}生成入门书架</a><a class="btn" href="#/search">${icon("search")}检索论文</a><a class="btn ghost" href="#/shelf">导入 PDF</a></div></div>`;}
function notFound(){$("#view").innerHTML=`<div class="empty"><h4>找不到这篇论文</h4><p>链接可能已失效，或这篇论文已被移出知识库。</p><a class="btn primary" href="#/search">返回检索</a></div>`;}

/* ================= 路由 ================= */
function route(){
  const parts=(location.hash||"").slice(2).split("/");const v=parts[0]||"read";const arg=parts[1]!==undefined&&parts[1]!==""?decodeURIComponent(parts[1]):undefined;
  $("#seltool").classList.remove("on");$("#seltool").dataset.q="";if(!UI.tpPin)closeTr();if(sim&&v!=="graph"){sim.stop();G.node=null;}
  document.documentElement.dataset.view=v;
  document.querySelectorAll("#nav a,.side-set").forEach(a=>a.setAttribute("aria-current",a.dataset.v===v?"page":"false"));
  if(v==="search")viewSearch(arg);
  else if(v==="shelf")viewShelf();
  else if(v==="read")arg?viewRead(arg):viewHub();
  else if(v==="lineage"){const dft=arg||(curPaper&&P[curPaper]?curPaper:Object.keys(SHELF).find(k=>P[k]));dft?viewLineage(dft):emptyLib("脉络");}
  else if(v==="welcome")viewWelcome();
  else if(v==="graph")viewGraph();
  else if(v==="notes")viewNotes(arg);
  else if(v==="write")viewWrite(arg);
  else if(v==="settings")viewSettings();
  else if(v==="sources")viewSources();
  else notFound();
  if(v!=="read")scrollTo(0,0);
}
addEventListener("hashchange",route);
$("#topq").onsubmit=e=>{e.preventDefault();const q=$("#topq-in").value;$("#topq-in").blur();location.hash="#/search/"+encodeURIComponent(q);};
addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("#topq-in").focus();$("#topq-in").select();}
  if((e.metaKey||e.ctrlKey)&&e.key==="\\"){e.preventDefault();toggleUI("navC");}
  if(e.key==="Escape"){if(!UI.selPin)$("#seltool").classList.remove("on");closeTr();const rn=$("#rnotes");if(rn)rn.classList.remove("open");}});
$("#swatches").innerHTML=THEMES.map(t=>`<button class="sw" data-theme-pick="${t.id}" role="radio" aria-checked="${SET.theme===t.id}" aria-label="${t.name}主题" title="${t.name}" style="--a:${t.sw[0]};--b:${t.sw[1]}"></button>`).join("");
$("#swatches").onclick=e=>{const b=e.target.closest("[data-theme-pick]");if(b)applyTheme(b.dataset.themePick);};
applyUI();applyTheme(SET.theme);counts();
if(!SET.onboarded&&!STORED_SET.v&&!location.hash){SET.onboarded=false;location.hash="#/welcome";}
route();
