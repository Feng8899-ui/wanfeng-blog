/* 晚风小站 · 写作后台（纯前端，通过 GitHub Contents API 直接提交 assets/data.js） */
(function () {
  "use strict";

  const CFG = {
    owner: "Feng8899-ui",
    repo: "wanfeng-blog",
    branch: "main",
    path: "assets/data.js"
  };
  const TOKEN_KEY = "wx-gh-token";
  const API = "https://api.github.com";
  const G = typeof window !== "undefined" ? window : globalThis;

  /* ---------------- 纯函数（可单独测试） ---------------- */

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);

  const q = (s) => JSON.stringify(String(s == null ? "" : s));
  const tplEsc = (s) => String(s == null ? "" : s)
    .replace(/\\/g, "\\\\")
    .replace(/`/g, "\\`")
    .replace(/\$\{/g, "\\${");

  function parseData(src) {
    const factory = new Function(
      src + "\nreturn {" +
      " site: typeof SITE !== 'undefined' ? SITE : {}," +
      " track: typeof TRACK !== 'undefined' ? TRACK : {}," +
      " skills: typeof SKILLS !== 'undefined' ? SKILLS : []," +
      " posts: typeof POSTS !== 'undefined' ? POSTS : []," +
      " notes: typeof NOTES !== 'undefined' ? NOTES : []," +
      " tags: typeof TAGS !== 'undefined' ? TAGS : [] };"
    );
    const d = factory();
    return {
      site: d.site || {},
      track: d.track || {},
      skills: d.skills || [],
      posts: (d.posts || []).map((p) => ({
        id: String(p.id),
        title: String(p.title || ""),
        date: String(p.date || ""),
        category: String(p.category || "随笔"),
        tags: Array.isArray(p.tags) ? p.tags.map(String) : [],
        excerpt: String(p.excerpt || ""),
        content: String(p.content || "")
      })),
      notes: (d.notes || []).map((n) => ({ date: String(n.date || ""), text: String(n.text || "") })),
      tags: (d.tags || []).map(String)
    };
  }

  function serialize(d) {
    const out = [];
    out.push("const SITE = " + JSON.stringify(d.site || {}, null, 2) + ";");
    out.push("");
    out.push("const TRACK = " + JSON.stringify(d.track || {}, null, 2) + ";");
    out.push("");
    out.push("const SKILLS = [");
    (d.skills || []).forEach((s) => {
      out.push("  { label: " + q(s.label) + ", bg: " + q(s.bg) + ", text: " + q(s.text) + " },");
    });
    out.push("];");
    out.push("");
    out.push("const POSTS = [");
    (d.posts || []).forEach((p, i) => {
      out.push("  {");
      out.push("    id: " + q(p.id) + ",");
      out.push("    title: " + q(p.title) + ",");
      out.push("    date: " + q(p.date) + ",");
      out.push("    category: " + q(p.category || "随笔") + ",");
      out.push("    tags: " + JSON.stringify(p.tags || []) + ",");
      out.push("    excerpt: " + q(p.excerpt || "") + ",");
      out.push("    content: `");
      String(p.content || "").replace(/\r\n?/g, "\n").split("\n")
        .map((line) => line.trim())
        .join("\n").replace(/^\n+|\n+$/g, "")
        .split("\n").forEach((line) => {
          out.push(line ? "      " + tplEsc(line) : "");
        });
      out.push("    `");
      out.push("  }" + (i < d.posts.length - 1 ? "," : ""));
    });
    out.push("];");
    out.push("");
    out.push("const NOTES = [");
    (d.notes || []).forEach((n) => {
      out.push("  { date: " + q(n.date) + ", text: " + q(n.text) + " },");
    });
    out.push("];");
    out.push("");
    out.push("const TAGS = " + JSON.stringify(d.tags || []) + ";");
    out.push("");
    return out.join("\n");
  }

  /* 纯文本 -> 文章 HTML（空行分段；## 小标题；- 列表；**加粗**） */
  function inlineMd(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  }

  function textToHtml(text) {
    const lines = String(text || "").replace(/\r\n?/g, "\n").split("\n");
    const out = [];
    let para = [];
    let list = [];
    const flushPara = () => {
      if (para.length) { out.push("<p>" + inlineMd(para.join(" ")) + "</p>"); para = []; }
    };
    const flushList = () => {
      if (list.length) {
        out.push("<ul>");
        list.forEach((li) => out.push("  <li>" + inlineMd(li) + "</li>"));
        out.push("</ul>");
        list = [];
      }
    };
    lines.forEach((raw) => {
      const line = raw.trim();
      if (!line) { flushPara(); flushList(); return; }
      if (/^##\s+/.test(line)) {
        flushPara(); flushList();
        out.push("<h3>" + inlineMd(line.replace(/^##\s+/, "")) + "</h3>");
      } else if (/^[-*]\s+/.test(line)) {
        flushPara();
        list.push(line.replace(/^[-*]\s+/, ""));
      } else {
        flushList();
        para.push(line);
      }
    });
    flushPara(); flushList();
    return out.join("\n");
  }

  /* 文章 HTML -> 可编辑纯文本 */
  function htmlToText(html) {
    let s = String(html || "");
    s = s.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, (m, t) => "\n\n## " + t.trim() + "\n\n");
    s = s.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (m, t) => "\n- " + t.trim());
    s = s.replace(/<br\s*\/?>/gi, "\n");
    s = s.replace(/<\/(p|ul|ol|div|blockquote|h1|h2|h4)>/gi, "\n\n");
    s = s.replace(/<[^>]+>/g, "");
    s = s.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
    s = s.split("\n").map((l) => l.trim()).join("\n");
    s = s.replace(/\n{3,}/g, "\n\n").trim();
    return s;
  }

  function b64encode(str) {
    const bytes = new TextEncoder().encode(String(str));
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function b64decode(b64) {
    const bin = atob(String(b64 || "").replace(/\s+/g, ""));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8").decode(bytes);
  }

  function genId(date) {
    const base = String(date || "").replace(/[^0-9]/g, "") || String(Date.now());
    const rnd = Math.random().toString(36).slice(2, 6);
    return "post-" + base + "-" + rnd;
  }

  function today() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  function sortPosts(posts) {
    return posts.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }

  const Core = {
    parseData, serialize, textToHtml, htmlToText, b64encode, b64decode,
    genId, today, sortPosts, tplEsc
  };
  if (typeof G.AdminCore === "undefined") G.AdminCore = Core;

  /* ---------------- 状态 ---------------- */

  function getToken() { try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (e) { return ""; } }
  function setToken(t) {
    try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch (e) {}
  }

  let state = null;
  let root = null;

  function freshState() {
    return {
      token: getToken(), user: null, data: null, sha: "", raw: "",
      ready: false, busy: false, tab: "posts", editing: null,
      msg: null, gateMsg: null, confirmPost: null, confirmNote: null
    };
  }

  /* ---------------- GitHub API ---------------- */

  async function gh(method, path, body) {
    const headers = {
      "Authorization": "Bearer " + state.token,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };
    if (body) headers["Content-Type"] = "application/json";
    let res;
    try {
      res = await fetch(API + path, {
        method, headers, cache: "no-store",
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (e) {
      const err = new Error("network");
      err.network = true;
      throw err;
    }
    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch (e) { json = null; }
    if (!res.ok) {
      const err = new Error((json && json.message) || ("HTTP " + res.status));
      err.status = res.status;
      throw err;
    }
    return json;
  }

  function friendlyError(err) {
    if (!err) return "操作失败";
    if (err.network) return "网络请求失败：连不上 api.github.com，检查网络后重试。";
    if (err.status === 401) return "令牌无效、已过期或被撤销，请重新生成一个再试。";
    if (err.status === 403) return "令牌没有写入权限：Fine-grained token 需要把 Contents 设为 Read and write，并勾选 wanfeng-blog 仓库。";
    if (err.status === 404) return "找不到仓库或文件，请确认令牌有权访问 Feng8899-ui/wanfeng-blog。";
    if (err.status === 409) return "线上文件已被别处更新，请先点「刷新数据」再试一次。";
    if (err.status === 422) return "提交被拒绝（422），请刷新数据后重试。";
    return err.message || "操作失败";
  }

  async function loadRemote() {
    const res = await gh("GET", "/repos/" + CFG.owner + "/" + CFG.repo + "/contents/" + CFG.path + "?ref=" + CFG.branch);
    const text = b64decode(res.content || "");
    state.sha = res.sha;
    state.raw = text;
    state.data = parseData(text);
  }

  async function publish(message) {
    const text = serialize(state.data);
    const res = await gh("PUT", "/repos/" + CFG.owner + "/" + CFG.repo + "/contents/" + CFG.path, {
      message: message,
      content: b64encode(text),
      sha: state.sha,
      branch: CFG.branch
    });
    if (res && res.content && res.content.sha) state.sha = res.content.sha;
    state.raw = text;
  }

  /* ---------------- 渲染 ---------------- */

  function render() {
    if (!root) return;
    root.innerHTML = view();
  }

  function view() {
    if (!state.ready) return gateHTML();
    let html = statusHTML() + tabsHTML();
    if (state.msg) {
      html += `<div class="admin-msg ${state.msg.type === "ok" ? "ok" : "err"}">${esc(state.msg.text)}</div>`;
    }
    html += state.tab === "posts" ? postsHTML() : notesHTML();
    return html;
  }

  function gateHTML() {
    const busy = state.busy;
    return `<div class="admin-panel">
      <div class="admin-gate-title">连接你的 GitHub 仓库</div>
      <p class="admin-hint">写作后台会把内容直接提交到 <b>${esc(CFG.owner)}/${esc(CFG.repo)}</b> 的 <code>${esc(CFG.path)}</code>，约 1 分钟后线上生效。<br>需要一个只授权这个仓库的 GitHub 令牌（Fine-grained token，Contents 权限设为 Read and write）。令牌只保存在你这台设备的浏览器里。</p>
      <div class="field">
        <label for="tokenInput">GITHUB TOKEN</label>
        <input id="tokenInput" type="password" placeholder="github_pat_… 或 ghp_…" autocomplete="off" spellcheck="false" />
      </div>
      <div class="admin-actions">
        <button class="btn btn-primary" data-act="connect" ${busy ? "disabled" : ""}>${busy ? "连接中…" : "保存并连接"}</button>
        ${state.gateMsg ? `<span class="admin-gate-err">${esc(state.gateMsg)}</span>` : ""}
      </div>
      <details class="admin-help">
        <summary>怎么生成令牌？</summary>
        <ol>
          <li>打开 GitHub → 右上角头像 → <b>Settings</b> → <b>Developer settings</b> → <b>Personal access tokens</b> → <b>Fine-grained tokens</b> → <b>Generate new token</b>。</li>
          <li>Token name 随便填（如 <code>wanfeng-blog-write</code>），Expiration 选 90 天或自定义。</li>
          <li>Repository access 选 <b>Only select repositories</b> → 勾选 <b>${esc(CFG.repo)}</b>。</li>
          <li>Permissions → Repository permissions → <b>Contents</b> 设为 <b>Read and write</b>。</li>
          <li>点 Generate token，复制生成的 <code>github_pat_…</code> 粘贴到上面。</li>
        </ol>
      </details>
    </div>`;
  }

  function statusHTML() {
    return `<div class="admin-panel admin-status">
      <div class="admin-status-main">
        <span class="role-dot"></span>
        <div>
          <b>已连接${state.user ? " · " + esc(state.user) : ""}</b>
          <span>${esc(CFG.owner)}/${esc(CFG.repo)} · ${esc(CFG.branch)} · ${esc(CFG.path)}</span>
        </div>
      </div>
      <div class="admin-status-actions">
        <button class="btn btn-ghost btn-sm" data-act="reload" ${state.busy ? "disabled" : ""}>刷新数据</button>
        <button class="btn btn-ghost btn-sm" data-act="disconnect">断开令牌</button>
      </div>
    </div>`;
  }

  function tabsHTML() {
    const d = state.data;
    return `<div class="admin-tabs">
      <button class="admin-tab ${state.tab === "posts" ? "active" : ""}" data-act="tab" data-tab="posts">文章 <span>${d.posts.length}</span></button>
      <button class="admin-tab ${state.tab === "notes" ? "active" : ""}" data-act="tab" data-tab="notes">随笔 <span>${d.notes.length}</span></button>
    </div>`;
  }

  function postsHTML() {
    if (state.editing) return editorHTML();
    const rows = state.data.posts.map((p) => `<div class="admin-row">
      <div class="admin-row-main">
        <b>${esc(p.title)}</b>
        <span>${esc(p.date)} · ${esc(p.category)} · ${p.tags.length ? p.tags.map(esc).join(" / ") : "无标签"}</span>
      </div>
      <div class="admin-row-actions">
        <a class="btn btn-ghost btn-sm" href="#/post/${esc(p.id)}" target="_blank" rel="noopener">查看</a>
        <button class="btn btn-ghost btn-sm" data-act="edit-post" data-id="${esc(p.id)}">编辑</button>
        <button class="btn btn-danger btn-sm${state.confirmPost === p.id ? " confirming" : ""}" data-act="delete-post" data-id="${esc(p.id)}">${state.confirmPost === p.id ? "确认删除？" : "删除"}</button>
      </div>
    </div>`).join("");
    return `<div class="admin-panel">
      <div class="admin-panel-head">
        <b>文章列表</b>
        <button class="btn btn-primary btn-sm" data-act="new-post">＋ 写新文章</button>
      </div>
      ${rows || `<div class="admin-empty">还没有文章，点右上角写一篇吧。</div>`}
    </div>`;
  }

  function editorHTML() {
    const e = state.editing;
    const cats = Array.from(new Set(state.data.posts.map((p) => p.category).filter(Boolean)));
    return `<div class="admin-panel">
      <div class="admin-panel-head">
        <b>${e.mode === "edit" ? "编辑文章" : "写新文章"}</b>
        <span class="admin-hint">保存后会直接提交到 GitHub，约 1 分钟后线上生效</span>
      </div>
      <div class="field">
        <label for="fTitle">标题</label>
        <input id="fTitle" type="text" value="${esc(e.title)}" placeholder="给这篇文章起个名字" />
      </div>
      <div class="row-3">
        <div class="field">
          <label for="fDate">日期</label>
          <input id="fDate" type="date" value="${esc(e.date)}" />
        </div>
        <div class="field">
          <label for="fCategory">分类</label>
          <input id="fCategory" type="text" list="catList" value="${esc(e.category)}" placeholder="影记 / 随笔 / 生活" />
          <datalist id="catList">${cats.map((c) => `<option value="${esc(c)}"></option>`).join("")}</datalist>
        </div>
        <div class="field">
          <label for="fTags">标签（用逗号分隔）</label>
          <input id="fTags" type="text" value="${esc(e.tags)}" placeholder="悬疑, 观影笔记" />
        </div>
      </div>
      <div class="field">
        <label for="fExcerpt">摘要（列表页显示的一句话）</label>
        <textarea id="fExcerpt" rows="2" placeholder="一句话概括这篇写了什么">${esc(e.excerpt)}</textarea>
      </div>
      <div class="field">
        <label for="fBody">正文 <span class="field-tip">空行分段 · <code>## </code>小标题 · <code>- </code>列表项 · <code>**加粗**</code></span></label>
        <textarea id="fBody" class="mono" rows="15" placeholder="在这里写正文……">${esc(e.body)}</textarea>
      </div>
      <div class="admin-actions">
        <button class="btn btn-primary" data-act="save-post" ${state.busy ? "disabled" : ""}>${state.busy ? "提交中…" : "保存并发布"}</button>
        <button class="btn btn-ghost" data-act="toggle-preview">预览效果</button>
        <button class="btn btn-ghost" data-act="cancel-edit" ${state.busy ? "disabled" : ""}>取消</button>
      </div>
      <div id="previewBox" class="admin-preview" hidden></div>
    </div>`;
  }

  function notesHTML() {
    const d = state.data;
    const rows = d.notes.map((n, i) => `<div class="admin-row">
      <div class="admin-row-main">
        <span class="admin-note-date">${esc(n.date)}</span>
        <p>${esc(n.text)}</p>
      </div>
      <div class="admin-row-actions">
        <button class="btn btn-danger btn-sm${state.confirmNote === i ? " confirming" : ""}" data-act="delete-note" data-idx="${i}">${state.confirmNote === i ? "确认删除？" : "删除"}</button>
      </div>
    </div>`).join("");
    return `<div class="admin-panel">
      <div class="admin-panel-head"><b>添加一条随笔</b></div>
      <div class="row-note">
        <div class="field">
          <label for="noteDate">日期</label>
          <input id="noteDate" type="date" value="${today()}" />
        </div>
        <div class="field">
          <label for="noteText">内容</label>
          <textarea id="noteText" rows="3" placeholder="想到就写一句……"></textarea>
        </div>
      </div>
      <div class="admin-actions">
        <button class="btn btn-primary btn-sm" data-act="add-note" ${state.busy ? "disabled" : ""}>${state.busy ? "提交中…" : "发布这条随笔"}</button>
      </div>
    </div>
    <div class="admin-panel">
      <div class="admin-panel-head"><b>随笔列表</b><span class="admin-hint">共 ${d.notes.length} 条</span></div>
      ${rows || `<div class="admin-empty">还没有随笔。</div>`}
    </div>`;
  }

  /* ---------------- 交互 ---------------- */

  function captureForm() {
    const e = state.editing;
    if (!e) return;
    const g = (id) => { const el = document.getElementById(id); return el ? el.value : ""; };
    if (!document.getElementById("fTitle")) return;
    e.title = g("fTitle");
    e.date = g("fDate");
    e.category = g("fCategory");
    e.tags = g("fTags");
    e.excerpt = g("fExcerpt");
    e.body = g("fBody");
  }

  async function doConnect() {
    const el = document.getElementById("tokenInput");
    const token = (el ? el.value : "").trim();
    if (!token) { state.gateMsg = "请先粘贴令牌。"; render(); return; }
    state.token = token;
    state.busy = true;
    state.gateMsg = null;
    render();
    try {
      const me = await gh("GET", "/user");
      state.user = me && me.login ? me.login : "";
      await loadRemote();
      setToken(token);
      state.ready = true;
      state.busy = false;
      state.msg = { type: "ok", text: "连接成功：读取到 " + state.data.posts.length + " 篇文章、" + state.data.notes.length + " 条随笔。" };
    } catch (err) {
      state.busy = false;
      state.ready = false;
      state.gateMsg = friendlyError(err);
    }
    render();
  }

  async function doReload() {
    state.busy = true; state.msg = null; render();
    try {
      await loadRemote();
      state.busy = false;
      state.msg = { type: "ok", text: "已刷新，读取到最新版本。" };
    } catch (err) {
      state.busy = false;
      state.msg = { type: "err", text: friendlyError(err) };
    }
    render();
  }

  async function doSavePost() {
    captureForm();
    const e = state.editing;
    if (!e.title.trim()) { state.msg = { type: "err", text: "标题不能为空。" }; render(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date)) { state.msg = { type: "err", text: "请选择日期。" }; render(); return; }
    if (!e.body.trim()) { state.msg = { type: "err", text: "正文不能为空。" }; render(); return; }
    const tags = e.tags.split(/[,，、]/).map((s) => s.trim()).filter(Boolean);
    const post = {
      id: e.id || genId(e.date),
      title: e.title.trim(),
      date: e.date,
      category: e.category.trim() || "随笔",
      tags: tags,
      excerpt: e.excerpt.trim(),
      content: textToHtml(e.body)
    };
    const d = state.data;
    const isEdit = e.mode === "edit";
    if (isEdit) {
      const idx = d.posts.findIndex((p) => p.id === post.id);
      if (idx >= 0) d.posts[idx] = post; else d.posts.unshift(post);
    } else {
      d.posts.unshift(post);
    }
    d.posts = sortPosts(d.posts);
    tags.forEach((t) => { if (d.tags.indexOf(t) < 0) d.tags.push(t); });
    state.busy = true; state.msg = null; render();
    try {
      await publish((isEdit ? "更新文章：" : "发布文章：") + post.title);
      state.busy = false;
      state.editing = null;
      state.msg = { type: "ok", text: "已提交到 GitHub。约 1 分钟后线上更新，刷新站点即可看到。" };
    } catch (err) {
      state.busy = false;
      state.msg = { type: "err", text: friendlyError(err) };
    }
    render();
  }

  async function doDeletePost(id) {
    const d = state.data;
    const p = d.posts.find((x) => x.id === id);
    if (!p) return;
    d.posts = d.posts.filter((x) => x.id !== id);
    state.busy = true; state.msg = null; render();
    try {
      await publish("删除文章：" + p.title);
      state.busy = false;
      state.confirmPost = null;
      state.msg = { type: "ok", text: "已删除《" + p.title + "》，约 1 分钟后线上生效。" };
    } catch (err) {
      state.busy = false;
      d.posts = sortPosts(d.posts.concat([p]));
      state.msg = { type: "err", text: friendlyError(err) };
    }
    render();
  }

  async function doAddNote() {
    const dateEl = document.getElementById("noteDate");
    const textEl = document.getElementById("noteText");
    const date = dateEl ? dateEl.value : today();
    const text = textEl ? textEl.value.trim() : "";
    if (!text) { state.msg = { type: "err", text: "随笔内容不能为空。" }; render(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { state.msg = { type: "err", text: "请选择日期。" }; render(); return; }
    const d = state.data;
    d.notes.unshift({ date: date, text: text });
    d.notes.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    state.busy = true; state.msg = null; render();
    try {
      await publish("新增随笔：" + text.slice(0, 20));
      state.busy = false;
      state.msg = { type: "ok", text: "随笔已发布，约 1 分钟后线上生效。" };
    } catch (err) {
      state.busy = false;
      d.notes = d.notes.filter((n) => !(n.date === date && n.text === text));
      state.msg = { type: "err", text: friendlyError(err) };
    }
    render();
  }

  async function doDeleteNote(idx) {
    const d = state.data;
    const n = d.notes[idx];
    if (!n) return;
    d.notes.splice(idx, 1);
    state.busy = true; state.msg = null; render();
    try {
      await publish("删除随笔：" + n.text.slice(0, 20));
      state.busy = false;
      state.confirmNote = null;
      state.msg = { type: "ok", text: "已删除这条随笔，约 1 分钟后线上生效。" };
    } catch (err) {
      state.busy = false;
      d.notes.splice(idx, 0, n);
      state.msg = { type: "err", text: friendlyError(err) };
    }
    render();
  }

  function onClick(ev) {
    const el = ev.target.closest("[data-act]");
    if (!el || !root.contains(el)) return;
    const act = el.dataset.act;
    if (act === "connect") { doConnect(); return; }
    if (act === "reload") { doReload(); return; }
    if (act === "disconnect") {
      setToken("");
      state = freshState();
      render();
      return;
    }
    if (act === "tab") {
      state.tab = el.dataset.tab;
      state.editing = null;
      state.msg = null;
      state.confirmPost = null;
      state.confirmNote = null;
      render();
      return;
    }
    if (act === "new-post") {
      state.editing = { mode: "new", id: "", title: "", date: today(), category: "", tags: "", excerpt: "", body: "" };
      state.msg = null;
      render();
      return;
    }
    if (act === "edit-post") {
      const p = state.data.posts.find((x) => x.id === el.dataset.id);
      if (!p) return;
      state.editing = {
        mode: "edit", id: p.id, title: p.title, date: p.date, category: p.category,
        tags: p.tags.join(", "), excerpt: p.excerpt, body: htmlToText(p.content)
      };
      state.msg = null;
      render();
      return;
    }
    if (act === "cancel-edit") { state.editing = null; state.msg = null; render(); return; }
    if (act === "toggle-preview") {
      const box = document.getElementById("previewBox");
      const body = document.getElementById("fBody");
      if (!box || !body) return;
      if (box.hidden) {
        box.innerHTML = textToHtml(body.value) || `<p class="admin-empty">还没有正文内容</p>`;
        box.hidden = false;
        el.textContent = "收起预览";
      } else {
        box.hidden = true;
        el.textContent = "预览效果";
      }
      return;
    }
    if (act === "save-post") { if (!state.busy) doSavePost(); return; }
    if (act === "delete-post") {
      const id = el.dataset.id;
      if (state.confirmPost !== id) {
        state.confirmPost = id;
        state.confirmNote = null;
        render();
      } else {
        state.confirmPost = null;
        doDeletePost(id);
      }
      return;
    }
    if (act === "add-note") { if (!state.busy) doAddNote(); return; }
    if (act === "delete-note") {
      const idx = Number(el.dataset.idx);
      if (state.confirmNote !== idx) {
        state.confirmNote = idx;
        state.confirmPost = null;
        render();
      } else {
        state.confirmNote = null;
        doDeleteNote(idx);
      }
      return;
    }
  }

  function onKeydown(ev) {
    if (ev.key === "Enter" && ev.target && ev.target.id === "tokenInput") {
      ev.preventDefault();
      if (!state.busy) doConnect();
    }
  }

  function AdminView(app) {
    state = freshState();
    root = document.createElement("div");
    root.className = "admin-wrap";
    root.id = "adminRoot";
    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKeydown);
    app.innerHTML = `<div class="page-head">
      <div class="page-kicker">ADMIN</div>
      <h1 class="page-title">写作后台</h1>
      <p class="page-desc">在表单里写文章、改文章、删文章，保存后直接提交到 GitHub。只有持有令牌的人能改，访客只能看。</p>
    </div>`;
    app.appendChild(root);
    render();
    if (!state.ready && state.token) {
      // 已保存过令牌：自动尝试连接
      state.busy = true;
      render();
      (async () => {
        try {
          const me = await gh("GET", "/user");
          state.user = me && me.login ? me.login : "";
          await loadRemote();
          state.ready = true;
        } catch (err) {
          state.gateMsg = friendlyError(err);
        }
        state.busy = false;
        render();
      })();
    }
  }

  G.AdminView = AdminView;
  G.AdminCore = Core;
})();
