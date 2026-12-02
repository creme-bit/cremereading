/* creading 示例数据：经济学经典文献谱系
 * 引用数为近似值；引用关系为示意，用于演示脉络与关系网，不代表完整参考文献。
 * 导入真实论文后，引用关系来自 OpenAlex。
 */
window.CREADING_SEED = {
papers: [
 {id:"coase1937",doi:"10.1111/j.1468-0335.1937.tb00002.x",year:1937,venue:"Economica",title:"The Nature of the Firm",authors:"Ronald H. Coase",cites:62000,tags:["企业理论","制度经济学"],refs:[],sum:"追问企业为什么存在：使用价格机制有成本，当企业内部组织交易的成本低于市场交易成本时，企业就会出现并扩张。交易成本经济学由此开端。"},
 {id:"coase1960",doi:"10.1086/466560",year:1960,venue:"Journal of Law and Economics",title:"The Problem of Social Cost",authors:"Ronald H. Coase",cites:46000,tags:["法经济学","制度经济学"],refs:["coase1937"],sum:"外部性问题的关键是交易成本：若交易成本为零，无论产权如何初始界定，谈判都能达到有效率的结果（科斯定理）；现实中交易成本为正，法律安排因此重要。"},
 {id:"solow1956",doi:"10.2307/1884513",year:1956,venue:"Quarterly Journal of Economics",title:"A Contribution to the Theory of Economic Growth",authors:"Robert M. Solow",cites:41000,tags:["增长理论","宏观经济学"],refs:[],sum:"用资本与劳动可替代的新古典生产函数刻画增长：长期人均增长来自外生的技术进步，资本积累只决定水平而非增速。"},
 {id:"akerlof1970",doi:"10.2307/1879431",arxiv:null,year:1970,venue:"Quarterly Journal of Economics",title:"The Market for \"Lemons\": Quality Uncertainty and the Market Mechanism",authors:"George A. Akerlof",cites:42000,tags:["信息经济学","微观理论"],refs:[],sum:"当卖方比买方更了解质量时，价格只能反映平均质量，高质量卖家退出，市场可能萎缩甚至消失——逆向选择的经典模型。"},
 {id:"alchian1972",year:1972,venue:"American Economic Review",title:"Production, Information Costs, and Economic Organization",authors:"Armen A. Alchian, Harold Demsetz",cites:21000,tags:["企业理论"],refs:["coase1937"],sum:"团队生产中个人贡献难以度量，需要专门的监督者；拥有剩余索取权的监督者构成了古典企业。"},
 {id:"spence1973",doi:"10.2307/1882010",year:1973,venue:"Quarterly Journal of Economics",title:"Job Market Signaling",authors:"Michael Spence",cites:20000,tags:["信息经济学","劳动经济学"],refs:["akerlof1970"],sum:"雇主看不到能力，高能力者通过成本较低的教育来发出信号；即使教育不提高生产率，也可能形成分离均衡。"},
 {id:"jensen1976",doi:"10.1016/0304-405X(76)90026-X",year:1976,venue:"Journal of Financial Economics",title:"Theory of the Firm: Managerial Behavior, Agency Costs and Ownership Structure",authors:"Michael C. Jensen, William H. Meckling",cites:130000,tags:["公司金融","企业理论"],refs:["coase1937","alchian1972"],sum:"把企业看作契约的联结，所有权与经营权分离带来代理成本；资本结构和所有权结构是降低代理成本的安排。"},
 {id:"rothschild1976",year:1976,venue:"Quarterly Journal of Economics",title:"Equilibrium in Competitive Insurance Markets: An Essay on the Economics of Imperfect Information",authors:"Michael Rothschild, Joseph E. Stiglitz",cites:11000,tags:["信息经济学","微观理论"],refs:["akerlof1970","spence1973"],sum:"保险公司用不同的保单组合进行筛选，让不同风险类型自我选择；混同均衡不存在，分离均衡也可能不存在。"},
 {id:"klein1978",year:1978,venue:"Journal of Law and Economics",title:"Vertical Integration, Appropriable Rents, and the Competitive Contracting Process",authors:"Benjamin Klein, Robert G. Crawford, Armen A. Alchian",cites:11000,tags:["企业理论","产业组织"],refs:["coase1937","alchian1972"],sum:"专用性资产产生可被占用的准租金，事后敲竹杠的风险促使交易双方选择纵向一体化。"},
 {id:"kahneman1979",doi:"10.2307/1914185",year:1979,venue:"Econometrica",title:"Prospect Theory: An Analysis of Decision under Risk",authors:"Daniel Kahneman, Amos Tversky",cites:85000,tags:["行为经济学"],refs:[],sum:"人们以参照点评价得失、对损失更敏感并扭曲概率权重；前景理论系统地解释了期望效用理论无法解释的选择。"},
 {id:"williamson1979",doi:"10.1086/466942",year:1979,venue:"Journal of Law and Economics",title:"Transaction-Cost Economics: The Governance of Contractual Relations",authors:"Oliver E. Williamson",cites:20000,tags:["制度经济学","企业理论"],refs:["coase1937","coase1960","klein1978"],sum:"按资产专用性、不确定性和交易频率匹配治理结构：市场、混合形式或一体化，交易成本经济学的系统化表述。"},
 {id:"holmstrom1979",doi:"10.2307/3003320",year:1979,venue:"Bell Journal of Economics",title:"Moral Hazard and Observability",authors:"Bengt Holmström",cites:12000,tags:["契约理论","信息经济学"],refs:["jensen1976"],sum:"充分统计量原则：只要某个信号能提供关于努力的额外信息，就应写入激励合同。"},
 {id:"stiglitz1981",year:1981,venue:"American Economic Review",title:"Credit Rationing in Markets with Imperfect Information",authors:"Joseph E. Stiglitz, Andrew Weiss",cites:26000,tags:["信息经济学","金融经济学"],refs:["akerlof1970","rothschild1976"],sum:"提高利率会吸引高风险借款人并改变其行为，银行收益可能下降，因此均衡中会出现信贷配给。"},
 {id:"myers1984",doi:"10.1016/0304-405X(84)90023-0",year:1984,venue:"Journal of Financial Economics",title:"Corporate Financing and Investment Decisions When Firms Have Information That Investors Do Not Have",authors:"Stewart C. Myers, Nicholas S. Majluf",cites:52000,tags:["公司金融","信息经济学"],refs:["akerlof1970","jensen1976"],sum:"管理层掌握私人信息时，发行股票会被视为坏消息，企业偏好内部资金，其次债务，最后股权——融资优序理论。"},
 {id:"thaler1985",doi:"10.1287/mksc.4.3.199",year:1985,venue:"Marketing Science",title:"Mental Accounting and Consumer Choice",authors:"Richard H. Thaler",cites:10000,tags:["行为经济学"],refs:["kahneman1979"],sum:"人们把钱分进不同的心理账户并分别评估得失，这解释了许多违背可替代性的消费行为。"},
 {id:"grossman1986",doi:"10.1086/261404",year:1986,venue:"Journal of Political Economy",title:"The Costs and Benefits of Ownership: A Theory of Vertical and Lateral Integration",authors:"Sanford J. Grossman, Oliver D. Hart",cites:16000,tags:["契约理论","企业理论"],refs:["coase1937","alchian1972","klein1978","williamson1979"],sum:"合同不完全时，所有权就是对剩余控制权的拥有；一体化把控制权给一方，提高其投资激励的同时削弱另一方——不完全契约理论的奠基之作。"},
 {id:"romer1990",doi:"10.1086/261725",year:1990,venue:"Journal of Political Economy",title:"Endogenous Technological Change",authors:"Paul M. Romer",cites:42000,tags:["增长理论","宏观经济学"],refs:["solow1956"],sum:"技术是非竞争性的知识，由追求利润的研发投入产生，增长因此内生；研究部门的人力资本规模决定增长率。"},
 {id:"hart1990",doi:"10.1086/261729",year:1990,venue:"Journal of Political Economy",title:"Property Rights and the Nature of the Firm",authors:"Oliver Hart, John Moore",cites:10000,tags:["契约理论","企业理论"],refs:["grossman1986","williamson1979","coase1937"],sum:"把产权理论推广到多资产、多主体：资产应归最需要它进行专用性投资的一方，互补资产应共同所有。"},
 {id:"angrist1991",doi:"10.2307/2937954",year:1991,venue:"Quarterly Journal of Economics",title:"Does Compulsory School Attendance Affect Schooling and Earnings?",authors:"Joshua D. Angrist, Alan B. Krueger",cites:6500,tags:["劳动经济学","计量经济学"],refs:["spence1973"],sum:"用出生季度造成的义务教育年限差异作为工具变量，估计教育对收入的因果回报。"},
 {id:"holmstrom1991",doi:"10.1093/jleo/7.special_issue.24",year:1991,venue:"Journal of Law, Economics, & Organization",title:"Multitask Principal–Agent Analyses: Incentive Contracts, Asset Ownership, and Job Design",authors:"Bengt Holmström, Paul Milgrom",cites:10000,tags:["契约理论","企业理论"],refs:["holmstrom1979","grossman1986"],sum:"代理人有多项任务而只有部分可度量时，强激励会扭曲努力分配；低强度激励、资产所有权与工作设计是互补工具。"},
 {id:"aghion1992",year:1992,venue:"Review of Economic Studies",title:"An Incomplete Contracts Approach to Financial Contracting",authors:"Philippe Aghion, Patrick Bolton",cites:4300,tags:["契约理论","公司金融"],refs:["grossman1986","hart1990","jensen1976","myers1984"],sum:"融资合同的核心是控制权在企业家与投资者之间的状态依存分配，为债务与可转换证券提供了控制权解释。"},
 {id:"mrw1992",doi:"10.2307/2118477",year:1992,venue:"Quarterly Journal of Economics",title:"A Contribution to the Empirics of Economic Growth",authors:"N. Gregory Mankiw, David Romer, David N. Weil",cites:26000,tags:["增长理论","宏观经济学"],refs:["solow1956","romer1990"],sum:"加入人力资本的索洛模型能解释大部分跨国收入差异，并预测条件收敛。"},
 {id:"card1994",year:1994,venue:"American Economic Review",title:"Minimum Wages and Employment: A Case Study of the Fast-Food Industry in New Jersey and Pennsylvania",authors:"David Card, Alan B. Krueger",cites:8500,tags:["劳动经济学","计量经济学"],refs:[],sum:"以新泽西提高最低工资、宾夕法尼亚未变为对照做双重差分，未发现就业下降——自然实验方法的代表作。"},
 {id:"imbens1994",doi:"10.2307/2951620",year:1994,venue:"Econometrica",title:"Identification and Estimation of Local Average Treatment Effects",authors:"Guido W. Imbens, Joshua D. Angrist",cites:9000,tags:["计量经济学"],refs:["angrist1991"],sum:"在异质处理效应下，工具变量估计的是“顺从者”的局部平均处理效应（LATE），给出了清晰的识别条件。"},
 {id:"hss1997",year:1997,venue:"Quarterly Journal of Economics",title:"The Proper Scope of Government: Theory and an Application to Prisons",authors:"Oliver Hart, Andrei Shleifer, Robert W. Vishny",cites:3600,tags:["契约理论","公共经济学"],refs:["hart1990","holmstrom1991"],sum:"私人承包商有降低成本的强激励，也会牺牲难以写进合同的质量；何时由政府自己提供服务取决于这一权衡。"},
 {id:"ajr2001",doi:"10.1257/aer.91.5.1369",year:2001,venue:"American Economic Review",title:"The Colonial Origins of Comparative Development: An Empirical Investigation",authors:"Daron Acemoglu, Simon Johnson, James A. Robinson",cites:21000,tags:["发展经济学","制度经济学"],refs:["mrw1992","imbens1994"],sum:"以殖民者死亡率作为制度的工具变量，发现制度对长期收入水平有巨大因果影响。"},
 {id:"baker2002",year:2002,venue:"Quarterly Journal of Economics",title:"Relational Contracts and the Theory of the Firm",authors:"George Baker, Robert Gibbons, Kevin J. Murphy",cites:3200,tags:["契约理论","企业理论"],refs:["hart1990","holmstrom1991","williamson1979","klein1978"],sum:"在重复互动中，无法由法院执行的关系型契约可以自我维持；所有权结构影响违约诱惑，从而决定一体化的边界。"}
],
/* 学者信息（用于人物关系网） */
scholars: {
 "Ronald H. Coase":{nobel:1991},"George A. Akerlof":{nobel:2001},"Michael Spence":{nobel:2001},"Joseph E. Stiglitz":{nobel:2001},
 "Oliver Hart":{nobel:2016},"Oliver D. Hart":{nobel:2016,alias:"Oliver Hart"},"Bengt Holmström":{nobel:2016},"Oliver E. Williamson":{nobel:2009},
 "Daniel Kahneman":{nobel:2002},"Richard H. Thaler":{nobel:2017},"Robert M. Solow":{nobel:1987},"Paul M. Romer":{nobel:2018},
 "Daron Acemoglu":{nobel:2024},"Simon Johnson":{nobel:2024},"James A. Robinson":{nobel:2024},
 "David Card":{nobel:2021},"Joshua D. Angrist":{nobel:2021},"Guido W. Imbens":{nobel:2021},"Paul Milgrom":{nobel:2020}
},
/* 阅读器示例正文：示意改写，非原文 */
body: {
 akerlof1970:{outline:[["s1","1 Introduction"],["s2","2 The Model with Automobiles"],["s21","2.1 Asymmetric information",1],["s22","2.2 A numerical illustration",1],["s3","3 Examples and Applications"],["s4","4 Counteracting Institutions"],["s5","5 Conclusion"]],html:`
 <p class="abs"><b>Abstract.</b> This paper studies markets in which buyers judge quality by market-wide averages while sellers know the quality of what they sell. Under this asymmetry, poor-quality goods can push good-quality goods out of the market, and in extreme cases the market for a good may not exist at all. The same logic helps explain features of insurance, employment, credit in developing economies, and the value of institutions that certify quality.</p>
 <h2 id="s1">1 Introduction</h2>
 <p>Many markets sell goods whose quality varies and is hard for buyers to observe. The used-car market is the clearest case: an owner who has driven a car for months knows far more about it than any prospective buyer. Because buyers cannot tell good cars from bad ones, both must sell at the same price.</p>
 <p>This creates an incentive problem that ordinary supply-and-demand analysis misses. <span class="key">Sellers of high-quality goods receive only the average price, so they have less reason to sell, and the average quality offered falls.</span></p>
 <h2 id="s2">2 The Model with Automobiles</h2>
 <h3 id="s21">2.1 Asymmetric information</h3>
 <p>Suppose there are new and used cars, and each may be good or bad — a "lemon". A buyer of a new car learns its type only after owning it for a while. At that point the owner has better information than any outsider, yet a good used car and a lemon must still trade at one price, since buyers cannot distinguish them.</p>
 <p>The consequence resembles Gresham's law: bad cars tend to drive out the good. The difference is that here the buyer cannot tell the two apart, whereas in the classic monetary case both parties can.</p>
 <h3 id="s22">2.2 A numerical illustration</h3>
 <p>Let quality q be spread evenly between 0 and 2 among sellers, and let buyers value a car of quality q somewhat more than sellers do. If buyers expect the average quality of cars on offer to be μ, the most they will pay is about μ.</p>
 <div class="eq">price p ⇒ only cars with q ≤ p are offered ⇒ average quality μ = p / 2 &lt; p</div>
 <p>At any price, the cars actually offered are worth less than that price on average, so buyers lower their offer, which drives more good cars out. In this example no trade takes place at all, even though every trade would benefit both sides.</p>
 <h2 id="s3">3 Examples and Applications</h2>
 <p><b>Insurance.</b> As the price of insurance rises, the people who still buy it are those who expect to need it most, so older applicants may find coverage unavailable at any price.</p>
 <p><b>Employment.</b> When employers cannot judge individual productivity, they may rely on visible group characteristics, and good workers from a group can be treated as if they were average.</p>
 <p><b>Credit in developing economies.</b> Lenders who know their borrowers well can earn high returns, while outsiders face severe adverse selection, which helps explain very high local interest rates.</p>
 <h2 id="s4">4 Counteracting Institutions</h2>
 <p>Many institutions arise to reduce quality uncertainty. Guarantees shift risk back to the seller; brand names let buyers punish poor quality by not returning; chains offer predictable standards to travellers; licensing and diplomas certify minimum competence.</p>
 <h2 id="s5">5 Conclusion</h2>
 <p>Where quality is uncertain and information is asymmetric, the market mechanism can fail. The cost of dishonesty is not only the loss to the cheated buyer but also the honest trade that never happens.</p>
 <p class="note-pdf">原型说明：以上为示例改写段落，用于展示排版、划词翻译与批注交互。导入真实论文后，此处由 PDF.js 渲染你的 PDF。</p>`}
},
notes: [
 {id:"n1",paper:"akerlof1970",quote:"Sellers of high-quality goods receive only the average price, so they have less reason to sell, and the average quality offered falls.",text:"逆向选择的核心机制：价格按平均质量定，好货退出 → 平均质量继续下降。",tag:"核心论点",d:-9},
 {id:"n2",paper:"akerlof1970",quote:"bad cars tend to drive out the good",text:"和格雷欣法则的区别：这里买方分辨不了，而劣币驱逐良币中双方都分辨得了。",tag:"概念辨析",d:-8},
 {id:"n3",paper:"akerlof1970",quote:"Guarantees shift risk back to the seller",text:"保证、品牌、连锁、执照——都是降低信息不对称的制度。可对照 Spence 的信号理论。",tag:"关联",d:-6},
 {id:"n4",paper:"grossman1986",quote:null,text:"GH 的关键：所有权 = 剩余控制权。与 Williamson 的区别在于不完全契约是被形式化的。待整理成对比表。",tag:"待办",d:-4},
 {id:"n5",paper:"spence1973",quote:null,text:"信号 vs 筛选：Spence 是知情方先行动，Rothschild-Stiglitz 是不知情方设计菜单。",tag:"概念辨析",d:-2}
],
shelf: {akerlof1970:{st:"reading",pg:58,dl:true,cols:["c1","c3"]},grossman1986:{st:"reading",pg:30,dl:true,cols:["c2"]},spence1973:{st:"done",pg:100,dl:true,cols:["c1"]},rothschild1976:{st:"todo",pg:0,dl:false,cols:["c1"]},hart1990:{st:"todo",pg:0,dl:true,cols:["c2"]},coase1937:{st:"done",pg:100,dl:true,cols:["c2"]},williamson1979:{st:"done",pg:100,dl:false,cols:["c2"]},holmstrom1991:{st:"reading",pg:45,dl:true,cols:["c2","c3"]},ajr2001:{st:"todo",pg:0,dl:false,cols:["c3"]},kahneman1979:{st:"done",pg:100,dl:true,cols:[]},card1994:{st:"todo",pg:0,dl:false,cols:["c3"]}},
cols: [{id:"c1",name:"信息经济学"},{id:"c2",name:"企业与契约理论"},{id:"c3",name:"组会待讲"}],
ideas: [
 {id:"i1",type:"idea",title:"二手房市场的柠檬问题？",body:"中介平台的“验真”和“保真承诺”是否就是 Akerlof 说的 counteracting institutions？\n\n- 可以找房产平台的数据看看引入验真后成交价离散度的变化\n- 对照 Spence：卖家主动提供房检报告算信号吗？",papers:["akerlof1970","spence1973"],tags:["选题"],d:-5},
 {id:"i2",type:"draft",title:"读书报告：从科斯到不完全契约",body:"## 一、问题的提出\n\n科斯（1937）问企业为什么存在……\n\n## 二、交易成本学派\n\nWilliamson 把资产专用性放在中心……\n\n## 三、产权学派\n\nGrossman-Hart（1986）用剩余控制权定义所有权……",papers:["coase1937","williamson1979","grossman1986","hart1990"],tags:["组会"],d:-3}
]
};
