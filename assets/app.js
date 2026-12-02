/* 文脉 · 论文知识库  v0.2
 * 纯前端：所有数据保存在本机浏览器（localStorage + IndexedDB）。
 * 在线能力：OpenAlex（检索/导入/上下游），OpenAI 兼容接口（AI 助读，默认 DeepSeek）。
 */
(()=>{
"use strict";

/* ================= 存储与设置 ================= */
const store={
  get(k,d){try{const v=localStorage.getItem("wenmai."+k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem("wenmai."+k,JSON.stringify(v));return true}catch(e){toast("浏览器存储已满或不可用，本次修改未保存");return false}}
};
const DEFAULT_SET={theme:"library",oaKey:"",oaMail:"",aiPreset:"deepseek",aiBase:"https://api.deepseek.com",aiKey:"",aiModel:"deepseek-flash",proxy:"",srcs:"openalex",v:3};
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
  if(location.hash.startsWith("#/graph")) redrawGraphColors();
}

/* ================= 示例数据 ================= */
const SEED = [
 {id:"lstm",arxiv:null,year:1997,venue:"Neural Computation",title:"Long Short-Term Memory",authors:"Sepp Hochreiter, Jürgen Schmidhuber",cites:118000,tags:["RNN"],refs:[],sum:"用门控记忆单元缓解循环网络的梯度消失，让模型能记住长距离依赖。"},
 {id:"graves",arxiv:"1308.0850",year:2013,venue:"arXiv",title:"Generating Sequences With Recurrent Neural Networks",authors:"Alex Graves",cites:5600,tags:["RNN","生成"],refs:["lstm"],sum:"展示 LSTM 逐步预测下一个元素即可生成文本与手写轨迹。"},
 {id:"cho",arxiv:"1406.1078",year:2014,venue:"EMNLP 2014",title:"Learning Phrase Representations using RNN Encoder–Decoder for Statistical Machine Translation",authors:"Kyunghyun Cho, Bart van Merriënboer, Caglar Gulcehre, et al.",cites:28000,tags:["翻译","RNN"],refs:["lstm"],sum:"提出编码器—解码器结构与 GRU 单元，用于短语级翻译打分。"},
 {id:"batchnorm",arxiv:"1502.03167",year:2015,venue:"ICML 2015",title:"Batch Normalization: Accelerating Deep Network Training by Reducing Internal Covariate Shift",authors:"Sergey Ioffe, Christian Szegedy",cites:56000,tags:["优化"],refs:[],sum:"按小批量统计量归一化中间层输入，显著加快深层网络训练。"},
 {id:"seq2seq",arxiv:"1409.3215",year:2014,venue:"NeurIPS 2014",title:"Sequence to Sequence Learning with Neural Networks",authors:"Ilya Sutskever, Oriol Vinyals, Quoc V. Le",cites:27000,tags:["翻译","RNN"],refs:["lstm","graves","cho"],sum:"两个深层 LSTM 分别读入与生成序列，端到端完成机器翻译。"},
 {id:"bahdanau",arxiv:"1409.0473",year:2014,venue:"ICLR 2015",title:"Neural Machine Translation by Jointly Learning to Align and Translate",authors:"Dzmitry Bahdanau, Kyunghyun Cho, Yoshua Bengio",cites:36000,tags:["注意力","翻译"],refs:["cho","graves"],sum:"让解码器每一步对源句各位置做软对齐，注意力机制由此进入 NLP。"},
 {id:"adam",arxiv:"1412.6980",year:2014,venue:"ICLR 2015",title:"Adam: A Method for Stochastic Optimization",authors:"Diederik P. Kingma, Jimmy Ba",cites:200000,tags:["优化"],refs:[],sum:"结合一阶与二阶矩估计的自适应学习率优化器。"},
 {id:"resnet",arxiv:"1512.03385",year:2015,venue:"CVPR 2016",title:"Deep Residual Learning for Image Recognition",authors:"Kaiming He, Xiangyu Zhang, Shaoqing Ren, Jian Sun",cites:250000,tags:["视觉","架构"],refs:["batchnorm"],sum:"用恒等捷径学习残差，使上百层网络可以稳定训练。"},
 {id:"layernorm",arxiv:"1607.06450",year:2016,venue:"arXiv",title:"Layer Normalization",authors:"Jimmy Lei Ba, Jamie Ryan Kiros, Geoffrey E. Hinton",cites:14000,tags:["优化"],refs:["batchnorm"],sum:"在单个样本的特征维度上归一化，适合循环网络与变长序列。"},
 {id:"transformer",arxiv:"1706.03762",year:2017,venue:"NeurIPS 2017",title:"Attention Is All You Need",authors:"Ashish Vaswani, Noam Shazeer, Niki Parmar, Jakob Uszkoreit, Llion Jones, Aidan N. Gomez, Łukasz Kaiser, Illia Polosukhin",cites:170000,tags:["注意力","架构"],refs:["lstm","seq2seq","bahdanau","adam","resnet","layernorm"],sum:"完全基于自注意力的编码器—解码器，去掉循环与卷积，成为此后大模型的共同骨架。"},
 {id:"gpt",arxiv:null,year:2018,venue:"OpenAI 技术报告",title:"Improving Language Understanding by Generative Pre-Training",authors:"Alec Radford, Karthik Narasimhan, Tim Salimans, Ilya Sutskever",cites:12000,tags:["预训练","语言模型"],refs:["transformer"],sum:"先在无标注文本上做生成式预训练，再按任务微调 Transformer 解码器。"},
 {id:"bert",arxiv:"1810.04805",year:2018,venue:"NAACL 2019",title:"BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding",authors:"Jacob Devlin, Ming-Wei Chang, Kenton Lee, Kristina Toutanova",cites:115000,tags:["预训练","语言模型"],refs:["transformer","gpt"],sum:"用掩码语言建模预训练双向编码器，刷新多项理解类基准。"},
 {id:"t5",arxiv:"1910.10683",year:2019,venue:"JMLR 2020",title:"Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer",authors:"Colin Raffel, Noam Shazeer, Adam Roberts, et al.",cites:22000,tags:["预训练"],refs:["transformer","bert","gpt"],sum:"把所有任务统一成文本到文本格式，系统比较迁移学习的各项设计。"},
 {id:"gpt3",arxiv:"2005.14165",year:2020,venue:"NeurIPS 2020",title:"Language Models are Few-Shot Learners",authors:"Tom B. Brown, Benjamin Mann, Nick Ryder, et al.",cites:45000,tags:["语言模型","规模"],refs:["transformer","gpt","bert","t5"],sum:"1750 亿参数的语言模型，仅靠提示中的少量示例就能完成新任务。"},
 {id:"vit",arxiv:"2010.11929",year:2020,venue:"ICLR 2021",title:"An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale",authors:"Alexey Dosovitskiy, Lucas Beyer, Alexander Kolesnikov, et al.",cites:55000,tags:["视觉","架构"],refs:["transformer","resnet","bert"],sum:"把图像切成小块当作词元，纯 Transformer 在大数据上超越卷积网络。"},
 {id:"clip",arxiv:"2103.00020",year:2021,venue:"ICML 2021",title:"Learning Transferable Visual Models From Natural Language Supervision",authors:"Alec Radford, Jong Wook Kim, Chris Hallacy, et al.",cites:30000,tags:["多模态","视觉"],refs:["vit","gpt3","resnet"],sum:"用图文对比学习对齐图像与文本，实现零样本图像分类。"},
 {id:"lora",arxiv:"2106.09685",year:2021,venue:"ICLR 2022",title:"LoRA: Low-Rank Adaptation of Large Language Models",authors:"Edward J. Hu, Yelong Shen, Phillip Wallis, et al.",cites:14000,tags:["微调"],refs:["gpt3","bert"],sum:"冻结原权重，只训练低秩增量矩阵，大幅降低微调成本。"},
 {id:"instructgpt",arxiv:"2203.02155",year:2022,venue:"NeurIPS 2022",title:"Training language models to follow instructions with human feedback",authors:"Long Ouyang, Jeff Wu, Xu Jiang, et al.",cites:12000,tags:["对齐","语言模型"],refs:["gpt3"],sum:"用人类偏好数据做监督微调与强化学习，让模型更好地遵循指令。"},
 {id:"llama",arxiv:"2302.13971",year:2023,venue:"arXiv",title:"LLaMA: Open and Efficient Foundation Language Models",authors:"Hugo Touvron, Thibaut Lavril, Gautier Izacard, et al.",cites:16000,tags:["语言模型","开源"],refs:["gpt3","t5"],sum:"只用公开数据训练的一组高效基础模型，推动了开源大模型生态。"}
];

/* 正文（示例改写，非原文） */
const BODY = {
 transformer:`
 <p class="abs"><b>Abstract.</b> Most strong sequence transduction systems pair a recurrent or convolutional encoder with a decoder, and connect the two through attention. We describe the Transformer, an architecture that keeps the attention and discards the recurrence and convolutions entirely. On two translation benchmarks it reaches higher quality while being far more parallelizable and cheaper to train.</p>
 <h2 id="s1">1 Introduction</h2>
 <p>Recurrent networks, in particular LSTM <a class="ref" data-p="lstm">[13]</a> and gated variants, have been the standard tool for language modeling and machine translation <a class="ref" data-p="seq2seq">[35]</a>. Their computation follows the positions of the sequence one by one, so the hidden state at step t depends on the state at step t−1. This sequential dependence rules out parallelism inside a training example, which becomes the bottleneck for long sequences.</p>
 <p>Attention mechanisms let a model relate positions regardless of their distance <a class="ref" data-p="bahdanau">[2]</a>, but in almost all prior work they are used together with a recurrent network. Here we propose a model that relies on attention alone to capture global dependencies between input and output.</p>
 <h2 id="s2">2 Background</h2>
 <p>Self-attention relates different positions of a single sequence in order to compute a representation of that sequence. Reducing sequential computation is also the goal of convolutional approaches, yet there the number of operations needed to connect two distant positions grows with their distance.</p>
 <h2 id="s3">3 Model Architecture</h2>
 <h3 id="s31">3.1 Encoder and Decoder Stacks</h3>
 <p>The encoder is a stack of six identical layers. Each layer has a multi-head self-attention sub-layer followed by a position-wise feed-forward network. Around each sub-layer we use a residual connection <a class="ref" data-p="resnet">[11]</a> followed by layer normalization <a class="ref" data-p="layernorm">[1]</a>.</p>
 <h3 id="s32">3.2 Scaled Dot-Product Attention</h3>
 <p>An attention function maps a query and a set of key–value pairs to an output. We compute dot products of the query with all keys, divide each by the square root of the key dimension, and apply a softmax to obtain the weights on the values:</p>
 <div class="eq">Attention(Q, K, V) = softmax(QKᵀ / √d<sub>k</sub>) V</div>
 <p>For large key dimensions the dot products grow large in magnitude and push the softmax into regions with extremely small gradients; the scaling factor counteracts this effect.</p>
 <h3 id="s33">3.3 Multi-Head Attention</h3>
 <p>Instead of one attention function over full-width vectors, we project queries, keys and values h times into smaller subspaces and attend in parallel. Multiple heads allow the model to jointly attend to information from different representation subspaces.</p>
 <h2 id="s4">4 Why Self-Attention</h2>
 <p>We compare self-attention layers with recurrent and convolutional layers on three criteria: total computation per layer, the amount of computation that can be parallelized, and the path length between long-range dependencies. A self-attention layer connects all positions with a constant number of sequential operations.</p>
 <p class="note-pdf">原型说明：以上为示例改写段落，用于展示排版与批注交互。导入真实论文后，此处由 PDF.js 渲染你的 PDF。</p>`
};

const SEED_NOTES = [
 {id:"n1",paper:"transformer",quote:"This sequential dependence rules out parallelism inside a training example",text:"RNN 不能并行是全文的出发点：后面所有设计都在回答“如何去掉顺序依赖”。",tag:"核心论点",t:"11-28"},
 {id:"n2",paper:"transformer",quote:"divide each by the square root of the key dimension",text:"缩放因子 √d_k：防止点积过大导致 softmax 饱和、梯度消失。面试常考。",tag:"公式",t:"11-28"},
 {id:"n3",paper:"transformer",quote:"Multiple heads allow the model to jointly attend to information from different representation subspaces",text:"多头 ≈ 多组不同的“关注视角”。对比 CNN 的多通道。",tag:"直觉",t:"11-29"},
 {id:"n4",paper:"bert",quote:null,text:"BERT 只用编码器，GPT 只用解码器——同一棵树上分出的两支。待补：两者预训练目标对比表。",tag:"待办",t:"11-30"},
 {id:"n5",paper:"resnet",quote:null,text:"残差连接在 Transformer 每个子层都用到了，是两条脉络的交汇点。",tag:"关联",t:"11-30"}
];
const SEED_SHELF = {transformer:{st:"reading",pg:62,dl:true,cols:["c1","c3"]},bert:{st:"reading",pg:30,dl:true,cols:["c1"]},resnet:{st:"done",pg:100,dl:true,cols:["c2"]},gpt3:{st:"todo",pg:0,dl:false,cols:["c1"]},vit:{st:"todo",pg:0,dl:true,cols:["c3"]},seq2seq:{st:"done",pg:100,dl:true,cols:["c1"]},bahdanau:{st:"done",pg:100,dl:false,cols:["c1"]},lora:{st:"reading",pg:45,dl:true,cols:[]},clip:{st:"todo",pg:0,dl:false,cols:["c3"]}};
const SEED_COLS = [{id:"c1",name:"Transformer 谱系"},{id:"c2",name:"训练技巧"},{id:"c3",name:"组会待讲"}];

let IMPORTED = store.get("imported",[]);   // 用户导入的论文（在书架中）
let CACHE    = store.get("cache",[]);      // 在线展开时缓存的上下游论文（不在书架）
let SHELF    = store.get("shelf",SEED_SHELF);
let COLS     = store.get("cols",SEED_COLS);
let NOTES    = store.get("notes",SEED_NOTES);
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
function counts(){$("#c-shelf").textContent=Object.keys(SHELF).length;$("#c-notes").textContent=NOTES.length;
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
  openalex:{name:"OpenAlex",desc:"2 亿余篇，全学科，含引用关系",async search(q){const j=await oa("works",{search:q,per_page:20,select:OA_SELECT});return {total:j.meta?.count,list:(j.results||[]).map(mapWork)};}},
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
    u.searchParams.set("fields","title,authors,year,venue,citationCount,abstract,externalIds,openAccessPdf,tldr,fieldsOfStudy");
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
    ["DBLP",`https://dblp.org/search?q=${t}`],
    p.doi?["Unpaywall 找免费全文",`https://unpaywall.org/${p.doi}`]:null,
    p.doi?["DOI 原文",`https://doi.org/${p.doi}`]:null,
    !compact?["PubMed",`https://pubmed.ncbi.nlm.nih.gov/?term=${t}`]:null
  ].filter(Boolean);
  return `<div class="outlinks"><span>去其他库查找：</span>${L.map(([n,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener">${n}</a>`).join("")}</div>`;
}

/* ================= IndexedDB：本地 PDF ================= */
const idb={db:null,
  open(){return this.db||(this.db=new Promise((ok,no)=>{const r=indexedDB.open("wenmai",1);r.onupgradeneeded=()=>r.result.createObjectStore("pdfs");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))},
  async put(k,v){const db=await this.open();return new Promise((ok,no)=>{const t=db.transaction("pdfs","readwrite");t.objectStore("pdfs").put(v,k);t.oncomplete=ok;t.onerror=()=>no(t.error)})},
  async get(k){try{const db=await this.open();return await new Promise(ok=>{const q=db.transaction("pdfs").objectStore("pdfs").get(k);q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null)})}catch(e){return null}}
};
async function importLocalPdf(file,attachTo){
  if(!file||!/pdf$/i.test(file.type||file.name)) throw new Error("请选择 PDF 文件");
  let id=attachTo;
  if(!id){
    id="local-"+Date.now().toString(36);
    importPaper({id,local:true,title:file.name.replace(/\.pdf$/i,""),authors:"本地导入",year:null,venue:"本地 PDF",cites:null,tags:["本地"],refs:[],sum:"本地导入的 PDF。可在阅览页让 AI 生成摘要，或用 DOI 关联到 OpenAlex 补全信息。"},"reading");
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
const aiHist={}; let aiCtrl=null;
function paperContext(id){
  const p=P[id]; const page=$("#page");
  let text=page?page.innerText:""; text=text.replace(/\n{3,}/g,"\n\n").slice(0,14000);
  const up=(p.refs||[]).filter(x=>P[x]).map(x=>`《${P[x].title}》(${yr(P[x])})`).slice(0,12).join("；");
  const down=citers(id).map(x=>`《${P[x].title}》(${yr(P[x])})`).slice(0,12).join("；");
  return `你是一位耐心、严谨的论文阅读助教。用中文回答；先给一句话结论，再分点解释；遇到公式要说明每个符号的含义；需要时用类比帮助理解。只依据下面提供的论文信息与常识作答，论文中没有的内容要明确说“原文未提及”，不要编造数据或引用。

