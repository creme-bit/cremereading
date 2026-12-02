/* creading · 核心：存储、数据、分析、数据源、AI */
"use strict";
/* ================= 存储与设置 ================= */
const store={
  get(k,d){try{const v=localStorage.getItem("wenmai."+k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem("wenmai."+k,JSON.stringify(v));return true}catch(e){toast("浏览器存储已满或不可用，本次修改未保存");return false}}
};
const DEFAULT_SET={theme:"library",oaKey:"",oaMail:"",aiPreset:"deepseek",aiBase:"https://api.deepseek.com",aiKey:"",aiModel:"deepseek-flash",proxy:"",srcs:"openalex",econ:true,ui:{},linHist:[],v:4};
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
let SHELF    = store.get("shelf",SEED_SHELF);
let COLS     = store.get("cols",SEED_COLS);
let NOTES    = store.get("notes",SEED_NOTES);
let IDEAS    = store.get("ideas",SEED_IDEAS);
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
if((STORED_SET.v||0)<4){SET.v=4;saveSet();}
NOTES.forEach(n=>{if(!n.ts)n.ts=now});
const saveIdeas=()=>{store.set("ideas",IDEAS);counts()};
const saveScores=()=>store.set("scores",SCORES);
const saveShelf=()=>{store.set("shelf",SHELF);counts()};
const saveNotes=()=>{store.set("notes",NOTES);counts()};

let P={}, CIT={}, PR=null;
function rebuild(){
  P={}; [...SEED,...CACHE,...IMPORTED].forEach(p=>P[p.id]=p);
  CIT={}; Object.values(P).forEach(p=>(p.refs||[]).forEach(r=>{if(P[r])(CIT[r]=CIT[r]||[]).push(p.id)}));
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
  return u?`<a class="btn ghost" href="${esc(u)}" target="_blank" rel="noopener">${icon("down")}${label}</a>`
          :`<span class="btn ghost" aria-disabled="true" title="暂无开放获取 PDF">${icon("down")}无公开 PDF</span>`;}
function counts(){$("#c-shelf").textContent=Object.keys(SHELF).filter(k=>P[k]).length;$("#c-notes").textContent=NOTES.length;$("#c-write").textContent=IDEAS.length;
  const on=[SET.oaKey||SET.proxy?"OpenAlex 已配置":"OpenAlex 未配置 Key",SET.aiKey||SET.proxy?"AI 已配置":"AI 未配置"];
  $("#conn").innerHTML=on.map(x=>`<span class="${/未/.test(x)?"":"ok"}">${x}</span>`).join("");}
const loaded={};
function loadScript(src){return loaded[src]||(loaded[src]=new Promise((ok,no)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=()=>{delete loaded[src];no(new Error("脚本加载失败："+src))};document.head.appendChild(s)}));}
const D3="assets/vendor/d3.min.js";
const PDFJS="assets/vendor/pdf.min.js";
const PDFJS_WORKER="assets/vendor/pdf.worker.min.js";
function addToShelf(id,st="todo"){if(!SHELF[id]){SHELF[id]={st,pg:0,dl:false,cols:[]};saveShelf();PR=null;}}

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
async function oa(path,params={}){
  const base=SET.proxy?SET.proxy.replace(/\/$/,"")+"/openalex/":"https://api.openalex.org/";
  const u=new URL(path,base);
  Object.entries(params).forEach(([k,v])=>u.searchParams.set(k,v));
  if(SET.oaKey&&!SET.proxy) u.searchParams.set("api_key",SET.oaKey);
  if(SET.oaMail) u.searchParams.set("mailto",SET.oaMail);
  let r; try{r=await fetch(u)}catch(e){throw new Error("网络请求失败：请检查网络，或在设置中配置代理")}
  if(r.status===401||r.status===403) throw new Error("OpenAlex 拒绝了请求：需要有效的 API Key（在设置中填写，免费申请）");
  if(r.status===429) throw new Error("OpenAlex 今日额度已用完：填写免费 API Key 可提高额度");
  if(!r.ok) throw new Error("OpenAlex 返回错误 "+r.status);
  return r.json();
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
  if(!SEED.some(x=>x.id===p.id)){IMPORTED=IMPORTED.filter(x=>x.id!==p.id).concat([p]);CACHE=CACHE.filter(x=>x.id!==p.id);store.set("imported",IMPORTED);store.set("cache",CACHE);rebuild();}
  addToShelf(p.id,st);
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
  const p=mapWork(w); if(ax&&!p.arxiv)p.arxiv=ax[1]; importPaper(p); return p;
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
const SOURCES={
  openalex:{name:"OpenAlex",desc:"2 亿余篇，全学科，含引用关系",async search(q){const pr={search:q,per_page:20,select:OA_SELECT};if(SET.econ)pr.filter="primary_topic.field.id:fields/20";const j=await oa("works",pr);return {total:j.meta?.count,list:(j.results||[]).map(mapWork)};}},
  crossref:{name:"Crossref",desc:"DOI 注册机构，覆盖期刊与会议，无需 Key",async search(q){
    const u=new URL("https://api.crossref.org/works");u.searchParams.set("query",q);u.searchParams.set("rows","20");
    u.searchParams.set("select","DOI,title,author,issued,container-title,is-referenced-by-count,abstract,subject,link");if(SET.oaMail)u.searchParams.set("mailto",SET.oaMail);
    const j=await srcFetch("Crossref",u.href,"/crossref/works"+u.search);const it=j.message?.items||[];
    return {total:j.message?.["total-results"],list:it.map(w=>{const au=(w.author||[]).map(a=>[a.given,a.family].filter(Boolean).join(" ")).filter(Boolean);const abs=stripTags(w.abstract);
      const pdf=(w.link||[]).find(l=>/pdf/i.test(l["content-type"]||"")&&/^https?:/.test(l.URL||""));
      return {id:"doi_"+slug(w.DOI),src:"crossref",doi:w.DOI,arxiv:null,year:w.issued?.["date-parts"]?.[0]?.[0]||null,venue:(w["container-title"]||[])[0]||"",
        title:stripTags((w.title||[])[0])||"(无标题)",authors:au.slice(0,6).join(", ")+(au.length>6?", et al.":""),cites:w["is-referenced-by-count"]??null,
        tags:(w.subject||[]).slice(0,2),refs:[],sum:abs?abs.slice(0,600):"Crossref 未提供摘要。",pdf:null};})};}},
  s2:{name:"Semantic Scholar",desc:"AI2 出品，计算机与生物医学强，带 TLDR",async search(q){
    const u=new URL("https://api.semanticscholar.org/graph/v1/paper/search");u.searchParams.set("query",q);u.searchParams.set("limit","20");
    u.searchParams.set("fields","title,authors,year,venue,citationCount,abstract,externalIds,openAccessPdf,tldr,fieldsOfStudy");if(SET.econ)u.searchParams.set("fieldsOfStudy","Economics");
    const j=await srcFetch("Semantic Scholar",u.href,"/s2/graph/v1/paper/search"+u.search);
    return {total:j.total,list:(j.data||[]).map(w=>{const au=(w.authors||[]).map(a=>a.name);const ex=w.externalIds||{};
      return {id:"s2_"+slug(w.paperId),src:"s2",doi:ex.DOI||null,arxiv:ex.ArXiv||null,year:w.year||null,venue:w.venue||"",title:w.title||"(无标题)",
        authors:au.slice(0,6).join(", ")+(au.length>6?", et al.":""),cites:w.citationCount??null,tags:(w.fieldsOfStudy||[]).slice(0,2),refs:[],
        sum:(w.tldr?.text?"TLDR："+w.tldr.text+" ":"")+((w.abstract||"").slice(0,500)||(w.tldr?"":"未提供摘要。")),pdf:safeUrl(w.openAccessPdf?.url)};})};}},
  epmc:{name:"Europe PMC",desc:"生命科学与医学，含 PubMed 全部记录",async search(q){
    const u=new URL("https://www.ebi.ac.uk/europepmc/webservices/rest/search");u.searchParams.set("query",q);u.searchParams.set("format","json");u.searchParams.set("pageSize","20");u.searchParams.set("resultType","core");
    const j=await srcFetch("Europe PMC",u.href,"/epmc/europepmc/webservices/rest/search"+u.search);
    return {total:j.hitCount,list:(j.resultList?.result||[]).map(w=>{const pdf=(w.fullTextUrlList?.fullTextUrl||[]).find(f=>f.documentStyle==="pdf"&&/open/i.test(f.availability||""));
      return {id:"epmc_"+slug(w.source+"_"+w.id),src:"epmc",doi:w.doi||null,arxiv:null,pmid:w.pmid||null,year:+w.pubYear||null,venue:w.journalInfo?.journal?.title||w.journalTitle||w.bookOrReportDetails?.publisher||"",
        title:stripTags(w.title)||"(无标题)",authors:(w.authorString||"").split(", ").slice(0,6).join(", ")+((w.authorString||"").split(", ").length>6?", et al.":""),
        cites:w.citedByCount??null,tags:(w.keywordList?.keyword||[]).slice(0,2),refs:[],sum:stripTags(w.abstractText).slice(0,600)||"未提供摘要。",pdf:safeUrl(pdf?.url)};})};}},
  arxiv:{name:"arXiv",desc:"预印本最新成果；需配置代理",async search(q){
    const u="/arxiv/api/query?search_query="+encodeURIComponent("all:"+q)+"&max_results=20&sortBy=relevance";
    const xml=await srcFetch("arXiv",null,u,{text:true});const d=new DOMParser().parseFromString(xml,"application/xml");
    const T=(el,tag)=>stripTags(el.getElementsByTagName(tag)[0]?.textContent);
    const entries=[...d.getElementsByTagName("entry")];
    return {total:+(d.getElementsByTagName("opensearch:totalResults")[0]?.textContent||entries.length),list:entries.map(e=>{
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
  open(){return this.db||(this.db=new Promise((ok,no)=>{const r=indexedDB.open("wenmai",1);r.onupgradeneeded=()=>r.result.createObjectStore("pdfs");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))},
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
  await idb.put(id,file); SHELF[id]=Object.assign(SHELF[id]||{st:"reading",pg:0,cols:[]},{dl:true}); saveShelf();
  return id;
}

/* ================= AI 助读 ================= */
const PRESETS={
  deepseek:{name:"DeepSeek",base:"https://api.deepseek.com",model:"deepseek-flash"},
  qwen:{name:"通义千问（DashScope 兼容模式）",base:"https://dashscope.aliyuncs.com/compatible-mode/v1",model:"qwen-plus"},
  custom:{name:"自定义 OpenAI 兼容接口",base:"",model:""}
};
function aiBase(){return SET.proxy?SET.proxy.replace(/\/$/,"")+"/ai":SET.aiBase.replace(/\/$/,"");}
async function aiStream(messages,onDelta,signal){
  const headers={"Content-Type":"application/json"}; if(SET.aiKey&&!SET.proxy) headers.Authorization="Bearer "+SET.aiKey;
  let r; try{r=await fetch(aiBase()+"/chat/completions",{method:"POST",headers,signal,body:JSON.stringify({model:SET.aiModel,messages,stream:true,temperature:.4})})}
  catch(e){if(e.name==="AbortError")throw e;throw new Error("无法连接 AI 接口。若是跨域（CORS）被拦截，请按 README 部署 worker/proxy.js 代理并在设置中填写代理地址。")}
  if(!r.ok){let t="";try{t=(await r.text()).slice(0,240)}catch(e){} throw new Error(`AI 接口返回 ${r.status}${r.status===401?"：API Key 无效":r.status===402?"：账户余额不足":""} ${t}`)}
  const rd=r.body.getReader(),dec=new TextDecoder();let buf="";
  for(;;){const {done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;
    while((i=buf.indexOf("\n"))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!line.startsWith("data:"))continue;const d=line.slice(5).trim();if(d==="[DONE]")return;
      try{const j=JSON.parse(d),c=j.choices?.[0]?.delta||{};if(c.reasoning_content)onDelta(c.reasoning_content,"think");if(c.content)onDelta(c.content,"text")}catch(e){}}}
}
function md(src){
  let s=esc(src);
  s=s.replace(/```(\w*)\n?([\s\S]*?)```/g,(m,l,c)=>`<pre><code>${c.replace(/\n$/,"")}</code></pre>`);
  s=s.replace(/`([^`\n]+)`/g,"<code>$1</code>").replace(/\*\*([^*\n]+)\*\*/g,"<b>$1</b>");
  return s.split(/\n{2,}/).map(b=>{
    if(b.startsWith("<pre>"))return b;
    if(/^\s*([-*]|\d+\.)\s/m.test(b)&&b.split("\n").every(l=>/^\s*([-*]|\d+\.)\s/.test(l)||!l.trim())){
      const ol=/^\s*\d+\./.test(b);return `<${ol?"ol":"ul"}>`+b.split("\n").filter(l=>l.trim()).map(l=>`<li>${l.replace(/^\s*([-*]|\d+\.)\s/,"")}</li>`).join("")+`</${ol?"ol":"ul"}>`;}
    if(/^#{1,4}\s/.test(b))return `<h4>${b.replace(/^#{1,4}\s/,"")}</h4>`;
    return `<p>${b.replace(/\n/g,"<br>")}</p>`;}).join("");
}

/* ================= AI：一次性 JSON 调用、重要性评分、翻译 ================= */
const aiReady=()=>!!(SET.proxy||SET.aiKey);
async function aiJSON(messages){
  const headers={"Content-Type":"application/json"}; if(SET.aiKey&&!SET.proxy) headers.Authorization="Bearer "+SET.aiKey;
  const body={model:SET.aiModel,messages,temperature:.2,response_format:{type:"json_object"}};
  let r; try{r=await fetch(aiBase()+"/chat/completions",{method:"POST",headers,body:JSON.stringify(body)})}
  catch(e){throw new Error("无法连接 AI 接口（可能被跨域拦截），可在设置中配置代理")}
  if(r.status===400){delete body.response_format; r=await fetch(aiBase()+"/chat/completions",{method:"POST",headers,body:JSON.stringify(body)});}
  if(!r.ok) throw new Error(`AI 接口返回 ${r.status}${r.status===401?"：API Key 无效":r.status===402?"：账户余额不足":""}`);
  const j=await r.json(); const txt=j.choices?.[0]?.message?.content||"";
  const m=txt.match(/\{[\s\S]*\}/); if(!m) throw new Error("AI 没有返回可解析的结果");
  return JSON.parse(m[0]);
}
const SCORE_DIMS=["原创性","学术影响","方法严谨","现实意义","与书架关联"];
async function scorePaper(id){
  const p=P[id], pr=pagerank();
  const shelf=Object.keys(SHELF).filter(k=>P[k]&&k!==id).slice(0,30).map(k=>`- ${P[k].title} (${yr(P[k])})`).join("\n");
  const sys=`你是一位严谨的经济学（及相关社会科学）文献评审。根据给定信息，对论文的重要性做简要评估。只输出 JSON，格式：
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
function translatePrompt(text){
  if(/[一-鿿]/.test(text)&&!/[a-z]{3}/i.test(text)) return "把下面的中文学术文字翻译成地道的英文学术表达，只输出译文。";
  if(isWord(text)) return "你是经济学专业英汉词典。对给出的词或短语，严格按以下格式简洁输出：\n**词条** /音标/ 词性\n- 释义：最常用的 1-3 个中文义项\n- 经济学语境：它在经济学中的专门含义（若无则写“无特殊含义”）\n- 例句：一句经济学语境的英文例句（附中文）";
  return "把下面的学术文字翻译成准确、通顺的中文。经济学专业术语第一次出现时用括号保留英文原词。只输出译文，不要解释。";
}
