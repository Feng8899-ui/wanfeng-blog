(function () {
  const app = document.getElementById("app");
  const modal = document.getElementById("searchModal");
  const input = document.getElementById("searchInput");
  const results = document.getElementById("searchResults");

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);

  const fmt = (d) => {
    const [y, m, day] = d.split("-");
    return `${y}.${m}.${day}`;
  };

  const daysSince = (d) => Math.max(1, Math.floor((Date.now() - new Date(d + "T00:00:00")) / 86400000));

  const icon = (path, size = 14) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">${path}</svg>`;

  const ICONS = {
    github: icon('<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.9a3.4 3.4 0 0 0-.9-2.6c3-.3 6.2-1.5 6.2-6.8A5.2 5.2 0 0 0 19.8 5 4.9 4.9 0 0 0 19.7 1S18.5.6 16 2.4a13.4 13.4 0 0 0-7 0C6.5.6 5.3 1 5.3 1a4.9 4.9 0 0 0-.1 4A5.2 5.2 0 0 0 3.7 9.7c0 5.3 3.2 6.5 6.2 6.8A3.4 3.4 0 0 0 9 19.2V22"/>'),
    mail: icon('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
    rss: icon('<path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/>')
  };

  function calendarHTML() {
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth();
    const first = new Date(y, m, 1);
    const start = (first.getDay() + 6) % 7;
    const total = new Date(y, m + 1, 0).getDate();
    const wd = ["一", "二", "三", "四", "五", "六", "日"];
    let cells = wd.map((w) => `<span class="wd">${w}</span>`).join("");
    for (let i = 0; i < start; i++) cells += "<span></span>";
    for (let d = 1; d <= total; d++) {
      cells += `<span class="day${d === now.getDate() ? " today" : ""}">${d}</span>`;
    }
    return `<section class="card tone-apricot">
      <div class="cal-head"><strong>${y}年${m + 1}月</strong><span>日历</span></div>
      <div class="cal-grid">${cells}</div>
    </section>`;
  }

  function postRow(p) {
    return `<a class="post-row" href="#/post/${p.id}">
      <span class="post-title">${esc(p.title)}</span>
      <span class="post-date">${fmt(p.date)}</span>
    </a>`;
  }

  function avatarHTML() {
    const owner = String(SITE.owner || "晚").trim() || "晚";
    return SITE.avatar
      ? `<div class="avatar"><img src="${esc(SITE.avatar)}" alt="${esc(owner)}"></div>`
      : `<div class="avatar">${esc(owner.slice(-1))}</div>`;
  }

  function getPlaylist() {
    const raw = (typeof PLAYLIST !== "undefined" && Array.isArray(PLAYLIST)) ? PLAYLIST : [];
    const list = raw
      .filter((s) => s && (s.title || s.artist))
      .map((s) => ({
        title: String(s.title || ""),
        artist: String(s.artist || ""),
        total: String(s.total || ""),
        src: String(s.src || "")
      }));
    if (list.length) return list;
    return [{ title: TRACK.title, artist: TRACK.artist, total: TRACK.total || "", src: TRACK.src || "" }];
  }

  /* ---------------- 技术栈：根据文章 / 随笔内容自动生成 ---------------- */

  // 词表：label 显示名，text 图标里的短字，aliases 命中写法（不区分大小写），loose 允许后接字母数字（如 stm32f103）
  const TECH_TERMS = [
    { label: "STM32", text: "STM", bg: "#0b6fb8", aliases: ["stm32", "cubemx"], loose: true },
    { label: "单片机", text: "MCU", bg: "#137a8a", aliases: ["单片机", "mcu", "51单片机", "51 单片机", "stc89c52", "stc15"] },
    { label: "嵌入式", text: "EMB", bg: "#1d6f5f", aliases: ["嵌入式", "embedded"] },
    { label: "C语言", text: "C", bg: "#5c6bc0", aliases: ["c语言", "c 语言"] },
    { label: "C++", text: "C++", bg: "#00599c", aliases: ["c++", "cpp"], loose: true },
    { label: "Python", text: "Py", bg: "#3776ab", aliases: ["python", "python3"] },
    { label: "Java", text: "J", bg: "#b07219", aliases: ["java"] },
    { label: "JavaScript", text: "JS", bg: "#e8c21a", fg: "#3a2f00", aliases: ["javascript", "js", "ecmascript"] },
    { label: "TypeScript", text: "TS", bg: "#3178c6", aliases: ["typescript", "ts"] },
    { label: "HTML", text: "H5", bg: "#e34f26", aliases: ["html", "html5"] },
    { label: "CSS", text: "CSS", bg: "#264de4", aliases: ["css", "css3", "scss", "sass", "tailwind"] },
    { label: "Vue", text: "V", bg: "#42b883", aliases: ["vue", "vue2", "vue3", "vue.js", "vuejs"] },
    { label: "React", text: "R", bg: "#1496b8", aliases: ["react", "reactjs", "react native", "jsx"] },
    { label: "Node.js", text: "N", bg: "#339933", aliases: ["node.js", "nodejs", "node"] },
    { label: "小程序", text: "MP", bg: "#0a9c52", aliases: ["小程序", "微信开发者工具", "miniprogram", "wxml", "wxss"] },
    { label: "Flutter", text: "F", bg: "#02569b", aliases: ["flutter", "dart"] },
    { label: "Android", text: "A", bg: "#3a9d5d", aliases: ["android", "安卓"] },
    { label: "Linux", text: "L", bg: "#3b3f46", aliases: ["linux", "ubuntu", "debian", "centos", "树莓派"] },
    { label: "Git", text: "G", bg: "#f05033", aliases: ["git", "github", "gitee"] },
    { label: "Docker", text: "D", bg: "#2496ed", aliases: ["docker"] },
    { label: "MySQL", text: "My", bg: "#0b6a7f", aliases: ["mysql"] },
    { label: "Redis", text: "R", bg: "#d82c20", aliases: ["redis"] },
    { label: "SQL", text: "SQL", bg: "#c77a00", aliases: ["sql", "sqlite", "postgres", "postgresql"] },
    { label: "MongoDB", text: "M", bg: "#2f9e44", aliases: ["mongodb", "mongo"] },
    { label: "FreeRTOS", text: "RT", bg: "#2f7d5b", aliases: ["freertos", "rtos", "rt-thread", "rtthread", "ucos"] },
    { label: "LVGL", text: "LV", bg: "#6a4c93", aliases: ["lvgl", "gui guider"] },
    { label: "Qt", text: "Qt", bg: "#41cd52", fg: "#0b2f12", aliases: ["qt", "qt creator"] },
    { label: "ESP32", text: "ESP", bg: "#7b3fa0", aliases: ["esp32", "esp8266"], loose: true },
    { label: "通信协议", text: "COM", bg: "#4b6b8a", aliases: ["uart", "i2c", "spi", "modbus", "can总线", "串口", "rs485", "rs232", "mqtt", "通信协议"] },
    { label: "PCB", text: "PCB", bg: "#1f8a70", aliases: ["pcb", "立创eda", "altium", "嘉立创"] },
    { label: "FPGA", text: "FP", bg: "#5b4b8a", aliases: ["fpga", "verilog", "vhdl"] },
    { label: "物联网", text: "IoT", bg: "#2b8a9e", aliases: ["物联网", "iot"] },
    { label: "算法", text: "ALG", bg: "#a67c52", aliases: ["算法", "leetcode", "力扣", "数据结构"] },
    { label: "AI", text: "AI", bg: "#6d28d9", aliases: ["ai", "人工智能", "机器学习", "深度学习", "神经网络", "大模型", "llm", "aigc", "chatgpt", "deepseek"] },
    { label: "PyTorch", text: "PT", bg: "#ee4c2c", aliases: ["pytorch", "torch"] },
    { label: "数据分析", text: "DA", bg: "#0e7490", aliases: ["数据分析", "pandas", "numpy", "jupyter", "爬虫", "matplotlib"] },
    { label: "MATLAB", text: "Mat", bg: "#e16737", aliases: ["matlab", "simulink"] },
    { label: "Shell", text: "SH", bg: "#4eaa25", aliases: ["shell", "bash", "zsh", "powershell", "命令行"] },
    { label: "Nginx", text: "Nx", bg: "#009639", aliases: ["nginx"] },
    { label: "Go", text: "Go", bg: "#0a8fb0", aliases: ["golang", "go语言", "go 语言"] },
    { label: "Rust", text: "Rs", bg: "#b7410e", aliases: ["rust", "rustlang"] },
    { label: "C#", text: "C#", bg: "#68217a", aliases: ["c#", "csharp"], loose: true },
    { label: "Markdown", text: "MD", bg: "#4a5568", aliases: ["markdown"] },
    { label: "剪映", text: "剪", bg: "#1f2937", aliases: ["剪映", "capcut"] },
    { label: "Premiere", text: "Pr", bg: "#9999ff", fg: "#1b1b4b", aliases: ["premiere"] },
    { label: "Photoshop", text: "Ps", bg: "#001e36", fg: "#31a8ff", aliases: ["photoshop"] },
    { label: "Figma", text: "F", bg: "#f24e1e", aliases: ["figma"] }
  ];

  const MAX_SKILLS = 8;
  const TECH_LOWER = TECH_TERMS.map((t) => Object.assign({}, t, {
    aliases: (t.aliases || []).map((a) => String(a).toLowerCase()).filter(Boolean)
  }));

  function plainText(html) {
    return String(html || "")
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\s+/g, " ")
      .trim();
  }

  /* ---------------- 随笔 / 正文里的图片：![](地址) 或 ![图注](地址) ---------------- */

  const IMG_SRC_OK = /^(https?:\/\/|assets\/|\.?\/)/i;

  function imgHTML(rawAlt, rawSrc) {
    const src = String(rawSrc || "").trim();
    if (!IMG_SRC_OK.test(src)) return "";
    return `<img src="${esc(src)}" alt="${esc(String(rawAlt || "").trim())}" loading="lazy" decoding="async">`;
  }

  function stripImgMd(text) {
    return String(text || "").replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt) =>
      alt.trim() ? "［图片：" + alt.trim() + "］" : "［图片］");
  }

  function noteInline(raw) {
    const s = String(raw || "");
    const re = /!\[([^\]]*)\]\(([^)\s]+)\)/g;
    const bold = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    let out = "", last = 0, m;
    while ((m = re.exec(s))) {
      out += bold(s.slice(last, m.index));
      out += imgHTML(m[1], m[2]) || esc(m[0]);
      last = m.index + m[0].length;
    }
    return out + bold(s.slice(last));
  }

  // 随笔纯文本 -> HTML：独立一行的图片变成带图注的 <figure>，其余按行换行
  function noteToHtml(text) {
    const lines = String(text || "").replace(/\r\n?/g, "\n").split("\n");
    const out = [];
    let buf = [];
    const flush = () => {
      if (buf.length) { out.push(`<p>${buf.map(noteInline).join("<br>")}</p>`); buf = []; }
    };
    lines.forEach((raw) => {
      const line = raw.trim();
      const m = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
      if (m) {
        flush();
        const img = imgHTML(m[1], m[2]);
        if (img) out.push(`<figure>${img}${m[1].trim() ? `<figcaption>${esc(m[1].trim())}</figcaption>` : ""}</figure>`);
        else out.push(`<p>${esc(line)}</p>`);
      } else if (!line) {
        flush();
      } else {
        buf.push(line);
      }
    });
    flush();
    return out.join("");
  }

  // 在已小写的文本里数某个词出现几次（ASCII 词按词边界校验；重叠写法只算一次），并把命中的写法记到 aliasTally
  function scanTerm(lowerText, term, aliasTally) {
    const ranges = [];
    term.aliases.forEach((a, ai) => {
      let idx = 0;
      while (idx <= lowerText.length) {
        const i = lowerText.indexOf(a, idx);
        if (i < 0) break;
        const end = i + a.length;
        const before = i > 0 ? lowerText.charAt(i - 1) : "";
        const after = end < lowerText.length ? lowerText.charAt(end) : "";
        const okBefore = !/^[a-z0-9]/.test(a) || !/[a-z0-9_]/.test(before);
        const okAfter = term.loose || !/[a-z0-9]$/.test(a) || !/[a-z0-9_]/.test(after);
        if (okBefore && okAfter) ranges.push([i, end, ai]);
        idx = i + a.length;
      }
    });
    if (!ranges.length) return 0;
    ranges.sort((x, y) => x[0] - y[0] || y[1] - x[1]);
    let count = 0, curEnd = -1, best = -1;
    const flush = () => { if (best >= 0 && aliasTally) aliasTally[best] = (aliasTally[best] || 0) + 1; };
    ranges.forEach((r) => {
      if (r[0] >= curEnd) {
        flush();
        count++;
        curEnd = r[1];
        best = r[2];
      } else if (r[1] > curEnd) {
        curEnd = r[1];
        if (best < 0) best = r[2];
      }
    });
    flush();
    return count;
  }

  function deriveSkills(posts, notes) {
    const postList = Array.isArray(posts) ? posts : [];
    const noteList = Array.isArray(notes) ? notes : [];
    const docs = [];
    postList.forEach((p) => {
      docs.push({ isPost: true, fields: [
        { text: String(p.title || "").toLowerCase(), weight: 3 },
        { text: (Array.isArray(p.tags) ? p.tags : []).join(" ").toLowerCase(), weight: 3 },
        { text: String(p.excerpt || "").toLowerCase(), weight: 2 },
        { text: plainText(p.content).toLowerCase(), weight: 1 }
      ] });
    });
    noteList.forEach((n) => {
      docs.push({ isPost: false, fields: [
        { text: stripImgMd(n.text).toLowerCase(), weight: 2 }
      ] });
    });
    const found = [];
    TECH_LOWER.forEach((term) => {
      const aliasTally = {};
      let score = 0, mentions = 0, postsHit = 0, notesHit = 0;
      docs.forEach((doc) => {
        let docMentions = 0, docScore = 0;
        doc.fields.forEach((f) => {
          if (!f.text) return;
          const c = scanTerm(f.text, term, aliasTally);
          if (c > 0) {
            docMentions += c;
            docScore += f.weight * Math.min(c, 3);
          }
        });
        if (docMentions > 0) {
          mentions += docMentions;
          score += docScore;
          if (doc.isPost) postsHit++; else notesHit++;
        }
      });
      if (score <= 0) return;
      let bestAi = 0, bestCount = -1;
      Object.keys(aliasTally).forEach((k) => {
        if (aliasTally[k] > bestCount) { bestCount = aliasTally[k]; bestAi = Number(k); }
      });
      found.push({
        label: term.label, text: term.text, bg: term.bg, fg: term.fg || "",
        query: term.aliases[bestAi] || term.label,
        terms: Object.keys(aliasTally)
          .sort((a, b) => aliasTally[b] - aliasTally[a])
          .map((k) => term.aliases[Number(k)]).filter(Boolean),
        score, mentions, posts: postsHit, notes: notesHit, docs: postsHit + notesHit,
        order: found.length
      });
    });
    found.sort((a, b) => b.score - a.score || b.docs - a.docs || a.order - b.order);
    return found.slice(0, MAX_SKILLS);
  }

  function skillTitle(s) {
    const where = [];
    if (s.posts) where.push(s.posts + " 篇文章");
    if (s.notes) where.push(s.notes + " 条随笔");
    return "在 " + where.join("、") + "里提到，共 " + s.mentions + " 次 · 点击搜索";
  }

  function skillsCardHTML() {
    const skills = deriveSkills(POSTS, NOTES);
    const postCount = POSTS.length, noteCount = NOTES.length;
    let body;
    if (skills.length) {
      body = `<div class="skill-grid">${skills.map((s) => `
        <button type="button" class="skill-item" data-skill="${esc(s.label)}" data-terms="${esc(s.terms.join(" "))}" title="${esc(skillTitle(s))}">
          <span class="skill-icon${s.text.length > 2 ? " skill-icon-sm" : ""}" style="background:${esc(s.bg)}${s.fg ? `;color:${esc(s.fg)}` : ""}">${esc(s.text)}</span>
          <span class="skill-name">${esc(s.label)}</span>
        </button>`).join("")}</div>
        <div class="skill-foot">根据已写的 ${postCount} 篇文章、${noteCount} 条随笔自动整理</div>`;
    } else {
      const hasContent = postCount + noteCount > 0;
      body = `<div class="skill-empty">
        <b>${hasContent ? "还没有识别到技术关键词" : "还没有可整理的内容"}</b>
        <span>${hasContent ? "在文章里写到 STM32、Python、Git 等词，这里会自动出现。" : "写下技术笔记，提到 STM32、Python、Git 等词，这里会自动生成你的技术栈。"}</span>
      </div>`;
    }
    return `<section class="card skill-card tone-mint">
          <div class="skill-head"><h3 class="card-title">技术栈</h3><span class="skill-auto" title="根据你写的文章和随笔自动生成，不需要手动维护">自动生成</span></div>
          ${body}
        </section>`;
  }

  function collectionLabel(playlist) {
    const names = [];
    playlist.forEach((s) => {
      String(s.artist || "").split(/\s*[\/&、,，]\s*/).forEach((n) => {
        const name = n.trim();
        if (name && names.indexOf(name) < 0) names.push(name);
      });
    });
    return (names.length ? names.join(" & ") + " · " : "") + playlist.length + " 首";
  }

  function home() {
    const visible = POSTS.slice(0, 11);
    const playlist = getPlaylist();
    const startIdx = Math.max(0, playlist.findIndex((s) => s.title === TRACK.title && s.artist === TRACK.artist));
    const now = playlist[startIdx] || playlist[0];
    app.innerHTML = `<div class="home-grid">
      <aside class="col col-left">
        <section class="card tone-pink">
          <div class="profile-head">
            ${avatarHTML()}
            <div>
              <div class="profile-name">${esc(SITE.owner)}</div>
              <div class="profile-role"><span class="role-dot"></span>${esc(SITE.role)}</div>
            </div>
          </div>
          <div class="profile-rule"></div>
          <div class="socials">
            <a href="#" aria-label="GitHub" title="GitHub">${ICONS.github}</a>
            <a href="#" aria-label="邮箱" title="邮箱">${ICONS.mail}</a>
            <a href="#" aria-label="订阅" title="订阅">${ICONS.rss}</a>
          </div>
        </section>
        <section class="card tone-blue">
          <div class="now-label"><span>NOW PLAYING</span><span class="now-collection" id="nowCollection" title="播放列表">${esc(collectionLabel(playlist))}</span></div>
          <div class="now-body">
            <div class="now-cover"><svg viewBox="0 0 44 44" width="44" height="44"><rect width="44" height="44" fill="#2d3b4a"/><circle cx="22" cy="22" r="12" fill="#e8dcc8" opacity=".9"/><path d="M8 34c8-6 20-6 28 0" stroke="#b9c6d4" stroke-width="2" fill="none"/></svg></div>
            <div class="now-meta"><span class="now-song" id="nowSong">${esc(now.title)}</span><span class="now-artist" id="nowArtist">${esc(now.artist)}</span></div>
          </div>
          <div class="progress"><i id="progressFill" style="width:0%"></i></div>
          <div class="player-row"><span id="curTime">0:00</span><span class="player-btns">
            <button id="prevBtn" aria-label="上一首">${icon('<path d="M18 5v14L7 12z"/><path d="M5 5v14"/>', 13)}</button>
            <button class="play-btn" id="playBtn" aria-label="播放">${icon('<path d="M8 5v14L19 12z"/>', 14)}</button>
            <button id="nextBtn" aria-label="下一首">${icon('<path d="M6 5v14l11-7z"/><path d="M19 5v14"/>', 13)}</button>
          </span><span id="totalTime">${esc(now.total || "--:--")}</span></div>
          <div class="player-hint" id="playerHint" hidden></div>
          <audio id="bgAudio"${now.src ? ` src="${esc(now.src)}"` : ""} preload="metadata"></audio>
        </section>
        ${skillsCardHTML()}
      </aside>
      <section class="col col-mid">
        <button class="searchbar tone-lemon" id="homeSearch">
          ${icon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>', 15)}
          <span>搜索文章、随笔……</span><span class="kbd">Ctrl K</span>
        </button>
        <section class="card list-card tone-lilac">
          <div class="list-head"><h2>最近更新</h2><small>${POSTS.length} 篇文章</small></div>
          ${visible.map(postRow).join("")}
        </section>
      </section>
      <aside class="col col-right">
        ${calendarHTML()}
        <section class="card tone-aqua">
          <div class="stat-head">站点文章统计</div>
          <div class="stat-row"><span>已发布文章</span><b>${POSTS.length}</b></div>
          <div class="stat-row"><span>随笔条数</span><b>${NOTES.length}</b></div>
          <div class="stat-row"><span>标签数量</span><b>${TAGS.length}</b></div>
        </section>
        <section class="card tone-sage">
          <div class="stat-head">站点信息统计</div>
          <div class="stat-row"><span>建站时间</span><b>${SITE.since}</b></div>
          <div class="stat-row"><span>已运行</span><b>${daysSince(SITE.since)} 天</b></div>
          <div class="stat-sub">标签云</div>
          <div class="tag-cloud">${TAGS.map((t) => `<button data-tag="${esc(t)}">${esc(t)}</button>`).join("")}</div>
        </section>
      </aside>
    </div>`;
    document.getElementById("homeSearch").addEventListener("click", openSearch);
    app.querySelectorAll("[data-tag]").forEach((b) => b.addEventListener("click", () => openSearch(b.dataset.tag)));
    app.querySelectorAll("[data-skill]").forEach((b) => b.addEventListener("click", () => {
      openSearch({ label: b.dataset.skill, terms: String(b.dataset.terms || "").split(/\s+/).filter(Boolean) });
    }));
    bindPlayer();
  }

  function bindPlayer() {
    const playlist = getPlaylist();
    const songEl = document.getElementById("nowSong");
    const artistEl = document.getElementById("nowArtist");
    const playBtn = document.getElementById("playBtn");
    const prevBtn = document.getElementById("prevBtn");
    const nextBtn = document.getElementById("nextBtn");
    const hint = document.getElementById("playerHint");
    const fill = document.getElementById("progressFill");
    const cur = document.getElementById("curTime");
    const tot = document.getElementById("totalTime");
    const audio = document.getElementById("bgAudio");
    if (!songEl || !artistEl || !playBtn) return;
    const ICON_PLAY = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M8 5v14L19 12z"/></svg>';
    const ICON_PAUSE = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M8 5v14M16 5v14"/></svg>';
    const mmss = (s) => {
      if (!isFinite(s)) return "0:00";
      return Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
    };
    let idx = playlist.findIndex((s) => s.title === songEl.textContent && s.artist === artistEl.textContent);
    if (idx < 0) idx = 0;
    let hintTimer = null;
    const showHint = (text) => {
      if (!hint) return;
      hint.textContent = text;
      hint.hidden = false;
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => { hint.hidden = true; }, 3600);
    };
    const markPlay = () => { playBtn.innerHTML = ICON_PLAY; };
    const renderSong = (i) => {
      idx = ((i % playlist.length) + playlist.length) % playlist.length;
      const s = playlist[idx];
      songEl.textContent = s.title;
      artistEl.textContent = s.artist;
      tot.textContent = s.total || "--:--";
      cur.textContent = "0:00";
      fill.style.width = "0%";
      if (hint) hint.hidden = true;
      if (audio) {
        audio.pause();
        markPlay();
        if (s.src) { audio.src = s.src; audio.load(); }
        else { audio.removeAttribute("src"); audio.load(); }
      }
      playBtn.title = s.src ? "播放 " + s.title : "这首歌还没有上传音频文件";
      playBtn.setAttribute("aria-label", "播放 " + s.title);
    };
    const initial = playlist[idx];
    if (audio && initial.src && !audio.getAttribute("src")) audio.src = initial.src;
    playBtn.title = initial.src ? "播放 " + initial.title : "这首歌还没有上传音频文件";
    playBtn.setAttribute("aria-label", "播放 " + initial.title);
    if (prevBtn) prevBtn.addEventListener("click", () => renderSong(idx - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => renderSong(idx + 1));
    playBtn.addEventListener("click", () => {
      const s = playlist[idx];
      if (!audio || !s.src) {
        showHint("《" + s.title + "》还没有上传音频文件，这里先展示歌单。");
        return;
      }
      if (audio.paused) audio.play().catch(() => {});
      else audio.pause();
    });
    if (!audio) return;
    audio.addEventListener("play", () => { playBtn.innerHTML = ICON_PAUSE; });
    audio.addEventListener("pause", () => { playBtn.innerHTML = ICON_PLAY; });
    audio.addEventListener("loadedmetadata", () => {
      if (isFinite(audio.duration) && audio.duration > 0) tot.textContent = mmss(audio.duration);
    });
    audio.addEventListener("timeupdate", () => {
      if (!audio.duration) return;
      fill.style.width = (audio.currentTime / audio.duration * 100) + "%";
      cur.textContent = mmss(audio.currentTime);
    });
    audio.addEventListener("ended", () => {
      if (playlist.length > 1) {
        renderSong(idx + 1);
        if (playlist[idx].src) audio.play().catch(() => {});
      } else {
        markPlay();
        fill.style.width = "0%";
        cur.textContent = "0:00";
      }
    });
  }

  function archive() {
    const groups = {};
    POSTS.forEach((p) => {
      const y = p.date.slice(0, 4);
      (groups[y] = groups[y] || []).push(p);
    });
    const body = Object.keys(groups).sort().reverse().map((y) => `
      <div class="group-title">${y}</div>
      <div class="card list-card tone-lilac">${groups[y].map(postRow).join("")}</div>
    `).join("");
    app.innerHTML = `<div class="page-head"><div class="page-kicker">ARCHIVE</div><h1 class="page-title">归档</h1><p class="page-desc">所有写过的东西，按时间排好放在这里。</p></div>${body}`;
  }

  function notes() {
    app.innerHTML = `<div class="page-head"><div class="page-kicker">THOUGHTS</div><h1 class="page-title">随笔墙</h1><p class="page-desc">一些不成篇的碎片，想到就写一句。</p></div>
      ${NOTES.map((n) => `<div class="note-card"><div class="note-date">${fmt(n.date)}</div><div class="note-text">${noteToHtml(n.text)}</div></div>`).join("")}`;
  }

  function about() {
    const owner = String(SITE.owner || "晚").trim() || "晚";
    const fallbackIntro = `你好，我是${owner}。这个站点从 ${SITE.since} 开始，用来放我的观影笔记、生活碎片和随手写的随笔。\n\n喜欢悬疑，也喜欢综艺。喜欢夜里看片，白天写点东西。这里不追求更新频率，只记录当下真实在想的事。`;
    const intro = String(SITE.intro || "").trim() || fallbackIntro;
    const introHTML = intro.split(/\n\s*\n/).map((p) => `<p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");
    const likes = String(SITE.likes || "").trim() || "悬疑 · 综艺 · 夜里写字";
    const contact = String(SITE.contact || "").trim() || "邮箱 / GitHub（待补充）";
    app.innerHTML = `<div class="page-head"><div class="page-kicker">ABOUT</div><h1 class="page-title">关于这个小站</h1><p class="page-desc">${esc(SITE.description)}</p></div>
      <div class="about-grid"><section class="content-card">
        <div class="article-body">${introHTML}</div>
      </section>
      <section class="card tone-pink">
        <div class="stat-head">关于我</div>
        <div class="about-list">
          <div class="about-item"><b>昵称</b><span>${esc(SITE.owner)}</span></div>
          <div class="about-item"><b>状态</b><span>${esc(SITE.role)}</span></div>
          <div class="about-item"><b>喜欢</b><span>${esc(likes)}</span></div>
          <div class="about-item"><b>建站</b><span>${SITE.since}</span></div>
          <div class="about-item"><b>联系</b><span>${esc(contact)}</span></div>
        </div>
      </section></div>`;
  }

  function post(id) {
    const p = POSTS.find((x) => x.id === id);
    if (!p) { app.innerHTML = `<div class="page-head"><h1 class="page-title">文章不存在</h1><a class="back-link" href="#/">← 回到首页</a></div>`; return; }
    app.innerHTML = `<div class="page-head"><div class="page-kicker">${esc(p.category.toUpperCase())}</div><h1 class="page-title">${esc(p.title)}</h1></div>
      <article class="content-card">
        <div class="article-meta"><span>${fmt(p.date)}</span><span>${esc(p.category)}</span><span>${p.tags.map(esc).join(" · ")}</span></div>
        <div class="article-body">${p.content}</div>
        <a class="back-link" href="#/">← 回到首页</a>
      </article>`;
  }

  function setActive(name) {
    document.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("active", a.dataset.nav === name));
  }

  function route() {
    const hash = location.hash.replace(/^#\/?/, "");
    if (!hash) { home(); setActive("home"); }
    else if (hash === "archive") { archive(); setActive("archive"); }
    else if (hash === "notes") { notes(); setActive("notes"); }
    else if (hash === "about") { about(); setActive("about"); }
    else if (hash === "admin" && window.AdminView) { window.AdminView(app); setActive(""); }
    else if (hash.startsWith("post/")) { post(hash.slice(5)); setActive("home"); }
    else { home(); setActive("home"); }
    document.getElementById("mobileMenu").hidden = true;
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  let searchTerms = null; // 从技术栈点进来时：按同组的多个写法一起匹配

  function searchableText(p) {
    return (p.title + " " + p.excerpt + " " + p.category + " " + p.tags.join(" ") + " " + plainText(p.content)).toLowerCase();
  }

  function runSearch(q) {
    const query = String(q || "").trim().toLowerCase();
    const terms = searchTerms && searchTerms.length ? searchTerms : null;
    if (!query && !terms) { results.innerHTML = `<div class="search-empty">输入关键词，搜索标题、标签和正文。</div>`; return; }
    let hits, noteHits;
    if (terms) {
      hits = POSTS.filter((p) => { const t = searchableText(p); return terms.some((w) => t.includes(w)); });
      noteHits = NOTES.filter((n) => { const t = stripImgMd(n.text).toLowerCase(); return terms.some((w) => t.includes(w)); });
    } else {
      hits = POSTS.filter((p) => searchableText(p).includes(query));
      noteHits = NOTES.filter((n) => stripImgMd(n.text).toLowerCase().includes(query));
    }
    if (!hits.length && !noteHits.length) { results.innerHTML = `<div class="search-empty">没有命中「${esc(q)}」，换个更短的词试试。</div>`; return; }
    results.innerHTML = hits.map((p) => `<a class="search-item" href="#/post/${p.id}"><b>${esc(p.title)}</b><span>${fmt(p.date)} · ${esc(p.category)} · ${esc(p.excerpt)}</span></a>`).join("") +
      noteHits.map((n) => `<div class="search-item"><b>随笔 · ${fmt(n.date)}</b><span>${esc(stripImgMd(n.text))}</span></div>`).join("");
    results.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => closeSearch()));
  }

  function openSearch(prefill) {
    modal.hidden = false;
    if (prefill && typeof prefill === "object") {
      searchTerms = (prefill.terms || []).map((s) => String(s).toLowerCase()).filter(Boolean);
      input.value = prefill.label || "";
    } else {
      searchTerms = null;
      input.value = typeof prefill === "string" ? prefill : "";
    }
    runSearch(input.value);
    setTimeout(() => input.focus(), 0);
  }
  function closeSearch() { modal.hidden = true; searchTerms = null; }

  document.getElementById("searchBtn").addEventListener("click", () => openSearch());
  document.getElementById("searchClose").addEventListener("click", closeSearch);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeSearch(); });
  input.addEventListener("input", () => { searchTerms = null; runSearch(input.value); });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); }
    if (e.key === "Escape" && !modal.hidden) closeSearch();
  });

  document.getElementById("themeBtn").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "paper" ? "night" : "paper";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("wx-theme", next); } catch (e) {}
    document.querySelector('meta[name="theme-color"]').setAttribute("content", next === "night" ? "#121417" : "#f4f1ea");
  });

  document.getElementById("menuBtn").addEventListener("click", () => {
    const menu = document.getElementById("mobileMenu");
    menu.hidden = !menu.hidden;
  });
  document.getElementById("mobileMenu").addEventListener("click", (e) => {
    if (e.target.tagName === "A") document.getElementById("mobileMenu").hidden = true;
  });

  document.getElementById("year").textContent = new Date().getFullYear();
  (function applySiteChrome() {
    const name = String(SITE.name || "").trim() || "晚风小站";
    document.title = name + " · Personal Blog";
    const bn = document.querySelector(".brand-name");
    if (bn) bn.textContent = name;
    const fn = document.getElementById("footerName");
    if (fn) fn.textContent = name;
    const md = document.querySelector('meta[name="description"]');
    if (md && SITE.description) md.setAttribute("content", name + " —— " + SITE.description);
  })();
  window.addEventListener("hashchange", route);
  route();
})();
