/* creading · 核心：存储、数据、分析、数据源、AI */
"use strict";
/* ================= 存储与设置 ================= */
const store={
  get(k,d){try{const v=localStorage.getItem("wenmai."+k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem("wenmai."+k,JSON.stringify(v));if(["imported","shelf","cols","notes","ideas","scores"].includes(k)&&window.fsx)fsx.backupSoon();return true}catch(e){toast("浏览器存储已满或不可用，本次修改未保存");return false}}
};
const DEFAULT_SET={theme:"library",oaKey:"",oaMail:"",aiPreset:"deepseek",aiBase:"https://api.deepseek.com",aiKey:"",aiModel:"deepseek-flash",proxy:"",srcs:"openalex",econ:true,field:20,seedOff:true,ui:{},linHist:[],v:5};
const STORED_SET=store.get("settings",{});
const SET=Object.assign({},DEFAULT_SET,STORED_SET);
const saveSet=()=>store.set("settings",SET);
/* 迁移：DeepSeek 旧模型名已停用或被转到 Flash，统一改为 deepseek-flash */
if((STORED_SET.v||0)<3){ if(SET.aiPreset==="deepseek"&&["deepseek-chat","deepseek-reasoner","deepseek-v4-pro","deepseek-v4-flash",""].includes(SET.aiModel)) SET.aiModel="deepseek-flash"; SET.v=3; saveSet(); }
const THEMES=[
  {id:"library",name:"图书馆",desc:"冷纸色与台灯绿，默认",sw:["#F4F5F2","#1F5B4C","#33508A","#F3DE68"]},
  {id:"glacier",name:"冰川",desc:"蓝灰冷色，适合长时间检索",sw:["#F1F4F7","#245C8F","#5B4B8A","#9EE0D4"]},
  {id:"rouge",name:"胭脂",desc:"暖米纸与朱批红，温暖",sw:["#F6F1EA","#9B2C3A","#344A78","#F2CF6B"]},
  {id:"night",name:"夜读",desc:"深色，低对比护眼",sw:["#121614","#6CBBA2","#94ACDD","#D9C25A"]}
];
function applyTheme(t){
  document.documentElement.dataset.theme=t; SET.theme=t; saveSet();
  const th=THEMES.find(x=>x.id===t)||THEMES[0];
  document.querySelector('meta[name=theme-color]').setAttribute("content",th.sw[0]);
  document.querySelectorAll("[data-theme-pick]").forEach(b=>b.setAttribute("aria-checked",b.dataset.themePick===t));
  if(location.hash.startsWith("#/graph")&&window.redrawGraphColors) redrawGraphColors();
}

/* ================= 学科（OpenAlex 的 26 个 field） ================= */
const FIELDS=[
 {id:20,zh:"经济学",en:"Economics, Econometrics and Finance",s2:"Economics"},{id:14,zh:"管理学与商科",en:"Business, Management and Accounting",s2:"Business"},
 {id:33,zh:"社会科学",en:"Social Sciences",s2:"Sociology"},{id:32,zh:"心理学",en:"Psychology",s2:"Psychology"},
 {id:17,zh:"计算机科学",en:"Computer Science",s2:"Computer Science"},{id:26,zh:"数学",en:"Mathematics",s2:"Mathematics"},
 {id:18,zh:"决策科学",en:"Decision Sciences",s2:null},{id:12,zh:"人文与艺术",en:"Arts and Humanities",s2:"Philosophy"},
 {id:27,zh:"医学",en:"Medicine",s2:"Medicine"},{id:28,zh:"神经科学",en:"Neuroscience",s2:"Biology"},
 {id:13,zh:"生物化学与分子生物学",en:"Biochemistry, Genetics and Molecular Biology",s2:"Biology"},{id:11,zh:"农业与生物科学",en:"Agricultural and Biological Sciences",s2:"Agricultural and Food Sciences"},
 {id:24,zh:"免疫与微生物学",en:"Immunology and Microbiology",s2:"Biology"},{id:30,zh:"药学与毒理学",en:"Pharmacology, Toxicology and Pharmaceutics",s2:"Medicine"},
 {id:31,zh:"物理与天文",en:"Physics and Astronomy",s2:"Physics"},{id:16,zh:"化学",en:"Chemistry",s2:"Chemistry"},
 {id:25,zh:"材料科学",en:"Materials Science",s2:"Materials Science"},{id:22,zh:"工程",en:"Engineering",s2:"Engineering"},
 {id:15,zh:"化学工程",en:"Chemical Engineering",s2:"Engineering"},{id:21,zh:"能源",en:"Energy",s2:"Engineering"},
 {id:23,zh:"环境科学",en:"Environmental Science",s2:"Environmental Science"},{id:19,zh:"地球与行星科学",en:"Earth and Planetary Sciences",s2:"Geology"},
 {id:29,zh:"护理学",en:"Nursing",s2:"Medicine"},{id:36,zh:"健康相关职业",en:"Health Professions",s2:"Medicine"},
 {id:34,zh:"兽医学",en:"Veterinary",s2:"Medicine"},{id:35,zh:"口腔医学",en:"Dentistry",s2:"Medicine"}];
const curField=()=>FIELDS.find(f=>f.id===+SET.field)||FIELDS[0];
const fieldName=()=>curField().zh;
const fieldFilter=()=>"primary_topic.field.id:fields/"+curField().id;
/* ================= 数据 ================= */
const SEEDDATA=window.CREADING_SEED;
const now=Date.now(), DAY=864e5;
const SEED=SEEDDATA.papers;
const BODY=SEEDDATA.body;
const SCHOLARS=SEEDDATA.scholars;
const withTs=a=>a.map(x=>x.ts?x:Object.assign({},x,{ts:now+(x.d||0)*DAY}));
const SEED_NOTES=withTs(SEEDDATA.notes), SEED_SHELF=SEEDDATA.shelf, SEED_COLS=SEEDDATA.cols, SEED_IDEAS=withTs(SEEDDATA.ideas);
let IMPORTED = store.get("imported",[]);   // 用户导入的论文（在书架中）
let CACHE    = store.get("cache",[]);      // 在线展开时缓存的上下游论文（不在书架）
let SHELF    = store.get("shelf",{});
let COLS     = store.get("cols",[]);
let NOTES    = store.get("notes",[]);
let IDEAS    = store.get("ideas",[]);
let SCORES   = store.get("scores",{});
/* v4 迁移：示例库从 Transformer 换为经济学；只移除旧示例数据，保留用户自己的内容 */
if((STORED_SET.v||0)<4&&STORED_SET.v){
  const OLD=["lstm","graves","cho","batchnorm","seq2seq","bahdanau","adam","resnet","layernorm","transformer","gpt","bert","t5","gpt3","vit","clip","lora","instructgpt","llama"];
  OLD.forEach(k=>delete SHELF[k]);
  NOTES=NOTES.filter(n=>!OLD.includes(n.paper));
  if(COLS.map(c=>c.name).join()==="Transformer 谱系,训练技巧,组会待讲") COLS=SEED_COLS;
  Object.entries(SEED_SHELF).forEach(([k,v])=>{if(!SHELF[k])SHELF[k]=v});
  NOTES=NOTES.concat(SEED_NOTES.filter(n=>!NOTES.some(m=>m.id===n.id)));
  store.set("shelf",SHELF);store.set("notes",NOTES);store.set("cols",COLS);
}

NOTES.forEach(n=>{if(!n.ts)n.ts=now});
const saveIdeas=()=>{store.set("ideas",IDEAS);counts()};
const saveScores=()=>store.set("scores",SCORES);
const saveShelf=()=>{store.set("shelf",SHELF);counts()};
const saveNotes=()=>{store.set("notes",NOTES);counts()};

let P={}, CIT={}, PR=null;
let ALIAS={};
/* 在线文献与本地论文按 DOI 合并：同一篇论文只保留一个节点，引用关系改指向本地 id */
function rebuild(){
  const doiMap={};[...(SET.seedOff?[]:SEED),...IMPORTED].forEach(p=>{if(p.doi)doiMap[p.doi.toLowerCase()]=p.id});
  ALIAS={};
  P={};[...(SET.seedOff?[]:SEED),...IMPORTED].forEach(p=>P[p.id]=p);
  CACHE.forEach(c=>{const hit=c.doi&&doiMap[c.doi.toLowerCase()];if(hit&&hit!==c.id)ALIAS[c.id]=hit;else if(!P[c.id])P[c.id]=c;});
  IMPORTED.forEach(c=>{if(c.oa){const hit=c.doi&&doiMap[c.doi.toLowerCase()];if(hit&&hit!==c.id)ALIAS[c.id]=hit;}});
  Object.values(P).forEach(p=>{if(p.refs&&p.refs.some(r=>ALIAS[r]))p.refs=[...new Set(p.refs.map(r=>ALIAS[r]||r))];});
  CIT={};Object.values(P).forEach(p=>(p.refs||[]).forEach(r=>{if(P[r]&&r!==p.id)(CIT[r]=CIT[r]||[]).push(p.id)}));
  PR=null;
}
rebuild();
const ALL=()=>Object.values(P);
const citers=id=>CIT[id]||[];
const inShelf=id=>!!SHELF[id];

/* ================= 工具 ================= */
const $=(s,el=document)=>el.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const icon=n=>`<svg class="i"><use href="#i-${n}"/></svg>`;
const fmt=n=>n==null?"—":n>=1000?(n/1000).toFixed(n>=100000?0:1).replace(/\.0$/,"")+"k":String(n);
const safeUrl=u=>/^https?:\/\//i.test(u||"")?u:null;
const pdfUrl=p=>safeUrl(p.pdf)||(p.arxiv?`https://arxiv.org/pdf/${p.arxiv}`:null);
const absUrl=p=>p.arxiv?`https://arxiv.org/abs/${p.arxiv}`:p.doi?`https://doi.org/${p.doi}`:null;
const callno=p=>p.arxiv?`arXiv:${p.arxiv}`:p.doi?`DOI:${p.doi}`:p.local?"本地文件":"无公开编号";
const yr=p=>p.year||"—";
const venueYear=p=>[esc(p.venue||""),p.year&&!/\d{4}/.test(p.venue||"")?p.year:""].filter(Boolean).join(" · ");
const STLABEL={todo:"待读",reading:"在读",done:"已读"};
let toastT; function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("on"),2600);}
function hi(text,q){const t=esc(text);if(!q)return t;
  const w=q.trim().split(/\s+/).filter(Boolean).map(x=>esc(x).replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));
  return w.length?t.replace(new RegExp("("+w.join("|")+")","gi"),'<mark class="q">$1</mark>'):t;}
function dlBtn(p,label="PDF"){const u=pdfUrl(p);
  return u?`<button class="btn ghost${label?"":" icon-only"}" data-dl="${esc(p.id)}" title="下载 PDF：存到电脑，并放进 creading 直接阅读" aria-label="下载 PDF">${icon("down")}${label}</button>`
          :`<span class="btn ghost${label?"":" icon-only"}" aria-disabled="true" title="没有找到开放获取的 PDF">${icon("down")}${label?"无公开 PDF":""}</span>`;}
function counts(){$("#c-shelf").textContent=Object.keys(SHELF).filter(k=>P[k]).length;$("#c-notes").textContent=NOTES.length;$("#c-write").textContent=IDEAS.length;
  const on=[SET.oaKey||SET.proxy?"OpenAlex 已配置":"OpenAlex 未配置 Key",SET.aiKey||SET.proxy?"AI 已配置":"AI 未配置"];
  $("#conn").innerHTML=on.map(x=>`<span class="${/未/.test(x)?"":"ok"}">${x}</span>`).join("");}
const loaded={};
function loadScript(src){return loaded[src]||(loaded[src]=new Promise((ok,no)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=()=>{delete loaded[src];no(new Error("脚本加载失败："+src))};document.head.appendChild(s)}));}
const D3="assets/vendor/d3.min.js";
const PDFJS="assets/vendor/pdf.min.js";
const PDFJS_WORKER="assets/vendor/pdf.worker.min.js";
function addToShelf(id,st="todo"){if(!SHELF[id]){SHELF[id]={st,pg:0,dl:false,cols:[],added:Date.now()};saveShelf();PR=null;}}

