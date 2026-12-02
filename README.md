# 文脉 · 论文知识库（cremereading）

在一个地方完成论文的**检索、导入、阅读、笔记、AI 解惑、知识脉络和关系网**。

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
| 检索 | 可搜本地知识库，也可在线检索 5 个学术数据库，结果一键导入书架 |
| 资源 | 30 多个学术网站导航：综合检索、中文库、预印本、学科专库、开放获取工具 |
| 书架 | 专题分组、阅读状态、进度；可按 DOI、arXiv 号或 OpenAlex ID 导入，也可拖入本地 PDF |
| 阅览 | PDF.js 渲染，支持划词高亮、写笔记、向 AI 提问 |
| AI 助读 | 已读入论文标题、摘要、正文和上下游信息；有快捷问题，回答可存为笔记 |
| 脉络 | 以一篇论文为中心，按代际排列：祖辈、父辈、本文、子代、孙代；可从 OpenAlex 在线展开 |
| 关系网 | 力导向图，节点大小可选核心度（PageRank）、引用数或与书架的关联度；可按年份横向排布 |
| 推荐 | 根据书架计算关联度（共被引 + 文献耦合），推荐你还没收藏的关键文献 |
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

## 文件结构

```
index.html            页面外壳
assets/app.css        样式与四套主题（全部是 CSS 变量）
assets/app.js         全部逻辑：路由、检索、阅读、AI、脉络、关系网、设置
assets/vendor/        d3 7.9.0、PDF.js 3.11.174（已放入仓库，不依赖海外 CDN）
worker/proxy.js       可选代理
DESIGN.md             设计规范
```

## 已知限制与下一步

- 示例库是 Transformer 一脉的 19 篇论文，正文是示意改写。这些论文和 OpenAlex 导入的论文还没有互相关联。
- 跨设备同步：计划通过 GitHub Gist 或 WebDAV 同步笔记和书架。
- PDF 高亮目前锚定在文本层，跨行的长句可能无法高亮（笔记仍会保存）。
- 网页字体来自 Google Fonts，国内访问可能较慢，会自动回退到系统字体（苹方、微软雅黑）。
