# creading · 论文知识库

面向论文阅读与研究的知识库（默认经济学，可通过引导切换到任意学科）：检索、导入、阅读、划词翻译、笔记、AI 解惑与评分、知识脉络、论文/学者/学科关系网，以及自己的写作空间。

- 纯静态网站：HTML + CSS + 原生 JS，不需要构建，可直接托管在 GitHub Pages。
- 数据都在你自己的浏览器里：书架和笔记存在 localStorage，PDF 存在 IndexedDB。
- 需要联网的部分：
  - **学术数据库**：OpenAlex（默认，需免费 Key）、Crossref、Semantic Scholar、Europe PMC、arXiv（需代理）
  - **AI 助读**：OpenAI 兼容接口，默认 DeepSeek `deepseek-flash`

## 数据源

| 数据源 | 需要 Key | 网页能否直连 | 说明 |
|---|---|---|---|
| OpenAlex | 需要（免费） | 能 | 默认来源，2 亿余篇，带引用关系，脉络和关系网都靠它 |
| Crossref | 不需要 | 能 | OpenAlex 失败时自动改用它 |
| Semantic Scholar | 不需要 | 应该可以，被拦截时走代理 | 计算机与生物医学强，带 TLDR |
| Europe PMC | 不需要 | 能 | 生命科学与医学 |
| arXiv | 不需要 | **不能**（不允许跨域） | 必须部署代理 |

从非 OpenAlex 来源导入有 DOI 或 arXiv 号的论文时，会自动用 OpenAlex 补全引用关系，让它能出现在脉络和关系网里。
另有「资源」页，收录 Google 学术、百度学术、知网、万方、PubMed、IEEE 等 30 多个常用网站。每篇论文也都有「去其他库查找」的链接。

在线地址（开启 Pages 后）：https://creme-bit.github.io/cremereading/

## 功能

| 模块 | 说明 |
|---|---|
| 阅览 | 首页是**阅览台**：继续阅读、想看、自由探索（沿引用网络随机遇见）、AI 推荐（挑下一篇 + 探索方向）。打开的论文以**标签页**形式显示，可关闭。PDF.js 渲染；划词即可**翻译**（词语给出经济学释义）、高亮、写笔记、问 AI；左侧有 **AI 重要性评分**；右侧可写**想法** |
| 写作 | 独立栏目：想法、文稿（Markdown，自动保存，可关联论文、AI 点评），以及导入自己写的文章 |
| 检索 | 可搜本地知识库，也可在线检索 5 个学术数据库，结果一键导入书架 |
| 资源 | 30 多个学术网站导航：综合检索、中文库、预印本、学科专库、开放获取工具 |
| 书架 | 书堆视图（每个专题一摞书，书名横排；书越长越重要，书脊颜色表示学科，底部细线表示进度）和表格视图；统计卡、年代分布、阅读活动热力图；专题可新建、重命名、删除；可批量 AI 评分 |
| AI 助读 | 已读入论文标题、摘要、正文和上下游信息；有快捷问题，回答可存为笔记 |
| 脉络 | 按代际排列：祖辈、父辈、本文、子代、孙代。**双击节点**或用顶部的「切换中心」搜索框切换中心论文，并保留最近的中心记录 |
| 关系网 | 三种视图：**论文**、**学者**、**学科**。论文网分三级**视野**：我的书架 → 加上引用邻居 → 再加上学科被引最多的 100 篇经典（来自 OpenAlex，按 DOI 与本地论文合并）。书架里的论文醒目显示，外围文献淡化；可**按学科聚拢** |
| 引导 | 新用户先回答几个问题，AI 归纳学科与子方向，再用 OpenAlex 找各方向的高被引论文生成入门书架；设置中可随时重新设定 |
| 推荐 | 根据书架计算关联度（共被引 + 文献耦合），推荐你还没收藏的关键文献 |
| 笔记 | 先按文章归档，再按标签筛选，可导出 Markdown |
| 布局 | 左侧导航、阅读器两侧栏、详情栏都能收起，并可拖动边缘调整宽度，设置会被记住（⌘/Ctrl + \\ 收起导航） |
| 主题 | 四套配色：图书馆、冰川、胭脂、夜读 |

## 部署到 GitHub Pages

仓库已包含全部文件。到 **Settings → Pages** 中把 Source 设为 `Deploy from a branch`，分支选 `main`，目录选 `/ (root)`。约一分钟后即可访问。

## 配置 Key（在网站的「设置」页填写）

> ⚠️ **不要把任何 Key 写进代码或提交到仓库**，这个仓库是公开的。Key 只填在网站的设置页里，只保存在你当前设备的浏览器中。

1. **OpenAlex**：从 2026 年 2 月起需要 API Key（免费）。到 https://openalex.org/settings/api 注册并复制。
2. **DeepSeek**：到 https://platform.deepseek.com 创建 API Key。默认模型是 `deepseek-flash`，速度快、价格低。也可以点「获取模型列表并测试」从列表里选。旧模型名 `deepseek-chat` 已经停用。
3. 也可以选择通义千问（DashScope 兼容模式），或任何 OpenAI 兼容的接口。

## 可选：Cloudflare Worker 代理

以下两种情况建议使用代理：

- 浏览器提示跨域（CORS）错误，无法直连 AI 接口；
- 你不想在浏览器里保存 Key（例如要把网站给别人用）。

部署步骤：

1. 登录 Cloudflare → Workers & Pages → Create → Worker，把 `worker/proxy.js` 的内容粘贴进去并部署。
2. 在 Worker 的 Settings → Variables 中添加：
   - `AI_KEY`（Secret）：DeepSeek Key
   - `OPENALEX_KEY`（Secret）：OpenAlex Key
   - `ALLOWED_ORIGINS`：`https://creme-bit.github.io`
   - `S2_KEY`（Secret，可选）：Semantic Scholar Key
3. 在网站设置页的「代理地址」里填写 Worker 的网址。

代理只接受 `ALLOWED_ORIGINS` 中列出的网站发来的请求，避免额度被别人盗用。

## 本地 PDF 存在哪里

导入的 PDF 保存在**浏览器的 IndexedDB**（浏览器内置的本地数据库）里，只在当前设备的当前浏览器中，不会上传到任何服务器或 GitHub。可以在「设置 → 本地 PDF」查看占用空间，也可以导出或删除。清除浏览器的网站数据会删掉它们，请保留原文件。

## 文件结构

```
index.html            页面外壳
assets/app.css        样式与四套主题（全部是 CSS 变量）
assets/data.js        经济学示例数据（引用数为近似值，引用关系为示意）
assets/core.js        存储、数据源、分析（PageRank、关联度）、AI 评分与翻译
assets/views.js       各页面与路由
assets/vendor/        d3 7.9.0、PDF.js 3.11.174（已放入仓库，不依赖海外 CDN）
worker/proxy.js       可选代理
DESIGN.md             设计规范
```

## 已知限制与下一步

- 示例库是 27 篇经济学经典（信息经济学、企业与契约理论、行为、增长、计量）。引用关系为示意，正文是改写示例。
- 跨设备同步：计划通过 GitHub Gist 或 WebDAV 同步笔记和书架。
- PDF 高亮目前锚定在文本层，跨行的长句可能无法高亮（笔记仍会保存）。
- 网页字体来自 Google Fonts，国内访问可能较慢，会自动回退到系统字体（苹方、微软雅黑）。