【论文】${p.title}
【作者】${p.authors}
【发表】${p.venue||""} ${p.year||""}
【摘要】${p.sum}
【它引用的（上游）】${up||"未知"}
【引用它的（下游）】${down||"未知"}
【当前页面文本（可能不完整）】
${text}`;
}

/* ================= 视图：检索 ================= */
let sState={q:"",tag:"全部",sort:"rel",shelfOnly:false,src:"local"};
function viewSearch(q){
  if(q!==undefined) sState.q=q;
  const tags=["全部",...new Set(ALL().filter(p=>!p.oa||inShelf(p.id)).flatMap(p=>p.tags||[]))].slice(0,16);
  $("#view").innerHTML=`
  <div class="search-head">
    <div><h1 class="h1">检索文献</h1><p class="sub">搜索本地知识库，或在线检索 OpenAlex、Crossref、Semantic Scholar、Europe PMC、arXiv 并一键导入。</p></div>
    <div class="seg" id="srcseg" role="group" aria-label="检索范围">
      <button data-src="local" aria-pressed="${sState.src==="local"}">${icon("shelf")}本地知识库</button>
      <button data-src="online" aria-pressed="${sState.src==="online"}">${icon("globe")}在线数据库</button>
    </div>
    <form class="bigq" id="bigq" role="search">
      ${icon("search")}<label class="sr" for="bigq-in">检索</label>
      <input id="bigq-in" value="${esc(sState.q)}" placeholder="${sState.src==="online"?"输入主题、标题或作者，例如：retrieval augmented generation":"例如：attention、Kaiming He、1706.03762"}" autocomplete="off">
      <button class="btn primary" type="submit">检索</button>
    </form>
    ${sState.src==="local"?`<div class="filters" id="filters">
      ${tags.map(t=>`<button class="chip" data-tag="${esc(t)}" aria-pressed="${sState.tag===t}">${esc(t)}</button>`).join("")}
      <span class="sep"></span>
      <button class="chip" id="f-shelf" aria-pressed="${sState.shelfOnly}">只看书架</button>
      <label class="sr" for="f-sort">排序</label>
      <select id="f-sort">
        ${[["rel","按相关度"],["core","按核心度"],["cites","按引用数"],["new","最新发表"],["old","最早发表"]].map(([v,l])=>`<option value="${v}" ${sState.sort===v?"selected":""}>${l}</option>`).join("")}
      </select></div>`:`<div class="filters" id="srcchips" role="radiogroup" aria-label="数据源">${Object.entries(SOURCES).map(([k,v])=>`<button class="chip" data-s="${k}" role="radio" aria-pressed="${SET.srcs===k}" title="${esc(v.desc)}">${v.name}${k==="arxiv"&&!SET.proxy?"（需代理）":""}</button>`).join("")}<a class="chip ghost-chip" href="#/sources">更多资源 →</a></div>
      <p class="hint">${esc(SOURCES[SET.srcs]?.desc||"")}。${SET.srcs==="openalex"&&!(SET.oaKey||SET.proxy)?`未填写 OpenAlex Key 时额度很少，失败会自动改用 Crossref。<a href="#/settings">去设置填写（免费）</a>`:""}</p>`}
  </div>
  <div class="s-grid">
    <section aria-label="检索结果"><div class="result-meta" id="rmeta"></div><div class="results" id="results"></div></section>
    <aside>${recoBlock()}${recentBlock()}</aside>
  </div>`;
  $("#srcseg").onclick=e=>{const b=e.target.closest("[data-src]");if(b){sState.src=b.dataset.src;viewSearch();}};
  $("#bigq").onsubmit=e=>{e.preventDefault();sState.q=$("#bigq-in").value;history.replaceState(null,"","#/search/"+encodeURIComponent(sState.q));viewSearch();};
  if(sState.src==="local"){
    $("#filters").onclick=e=>{const b=e.target.closest("[data-tag]");if(b){sState.tag=b.dataset.tag;viewSearch();}};
    $("#f-shelf").onclick=()=>{sState.shelfOnly=!sState.shelfOnly;viewSearch();};
    $("#f-sort").onchange=e=>{sState.sort=e.target.value;renderLocal(false);};
    renderLocal(!!sState.q);
  } else { $("#srcchips").onclick=e=>{const b=e.target.closest("[data-s]");if(b){SET.srcs=b.dataset.s;saveSet();viewSearch();}}; renderOnline(); }
  bindReco();
}
function resultCard(p,q,online){
  const sh=SHELF[p.id]; const pr=pagerank();
  return `<article class="card">
    <div class="callno mono">${[esc(callno(p)),venueYear(p)].filter(Boolean).join('<span class="dot"></span>')}${sh?`<span class="dot"></span><span class="status ${sh.st}" style="font-family:var(--font-ui)">${STLABEL[sh.st]}</span>`:""}</div>
    <h3>${online&&!sh?hi(p.title,q):`<a href="#/read/${esc(p.id)}">${hi(p.title,q)}</a>`}</h3>
    <div class="authors">${hi(p.authors,q)}</div>
    <p class="abstract">${hi(p.sum,q)}</p>
    <div class="cite"><b class="num">${fmt(p.cites)}</b><small>次引用</small></div>${online?outLinks(p,true):""}
    <div class="row">
      <div class="tags">${online?`<span class="tag src">${esc(SOURCES[p.src||"openalex"]?.name||"")}</span>`:""}${(p.tags||[]).map(t=>`<span class="tag">${esc(t)}</span>`).join("")}${online?"":`<span class="tag" title="在本地关系网中的 PageRank 排名">核心度 #${pr.rank[p.id]}</span>`}</div>
      ${dlBtn(p)}
      ${online&&!sh?`<button class="btn primary" data-import="${esc(p.id)}">${icon("plus")}导入书架</button>`
        :`<a class="btn" href="#/lineage/${esc(p.id)}">${icon("lineage")}脉络</a><a class="btn primary" href="#/read/${esc(p.id)}">${icon("book")}阅读</a>`}
    </div></article>`;
}
const skeleton=()=>[0,1,2].map(()=>`<div class="card"><div class="skel" style="width:40%;grid-column:1/-1"></div><div class="skel" style="width:80%;height:20px;margin-top:6px"></div><div class="skel" style="width:55%;margin-top:6px"></div><div class="skel" style="width:95%;margin-top:10px"></div></div>`).join("");
function renderLocal(withSkeleton){
  const box=$("#results"),meta=$("#rmeta");if(!box)return;
  const q=sState.q.trim().toLowerCase(), pr=pagerank();
  let list=ALL().filter(p=>{
    if(p.oa&&!inShelf(p.id)&&!q) return false;
    if(sState.tag!=="全部"&&!(p.tags||[]).includes(sState.tag)) return false;
    if(sState.shelfOnly&&!inShelf(p.id)) return false;
    if(!q) return true;
    const hay=[p.title,p.authors,p.arxiv,p.doi,p.venue,p.sum,(p.tags||[]).join(" ")].join(" ").toLowerCase();
    return q.split(/\s+/).every(w=>hay.includes(w));
  });
  const s=sState.sort;
  const rel=p=>(p.title.toLowerCase().includes(q)?3:0)+(inShelf(p.id)?1:0)+pr.score[p.id];
  list.sort((a,b)=>s==="new"?(b.year||0)-(a.year||0):s==="old"?(a.year||9999)-(b.year||9999):s==="cites"?(b.cites||0)-(a.cites||0):s==="core"?pr.score[b.id]-pr.score[a.id]:rel(b)-rel(a));
  const draw=()=>{
    meta.innerHTML=`<span class="num">${list.length} 篇结果${sState.q?`，关键词“${esc(sState.q)}”`:""}</span><span>本地知识库</span>`;
    if(!list.length){box.innerHTML=`<div class="empty"><h4>本地没有匹配的论文</h4><p>试试在线数据库，找到后可直接导入书架。</p>${outLinks({title:sState.q})}<button class="btn primary" id="go-online">${icon("globe")}在线检索“${esc(sState.q)}”</button></div>`;
      $("#go-online").onclick=()=>{sState.src="online";viewSearch();};return;}
    box.innerHTML=list.map(p=>resultCard(p,sState.q,false)).join("");
  };
  if(withSkeleton){box.innerHTML=skeleton();setTimeout(draw,220);}else draw();
}
async function renderOnline(){
  const box=$("#results"),meta=$("#rmeta"); let key=SET.srcs in SOURCES?SET.srcs:"openalex";
  if(!sState.q.trim()){meta.innerHTML="";box.innerHTML=`<div class="empty"><h4>在线检索 ${SOURCES[key].name}</h4><p>输入关键词后回车。结果可直接导入书架；有 DOI 的论文导入时会用 OpenAlex 补全引用关系。</p></div>`;return;}
  box.innerHTML=skeleton(); meta.innerHTML=`<span>正在检索 ${SOURCES[key].name}…</span>`;
  const q=sState.q; let note="";
  let res;
  try{ res=await SOURCES[key].search(q); }
  catch(e){
    if(key==="openalex"){ note=`OpenAlex 未成功（${e.message}），已改用 Crossref。`; key="crossref";
      try{res=await SOURCES.crossref.search(q);}catch(e2){res=null;note=e.message+"；Crossref 也未成功："+e2.message;} }
    else note=e.message;
  }
  if(!$("#results")||sState.q!==q) return;
  if(!res){meta.innerHTML="";box.innerHTML=`<div class="empty"><h4>在线检索没有成功</h4><p>${esc(note)}</p><div class="empty-acts"><a class="btn primary" href="#/settings">打开设置</a></div>${outLinks({title:q})}</div>`;return;}
  const list=res.list.filter(p=>p.title);
  putCache(list.filter(p=>!inShelf(p.id)));
  meta.innerHTML=`<span class="num">${res.total!=null?`约 ${(+res.total).toLocaleString()} 篇，`:""}显示前 ${list.length} 篇</span><span>数据来源 ${SOURCES[key].name}</span>`;
  box.innerHTML=(note?`<p class="src-note">${esc(note)}</p>`:"")+(list.length?list.map(p=>resultCard(p,q,true)).join(""):`<div class="empty"><h4>没有找到结果</h4><p>换个关键词或换一个数据源试试，英文关键词通常结果更多。</p>${outLinks({title:q})}</div>`);
  box.querySelectorAll("[data-import]").forEach(b=>b.onclick=async()=>{b.disabled=true;b.textContent="导入中…";const p=await importAny(P[b.dataset.import]);toast(`已导入：${p.title}`);renderOnline();});
}
function recoBlock(){
  const rs=recommend(3); if(!rs.length) return "";
  return `<div class="aside-block"><h2 class="section-label">为你推荐<a href="#/graph">在关系网中查看</a></h2><ul class="recent">${rs.map(({p,r})=>`
    <li><a href="#/lineage/${esc(p.id)}">${esc(p.title)}</a>
    <div class="why">${esc(r.why[0]||"")}${r.why.length>1?`；${esc(r.why[1])}`:""}</div>
    <div class="meta"><span class="mono" style="font-size:12px;color:var(--muted)">${yr(p)} · ${fmt(p.cites)} 引用</span><button class="btn ghost sm" data-add="${esc(p.id)}">${icon("plus")}加入书架</button></div></li>`).join("")}</ul></div>`;
}
function bindReco(){document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{addToShelf(b.dataset.add);toast("已加入书架："+P[b.dataset.add].title);route();});}
function recentBlock(){
  const ids=Object.entries(SHELF).filter(([id,s])=>s.st==="reading"&&P[id]).map(([id])=>id).slice(0,4);
  if(!ids.length) return "";
  return `<div class="aside-block"><h2 class="section-label">继续阅读<a href="#/shelf">书架</a></h2><ul class="recent">${ids.map(id=>{const p=P[id],s=SHELF[id];return `
    <li><a href="#/read/${esc(id)}">${esc(p.title)}</a><div class="meta"><span class="mono" style="font-size:12px;color:var(--muted)">${yr(p)} · ${NOTES.filter(n=>n.paper===id).length} 条笔记</span><span style="display:flex;align-items:center;gap:8px"><span class="bar"><i style="width:${s.pg}%"></i></span><span class="num" style="font-size:12px;color:var(--muted)">${s.pg}%</span></span></div></li>`}).join("")}</ul></div>`;
}

/* ================= 视图：书架（含专题） ================= */
let shelfFilter="all", colFilter="all";
function viewShelf(){
  const ids=Object.keys(SHELF).filter(id=>P[id]&&(shelfFilter==="all"||SHELF[id].st===shelfFilter)&&(colFilter==="all"||(SHELF[id].cols||[]).includes(colFilter)))
    .sort((a,b)=>(P[b].year||0)-(P[a].year||0));
  const n=k=>Object.values(SHELF).filter(s=>k==="all"||s.st===k).length;
  const cn=c=>Object.values(SHELF).filter(s=>(s.cols||[]).includes(c)).length;
  $("#view").innerHTML=`
  <div class="toolbar"><div><h1 class="h1">书架</h1><p class="sub">收藏的论文按专题整理，记录阅读进度与本地 PDF。</p></div>
    <div class="tb-acts"><button class="btn" id="add-open">${icon("plus")}添加文献</button>
    <div class="seg" id="seg">${["all","reading","todo","done"].map(k=>`<button data-k="${k}" aria-pressed="${shelfFilter===k}">${k==="all"?"全部":STLABEL[k]} <span class="num">${n(k)}</span></button>`).join("")}</div></div></div>
  <div class="addbox" id="addbox" hidden>
    <form id="add-id"><label for="add-in">通过 DOI、arXiv 编号或 OpenAlex ID 导入</label>
      <div class="addrow"><input id="add-in" placeholder="例如 10.48550/arXiv.1706.03762 或 2005.14165"><button class="btn primary" type="submit">导入</button></div>
      <p class="hint" id="add-msg">会从 OpenAlex 补全标题、作者、摘要、引用关系和开放获取 PDF 链接。</p></form>
    <div class="drop" id="drop"><input type="file" id="add-file" accept="application/pdf" hidden>
      ${icon("up")}<div><b>导入本地 PDF</b><span>拖入文件或<button class="linkbtn" id="pick">选择文件</button>，PDF 只保存在本机浏览器中</span></div></div>
  </div>
  <div class="shelf-grid">
    <nav class="facet" id="colnav" aria-label="专题"><h2 class="section-label">专题</h2>
      <button data-c="all" aria-pressed="${colFilter==="all"}"><span>全部论文</span><span class="num">${Object.keys(SHELF).length}</span></button>
      ${COLS.map(c=>`<button data-c="${c.id}" aria-pressed="${colFilter===c.id}"><span>${esc(c.name)}</span><span class="num">${cn(c.id)}</span></button>`).join("")}
      <form id="newcol" class="newcol"><label class="sr" for="newcol-in">新建专题</label><input id="newcol-in" placeholder="+ 新建专题"></form>
    </nav>
    <div class="table-wrap">${ids.length?`<table><thead><tr><th>论文</th><th>年份</th><th>状态</th><th>进度</th><th>专题</th><th class="r">核心度</th><th class="r">引用</th><th>PDF</th><th><span class="sr">操作</span></th></tr></thead><tbody>
    ${ids.map(id=>{const p=P[id],s=SHELF[id];return `<tr data-id="${esc(id)}">
      <td class="t">${esc(p.title)}<small>${esc((p.authors||"").split(",")[0])}${(p.authors||"").includes(",")?" 等":""} · ${esc(p.venue||"")}</small></td>
      <td class="mono">${yr(p)}</td>
      <td><select class="stsel" data-st="${esc(id)}" aria-label="阅读状态">${Object.entries(STLABEL).map(([k,l])=>`<option value="${k}" ${s.st===k?"selected":""}>${l}</option>`).join("")}</select></td>
      <td><span style="display:flex;align-items:center;gap:8px"><span class="bar"><i style="width:${s.pg}%"></i></span><span class="num" style="font-size:12px;color:var(--muted)">${s.pg}%</span></span></td>
      <td class="colcell">${(s.cols||[]).map(c=>COLS.find(x=>x.id===c)).filter(Boolean).map(c=>`<span class="tag">${esc(c.name)}</span>`).join("")}
        <select class="colsel" data-col="${esc(id)}" aria-label="加入或移出专题"><option value="">＋</option>${COLS.map(c=>`<option value="${c.id}">${(s.cols||[]).includes(c.id)?"✓ ":""}${esc(c.name)}</option>`).join("")}</select></td>
      <td class="r mono">#${pagerank().rank[id]}</td>
      <td class="r mono">${fmt(p.cites)}</td>
      <td>${s.dl?`<span style="font-size:12px;color:var(--accent)">已存本地</span>`:dlBtn(p,"下载")}</td>
      <td class="r"><span class="rowact"><a class="btn ghost" href="#/lineage/${esc(id)}" title="查看脉络">${icon("lineage")}</a><button class="btn ghost" data-del="${esc(id)}" title="移出书架">移出</button></span></td>
    </tr>`}).join("")}</tbody></table>`:`<div class="empty"><h4>这一栏还是空的</h4><p>点右上角“添加文献”，或在检索结果里导入。</p></div>`}</div>
  </div>`;
  $("#seg").onclick=e=>{const b=e.target.closest("button");if(b){shelfFilter=b.dataset.k;viewShelf();}};
  $("#colnav").onclick=e=>{const b=e.target.closest("[data-c]");if(b){colFilter=b.dataset.c;viewShelf();}};
  $("#newcol").onsubmit=e=>{e.preventDefault();const v=$("#newcol-in").value.trim();if(!v)return;const c={id:"c"+Date.now().toString(36),name:v};COLS.push(c);store.set("cols",COLS);colFilter=c.id;viewShelf();};
  $("#add-open").onclick=()=>{const b=$("#addbox");b.hidden=!b.hidden;if(!b.hidden)$("#add-in").focus();};
  $("#add-id").onsubmit=async e=>{e.preventDefault();const msg=$("#add-msg");msg.textContent="正在从 OpenAlex 获取…";
    try{const p=await importById($("#add-in").value);toast("已导入："+p.title);viewShelf();}catch(err){msg.textContent=err.message;msg.classList.add("err");}};
  const fileIn=$("#add-file"); $("#pick").onclick=()=>fileIn.click();
  const doFile=async f=>{try{const id=await importLocalPdf(f);location.hash="#/read/"+id;}catch(err){toast(err.message)}};
  fileIn.onchange=()=>doFile(fileIn.files[0]);
  const drop=$("#drop");
  drop.ondragover=e=>{e.preventDefault();drop.classList.add("over")}; drop.ondragleave=()=>drop.classList.remove("over");
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove("over");doFile(e.dataTransfer.files[0]);};
  const v=$("#view");
  v.querySelectorAll(".stsel").forEach(s=>{s.onclick=e=>e.stopPropagation();s.onchange=()=>{SHELF[s.dataset.st].st=s.value;if(s.value==="done")SHELF[s.dataset.st].pg=100;saveShelf();viewShelf();}});
  v.querySelectorAll(".colsel").forEach(s=>{s.onclick=e=>e.stopPropagation();s.onchange=()=>{if(!s.value)return;const c=SHELF[s.dataset.col].cols=SHELF[s.dataset.col].cols||[];const i=c.indexOf(s.value);i<0?c.push(s.value):c.splice(i,1);saveShelf();viewShelf();}});
  v.querySelectorAll("[data-del]").forEach(b=>b.onclick=e=>{e.stopPropagation();const id=b.dataset.del;const keep=SHELF[id];delete SHELF[id];saveShelf();PR=null;viewShelf();
    toastUndo("已移出书架",()=>{SHELF[id]=keep;saveShelf();viewShelf();});});
  v.querySelectorAll("tbody tr").forEach(tr=>tr.onclick=e=>{if(!e.target.closest("a,button,select"))location.hash="#/read/"+tr.dataset.id;});
}
function toastUndo(msg,undo){const t=$("#toast");t.innerHTML=`${esc(msg)} <button class="linkbtn" id="undo">撤销</button>`;t.classList.add("on");clearTimeout(toastT);
  $("#undo").onclick=()=>{undo();t.classList.remove("on")};toastT=setTimeout(()=>t.classList.remove("on"),5000);}

/* ================= 视图：阅览 ================= */
let curPaper=null, pendingQuote=null;
async function viewRead(id){
  const p=P[id]; if(!p) return notFound();
  curPaper=id; $("#nav-read").href="#/read/"+id;
  if(!SHELF[id]) addToShelf(id,"reading");
  const hasBody=!!BODY[id];
  const outline=hasBody?[["s1","1 Introduction"],["s2","2 Background"],["s3","3 Model Architecture"],["s31","3.1 Encoder and Decoder",1],["s32","3.2 Scaled Dot-Product",1],["s33","3.3 Multi-Head Attention",1],["s4","4 Why Self-Attention"]]:[];
  $("#view").innerHTML=`
  <div class="reader">
    <nav class="r-outline" aria-label="章节目录">
      <h4>目录</h4>
      <ol id="outline">${outline.length?outline.map(([a,t,l])=>`<li><a href="#" data-sec="${a}" class="${l?"lvl2":""}">${t}</a></li>`).join(""):`<li class="muted-s">导入 PDF 后显示页码目录</li>`}</ol>
      <h4 style="margin-top:24px">本文信息</h4>
      <div class="meta-s"><div class="mono">${esc(callno(p))}</div>${esc(p.venue||"")}<br>引用 <span class="num">${fmt(p.cites)}</span> · 核心度 #${pagerank().rank[id]}<br>上游 ${(p.refs||[]).filter(x=>P[x]).length} · 下游 ${citers(id).length}</div>
      <h4 style="margin-top:24px">其他来源</h4>${outLinks(p)}
    </nav>
    <div class="r-stage" id="stage">
      <div class="r-bar">
        <a class="btn ghost" href="#/search" aria-label="返回检索">${icon("back")}</a>
        <span class="ttl">${esc(p.title)}</span>
        <label class="btn ghost" title="导入本地 PDF 到这篇论文">${icon("up")}<span class="hide-s">导入 PDF</span><input type="file" id="pdf-in" accept="application/pdf" hidden></label>
        <a class="btn ghost" href="#/lineage/${esc(id)}">${icon("lineage")}<span class="hide-s">脉络</span></a>
        ${dlBtn(p,"下载 PDF")}
        <button class="btn notes-toggle" id="ntog">${icon("panel")}笔记</button>
      </div>
      <article class="page" id="page">
        <h1 class="p-title">${esc(p.title)}</h1>
        <div class="p-auth">${esc(p.authors)}<br><span class="mono">${venueYear(p)}</span></div>
        ${hasBody?BODY[id]:`<p class="abs"><b>摘要。</b>${esc(p.sum)}</p><div id="pdfslot"><p class="note-pdf">这篇论文还没有本地 PDF。点上方“导入 PDF”选择文件后即可在此阅读、划词高亮和提问${pdfUrl(p)?`；也可以先<a href="${esc(pdfUrl(p))}" target="_blank" rel="noopener">下载开放获取版本</a>再导入`:""}。</p></div>`}
      </article>
    </div>
    <aside class="r-notes" id="rnotes" aria-label="笔记、上下游与 AI 助读">
      <div class="tabs" role="tablist">
        <button role="tab" aria-selected="true" data-tab="notes">笔记 <span class="num" id="ncount"></span></button>
        <button role="tab" aria-selected="false" data-tab="ai">AI 助读</button>
        <button role="tab" aria-selected="false" data-tab="refs">上下游</button>
      </div>
      <div class="n-list" id="nlist"></div>
      <form class="composer" id="composer">
        <label class="sr" for="ntext">输入</label>
        <textarea id="ntext" placeholder="写下想法……选中正文可引用原句"></textarea>
        <div class="crow"><span id="qhint">提示：在正文中划词可高亮或提问</span><span class="crow-acts"><button class="btn" type="button" id="stopbtn" hidden>停止</button><button class="btn primary" type="submit" id="sendbtn">保存笔记</button></span></div>
      </form>
    </aside>
  </div>`;
  if(hasBody) applyHighlights(id);
  setTab("notes");
  const v=$("#view");
  v.querySelectorAll("[data-sec]").forEach(a=>a.onclick=e=>{e.preventDefault();const t=$("#"+a.dataset.sec);t&&t.scrollIntoView({behavior:"smooth",block:"start"});});
  $("#page").addEventListener("click",e=>{const r=e.target.closest(".ref");if(r){location.hash="#/lineage/"+r.dataset.p;return;}
    const m=e.target.closest("mark.hl");if(m){setTab("notes");focusNote(m.dataset.n);}});
  v.querySelector(".tabs").onclick=e=>{const b=e.target.closest("[data-tab]");if(b)setTab(b.dataset.tab);};
  $("#composer").onsubmit=e=>{e.preventDefault();const tab=$("#rnotes").dataset.tab;const t=$("#ntext").value.trim();
    if(tab==="ai"){if(t)askAI(t);return;}
    if(!t&&!pendingQuote){$("#ntext").focus();return;}
    addNote(id,pendingQuote,t||"（仅高亮）");$("#ntext").value="";pendingQuote=null;$("#qhint").textContent="已保存";};
  $("#ntext").onkeydown=e=>{if(e.key==="Enter"&&(e.metaKey||e.ctrlKey)){e.preventDefault();$("#composer").requestSubmit();}};
  $("#stopbtn").onclick=()=>aiCtrl&&aiCtrl.abort();
  $("#ntog").onclick=()=>$("#rnotes").classList.toggle("open");
  $("#pdf-in").onchange=async e=>{try{await importLocalPdf(e.target.files[0],id);toast("PDF 已导入");viewRead(id);}catch(err){toast(err.message)}};
  const st=$("#stage"); st.onscroll=()=>{const pg=Math.round(100*st.scrollTop/Math.max(1,st.scrollHeight-st.clientHeight));if(SHELF[id]&&pg>SHELF[id].pg){SHELF[id].pg=pg;clearTimeout(st._t);st._t=setTimeout(saveShelf,600);}
    let cur=null;st.querySelectorAll(".page h2,.page h3,.pdfpage").forEach(h=>{if(h.getBoundingClientRect().top<160)cur=h.id;});
    v.querySelectorAll("[data-sec]").forEach(a=>a.classList.toggle("on",a.dataset.sec===cur));};
  if(!hasBody){const blob=await idb.get(id); if(blob&&curPaper===id) renderPdf(blob,id);}
}
async function renderPdf(blob,id){
  const slot=$("#pdfslot"); if(!slot) return;
  slot.innerHTML=`<p class="note-pdf">正在载入 PDF…</p>`;
  try{
    await loadScript(PDFJS); const lib=window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc=PDFJS_WORKER;
    const doc=await lib.getDocument({data:await blob.arrayBuffer()}).promise;
    if(curPaper!==id) return;
    slot.innerHTML=""; $(".page").classList.add("has-pdf");
    $("#outline").innerHTML=Array.from({length:doc.numPages},(_,i)=>`<li><a href="#" data-sec="pg${i+1}">第 ${i+1} 页</a></li>`).join("");
    $("#outline").querySelectorAll("[data-sec]").forEach(a=>a.onclick=e=>{e.preventDefault();$("#"+a.dataset.sec).scrollIntoView({behavior:"smooth"});});
    const width=Math.min(slot.clientWidth||680,900);
    for(let n=1;n<=doc.numPages;n++){
      if(curPaper!==id) return;
      const page=await doc.getPage(n); const vp0=page.getViewport({scale:1}); const scale=width/vp0.width; const vp=page.getViewport({scale});
      const wrap=document.createElement("div"); wrap.className="pdfpage"; wrap.id="pg"+n; wrap.style.width=vp.width+"px"; wrap.style.height=vp.height+"px";
      const cv=document.createElement("canvas"); const dpr=window.devicePixelRatio||1; cv.width=vp.width*dpr; cv.height=vp.height*dpr; cv.style.width=vp.width+"px"; cv.style.height=vp.height+"px";
      const tl=document.createElement("div"); tl.className="textLayer"; tl.style.setProperty("--scale-factor",scale);
      wrap.append(cv,tl); slot.appendChild(wrap);
      await page.render({canvasContext:cv.getContext("2d"),viewport:vp,transform:dpr!==1?[dpr,0,0,dpr,0,0]:null}).promise;
      const tc=await page.getTextContent(); await lib.renderTextLayer({textContentSource:tc,container:tl,viewport:vp,textDivs:[]}).promise;
    }
    applyHighlights(id);
  }catch(e){slot.innerHTML=`<p class="note-pdf">PDF 载入失败：${esc(e.message)}</p>`;}
}
function setTab(tab){
  const rn=$("#rnotes"); if(!rn) return; rn.dataset.tab=tab;
  rn.querySelectorAll("[data-tab]").forEach(x=>x.setAttribute("aria-selected",x.dataset.tab===tab));
  $("#composer").style.display=tab==="refs"?"none":"";
  $("#sendbtn").textContent=tab==="ai"?"提问":"保存笔记";
  $("#ntext").placeholder=tab==="ai"?"向 AI 提问，例如：这篇论文解决了什么问题？（⌘/Ctrl+Enter 发送）":"写下想法……选中正文可引用原句";
  $("#qhint").textContent=tab==="ai"?`模型：${SET.aiModel||"未设置"}`:"提示：在正文中划词可高亮或提问";
  renderPanel(curPaper,tab);
}
function renderPanel(id,tab){
  const box=$("#nlist"); const mine=NOTES.filter(n=>n.paper===id);
  $("#ncount").textContent=mine.length;
  if(tab==="refs"){
    const p=P[id];
    const row=(x,dir)=>`<li><span class="dir ${dir}">${dir==="up"?"被本文引用":"引用了本文"}</span> · <span class="mono" style="font-size:12px;color:var(--muted)">${yr(P[x])}</span><br><a href="#/read/${esc(x)}">${esc(P[x].title)}</a></li>`;
    const ups=(p.refs||[]).filter(x=>P[x]), downs=citers(id);
    box.innerHTML=(ups.length||downs.length)?`<ul class="refs-list">${ups.map(x=>row(x,"up")).join("")}${downs.map(x=>row(x,"down")).join("")}</ul>`:`<div class="empty sm"><h4>还没有已知的上下游</h4><p>${p.oa?"到脉络页从 OpenAlex 展开。":"用 DOI 导入的论文可以在线展开上下游。"}</p></div>`;
    box.insertAdjacentHTML("beforeend",`<a class="btn" style="margin-top:12px" href="#/lineage/${esc(id)}">${icon("lineage")}在脉络图中查看</a>`);
    return;
  }
  if(tab==="ai") return renderAI(id);
  box.innerHTML=mine.length?mine.map(n=>noteHTML(n,true)).join("")
    :`<div class="empty sm"><h4>还没有笔记</h4><p>在正文中选中一句话，点“高亮”或“写笔记”。</p></div>`;
  box.querySelectorAll("blockquote").forEach(b=>b.onclick=()=>{const m=$(`mark.hl[data-n="${b.dataset.n}"]`);if(m){m.scrollIntoView({behavior:"smooth",block:"center"});flash(m);}});
  box.querySelectorAll("[data-dn]").forEach(b=>b.onclick=()=>{const n=NOTES.find(x=>x.id===b.dataset.dn);NOTES=NOTES.filter(x=>x!==n);saveNotes();renderPanel(id,"notes");
    const m=$(`mark.hl[data-n="${n.id}"]`);if(m)m.replaceWith(...m.childNodes);toastUndo("已删除笔记",()=>{NOTES.push(n);saveNotes();if($("#page"))viewRead(id);});});
}
const noteHTML=(n,del)=>`<div class="note" id="note-${esc(n.id)}">
  ${n.quote?`<blockquote data-n="${esc(n.id)}"><span>${esc(n.quote)}</span></blockquote>`:""}
  <div class="nbody">${n.ai?md(n.text):`<p>${esc(n.text)}</p>`}</div>
  <div class="nm"><span class="tag">${esc(n.tag)}</span><span><span class="mono">${esc(n.t)}</span>${del?` <button class="linkbtn" data-dn="${esc(n.id)}">删除</button>`:""}</span></div></div>`;
function renderAI(id){
  const box=$("#nlist"); const h=aiHist[id]||[];
  const ready=SET.proxy||SET.aiKey;
  const quick=["用三句话说清这篇论文解决了什么问题、怎么解决、效果如何","把核心方法讲给本科生听，配一个类比","它和上游的关键文献相比，主要改进在哪里？","出 3 道自测题，并附答案"];
  box.innerHTML=`${!ready?`<div class="empty sm"><h4>先连接一个 AI 模型</h4><p>在设置里填写 DeepSeek 或其他 OpenAI 兼容接口的 API Key。Key 只保存在这台设备的浏览器里。</p><a class="btn primary" href="#/settings">去设置</a></div>`:""}
    <div class="chat" id="chat">${h.filter(m=>m.role!=="system").map((m,i)=>m.role==="user"?`<div class="u-msg">${esc(m.show||m.content)}</div>`:`<div class="a-msg">${m.think?`<details class="think"><summary>思考过程</summary>${esc(m.think)}</details>`:""}${md(m.content)}<div class="a-acts"><button class="linkbtn" data-save="${i}">存为笔记</button></div></div>`).join("")}</div>
    ${ready&&!h.length?`<div class="quick">${quick.map(q=>`<button class="chip" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>`:""}`;
  box.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>askAI(b.dataset.q));
  box.querySelectorAll("[data-save]").forEach(b=>b.onclick=()=>{const msgs=h.filter(m=>m.role!=="system");const a=msgs[+b.dataset.save],q=msgs[+b.dataset.save-1];
    const d=new Date();NOTES.push({id:"n"+Date.now(),paper:id,quote:q?.quote||null,text:a.content,tag:"AI 解答",ai:true,t:`${d.getMonth()+1}-${d.getDate()}`});saveNotes();toast("已存为笔记");});
  box.scrollTop=box.scrollHeight;
}
async function askAI(question,quote){
  const id=curPaper; if(!(SET.proxy||SET.aiKey)){setTab("ai");return;}
  if(aiCtrl) return;
  const h=aiHist[id]=aiHist[id]||[{role:"system",content:paperContext(id)}];
  const content=quote?`关于论文中的这段话：「${quote}」\n\n${question}`:question;
  h.push({role:"user",content,show:quote?`「${quote.slice(0,80)}${quote.length>80?"…":""}」\n${question}`:question,quote});
  const ans={role:"assistant",content:"",think:""}; h.push(ans);
  $("#ntext").value=""; setTab("ai");
  const chat=$("#chat"); const el=chat.lastElementChild; el.innerHTML=`<span class="typing">正在思考…</span>`;
  const box=$("#nlist"); let follow=true; box.onscroll=()=>{follow=box.scrollHeight-box.scrollTop-box.clientHeight<40;};
  aiCtrl=new AbortController(); $("#stopbtn").hidden=false; $("#sendbtn").disabled=true;
  let raf=0; const paint=()=>{raf=0;el.innerHTML=(ans.think?`<details class="think" ${ans.content?"":"open"}><summary>思考过程</summary>${esc(ans.think)}</details>`:"")+md(ans.content||"")+(ans.content?"":"");if(follow)box.scrollTop=box.scrollHeight;};
  try{
    await aiStream(h.filter(m=>m.role!=="assistant"||m!==ans).map(({role,content})=>({role,content})),(d,kind)=>{kind==="think"?ans.think+=d:ans.content+=d;if(!raf)raf=requestAnimationFrame(paint);},aiCtrl.signal);
  }catch(e){
    if(e.name==="AbortError"){ans.content+=(ans.content?"\n\n":"")+"（已停止）";}
    else{h.splice(h.indexOf(ans)-1,2); el.innerHTML=`<div class="ai-err">${esc(e.message)}</div>`; aiCtrl=null;$("#stopbtn").hidden=true;$("#sendbtn").disabled=false;return;}
  }
  aiCtrl=null; if(!ans.content)ans.content="（没有返回内容）"; if($("#stopbtn")){$("#stopbtn").hidden=true;$("#sendbtn").disabled=false;}
  if(curPaper===id&&$("#rnotes")?.dataset.tab==="ai") renderAI(id);
}
function focusNote(nid){const n=$("#note-"+nid);if(!n)return;$("#rnotes").classList.add("open");n.scrollIntoView({behavior:"smooth",block:"nearest"});flash(n);}
function flash(el){el.classList.add("flash");setTimeout(()=>el.classList.remove("flash"),900);}
function applyHighlights(id){const page=$("#page");NOTES.filter(n=>n.paper===id&&n.quote).forEach(n=>wrapText(page,n.quote,n.id));}
function wrapText(root,quote,nid){
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;
  while(node=w.nextNode()){const i=node.nodeValue.indexOf(quote);if(i<0||node.parentNode.closest("mark"))continue;
    const r=document.createRange();r.setStart(node,i);r.setEnd(node,i+quote.length);
    const m=document.createElement("mark");m.className="hl";m.dataset.n=nid;try{r.surroundContents(m)}catch(e){return false}return true;}
  return false;
}
function addNote(paper,quote,text,tag="笔记"){
  const d=new Date();const n={id:"n"+Date.now(),paper,quote:quote||null,text,tag,t:`${d.getMonth()+1}-${d.getDate()}`};
  NOTES.push(n);saveNotes();if(quote)wrapText($("#page"),quote,n.id);setTab("notes");focusNote(n.id);
}
/* 划词工具条 */
document.addEventListener("mouseup",()=>setTimeout(()=>{
  const tool=$("#seltool"),sel=getSelection(),page=$("#page");
  if(!page||!sel.rangeCount||sel.isCollapsed||!page.contains(sel.anchorNode)){tool.classList.remove("on");return;}
  const text=sel.toString().replace(/\s+/g," ").trim();if(text.length<4){tool.classList.remove("on");return;}
  const rc=sel.getRangeAt(0).getBoundingClientRect();
  tool.style.left=Math.max(8,Math.min(innerWidth-260,rc.left+rc.width/2-120))+"px";tool.style.top=Math.max(64,rc.top-44)+"px";tool.classList.add("on");tool.dataset.q=text;
},0));
$("#seltool").onmousedown=e=>e.preventDefault();
$("#seltool").onclick=e=>{const b=e.target.closest("button");if(!b)return;const q=$("#seltool").dataset.q;
  $("#seltool").classList.remove("on");getSelection().removeAllRanges();
  if(b.dataset.act==="hl") addNote(curPaper,q,"（仅高亮）","高亮");
  else if(b.dataset.act==="ask"){ $("#rnotes").classList.add("open"); if(SET.proxy||SET.aiKey) askAI("请解释这段话：它在说什么、为什么重要、有没有需要的背景知识？",q); else setTab("ai"); }
  else{pendingQuote=q;setTab("notes");$("#rnotes").classList.add("open");$("#qhint").textContent="已引用所选句子";$("#ntext").focus();}
};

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
  const g=generations(id);
  const COLSG=[[-2,"祖辈","上游第 2 代"],[-1,"父辈","本文引用"],[0,"本文",""],[1,"子代","引用本文"],[2,"孙代","下游第 2 代"]];
  const total=Object.values(g).flat().length;
  $("#view").innerHTML=`
  <div class="lin-head">
    <div><h1 class="h1">知识脉络</h1><p class="sub">以《${esc(p.title)}》为中心，向上追溯它引用的文献，向下展开引用它的文献。当前 <span class="num">${total}</span> 篇，每代最多显示 14 篇高被引文献。</p></div>
    <div class="lin-acts">${p.oa?`<button class="btn" id="expand">${icon("globe")}从 OpenAlex 展开上下游</button>`:""}
    <div class="legend"><span><i style="background:var(--up)"></i>上游</span><span><i style="background:var(--accent)"></i>下游</span></div></div>
  </div>
  <div class="lin-wrap">
    <div class="canvas" id="canvas">
      <svg class="edges" id="edges" aria-hidden="true"></svg>
      <div class="cols">${COLSG.map(([k,name,desc])=>`
        <div class="col"><div class="col-h"><b>${name}</b><span>${desc} <span class="num">${g[k].length||""}</span></span></div>
        <div class="colbody">${g[k].length?g[k].map(x=>{const q=P[x];const dir=k<0?"up":k>0?"down":"focus";return `
          <button class="node ${dir}${inShelf(x)?" mine":""}" data-id="${esc(x)}" data-g="${k}"><span class="y"><span>${yr(q)}</span><span>${fmt(q.cites)}</span></span><span class="n">${esc(shortTitle(q))}</span></button>`}).join(""):`<p class="muted-s" style="text-align:center">${k===0?"":"暂无已知文献"}</p>`}</div></div>`).join("")}
      </div>
    </div>
    <aside class="detail" id="detail" aria-live="polite"></aside>
  </div>`;
  const cv=$("#canvas");
  cv.querySelectorAll(".node").forEach(n=>{
    n.onmouseenter=n.onfocus=()=>lightPath(n.dataset.id);
    n.onmouseleave=n.onblur=()=>cv.classList.remove("dim");
    n.onclick=()=>{linSel=n.dataset.id;renderDetail(id);};
  });
  if($("#expand")) $("#expand").onclick=()=>expandOnline(id);
  requestAnimationFrame(()=>{drawEdges(g,true);renderDetail(id);});
}
async function expandOnline(id){
  const b=$("#expand");b.disabled=true;b.innerHTML=`${icon("globe")}正在获取…`;
  try{
    const p=P[id]; const refs=(p.refs||[]).slice(0,50);
    const [up,down]=await Promise.all([
      refs.length?oa("works",{filter:"openalex_id:"+refs.join("|"),per_page:50,select:OA_SELECT}):{results:[]},
      oa("works",{filter:"cites:"+id,sort:"cited_by_count:desc",per_page:30,select:OA_SELECT})]);
    putCache([...up.results,...down.results].map(mapWork));
    toast(`已获取 ${up.results.length} 篇上游、${down.results.length} 篇下游文献`); viewLineage(id);
  }catch(e){toast(e.message);b.disabled=false;b.innerHTML=`${icon("globe")}重试展开`;}
}
const shortTitle=q=>{const t=q.title.split(/:\s/)[0];return t.length>58?t.slice(0,56)+"…":t;};
function edgeList(g){const e=[];for(const k of [-2,-1,0,1])for(const a of g[k])for(const b of g[k+1])if((P[b].refs||[]).includes(a))e.push([a,b,k<0?"up":"down",k]);return e;}
function drawEdges(g,animate){
  const cv=$("#canvas"),svg=$("#edges");if(!cv)return;
  const cols=cv.querySelector(".cols");svg.style.width=cols.scrollWidth+"px";svg.style.height=cols.scrollHeight+"px";
  const base=cols.getBoundingClientRect();
  const pos=id=>{const r=cv.querySelector(`.node[data-id="${CSS.escape(id)}"]`).getBoundingClientRect();return{l:r.left-base.left,r:r.right-base.left,y:r.top-base.top+r.height/2};};
  svg.innerHTML=edgeList(g).map(([a,b,dir,k])=>{const A=pos(a),B=pos(b);const x1=A.r,x2=B.l,dx=(x2-x1)*.5;
    return `<path class="${dir}${animate?" draw":""}" data-a="${esc(a)}" data-b="${esc(b)}" pathLength="1" style="animation-delay:${(k+2)*120}ms" d="M${x1},${A.y} C${x1+dx},${A.y} ${x2-dx},${B.y} ${x2},${B.y}"/>`;}).join("");
}
function lightPath(id){
  const cv=$("#canvas");cv.classList.add("dim");
  const paths=[...cv.querySelectorAll("svg.edges path")];const up=new Set([id]),down=new Set([id]);let grew=true;
  while(grew){grew=false;paths.forEach(p=>{if(up.has(p.dataset.b)&&!up.has(p.dataset.a)){up.add(p.dataset.a);grew=true;}if(down.has(p.dataset.a)&&!down.has(p.dataset.b)){down.add(p.dataset.b);grew=true;}});}
  const lit=new Set([...up,...down]);
  cv.querySelectorAll(".node").forEach(n=>n.classList.toggle("lit",lit.has(n.dataset.id)));
  paths.forEach(p=>p.classList.toggle("lit",(up.has(p.dataset.a)&&up.has(p.dataset.b))||(down.has(p.dataset.a)&&down.has(p.dataset.b))));
}
function detailHTML(q,relTag,focus){
  const pr=pagerank(),rel=relevance(q.id),nn=NOTES.filter(n=>n.paper===q.id).length;
  return `${relTag}
    <h3>${esc(q.title)}</h3>
    <div class="d-auth">${esc(q.authors)}</div>
    <div class="stats"><div><b>${fmt(q.cites)}</b><small>引用</small></div><div><b>#${pr.rank[q.id]}</b><small title="在 ${pr.n} 篇已知文献中的 PageRank 排名">核心度</small></div><div><b>${rel.score?rel.score.toFixed(1):"—"}</b><small>关联度</small></div></div>
    ${rel.why.length&&!inShelf(q.id)?`<p class="why">${rel.why.map(esc).join("；")}</p>`:""}
    <p class="d-sum">${esc(q.sum)}</p>
    <dl><dt>发表</dt><dd>${venueYear(q)}</dd><dt>编号</dt><dd class="mono">${esc(callno(q))}</dd><dt>书架</dt><dd>${inShelf(q.id)?STLABEL[SHELF[q.id].st]+(nn?` · ${nn} 条笔记`:""):"未收藏"}</dd></dl>
    <div class="acts">
      ${inShelf(q.id)?`<a class="btn primary" href="#/read/${esc(q.id)}">${icon("book")}阅读</a>`:`<button class="btn primary" data-add="${esc(q.id)}">${icon("plus")}加入书架</button>`}
      ${q.id!==focus?`<a class="btn" href="#/lineage/${esc(q.id)}">${icon("target")}设为中心</a>`:""}
      ${dlBtn(q)}
    </div>${outLinks(q,true)}`;
}
function renderDetail(focus){
  const q=P[linSel],d=$("#detail");if(!d)return;
  $("#canvas").querySelectorAll(".node").forEach(n=>n.classList.toggle("sel",n.dataset.id===linSel));
  const g=+(($("#canvas").querySelector(`.node[data-id="${CSS.escape(linSel)}"]`)||{dataset:{g:0}}).dataset.g);
  const rel=g<0?["up",g===-1?"被本文直接引用":"上游第 2 代"]:g>0?["down",g===1?"直接引用了本文":"下游第 2 代"]:["self","当前中心"];
  d.innerHTML=detailHTML(q,`<span class="rel ${rel[0]}">${rel[1]}</span>`,focus);
  d.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{addToShelf(b.dataset.add);toast("已加入书架");renderDetail(focus);});
}
let rz;addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(()=>{const m=location.hash.match(/^#\/lineage\/([^/]+)/);if(m&&P[decodeURIComponent(m[1])])drawEdges(generations(decodeURIComponent(m[1])),false);if(location.hash.startsWith("#/graph"))buildGraph();},150);});

/* ================= 视图：关系网（力导向） ================= */
const G={size:"core",color:"status",scope:"all",time:false,sel:null,q:""};
let sim=null;
async function viewGraph(){
  $("#view").innerHTML=`
  <div class="lin-head">
    <div><h1 class="h1">关系网</h1><p class="sub">每个圆点是一篇论文，连线表示引用关系。圆点越大越重要；黄色描边是根据你的书架推荐的文献。拖动节点、滚轮缩放、点击查看详情。</p></div>
  </div>
  <div class="g-tools" id="gtools">
    <label>大小 <select id="g-size"><option value="core">核心度（PageRank）</option><option value="cites">引用数</option><option value="rel">与我的书架关联</option></select></label>
    <label>着色 <select id="g-color"><option value="status">阅读状态</option><option value="topic">主题</option><option value="year">年代</option></select></label>
    <label>范围 <select id="g-scope"><option value="all">全部已知文献</option><option value="mine">书架 + 推荐</option></select></label>
    <button class="chip" id="g-time" aria-pressed="${G.time}">按年份横向排布</button>
    <span class="grow"></span>
    <label class="g-find">${icon("search")}<span class="sr">在关系网中查找</span><input id="g-q" placeholder="查找论文" value="${esc(G.q)}"></label>
  </div>
  <div class="lin-wrap">
    <div class="gbox" id="gbox"><div class="empty" id="gload"><h4>正在绘制关系网…</h4></div><div class="g-legend" id="glegend"></div></div>
    <aside class="detail" id="gdetail" aria-live="polite"></aside>
  </div>`;
  ["size","color","scope"].forEach(k=>{const s=$("#g-"+k);s.value=G[k];s.onchange=()=>{G[k]=s.value;k==="color"?redrawGraphColors():buildGraph();};});
  $("#g-time").onclick=e=>{G.time=!G.time;e.currentTarget.setAttribute("aria-pressed",G.time);buildGraph();};
  $("#g-q").oninput=e=>{G.q=e.target.value;markFind();};
  try{await loadScript(D3);}catch(e){$("#gload").innerHTML=`<h4>关系网组件加载失败</h4><p>${esc(e.message)}，请检查网络后刷新。</p>`;return;}
  buildGraph();
}
function nodeColor(p){
  if(G.color==="status"){const s=SHELF[p.id];return s?(s.st==="done"?"var(--accent)":s.st==="reading"?"var(--c3)":"var(--up)"):"var(--surface-2)";}
  if(G.color==="topic"){const t=(p.tags||[])[0];if(!t)return "var(--surface-2)";const keys=topicKeys();const i=keys.indexOf(t);return i>=0&&i<6?`var(--c${i+1})`:"var(--faint)";}
  const y=p.year||2000,lo=1995,hi=2026;const k=Math.max(0,Math.min(1,(y-lo)/(hi-lo)));return `color-mix(in oklab, var(--up) ${Math.round((1-k)*100)}%, var(--accent))`;
}
let _topics=null;function topicKeys(){if(_topics)return _topics;const c={};ALL().forEach(p=>{const t=(p.tags||[])[0];if(t)c[t]=(c[t]||0)+1});return _topics=Object.keys(c).sort((a,b)=>c[b]-c[a]);}
function legendHTML(){
  if(G.color==="status")return [["var(--accent)","已读"],["var(--c3)","在读"],["var(--up)","待读"],["var(--surface-2)","未收藏"]].map(([c,l])=>`<span><i style="background:${c}"></i>${l}</span>`).join("")+`<span><i class="ring"></i>推荐</span>`;
  if(G.color==="topic")return topicKeys().slice(0,6).map((t,i)=>`<span><i style="background:var(--c${i+1})"></i>${esc(t)}</span>`).join("")+`<span><i style="background:var(--faint)"></i>其他</span>`;
  return `<span><i style="background:var(--up)"></i>较早</span><span><i style="background:var(--accent)"></i>较新</span>`;
}
function buildGraph(){
  const box=$("#gbox");if(!box||!window.d3)return;
  if(sim)sim.stop(); _topics=null;
  const d3=window.d3,pr=pagerank(),reco=new Set(recommend(6).map(x=>x.p.id));
  let list=ALL();
  if(G.scope==="mine") list=list.filter(p=>inShelf(p.id)||reco.has(p.id));
  const ids=new Set(list.map(p=>p.id));
  const maxC=Math.max(1,...list.map(p=>p.cites||0)),maxR=Math.max(1,...list.map(p=>relevance(p.id).score));
  const rOf=p=>{let k=G.size==="core"?pr.score[p.id]:G.size==="cites"?Math.log1p(p.cites||0)/Math.log1p(maxC):inShelf(p.id)?.45:relevance(p.id).score/maxR;return 5+22*Math.sqrt(Math.max(0,k));};
  const nodes=list.map(p=>({id:p.id,p,r:rOf(p),reco:reco.has(p.id)}));
  const links=[];nodes.forEach(n=>(n.p.refs||[]).forEach(t=>{if(ids.has(t))links.push({source:n.id,target:t})}));
  const W=box.clientWidth,H=box.clientHeight;
  box.querySelector("svg")?.remove(); $("#gload")?.remove();
  const svg=d3.select(box).insert("svg",":first-child").attr("class","gsvg").attr("width",W).attr("height",H).attr("role","img").attr("aria-label",`论文关系网，${nodes.length} 篇论文，${links.length} 条引用`);
  svg.append("defs").html(`<marker id="arr" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--line-strong)"/></marker>`);
  const root=svg.append("g");
  const zoom=d3.zoom().scaleExtent([.3,4]).on("zoom",e=>{root.attr("transform",e.transform);svg.classed("zoomed",e.transform.k>1.4);});
  svg.call(zoom).on("dblclick.zoom",null);
  const fit=(ms)=>{if(!nodes.length)return;const xs=nodes.map(n=>n.x),ys=nodes.map(n=>n.y);const x0=Math.min(...xs)-40,x1=Math.max(...xs)+40,y0=Math.min(...ys)-40,y1=Math.max(...ys)+50;
    const k=Math.max(.3,Math.min(1.6,.92*Math.min(W/(x1-x0),H/(y1-y0))));svg.transition().duration(ms).call(zoom.transform,d3.zoomIdentity.translate(W/2-k*(x0+x1)/2,H/2-k*(y0+y1)/2).scale(k));};
  const link=root.append("g").attr("class","glinks").selectAll("line").data(links).join("line");
  const node=root.append("g").selectAll("g").data(nodes).join("g").attr("class",d=>"gnode"+(d.reco?" reco":"")+(inShelf(d.id)?" mine":"")).attr("tabindex",0).attr("role","button").attr("aria-label",d=>d.p.title);
  const lblCut=[...nodes].sort((a,b)=>b.r-a.r)[Math.min(nodes.length-1,7)]?.r||0;
  node.classed("lbl",d=>d.r>=lblCut);
  node.append("circle").attr("r",d=>d.r);
  node.append("text").attr("dy",d=>d.r+13).attr("text-anchor","middle").text(d=>shortTitle(d.p).slice(0,28)+(shortTitle(d.p).length>28?"…":""));
  const years=nodes.map(n=>n.p.year).filter(Boolean),x=d3.scaleLinear().domain([Math.min(...years,2000),Math.max(...years,2024)]).range([70,W-70]);
  sim=d3.forceSimulation(nodes)
    .alphaDecay(.035)
    .force("link",d3.forceLink(links).id(d=>d.id).distance(d=>60+d.source.r+d.target.r).strength(.2))
    .force("charge",d3.forceManyBody().strength(d=>-300-d.r*18))
    .force("collide",d3.forceCollide(d=>d.r+10))
    .force("x",d3.forceX(d=>G.time&&d.p.year?x(d.p.year):W/2).strength(G.time?.9:.04))
    .force("y",d3.forceY(H/2).strength(G.time?.08:.05));
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tick=()=>{link.attr("x1",d=>d.source.x).attr("y1",d=>d.source.y).attr("x2",d=>{const dx=d.target.x-d.source.x,dy=d.target.y-d.source.y,l=Math.hypot(dx,dy)||1;return d.target.x-dx/l*(d.target.r+2)}).attr("y2",d=>{const dx=d.target.x-d.source.x,dy=d.target.y-d.source.y,l=Math.hypot(dx,dy)||1;return d.target.y-dy/l*(d.target.r+2)});
    node.attr("transform",d=>`translate(${d.x},${d.y})`);};
  if(reduce){sim.stop();for(let i=0;i<300;i++)sim.tick();tick();fit(0);}else{sim.on("tick",tick);let fitted=false;sim.on("tick.fit",()=>{if(!fitted&&sim.alpha()<.12){fitted=true;fit(500);}});}
  node.call(d3.drag().on("start",(e,d)=>{if(!e.active)sim.alphaTarget(.2).restart();d.fx=d.x;d.fy=d.y;}).on("drag",(e,d)=>{d.fx=e.x;d.fy=e.y;}).on("end",(e,d)=>{if(!e.active)sim.alphaTarget(0);d.fx=null;d.fy=null;}));
  const nb=id=>{const s=new Set([id]);links.forEach(l=>{const a=l.source.id||l.source,b=l.target.id||l.target;if(a===id)s.add(b);if(b===id)s.add(a)});return s;};
  node.on("mouseenter focus",(e,d)=>{const s=nb(d.id);svg.classed("dim",true);node.classed("lit",n=>s.has(n.id));link.classed("lit",l=>l.source.id===d.id||l.target.id===d.id);})
      .on("mouseleave blur",()=>{svg.classed("dim",false);})
      .on("click keydown",(e,d)=>{if(e.type==="keydown"&&e.key!=="Enter")return;G.sel=d.id;node.classed("sel",n=>n.id===d.id);graphDetail();});
  svg.attr("marker-end",null); link.attr("marker-end","url(#arr)");
  G.node=node; redrawGraphColors(); markFind();
  if(!G.sel||!ids.has(G.sel)) G.sel=[...nodes].sort((a,b)=>b.r-a.r)[0]?.id;
  node.classed("sel",n=>n.id===G.sel); graphDetail();
}
function redrawGraphColors(){if(!G.node)return;G.node.select("circle").style("fill",d=>nodeColor(d.p));const lg=$("#glegend");if(lg)lg.innerHTML=legendHTML();}
function markFind(){if(!G.node)return;const q=G.q.trim().toLowerCase();G.node.classed("found",d=>!!q&&(d.p.title+" "+d.p.authors).toLowerCase().includes(q));}
function graphDetail(){
  const d=$("#gdetail");const q=P[G.sel];if(!d||!q)return;
  const rel=relevance(q.id);
  const tag=inShelf(q.id)?`<span class="rel down">书架 · ${STLABEL[SHELF[q.id].st]}</span>`:rel.score?`<span class="rel reco">推荐 · 关联度 ${rel.score.toFixed(1)}</span>`:`<span class="rel self">未收藏</span>`;
  d.innerHTML=detailHTML(q,tag,null)+`<a class="btn ghost" style="margin-top:8px" href="#/lineage/${esc(q.id)}">${icon("lineage")}查看代际脉络</a>`;
  d.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{addToShelf(b.dataset.add);toast("已加入书架");buildGraph();});
}

/* ================= 视图：笔记 ================= */
let noteTag="全部";
function viewNotes(){
  const tags=["全部",...new Set(NOTES.map(n=>n.tag))];
  const list=NOTES.filter(n=>(noteTag==="全部"||n.tag===noteTag)&&P[n.paper]);
  const byPaper={};list.forEach(n=>(byPaper[n.paper]=byPaper[n.paper]||[]).push(n));
  $("#view").innerHTML=`
  <div class="toolbar"><div><h1 class="h1">笔记</h1><p class="sub">所有高亮、批注和保存的 AI 解答，按论文归档。笔记保存在本机浏览器中。</p></div>
    <button class="btn" id="exp">${icon("down")}导出 Markdown</button></div>
  <div class="notes-grid">
    <div class="facet" id="facet"><h2 class="section-label">标签</h2>${tags.map(t=>`<button data-t="${esc(t)}" aria-pressed="${noteTag===t}"><span>${esc(t)}</span><span class="num">${t==="全部"?NOTES.length:NOTES.filter(n=>n.tag===t).length}</span></button>`).join("")}</div>
    <div>${Object.keys(byPaper).length?Object.entries(byPaper).map(([pid,ns])=>`
      <section class="n-group"><h3><a href="#/read/${esc(pid)}">${esc(P[pid].title)}</a></h3><div class="gm mono">${yr(P[pid])} · ${ns.length} 条</div>
      ${ns.map(n=>noteHTML(n,false)).join("")}</section>`).join("")
      :`<div class="empty"><h4>这个标签下没有笔记</h4><p>打开任意论文，划词即可开始记录。</p></div>`}</div>
  </div>`;
  $("#facet").onclick=e=>{const b=e.target.closest("[data-t]");if(b){noteTag=b.dataset.t;viewNotes();}};
  $("#exp").onclick=()=>{
    const mdx=Object.entries(byPaper).map(([pid,ns])=>`## ${P[pid].title}\n\n`+ns.map(n=>(n.quote?`> ${n.quote}\n\n`:"")+`${n.text}  \`#${n.tag}\``).join("\n\n")).join("\n\n");
    download("wenmai-notes.md",`# 文脉笔记导出\n\n${mdx}\n`,"text/markdown");
  };
}
function download(name,text,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);}

/* ================= 视图：设置 ================= */
function viewSettings(){
  const pr=PRESETS[SET.aiPreset]?SET.aiPreset:"custom";
  $("#view").innerHTML=`
  <div class="toolbar"><div><h1 class="h1">设置</h1><p class="sub">外观、数据源与 AI 模型。所有 Key 只保存在这台设备的浏览器中，不会写进网站代码或上传到 GitHub。</p></div></div>
  <div class="set-grid">
    <section class="set-sec"><h2>配色主题</h2>
      <div class="theme-cards" role="radiogroup" aria-label="配色主题">${THEMES.map(t=>`
        <button class="theme-card" data-theme-pick="${t.id}" role="radio" aria-checked="${SET.theme===t.id}">
          <span class="tc-prev" style="background:${t.sw[0]}"><i style="background:${t.sw[1]}"></i><i style="background:${t.sw[2]}"></i><i style="background:${t.sw[3]}"></i></span>
          <b>${t.name}</b><small>${t.desc}</small></button>`).join("")}</div>
    </section>
    <section class="set-sec"><h2>文献数据源 · OpenAlex</h2>
      <p class="hint">OpenAlex 是免费开放的学术元数据库。自 2026 年 2 月起调用需要 API Key（免费）：在 <a href="https://openalex.org/settings/api" target="_blank" rel="noopener">openalex.org/settings/api</a> 注册后复制。</p>
      <div class="field"><label for="s-oakey">OpenAlex API Key</label><input id="s-oakey" type="password" autocomplete="off" value="${esc(SET.oaKey)}" placeholder="粘贴你的 Key"></div>
      <div class="field"><label for="s-mail">联系邮箱（可选）</label><input id="s-mail" type="email" value="${esc(SET.oaMail)}" placeholder="用于 OpenAlex 统计，可留空"></div>
      <div class="field-row"><button class="btn" id="t-oa">测试连接</button><span class="hint" id="m-oa"></span></div>
    </section>
    <section class="set-sec"><h2>AI 助读模型</h2>
      <div class="field"><label for="s-preset">服务商</label><select id="s-preset">${Object.entries(PRESETS).map(([k,v])=>`<option value="${k}" ${pr===k?"selected":""}>${v.name}</option>`).join("")}</select></div>
      <div class="field"><label for="s-base">接口地址（Base URL）</label><input id="s-base" value="${esc(SET.aiBase)}" placeholder="https://api.deepseek.com"></div>
      <div class="field"><label for="s-key">API Key</label><input id="s-key" type="password" autocomplete="off" value="${esc(SET.aiKey)}" placeholder="sk-…"></div>
      <div class="field"><label for="s-model">模型 <span class="hint" style="display:inline">（DeepSeek 推荐 deepseek-flash：快、便宜）</span></label><input id="s-model" list="models" value="${esc(SET.aiModel)}"><datalist id="models"></datalist></div>
      <div class="field-row"><button class="btn" id="t-ai">获取模型列表并测试</button><span class="hint" id="m-ai"></span></div>
    </section>
    <section class="set-sec"><h2>代理（可选）</h2>
      <p class="hint">arXiv 检索必须经过代理。如果浏览器拦截了跨域请求，或你不想在浏览器里保存 Key，可以部署仓库中的 <code>worker/proxy.js</code> 到 Cloudflare Workers（免费），把 Key 存在 Worker 里，然后在这里填写 Worker 地址。填写后，上面的两个 Key 不会再被使用。</p>
      <div class="field"><label for="s-proxy">代理地址</label><input id="s-proxy" value="${esc(SET.proxy)}" placeholder="https://wenmai-proxy.你的子域.workers.dev"></div>
    </section>
    <section class="set-sec"><h2>数据</h2>
      <p class="hint">书架、笔记、专题都在这台设备的浏览器里。换设备前请先导出备份。本地 PDF 不包含在备份中。</p>
      <div class="field-row"><button class="btn" id="b-exp">${icon("down")}导出备份</button><label class="btn">${icon("up")}导入备份<input type="file" id="b-imp" accept="application/json" hidden></label><button class="btn danger" id="b-clear">清除本地数据</button></div>
      <p class="hint" id="m-data"></p>
    </section>
  </div>`;
  const v=$("#view");
  v.querySelectorAll("[data-theme-pick]").forEach(b=>b.onclick=()=>applyTheme(b.dataset.themePick));
  const bind=(id,key)=>{$(id).onchange=()=>{SET[key]=$(id).value.trim();saveSet();counts();};};
  bind("#s-oakey","oaKey");bind("#s-mail","oaMail");bind("#s-base","aiBase");bind("#s-key","aiKey");bind("#s-model","aiModel");bind("#s-proxy","proxy");
  $("#s-preset").onchange=e=>{SET.aiPreset=e.target.value;const p=PRESETS[SET.aiPreset];if(p.base){SET.aiBase=p.base;SET.aiModel=p.model;}saveSet();viewSettings();};
  $("#t-oa").onclick=async()=>{const m=$("#m-oa");m.textContent="测试中…";m.className="hint";
    try{const j=await oa("works",{search:"attention is all you need",per_page:1,select:"id,display_name"});m.textContent="连接正常 ✓ 示例结果："+(j.results?.[0]?.display_name||"无");m.className="hint ok";}catch(e){m.textContent=e.message;m.className="hint err";}};
  $("#t-ai").onclick=async()=>{const m=$("#m-ai");m.textContent="测试中…";m.className="hint";
    try{const headers=SET.aiKey&&!SET.proxy?{Authorization:"Bearer "+SET.aiKey}:{};const r=await fetch(aiBase()+"/models",{headers});
      if(!r.ok)throw new Error("接口返回 "+r.status+(r.status===401?"：API Key 无效":""));const j=await r.json();const ms=(j.data||[]).map(x=>x.id);
      $("#models").innerHTML=ms.map(x=>`<option value="${esc(x)}">`).join("");
      m.textContent=`连接正常 ✓ 可用模型：${ms.join("、")||"（未返回）"}${ms.length&&!ms.includes(SET.aiModel)?"。当前模型名不在列表中，请改选一个。":""}`;m.className="hint "+(ms.includes(SET.aiModel)?"ok":"err");
    }catch(e){m.textContent=(e.message==="Failed to fetch"?"无法连接（可能被浏览器跨域拦截，可改用代理）":e.message);m.className="hint err";}};
  $("#b-exp").onclick=()=>download("wenmai-backup.json",JSON.stringify({v:2,imported:IMPORTED,shelf:SHELF,cols:COLS,notes:NOTES},null,1),"application/json");
  $("#b-imp").onchange=async e=>{try{const j=JSON.parse(await e.target.files[0].text());if(!j.shelf||!j.notes)throw new Error("文件格式不对");
    IMPORTED=j.imported||[];SHELF=j.shelf;COLS=j.cols||SEED_COLS;NOTES=j.notes;store.set("imported",IMPORTED);store.set("shelf",SHELF);store.set("cols",COLS);store.set("notes",NOTES);rebuild();counts();$("#m-data").textContent="已导入备份 ✓";}
    catch(err){$("#m-data").textContent="导入失败："+err.message;}};
  $("#b-clear").onclick=e=>{const b=e.currentTarget;if(b.dataset.confirm!=="1"){b.dataset.confirm="1";b.textContent="再点一次确认清除（不可撤销）";setTimeout(()=>{b.dataset.confirm="";b.textContent="清除本地数据"},4000);return;}
    ["imported","cache","shelf","cols","notes"].forEach(k=>{try{localStorage.removeItem("wenmai."+k)}catch(e){}});location.reload();};
}

/* ================= 视图：学术资源导航 ================= */
const DIRECTORY=[
 {g:"综合检索",items:[
  ["Google 学术","https://scholar.google.com","覆盖最广的学术搜索，含引用追踪；国内访问可能受限"],
  ["百度学术","https://xueshu.baidu.com","中文友好，聚合知网、万方等来源"],
  ["Semantic Scholar","https://www.semanticscholar.org","AI 驱动，提供 TLDR 摘要与引用意图","s2"],
  ["OpenAlex","https://openalex.org","完全开放的学术图谱，本站默认数据源","openalex"],
  ["Crossref","https://search.crossref.org","DOI 注册机构的元数据检索","crossref"],
  ["BASE","https://www.base-search.net","比勒费尔德大学的开放获取学术搜索"],
  ["CORE","https://core.ac.uk","全球开放获取论文全文聚合"],
  ["Lens","https://www.lens.org","学术文献与专利联合检索"]]},
 {g:"中文数据库",items:[
  ["中国知网 CNKI","https://www.cnki.net","中文期刊、学位论文、会议的主要来源，多数需机构订阅"],
  ["万方数据","https://www.wanfangdata.com.cn","中文期刊、学位论文与标准"],
  ["维普","https://www.cqvip.com","中文科技期刊"],
  ["国家科技图书文献中心 NSTL","https://www.nstl.gov.cn","国家级科技文献保障平台"],
  ["中国科学院预印本 ChinaXiv","https://chinaxiv.org","中文预印本平台"]]},
 {g:"预印本",items:[
  ["arXiv","https://arxiv.org","物理、数学、计算机等领域预印本","arxiv"],
  ["bioRxiv","https://www.biorxiv.org","生物学预印本"],
  ["medRxiv","https://www.medrxiv.org","医学与健康科学预印本"],
  ["SSRN","https://www.ssrn.com","社会科学、经济、法律预印本"],
  ["OpenReview","https://openreview.net","ICLR 等会议的论文与公开评审意见"]]},
 {g:"学科专库",items:[
  ["PubMed","https://pubmed.ncbi.nlm.nih.gov","生物医学文献索引"],
  ["Europe PMC","https://europepmc.org","生命科学文献，含大量开放全文","epmc"],
  ["IEEE Xplore","https://ieeexplore.ieee.org","电子电气与计算机"],
  ["ACM Digital Library","https://dl.acm.org","计算机科学"],
  ["DBLP","https://dblp.org","计算机科学文献目录，查作者与会议很快"],
  ["ACL Anthology","https://aclanthology.org","自然语言处理论文全集，全部免费"],
  ["NASA ADS","https://ui.adsabs.harvard.edu","天文学与物理学"],
  ["JSTOR","https://www.jstor.org","人文社科期刊与图书"]]},
 {g:"开放获取与工具",items:[
  ["Unpaywall","https://unpaywall.org","按 DOI 查找合法的免费全文版本"],
  ["DOAJ","https://doaj.org","开放获取期刊目录"],
  ["Connected Papers","https://www.connectedpapers.com","以一篇论文为种子生成相似论文图"],
  ["Litmaps","https://www.litmaps.com","文献引用地图与追踪"],
  ["ResearchRabbit","https://www.researchrabbit.ai","文献发现与合集"],
  ["Hugging Face Papers","https://huggingface.co/papers","每日热门 AI 论文"],
  ["Zotero","https://www.zotero.org","免费的文献管理软件"]]}
];
function viewSources(){
  $("#view").innerHTML=`
  <div class="toolbar"><div><h1 class="h1">学术资源</h1><p class="sub">常用的学术数据库与工具。标有“已接入”的可以直接在本站检索；其余作为外部链接，在新标签页打开。</p></div></div>
  ${DIRECTORY.map(d=>`<section class="dir-sec"><h2>${d.g}</h2><div class="dir-grid">${d.items.map(([n,u,desc,k])=>`
    <a class="dir-card" href="${esc(u)}" target="_blank" rel="noopener"><b>${esc(n)}</b>${k?`<span class="tag on">已接入</span>`:""}<small>${esc(desc)}</small><span class="host mono">${esc(new URL(u).host.replace(/^www\./,""))}</span></a>`).join("")}</div></section>`).join("")}
  <p class="hint">需要机构订阅的数据库（如知网、IEEE），通过学校图书馆入口或校园网访问即可下载全文。</p>`;
}
function notFound(){$("#view").innerHTML=`<div class="empty"><h4>找不到这篇论文</h4><p>链接可能已失效，或这篇论文已被移出知识库。</p><a class="btn primary" href="#/search">返回检索</a></div>`;}

/* ================= 路由 ================= */
function route(){
  const parts=(location.hash||"#/search").slice(2).split("/");const v=parts[0]||"search";const arg=parts[1]!==undefined?decodeURIComponent(parts[1]):undefined;
  $("#seltool").classList.remove("on"); if(sim&&v!=="graph"){sim.stop();G.node=null;}
  document.querySelectorAll("#nav a,.side-set").forEach(a=>a.setAttribute("aria-current",a.dataset.v===v?"page":"false"));
  if(v==="search") viewSearch(arg);
  else if(v==="shelf") viewShelf();
  else if(v==="read") viewRead(arg||curPaper||"transformer");
  else if(v==="lineage") viewLineage(arg||"transformer");
  else if(v==="graph") viewGraph();
  else if(v==="notes") viewNotes();
  else if(v==="settings") viewSettings();
  else if(v==="sources") viewSources();
  else notFound();
  if(v!=="read") scrollTo(0,0);
}
addEventListener("hashchange",route);
$("#topq").onsubmit=e=>{e.preventDefault();const q=$("#topq-in").value;$("#topq-in").blur();location.hash="#/search/"+encodeURIComponent(q);};
addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("#topq-in").focus();$("#topq-in").select();}
  if(e.key==="Escape"){$("#seltool").classList.remove("on");const rn=$("#rnotes");if(rn)rn.classList.remove("open");}});
$("#swatches").innerHTML=THEMES.map(t=>`<button class="sw" data-theme-pick="${t.id}" role="radio" aria-checked="${SET.theme===t.id}" aria-label="${t.name}主题" title="${t.name}" style="--a:${t.sw[0]};--b:${t.sw[1]}"></button>`).join("");
$("#swatches").onclick=e=>{const b=e.target.closest("[data-theme-pick]");if(b)applyTheme(b.dataset.themePick);};
applyTheme(SET.theme); counts(); route();
})();
