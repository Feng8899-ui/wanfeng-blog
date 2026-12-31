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

  /* ---------------- 日历：可翻月，标记文章 / 演出 / 旅行 ---------------- */

  const cal2 = (n) => String(n).padStart(2, "0");
  const calView = { y: 0, m: 0, sel: "" };
  let calIndexCache = null;

  const CAL_KINDS = [
    { key: "p", cls: "d-p", name: "文章" },
    { key: "c", cls: "d-c", name: "演出" },
    { key: "t", cls: "d-t", name: "旅行" }
  ];

  function calNow() {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() };
  }

  // 解析单个日期：2025-06-21 / 2025-06 / 2025
  function calYMD(part) {
    const s = String(part || "").trim().replace(/日|号/g, "");
    let m = s.match(/^(\d{4})\s*[-./年]\s*(\d{1,2})\s*[-./月]\s*(\d{1,2})$/);
    if (m) return { y: +m[1], m: +m[2], d: +m[3] };
    m = s.match(/^(\d{4})\s*[-./年]\s*(\d{1,2})\s*月?$/);
    if (m) return { y: +m[1], m: +m[2], d: 0 };
    m = s.match(/^(\d{4})\s*年?$/);
    if (m) return { y: +m[1], m: 0, d: 0 };
    return null;
  }

  // 把 2025-06-21 / 2025-06-21/22 / 2025-12-26~2026-01-13 / 2025-06 展开成日与月
  function calExpand(raw) {
    const days = [], months = [];
    const addDay = (y, m, d) => {
      if (!y || !(m >= 1 && m <= 12) || !(d >= 1 && d <= 31)) return;
      const k = y + "-" + cal2(m) + "-" + cal2(d);
      if (days.indexOf(k) < 0) days.push(k);
    };
    const addMonth = (y, m) => {
      if (!y || !(m >= 1 && m <= 12)) return;
      const k = y + "-" + cal2(m);
      if (months.indexOf(k) < 0) months.push(k);
    };
    let s = String(raw || "").trim();
    if (!s) return { days, months };
    s = s.replace(/／/g, "/").replace(/．/g, ".").replace(/～/g, "~").replace(/[—–]/g, "~").replace(/至|到/g, "~");

    // 整串就是一个日期（含 2025/6/21 这种用斜杠写的写法）
    const whole = calYMD(s);
    if (whole) {
      if (whole.d) addDay(whole.y, whole.m, whole.d);
      else if (whole.m) addMonth(whole.y, whole.m);
      return { days, months };
    }

    if (s.indexOf("~") >= 0) {
      const seg = s.split("~").map((t) => t.trim()).filter(Boolean);
      if (seg.length === 2) {
        const a = calYMD(seg[0]);
        let b = calYMD(seg[1]);
        if (a && !b) {
          const t = seg[1];
          if (/^\d{1,2}$/.test(t)) b = { y: a.y, m: a.m, d: +t };
          else {
            const md = t.match(/^(\d{1,2})\s*[-./月]\s*(\d{1,2})$/);
            if (md) b = { y: a.y, m: +md[1], d: +md[2] };
          }
        }
        if (a && b && a.d && b.d) {
          const s0 = new Date(a.y, a.m - 1, a.d);
          const span = Math.round((new Date(b.y, b.m - 1, b.d) - s0) / 86400000);
          if (span >= 0 && span <= 62) {
            for (let i = 0; i <= span; i++) {
              const t = new Date(a.y, a.m - 1, a.d + i);
              addDay(t.getFullYear(), t.getMonth() + 1, t.getDate());
            }
          } else {
            addDay(a.y, a.m, a.d);
            addDay(b.y, b.m, b.d);
          }
        } else if (a && b && !a.d && !b.d) {
          addMonth(a.y, a.m);
          addMonth(b.y, b.m);
        } else if (a) {
          if (a.d) addDay(a.y, a.m, a.d); else addMonth(a.y, a.m);
        }
        return { days, months };
      }
    }

    let prev = null;
    s.split("/").map((t) => t.trim()).filter(Boolean).forEach((part) => {
      const p = calYMD(part);
      if (p) {
        prev = p;
        if (p.d) addDay(p.y, p.m, p.d);
        else if (p.m) addMonth(p.y, p.m);
        return;
      }
      if (/^\d{1,2}$/.test(part) && prev && prev.d) addDay(prev.y, prev.m, +part);
    });
    return { days, months };
  }

  // 建立索引：日期 -> { p: 文章, c: 演出, t: 旅行 }；只记到月份的挂到 "YYYY-MM-00"
  function calIndex() {
    if (calIndexCache) return calIndexCache;
    const map = {};
    const put = (key, kind, item) => {
      if (!map[key]) map[key] = { p: [], c: [], t: [] };
      map[key][kind].push(item);
    };
    const putAll = (raw, kind, item) => {
      const e = calExpand(raw);
      e.days.forEach((k) => put(k, kind, item));
      e.months.forEach((k) => put(k + "-00", kind, item));
    };
    const posts = (typeof POSTS !== "undefined" && Array.isArray(POSTS)) ? POSTS : [];
    posts.forEach((p) => putAll(p.date, "p", { label: p.title || "文章", href: "#/post/" + p.id }));
    getConcerts().forEach((c) => putAll(c.date, "c", {
      label: [c.city, c.title].filter(Boolean).join(" · ") || "演出",
      href: "#/concerts"
    }));
    getTravels().forEach((c) => putAll(c.date, "t", {
      label: [c.city, c.spot].filter(Boolean).join(" · ") || "旅行",
      href: "#/travels"
    }));
    calIndexCache = map;
    return map;
  }

  function calItemHTML(it, kindCls, dateText) {
    return `<a class="cal-item" href="${it.href}" title="${esc(it.label)}">
      <i class="cal-dot ${kindCls}"></i>
      <span class="ci-txt">${esc(it.label)}</span>
      ${dateText ? `<span class="ci-date">${esc(dateText)}</span>` : ""}
    </a>`;
  }

  function calInnerHTML() {
    const now = calNow();
    if (!calView.y) { calView.y = now.y; calView.m = now.m; }
    const y = calView.y, m = calView.m;
    const idx = calIndex();
    const first = new Date(y, m - 1, 1);
    const start = (first.getDay() + 6) % 7;
    const total = new Date(y, m, 0).getDate();
    const wd = ["一", "二", "三", "四", "五", "六", "日"];
    let cells = wd.map((w) => `<span class="wd">${w}</span>`).join("");
    for (let i = 0; i < start; i++) cells += `<span class="day is-empty"></span>`;
    for (let d = 1; d <= total; d++) {
      const key = y + "-" + cal2(m) + "-" + cal2(d);
      const g = idx[key];
      const n = g ? g.p.length + g.c.length + g.t.length : 0;
      const isToday = (y === now.y && m === now.m && d === now.d);
      const dots = g ? CAL_KINDS.filter((k) => g[k.key].length).map((k) => `<i class="cal-dot ${k.cls}"></i>`).join("") : "";
      cells += `<button type="button" class="day${isToday ? " today" : ""}${calView.sel === key ? " is-sel" : ""}${n ? " has" : ""}" data-cal-day="${key}"${n ? ` title="${n} 条记录"` : ""}><span class="dn">${d}</span><span class="dm">${dots}</span></button>`;
    }

    const prefix = y + "-" + cal2(m) + "-";
    const monthItems = [];
    Object.keys(idx).forEach((k) => {
      if (k.indexOf(prefix) !== 0) return;
      CAL_KINDS.forEach((kind) => {
        idx[k][kind.key].forEach((it) => monthItems.push({ it: it, cls: kind.cls, key: k }));
      });
    });
    monthItems.sort((a, b) => a.key.localeCompare(b.key));

    let panel;
    if (calView.sel) {
      const g = idx[calView.sel] || { p: [], c: [], t: [] };
      const selItems = [];
      CAL_KINDS.forEach((kind) => g[kind.key].forEach((it) => selItems.push({ it: it, cls: kind.cls })));
      const md = calView.sel.slice(5);
      panel = `<div class="cal-panel-head"><b>${+md.slice(0, 2)}月${+md.slice(3, 5)}日</b><button type="button" class="cal-clear" data-cal-day="">看整月</button></div>` +
        (selItems.length
          ? selItems.map((x) => calItemHTML(x.it, x.cls, "")).join("")
          : `<div class="cal-empty">这一天没有记录。</div>`);
    } else if (monthItems.length) {
      panel = `<div class="cal-panel-head"><b>${m}月记事</b><span>${monthItems.length} 条</span></div>` +
        monthItems.map((x) => calItemHTML(x.it, x.cls, x.key.slice(8) === "00" ? "" : x.key.slice(5))).join("");
    } else {
      panel = `<div class="cal-empty">这个月没有记录，翻翻别的月份。</div>`;
    }

    const isOther = (y !== now.y || m !== now.m);
    return `<div class="cal-head">
        <button type="button" class="cal-nav" data-cal-nav="-1" aria-label="上个月">‹</button>
        <strong>${y}年${m}月</strong>
        <button type="button" class="cal-nav" data-cal-nav="1" aria-label="下个月">›</button>
        ${isOther ? `<button type="button" class="cal-chip cal-today" data-cal-today>回本月</button>` : `<span class="cal-chip">日历</span>`}
      </div>
      <div class="cal-legend">${CAL_KINDS.map((k) => `<span><i class="cal-dot ${k.cls}"></i>${k.name}</span>`).join("")}</div>
      <div class="cal-grid">${cells}</div>
      <div class="cal-panel">${panel}</div>`;
  }

  function calendarHTML() {
    return `<section class="card tone-apricot cal-card skin-pad">${calInnerHTML()}</section>`;
  }

  function calRerender() {
    const box = document.querySelector(".cal-card");
    if (!box) return;
    box.innerHTML = calInnerHTML();
  }

  function calShift(delta) {
    const now = calNow();
    if (!calView.y) { calView.y = now.y; calView.m = now.m; }
    let m = calView.m + delta, y = calView.y;
    while (m < 1) { m += 12; y -= 1; }
    while (m > 12) { m -= 12; y += 1; }
    calView.y = y; calView.m = m; calView.sel = "";
    calRerender();
  }

  function calGoToday() {
    const now = calNow();
    calView.y = now.y; calView.m = now.m; calView.sel = "";
    calRerender();
  }

  function calPick(key) {
    calView.sel = (key && calView.sel !== key) ? key : "";
    calRerender();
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

  /* ---------------- 标签云：默认只露前 10 个，可展开 / 收起 ---------------- */

  const TAG_CLOUD_FOLD = 8;
  let tagCloudOpen = false;

  function tagCloudHTML() {
    const tags = (typeof TAGS !== "undefined" && Array.isArray(TAGS)) ? TAGS : [];
    const show = tagCloudOpen ? tags : tags.slice(0, TAG_CLOUD_FOLD);
    return `<div class="tag-cloud${tagCloudOpen ? " is-open" : ""}">${show.map((t) => `<button data-tag="${esc(t)}">${esc(t)}</button>`).join("")}</div>` +
      (tags.length > TAG_CLOUD_FOLD
        ? `<button type="button" class="tag-more" data-tag-toggle aria-expanded="${tagCloudOpen}">${tagCloudOpen ? "收起标签" : "展开全部 " + tags.length + " 个标签"}</button>`
        : "");
  }

  function bindTagClicks(scope) {
    if (!scope) return;
    scope.querySelectorAll("[data-tag]").forEach((b) => b.addEventListener("click", () => openSearch(b.dataset.tag)));
  }

  function renderTagCloud() {
    const box = document.getElementById("tagCloudWrap");
    if (!box) return;
    box.innerHTML = tagCloudHTML();
    bindTagClicks(box);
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
    return `<section class="card skill-card tone-mint skin-note">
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

  // 首页的「看过的演唱会」卡片：有 Key 时在卡片里直接显示足迹地图（懒加载），没 Key 时给配置提示
  function homeConcertHTML() {
    const list = getConcerts();
    if (!list.length) {
      return `<section class="card tone-coral home-concert home-concert-empty skin-stub skin-stub-c" id="homeConcert">
        <div class="home-concert-head">
          <div class="home-concert-title"><b>看过的演唱会</b><span>还没有记录</span></div>
          <a class="home-concert-more" href="#/concerts">去添加 →</a>
        </div>
        <p class="home-concert-tip">在 <a href="#/admin">写作后台 → 设置 → 演唱会地图</a> 里填上看过的场次，城市就会在这里点亮成一张足迹地图。</p>
      </section>`;
    }
    const cities = groupConcertsByCity(list);
    const unmapped = list.filter((c) => !c.coord || !c.city);
    const dated = list.filter((c) => c.sort);
    const latest = dated.length ? dated[0] : null;
    const key = getMapKey();
    let statusHTML;
    if (!key) {
      statusHTML = `<div>地图还没有配置腾讯地图 Key：在 <a href="#/admin">写作后台 → 设置 → 演唱会地图</a> 里填上，这里就会显示足迹地图；也可以先 <a href="#/concerts">看全部 ${list.length} 场 →</a></div>`;
    } else if (!cities.length) {
      statusHTML = `<div>还没有可以在地图上定位的城市：在 <a href="#/admin">写作后台</a> 里把城市改成内置城市名，或补上经纬度。</div>`;
    } else {
      statusHTML = `<div>正在加载地图…</div>`;
    }
    const latestText = latest
      ? `<b>${esc(concertDateText(latest.date))}</b> · ${esc([latest.city, latest.title || latest.venue].filter(Boolean).join(" "))}`
      : "还没有标注日期的场次";
    return `<section class="card tone-coral home-concert skin-stub skin-stub-c" id="homeConcert">
      <div class="home-concert-head">
        <div class="home-concert-title"><b>看过的演唱会</b><span>${cities.length} 个城市 · ${list.length} 场现场${unmapped.length ? ` · ${unmapped.length} 场待定位` : ""}</span></div>
        <a class="home-concert-more" href="#/concerts">足迹地图 →</a>
      </div>
      <div id="homeConcertMap" class="concert-map home-concert-map" hidden></div>
      <div id="homeConcertMapStatus" class="concert-map-status home-concert-status">${statusHTML}</div>
      <div class="home-concert-foot">
        <span>最近一场 ${latestText}</span>
        <a class="home-concert-link" href="#/concerts">全部 ${list.length} 场 →</a>
      </div>
    </section>`;
  }

  function initHomeConcertMap() {
    const key = getMapKey();
    if (!key) return;
    const cities = groupConcertsByCity(getConcerts());
    const card = document.getElementById("homeConcert");
    const mapEl = document.getElementById("homeConcertMap");
    if (!card || !mapEl || !cities.length) return;
    const start = () => {
      if (!document.body.contains(mapEl)) return;
      initConcertMap(key, cities, {
        mapId: "homeConcertMap",
        statusId: "homeConcertMapStatus",
        root: card,
        isHome: true,
        failNote: "点「足迹地图」可以看完整列表和时间线。"
      });
    };
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { io.disconnect(); start(); }
      }, { rootMargin: "180px" });
      io.observe(card);
    } else {
      start();
    }
  }

  // 首页的「去过的地方」卡片：和演唱会卡片同款，换一套青蓝色主题；没记录时给添加提示
  function homeTravelHTML() {
    const list = getTravels();
    if (!list.length) {
      return `<section class="card tone-teal home-concert home-concert-empty skin-stub skin-stub-t" id="homeTravel">
        <div class="home-concert-head">
          <div class="home-concert-title"><b>去过的地方</b><span>还没有记录</span></div>
          <a class="home-concert-more" href="#/travels">去添加 →</a>
        </div>
        <p class="home-concert-tip">在 <a href="#/admin">写作后台 → 设置 → 旅游地图</a> 里填上去过的地方，城市就会在这里连成一条旅行轨迹。</p>
      </section>`;
    }
    const cities = groupConcertsByCity(list);
    const unmapped = list.filter((c) => !c.coord || !c.city);
    const dated = list.filter((c) => c.sort);
    const latest = dated.length ? dated[0] : null;
    const key = getMapKey();
    let statusHTML;
    if (!key) {
      statusHTML = `<div>地图还没有配置腾讯地图 Key：在 <a href="#/admin">写作后台 → 设置 → 旅游地图</a> 里填上，这里就会显示旅行轨迹；也可以先 <a href="#/travels">看全部 ${list.length} 次 →</a></div>`;
    } else if (!cities.length) {
      statusHTML = `<div>还没有可以在地图上定位的城市：在 <a href="#/admin">写作后台</a> 里把城市改成内置城市名，或补上经纬度。</div>`;
    } else {
      statusHTML = `<div>正在加载地图…</div>`;
    }
    const latestText = latest
      ? `<b>${esc(concertDateText(latest.date))}</b> · ${esc([latest.city, latest.spot].filter(Boolean).join(" "))}`
      : "还没有标注日期的行程";
    return `<section class="card tone-teal home-concert skin-stub skin-stub-t" id="homeTravel">
      <div class="home-concert-head">
        <div class="home-concert-title"><b>去过的地方</b><span>${cities.length} 个城市 · ${list.length} 次旅行${unmapped.length ? ` · ${unmapped.length} 处待定位` : ""}</span></div>
        <a class="home-concert-more" href="#/travels">旅行足迹 →</a>
      </div>
      <div id="homeTravelMap" class="concert-map home-concert-map" hidden></div>
      <div id="homeTravelMapStatus" class="concert-map-status home-concert-status">${statusHTML}</div>
      <div class="home-concert-foot">
        <span>最近一次 ${latestText}</span>
        <a class="home-concert-link" href="#/travels">全部 ${list.length} 次 →</a>
      </div>
    </section>`;
  }

  function initHomeTravelMap() {
    const key = getMapKey();
    if (!key) return;
    const cities = groupConcertsByCity(getTravels());
    const card = document.getElementById("homeTravel");
    const mapEl = document.getElementById("homeTravelMap");
    if (!card || !mapEl || !cities.length) return;
    const start = () => {
      if (!document.body.contains(mapEl)) return;
      initConcertMap(key, cities, {
        ctxKey: "travel",
        palette: "travel",
        mapId: "homeTravelMap",
        statusId: "homeTravelMapStatus",
        root: card,
        isHome: true,
        failNote: "点「旅行足迹」可以看完整列表和时间线。"
      });
    };
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { io.disconnect(); start(); }
      }, { rootMargin: "180px" });
      io.observe(card);
    } else {
      start();
    }
  }

  function home() {
    const visible = POSTS.slice(0, 11);
    const playlist = getPlaylist();
    const startIdx = Math.max(0, playlist.findIndex((s) => s.title === TRACK.title && s.artist === TRACK.artist));
    const now = playlist[startIdx] || playlist[0];
    app.innerHTML = `<div class="home-grid">
      <aside class="col col-left">
        <section class="card tone-pink skin-polaroid">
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
        <section class="card tone-blue skin-deck">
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
          ${playlist.some((s) => /^assets\/audio\//.test(s.src || "")) ? `<div class="player-credit">音乐：Kevin MacLeod（<a href="https://incompetech.com/" target="_blank" rel="noopener">incompetech.com</a>）· <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></div>` : ""}
          <audio id="bgAudio"${now.src ? ` src="${esc(now.src)}"` : ""} preload="metadata"></audio>
        </section>
        ${skillsCardHTML()}
        ${calendarHTML()}
        <section class="card card-star">
          <div class="star-frame">
            <div class="stat-head">站点文章统计</div>
            <div class="stat-row"><span>已发布文章</span><b>${POSTS.length}</b></div>
            <div class="stat-row"><span>随笔条数</span><b>${NOTES.length}</b></div>
            <div class="stat-row"><span>标签数量</span><b>${TAGS.length}</b></div>
          </div>
        </section>
      </aside>
      <section class="col col-mid">
        <button class="searchbar tone-lemon skin-search" id="homeSearch">
          ${icon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>', 15)}
          <span>搜索文章、随笔……</span><span class="kbd">Ctrl K</span>
        </button>
        <section class="card list-card tone-lilac skin-paper">
          <div class="list-head"><h2>最近更新</h2><small>${POSTS.length} 篇文章</small></div>
          ${visible.map(postRow).join("")}
        </section>
      </section>
      <aside class="col col-right">
        <div class="skin-ticket-wrap"><section class="card tone-sage skin-ticket">
          <div class="stat-head">站点信息统计</div>
          <div class="stat-row"><span>建站时间</span><b>${SITE.since}</b></div>
          <div class="stat-row"><span>已运行</span><b>${daysSince(SITE.since)} 天</b></div>
          <div class="stat-row"><span>访问人数</span><b id="visitTotal" title="不同浏览器打开过本站的次数（站长自己不计入）">—</b></div>
          <div class="stat-row"><span>当前在线</span><b id="visitOnline" title="最近 1~2 分钟内正在浏览的人数（估算）">—</b></div>
          <div class="stat-sub">标签云</div>
          <div id="tagCloudWrap">${tagCloudHTML()}</div>
        </section></div>
        <div class="map-pair">
          ${homeConcertHTML()}
          ${homeTravelHTML()}
        </div>
      </aside>
    </div>`;
    document.getElementById("homeSearch").addEventListener("click", openSearch);
    bindTagClicks(app);
    app.querySelectorAll("[data-skill]").forEach((b) => b.addEventListener("click", () => {
      openSearch({ label: b.dataset.skill, terms: String(b.dataset.terms || "").split(/\s+/).filter(Boolean) });
    }));
    bindPlayer();
    initHomeConcertMap();
    initHomeTravelMap();
    initVisitStats();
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
    const nowCard = playBtn.closest(".card");
    audio.addEventListener("play", () => { playBtn.innerHTML = ICON_PAUSE; if (nowCard) nowCard.classList.add("is-playing"); });
    audio.addEventListener("pause", () => { playBtn.innerHTML = ICON_PLAY; if (nowCard) nowCard.classList.remove("is-playing"); });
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

  /* ---------------- 看过的演唱会地图 #/concerts ---------------- */

  // 城市中心坐标（GCJ-02，近似值，用于把城市点亮在地图上；场馆级定位可在数据里写 lat / lng）
  const CONCERT_CITIES = {
    "北京": [39.9042, 116.4074], "上海": [31.2304, 121.4737], "天津": [39.0842, 117.2010],
    "重庆": [29.5630, 106.5516], "广州": [23.1291, 113.2644], "深圳": [22.5431, 114.0579],
    "杭州": [30.2741, 120.1551], "南京": [32.0603, 118.7969], "苏州": [31.2989, 120.5853],
    "无锡": [31.4912, 120.3119], "常州": [31.8107, 119.9741], "南通": [31.9802, 120.8943],
    "徐州": [34.2044, 117.2858], "宁波": [29.8683, 121.5440], "温州": [27.9938, 120.6994],
    "嘉兴": [30.7461, 120.7555], "绍兴": [30.0303, 120.5802], "金华": [29.0791, 119.6474],
    "成都": [30.5728, 104.0668], "武汉": [30.5928, 114.3055], "西安": [34.3416, 108.9398],
    "长沙": [28.2282, 112.9388], "郑州": [34.7466, 113.6254], "济南": [36.6512, 117.1201],
    "青岛": [36.0671, 120.3826], "烟台": [37.4638, 121.4479], "沈阳": [41.8057, 123.4315],
    "大连": [38.9140, 121.6147], "哈尔滨": [45.8038, 126.5350], "长春": [43.8171, 125.3235],
    "石家庄": [38.0428, 114.5149], "保定": [38.8671, 115.4845], "唐山": [39.6304, 118.1802],
    "太原": [37.8706, 112.5489], "呼和浩特": [40.8424, 111.7490], "合肥": [31.8206, 117.2272],
    "福州": [26.0745, 119.2965], "厦门": [24.4798, 118.0894], "泉州": [24.8741, 118.6759],
    "南昌": [28.6820, 115.8579], "南宁": [22.8170, 108.3665], "桂林": [25.2742, 110.2991],
    "海口": [20.0440, 110.1999], "三亚": [18.2528, 109.5119], "贵阳": [26.6470, 106.6302],
    "昆明": [25.0389, 102.7183], "兰州": [36.0611, 103.8343], "西宁": [36.6171, 101.7782],
    "银川": [38.4872, 106.2309], "乌鲁木齐": [43.8256, 87.6168], "拉萨": [29.6520, 91.1721],
    "洛阳": [34.6197, 112.4540], "佛山": [23.0215, 113.1214], "东莞": [23.0207, 113.7518],
    "珠海": [22.2707, 113.5767], "中山": [22.5170, 113.3928], "惠州": [23.1115, 114.4152],
    "汕头": [23.3541, 116.6819], "衡阳": [26.8938, 112.5719], "株洲": [27.8274, 113.1339],
    "湘潭": [27.8297, 112.9441], "岳阳": [29.3571, 113.1289], "常德": [29.0316, 111.6984],
    "郴州": [25.7705, 113.0147], "益阳": [28.5539, 112.3551], "娄底": [27.7001, 111.9945],
    "邵阳": [27.2389, 111.4677], "永州": [26.4204, 111.6133], "怀化": [27.5698, 110.0016],
    "张家界": [29.1170, 110.4792],
    "中国香港": [22.3193, 114.1694], "中国澳门": [22.1987, 113.5439],
    "中国台北": [25.0330, 121.5654]
  };

  // 旅游常见目的地坐标（近似中心点，GCJ-02 / 境外为 WGS84 近似值）：
  // 和上面的城市表一起用于「旅游地图」；没收录的地方仍可在数据里写 lat / lng
  const TRAVEL_CITIES = {
    // 国内热门目的地
    "大理": [25.6065, 100.2676], "丽江": [26.8550, 100.2278], "香格里拉": [27.8290, 99.7060],
    "西双版纳": [22.0070, 100.7970], "腾冲": [25.0200, 98.4970], "九寨沟": [33.2600, 103.9180],
    "稻城": [29.0370, 100.2980], "康定": [30.0500, 101.9600], "峨眉山": [29.5520, 103.4840],
    "乐山": [29.5520, 103.7650], "都江堰": [31.0000, 103.6200], "黄山": [30.1330, 118.1680],
    "宏村": [30.0030, 117.9880], "婺源": [29.2480, 117.8610], "景德镇": [29.2690, 117.1780],
    "庐山": [29.5720, 115.9830], "凤凰": [27.9480, 109.6000], "恩施": [30.2720, 109.4880],
    "阳朔": [24.7780, 110.4970], "北海": [21.4810, 109.1200], "万宁": [18.8000, 110.3900],
    "敦煌": [40.1420, 94.6620], "嘉峪关": [39.7720, 98.2890], "张掖": [38.9250, 100.4490],
    "青海湖": [36.9000, 100.2000], "茶卡": [36.7800, 99.0800], "喀什": [39.4700, 75.9900],
    "伊宁": [43.9090, 81.3240], "喀纳斯": [48.7000, 87.0300], "吐鲁番": [42.9510, 89.1900],
    "呼伦贝尔": [49.2110, 119.7650], "满洲里": [49.5980, 117.3790], "阿尔山": [47.1770, 119.9430],
    "锡林郭勒": [43.9330, 116.0470], "长白山": [42.1000, 128.0600], "延吉": [42.8910, 129.5090],
    "雪乡": [44.3300, 128.9200], "漠河": [52.9720, 122.5380], "威海": [37.5130, 122.1200],
    "蓬莱": [37.8110, 120.7620], "泰山": [36.2550, 117.1000], "曲阜": [35.5810, 116.9870],
    "平遥": [37.1890, 112.1760], "五台山": [38.9800, 113.5900], "开封": [34.7970, 114.3070],
    "登封": [34.4590, 113.0500], "神农架": [31.7450, 110.6760], "武当山": [32.4000, 111.0000],
    "宜昌": [30.6920, 111.2860], "安顺": [25.9900, 105.6800], "荔波": [25.4120, 107.8860],
    "西江千户苗寨": [26.4970, 108.1730], "梵净山": [27.9100, 108.7000], "镇远": [27.0500, 108.4300],
    "乌镇": [30.7450, 120.4850], "西塘": [30.9450, 120.8900], "普陀山": [30.0100, 122.3900],
    "千岛湖": [29.6000, 119.0200], "雁荡山": [28.3700, 121.0500], "武夷山": [27.7300, 117.6800],
    "鼓浪屿": [24.4470, 118.0670], "平潭": [25.5000, 119.7900], "高雄": [22.6270, 120.3020],
    "花莲": [23.9770, 121.6040], "垦丁": [21.9460, 120.7990], "日月潭": [23.8580, 120.9150],
    "九份": [25.1100, 121.8440], "林芝": [29.6490, 94.3620], "日喀则": [29.2670, 88.8810],
    "双月湾": [22.5800, 114.8300], "九江": [29.7110, 116.0010],
    // 境外热门目的地
    "东京": [35.6762, 139.6503], "大阪": [34.6937, 135.5023], "京都": [35.0116, 135.7681],
    "奈良": [34.6851, 135.8048], "北海道": [43.0618, 141.3545], "札幌": [43.0618, 141.3545],
    "冲绳": [26.2124, 127.6809], "首尔": [37.5665, 126.9780], "济州岛": [33.4996, 126.5312],
    "釜山": [35.1796, 129.0756], "曼谷": [13.7563, 100.5018], "清迈": [18.7883, 98.9853],
    "普吉岛": [7.8804, 98.3923], "新加坡": [1.3521, 103.8198], "吉隆坡": [3.1390, 101.6869],
    "巴厘岛": [-8.6705, 115.2126], "河内": [21.0278, 105.8342], "胡志明": [10.8231, 106.6297],
    "暹粒": [13.3671, 103.8448], "马尔代夫": [4.1755, 73.5093], "迪拜": [25.2048, 55.2708],
    "伊斯坦布尔": [41.0082, 28.9784], "莫斯科": [55.7558, 37.6173], "圣彼得堡": [59.9343, 30.3351],
    "巴黎": [48.8566, 2.3522], "伦敦": [51.5074, -0.1278], "罗马": [41.9028, 12.4964],
    "米兰": [45.4642, 9.1900], "威尼斯": [45.4408, 12.3155], "巴塞罗那": [41.3874, 2.1686],
    "马德里": [40.4168, -3.7038], "阿姆斯特丹": [52.3676, 4.9041], "苏黎世": [47.3769, 8.5417],
    "维也纳": [48.2082, 16.3738], "布拉格": [50.0755, 14.4378], "雅典": [37.9838, 23.7275],
    "开罗": [30.0444, 31.2357], "雷克雅未克": [64.1466, -21.9426], "纽约": [40.7128, -74.0060],
    "洛杉矶": [34.0522, -118.2437], "旧金山": [37.7749, -122.4194], "西雅图": [47.6062, -122.3321],
    "拉斯维加斯": [36.1699, -115.1398], "温哥华": [49.2827, -123.1207], "多伦多": [43.6532, -79.3832],
    "悉尼": [-33.8688, 151.2093], "墨尔本": [-37.8136, 144.9631], "奥克兰": [-36.8485, 174.7633]
  };

  // 港澳台统一写成「中国香港 / 中国澳门 / 中国台北」
  const CITY_ALIAS = {
    "香港": "中国香港", "中国香港": "中国香港",
    "澳门": "中国澳门", "中国澳门": "中国澳门",
    "台北": "中国台北", "台湾": "中国台北", "中国台北": "中国台北"
  };

  const CONCERT_PIN_COLORS = ["#a84f66", "#4a66a8", "#357d5e", "#9c5a28", "#6b52a4", "#257c8b", "#8a6f24", "#5d7436"];

  function normalizeCity(raw) {
    const s = String(raw || "").trim().replace(/\s+/g, "");
    if (!s) return "";
    if (CITY_ALIAS[s]) return CITY_ALIAS[s];
    const stripped = s.replace(/市$/, "");
    if (CITY_ALIAS[stripped]) return CITY_ALIAS[stripped];
    return stripped;
  }

  // 按名字长度从长到短匹配，避免「北海道」被「北海」抢先命中
  let CITY_COORD_KEYS = null;
  function cityCoord(city) {
    const c = String(city || "").trim();
    if (!c) return null;
    if (CONCERT_CITIES[c]) return CONCERT_CITIES[c];
    if (TRAVEL_CITIES[c]) return TRAVEL_CITIES[c];
    if (!CITY_COORD_KEYS) {
      CITY_COORD_KEYS = Object.keys(CONCERT_CITIES).concat(Object.keys(TRAVEL_CITIES))
        .sort((a, b) => b.length - a.length);
    }
    for (let i = 0; i < CITY_COORD_KEYS.length; i++) {
      const k = CITY_COORD_KEYS[i];
      if (c.indexOf(k) >= 0) return CONCERT_CITIES[k] || TRAVEL_CITIES[k];
    }
    return null;
  }

  function concertDateText(d) {
    const s = String(d || "").trim();
    if (!s) return "";
    return s
      .replace(/(\d{4})-(\d{2})-(\d{2})/g, "$1.$2.$3")
      .replace(/(\d{4})-(\d{2})(?![\d.])/g, "$1.$2");
  }

  // 排序 / 分组用的起始日期：2025-06-21/22 → 2025-06-21；2025-12 → 2025-12-00；没有日期 → ""
  function concertSortKey(d) {
    const m = String(d || "").trim().match(/^(\d{4})(?:[-./](\d{1,2}))?(?:[-./](\d{1,2}))?/);
    if (!m) return "";
    return m[1] + "-" + String(m[2] || "00").padStart(2, "0") + "-" + String(m[3] || "00").padStart(2, "0");
  }

  function cleanPlaceNote(n) {
    n = String(n || "").trim();
    return /^(待填|待补充?|待定|暂无|无|TBD|-)$/i.test(n) ? "" : n;
  }

  function placeHasLatLng(c) {
    return c.lat !== "" && c.lat != null && c.lng !== "" && c.lng != null &&
      isFinite(Number(c.lat)) && isFinite(Number(c.lng)) &&
      Math.abs(Number(c.lat)) <= 90 && Math.abs(Number(c.lng)) <= 180;
  }

  // 同日期时保持数据里的原始录入顺序（例如「昆明 大理 丽江」按先后连线，而不是按城市名排序）
  function placeIdxTie(a, b) {
    if (a && b && a.idx != null && b.idx != null) return a.idx - b.idx;
    return String((a && a.city) || "").localeCompare(String((b && b.city) || ""));
  }

  function sortPlaceList(list) {
    list.sort((a, b) => {
      if (a.sort && b.sort) return b.sort.localeCompare(a.sort) || placeIdxTie(a, b);
      if (a.sort) return -1;
      if (b.sort) return 1;
      return placeIdxTie(a, b);
    });
    return list;
  }

  function getConcerts() {
    const raw = (typeof CONCERTS !== "undefined" && Array.isArray(CONCERTS)) ? CONCERTS : [];
    const list = [];
    raw.forEach((c, i) => {
      if (!c) return;
      const city = normalizeCity(c.city);
      if (!city && !c.title && !c.venue) return;
      const coord = placeHasLatLng(c) ? [Number(c.lat), Number(c.lng)] : cityCoord(city);
      const date = String(c.date || "").trim();
      list.push({
        id: String(c.id || ("concert-" + i)),
        idx: i,
        date: date,
        sort: concertSortKey(date),
        city: city,
        venue: String(c.venue || "").trim(),
        title: String(c.title || "").trim(),
        note: cleanPlaceNote(c.note),
        coord: coord
      });
    });
    return sortPlaceList(list);
  }

  // 旅游记录：{ date, city, spot, note, lat?, lng? }，城市坐标自动取内置城市 / 旅游目的地表
  function getTravels() {
    const raw = (typeof TRAVELS !== "undefined" && Array.isArray(TRAVELS)) ? TRAVELS : [];
    const list = [];
    raw.forEach((c, i) => {
      if (!c) return;
      const city = normalizeCity(c.city);
      if (!city && !c.spot && !c.note) return;
      const coord = placeHasLatLng(c) ? [Number(c.lat), Number(c.lng)] : cityCoord(city);
      const date = String(c.date || "").trim();
      list.push({
        id: String(c.id || ("travel-" + i)),
        idx: i,
        date: date,
        sort: concertSortKey(date),
        city: city,
        spot: String(c.spot || "").trim(),
        note: cleanPlaceNote(c.note),
        coord: coord
      });
    });
    return sortPlaceList(list);
  }

  function groupConcertsByCity(list) {
    const map = {};
    const names = [];
    list.forEach((c) => {
      if (!c.coord || !c.city) return;
      if (!map[c.city]) { map[c.city] = { city: c.city, coord: c.coord, items: [] }; names.push(c.city); }
      map[c.city].items.push(c);
    });
    names.sort((a, b) => String((map[b].items[0] || {}).sort || "").localeCompare(String((map[a].items[0] || {}).sort || "")) || placeIdxTie(map[a].items[0], map[b].items[0]));
    return names.map((n) => map[n]);
  }

  function markerIcon(color) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40">` +
      `<path d="M16 1.5C8.6 1.5 2.5 7.6 2.5 15c0 9.8 13.5 23.5 13.5 23.5S29.5 24.8 29.5 15C29.5 7.6 23.4 1.5 16 1.5z" fill="${color}" stroke="#fff" stroke-width="2"/>` +
      `<circle cx="16" cy="15" r="5" fill="#fff"/></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  // 腾讯地图 Key：不内嵌任何有效密钥，由站长在写作后台「设置 → 演唱会地图」里填自己的 Key
  const TMAP_KEY_RE = /^[A-Za-z0-9_-]{12,}$/;
  const TMAP_KEY_PLACEHOLDER = "请到腾讯位置服务平台官网申请自己的 key 后替换此处占位符";

  function getMapKey() {
    const k = String((typeof SITE !== "undefined" && SITE && SITE.tmapKey) || "").trim();
    return TMAP_KEY_RE.test(k) ? k : "";
  }

  let tmapLoading = null, tmapLoadingKey = "";
  function loadTMap(key) {
    if (window.TMap && typeof window.TMap.Map === "function") return Promise.resolve(window.TMap);
    if (tmapLoading && tmapLoadingKey === key) return tmapLoading;
    tmapLoadingKey = key;
    tmapLoading = new Promise((resolve, reject) => {
      let script = document.getElementById("tmap-sdk");
      const done = (ok) => {
        if (window.TMap && typeof window.TMap.Map === "function") resolve(window.TMap);
        else reject(new Error(ok ? "地图脚本没有就绪" : "地图脚本加载失败"));
      };
      if (!script) {
        script = document.createElement("script");
        script.id = "tmap-sdk";
        script.async = true;
        script.src = "https://map.qq.com/api/gljs?v=1.exp&key=" + encodeURIComponent(key);
        document.head.appendChild(script);
      }
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        if (ok && script) script.setAttribute("data-loaded", "1");
        else if (!ok && script && script.parentNode) { try { script.parentNode.removeChild(script); } catch (e) {} }
        done(ok);
      };
      script.addEventListener("load", () => finish(true));
      script.addEventListener("error", () => finish(false));
      if (script.getAttribute("data-loaded") === "1") finish(true);
      else setTimeout(() => finish(false), 9000);
    }).catch((err) => { tmapLoading = null; throw err; });
    return tmapLoading;
  }

  // 一张地图一个上下文：演唱会（concert）和旅行（travel）各用各的，首页同时开两张地图也互不干扰
  const mapCtxs = {};
  const pendingMapCity = {};

  function cleanupConcertMap() {
    Object.keys(mapCtxs).forEach((k) => {
      const ctx = mapCtxs[k];
      delete mapCtxs[k];
      try { ctx.route && ctx.route.destroy && ctx.route.destroy(); } catch (e) {}
      try { ctx.infoWindow && ctx.infoWindow.destroy && ctx.infoWindow.destroy(); } catch (e) {}
      try { ctx.markers && ctx.markers.destroy && ctx.markers.destroy(); } catch (e) {}
      try { ctx.map && ctx.map.destroy && ctx.map.destroy(); } catch (e) {}
    });
    Object.keys(pendingMapCity).forEach((k) => { delete pendingMapCity[k]; });
  }

  function cityPopupHTML(item, kind) {
    const travel = kind === "travel";
    const rows = item.items.map((c) => `<li>
        <span class="ci-date">${esc(concertDateText(c.date) || "日期未记")}</span>
        <b>${esc(travel ? (c.spot || c.city + " 旅行") : (c.title || (c.venue ? c.venue + " 的现场" : "演唱会")))}</b>
        ${!travel && c.venue ? `<em>${esc(c.venue)}</em>` : ""}
        ${c.note ? `<p>${esc(c.note)}</p>` : ""}
      </li>`).join("");
    return `<div class="concert-popup">
      <div class="concert-popup-head"><b>${esc(item.city)}</b><span>${item.items.length} ${travel ? "次" : "场"}</span></div>
      <ul>${rows}</ul>
    </div>`;
  }

  function focusMapCity(ctxKey, city) {
    const ctx = mapCtxs[ctxKey];
    if (!ctx || !city) return false;
    const item = (ctx.cities || []).find((c) => c.city === city);
    if (!item || !item.coord) return false;
    try {
      const pos = new window.TMap.LatLng(item.coord[0], item.coord[1]);
      ctx.infoWindow.setPosition(pos);
      ctx.infoWindow.setContent(cityPopupHTML(item, ctx.kind));
      ctx.infoWindow.open();
      ctx.map.setCenter(pos);
      ctx.map.setZoom(10);
      ctx.route && ctx.route.setFocus && ctx.route.setFocus(item.city);
    } catch (e) {}
    (ctx.root || app).querySelectorAll(".concert-city-chip").forEach((b) => b.classList.toggle("active", b.dataset.city === item.city));
    return true;
  }

  /* ---------------- 演唱会足迹轨迹：一条会自己走路的折线 ---------------- */

  // 相邻两个城市之间用二次贝塞尔弧线连起来，统一向行进方向的右侧鼓出一点，
  // 这样折返的路线（长沙 → 广州 → 衡阳）不会叠成一条线；长度都按墨卡托平面上的弧长算，
  // 缩放地图不会改变行走节奏。轨迹是一层盖在地图上的 2D canvas，每帧用 projectToContainer 对齐像素。
  const ROUTE_CFG = {
    bend: 0.36,      // 控制点偏移 = 弦长 × bend，视觉上弧线鼓出约 bend / 2
    samples: 36,     // 每段弧线的采样段数
    lead: 560,       // 出发前在起点停一下（ms）
    rest: 900,       // 到站后停一下（ms）
    hold: 2500,      // 走完后把整条线留一会儿（ms）
    fade: 640,       // 淡出后重新出发（ms）
    walkBase: 1200,  // 每段行走的固定时长（ms）
    walkSpan: 2800,  // 按弧长比例增加的时长（ms）
    ripple: 900,     // 到站水波纹时长（ms）
    ease: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  };

  // 轨迹配色：演唱会用珊瑚→玫红（tone-coral），旅行用青绿→靛蓝（tone-blue / tone-aqua）
  const ROUTE_PALETTES = {
    concert: {
      guide: "rgba(168, 80, 58, 0.58)",
      from: "#d96b43", mid: "#c75350", to: "#a84f66",
      ring: "#c2503a", tail: "#d2603f",
      glow: "214, 98, 64",
      core: ["#f0905f", "#d15a45", "#a8435f"]
    },
    travel: {
      guide: "rgba(37, 124, 139, 0.55)",
      from: "#3fa7a8", mid: "#3b86b8", to: "#4a66a8",
      ring: "#257c8b", tail: "#2f95a3",
      glow: "47, 140, 170",
      core: ["#8ad6d8", "#3f9ab8", "#4a66a8"]
    }
  };

  function routeMercator(lat, lng) {
    return [
      (lng * Math.PI) / 180,
      -Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))
    ];
  }

  function routeLatLng(x, y) {
    return {
      lat: ((2 * Math.atan(Math.exp(-y)) - Math.PI / 2) * 180) / Math.PI,
      lng: (x * 180) / Math.PI
    };
  }

  // 足迹站点：按「首次点亮」的先后排序（同一城市多场只算一站），没有日期的排最后
  function concertRouteStops(cities) {
    const stops = [];
    (cities || []).forEach((c) => {
      if (!c || !c.coord) return;
      const dated = (c.items || []).filter((x) => x.sort).sort((a, b) => a.sort.localeCompare(b.sort) || placeIdxTie(a, b));
      const first = dated[0] || null;
      const firstSort = first ? first.sort : "";
      const firstIdx = first ? (first.idx != null ? first.idx : 999999) : 999999;
      stops.push({
        city: c.city,
        lat: Number(c.coord[0]),
        lng: Number(c.coord[1]),
        count: (c.items || []).length,
        firstSort: firstSort,
        firstIdx: firstIdx,
        firstYM: firstSort ? firstSort.slice(0, 4) + (firstSort.slice(5, 7) !== "00" ? "." + firstSort.slice(5, 7) : "") : "",
        firstDate: first ? concertDateText(first.date) : ""
      });
    });
    stops.sort((a, b) => (a.firstSort || "9999-99-99").localeCompare(b.firstSort || "9999-99-99") || a.firstIdx - b.firstIdx || a.city.localeCompare(b.city));
    return stops;
  }

  function buildRouteGeometry(stops) {
    const n = stops.length;
    const pts = [];
    const stopS = [];
    let total = 0;
    let prev = null;
    for (let i = 0; i < n - 1; i++) {
      const a = routeMercator(stops[i].lat, stops[i].lng);
      const b = routeMercator(stops[i + 1].lat, stops[i + 1].lng);
      const dx = b[0] - a[0], dy = b[1] - a[1];
      // 屏幕坐标里「行进方向的右侧」= (-dy, dx)
      const cx = (a[0] + b[0]) / 2 - dy * ROUTE_CFG.bend;
      const cy = (a[1] + b[1]) / 2 + dx * ROUTE_CFG.bend;
      const N = ROUTE_CFG.samples;
      stopS.push(total);
      for (let k = i === 0 ? 0 : 1; k <= N; k++) {
        const t = k / N, mt = 1 - t;
        const x = mt * mt * a[0] + 2 * mt * t * cx + t * t * b[0];
        const y = mt * mt * a[1] + 2 * mt * t * cy + t * t * b[1];
        if (prev) total += Math.hypot(x - prev.mx, y - prev.my);
        const ll = routeLatLng(x, y);
        const p = { lat: ll.lat, lng: ll.lng, mx: x, my: y, s: total };
        pts.push(p);
        prev = p;
      }
    }
    stopS.push(total);
    const totalS = total || 1;
    const stopFrac = stopS.map((s, i) => (i === stopS.length - 1 ? 1 : s / totalS));

    const phases = [];
    let t = 0;
    phases.push({ type: "lead", start: 0, dur: ROUTE_CFG.lead, stop: 0 });
    t = ROUTE_CFG.lead;
    for (let i = 0; i < n - 1; i++) {
      const dur = Math.round(ROUTE_CFG.walkBase + ROUTE_CFG.walkSpan * (stopFrac[i + 1] - stopFrac[i]));
      phases.push({ type: "walk", start: t, dur: dur, leg: i });
      t += dur;
      phases.push({ type: "rest", start: t, dur: ROUTE_CFG.rest, stop: i + 1 });
      t += ROUTE_CFG.rest;
    }
    phases.push({ type: "hold", start: t, dur: ROUTE_CFG.hold, stop: n - 1 });
    t += ROUTE_CFG.hold;
    phases.push({ type: "fade", start: t, dur: ROUTE_CFG.fade });
    t += ROUTE_CFG.fade;

    return { stops: stops, pts: pts, stopFrac: stopFrac, phases: phases, cycle: t };
  }

  // 按时间 T 取当前这一帧的轨迹状态：走到哪（p ∈ [0,1]）、淡出程度、正在响的水波纹
  function routeSample(geom, T) {
    const tt = ((T % geom.cycle) + geom.cycle) % geom.cycle;
    const phases = geom.phases;
    let ph = phases[phases.length - 1];
    for (let i = 0; i < phases.length; i++) {
      if (tt < phases[i].start + phases[i].dur) { ph = phases[i]; break; }
    }
    const e = Math.max(0, Math.min(1, (tt - ph.start) / ph.dur));
    let p = 1, fade = 1;
    if (ph.type === "lead") p = 0;
    else if (ph.type === "walk") {
      const a = geom.stopFrac[ph.leg], b = geom.stopFrac[ph.leg + 1];
      p = a + (b - a) * ROUTE_CFG.ease(e);
    } else if (ph.type === "rest") p = geom.stopFrac[ph.stop];
    else if (ph.type === "fade") fade = 1 - e;

    const ripples = [];
    const add = (stop, start) => {
      const age = tt - start;
      if (age >= 0 && age <= ROUTE_CFG.ripple) ripples.push({ stop: stop, e: age / ROUTE_CFG.ripple });
    };
    add(0, 0);
    phases.forEach((q) => { if (q.type === "rest") add(q.stop, q.start); });
    const hold = phases.find((q) => q.type === "hold");
    if (hold) {
      for (let k = 1; k * 850 < hold.dur; k++) add(hold.stop, hold.start + k * 850);
    }
    return { phase: ph, e: e, p: p, fade: fade, ripples: ripples, tt: tt };
  }

  function routeCaption(geom, sample, prefix) {
    const stops = geom.stops, ph = sample.phase;
    let text;
    if (ph.type === "lead") {
      text = "从 " + stops[0].city + " 出发" + (stops[0].firstYM ? " · " + stops[0].firstYM : "");
    } else if (ph.type === "walk") {
      const s = stops[ph.leg + 1];
      text = "前往 " + s.city + (s.firstYM ? " · " + s.firstYM : "");
    } else if (ph.type === "rest") {
      const s = stops[ph.stop];
      text = "第 " + (ph.stop + 1) + " 站 · " + s.city + (s.firstYM ? " · " + s.firstYM : "");
    } else {
      const a = stops[0].firstYM, b = stops[stops.length - 1].firstYM;
      text = "走完 " + stops.length + " 个城市" + (a && b && a !== b ? " · " + a + " → " + b : (b ? " · " + b : ""));
    }
    return (prefix || "") + text;
  }

  // 在累计像素长度 cum 上定位距离 s 处的点，同时返回它落在哪一段采样上（画部分路径用）
  function locateRoutePx(cum, xy, s) {
    const n = cum.length;
    if (s <= 0) return { x: xy[0].x, y: xy[0].y, idx: 0, t: 0 };
    if (s >= cum[n - 1]) return { x: xy[n - 1].x, y: xy[n - 1].y, idx: n - 1, t: 1 };
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= s) lo = mid; else hi = mid;
    }
    const seg = cum[hi] - cum[lo] || 1;
    const t = (s - cum[lo]) / seg;
    return {
      x: xy[lo].x + (xy[hi].x - xy[lo].x) * t,
      y: xy[lo].y + (xy[hi].y - xy[lo].y) * t,
      idx: lo, t: t
    };
  }

  // fitBounds 的留白：上方给图钉本身（高 38px）和轨迹状态条留位置，右侧给腾讯地图的指南针 / 缩放按钮留位置，
  // 这样最东边的城市（比如东京）不会压在地图控件下面
  function concertFitPadding(isHome, mapEl) {
    if (isHome) return { top: 40, bottom: 10, left: 14, right: 78 };
    const w = (mapEl && mapEl.clientWidth) || 674;
    if (w < 480) return { top: 86, bottom: 46, left: 24, right: 84 };
    return { top: 56, bottom: 52, left: 56, right: 88 };
  }

  // 自己算一遍 fitBounds 之后的 zoom（fitBounds 是带动画的，调用后马上读 getZoom 拿到的还是旧值）。
  // 腾讯地图 GL 用 256px 瓦片：像素 / 墨卡托单位 = 256 × 2^zoom / 2π，和 fitBounds 的结果一致。
  function routeFitZoom(stops, mapEl, padding) {
    const w = (mapEl && mapEl.clientWidth) || 674;
    const h = (mapEl && mapEl.clientHeight) || 440;
    const pad = typeof padding === "number"
      ? { top: padding, bottom: padding, left: padding, right: padding }
      : (padding || { top: 0, bottom: 0, left: 0, right: 0 });
    const usableW = Math.max(40, w - pad.left - pad.right);
    const usableH = Math.max(40, h - pad.top - pad.bottom);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    stops.forEach((s) => {
      const m = routeMercator(s.lat, s.lng);
      if (m[0] < minX) minX = m[0];
      if (m[0] > maxX) maxX = m[0];
      if (m[1] < minY) minY = m[1];
      if (m[1] > maxY) maxY = m[1];
    });
    const k = Math.min(usableW / Math.max(1e-9, maxX - minX), usableH / Math.max(1e-9, maxY - minY));
    return Math.log(k * 2 * Math.PI / 256) / Math.LN2;
  }

  function initConcertRoute(map, mapEl, cities, opts) {
    opts = opts || {};
    const stops = concertRouteStops(cities);
    if (stops.length < 2 || !mapEl || !window.TMap) return null;
    const geom = buildRouteGeometry(stops);
    const canvas = document.createElement("canvas");
    canvas.className = "concert-route-canvas";
    canvas.setAttribute("aria-hidden", "true");
    mapEl.appendChild(canvas);
    const c2d = canvas.getContext("2d");

    const reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const holdPhase = geom.phases.find((q) => q.type === "hold");
    const state = {
      T: reduce && holdPhase ? holdPhase.start + 10 : 0,
      paused: reduce,
      focus: "",
      fitZoom: routeFitZoom(stops, mapEl, concertFitPadding(!!opts.isHome, mapEl)),
      w: 0, h: 0, dpr: 0,
      lastKey: "", away: false, destroyed: false
    };

    const palette = ROUTE_PALETTES[opts.palette || "concert"] || ROUTE_PALETTES.concert;
    const bar = opts.isHome ? null : document.getElementById(opts.barId || "concertRouteBar");
    const barText = bar ? bar.querySelector(".concert-route-text") : null;
    const btnToggle = bar ? bar.querySelector('[data-route="toggle"]') : null;
    const btnReplay = bar ? bar.querySelector('[data-route="replay"]') : null;
    const onUnfocus = typeof opts.onUnfocus === "function" ? opts.onUnfocus : null;

    function syncBar(force, away) {
      if (!bar) return;
      if (reduce) { bar.hidden = true; return; }
      bar.hidden = false;
      let mode, text;
      if (away) {
        mode = "away";
        text = "已放大查看 · 点重播回到全程";
      } else {
        mode = state.paused ? "paused" : "walking";
        text = routeCaption(geom, routeSample(geom, state.T), state.paused ? "已暂停 · " : "");
      }
      const key = mode + "|" + text;
      if (!force && key === state.lastKey) return;
      state.lastKey = key;
      bar.dataset.mode = mode;
      if (barText) barText.textContent = text;
      if (btnToggle) {
        btnToggle.hidden = !!away;
        btnToggle.classList.toggle("is-play", state.paused);
        btnToggle.setAttribute("aria-label", state.paused ? "继续行走" : "暂停行走");
        btnToggle.title = state.paused ? "继续行走" : "暂停行走";
      }
    }

    function paint(T) {
      const w = mapEl.clientWidth, h = mapEl.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (state.w !== w || state.h !== h || state.dpr !== dpr) {
        state.w = w; state.h = h; state.dpr = dpr;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const ctx = c2d;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // 聚焦到某个城市或手动放得很大时，把轨迹藏起来，留出干净的城市视图；
      // 手动缩回全程附近（zoom ≤ fitZoom + 0.6）时自动恢复
      const z = map.getZoom();
      if (state.focus && state.fitZoom > 0 && z <= state.fitZoom + 0.6) {
        state.focus = "";
        if (onUnfocus) { try { onUnfocus(); } catch (e) {} }
      }
      const away = !!state.focus || (state.fitZoom > 0 && z > state.fitZoom + 1.5);
      syncBar(false, away);
      if (away) return;

      const pts = geom.pts, n = pts.length;
      const xy = new Array(n);
      const cum = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const q = map.projectToContainer(new window.TMap.LatLng(pts[i].lat, pts[i].lng));
        xy[i] = { x: q.x, y: q.y };
        if (i) cum[i] = cum[i - 1] + Math.hypot(xy[i].x - xy[i - 1].x, xy[i].y - xy[i - 1].y);
      }
      const totalPx = cum[n - 1] || 1;
      const sample = routeSample(geom, T);
      const p = sample.p, fade = sample.fade;
      const head = locateRoutePx(cum, xy, p * totalPx);

      const traceFull = () => {
        ctx.beginPath();
        ctx.moveTo(xy[0].x, xy[0].y);
        for (let i = 1; i < n; i++) ctx.lineTo(xy[i].x, xy[i].y);
      };
      const tracePart = () => {
        ctx.beginPath();
        ctx.moveTo(xy[0].x, xy[0].y);
        for (let i = 1; i <= head.idx; i++) ctx.lineTo(xy[i].x, xy[i].y);
        if (head.idx < n - 1) ctx.lineTo(head.x, head.y);
      };

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // 1）还没走到的路线：白色衬底 + 珊瑚色圆点虚线
      traceFull();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(255, 252, 247, 0.62)";
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = palette.guide;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([0.1, 9]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (p > 0.0005 && fade > 0.001) {
        ctx.save();
        ctx.globalAlpha = fade;

        // 2）已经走过的路线：白色衬底 + 从起色到终色的渐变实线
        tracePart();
        ctx.strokeStyle = "rgba(255, 252, 247, 0.96)";
        ctx.lineWidth = 7.5;
        ctx.stroke();
        const grad = ctx.createLinearGradient(xy[0].x, xy[0].y, xy[n - 1].x, xy[n - 1].y);
        grad.addColorStop(0, palette.from);
        grad.addColorStop(0.5, palette.mid);
        grad.addColorStop(1, palette.to);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3.8;
        ctx.stroke();
        // 沿线向前流动的小光点
        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([0.1, 16]);
        ctx.lineDashOffset = -((T * 0.024) % 16);
        ctx.stroke();
        ctx.setLineDash([]);

        // 3）光点身后的彗尾
        const sHead = p * totalPx;
        const tail = Math.min(64, sHead);
        for (let d = 4; d <= tail; d += 3) {
          const q = locateRoutePx(cum, xy, sHead - d);
          const k = 1 - d / 64;
          ctx.globalAlpha = fade * 0.34 * k * k;
          ctx.fillStyle = palette.tail;
          ctx.beginPath();
          ctx.arc(q.x, q.y, 1 + 4.5 * k, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = fade;

        // 4）到站水波纹
        sample.ripples.forEach((r) => {
          const sp = locateRoutePx(cum, xy, geom.stopFrac[r.stop] * totalPx);
          const er = 1 - Math.pow(1 - r.e, 3);
          ctx.save();
          ctx.globalAlpha = fade * (1 - r.e) * 0.6;
          ctx.strokeStyle = palette.ring;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 7 + 30 * er, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        });

        // 5）已经点亮的站点：白底珊瑚圈
        for (let i = 0; i < stops.length; i++) {
          if (p + 1e-4 < geom.stopFrac[i]) continue;
          const sp = locateRoutePx(cum, xy, geom.stopFrac[i] * totalPx);
          ctx.fillStyle = "#fffdf9";
          ctx.strokeStyle = palette.ring;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 4.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // 6）正在行走的光点：外发光 + 呼吸光环 + 白盘渐变芯
      if (fade > 0.001) {
        const hx = head.x, hy = head.y;
        ctx.save();
        ctx.globalAlpha = fade;
        const glow = ctx.createRadialGradient(hx, hy, 0, hx, hy, 26);
        glow.addColorStop(0, "rgba(" + palette.glow + ", 0.42)");
        glow.addColorStop(0.5, "rgba(" + palette.glow + ", 0.14)");
        glow.addColorStop(1, "rgba(" + palette.glow + ", 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(hx, hy, 26, 0, Math.PI * 2);
        ctx.fill();

        const ph = (T % 1500) / 1500;
        ctx.globalAlpha = fade * (1 - ph) * 0.5;
        ctx.strokeStyle = palette.ring;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hx, hy, 9 + 15 * ph, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = fade;
        ctx.shadowColor = "rgba(70, 32, 18, 0.32)";
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = "#fffdf9";
        ctx.beginPath();
        ctx.arc(hx, hy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        const core = ctx.createRadialGradient(hx - 1.6, hy - 1.8, 0.4, hx, hy, 5.4);
        core.addColorStop(0, palette.core[0]);
        core.addColorStop(0.6, palette.core[1]);
        core.addColorStop(1, palette.core[2]);
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(hx, hy, 5.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    let raf = 0, lastTs = 0;
    function tick(ts) {
      if (state.destroyed) return;
      raf = requestAnimationFrame(tick);
      const dt = lastTs ? Math.min(80, ts - lastTs) : 16;
      lastTs = ts;
      if (!state.paused && document.visibilityState !== "hidden") {
        state.T = (state.T + dt) % geom.cycle;
      }
      paint(state.T);
    }

    function replay() {
      if (state.destroyed) return;
      state.focus = "";
      state.paused = reduce;
      state.T = reduce && holdPhase ? holdPhase.start + 10 : 0;
      if (onUnfocus) { try { onUnfocus(); } catch (e) {} }
      try {
        if (window.TMap && window.TMap.LatLngBounds) {
          const bounds = new window.TMap.LatLngBounds();
          stops.forEach((s) => bounds.extend(new window.TMap.LatLng(s.lat, s.lng)));
          const padding = concertFitPadding(!!opts.isHome, mapEl);
          state.fitZoom = routeFitZoom(stops, mapEl, padding);
          map.fitBounds(bounds, { padding: padding });
        }
      } catch (e) {}
      syncBar(true, false);
    }

    function toggle() {
      if (reduce || state.destroyed) return;
      state.paused = !state.paused;
      syncBar(true, false);
    }

    function onToggle() { toggle(); }
    function onReplay() { replay(); }
    // 放大查看城市时整条状态条都可以点，点了就回到全程并重播
    function onBarClick(e) {
      if (e.target && e.target.closest && e.target.closest("button")) return;
      if (bar && bar.dataset.mode === "away") replay();
    }
    if (btnToggle) btnToggle.addEventListener("click", onToggle);
    if (btnReplay) btnReplay.addEventListener("click", onReplay);
    if (bar) bar.addEventListener("click", onBarClick);

    function destroy() {
      if (state.destroyed) return;
      state.destroyed = true;
      cancelAnimationFrame(raf);
      if (btnToggle) btnToggle.removeEventListener("click", onToggle);
      if (btnReplay) btnReplay.removeEventListener("click", onReplay);
      if (bar) { bar.removeEventListener("click", onBarClick); bar.hidden = true; bar.dataset.mode = ""; }
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }

    if (bar && reduce) bar.hidden = true;
    raf = requestAnimationFrame(tick);

    return {
      replay: replay,
      toggle: toggle,
      destroy: destroy,
      setFocus: function (city) {
        if (state.destroyed) return;
        state.focus = String(city || "");
        syncBar(true, !!state.focus);
      }
    };
  }

  function initConcertMap(key, cities, opts) {
    opts = opts || {};
    const ctxKey = opts.ctxKey || "concert";
    const mapEl = document.getElementById(opts.mapId || "concertMap");
    const statusEl = document.getElementById(opts.statusId || "concertMapStatus");
    const failNote = opts.failNote || "下面的城市列表与场次时间线照常可用。";
    return loadTMap(key).then((TMap) => {
      if (!mapEl || !document.body.contains(mapEl)) return false;
      mapEl.hidden = false;
      if (statusEl) statusEl.hidden = true;
      const center = cities[0] ? cities[0].coord : [35.86, 104.2];
      const map = new TMap.Map(mapEl, {
        center: new TMap.LatLng(center[0], center[1]),
        zoom: cities.length > 1 ? 5 : 9,
        viewMode: "2D"
      });
      const styles = {};
      CONCERT_PIN_COLORS.forEach((color, i) => {
        styles["pin" + i] = new TMap.MarkerStyle({ width: 30, height: 38, anchor: { x: 15, y: 38 }, src: markerIcon(color) });
      });
      const geometries = cities.map((c, i) => ({
        id: "city-" + i,
        styleId: "pin" + (i % CONCERT_PIN_COLORS.length),
        position: new TMap.LatLng(c.coord[0], c.coord[1]),
        properties: { city: c.city, count: c.items.length }
      }));
      const markers = geometries.length ? new TMap.MultiMarker({ map: map, id: "concert-markers", styles: styles, geometries: geometries }) : null;
      const infoWindow = new TMap.InfoWindow({
        map: map,
        position: new TMap.LatLng(center[0], center[1]),
        content: "",
        offset: { x: 0, y: -36 }
      });
      infoWindow.close();
      const ctx = { kind: ctxKey, map: map, markers: markers, infoWindow: infoWindow, cities: cities, root: opts.root || app, route: null };
      mapCtxs[ctxKey] = ctx;
      if (markers && markers.on) {
        markers.on("click", (evt) => {
          const city = evt && evt.geometry && evt.geometry.properties && evt.geometry.properties.city;
          if (city) focusMapCity(ctxKey, city);
        });
      }
      if (cities.length > 1 && TMap.LatLngBounds) {
        try {
          const bounds = new TMap.LatLngBounds();
          cities.forEach((c) => bounds.extend(new TMap.LatLng(c.coord[0], c.coord[1])));
          map.fitBounds(bounds, { padding: concertFitPadding(!!opts.isHome, mapEl) });
        } catch (e) {}
      }
      try {
        ctx.route = initConcertRoute(map, mapEl, cities, {
          isHome: !!opts.isHome,
          palette: opts.palette || "concert",
          barId: opts.barId || "concertRouteBar",
          onUnfocus: function () {
            try { infoWindow.close(); } catch (e) {}
            try {
              (ctx.root || app).querySelectorAll(".concert-city-chip.active").forEach((b) => b.classList.remove("active"));
            } catch (e) {}
          }
        });
      } catch (e) {}
      if (pendingMapCity[ctxKey] && !opts.isHome) {
        const want = pendingMapCity[ctxKey];
        delete pendingMapCity[ctxKey];
        focusMapCity(ctxKey, want);
      }
      return true;
    }).catch((err) => {
      if (statusEl && document.body.contains(statusEl)) {
        statusEl.hidden = false;
        statusEl.innerHTML = `<div>地图加载失败（${esc(String((err && err.message) || err))}）。请检查腾讯地图 Key 是否有效、是否配置了域名白名单，或稍后重试；${esc(failNote)}</div>`;
      }
      if (mapEl) mapEl.hidden = true;
      return false;
    });
  }

  function concerts() {
    cleanupConcertMap();
    const list = getConcerts();
    if (!list.length) {
      app.innerHTML = `<div class="page-head"><div class="page-kicker">LIVE / MAP</div><h1 class="page-title">看过的演唱会</h1><p class="page-desc">去过的城市、听过的现场，一个一个点亮在地图上。</p></div>
        <div class="card concert-empty">
          <b>地图还空着</b>
          <p>还没有记录看过的演唱会。打开 <a href="#/admin">写作后台 → 设置 → 演唱会地图</a>，一行填一场（日期 | 城市 | 场馆 | 演出 | 备注），保存后城市就会自动在地图上点亮。</p>
        </div>`;
      return;
    }
    const cities = groupConcertsByCity(list);
    const unmapped = list.filter((c) => !c.coord || !c.city);
    const countByCity = {};
    list.forEach((c) => { if (c.city) countByCity[c.city] = (countByCity[c.city] || 0) + 1; });
    const cityNames = Object.keys(countByCity);
    let topCity = "", topCount = 0;
    cityNames.forEach((n) => { if (countByCity[n] > topCount) { topCount = countByCity[n]; topCity = n; } });
    const dated = list.filter((c) => c.sort);
    const latest = dated.length ? dated[0].date : "";
    const first = dated.length ? dated[dated.length - 1].date : "";

    const years = [];
    const byYear = {};
    list.forEach((c) => {
      const y = c.sort ? c.sort.slice(0, 4) : "未标日期";
      if (!byYear[y]) { byYear[y] = []; years.push(y); }
      byYear[y].push(c);
    });

    const timelineHTML = years.map((y) => `
      <div class="group-title">${esc(y)}<span>${byYear[y].length} 场</span></div>
      <div class="card list-card tone-lilac concert-list">
        ${byYear[y].map((c) => {
          const clickable = !!(c.coord && c.city);
          return `<button type="button" class="concert-row${clickable ? "" : " no-coord"}"${clickable ? ` data-city="${esc(c.city)}"` : " disabled"}>
            <span class="concert-date">${esc(concertDateText(c.date) || "—")}</span>
            <span class="concert-main">
              <b>${esc(c.title || (c.venue ? c.venue + " 的现场" : c.city + " 演唱会"))}</b>
              <em>${esc([c.city, c.venue].filter(Boolean).join(" · ") || "地点待补充")}</em>
              ${c.note ? `<span class="concert-note">${esc(c.note)}</span>` : ""}
            </span>
          </button>`;
        }).join("")}
      </div>`).join("");

    const unmappedNames = [];
    unmapped.forEach((c) => { const n = c.city || "未填城市"; if (unmappedNames.indexOf(n) < 0) unmappedNames.push(n); });

    app.innerHTML = `<div class="page-head"><div class="page-kicker">LIVE / MAP</div><h1 class="page-title">看过的演唱会</h1><p class="page-desc">去过的城市、听过的现场，一个一个点亮在地图上。点图钉或下面的场次看详情。</p></div>
      <div class="concert-layout">
        <section class="card concert-map-card">
          <div class="concert-map-head">
            <div class="concert-map-title"><b>足迹地图</b><span>${cities.length} 个城市 · ${list.length} 场现场${unmapped.length ? ` · ${unmapped.length} 场待定位` : ""}</span></div>
            <span class="concert-map-legend">点击图钉看详情</span>
          </div>
          <div class="concert-map-wrap">
            <div id="concertMap" class="concert-map" hidden></div>
            <div id="concertRouteBar" class="concert-route-bar" hidden data-mode="walking">
              <span class="concert-route-live" aria-hidden="true"></span>
              <span class="concert-route-text">足迹轨迹</span>
              <button type="button" class="concert-route-btn" data-route="toggle" aria-label="暂停行走" title="暂停行走">
                <svg class="icon-pause" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.3"/><rect x="14" y="5" width="4" height="14" rx="1.3"/></svg>
                <svg class="icon-play" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M8 5.4v13.2a1 1 0 0 0 1.52.85l10.6-6.6a1 1 0 0 0 0-1.7L9.52 4.55A1 1 0 0 0 8 5.4z"/></svg>
              </button>
              <button type="button" class="concert-route-btn" data-route="replay" aria-label="重播足迹" title="重播足迹（回到全程）">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4.2 4.6v4.2h4.2"/></svg>
              </button>
            </div>
            <div id="concertMapStatus" class="concert-map-status"><div>正在加载地图…</div></div>
          </div>
          ${unmapped.length ? `<div class="concert-map-note">${esc(unmappedNames.join("、"))} 还没有坐标，暂时没标到地图上：可在后台把城市改成内置城市名，或在数据里补上 lat / lng。</div>` : ""}
        </section>
        <aside class="col concert-side">
          <section class="card tone-pink">
            <div class="stat-head">演唱会记录</div>
            <div class="stat-row"><span>看过的场次</span><b>${list.length}</b></div>
            <div class="stat-row"><span>去过的城市</span><b>${cityNames.length}</b></div>
            ${latest ? `<div class="stat-row"><span>最近一场</span><b>${esc(concertDateText(latest))}</b></div>` : ""}
            ${first && first !== latest ? `<div class="stat-row"><span>最早一场</span><b>${esc(concertDateText(first))}</b></div>` : ""}
            ${topCity ? `<div class="stat-row"><span>最常去</span><b>${esc(topCity)}${topCount > 1 ? " · " + topCount + " 场" : ""}</b></div>` : ""}
          </section>
          <section class="card tone-blue concert-city-card">
            <div class="stat-head">点亮的城市</div>
            <div class="concert-city-chips">${cities.map((c) => `<button type="button" class="concert-city-chip" data-city="${esc(c.city)}">${esc(c.city)}<span>${c.items.length}</span></button>`).join("") || `<span class="admin-hint">还没有可以在地图上定位的城市</span>`}</div>
          </section>
        </aside>
      </div>
      <div class="concert-timeline">${timelineHTML}</div>`;

    app.querySelectorAll("[data-city]").forEach((b) => {
      b.addEventListener("click", () => {
        const city = b.dataset.city;
        if (!focusMapCity("concert", city)) {
          pendingMapCity.concert = city;
          app.querySelectorAll(".concert-city-chip").forEach((x) => x.classList.toggle("active", x.dataset.city === city));
        }
      });
    });

    const key = getMapKey();
    const statusEl = document.getElementById("concertMapStatus");
    if (!key) {
      if (statusEl) {
        statusEl.innerHTML = `<div>地图还没有配置密钥：打开 <a href="#/admin">写作后台 → 设置 → 演唱会地图</a>，填入自己在 <a href="https://lbs.qq.com/" target="_blank" rel="noopener">腾讯位置服务平台（lbs.qq.com）</a> 申请的 Web 端 Key（JavaScript API GL），这里就会显示地图；城市列表和场次时间线不受影响。</div>`;
      }
      return;
    }
    initConcertMap(key, cities, { ctxKey: "concert", palette: "concert" });
  }

  /* ---------------- 去过的地方 · 旅游足迹地图 #/travels ---------------- */

  function travels() {
    cleanupConcertMap();
    const list = getTravels();
    if (!list.length) {
      app.innerHTML = `<div class="page-head"><div class="page-kicker">TRAVEL / MAP</div><h1 class="page-title">去过的地方</h1><p class="page-desc">去过的城市、走过的路，一个一个连成旅行轨迹。</p></div>
        <div class="card concert-empty">
          <b>地图还空着</b>
          <p>还没有记录去过的地方。打开 <a href="#/admin">写作后台 → 设置 → 旅游地图</a>，一行填一处（日期 | 城市 | 景点 / 行程 | 备注），保存后城市就会自动在地图上点亮，并按第一次去的先后连成一条旅行轨迹。</p>
        </div>`;
      return;
    }
    const cities = groupConcertsByCity(list);
    const unmapped = list.filter((c) => !c.coord || !c.city);
    const countByCity = {};
    list.forEach((c) => { if (c.city) countByCity[c.city] = (countByCity[c.city] || 0) + 1; });
    const cityNames = Object.keys(countByCity);
    let topCity = "", topCount = 0;
    cityNames.forEach((n) => { if (countByCity[n] > topCount) { topCount = countByCity[n]; topCity = n; } });
    const dated = list.filter((c) => c.sort);
    const latest = dated.length ? dated[0].date : "";
    const first = dated.length ? dated[dated.length - 1].date : "";

    const years = [];
    const byYear = {};
    list.forEach((c) => {
      const y = c.sort ? c.sort.slice(0, 4) : "未标日期";
      if (!byYear[y]) { byYear[y] = []; years.push(y); }
      byYear[y].push(c);
    });

    const timelineHTML = years.map((y) => `
      <div class="group-title">${esc(y)}<span>${byYear[y].length} 次</span></div>
      <div class="card list-card tone-blue concert-list">
        ${byYear[y].map((c) => {
          const clickable = !!(c.coord && c.city);
          return `<button type="button" class="concert-row${clickable ? "" : " no-coord"}"${clickable ? ` data-city="${esc(c.city)}"` : " disabled"}>
            <span class="concert-date">${esc(concertDateText(c.date) || "—")}</span>
            <span class="concert-main">
              <b>${esc(c.spot || (c.city ? c.city + " 旅行" : "旅行记录"))}</b>
              <em>${esc(c.city || "地点待补充")}</em>
              ${c.note ? `<span class="concert-note">${esc(c.note)}</span>` : ""}
            </span>
          </button>`;
        }).join("")}
      </div>`).join("");

    const unmappedNames = [];
    unmapped.forEach((c) => { const n = c.city || "未填城市"; if (unmappedNames.indexOf(n) < 0) unmappedNames.push(n); });

    app.innerHTML = `<div class="page-head"><div class="page-kicker">TRAVEL / MAP</div><h1 class="page-title">去过的地方</h1><p class="page-desc">去过的城市、走过的路，按第一次去的先后连成一条旅行轨迹。点图钉或下面的行程看详情。</p></div>
      <div class="concert-layout">
        <section class="card concert-map-card">
          <div class="concert-map-head">
            <div class="concert-map-title"><b>旅行足迹</b><span>${cities.length} 个城市 · ${list.length} 次旅行${unmapped.length ? ` · ${unmapped.length} 处待定位` : ""}</span></div>
            <span class="concert-map-legend">点击图钉看详情</span>
          </div>
          <div class="concert-map-wrap">
            <div id="travelMap" class="concert-map" hidden></div>
            <div id="travelRouteBar" class="concert-route-bar" hidden data-mode="walking" style="--route-accent:#257c8b">
              <span class="concert-route-live" aria-hidden="true"></span>
              <span class="concert-route-text">旅行轨迹</span>
              <button type="button" class="concert-route-btn" data-route="toggle" aria-label="暂停行走" title="暂停行走">
                <svg class="icon-pause" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.3"/><rect x="14" y="5" width="4" height="14" rx="1.3"/></svg>
                <svg class="icon-play" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M8 5.4v13.2a1 1 0 0 0 1.52.85l10.6-6.6a1 1 0 0 0 0-1.7L9.52 4.55A1 1 0 0 0 8 5.4z"/></svg>
              </button>
              <button type="button" class="concert-route-btn" data-route="replay" aria-label="重播足迹" title="重播足迹（回到全程）">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4.2 4.6v4.2h4.2"/></svg>
              </button>
            </div>
            <div id="travelMapStatus" class="concert-map-status"><div>正在加载地图…</div></div>
          </div>
          ${unmapped.length ? `<div class="concert-map-note">${esc(unmappedNames.join("、"))} 还没有坐标，暂时没标到地图上：可在后台把城市改成内置城市名，或在数据里补上 lat / lng。</div>` : ""}
        </section>
        <aside class="col concert-side">
          <section class="card tone-blue">
            <div class="stat-head">旅行记录</div>
            <div class="stat-row"><span>旅行次数</span><b>${list.length}</b></div>
            <div class="stat-row"><span>去过的城市</span><b>${cityNames.length}</b></div>
            ${latest ? `<div class="stat-row"><span>最近一次</span><b>${esc(concertDateText(latest))}</b></div>` : ""}
            ${first && first !== latest ? `<div class="stat-row"><span>最早一次</span><b>${esc(concertDateText(first))}</b></div>` : ""}
            ${topCity ? `<div class="stat-row"><span>最常去</span><b>${esc(topCity)}${topCount > 1 ? " · " + topCount + " 次" : ""}</b></div>` : ""}
          </section>
          <section class="card tone-aqua concert-city-card">
            <div class="stat-head">去过的城市</div>
            <div class="concert-city-chips">${cities.map((c) => `<button type="button" class="concert-city-chip" data-city="${esc(c.city)}">${esc(c.city)}<span>${c.items.length}</span></button>`).join("") || `<span class="admin-hint">还没有可以在地图上定位的城市</span>`}</div>
          </section>
        </aside>
      </div>
      <div class="concert-timeline">${timelineHTML}</div>`;

    app.querySelectorAll("[data-city]").forEach((b) => {
      b.addEventListener("click", () => {
        const city = b.dataset.city;
        if (!focusMapCity("travel", city)) {
          pendingMapCity.travel = city;
          app.querySelectorAll(".concert-city-chip").forEach((x) => x.classList.toggle("active", x.dataset.city === city));
        }
      });
    });

    const key = getMapKey();
    const statusEl = document.getElementById("travelMapStatus");
    if (!key) {
      if (statusEl) {
        statusEl.innerHTML = `<div>地图还没有配置密钥：打开 <a href="#/admin">写作后台 → 设置 → 旅游地图</a>，填入自己在 <a href="https://lbs.qq.com/" target="_blank" rel="noopener">腾讯位置服务平台（lbs.qq.com）</a> 申请的 Web 端 Key（JavaScript API GL），这里就会显示地图；城市列表和行程时间线不受影响。</div>`;
      }
      return;
    }
    initConcertMap(key, cities, {
      ctxKey: "travel",
      palette: "travel",
      mapId: "travelMap",
      statusId: "travelMapStatus",
      barId: "travelRouteBar"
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
    document.querySelectorAll(".nav-drop").forEach((li) => {
      li.classList.toggle("has-active", !!li.querySelector(".nav-drop-menu [data-nav].active"));
    });
  }

  // 「生活」下拉：点按钮开关，点别处 / 按 Esc / 选了菜单项都收起（桌面端另有 :hover 直接展开）
  function navDropCloseAll() {
    document.querySelectorAll(".nav-drop.open").forEach((li) => {
      li.classList.remove("open");
      const b = li.querySelector(".nav-drop-btn");
      if (b) b.setAttribute("aria-expanded", "false");
    });
  }

  function navDropToggle(btn) {
    const drop = btn.closest(".nav-drop");
    if (!drop) return;
    const open = !drop.classList.contains("open");
    navDropCloseAll();
    if (open) {
      drop.classList.add("open");
      btn.setAttribute("aria-expanded", "true");
    }
  }

  function initNavDrop() {
    document.addEventListener("click", (e) => {
      const t = e.target;
      if (!t || !t.closest) return;
      const btn = t.closest(".nav-drop-btn");
      if (btn) { e.preventDefault(); navDropToggle(btn); return; }
      navDropCloseAll();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const open = document.querySelector(".nav-drop.open");
      if (!open) return;
      navDropCloseAll();
      const b = open.querySelector(".nav-drop-btn");
      if (b) b.focus();
    });
  }

  /* ---------------- 访问统计：访问人数 / 当前在线 ----------------
   * 纯静态站点没有服务器，这里用免费的公开计数服务 Abacus（只发普通 HTTP 请求，不加载第三方脚本）：
   *  - 访问人数：每个浏览器第一次打开时 +1（按浏览器去重；站长自己的浏览器不计入）
   *  - 当前在线：在线的访客每分钟给「当前分钟」的计数器 +1（计数器每天自动清零），
   *    （当前分钟 + 上一分钟）÷ 2 ≈ 正在浏览的人数，有 1~2 分钟延迟，属于估算
   * 只上传一个计数，不含任何个人信息；服务不可用时显示「—」，不影响其它内容。 */
  const VISIT_API = "https://abacus.jasoncameron.dev";
  const VISIT_NS = "ffjay-blog-visits-2026-xq7ne4";
  let visitTimer = null;
  let visitLast = null; // 最近一次拿到的数字，首页重渲染时先显示它

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function visitBucket(offset) {
    const d = new Date(Date.now() + offset * 60000);
    const p = (n) => String(n).padStart(2, "0");
    return "m" + p(d.getUTCHours()) + p(d.getUTCMinutes());
  }

  async function abGet(key) {
    const r = await fetch(VISIT_API + "/get/" + VISIT_NS + "/" + key + "?t=" + Date.now(), { cache: "no-store" });
    if (r.status === 404) return 0;
    if (!r.ok) throw new Error("http " + r.status);
    return Number((await r.json()).value) || 0;
  }

  async function abHit(key) {
    const r = await fetch(VISIT_API + "/hit/" + VISIT_NS + "/" + key, { cache: "no-store" });
    if (!r.ok) throw new Error("http " + r.status);
    return Number((await r.json()).value) || 0;
  }

  /* 分钟计数器第一次使用前先建好「每天自动清零」；已存在（409）也视为成功 */
  async function abEnsure(key) {
    if (lsGet("wx-ab-" + key) === "1") return true;
    const r = await fetch(VISIT_API + "/create/" + VISIT_NS + "/" + key + "?initial_value=0&reset_on_new_day=true", { method: "POST", cache: "no-store" });
    if (r.ok || r.status === 409) { lsSet("wx-ab-" + key, "1"); return true; }
    return false;
  }

  function paintVisit(total, online) {
    const t = document.getElementById("visitTotal");
    const o = document.getElementById("visitOnline");
    if (t && total != null) t.textContent = Number(total).toLocaleString("zh-CN");
    if (o && online != null) o.textContent = String(online);
  }

  async function visitTick() {
    if (document.hidden) return;
    const isOwner = !!lsGet("wx-gh-token");
    let isNew = false;
    if (!isOwner && !lsGet("wx-visit-seen")) { lsSet("wx-visit-seen", "1"); isNew = true; }
    const cur = visitBucket(0);
    try {
      if (!isOwner) {
        // 同一浏览器开了多个标签页时，只让一个标签页负责上报，避免重复计数
        let leader = true;
        if (lsGet("wx-visit-ping") === cur) leader = false;
        else lsSet("wx-visit-ping", cur);
        if (leader) {
          if (isNew) await abHit("visitors");
          if (await abEnsure(cur)) await abHit(cur);
        }
      }
      const [total, a, b] = await Promise.all([abGet("visitors"), abGet(cur), abGet(visitBucket(-1))]);
      const n = Math.ceil((a + b) / 2);
      visitLast = { total: total, online: isOwner ? n : Math.max(1, n) };
      paintVisit(visitLast.total, visitLast.online);
    } catch (e) {
      if (!visitLast) paintVisit(null, null); // 服务暂不可用：保持「—」
    }
  }

  function initVisitStats() {
    /* 只在正式站点上统计（本地预览 / 自动化测试不计数，避免把测试浏览器算成访客） */
    if (!window.__WF_VISIT_FORCE && !/(^|\.)github\.io$/.test(location.hostname)) return;
    if (visitLast) paintVisit(visitLast.total, visitLast.online);
    if (visitTimer) return;
    visitTimer = setInterval(visitTick, 60000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) visitTick(); });
    visitTick();
  }

  /* 「写作后台」入口默认隐藏：只有这台浏览器里保存过 GitHub 令牌、或正在访问 #/admin 时才显示 */
  /* ---------------- 站宠：晚风企鹅（养成模式，状态存 localStorage） ---------------- */

  const PET_KEY = "wx-pet-v1";
  const PET_W = 84;
  const PET_LEVELS = [
    { min: 0, name: "初次见面" },
    { min: 8, name: "有点眼熟" },
    { min: 24, name: "相处不错" },
    { min: 60, name: "好搭档" },
    { min: 120, name: "形影不离" }
  ];
  const PET_LINES = {
    hello: ["又见面啦，今天的晚风不错。", "晚上好，今天写了什么？", "咕噜咕噜，我在这儿呢。"],
    idle: ["有点无聊…陪我说说话？", "晚风把我吹困了…", "你最近来得很勤嘛。"],
    pat: ["嘿嘿，再摸摸。", "舒服~", "头发都被你摸乱了。"],
    feed: ["小鱼干！谢谢你。", "唔姆唔姆，好吃。", "吃饱了才有力气陪你熬夜。"],
    full: ["吃不下了，肚子圆滚滚的。", "已经饱啦，小鱼干留着明天吃。"],
    sleep: ["晚安…Zzz", "那我先眯一会儿。"],
    wake: ["睡饱啦，精神多了！", "唔…天亮了吗？"]
  };
  let pet = null, petEl = null, petPanelOpen = false, petDrag = null, petSayTimer = 0, petTipTimer = 0;
  let petAnimTimers = {}, petTickId = 0, petAdmin = false, petLastSay = 0;

  function petRand(list) { return list[Math.floor(Math.random() * list.length)]; }
  function petClamp(n) { return Math.max(0, Math.min(100, n)); }

  function petDefaults() {
    return {
      name: "晚风企鹅", hunger: 80, mood: 75, intimacy: 0, sleeping: false, hidden: false,
      x: null, y: null, last: Date.now(), lastFeed: 0, lastTouch: 0, lastAct: Date.now()
    };
  }

  function petLoad() {
    const base = petDefaults();
    try {
      const raw = localStorage.getItem(PET_KEY);
      if (raw) {
        const p = JSON.parse(raw) || {};
        Object.keys(base).forEach((k) => {
          if (p[k] === undefined || p[k] === null) return;
          base[k] = typeof base[k] === "number" ? Number(p[k]) : p[k];
        });
        base.hunger = petClamp(base.hunger || 0);
        base.mood = petClamp(base.mood || 0);
        base.intimacy = Math.max(0, base.intimacy || 0);
        base.sleeping = !!base.sleeping;
        base.hidden = !!base.hidden;
        if (typeof base.x !== "number" || typeof base.y !== "number") { base.x = null; base.y = null; }
      }
    } catch (e) {}
    pet = base;
    petDecay(Date.now());
    return pet;
  }

  function petSave() {
    if (!pet) return;
    try { localStorage.setItem(PET_KEY, JSON.stringify(pet)); } catch (e) {}
  }

  // 时间衰减：清醒时 饱食 -6/时、心情 -3/时（饿了 -10/时）；睡觉时 饱食 -2/时、心情 +5/时
  function petDecay(now) {
    if (!pet) return;
    const dt = (now - (pet.last || now)) / 3600000;
    if (dt <= 0.002) { pet.last = now; return; }
    if (pet.sleeping) {
      pet.hunger = petClamp(pet.hunger - 2 * dt);
      pet.mood = petClamp(pet.mood + 5 * dt);
    } else {
      pet.hunger = petClamp(pet.hunger - 6 * dt);
      pet.mood = petClamp(pet.mood - (pet.hunger <= 20 ? 10 : 3) * dt);
    }
    pet.last = now;
  }

  function petLevel() {
    let lv = PET_LEVELS[0], next = null;
    for (let i = 0; i < PET_LEVELS.length; i++) {
      if (pet.intimacy >= PET_LEVELS[i].min) { lv = PET_LEVELS[i]; next = PET_LEVELS[i + 1] || null; }
    }
    return { name: lv.name, next: next };
  }

  function petSvgHTML() {
    return `<svg class="pet-svg" viewBox="0 0 100 108" aria-hidden="true">
      <ellipse class="pet-shadow" cx="50" cy="104" rx="24" ry="4"/>
      <g class="pet-body">
        <g transform="rotate(12 17 68)"><ellipse class="pet-fill-dark" cx="17" cy="68" rx="8" ry="15"/></g>
        <g transform="rotate(-12 83 68)"><ellipse class="pet-fill-dark" cx="83" cy="68" rx="8" ry="15"/></g>
        <path class="pet-fill-dark" d="M50 8c20 0 32 20 32 46 0 26-12 44-32 44S18 80 18 54C18 28 30 8 50 8Z"/>
        <ellipse class="pet-fill-cream" cx="50" cy="64" rx="21" ry="30"/>
        <ellipse class="pet-fill-orange" cx="36" cy="101" rx="9" ry="4.5"/>
        <ellipse class="pet-fill-orange" cx="64" cy="101" rx="9" ry="4.5"/>
        <circle class="pet-fill-pink" cx="33.5" cy="60" r="4.5"/>
        <circle class="pet-fill-pink" cx="66.5" cy="60" r="4.5"/>
        <path class="pet-fill-orange" d="M50 55l7.5 6.5L50 68l-7.5-6.5z"/>
        <g class="pet-eyes">
          <g class="pet-eye-open">
            <circle class="pet-fill-dark" cx="41" cy="47" r="4.6"/>
            <circle class="pet-fill-dark" cx="59" cy="47" r="4.6"/>
            <circle class="pet-fill-white" cx="42.6" cy="45.3" r="1.5"/>
            <circle class="pet-fill-white" cx="60.6" cy="45.3" r="1.5"/>
          </g>
          <g class="pet-eye-happy">
            <path class="pet-line" d="M36 49c2-4.2 8-4.2 10 0"/>
            <path class="pet-line" d="M54 49c2-4.2 8-4.2 10 0"/>
          </g>
          <g class="pet-eye-close">
            <path class="pet-line" d="M36 47c2 3.6 8 3.6 10 0"/>
            <path class="pet-line" d="M54 47c2 3.6 8 3.6 10 0"/>
          </g>
        </g>
      </g>
    </svg>`;
  }

  function petHTML() {
    return `<div class="pet-bubble" id="petBubble" hidden></div>
      <div class="pet-card" id="petCard" hidden>
        <div class="pet-card-head"><b>晚风企鹅</b><span id="petLevel">初次见面</span></div>
        <div class="pet-bar hunger"><span>饱食</span><i><em id="petHunger"></em></i><b id="petHungerNum">80</b></div>
        <div class="pet-bar mood"><span>心情</span><i><em id="petMood"></em></i><b id="petMoodNum">75</b></div>
        <div class="pet-bar love"><span>亲密</span><i><em id="petLove"></em></i><b id="petLoveNum">0</b></div>
        <div class="pet-acts">
          <button type="button" data-pet-act="feed">喂小鱼</button>
          <button type="button" data-pet-act="touch">摸摸头</button>
          <button type="button" data-pet-act="sleep" id="petSleepBtn">睡觉</button>
        </div>
        <div class="pet-tip" id="petTip">点企鹅看状态 · 拖动可换位置</div>
      </div>
      <div class="pet-stage" id="petStage" role="button" tabindex="0" aria-label="晚风企鹅，点一下看状态">${petSvgHTML()}</div>
      <button type="button" class="pet-mini" data-pet-act="hide" title="先把它藏起来" aria-label="收起企鹅">×</button>
      <button type="button" class="pet-restore" data-pet-act="restore" aria-label="叫企鹅回来">看看企鹅</button>
      <span class="pet-zzz" aria-hidden="true">z z</span>`;
  }

  function petRender() {
    if (!petEl || !pet) return;
    petEl.classList.toggle("is-sleep", !!pet.sleeping);
    petEl.classList.toggle("is-hidden", !!pet.hidden);
    const card = petEl.querySelector("#petCard");
    if (card) card.hidden = !petPanelOpen;
    const h = Math.round(pet.hunger), m = Math.round(pet.mood), iv = Math.round(pet.intimacy);
    const setTxt = (id, v) => { const el = petEl.querySelector("#" + id); if (el) el.textContent = v; };
    const setBar = (id, v) => { const el = petEl.querySelector("#" + id); if (el) el.style.width = Math.max(0, Math.min(100, v)) + "%"; };
    setBar("petHunger", h); setBar("petMood", m); setBar("petLove", iv / 1.2);
    setTxt("petHungerNum", h); setTxt("petMoodNum", m); setTxt("petLoveNum", iv);
    const lv = petLevel();
    setTxt("petLevel", lv.name);
    const sb = petEl.querySelector("#petSleepBtn");
    if (sb) sb.textContent = pet.sleeping ? "叫醒" : "睡觉";
    const tip = petEl.querySelector("#petTip");
    if (tip && !tip.classList.contains("is-flash")) {
      tip.textContent = lv.next
        ? "再亲密 " + Math.max(1, lv.next.min - iv) + " 点，升级「" + lv.next.name + "」"
        : "已经形影不离啦，随便聊聊吧";
    }
  }

  function petSay(text, ms) {
    if (!petEl || !pet || pet.hidden || petAdmin || petPanelOpen) return;
    const b = petEl.querySelector("#petBubble");
    if (!b) return;
    b.textContent = text;
    b.hidden = false;
    petLastSay = Date.now();
    clearTimeout(petSayTimer);
    petSayTimer = setTimeout(() => { b.hidden = true; }, ms || 3600);
  }

  // 面板开着时，反馈写到面板底部那行提示里
  function petRespond(text, ms) {
    if (!petEl) return;
    if (petPanelOpen) {
      const tip = petEl.querySelector("#petTip");
      if (!tip) return;
      tip.textContent = text;
      tip.classList.add("is-flash");
      clearTimeout(petTipTimer);
      petTipTimer = setTimeout(() => {
        if (!tip) return;
        tip.classList.remove("is-flash");
        petRender();
      }, ms || 2800);
      return;
    }
    petSay(text, ms);
  }

  function petAnim(cls, ms) {
    if (!petEl) return;
    petEl.classList.remove(cls);
    void petEl.offsetWidth;
    petEl.classList.add(cls);
    clearTimeout(petAnimTimers[cls]);
    petAnimTimers[cls] = setTimeout(() => { if (petEl) petEl.classList.remove(cls); }, ms || 1200);
  }

  function petHeart() {
    if (!petEl) return;
    const s = document.createElement("span");
    s.className = "pet-heart";
    s.textContent = "♥";
    s.style.left = (28 + Math.random() * 44) + "%";
    petEl.appendChild(s);
    setTimeout(() => { if (s.parentNode) s.parentNode.removeChild(s); }, 1100);
  }

  function petAct(kind) {
    if (!pet) return;
    const now = Date.now();
    pet.lastAct = now;
    if (kind === "feed") {
      if (pet.sleeping) {
        pet.sleeping = false;
        petRespond("唔…被香味叫醒了。");
        petAnim("is-happy");
      } else if (now - pet.lastFeed < 12000) {
        petRespond("刚吃过，歇一会儿再喂。");
      } else if (pet.hunger >= 96) {
        petRespond(petRand(PET_LINES.full));
      } else {
        pet.hunger = petClamp(pet.hunger + 20);
        pet.mood = petClamp(pet.mood + 4);
        pet.intimacy += 2;
        pet.lastFeed = now;
        petAnim("is-happy");
        petRespond(petRand(PET_LINES.feed));
      }
    } else if (kind === "touch") {
      if (pet.sleeping) {
        pet.sleeping = false;
        pet.mood = petClamp(pet.mood + 3);
        pet.intimacy += 1;
        petAnim("is-happy");
        petRespond("被摸醒啦。");
      } else if (now - pet.lastTouch >= 1200) {
        pet.mood = petClamp(pet.mood + 6);
        pet.intimacy += 1;
        pet.lastTouch = now;
        petAnim("is-happy");
        petHeart();
        petRespond(petRand(PET_LINES.pat));
      }
    } else if (kind === "sleep") {
      pet.sleeping = !pet.sleeping;
      if (pet.sleeping) {
        petRespond(petRand(PET_LINES.sleep), 3200);
      } else {
        pet.mood = petClamp(pet.mood + 2);
        pet.intimacy += 1;
        petRespond(petRand(PET_LINES.wake));
      }
    } else if (kind === "hide") {
      pet.hidden = true;
      petPanelOpen = false;
      const b = petEl.querySelector("#petBubble");
      if (b) b.hidden = true;
      petSave();
      petRender();
      return;
    } else if (kind === "restore") {
      pet.hidden = false;
      petSave();
      petRender();
      petSay("我回来啦！", 2600);
      return;
    }
    petSave();
    petRender();
  }

  function petGreeting() {
    const h = new Date().getHours();
    if (pet.sleeping) return "Zzz…（在睡觉）";
    if (pet.hunger < 25) return "肚子咕咕叫了…有小鱼干吗？";
    if (pet.mood < 30) return "有点无聊，摸摸我吧。";
    if (h >= 23 || h < 5) return "这么晚了还没睡？我也陪着。";
    if (h >= 17) return "晚风起来了，晚上好。";
    if (h >= 11) return "下午好，今天写了什么？";
    return petRand(PET_LINES.hello);
  }

  function petSetPanel(open) {
    petPanelOpen = !!open;
    if (!petEl) return;
    if (petPanelOpen) {
      const b = petEl.querySelector("#petBubble");
      if (b) b.hidden = true;
    }
    petRender();
  }

  function petClampPos(x, y) {
    const w = window.innerWidth, h = window.innerHeight;
    return { x: Math.max(6, Math.min(w - PET_W - 6, x)), y: Math.max(6, Math.min(h - 96, y)) };
  }

  function petPlace(x, y) {
    const p = petClampPos(x, y);
    petEl.style.left = p.x + "px";
    petEl.style.top = p.y + "px";
    petEl.classList.toggle("pet-flip", p.x > window.innerWidth - 330);
    return p;
  }

  function petApplyPos() {
    if (!petEl || !pet) return;
    let x = pet.x, y = pet.y;
    if (x == null || y == null) { x = window.innerWidth - PET_W - 16; y = window.innerHeight - 92 - 78; }
    const p = petPlace(x, y);
    if (pet.x != null) { pet.x = p.x; pet.y = p.y; }
  }

  function petMove(x, y) {
    const p = petPlace(x, y);
    pet.x = p.x;
    pet.y = p.y;
  }

  function petBind() {
    if (!petEl) return;
    const stage = petEl.querySelector("#petStage");
    petEl.addEventListener("click", (e) => {
      const b = e.target && e.target.closest ? e.target.closest("[data-pet-act]") : null;
      if (!b) return;
      e.preventDefault();
      petAct(b.dataset.petAct);
    });
    if (stage) {
      stage.addEventListener("pointerdown", (ev) => {
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        const r = petEl.getBoundingClientRect();
        petDrag = { id: ev.pointerId, sx: ev.clientX, sy: ev.clientY, ox: r.left, oy: r.top, moved: false };
        try { stage.setPointerCapture(ev.pointerId); } catch (e) {}
      });
      stage.addEventListener("pointermove", (ev) => {
        if (!petDrag || petDrag.id !== ev.pointerId) return;
        const dx = ev.clientX - petDrag.sx, dy = ev.clientY - petDrag.sy;
        if (!petDrag.moved && Math.abs(dx) + Math.abs(dy) < 7) return;
        if (!petDrag.moved) { petDrag.moved = true; petEl.classList.add("is-drag"); }
        petMove(petDrag.ox + dx, petDrag.oy + dy);
      });
      const finish = (ev) => {
        if (!petDrag || (ev && ev.pointerId !== petDrag.id)) return;
        const moved = petDrag.moved;
        petDrag = null;
        petEl.classList.remove("is-drag");
        if (moved) petSave();
        else if (ev && ev.type === "pointerup") petSetPanel(!petPanelOpen);
      };
      stage.addEventListener("pointerup", finish);
      stage.addEventListener("pointercancel", finish);
      stage.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); petSetPanel(!petPanelOpen); }
      });
    }
    document.addEventListener("click", (e) => {
      if (!petPanelOpen) return;
      if (e.target && e.target.closest && e.target.closest("#petWrap")) return;
      petSetPanel(false);
    });
    let raf = 0, lx = 0, ly = 0;
    document.addEventListener("pointermove", (e) => {
      if (!petEl || !pet || pet.sleeping || pet.hidden || petAdmin) return;
      lx = e.clientX; ly = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!petEl || !pet || pet.sleeping || pet.hidden || petAdmin) return;
        const eyes = petEl.querySelector(".pet-eyes");
        if (!eyes) return;
        const r = petEl.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height * 0.42;
        const dx = Math.max(-1, Math.min(1, (lx - cx) / 90));
        const dy = Math.max(-1, Math.min(1, (ly - cy) / 90));
        eyes.style.transform = "translate(" + (dx * 2.4).toFixed(2) + "px," + (dy * 1.8).toFixed(2) + "px)";
      });
    }, { passive: true });
    window.addEventListener("resize", () => { if (petEl) petApplyPos(); });
    window.addEventListener("visibilitychange", () => {
      if (document.hidden || !pet) return;
      petDecay(Date.now());
      petSave();
      petRender();
    });
  }

  function petRoute(hash) {
    petAdmin = /^admin/.test(hash || "");
    if (petEl) petEl.style.display = petAdmin ? "none" : "";
  }

  function initPet() {
    if (petEl || typeof document === "undefined") return;
    petLoad();
    petEl = document.createElement("div");
    petEl.id = "petWrap";
    petEl.className = "pet-wrap";
    petEl.innerHTML = petHTML();
    document.body.appendChild(petEl);
    petBind();
    petApplyPos();
    petRender();
    petRoute(location.hash.replace(/^#\/?/, ""));
    setTimeout(() => { if (pet && !pet.hidden && !petAdmin) petSay(petGreeting(), 4200); }, 900);
    clearInterval(petTickId);
    petTickId = setInterval(() => {
      if (!pet || document.hidden) return;
      petDecay(Date.now());
      petSave();
      petRender();
      const idle = Date.now() - (pet.lastAct || 0) > 25 * 60000;
      const quiet = Date.now() - petLastSay > 8 * 60000;
      if (idle && quiet && !pet.hidden && !petAdmin && Math.random() < 0.35) petSay(petRand(PET_LINES.idle), 3800);
    }, 45000);
  }

  function syncAdminLink() {
    const a = document.querySelector(".footer-link");
    if (!a) return;
    let has = false;
    try { has = !!localStorage.getItem("wx-gh-token"); } catch (e) {}
    a.hidden = !(has || /^#\/admin/.test(location.hash));
  }

  function route() {
    const hash = location.hash.replace(/^#\/?/, "");
    cleanupConcertMap();
    syncAdminLink();
    petRoute(hash);
    if (!hash) { home(); setActive("home"); }
    else if (hash === "archive") { archive(); setActive("archive"); }
    else if (hash === "notes") { notes(); setActive("notes"); }
    else if (hash === "concerts") { concerts(); setActive("concerts"); }
    else if (hash === "travels") { travels(); setActive("travels"); }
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

  document.getElementById("menuBtn").addEventListener("click", () => {
    const menu = document.getElementById("mobileMenu");
    menu.hidden = !menu.hidden;
  });
  document.getElementById("mobileMenu").addEventListener("click", (e) => {
    if (e.target.tagName === "A") document.getElementById("mobileMenu").hidden = true;
  });

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    const nav = t.closest("[data-cal-nav]");
    if (nav) { calShift(parseInt(nav.dataset.calNav, 10) || 0); return; }
    if (t.closest("[data-cal-today]")) { calGoToday(); return; }
    const day = t.closest("[data-cal-day]");
    if (day) { calPick(day.dataset.calDay || ""); return; }
  });

  document.addEventListener("click", (e) => {
    const t = e.target && e.target.closest ? e.target.closest("[data-tag-toggle]") : null;
    if (!t) return;
    tagCloudOpen = !tagCloudOpen;
    renderTagCloud();
  });

  document.getElementById("year").textContent = new Date().getFullYear();
  syncAdminLink();
  (function applySiteChrome() {
    const name = String(SITE.name || "").trim() || "晚风小站";
    document.title = name + " · Personal Blog";
    const bn = document.querySelector(".brand-name");
    if (bn) bn.textContent = name;
    const fn = document.getElementById("footerName");
    if (fn) fn.textContent = name;
    const md = document.querySelector('meta[name="description"]');
    if (md && SITE.description) md.setAttribute("content", name + " —— " + SITE.description);
    /* 背景图片：设置过 SITE.bgImage 就全站铺图 + 深色遮罩；否则保持纯色 */
    const bg = String(SITE.bgImage || "").trim();
    if (bg && (/^https?:\/\//i.test(bg) || /^assets\//.test(bg) || /^\.?\//.test(bg))) {
      document.documentElement.classList.add("has-bg");
      /* CSS 变量里的相对地址会被按样式表目录解析，这里先转成绝对地址 */
      let abs = bg;
      try { abs = new URL(bg, location.href).href; } catch (e) {}
      document.documentElement.style.setProperty("--wf-bg", 'url("' + abs + '")');
    } else {
      document.documentElement.classList.remove("has-bg");
    }
  })();
  window.addEventListener("hashchange", route);
  initNavDrop();
  initPet();
  route();
})();
