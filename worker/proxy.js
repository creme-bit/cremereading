/**
 * creading · 代理（Cloudflare Worker）
 *
 * 作用：
 *   1. 解决浏览器直连 AI 接口时可能遇到的跨域（CORS）拦截；
 *   2. 把 API Key 存在 Worker 的加密变量里，网页和 GitHub 仓库里都不出现 Key。
 *
 * 路由：
 *   /ai/*        → AI_BASE（默认 https://api.deepseek.com），自动附加 AI_KEY
 *   /openalex/*  → https://api.openalex.org，自动附加 OPENALEX_KEY
 *   /arxiv/*     → https://export.arxiv.org（arXiv 不允许网页直连，必须走代理）
 *   /crossref/*  → https://api.crossref.org
 *   /s2/*        → https://api.semanticscholar.org（可选 S2_KEY）
 *   /epmc/*      → https://www.ebi.ac.uk
 *   /arxivhtml/* → https://arxiv.org/html/（arXiv 官方网页版）
 *   /ar5iv/*     → https://ar5iv.labs.arxiv.org/html/（较早论文的网页版）
 *   /mineru/*    → https://mineru.net/api/v4/*（MinerU 论文解析；可在 MINERU_TOKEN 中存 Token）
 *   /mineru-put?url=… / /mineru-file?url=… → MinerU 的上传地址与结果下载（仅限其存储域名）
 *   /pdf?url=…   → 读取开放获取 PDF（让“在线阅读”能划词翻译），仅限 https，最大 60MB；
 *                  给的是论文页面时，按 citation_pdf_url 标签找到 PDF
 *
 * 需要在 Worker 的 Settings → Variables 中设置：
 *   AI_KEY           （Secret）DeepSeek 或其他 OpenAI 兼容服务的 Key
 *   OPENALEX_KEY     （Secret）OpenAlex API Key
 *   ALLOWED_ORIGINS  （文本）允许调用的网站，逗号分隔，例如
 *                    https://creme-bit.github.io
 *   AI_BASE          （文本，可选）默认 https://api.deepseek.com
 *   S2_KEY           （Secret，可选）Semantic Scholar API Key，可提高额度
 *   MINERU_TOKEN     （Secret，可选）MinerU API Token
 *
 * 只允许 ALLOWED_ORIGINS 中的网站调用，防止别人盗用你的额度。
 */
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
    const okOrigin = allowed.includes(origin);
    const cors = {
      "Access-Control-Allow-Origin": okOrigin ? origin : "null",
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Expose-Headers": "Retry-After, X-RateLimit-Remaining",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
    };
    if (request.method === "OPTIONS") return new Response(null, { status: okOrigin ? 204 : 403, headers: cors });
    if (!okOrigin) return new Response("Origin not allowed", { status: 403, headers: cors });

    const url = new URL(request.url);
    let target, headers = new Headers();
    headers.set("Content-Type", request.headers.get("Content-Type") || "application/json");

    const MINERU_HOST = /(^|\.)(mineru\.net|openxlab\.org\.cn|aliyuncs\.com)$/i;
    if (url.pathname === "/mineru-put" || url.pathname === "/mineru-file") {
      let u; try { u = new URL(url.searchParams.get("url") || ""); } catch (e) { return new Response("Bad url", { status: 400, headers: cors }); }
      if (u.protocol !== "https:" || !MINERU_HOST.test(u.hostname)) return new Response("Host not allowed", { status: 403, headers: cors });
      const up = url.pathname === "/mineru-put"
        ? await fetch(u, { method: "PUT", body: await request.arrayBuffer() })
        : await fetch(u);
      const out = new Headers(cors); if (up.headers.get("content-type")) out.set("Content-Type", up.headers.get("content-type"));
      return new Response(up.body, { status: up.status, headers: out });
    }
    if (url.pathname.startsWith("/mineru/")) {
      const t = new URL("https://mineru.net/api/v4/" + url.pathname.slice(8) + url.search);
      const h = new Headers({ "Content-Type": request.headers.get("Content-Type") || "application/json" });
      const auth = request.headers.get("Authorization") || (env.MINERU_TOKEN ? "Bearer " + env.MINERU_TOKEN : "");
      if (auth) h.set("Authorization", auth);
      const up = await fetch(t, { method: request.method, headers: h, body: request.method === "POST" ? request.body : undefined });
      const out = new Headers(cors); out.set("Content-Type", "application/json");
      return new Response(up.body, { status: up.status, headers: out });
    }
    if (url.pathname.startsWith("/arxivhtml/") || url.pathname.startsWith("/ar5iv/")) {
      const id = url.pathname.split("/").slice(2).join("/");
      if (!/^[\w.\-\/]+$/.test(id)) return new Response("Bad id", { status: 400, headers: cors });
      const t = url.pathname.startsWith("/ar5iv/") ? "https://ar5iv.labs.arxiv.org/html/" + id : "https://arxiv.org/html/" + id;
      const up = await fetch(t, { headers: { "User-Agent": "creading-proxy" }, redirect: "follow" });
      const out = new Headers(cors); out.set("Content-Type", "text/html; charset=utf-8");
      return new Response(up.body, { status: up.status, headers: out });
    }
    if (url.pathname === "/pdf") {
      const src = url.searchParams.get("url") || "";
      let u; try { u = new URL(src); } catch (e) { return new Response("Bad url", { status: 400, headers: cors }); }
      if (u.protocol !== "https:") return new Response("Only https", { status: 400, headers: cors });
      const get = t => fetch(t, { redirect: "follow", headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        "Accept": "application/pdf,text/html;q=0.9,*/*;q=0.8", "Accept-Language": "en-US,en;q=0.9" } });
      let up = await get(u);
      let ct = up.headers.get("content-type") || "";
      // 出版社/仓储的论文页面：按学术网页通行的 citation_pdf_url 标签找到真正的 PDF
      if (up.ok && /html/i.test(ct)) {
        const html = (await up.text()).slice(0, 2000000);
        const m = html.match(/<meta[^>]+name=["']citation_pdf_url["'][^>]*content=["']([^"']+)["']/i)
               || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]*name=["']citation_pdf_url["']/i);
        if (!m) return new Response("Not a PDF", { status: 415, headers: cors });
        let nu; try { nu = new URL(m[1].replace(/&amp;/g, "&"), up.url); } catch (e) { return new Response("Bad link", { status: 415, headers: cors }); }
        if (nu.protocol !== "https:") return new Response("Only https", { status: 400, headers: cors });
        up = await get(nu); ct = up.headers.get("content-type") || "";
      }
      const len = +(up.headers.get("content-length") || 0);
      if (len > 60 * 1024 * 1024) return new Response("Too large", { status: 413, headers: cors });
      if (!up.ok || !/pdf|octet-stream/i.test(ct)) return new Response("Not a PDF", { status: 415, headers: cors });
      return new Response(up.body, { status: 200, headers: { ...cors, "Content-Type": "application/pdf" } });
    }
    if (url.pathname.startsWith("/ai/")) {
      const base = (env.AI_BASE || "https://api.deepseek.com").replace(/\/$/, "");
      target = new URL(base + url.pathname.slice(3) + url.search);
      // Worker 里存了 AI_KEY 就用它；没存就转发网页带来的 Key
      if (env.AI_KEY) headers.set("Authorization", "Bearer " + env.AI_KEY);
      else if (request.headers.get("Authorization")) headers.set("Authorization", request.headers.get("Authorization"));
    } else if (url.pathname.startsWith("/openalex/")) {
      target = new URL("https://api.openalex.org/" + url.pathname.slice(10) + url.search);
      if (env.OPENALEX_KEY) target.searchParams.set("api_key", env.OPENALEX_KEY);
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: cors });
    } else {
      const GET_ROUTES = {
        "/arxiv/": "https://export.arxiv.org/",
        "/crossref/": "https://api.crossref.org/",
        "/s2/": "https://api.semanticscholar.org/",
        "/epmc/": "https://www.ebi.ac.uk/",
      };
      const prefix = Object.keys(GET_ROUTES).find(p => url.pathname.startsWith(p));
      if (!prefix) return new Response("Not found", { status: 404, headers: cors });
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: cors });
      target = new URL(GET_ROUTES[prefix] + url.pathname.slice(prefix.length) + url.search);
      headers.set("User-Agent", "wenmai-proxy (+https://github.com/creme-bit/cremereading)");
      if (prefix === "/s2/" && env.S2_KEY) headers.set("x-api-key", env.S2_KEY);
    }

    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: request.method === "POST" ? request.body : undefined,
    });
    const out = new Headers(upstream.headers);
    Object.entries(cors).forEach(([k, v]) => out.set(k, v));
    return new Response(upstream.body, { status: upstream.status, headers: out });
  },
};