/* ================= 分析：核心度与关联度 ================= */
function pagerank(){
  if(PR) return PR;
  const ids=ALL().map(p=>p.id), N=ids.length, d=.85; let r={}; ids.forEach(i=>r[i]=1/N);
  for(let it=0;it<40;it++){
    const nx={}; ids.forEach(i=>nx[i]=(1-d)/N); let dangling=0;
    ids.forEach(i=>{const out=(P[i].refs||[]).filter(x=>P[x]); if(!out.length) dangling+=r[i]; else out.forEach(o=>nx[o]+=d*r[i]/out.length);});
    ids.forEach(i=>nx[i]+=d*dangling/N); r=nx;
  }
  const max=Math.max(...Object.values(r)); const rank=[...ids].sort((a,b)=>r[b]-r[a]);
  PR={score:Object.fromEntries(ids.map(i=>[i,r[i]/max])),rank:Object.fromEntries(rank.map((i,k)=>[i,k+1])),n:N};
  return PR;
}
function relevance(id){
  const shelf=Object.keys(SHELF).filter(x=>P[x]&&x!==id), p=P[id];
  const citedBy=shelf.filter(s=>(P[s].refs||[]).includes(id));
  const cites=shelf.filter(s=>(p.refs||[]).includes(s));
  const myRefs=new Set(p.refs||[]); let shared=0;
  shelf.forEach(s=>(P[s].refs||[]).forEach(r=>{if(myRefs.has(r))shared++}));
  const score=2*citedBy.length+1.5*cites.length+.5*shared;
  const why=[];
  if(citedBy.length) why.push(`书架中 ${citedBy.length} 篇引用了它`);
  if(cites.length) why.push(`它引用了你书架中的 ${cites.length} 篇`);
  if(shared) why.push(`与书架论文共享 ${shared} 条参考文献`);
  return {score,why,citedBy,cites,shared};
}
function recommend(n=4){
  return ALL().filter(p=>!inShelf(p.id)).map(p=>({p,r:relevance(p.id)})).filter(x=>x.r.score>0)
    .sort((a,b)=>b.r.score-a.r.score||pagerank().score[b.p.id]-pagerank().score[a.p.id]).slice(0,n);
}

/* ================= OpenAlex ================= */
const OA_SELECT="id,doi,display_name,publication_year,cited_by_count,authorships,primary_location,best_oa_location,referenced_works,abstract_inverted_index,topics";
/* OpenAlex：最多 4 个请求同时进行；429 先按 Retry-After 退避重试，再区分“太频繁”和“额度用完” */
let OA_RUN=0;const OA_Q=[];
const oaSlot=()=>new Promise(ok=>{if(OA_RUN<4){OA_RUN++;ok();}else OA_Q.push(ok);});
const oaFree=()=>{const n=OA_Q.shift();n?n():OA_RUN--;};
async function oa(path,params={}){
  const base=SET.proxy?SET.proxy.replace(/\/$/,"")+"/openalex/":"https://api.openalex.org/";
  const u=new URL(path,base);
  Object.entries(params).forEach(([k,v])=>u.searchParams.set(k,v));
  // 用了代理也带上浏览器里的 Key；Worker 里存了 OPENALEX_KEY 时以 Worker 的为准
  if(SET.oaKey) u.searchParams.set("api_key",SET.oaKey);
  if(SET.oaMail) u.searchParams.set("mailto",SET.oaMail);
  await oaSlot();
  try{
    for(let tryN=0;;tryN++){
      let r; try{r=await fetch(u)}catch(e){throw new Error("网络请求失败：请检查网络，或在设置中配置代理")}
      if(r.status===401||r.status===403) throw new Error("OpenAlex 拒绝了请求：API Key 无效。请在设置中检查 Key"+(SET.proxy?"，以及 Worker 里的 OPENALEX_KEY":""));
      if(r.status===429){
        const txt=await r.text().catch(()=>"");const wait=Math.min(8,+(r.headers.get("retry-after")||0)||(tryN+1)*1.5);
        const daily=/daily|per day|credit|budget|quota|exceed/i.test(txt)&&!/second|too many requests/i.test(txt);
        if(!daily&&tryN<2){await new Promise(ok=>setTimeout(ok,wait*1000));continue;}
        const keyed=!!(SET.oaKey||SET.proxy);
        throw new Error(daily?`OpenAlex 提示额度不足${keyed?"":"：现在没有使用 API Key，填写免费 Key 后额度会多很多"}${txt?"（"+txt.replace(/<[^>]+>/g,"").trim().slice(0,120)+"）":""}`
          :"OpenAlex 提示请求太频繁（每秒次数限制，不是今日额度），请稍等几秒再试");
      }
      if(!r.ok) throw new Error("OpenAlex 返回错误 "+r.status);
      return r.json();
    }
  }finally{oaFree();}
}
function abstractOf(w){const inv=w.abstract_inverted_index;if(!inv)return "";
  const arr=[];Object.entries(inv).forEach(([word,pos])=>pos.forEach(i=>arr[i]=word));return arr.join(" ");}
function mapWork(w){
  const urls=[w.doi,w.primary_location?.landing_page_url,w.best_oa_location?.landing_page_url].filter(Boolean).join(" ");
  const ax=(urls.match(/arxiv\.org\/abs\/([\w.\-\/]+?)(v\d+)?(?:$|\s)/i)||urls.match(/10\.48550\/arxiv\.([\w.\-]+)/i)||[])[1]||null;
  const au=(w.authorships||[]).map(a=>a.author?.display_name).filter(Boolean);
  const abs=abstractOf(w);
  return {id:w.id.split("/").pop(),oa:true,doi:w.doi?w.doi.replace(/^https?:\/\/doi\.org\//i,""):null,arxiv:ax,
    year:w.publication_year||null,venue:w.primary_location?.source?.display_name||"",title:w.display_name||"(无标题)",
    authors:au.slice(0,6).join(", ")+(au.length>6?", et al.":""),cites:w.cited_by_count??null,
    tags:(w.topics||[]).slice(0,2).map(t=>t.display_name),refs:(w.referenced_works||[]).map(x=>x.split("/").pop()),
    sum:abs?abs.slice(0,600)+(abs.length>600?"…":""):"OpenAlex 未提供摘要。",pdf:safeUrl(w.best_oa_location?.pdf_url)};
}
function putCache(list){
  const have=new Set([...IMPORTED.map(p=>p.id),...SEED.map(p=>p.id)]);
  const map=new Map(CACHE.map(p=>[p.id,p]));
  list.forEach(p=>{if(!have.has(p.id))map.set(p.id,p)});
  CACHE=[...map.values()].slice(-400); store.set("cache",CACHE); rebuild();
}
function importPaper(p,st="todo"){
  const same=p.doi&&[...SEED,...IMPORTED].find(x=>x.id!==p.id&&x.doi&&x.doi.toLowerCase()===p.doi.toLowerCase());
  if(same){ if(!same.pdf&&p.pdf)same.pdf=p.pdf; addToShelf(same.id,st); return same; }
  if(!SEED.some(x=>x.id===p.id)){IMPORTED=IMPORTED.filter(x=>x.id!==p.id).concat([p]);CACHE=CACHE.filter(x=>x.id!==p.id);store.set("imported",IMPORTED);store.set("cache",CACHE);rebuild();}
  addToShelf(p.id,st);
  return P[p.id]||p;
}
async function importById(raw){
  let s=raw.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i,"");
  let path;
  const ax=s.match(/(?:arxiv\.org\/(?:abs|pdf)\/|arxiv:)?(\d{4}\.\d{4,5})(v\d+)?/i);
  if(/^W\d+$/i.test(s)) path="works/"+s.toUpperCase();
  else if(/^10\.\S+\/\S+/.test(s)) path="works/doi:"+s;
  else if(ax) path="works/doi:10.48550/arXiv."+ax[1];
  else throw new Error("无法识别：请输入 DOI、arXiv 编号（如 1706.03762）或 OpenAlex ID（如 W2963403868）");
  const w=await oa(path,{select:OA_SELECT});
  const p=mapWork(w); if(ax&&!p.arxiv)p.arxiv=ax[1]; return importPaper(p);
}


/* ================= 其他学术数据源 =================
 * 能直连的用浏览器直接请求；不允许跨域的（arXiv）只能经由代理。
 */
const stripTags=t=>String(t||"").replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim();
const slug=s=>String(s).replace(/[^\w.\-]/g,"_");
async function srcFetch(name,direct,proxyPath,opts={}){
  const url=SET.proxy&&proxyPath?SET.proxy.replace(/\/$/,"")+proxyPath:direct;
  if(!url) throw new Error(`${name} 不允许网页直接调用，需要在设置中配置代理后才能使用`);
  let r; try{r=await fetch(url,opts)}catch(e){throw new Error(`无法连接 ${name}（可能被浏览器跨域拦截或网络不通）。可以换一个数据源，或在设置中配置代理`)}
  if(r.status===429) throw new Error(`${name} 请求太频繁，请稍后再试`);
  if(!r.ok) throw new Error(`${name} 返回错误 ${r.status}`);
  return opts.text?r.text():r.json();
}
/* 在线检索：o = {sort:"rel"|"new"|"old"|"cites", from:年份, to:年份}，排序和年份筛选尽量交给数据库服务器完成 */
const SORTS={rel:"相关度",new:"最新发表",cites:"引用最多",old:"最早发表"};
const MODES={all:"全部",title:"标题",author:"作者",topic:"主题",journal:"期刊",doi:"DOI"};
async function oaEntities(kind,q){
  const sel={authors:"id,display_name,works_count,cited_by_count,last_known_institutions,topics",topics:"id,display_name,works_count,field,subfield",sources:"id,display_name,works_count,host_organization_name,type"}[kind];
  const j=await oa(kind,{search:q,per_page:6,select:sel});
  return (j.results||[]).map(x=>({id:x.id.split("/").pop(),name:x.display_name,count:x.works_count,cites:x.cited_by_count,
    sub:kind==="authors"?[(x.last_known_institutions||[])[0]?.display_name,(x.topics||[])[0]?.display_name].filter(Boolean).join(" · "):kind==="topics"?[x.field?.display_name,x.subfield?.display_name].filter(Boolean).join(" / "):(x.host_organization_name||x.type||"")}));
}
const nowY=new Date().getFullYear();
const mapCrossref=w=>{const au=(w.author||[]).map(a=>[a.given,a.family].filter(Boolean).join(" ")).filter(Boolean);const abs=stripTags(w.abstract);
  return {id:"doi_"+slug(w.DOI),src:"crossref",doi:w.DOI,arxiv:null,year:w.issued?.["date-parts"]?.[0]?.[0]||null,venue:(w["container-title"]||[])[0]||"",
    title:stripTags((w.title||[])[0])||"(无标题)",authors:au.slice(0,6).join(", ")+(au.length>6?", et al.":""),cites:w["is-referenced-by-count"]??null,
    tags:(w.subject||[]).slice(0,2),refs:[],sum:abs?abs.slice(0,600):"Crossref 未提供摘要。",pdf:null};};
const mapS2=w=>{const au=(w.authors||[]).map(a=>a.name);const ex=w.externalIds||{};
  return {id:"s2_"+slug(w.paperId),src:"s2",doi:ex.DOI||null,arxiv:ex.ArXiv||null,year:w.year||null,venue:w.venue||"",title:w.title||"(无标题)",
    authors:au.slice(0,6).join(", ")+(au.length>6?", et al.":""),cites:w.citationCount??null,tags:(w.fieldsOfStudy||[]).slice(0,2),refs:[],
    sum:(w.tldr?.text?"TLDR："+w.tldr.text+" ":"")+((w.abstract||"").slice(0,500)||(w.tldr?"":"未提供摘要。")),pdf:safeUrl(w.openAccessPdf?.url)};};
const SOURCES={
  openalex:{name:"OpenAlex",desc:"2 亿余篇，全学科，含引用关系",sorts:["rel","new","cites","old"],modes:["all","title","author","topic","journal","doi"],async search(q,o={}){
    const m=o.mode||"all";
    if(m==="doi"){const w=await oa("works/doi:"+q.replace(/^https?:\/\/(dx\.)?doi\.org\//i,""),{select:OA_SELECT});return {total:1,list:[mapWork(w)]};}
    const pr={per_page:20,select:OA_SELECT};const f=[];let ent=null,ents=null;
    if(m==="all"){pr.search=q;if(SET.econ)f.push(fieldFilter());}
    else if(m==="title")f.push("title.search:"+q.replace(/[,|]/g," "));
    else{const kind={author:"authors",topic:"topics",journal:"sources"}[m];ents=await oaEntities(kind,q);
      if(!ents.length)return {total:0,list:[],entities:[],note:`OpenAlex 里没有找到匹配的${MODES[m]}。`};
      ent=ents.find(x=>x.id===o.entity)||ents[0];f.push({author:"authorships.author.id:",topic:"topics.id:",journal:"primary_location.source.id:"}[m]+ent.id);}
    if(o.from)f.push("from_publication_date:"+o.from+"-01-01");if(o.to)f.push("to_publication_date:"+o.to+"-12-31");if(f.length)pr.filter=f.join(",");
    const so={new:"publication_date:desc",old:"publication_date:asc",cites:"cited_by_count:desc"}[o.sort]||(pr.search?null:"cited_by_count:desc");if(so)pr.sort=so;
    const j=await oa("works",pr);return {total:j.meta?.count,list:(j.results||[]).map(mapWork),entities:ents,entity:ent?.id,note:!pr.search&&(!o.sort||o.sort==="rel")?"按字段检索没有“相关度”，已按引用数排序。":""};}},
  crossref:{name:"Crossref",desc:"DOI 注册机构，覆盖期刊与会议，无需 Key",sorts:["rel","new","cites","old"],modes:["all","title","author","journal","doi"],async search(q,o={}){
    const m=o.mode||"all";
    if(m==="doi"){const d=q.replace(/^https?:\/\/(dx\.)?doi\.org\//i,"");const j=await srcFetch("Crossref","https://api.crossref.org/works/"+encodeURIComponent(d),"/crossref/works/"+encodeURIComponent(d));return {total:1,list:[mapCrossref(j.message)]};}
    const u=new URL("https://api.crossref.org/works");u.searchParams.set({all:"query",title:"query.bibliographic",author:"query.author",journal:"query.container-title"}[m]||"query",q);u.searchParams.set("rows","20");
    u.searchParams.set("select","DOI,title,author,issued,container-title,is-referenced-by-count,abstract,subject,link");if(SET.oaMail)u.searchParams.set("mailto",SET.oaMail);
    const f=[];if(o.from)f.push("from-pub-date:"+o.from);if(o.to)f.push("until-pub-date:"+o.to);if(f.length)u.searchParams.set("filter",f.join(","));
    if(o.sort==="new"||o.sort==="old"){u.searchParams.set("sort","published");u.searchParams.set("order",o.sort==="new"?"desc":"asc");}
    if(o.sort==="cites"){u.searchParams.set("sort","is-referenced-by-count");u.searchParams.set("order","desc");}
    const j=await srcFetch("Crossref",u.href,"/crossref/works"+u.search);
    return {total:j.message?.["total-results"],list:(j.message?.items||[]).map(mapCrossref)};}},
  s2:{name:"Semantic Scholar",desc:"AI2 出品，计算机与生物医学强，带 TLDR",sorts:["rel","new","cites","old"],modes:["all","author","doi"],async search(q,o={}){
    const m=o.mode||"all";const F="title,authors,year,venue,citationCount,externalIds,openAccessPdf,fieldsOfStudy";
    if(m==="doi"){const d=encodeURIComponent(q.replace(/^https?:\/\/(dx\.)?doi\.org\//i,""));const j=await srcFetch("Semantic Scholar",`https://api.semanticscholar.org/graph/v1/paper/DOI:${d}?fields=${F},abstract,tldr`,`/s2/graph/v1/paper/DOI:${d}?fields=${F},abstract,tldr`);return {total:1,list:[mapS2(j)]};}
    if(m==="author"){const qs=`query=${encodeURIComponent(q)}&fields=name,affiliations,paperCount,citationCount&limit=6`;
      const a=await srcFetch("Semantic Scholar","https://api.semanticscholar.org/graph/v1/author/search?"+qs,"/s2/graph/v1/author/search?"+qs);
      const ents=(a.data||[]).map(x=>({id:x.authorId,name:x.name,sub:(x.affiliations||[])[0]||"",count:x.paperCount,cites:x.citationCount}));
      if(!ents.length)return {total:0,list:[],entities:[],note:"Semantic Scholar 里没有找到这位作者。"};
      const ent=ents.find(x=>x.id===o.entity)||ents[0];const pq=`fields=${F}&limit=200`;
      const pj=await srcFetch("Semantic Scholar",`https://api.semanticscholar.org/graph/v1/author/${ent.id}/papers?${pq}`,`/s2/graph/v1/author/${ent.id}/papers?${pq}`);
      let list=(pj.data||[]).map(mapS2).filter(p=>(!o.from||(p.year||0)>=o.from)&&(!o.to||(p.year||9999)<=o.to));
      const k=o.sort||"rel";list.sort((x,y)=>k==="new"?(y.year||0)-(x.year||0):k==="old"?(x.year||9999)-(y.year||9999):(y.cites||0)-(x.cites||0));
      return {total:list.length,list:list.slice(0,20),entities:ents,entity:ent.id,note:k==="rel"?"按作者检索没有“相关度”，已按引用数排序。":""};}
    const bulk=o.sort&&o.sort!=="rel";
    const u=new URL("https://api.semanticscholar.org/graph/v1/paper/search"+(bulk?"/bulk":""));u.searchParams.set("query",q);
    if(bulk)u.searchParams.set("sort",{new:"publicationDate:desc",old:"publicationDate:asc",cites:"citationCount:desc"}[o.sort]);else u.searchParams.set("limit","20");
    u.searchParams.set("fields",bulk?"title,authors,year,venue,citationCount,externalIds,openAccessPdf,fieldsOfStudy":"title,authors,year,venue,citationCount,abstract,externalIds,openAccessPdf,tldr,fieldsOfStudy");
    if(SET.econ&&curField().s2)u.searchParams.set("fieldsOfStudy",curField().s2);
    if(o.from||o.to)u.searchParams.set("year",`${o.from||1900}-${o.to||nowY}`);
    const j=await srcFetch("Semantic Scholar",u.href,"/s2/graph/v1/paper/search"+(bulk?"/bulk":"")+u.search);
    return {total:j.total,list:(j.data||[]).slice(0,20).map(mapS2),note:bulk?"Semantic Scholar 按排序方式返回时不附带摘要。":""};}},
  epmc:{name:"Europe PMC",desc:"生命科学与医学，含 PubMed 全部记录",sorts:["rel","new","cites","old"],modes:["all","title","author","topic","journal","doi"],async search(q,o={}){
    const m=o.mode||"all",qe=q.replace(/"/g,"");let qq={all:q,title:`TITLE:"${qe}"`,author:`AUTH:"${qe}"`,topic:`(KW:"${qe}" OR MESH:"${qe}")`,journal:`JOURNAL:"${qe}"`,doi:`DOI:"${qe}"`}[m]||q;
    if(o.from||o.to)qq=`(${qq}) AND (PUB_YEAR:[${o.from||1900} TO ${o.to||nowY}])`;
    if(o.sort==="new"||o.sort==="old")qq+=" sort_date:y";if(o.sort==="cites")qq+=" sort_cited:y";
    const u=new URL("https://www.ebi.ac.uk/europepmc/webservices/rest/search");u.searchParams.set("query",qq);u.searchParams.set("format","json");u.searchParams.set("pageSize",o.sort==="old"?"100":"20");u.searchParams.set("resultType","core");
    const j=await srcFetch("Europe PMC",u.href,"/epmc/europepmc/webservices/rest/search"+u.search);
    let res=(j.resultList?.result||[]).map(w=>{const pdf=(w.fullTextUrlList?.fullTextUrl||[]).find(f=>f.documentStyle==="pdf"&&/open/i.test(f.availability||""));
      return {id:"epmc_"+slug(w.source+"_"+w.id),src:"epmc",doi:w.doi||null,arxiv:null,pmid:w.pmid||null,year:+w.pubYear||null,venue:w.journalInfo?.journal?.title||w.journalTitle||w.bookOrReportDetails?.publisher||"",
        title:stripTags(w.title)||"(无标题)",authors:(w.authorString||"").split(", ").slice(0,6).join(", ")+((w.authorString||"").split(", ").length>6?", et al.":""),
        cites:w.citedByCount??null,tags:(w.keywordList?.keyword||[]).slice(0,2),refs:[],sum:stripTags(w.abstractText).slice(0,600)||"未提供摘要。",pdf:safeUrl(pdf?.url)};});
    if(o.sort==="old")res=res.reverse().slice(0,20);
    return {total:j.hitCount,list:res,note:o.sort==="old"?"Europe PMC 不支持按最早排序，显示的是最新 100 篇中最早的 20 篇；配合年份筛选更准确。":""};}},
  arxiv:{name:"arXiv",desc:"预印本最新成果；需配置代理",sorts:["rel","new","old"],modes:["all","title","author"],async search(q,o={}){
    const m=o.mode||"all";let sq=m==="title"?`ti:"${q.replace(/"/g,"")}"`:m==="author"?`au:"${q.replace(/"/g,"")}"`:"all:"+q;if(o.from||o.to)sq=`(${sq}) AND submittedDate:[${o.from||1991}01010000 TO ${o.to||nowY}12312359]`;
    const by=o.sort==="new"||o.sort==="old"?"submittedDate":"relevance",ord=o.sort==="old"?"ascending":"descending";
    const u="/arxiv/api/query?search_query="+encodeURIComponent(sq)+"&max_results=20&sortBy="+by+"&sortOrder="+ord;
    const xml=await srcFetch("arXiv",null,u,{text:true});const d=new DOMParser().parseFromString(xml,"application/xml");
    const T=(el,tag)=>stripTags(el.getElementsByTagName(tag)[0]?.textContent);
    const entries=[...d.getElementsByTagName("entry")];
    return {total:+(d.getElementsByTagName("opensearch:totalResults")[0]?.textContent||entries.length),note:o.sort==="cites"?"arXiv 没有引用数据，已按相关度显示。":"",list:entries.map(e=>{
      const id=(T(e,"id").match(/abs\/(.+?)(v\d+)?$/)||[])[1]||T(e,"id");const au=[...e.getElementsByTagName("author")].map(a=>T(a,"name"));
      return {id:"arxiv_"+slug(id),src:"arxiv",doi:T(e,"arxiv:doi")||null,arxiv:id,year:+T(e,"published").slice(0,4)||null,venue:"arXiv",title:T(e,"title"),
        authors:au.slice(0,6).join(", ")+(au.length>6?", et al.":""),cites:null,tags:[e.getElementsByTagName("category")[0]?.getAttribute("term")].filter(Boolean),refs:[],sum:T(e,"summary").slice(0,600),pdf:`https://arxiv.org/pdf/${id}`};})};}}
};
/* 导入非 OpenAlex 来源的论文时，若有 DOI 或 arXiv 号且可用 OpenAlex，则用 OpenAlex 补全引用关系 */
async function importAny(p){
  if(p.oa||!(SET.oaKey||SET.proxy)||!(p.doi||p.arxiv)){importPaper(p);return p;}
  try{const q=await importById(p.doi||p.arxiv);if(!q.pdf&&p.pdf){q.pdf=p.pdf;store.set("imported",IMPORTED);}return q;}catch(e){importPaper(p);return p;}
}
/* 去其他数据库查找 */
function outLinks(p,compact){
  const t=encodeURIComponent(p.title||"");const L=[
    ["Google 学术",`https://scholar.google.com/scholar?q=${t}`],
    ["百度学术",`https://xueshu.baidu.com/s?wd=${t}`],
    ["Semantic Scholar",`https://www.semanticscholar.org/search?q=${t}`],
    p.arxiv?["arXiv",`https://arxiv.org/abs/${encodeURIComponent(p.arxiv)}`]:["arXiv",`https://arxiv.org/search/?query=${t}&searchtype=all`],
    ["RePEc/IDEAS",`https://ideas.repec.org/cgi-bin/htsearch?q=${t}`],
    ["SSRN",`https://papers.ssrn.com/sol3/results.cfm?txtKey_Words=${t}`],
    p.doi?["Unpaywall 找免费全文",`https://unpaywall.org/${p.doi}`]:null,
    p.doi?["DOI 原文",`https://doi.org/${p.doi}`]:null,
    !compact?["DBLP",`https://dblp.org/search?q=${t}`]:null
  ].filter(Boolean);
  return `<div class="outlinks"><span>去其他库查找：</span>${L.map(([n,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener">${n}</a>`).join("")}</div>`;
}

/* ================= IndexedDB：本地 PDF ================= */
const idb={db:null,
  open(){return this.db||(this.db=new Promise((ok,no)=>{const r=indexedDB.open("wenmai",2);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains("pdfs"))d.createObjectStore("pdfs");if(!d.objectStoreNames.contains("meta"))d.createObjectStore("meta");};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))},
  async meta(k,v){const db=await this.open();return new Promise((ok,no)=>{const t=db.transaction("meta",v===undefined?"readonly":"readwrite");const st=t.objectStore("meta");
    if(v===undefined){const q=st.get(k);q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null);}else{v===null?st.delete(k):st.put(v,k);t.oncomplete=()=>ok(v);t.onerror=()=>no(t.error);}})},
  async put(k,v){const db=await this.open();return new Promise((ok,no)=>{const t=db.transaction("pdfs","readwrite");t.objectStore("pdfs").put(v,k);t.oncomplete=ok;t.onerror=()=>no(t.error)})},
  async keys(){try{const db=await this.open();return await new Promise(ok=>{const q=db.transaction("pdfs").objectStore("pdfs").getAllKeys();q.onsuccess=()=>ok(q.result||[]);q.onerror=()=>ok([])})}catch(e){return []}},
  async del(k){const db=await this.open();return new Promise((ok,no)=>{const t=db.transaction("pdfs","readwrite");t.objectStore("pdfs").delete(k);t.oncomplete=ok;t.onerror=()=>no(t.error)})},
  async get(k){try{const db=await this.open();return await new Promise(ok=>{const q=db.transaction("pdfs").objectStore("pdfs").get(k);q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null)})}catch(e){return null}}
};
async function importLocalPdf(file,attachTo,mine){
  if(!file||!/pdf$/i.test(file.type||file.name)) throw new Error("请选择 PDF 文件");
  let id=attachTo;
  if(!id){
    id="local-"+Date.now().toString(36);
    importPaper({id,local:true,mine:!!mine,title:file.name.replace(/\.pdf$/i,""),authors:mine?"我":"本地导入",year:mine?new Date().getFullYear():null,venue:mine?"我的文章":"本地 PDF",cites:null,tags:[mine?"我的文章":"本地"],refs:[],sum:mine?"我自己的文章。可以在阅览页让 AI 帮你找问题、提建议。":"本地导入的 PDF。可在阅览页让 AI 生成摘要，或用 DOI 关联到 OpenAlex 补全信息。"},"reading");
  }
  await storePdf(id,file); SHELF[id]=Object.assign(SHELF[id]||{st:"reading",pg:0,cols:[]},{dl:true}); saveShelf();
  return id;
}

/* ================= AI 助读 ================= */
const PRESETS={
  deepseek:{name:"DeepSeek",base:"https://api.deepseek.com",model:"deepseek-flash"},
  qwen:{name:"通义千问（DashScope 兼容模式）",base:"https://dashscope.aliyuncs.com/compatible-mode/v1",model:"qwen-plus"},
  custom:{name:"自定义 OpenAI 兼容接口",base:"",model:""}
};
function aiBase(){return SET.proxy?SET.proxy.replace(/\/$/,"")+"/ai":SET.aiBase.replace(/\/$/,"");}
/* AI 请求路线：浏览器里填了 Key → 先直连你选的服务（DeepSeek 等支持网页直连），连不上再经代理并带上这个 Key；
   没填 Key → 经代理，由 Worker 里的 AI_KEY 提供 */
const APP_VER="0.7.9";
let AI_LAST_ROUTE="";
/* 复制 Key 时常带进空格、换行、零宽字符、中文引号或“Bearer ”前缀 */
const cleanKey=k=>String(k||"").replace(/^\s*bearer\s+/i,"").replace(/[^\x21-\x7e]/g,"").replace(/^["'“”]+|["'“”]+$/g,"");
const maskKey=k=>{k=cleanKey(k);return k?k.slice(0,3)+"…"+k.slice(-4)+`（${k.length} 位）`:"无";};
async function aiFetch(path,body,signal){
  const direct=SET.aiBase.replace(/\/$/,"")+path,proxy=SET.proxy?SET.proxy.replace(/\/$/,"")+"/ai"+path:null;
  const routes=(SET.aiKey?[direct,proxy]:[proxy]).filter(Boolean);
  if(!routes.length)throw new Error("还没有连接 AI：请在设置中填写 API Key");
  const headers={"Content-Type":"application/json"};if(SET.aiKey)headers.Authorization="Bearer "+cleanKey(SET.aiKey);
  let last;
  for(const u of routes){try{AI_LAST_ROUTE=u===direct?"直连 "+new URL(direct).host:"经代理";return await fetch(u,body?{method:"POST",headers,signal,body:JSON.stringify(body)}:{headers,signal});}catch(e){if(e.name==="AbortError")throw e;last=e;}}
  throw new Error(SET.proxy?"无法连接 AI 接口（直连和代理都失败了），请检查网络和代理地址":"无法连接 AI 接口（可能被浏览器跨域拦截），可在设置中配置代理");
}
const aiErr=r=>`AI 接口返回 ${r.status}${r.status===401?"：API Key 无效（如果用了代理，也检查 Worker 里的 AI_KEY）":r.status===402?"：账户余额不足":r.status===404?"：模型名或接口地址不对":""}`;
async function aiStream(messages,onDelta,signal){
  const r=await aiFetch("/chat/completions",{model:SET.aiModel,messages,stream:true,temperature:.4},signal);
  if(!r.ok){let t="";try{t=(await r.text()).slice(0,240)}catch(e){} throw new Error(aiErr(r)+" "+t)}
  const rd=r.body.getReader(),dec=new TextDecoder();let buf="";
  for(;;){const {done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;
    while((i=buf.indexOf("\n"))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!line.startsWith("data:"))continue;const d=line.slice(5).trim();if(d==="[DONE]")return;
      try{const j=JSON.parse(d),c=j.choices?.[0]?.delta||{};if(c.reasoning_content)onDelta(c.reasoning_content,"think");if(c.content)onDelta(c.content,"text")}catch(e){}}}
}
/* ================= Markdown（AI 输出）：公式、表格、标题、列表 ================= */
// 公式写法：$$…$$、\[…\] 为独立公式；$…$、\(…\) 为行内公式。先抽出公式再处理其余 Markdown，避免 * _ 被误当成格式。
function texHTML(tex,disp){
  if(window.katex){try{return window.katex.renderToString(tex,{output:"mathml",displayMode:disp,throwOnError:false,strict:"ignore"});}catch(e){}}
  else loadKatexSoon();
  return `<span class="tex${disp?" disp":""}" data-tex="${esc(tex)}">${esc(tex)}</span>`;
}
let katexP=null;
function loadKatexSoon(){if(katexP)return;katexP=loadScript("assets/vendor/katex.min.js").then(()=>renderMath(document)).catch(()=>{katexP=null;});}
function md(src){
  src=String(src||"").replace(/\r/g,"");
  const math=[];const keep=(tex,disp)=>{math.push(texHTML(tex.trim(),disp));return `\u0000M${math.length-1}\u0000`;};
  const code=[];
  src=src.replace(/```(\w*)\n?([\s\S]*?)```/g,(m,l,cd)=>{code.push(`<pre><code>${esc(cd.replace(/\n$/,""))}</code></pre>`);return `\n\n\u0000C${code.length-1}\u0000\n\n`;});
  // AI 偶尔把公式包在反引号里：`$x$`、`\frac{a}{b}` 也按公式处理
  src=src.replace(/`([^`\n]+)`/g,(m,cd)=>{const t=cd.trim();
    if(/^\$\$?[\s\S]+\$\$?$/.test(t))return t;
    if(/\\[a-zA-Z]+|[_^]\{/.test(t)&&!/[;=]\s*$|\(\)|=>|function/.test(t))return "$"+t+"$";
    code.push(`<code>${esc(cd)}</code>`);return `\u0000C${code.length-1}\u0000`;});
  src=src.replace(/\\begin\{(equation|align|gather|multline|eqnarray|displaymath)(\*?)\}([\s\S]+?)\\end\{\1\2\}/g,(m,env,st,t)=>"\n\n"+keep(/align|eqnarray/.test(env)?"\\begin{aligned}"+t.replace(/\\label\{[^}]*\}/g,"")+"\\end{aligned}":t.replace(/\\label\{[^}]*\}/g,""),true)+"\n\n")
         .replace(/\$\$([\s\S]+?)\$\$/g,(m,t)=>"\n\n"+keep(t,true)+"\n\n")
         .replace(/\\\[([\s\S]+?)\\\]/g,(m,t)=>"\n\n"+keep(t,true)+"\n\n")
         .replace(/\\\(([\s\S]+?)\\\)/g,(m,t)=>keep(t,false))
         // 行内 $…$：开头结尾不能是空格，结束后不能紧跟数字（避免 “$5 和 $10” 这类金额）
         .replace(/(^|[^\\$])\$([^$\n]{1,400}?)\$(?!\d)/g,(m,pre,t)=>{
           // 首尾有空格时（如 “$ q_H $”），只有内容明显是公式才算，避免把 “$5 和 $10” 当公式
           if((/^\s|\s$/.test(t))&&!/[\\^_{}=<>]/.test(t))return m;
           if(/^\s*\d[\d,.]*\s*(万|亿|million|billion|美元|元)?\s*$/i.test(t))return m;
           return pre+keep(t,false);});
  const inline=t=>esc(t).replace(/\*\*([^*\n]+)\*\*/g,"<b>$1</b>").replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g,"$1<i>$2</i>").replace(/~~([^~\n]+)~~/g,"<s>$1</s>");
  const cells=l=>l.trim().replace(/^\||\|$/g,"").split("|").map(x=>x.trim());
  const html=src.split(/\n{2,}/).map(b=>{
    const t=b.trim();if(!t)return "";
    if(/^\u0000[CM]\d+\u0000$/.test(t))return t.startsWith("\u0000M")?`<div class="md-eq">${t}</div>`:t;
    const lines=t.split("\n");
    if(lines.length>=2&&/\|/.test(lines[0])&&/^\s*\|?\s*:?-{2,}/.test(lines[1])){
      const head=cells(lines[0]),rows=lines.slice(2).filter(l=>l.includes("|")).map(cells);
      return `<div class="md-tbl"><table><thead><tr>${head.map(h=>`<th>${inline(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${inline(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;}
    let out="",list=null,para=[];
    const flushP=()=>{if(para.length){out+=`<p>${para.map(inline).join("<br>")}</p>`;para=[];}};
    const flushL=()=>{if(list){out+=`<${list.t}>${list.items.map(x=>`<li>${inline(x)}</li>`).join("")}</${list.t}>`;list=null;}};
    for(const l of lines){let m;
      if(m=l.match(/^\s*(#{1,6})\s+(.*)$/)){flushP();flushL();out+=`<h4 class="md-h${m[1].length}">${inline(m[2])}</h4>`;continue;}
      if(m=l.match(/^\s*([-*+]|\d+[.)])\s+(.*)$/)){flushP();const tp=/\d/.test(m[1])?"ol":"ul";if(list&&list.t!==tp)flushL();list=list||{t:tp,items:[]};list.items.push(m[2]);continue;}
      if(list&&/^\s{2,}\S/.test(l)){list.items[list.items.length-1]+=" "+l.trim();continue;}
      if(m=l.match(/^\s*>\s?(.*)$/)){flushL();flushP();out+=`<blockquote>${inline(m[1])}</blockquote>`;continue;}
      if(/^\s*(-{3,}|\*{3,})\s*$/.test(l)){flushP();flushL();out+="<hr>";continue;}
      flushL();para.push(l);}
    flushP();flushL();return out;}).join("");
  return html.replace(/\u0000M(\d+)\u0000/g,(m,i)=>math[+i]).replace(/\u0000C(\d+)\u0000/g,(m,i)=>code[+i]);
}
/* ================= AI：一次性 JSON 调用、重要性评分、翻译 ================= */
const aiReady=()=>!!(SET.proxy||SET.aiKey);
async function aiJSON(messages){
  const body={model:SET.aiModel,messages,temperature:.2,response_format:{type:"json_object"}};
  let r=await aiFetch("/chat/completions",body);
  if(r.status===400){delete body.response_format; r=await aiFetch("/chat/completions",body);}
  if(!r.ok) throw new Error(aiErr(r));
  const j=await r.json(); const txt=j.choices?.[0]?.message?.content||"";
  const m=txt.match(/\{[\s\S]*\}/); if(!m) throw new Error("AI 没有返回可解析的结果");
  return JSON.parse(m[0]);
}
const SCORE_DIMS=["原创性","学术影响","方法严谨","现实意义","与书架关联"];
async function scorePaper(id){
  const p=P[id], pr=pagerank();
  const shelf=Object.keys(SHELF).filter(k=>P[k]&&k!==id).slice(0,30).map(k=>`- ${P[k].title} (${yr(P[k])})`).join("\n");
  const sys=`你是一位严谨的${fieldName()}领域文献评审。根据给定信息，对论文的重要性做简要评估。只输出 JSON，格式：
{"overall":0-10 的数字(一位小数),"dims":{"原创性":0-10,"学术影响":0-10,"方法严谨":0-10,"现实意义":0-10,"与书架关联":0-10},"priority":"必读|推荐|选读","verdict":"一句话中文评价，不超过40字","reasons":["理由1","理由2","理由3"]}
评分要克制：只有开创性的经典才给 9 分以上。信息不足时如实说明并给出保守分数，不要编造事实。`;
  const user=`【标题】${p.title}\n【作者】${p.authors}\n【发表】${p.venue||"未知"} ${p.year||""}\n【引用数】${p.cites??"未知"}\n【本地引用网络核心度排名】${pr.rank[id]}/${pr.n}\n【摘要】${p.sum}\n【读者书架中的其他论文】\n${shelf||"（空）"}`;
  const j=await aiJSON([{role:"system",content:sys},{role:"user",content:user}]);
  const clamp=x=>Math.max(0,Math.min(10,+x||0));
  const res={overall:Math.round(clamp(j.overall)*10)/10,dims:Object.fromEntries(SCORE_DIMS.map(d=>[d,clamp(j.dims?.[d])])),priority:["必读","推荐","选读"].includes(j.priority)?j.priority:"推荐",
    verdict:String(j.verdict||"").slice(0,80),reasons:(j.reasons||[]).slice(0,3).map(x=>String(x).slice(0,80)),ts:Date.now(),model:SET.aiModel};
  SCORES[id]=res; saveScores(); return res;
}
function scoreBlock(id,compact){
  const s=SCORES[id];
  if(!s) return `<div class="score empty-score"><button class="btn sm" data-score="${esc(id)}">${icon("gauge")}AI 评估重要性</button>${aiReady()?"":`<span class="hint">需先在设置中连接 AI</span>`}</div>`;
  return `<div class="score${compact?" compact":""}">
    <div class="score-top"><b class="num">${s.overall.toFixed(1)}</b><span class="of">/10</span><span class="prio p-${s.priority}">${s.priority}</span><button class="linkbtn" data-score="${esc(id)}" title="重新评估">重评</button></div>
    ${s.verdict?`<p class="verdict">${esc(s.verdict)}</p>`:""}
    ${compact?"":`<div class="dims">${SCORE_DIMS.map(d=>`<div class="dim"><span>${d}</span><span class="dbar"><i style="width:${s.dims[d]*10}%"></i></span><span class="num">${s.dims[d]}</span></div>`).join("")}</div>
    ${s.reasons.length?`<ul class="reasons">${s.reasons.map(r=>`<li>${esc(r)}</li>`).join("")}</ul>`:""}`}
  </div>`;
}
function bindScore(root,after){
  root.querySelectorAll("[data-score]").forEach(b=>b.onclick=async()=>{
    if(!aiReady()){location.hash="#/settings";return;}
    b.disabled=true;b.textContent="评估中…";
    try{await scorePaper(b.dataset.score);after&&after();}catch(e){toast(e.message);b.disabled=false;b.textContent="重试评估";}
  });
}
const isWord=t=>!/[一-鿿]/.test(t)&&t.trim().split(/\s+/).length<=3&&t.length<=40;
const MATH_RULE="原文中的数学符号和公式一律写成 LaTeX：行内用 $…$，单独成行的公式用 $$…$$；不要放进代码块或反引号。从 PDF 复制来的公式可能字符错乱（如 𝑞𝐻、上下标丢失、符号断开），请按上下文还原成正确的 LaTeX。";
function translatePrompt(text){
  if(/[一-鿿]/.test(text)&&!/[a-z]{3}/i.test(text)) return "把下面的中文学术文字翻译成地道的英文学术表达，只输出译文。"+MATH_RULE;
  if(isWord(text)) return `你是${fieldName()}专业英汉词典。对给出的词或短语，严格按以下格式简洁输出：\n**词条** /音标/ 词性\n- 释义：最常用的 1-3 个中文义项\n- ${fieldName()}语境：它在${fieldName()}中的专门含义（若无则写“无特殊含义”）\n- 例句：一句${fieldName()}语境的英文例句（附中文）`;
  return `把下面的学术文字翻译成准确、通顺的中文。${fieldName()}专业术语第一次出现时用括号保留英文原词。只输出译文，不要解释。${MATH_RULE}`;
}

/* ================= 发现：自由探索与 AI 推荐 ================= */
/* 自由探索：从书架出发，沿引用网络走一两步，随机挑几篇没读过的 */
function exploreSample(n=3){
  const shelf=Object.keys(SHELF).filter(k=>P[k]);
  const pool=new Map();
  shelf.forEach(s=>[...(P[s].refs||[]),...citers(s)].forEach(x=>{if(P[x]&&!inShelf(x))pool.set(x,{via:s,dir:(P[s].refs||[]).includes(x)?"up":"down"});}));
  if(pool.size<n) ALL().filter(p=>!inShelf(p.id)&&!pool.has(p.id)).forEach(p=>pool.set(p.id,{via:null}));
  const arr=[...pool.entries()];
  for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}
  return arr.slice(0,n).map(([id,v])=>({p:P[id],via:v.via,dir:v.dir}));
}
async function exploreOnline(){
  const shelf=Object.keys(SHELF).filter(k=>P[k]);if(!shelf.length)throw new Error("书架还是空的");
  const seed=P[shelf[Math.floor(Math.random()*shelf.length)]];
  const q=seed.title.replace(/[^\w\s-]/g," ").split(/\s+/).filter(w=>w.length>3).slice(0,6).join(" ");
  const pr={search:q,per_page:12,select:OA_SELECT,sort:"cited_by_count:desc"};if(SET.econ)pr.filter=fieldFilter();
  const j=await oa("works",pr);const list=(j.results||[]).map(mapWork);putCache(list);
  return {seed,list:list.map(p=>P[p.id]||P[ALIAS[p.id]]).filter(p=>p&&!inShelf(p.id)).slice(0,4)};
}
let AIREC=store.get("airec",null);
async function aiRecommend(){
  const shelf=Object.keys(SHELF).filter(k=>P[k]);
  const cands=[...new Set([...recommend(15).map(x=>x.p.id),...ALL().filter(p=>!inShelf(p.id)).sort((a,b)=>pagerank().score[b.id]-pagerank().score[a.id]).slice(0,20).map(p=>p.id)])].slice(0,30);
  const sys=`你是${fieldName()}方向研究生的读书导师。根据读者书架（含阅读状态）和候选文献，给出个性化推荐。只输出 JSON：
{"picks":[{"id":"候选中的 id","reason":"为什么适合他现在读，不超过45字"}],"directions":[{"title":"值得探索的方向（中文，不超过12字）","query":"用于学术检索的英文关键词","why":"一句话说明，与书架的联系"}]}
picks 从候选中选 3-5 篇，优先填补知识缺口、承上启下的文献；directions 给 3 个。不要编造候选之外的 id。`;
  const user=`【书架】\n${shelf.map(k=>`- ${P[k].title}（${P[k].authors.split(",")[0]}，${yr(P[k])}）[${STLABEL[SHELF[k].st]}]`).join("\n")}\n\n【候选】\n${cands.map(k=>`- id=${k}｜${P[k].title}（${yr(P[k])}）｜${(P[k].tags||[]).join("/")}`).join("\n")}`;
  const j=await aiJSON([{role:"system",content:sys},{role:"user",content:user}]);
  AIREC={ts:Date.now(),picks:(j.picks||[]).filter(x=>P[x.id]).slice(0,5).map(x=>({id:x.id,reason:String(x.reason||"").slice(0,90)})),
    directions:(j.directions||[]).slice(0,4).map(d=>({title:String(d.title||"").slice(0,20),query:String(d.query||"").slice(0,80),why:String(d.why||"").slice(0,90)}))};
  store.set("airec",AIREC);return AIREC;
}
async function loadClassics(){
  const j=await oa("works",{filter:fieldFilter(),sort:"cited_by_count:desc",per_page:100,select:OA_SELECT});
  const list=(j.results||[]).map(w=>Object.assign(mapWork(w),{ctx:true}));putCache(list);return list.length;
}

/* ================= 新用户引导：AI 归纳学科与子方向 ================= */
async function aiProfile(a){
  const sys=`你是学术导航顾问。根据用户的回答，判断他最想学习的学科，并拆分出 3-5 个具体子方向，给出可用于学术数据库检索的英文关键词。只输出 JSON：
{"field_id":学科编号（必须从列表中选）,"summary":"用一两句话复述他的兴趣与目标","level":"入门|进阶|研究","subfields":[{"name":"子方向中文名，不超过10字","query":"英文检索关键词，3-6 个词","why":"为什么推荐这个子方向，不超过40字"}],"advice":"给他的学习路径建议，2-3 句"}
学科列表：${FIELDS.map(f=>f.id+"="+f.zh).join("，")}`;
  const user=`身份：${a.role||"未说明"}\n倾向学科：${a.picked||"未选择"}\n想学什么：${a.want||"未填写"}\n已有基础：${a.base||"未填写"}\n目标：${a.goal||"未说明"}`;
  const j=await aiJSON([{role:"system",content:sys},{role:"user",content:user}]);
  const f=FIELDS.find(x=>x.id===+j.field_id)||FIELDS.find(x=>x.zh===a.picked)||FIELDS[0];
  return {field:f.id,summary:String(j.summary||"").slice(0,160),level:j.level||"入门",advice:String(j.advice||"").slice(0,240),
    subfields:(j.subfields||[]).slice(0,5).map(x=>({name:String(x.name||"").slice(0,16),query:String(x.query||"").slice(0,80),why:String(x.why||"").slice(0,80),on:true})).filter(x=>x.name&&x.query)};
}
/* 用 OpenAlex 为每个子方向找高被引论文，建专题并加入“想看” */
async function buildStarter(subfields,per=3,onStep){
  let added=0;
  for(const sf of subfields){
    onStep&&onStep(sf);
    const j=await oa("works",{search:sf.query,filter:fieldFilter(),sort:"cited_by_count:desc",per_page:per+3,select:OA_SELECT});
    const list=(j.results||[]).map(mapWork).filter(p=>p.title&&p.year).slice(0,per);
    let col=COLS.find(c=>c.name===sf.name);if(!col){col={id:"c"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),name:sf.name};COLS.push(col);}
    list.forEach(p=>{const q=importPaper(p,"todo");const s=SHELF[q.id];if(s&&!(s.cols||[]).includes(col.id)){s.cols=[...(s.cols||[]),col.id];}added++;});
  }
  store.set("cols",COLS);saveShelf();return added;
}
function setSeedOff(off){
  SET.seedOff=off;saveSet();
  if(off){const ids=new Set(SEED.map(p=>p.id));Object.keys(SHELF).forEach(k=>{if(ids.has(k))delete SHELF[k]});
    NOTES=NOTES.filter(n=>!ids.has(n.paper));IDEAS=IDEAS.filter(x=>!["i1","i2"].includes(x.id));COLS=COLS.filter(c=>!SEED_COLS.some(sc=>sc.id===c.id));
    store.set("notes",NOTES);store.set("ideas",IDEAS);store.set("cols",COLS);saveShelf();}
  rebuild();
}

/* ================= 本地文件夹（File System Access API，Chrome / Edge） ================= */
const fsx=window.fsx={handle:null,name:"",
  supported:()=>"showDirectoryPicker" in window,
  async init(){try{this.handle=await idb.meta("dir");this.name=this.handle?.name||"";}catch(e){this.handle=null;}},
  async pick(){const h=await window.showDirectoryPicker({id:"creading",mode:"readwrite"});await idb.meta("dir",h);this.handle=h;this.name=h.name;await this.backup();return h;},
  async forget(){await idb.meta("dir",null);this.handle=null;this.name="";},
  async ok(ask){if(!this.handle)return false;const o={mode:"readwrite"};try{if(await this.handle.queryPermission(o)==="granted")return true;if(ask&&await this.handle.requestPermission(o)==="granted")return true;}catch(e){}return false;},
  fileName(id){const t=(P[id]?.title||"paper").replace(/[\\/:*?"<>|]/g," ").replace(/\s+/g," ").trim().slice(0,80);return `${t} [${id}].pdf`;},
  async write(name,data){const dir=await this.handle.getDirectoryHandle("creading",{create:true});const fh=await dir.getFileHandle(name,{create:true});const w=await fh.createWritable();await w.write(data);await w.close();},
  async savePdf(id,blob){try{if(await this.ok(false))await this.write(this.fileName(id),blob);}catch(e){console.warn(e)}},
  async findPdf(id){try{if(!await this.ok(false))return null;const dir=await this.handle.getDirectoryHandle("creading",{create:true});for await(const [n,h] of dir.entries()){if(h.kind==="file"&&n.endsWith(`[${id}].pdf`))return await h.getFile();}}catch(e){}return null;},
  backupData(){return JSON.stringify({v:5,app:"creading",saved:new Date().toISOString(),imported:IMPORTED,shelf:SHELF,cols:COLS,notes:NOTES,ideas:IDEAS,scores:SCORES},null,1);},
  async backup(){if(await this.ok(false)){await this.write("creading-data.json",new Blob([this.backupData()],{type:"application/json"}));this.last=Date.now();}},
  backupSoon(){clearTimeout(this.t);this.t=setTimeout(()=>this.backup().catch(()=>{}),1500);}
};
fsx.init();
async function askPersist(){try{if(navigator.storage?.persist&&!(await navigator.storage.persisted()))await navigator.storage.persist();}catch(e){}}

/* ================= 在线阅读：不下载也能看 ================= */
async function fetchPdf(url,landing){
  const isPdf=r=>r.ok&&/pdf|octet-stream/i.test(r.headers.get("content-type")||"");
  if(!landing){try{const r=await fetch(url,{mode:"cors"});if(isPdf(r)){const b=await r.blob();if(await looksPdf(b))return {blob:b,via:"direct",url};}}catch(e){}}
  if(SET.proxy){try{const r=await fetch(SET.proxy.replace(/\/$/,"")+"/pdf?url="+encodeURIComponent(url));if(isPdf(r)){const b=await r.blob();if(await looksPdf(b))return {blob:b,via:"proxy",url};}}catch(e){}}
  return null;
}
async function looksPdf(b){try{return b.size>1000&&(await b.slice(0,1024).text()).includes("%PDF");}catch(e){return false;}}
/* 汇总各开放获取来源的全文地址：OpenAlex 全部版本、Unpaywall、Semantic Scholar、arXiv */
async function findPdfUrls(p){
  const pdfs=[],pages=[];const add=(arr,u)=>{u=safeUrl(u);if(u&&!pdfs.includes(u)&&!pages.includes(u))arr.push(u);};
  add(pdfs,p.pdf);if(p.arxiv)add(pdfs,`https://arxiv.org/pdf/${p.arxiv}`);
  const J=pr=>pr.then(r=>r.ok?r.json():null).catch(()=>null);const jobs=[];
  if(p.doi){
    const doi=encodeURIComponent(p.doi);
    jobs.push(J(fetch(`https://api.unpaywall.org/v2/${doi}?email=${encodeURIComponent(SET.oaMail||"creading@users.noreply.github.com")}`)).then(j=>{if(!j)return;[j.best_oa_location,...(j.oa_locations||[])].filter(Boolean).forEach(l=>{add(pdfs,l.url_for_pdf);add(pages,l.url_for_landing_page||l.url);});}));
    jobs.push(J(fetch(`https://api.semanticscholar.org/graph/v1/paper/DOI:${doi}?fields=openAccessPdf,externalIds`)).then(j=>{if(!j)return;add(pdfs,j.openAccessPdf?.url);if(j.externalIds?.ArXiv)add(pdfs,`https://arxiv.org/pdf/${j.externalIds.ArXiv}`);if(j.externalIds?.PubMedCentral)add(pdfs,`https://europepmc.org/articles/PMC${String(j.externalIds.PubMedCentral).replace(/^PMC/,"")}?pdf=render`);}));
  }
  if(p.oa||p.doi)jobs.push(oa(p.oa?`works/${p.id}`:`works/doi:${p.doi}`,{select:"locations"}).then(j=>(j.locations||[]).forEach(l=>{add(pdfs,l.pdf_url);if(l.is_oa)add(pages,l.landing_page_url);})).catch(()=>{}));
  await Promise.all(jobs);
  return {pdfs,pages};
}
/* 依次尝试所有来源；页面地址只经代理（代理会在出版社页面里找 PDF 链接） */
async function fetchPaperPdf(p,onStep){
  onStep&&onStep("查找开放获取全文…");
  const {pdfs,pages}=await findPdfUrls(p);
  const list=[...pdfs.map(u=>[u,false]),...(SET.proxy?pages.map(u=>[u,true]):[])];
  for(let i=0;i<list.length;i++){
    onStep&&onStep(`尝试来源 ${i+1}/${list.length}：${new URL(list[i][0]).hostname}`);
    const got=await fetchPdf(list[i][0],list[i][1]);
    if(got){if(!p.pdf||p.pdf!==got.url){p.pdf=got.url;if(IMPORTED.some(x=>x.id===p.id))store.set("imported",IMPORTED);}return got;}
  }
  return {fail:true,tried:list.length,open:pdfs[0]||pages[0]||absUrl(p)};
}

/* ================= v5 迁移：移除示例库，保留用户自己的内容 ================= */
function setSeedData(on){
  const ids=new Set(SEED.map(p=>p.id));
  if(on){Object.entries(SEED_SHELF).forEach(([k,v])=>{if(!SHELF[k])SHELF[k]=Object.assign({},v)});
    SEED_NOTES.forEach(n=>{if(!NOTES.some(m=>m.id===n.id))NOTES.push(n)});SEED_IDEAS.forEach(x=>{if(!IDEAS.some(m=>m.id===x.id))IDEAS.push(x)});
    SEED_COLS.forEach(c=>{if(!COLS.some(m=>m.id===c.id))COLS.push(c)});}
  else{Object.keys(SHELF).forEach(k=>{if(ids.has(k))delete SHELF[k]});NOTES=NOTES.filter(n=>!ids.has(n.paper)&&!SEED_NOTES.some(m=>m.id===n.id));
    IDEAS=IDEAS.filter(x=>!SEED_IDEAS.some(m=>m.id===x.id));const used=new Set(Object.values(SHELF).flatMap(v=>v.cols||[]));COLS=COLS.filter(c=>!SEED_COLS.some(sc=>sc.id===c.id)||used.has(c.id));
    Object.keys(SCORES).forEach(k=>{if(ids.has(k))delete SCORES[k]});}
  SET.seedOff=!on;SET.tabs=(SET.tabs||[]).filter(k=>!ids.has(k)||on);if(!on&&ids.has(SET.lastRead))SET.lastRead=null;SET.linHist=[];
  saveSet();store.set("notes",NOTES);store.set("ideas",IDEAS);store.set("cols",COLS);store.set("scores",SCORES);saveShelf();
  AIREC=null;store.set("airec",null);rebuild();
}
function setSeedOff(off){setSeedData(!off);}
if((STORED_SET.v||0)<5){ if(STORED_SET.v) setSeedData(false); SET.v=5; saveSet(); }

/* ================= PDF 存储：只存一份 =================
 * 连接了本地文件夹且选择“只存文件夹”时，PDF 只写进文件夹，浏览器里不再另存一份。
 */
async function storePdf(id,blob){
  const folderOnly=SET.pdfStore!=="both"&&await fsx.ok(false);
  if(folderOnly){await fsx.write(fsx.fileName(id),blob);}
  else{await idb.put(id,blob);fsx.savePdf(id,blob);askPersist();}
  return folderOnly?"folder":"browser";
}
async function getPdf(id){return (await idb.get(id))||(await fsx.findPdf(id));}
async function movePdfsToFolder(onStep){
  if(!await fsx.ok(true))throw new Error("需要先授权访问本地文件夹");
  const ks=await idb.keys();let n=0;
  for(const k of ks){onStep&&onStep(n+1,ks.length);const b=await idb.get(k);if(b){await fsx.write(fsx.fileName(k),b);await idb.del(k);n++;}}
  return n;
}

/* ================= AI 补充书目与自动整理专题 ================= */
function shelfDigest(max=60){return Object.keys(SHELF).filter(k=>P[k]).slice(0,max).map(k=>`- id=${k}｜${P[k].title}（${(P[k].authors||"").split(",")[0]}，${yr(P[k])}）｜${(P[k].tags||[]).join("/")}｜${STLABEL[SHELF[k].st]}`).join("\n");}
async function aiExpand(hint){
  const prof=SET.profile?.res;
  const sys=`你是${fieldName()}方向的读书导师。根据读者现有书架和兴趣，找出最值得补充的 3-5 个子方向（优先填补缺口、承上启下，避免与已有内容重复），并给出英文学术检索词。只输出 JSON：
{"subfields":[{"name":"子方向中文名，不超过10字","query":"英文检索关键词 3-6 个词","why":"为什么现在补这个，不超过40字"}]}`;
  const user=`【研究方向】${fieldName()}${prof?.summary?"\n【兴趣】"+prof.summary:""}${hint?"\n【这次想补充】"+hint:""}\n【现有书架】\n${shelfDigest()||"（空）"}`;
  const j=await aiJSON([{role:"system",content:sys},{role:"user",content:user}]);
  return (j.subfields||[]).slice(0,5).map(x=>({name:String(x.name||"").slice(0,16),query:String(x.query||"").slice(0,80),why:String(x.why||"").slice(0,80),on:true})).filter(x=>x.name&&x.query);
}
async function aiOrganize(){
  const sys=`你是文献整理助手。把读者书架上的论文分成 3-7 个主题专题，专题名要具体（如“逆向选择与信号”而不是“经济学”），每篇论文只放进最合适的一个专题。只输出 JSON：
{"collections":[{"name":"专题名，不超过10字","why":"一句话说明这组的共同点","ids":["论文 id"]}]}
必须使用书架中给出的 id，不要编造。`;
  const j=await aiJSON([{role:"system",content:sys},{role:"user",content:"【书架】\n"+shelfDigest(150)}]);
  const seen=new Set();
  return (j.collections||[]).map(c=>({name:String(c.name||"").slice(0,16),why:String(c.why||"").slice(0,80),ids:(c.ids||[]).filter(id=>SHELF[id]&&P[id]&&!seen.has(id)&&seen.add(id))})).filter(c=>c.name&&c.ids.length);
}
function ruleOrganize(){
  const g={};Object.keys(SHELF).filter(k=>P[k]).forEach(k=>{const t=(P[k].tags||[])[0]||"其他";(g[t]=g[t]||[]).push(k);});
  return Object.entries(g).sort((a,b)=>b[1].length-a[1].length).map(([name,ids])=>({name,why:"按论文的第一个学科标签分组",ids}));
}
function applyOrganize(groups,mode){
  if(mode==="replace"){Object.values(SHELF).forEach(s=>s.cols=[]);COLS=[];}
  groups.forEach(g=>{let c=COLS.find(x=>x.name===g.name);if(!c){c={id:"c"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:g.name};COLS.push(c);}
    g.ids.forEach(id=>{const s=SHELF[id];if(s&&!(s.cols||[]).includes(c.id))s.cols=[...(s.cols||[]),c.id];});});
  store.set("cols",COLS);saveShelf();
}
function removeFromShelf(id){const keep=SHELF[id];delete SHELF[id];saveShelf();PR=null;SET.tabs=(SET.tabs||[]).filter(k=>k!==id);saveSet();return keep;}

/* ================= PDF → 网页版 =================
 * 用 PDF.js 取出带坐标的文字，按版面重建：行 → 段落 / 标题。
 * 处理：双栏顺序、页眉页脚与页码、行尾连字符、中文不加空格。图表与复杂公式无法还原。
 */
const PDFCACHE={};
async function loadPdfDoc(blob,id){
  if(PDFCACHE[id]&&PDFCACHE[id].blob===blob)return PDFCACHE[id].doc;
  await loadScript(PDFJS);const lib=window.pdfjsLib;lib.GlobalWorkerOptions.workerSrc=PDFJS_WORKER;
  const doc=await lib.getDocument({data:await blob.arrayBuffer()}).promise;PDFCACHE[id]={blob,doc};return doc;
}
const CJK=/[　-鿿＀-￯]/;
function joinText(a,b){if(!a)return b;if(!b)return a;
  if(/[A-Za-z]-$/.test(a)&&/^[a-z]/.test(b))return a.slice(0,-1)+b;
  if(CJK.test(a.slice(-1))&&CJK.test(b[0]))return a+b;
  return a.replace(/\s+$/,"")+" "+b.replace(/^\s+/,"");}
async function pdfToBlocks(doc,onProgress){
  const pages=[];
  for(let n=1;n<=doc.numPages;n++){
    onProgress&&onProgress(n,doc.numPages);
    const page=await doc.getPage(n),vp=page.getViewport({scale:1}),tc=await page.getTextContent();
    const items=tc.items.filter(i=>i.str&&i.str.trim()).map(i=>({x:i.transform[4],y:i.transform[5],h:Math.abs(i.transform[3])||i.height||10,w:i.width||0,s:i.str}));
    items.sort((a,b)=>b.y-a.y||a.x-b.x);
    const lines=[];
    items.forEach(it=>{const L=lines.find(l=>{const g=Math.max(l.h,it.h)*1.5;return Math.abs(l.y-it.y)<Math.max(2,Math.min(l.h,it.h)*.45)&&it.x-l.x1<g&&l.x0-(it.x+it.w)<g;});
      if(L){L.items.push(it);L.x0=Math.min(L.x0,it.x);L.x1=Math.max(L.x1,it.x+it.w);L.h=Math.max(L.h,it.h);}
      else lines.push({y:it.y,h:it.h,x0:it.x,x1:it.x+it.w,items:[it]});});
    lines.forEach(l=>{l.items.sort((a,b)=>a.x-b.x);let t="",end=null;
      l.items.forEach(it=>{if(end!==null&&it.x-end>l.h*.18&&!/\s$/.test(t)&&!(CJK.test(t.slice(-1))&&CJK.test(it.s[0])))t+=" ";t+=it.s;end=it.x+it.w;});
      l.t=t.replace(/\s+/g," ").trim();l.page=n;});
    pages.push({n,H:vp.height,W:vp.width,lines});
  }
  // 页眉页脚：在多页顶部或底部重复出现的行（数字归一化后比较），以及单独的页码
  const key=t=>t.replace(/\d+/g,"#").toLowerCase();
  const cnt={};pages.forEach(p=>{const edge=p.lines.filter(l=>l.y>p.H*.9||l.y<p.H*.08);new Set(edge.map(l=>key(l.t))).forEach(k=>cnt[k]=(cnt[k]||0)+1);});
  const rep=new Set(Object.keys(cnt).filter(k=>pages.length>=2&&cnt[k]>=Math.max(2,pages.length*.4)));
  pages.forEach(p=>p.lines=p.lines.filter(l=>!(/^[\divxlc\s.\-–—|/]*$/i.test(l.t)&&l.t.length<10&&(l.y>p.H*.88||l.y<p.H*.1))&&!((l.y>p.H*.9||l.y<p.H*.08)&&rep.has(key(l.t)))));
  // 双栏：只在左右两栏同时有文字的高度区间内先读左栏再读右栏；区间上方（标题、作者、摘要）与下方按从上到下
  pages.forEach(p=>{
    const W=p.W,mid=W/2,lines=p.lines,isL=l=>l.x1<mid+W*.04,isR=l=>l.x0>mid-W*.04;
    const left=lines.filter(isL),right=lines.filter(isR);
    if(left.length>=3&&right.length>=3&&(left.length+right.length)/lines.length>.55){
      const top=Math.min(Math.max(...left.map(l=>l.y)),Math.max(...right.map(l=>l.y)))+1;
      const bot=Math.min(Math.min(...left.map(l=>l.y)),Math.min(...right.map(l=>l.y)))-1;
      const inBand=l=>l.y<=top&&l.y>=bot&&(isL(l)||isR(l));
      const above=lines.filter(l=>!inBand(l)&&l.y>top).sort((a,b)=>b.y-a.y),below=lines.filter(l=>!inBand(l)&&l.y<=top).sort((a,b)=>b.y-a.y);
      const L=lines.filter(l=>inBand(l)&&isL(l)).sort((a,b)=>b.y-a.y),R=lines.filter(l=>inBand(l)&&!isL(l)).sort((a,b)=>b.y-a.y);
      above.forEach(l=>l.col="F");below.forEach(l=>l.col="F");L.forEach(l=>l.col="L");R.forEach(l=>l.col="R");
      p.lines=[...above,...L,...R,...below];
    }
  });
  // 正文字号：按字符数加权的众数
  const hist={};pages.forEach(p=>p.lines.forEach(l=>{const k=Math.round(l.h*2)/2;hist[k]=(hist[k]||0)+l.t.length;}));
  const body=+Object.entries(hist).sort((a,b)=>b[1]-a[1])[0]?.[0]||10;
  const HEAD=/^((\d+(\.\d+){0,3})|([IVX]{1,5})|([A-H]))(\.|\s)\s*[A-Z一-鿿]/;
  const NAMED=/^(abstract|introduction|conclusions?|references|bibliography|appendix|acknowledg(e)?ments?|literature review|data|results|discussion|摘要|引言|结论|参考文献|附录)\b/i;
  const blocks=[];let cur=null,prev=null,inRefs=false,pend=[];
  const flush=()=>{if(cur&&cur.text.trim())blocks.push(cur);cur=null;pend.forEach(n=>blocks.push({type:"page",n}));pend=[];};
  pages.forEach(p=>{
    if(cur&&!/[.!?:。！？：]["”)]?$/.test(cur.text.trim()))pend.push(p.n);else{flush();blocks.push({type:"page",n:p.n});}
    prev=null;
    p.lines.forEach(l=>{
      const big=l.h>=body*1.18,short=l.t.length<110;
      const isHead=short&&!/[.,;:]$/.test(l.t)&&((big&&l.t.length>2)||(HEAD.test(l.t)&&l.t.length<80&&l.h>=body*.98&&!/\d{4}\)?\.?$/.test(l.t))||NAMED.test(l.t)&&l.t.length<40);
      if(isHead){flush();const lv=big&&l.h>=body*1.5?1:/^\d+\.\d+/.test(l.t)?3:2;blocks.push({type:"h",level:lv,text:l.t,page:p.n});
        inRefs=/^(\d+\.?\s*)?(references|bibliography|参考文献)/i.test(l.t);prev=l;return;}
      const gap=prev?(prev.y-l.y):0,lh=Math.max(l.h,prev?.h||0)*1.25;
      const colJump=prev&&prev.col!==l.col;
      const newPara=!cur||(!colJump&&gap>lh*1.45)||(prev&&!colJump&&l.x0>prev.x0+body*.9&&/[.!?:"”。！？]$/.test(cur.text))||(prev&&/[.!?"”。！？]$/.test(prev.t)&&(prev.x1<(prev.col==="L"?p.W/2:p.W)-body*4))||Math.abs(l.h-(cur?.h||l.h))>body*.25||(inRefs&&/^(\[\d+\]|[A-Z][^\s,]+,\s)/.test(l.t)&&prev&&/[.)]$/.test(prev.t));
      if(newPara){flush();cur={type:"p",text:l.t,h:l.h,small:l.h<body*.88,ref:inRefs,page:p.n};}
      else cur.text=joinText(cur.text,l.t);
      prev=l;});
  });
  flush();
  const raw=pages.map(p=>p.lines.map(l=>({t:l.t,k:l.h>=body*1.18?"H":l.h<body*.88?"S":""})));
  return {v:2,blocks,body,raw};
}

/* ================= AI 精排：只整理版面，不改写原文 ================= */
async function aiOnce(messages,maxTokens=8000){
  const r=await aiFetch("/chat/completions",{model:SET.aiModel,messages,temperature:0,max_tokens:maxTokens});
  if(!r.ok)throw new Error(aiErr(r));
  const j=await r.json();return j.choices?.[0]?.message?.content||"";
}
const REFLOW_SYS=`你是学术论文排版整理器。输入是从 PDF 逐行抽取的文字：每页以 <<<PAGE n>>> 开头；行首 [H] 表示字号较大（可能是标题），[S] 表示小字号（脚注、图注、页眉等）。
请把它整理成 Markdown，规则：
1. 严格保留原文的每一个词，不得改写、翻译、总结、补充或调整语序。
2. 把被换行打断的句子合并成完整段落，段落之间空一行；行尾连字符断开的单词要拼回（如 "eco-" + "nomics" → "economics"）。
3. 章节标题用 #、##、### 标记层级（论文题目用 #），不是标题的大字不要标成标题。
4. 删除页眉、页脚、页码、期刊版权声明，以及图表里散落的坐标轴数字、图例碎片。
5. 图注、表注保留为单独一段；无法还原的表格写成一行：[表格，见原版第 n 页]。
6. 能识别的数学公式写成 LaTeX：行内用 $...$，独立公式单独一行用 $$...$$；无法辨认的保留原样。
7. 每页开头照样输出 <<<PAGE n>>> 这一行。如果某页的第一段是上一页段落的延续，这一段以 ↪ 开头。
8. 只输出整理后的 Markdown，不要任何解释。`;
const normWords=t=>(t.toLowerCase().normalize("NFKD").match(/[a-z\u00c0-\u024f]{3,}|[\u4e00-\u9fff]/g)||[]);
function reflowCheck(input,output){
  const inp=normWords(input.replace(/<<<PAGE \d+>>>|\[[HS]\]/g,"")),out=normWords(output.replace(/<<<PAGE \d+>>>|\$[^$]*\$/g," "));
  if(!out.length)return {ok:false,why:"空输出"};
  const inSet=new Set(inp),joined=inp.join("");
  const prec=out.filter(w=>inSet.has(w)||joined.includes(w)).length/out.length;
  const outSet=new Set(out);const recall=inp.filter(w=>outSet.has(w)).length/Math.max(1,inp.length);
  return {ok:prec>=.9&&recall>=.72,prec,recall};
}
function mdToBlocks(md){
  const blocks=[];let page=0;
  md.replace(/\r/g,"").split(/\n\s*\n|\n(?=<<<PAGE|#{1,3} |\$\$)/).forEach(chunk=>{
    chunk.split("\n").filter(x=>/^<<<PAGE \d+>>>/.test(x.trim())).forEach(x=>{page=+x.match(/\d+/)[0];blocks.push({type:"page",n:page});});
    let t=chunk.split("\n").filter(x=>!/^<<<PAGE \d+>>>/.test(x.trim())).join(" ").replace(/\s+/g," ").trim();if(!t)return;
    const h=t.match(/^(#{1,3})\s+(.*)$/);
    if(h){blocks.push({type:"h",level:h[1].length,text:h[2],page});return;}
    if(/^\$\$[\s\S]*\$\$$/.test(t)){blocks.push({type:"eq",text:t.replace(/^\$\$|\$\$$/g,"").trim(),page});return;}
    if(t.startsWith("↪")){t=t.slice(1).trim();const prev=[...blocks].reverse().find(b=>b.type==="p");if(prev){prev.text=joinText(prev.text,t);return;}}
    blocks.push({type:"p",text:t,page,small:/^(figure|fig\.|table|图|表)\s*\d/i.test(t),table:/^\[表格/.test(t)});
  });
  return blocks;
}
async function aiReflow(data,onProg){
  const raw=data.raw||[];const chunks=[];let cur=[],len=0;
  raw.forEach((lines,i)=>{const txt=`<<<PAGE ${i+1}>>>\n`+lines.map(l=>(l.k?`[${l.k}] `:"")+l.t).join("\n");
    if(len+txt.length>6500&&cur.length){chunks.push(cur);cur=[];len=0;}cur.push({n:i+1,txt});len+=txt.length;});
  if(cur.length)chunks.push(cur);
  const res=new Array(chunks.length);let done=0,next=0;
  const worker=async()=>{while(next<chunks.length){const i=next++;const input=chunks[i].map(c=>c.txt).join("\n");let md="",chk={ok:false};
      try{md=await aiOnce([{role:"system",content:REFLOW_SYS},{role:"user",content:input}],Math.min(8000,Math.ceil(input.length/2.5)+500));chk=reflowCheck(input,md);}catch(e){chk={ok:false,why:e.message};}
      res[i]={pages:chunks[i].map(c=>c.n),md,ok:chk.ok,why:chk.why};onProg&&onProg(++done,chunks.length);}};
  await Promise.all([worker(),worker(),worker()]);
  // 通过校验的块用 AI 结果，不通过的页退回规则排版
  const blocks=[];let fallback=[];
  res.forEach(r=>{
    if(r.ok){const b=mdToBlocks(r.md);if(!b.some(x=>x.type==="page"))blocks.push({type:"page",n:r.pages[0]});blocks.push(...b);}
    else{fallback.push(...r.pages);r.pages.forEach(n=>{let on=false;data.blocks.forEach(b=>{if(b.type==="page")on=b.n===n;if(on||(b.page===n&&b.type!=="page"))blocks.push(Object.assign({},b,{rule:true}));});});}
  });
  if(res.every(r=>!r.ok))throw new Error(res[0]?.why&&res[0].why.length<80?res[0].why:"AI 输出未通过原文比对");
  return {blocks,fallback,ts:Date.now(),model:SET.aiModel};
}

/* ================= 外部 HTML 安全清洗（白名单） ================= */
const SAFE_TAGS=new Set("p h1 h2 h3 h4 h5 h6 section article div span em i b strong u sup sub small a ul ol li dl dt dd table thead tbody tfoot tr td th caption colgroup col figure figcaption img br hr blockquote cite code pre q abbr math semantics annotation annotation-xml mrow mi mo mn ms mtext mspace msup msub msubsup mfrac msqrt mroot mover munder munderover mtable mtr mtd mstyle mpadded mphantom menclose mmultiscripts mprescripts none mlabeledtr maction".split(" "));
const DROP_TAGS=new Set(["script","style","iframe","object","embed","form","input","button","select","textarea","link","meta","nav","header","footer","noscript","svg"]);
const SAFE_ATTR=/^(class|colspan|rowspan|alt|title|id|display|mathvariant|stretchy|fence|separator|lspace|rspace|accent|accentunder|linethickness|columnalign|rowspacing|columnspacing|movablelimits|scriptlevel|displaystyle|encoding|width|height|align|valign)$/i;
function sanitizeHTML(root,base){
  const walk=el=>{[...el.childNodes].forEach(n=>{
    if(n.nodeType===8){n.remove();return;}
    if(n.nodeType!==1)return;
    const tag=n.tagName.toLowerCase();
    if(DROP_TAGS.has(tag)){n.remove();return;}
    if(!SAFE_TAGS.has(tag)){walk(n);n.replaceWith(...n.childNodes);return;}
    [...n.attributes].forEach(a=>{const nm=a.name.toLowerCase();
      if(nm==="href"&&tag==="a"){try{const u=new URL(a.value,base);if(/^https?:$/.test(u.protocol)){n.setAttribute("href",u.href);n.setAttribute("target","_blank");n.setAttribute("rel","noopener");}else n.removeAttribute(a.name);}catch(e){n.removeAttribute(a.name);}return;}
      if(nm==="src"&&tag==="img"){try{const u=new URL(a.value,base);/^(https?:|blob:)$/.test(u.protocol)?n.setAttribute("src",u.href):n.removeAttribute(a.name);}catch(e){n.removeAttribute(a.name);}return;}
      if(nm==="id"){n.setAttribute("id","x-"+a.value.replace(/[^\w-]/g,""));return;}
      if(!SAFE_ATTR.test(nm))n.removeAttribute(a.name);});
    walk(n);});};
  walk(root);return root;
}

/* ================= arXiv 官方网页版（LaTeXML 生成） ================= */
async function fetchArxivHTML(arxivId){
  const id=arxivId.replace(/v\d+$/,"");
  const tries=[[`https://arxiv.org/html/${id}`,`/arxivhtml/${id}`],[`https://ar5iv.labs.arxiv.org/html/${id}`,`/ar5iv/${id}`]];
  for(const [direct,proxy] of tries){
    for(const url of [direct,SET.proxy?SET.proxy.replace(/\/$/,"")+proxy:null].filter(Boolean)){
      try{const r=await fetch(url);if(!r.ok)continue;const html=await r.text();
        const d=new DOMParser().parseFromString(html,"text/html");const art=d.querySelector("article.ltx_document, .ltx_page_content article, article");
        if(!art||art.textContent.length<500)continue;
        art.querySelectorAll(".ltx_page_footer,.ltx_role_navigation,.ltx_dates,.package-alerts,.ltx_ERROR,.ltx_authors_1line .ltx_role_email").forEach(e=>e.remove());
        sanitizeHTML(art,direct.endsWith("/")?direct:direct+"/");
        return {html:art.innerHTML,src:direct,ts:Date.now()};
      }catch(e){}
    }
  }
  throw new Error(SET.proxy?"arXiv 上没有这篇论文的网页版（只有用 LaTeX 提交、且转换成功的论文才有）":"需要先部署代理：arXiv 不允许网页直接读取它的 HTML");
}

/* ================= MinerU 专业解析 ================= */
async function mreq(path,opt={}){
  const headers=Object.assign({},opt.headers||{});if(SET.mineruKey)headers.Authorization="Bearer "+SET.mineruKey;
  const direct="https://mineru.net/api/v4"+path,proxy=SET.proxy?SET.proxy.replace(/\/$/,"")+"/mineru"+path:null;
  let r=null,err=null;
  for(const u of [direct,proxy].filter(Boolean)){try{r=await fetch(u,Object.assign({},opt,{headers}));break;}catch(e){err=e;}}
  if(!r)throw new Error(SET.proxy?"无法连接 MinerU":"无法连接 MinerU（浏览器拦截了跨域请求），请部署代理");
  const j=await r.json().catch(()=>({}));
  if(!r.ok||(j.code!==undefined&&j.code!==0))throw new Error("MinerU："+(j.msg||j.message||("错误 "+r.status))+(r.status===401?"（Token 无效或过期）":""));
  return j.data;
}
async function viaProxyOrDirect(url,opt,route){
  try{const r=await fetch(url,opt);if(r.ok)return r;}catch(e){}
  if(!SET.proxy)throw new Error("文件传输被浏览器拦截，请部署代理");
  const r=await fetch(SET.proxy.replace(/\/$/,"")+route+"?url="+encodeURIComponent(url),opt);if(!r.ok)throw new Error("代理传输失败 "+r.status);return r;
}
async function mineruParse(blob,name,onStep){
  if(!SET.mineruKey&&!SET.proxy)throw new Error("请先在设置中填写 MinerU Token");
  onStep&&onStep("申请上传链接…");
  const d=await mreq("/file-urls/batch",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({enable_formula:true,enable_table:true,language:"en",model_version:"vlm",files:[{name:(name||"paper").replace(/[^\w.\-]/g,"_").slice(0,80)+".pdf",is_ocr:false}]})});
  const up=(d.file_urls||d.files||[])[0];if(!d.batch_id||!up)throw new Error("MinerU 没有返回上传地址");
  onStep&&onStep("上传 PDF…");
  await viaProxyOrDirect(up,{method:"PUT",body:new Blob([blob])},"/mineru-put"); // 不带 Content-Type，否则预签名校验失败
  const t0=Date.now();let row=null;
  while(Date.now()-t0<10*60e3){
    await new Promise(r=>setTimeout(r,4000));
    const s=await mreq("/extract-results/batch/"+d.batch_id);row=(s.extract_result||[])[0];
    if(!row)continue;
    if(row.state==="failed")throw new Error("MinerU 解析失败："+(row.err_msg||""));
    if(row.state==="done"&&row.full_zip_url)break;
    const pr=row.extract_progress;onStep&&onStep(pr?`解析中… ${pr.extracted_pages}/${pr.total_pages} 页`:"排队解析中…");
  }
  if(!row||row.state!=="done")throw new Error("MinerU 解析超时，请稍后重试");
  onStep&&onStep("下载结果…");
  const zr=await viaProxyOrDirect(row.full_zip_url,{},"/mineru-file");
  await loadScript("assets/vendor/jszip.min.js");
  const zip=await window.JSZip.loadAsync(await zr.blob());
  const mdFile=Object.values(zip.files).find(f=>/full\.md$/i.test(f.name))||Object.values(zip.files).find(f=>/\.md$/i.test(f.name));
  if(!mdFile)throw new Error("结果中没有找到 Markdown");
  const md=await mdFile.async("string");const images={};
  for(const f of Object.values(zip.files)){if(!f.dir&&/\.(png|jpe?g|gif|webp)$/i.test(f.name)){images[f.name.split("/").slice(-2).join("/")]=await f.async("blob");}}
  return {md,images,ts:Date.now()};
}

/* ================= Markdown（含表格、图片、公式）渲染 ================= */
function renderMarkdown(md,images){
  const urls={};Object.entries(images||{}).forEach(([k,b])=>{urls[k]=URL.createObjectURL(b);urls[k.split("/").pop()]=urls[k];});
  const out=[];const lines=md.replace(/\r/g,"").split("\n");let para=[];
  const inline=t=>esc(t).replace(/\$([^$\n]{1,300})\$/g,(m,x)=>`<span class="tex" data-tex="${x}"></span>`).replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*/g,"$1<i>$2</i>");
  const flushP=()=>{const t=para.join(" ").trim();if(t)out.push(`<p>${inline(t)}</p>`);para=[];};
  for(let i=0;i<lines.length;i++){
    const l=lines[i],t=l.trim();
    if(!t){flushP();continue;}
    let m;
    if(m=t.match(/^(#{1,6})\s+(.*)$/)){flushP();const lv=Math.min(4,m[1].length+1);out.push(`<h${lv} class="wh">${inline(m[2])}</h${lv}>`);continue;}
    if(t.startsWith("$$")){flushP();let buf=t.slice(2);while(!/\$\$\s*$/.test(buf)&&i+1<lines.length)buf+="\n"+lines[++i];out.push(`<div class="tex disp" data-tex="${esc(buf.replace(/\$\$\s*$/,"").trim())}"></div>`);continue;}
    if(m=t.match(/^!\[([^\]]*)\]\(([^)]+)\)/)){flushP();const src=urls[m[2]]||urls[m[2].split("/").pop()];if(src)out.push(`<figure><img src="${src}" alt="${esc(m[1])}"></figure>`);continue;}
    if(/^<table/i.test(t)){flushP();let buf=l;while(!/<\/table>/i.test(buf)&&i+1<lines.length)buf+="\n"+lines[++i];
      const d=new DOMParser().parseFromString(buf,"text/html");const tb=d.querySelector("table");if(tb){sanitizeHTML(tb.parentNode,location.href);out.push(`<div class="wtbl">${tb.outerHTML}</div>`);}continue;}
    para.push(t);
  }
  flushP();return out.join("");
}
async function renderMath(root){
  const els=root.querySelectorAll(".tex[data-tex]");if(!els.length)return;
  try{await loadScript("assets/vendor/katex.min.js");}catch(e){return;}
  els.forEach(el=>{try{el.innerHTML=window.katex.renderToString(el.dataset.tex,{output:"mathml",displayMode:el.classList.contains("disp"),throwOnError:false,strict:"ignore"});}catch(e){el.textContent=el.dataset.tex;}});
}
