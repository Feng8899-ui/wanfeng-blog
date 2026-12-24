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
  const AVATAR_PATH = "assets/images/avatar.png";
  const AVATAR_SIZE = 256;
  const BG_PATH = "assets/images/bg.jpg";
  const BG_SIZE = 2400;
  const DEFAULT_LIKES = "悬疑 · 综艺 · 夜里写字";
  const DEFAULT_CONTACT = "邮箱 / GitHub（待补充）";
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

  /* 歌单文本 <-> 数组：每行「歌名 - 歌手 - 时长」 */
  function playlistToText(list) {
    return (list || []).map((s) => [s.title, s.artist, s.total].filter(Boolean).join(" - ")).join("\n");
  }

  function parsePlaylistText(text) {
    return String(text || "").replace(/\r\n?/g, "\n").split("\n")
      .map((line) => line.trim()).filter(Boolean)
      .map((line) => {
        const parts = line.split(/\s*[-–—]\s*/);
        return {
          title: String(parts[0] || "").trim(),
          artist: String(parts[1] || "").trim(),
          total: String(parts[2] || "").trim(),
          src: ""
        };
      })
      .filter((s) => s.title);
  }

  /* 演唱会文本 <-> 数组：每行「日期 | 城市 | 场馆 | 演出 | 备注（| 纬度,经度）」，日期可省略 */
  // 单个日期：2025 / 2025-06 / 2025-06-21 / 2025.6.21 / 2025/6/21 / 2025年6月21日 / 20250621
  function parseConcertDay(raw) {
    const s = String(raw || "").trim();
    let m = s.match(/^(\d{4})\s*[-./年]\s*(\d{1,2})\s*[-./月]\s*(\d{1,2})\s*日?$/);
    if (m) return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
    m = s.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (m) return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
    m = s.match(/^(\d{4})\s*[-./年]\s*(\d{1,2})\s*月?$/);
    if (m) return { y: Number(m[1]), m: Number(m[2]), d: 0 };
    m = s.match(/^(\d{4})\s*年?$/);
    if (m) return { y: Number(m[1]), m: 0, d: 0 };
    return null;
  }

  // 省略年份的月日：1.24 / 1月24日 / 4.2 / 10/7，配合区间起点年份补全
  function parseMonthDay(raw, year) {
    const m = String(raw || "").trim().match(/^(\d{1,2})\s*[-./月]\s*(\d{1,2})\s*日?$/);
    if (!m) return null;
    const mm = Number(m[1]), dd = Number(m[2]);
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
    return { y: year, m: mm, d: dd };
  }

  function concertDayText(p) {
    if (!p) return "";
    const pad = (n) => String(n).padStart(2, "0");
    if (p.d) return p.y + "-" + pad(p.m) + "-" + pad(p.d);
    if (p.m) return p.y + "-" + pad(p.m);
    return String(p.y);
  }

  // 统一日期写法，支持区间与多天：
  // 2025-06-21/22、2025-05-23/24/25、2025-06-21~23、2025-12-26~2026-01-13、2025年6月21日 至 7月5日
  function normConcertDate(raw) {
    const s = String(raw || "").trim()
      .replace(/／/g, "/").replace(/～/g, "~").replace(/[．]/g, ".")
      .replace(/[—–]/g, "~").replace(/[－]/g, "-");
    if (!s) return "";
    const single = parseConcertDay(s);
    if (single) return concertDayText(single);
    // 用短横线写的区间：2025-06-21-22、2025.6.21-7.5
    const dashRange = s.match(/^(\d{4}\s*[-./年]\s*\d{1,2}\s*[-./月]\s*\d{1,2}\s*日?)\s*-\s*(\d{1,2}|\d{4}\s*[-./年]\s*\d{1,2}\s*[-./月]\s*\d{1,2}\s*日?)$/);
    if (dashRange) {
      const a = parseConcertDay(dashRange[1]);
      if (a) {
        if (/^\d{1,2}\s*日?$/.test(dashRange[2])) return concertDayText(a) + "~" + String(parseInt(dashRange[2], 10)).padStart(2, "0");
        const bShort = parseMonthDay(dashRange[2], a.y);
        if (bShort) return concertDayText(a) + "~" + concertDayText(bShort);
        const b = parseConcertDay(dashRange[2]);
        if (b) return concertDayText(a) + "~" + concertDayText(b);
      }
    }
    // 多天：2025-06-21/22/23、2025-05-23/24/25、2025-06-21/2025-06-22
    const multi = s.match(/^(\d{4}\s*[-./年]\s*\d{1,2}\s*[-./月]\s*\d{1,2}\s*日?)\s*\/\s*(.+)$/);
    if (multi) {
      const start = parseConcertDay(multi[1]);
      const tokens = multi[2].split(/\s*\/\s*/).map((t) => t.trim()).filter(Boolean);
      if (start && tokens.length) {
        const out = [concertDayText(start)];
        let ok = true;
        tokens.forEach((t) => {
          if (/^\d{1,2}\s*日?$/.test(t)) {
            out.push(String(parseInt(t, 10)).padStart(2, "0"));
          } else if (/^\d{1,2}\s*[-./月]\s*\d{1,2}\s*日?$/.test(t)) {
            const dm = t.match(/^(\d{1,2})\s*[-./月]\s*(\d{1,2})\s*日?$/);
            out.push(String(Number(dm[1])).padStart(2, "0") + "-" + String(Number(dm[2])).padStart(2, "0"));
          } else {
            const p = parseConcertDay(t);
            if (p) out.push(concertDayText(p)); else ok = false;
          }
        });
        if (ok) return out.join("/");
      }
    }
    // 区间：2025-12-26~2026-01-13、2025-06-21~23、2025-06-21 至 2025-06-23
    const range = s.split(/\s*(?:~|至|到|→|\s-\s)\s*/).map((t) => t.trim()).filter(Boolean);
    if (range.length === 2) {
      const a = parseConcertDay(range[0]);
      if (a) {
        if (/^\d{1,2}\s*日?$/.test(range[1])) return concertDayText(a) + "~" + String(parseInt(range[1], 10)).padStart(2, "0");
        const bShort = parseMonthDay(range[1], a.y);
        if (bShort) return concertDayText(a) + "~" + concertDayText(bShort);
        const b = parseConcertDay(range[1]);
        if (b) return concertDayText(a) + "~" + concertDayText(b);
      }
    }
    return s;
  }

  // 首列是不是日期（含区间/多天写法），用于判断第一格是日期还是城市
  function isConcertDate(raw) {
    const s = String(raw || "").trim();
    if (!s) return false;
    if (parseConcertDay(s)) return true;
    return /^\d{4}\s*[-./年]\s*\d{1,2}/.test(s) || /^\d{4}\s*年/.test(s);
  }

  function hasCoord(c) {
    return !!(c && c.lat != null && c.lat !== "" && c.lng != null && c.lng !== "" &&
      isFinite(Number(c.lat)) && isFinite(Number(c.lng)));
  }

  function parseConcertText(text) {
    const out = [];
    String(text || "").replace(/\r\n?/g, "\n").split("\n")
      .map((line) => line.trim()).filter(Boolean)
      .forEach((line) => {
        const parts = line.split(/\s*[|｜]\s*/).map((s) => s.trim());
        if (!parts.length) return;
        const firstIsDate = isConcertDate(parts[0]);
        if (parts.length === 1 && firstIsDate) return;
        let date = "";
        let rest = parts;
        if (firstIsDate) { date = normConcertDate(parts[0]); rest = parts.slice(1); }
        const city = rest[0] || "";
        const venue = rest[1] || "";
        const title = rest[2] || "";
        let note = rest[3] || "";
        if (!city && !venue && !title && !note) return;
        const item = { date: date, city: city, venue: venue, title: title, note: note };
        const extra = rest.slice(4).filter(Boolean);
        if (extra.length) {
          const m = extra.length === 1 ? extra[0].match(/^(-?\d+(?:\.\d+)?)\s*[,，]\s*(-?\d+(?:\.\d+)?)$/) : null;
          if (m && Math.abs(Number(m[1])) <= 90 && Math.abs(Number(m[2])) <= 180) {
            item.lat = Number(m[1]);
            item.lng = Number(m[2]);
          } else {
            item.note = [note].concat(extra).filter(Boolean).join(" | ");
          }
        }
        out.push(item);
      });
    return out;
  }

  function concertsToText(list) {
    return (list || []).map((c) => {
      const cells = [c.date || "", c.city || "", c.venue || "", c.title || "", c.note || ""];
      if (!cells[0]) cells.shift();
      if (hasCoord(c)) cells.push(Number(c.lat) + "," + Number(c.lng));
      while (cells.length && !cells[cells.length - 1]) cells.pop();
      return cells.join(" | ");
    }).filter(Boolean).join("\n");
  }

  /* 旅游文本 <-> 数组：每行「日期 | 城市 | 景点 / 行程 | 备注（| 纬度,经度）」，日期可省略 */
  function parseTravelText(text) {
    const out = [];
    String(text || "").replace(/\r\n?/g, "\n").split("\n")
      .map((line) => line.trim()).filter(Boolean)
      .forEach((line) => {
        const parts = line.split(/\s*[|｜]\s*/).map((s) => s.trim());
        if (!parts.length) return;
        const firstIsDate = isConcertDate(parts[0]);
        if (parts.length === 1 && firstIsDate) return;
        let date = "";
        let rest = parts;
        if (firstIsDate) { date = normConcertDate(parts[0]); rest = parts.slice(1); }
        const city = rest[0] || "";
        const spot = rest[1] || "";
        let note = rest[2] || "";
        if (!city && !spot && !note) return;
        const item = { date: date, city: city, spot: spot, note: note };
        const extra = rest.slice(3).filter(Boolean);
        if (extra.length) {
          const m = extra.length === 1 ? extra[0].match(/^(-?\d+(?:\.\d+)?)\s*[,，]\s*(-?\d+(?:\.\d+)?)$/) : null;
          if (m && Math.abs(Number(m[1])) <= 90 && Math.abs(Number(m[2])) <= 180) {
            item.lat = Number(m[1]);
            item.lng = Number(m[2]);
          } else {
            item.note = [note].concat(extra).filter(Boolean).join(" | ");
          }
        }
        out.push(item);
      });
    return out;
  }

  function travelsToText(list) {
    return (list || []).map((c) => {
      const cells = [c.date || "", c.city || "", c.spot || "", c.note || ""];
      if (!cells[0]) cells.shift();
      if (hasCoord(c)) cells.push(Number(c.lat) + "," + Number(c.lng));
      while (cells.length && !cells[cells.length - 1]) cells.pop();
      return cells.join(" | ");
    }).filter(Boolean).join("\n");
  }

  function parseData(src) {
    const factory = new Function(
      src + "\nreturn {" +
      " site: typeof SITE !== 'undefined' ? SITE : {}," +
      " track: typeof TRACK !== 'undefined' ? TRACK : {}," +
      " playlist: typeof PLAYLIST !== 'undefined' ? PLAYLIST : []," +
      " skills: typeof SKILLS !== 'undefined' ? SKILLS : []," +
      " posts: typeof POSTS !== 'undefined' ? POSTS : []," +
      " notes: typeof NOTES !== 'undefined' ? NOTES : []," +
      " tags: typeof TAGS !== 'undefined' ? TAGS : []," +
      " concerts: typeof CONCERTS !== 'undefined' ? CONCERTS : []" +
      ", travels: typeof TRAVELS !== 'undefined' ? TRAVELS : [] };"
    );
    const d = factory();
    return {
      site: d.site || {},
      track: d.track || {},
      playlist: (d.playlist || []).map((s) => ({
        title: String(s.title || ""),
        artist: String(s.artist || ""),
        total: String(s.total || ""),
        src: String(s.src || "")
      })),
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
      tags: (d.tags || []).map(String),
      concerts: (d.concerts || []).map((c) => {
        const item = {
          date: String((c && c.date) || ""),
          city: String((c && c.city) || ""),
          venue: String((c && c.venue) || ""),
          title: String((c && c.title) || ""),
          note: String((c && c.note) || "")
        };
        if (hasCoord(c)) { item.lat = Number(c.lat); item.lng = Number(c.lng); }
        return item;
      }),
      travels: (d.travels || []).map((c) => {
        const item = {
          date: String((c && c.date) || ""),
          city: String((c && c.city) || ""),
          spot: String((c && c.spot) || ""),
          note: String((c && c.note) || "")
        };
        if (hasCoord(c)) { item.lat = Number(c.lat); item.lng = Number(c.lng); }
        return item;
      })
    };
  }

  function serialize(d) {
    const out = [];
    out.push("const SITE = " + JSON.stringify(d.site || {}, null, 2) + ";");
    out.push("");
    out.push("const TRACK = " + JSON.stringify(d.track || {}, null, 2) + ";");
    out.push("");
    out.push("const PLAYLIST = [");
    (d.playlist || []).forEach((s) => {
      out.push("  { title: " + q(s.title || "") + ", artist: " + q(s.artist || "") + ", total: " + q(s.total || "") +
        (s.src ? ", src: " + q(s.src) : "") + " },");
    });
    out.push("];");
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
    out.push("const CONCERTS = [");
    const concertList = d.concerts || [];
    if (!concertList.length) out[out.length - 1] = "const CONCERTS = [];";
    concertList.forEach((c) => {
      out.push("  { date: " + q(c.date || "") + ", city: " + q(c.city || "") + ", venue: " + q(c.venue || "") +
        ", title: " + q(c.title || "") + ", note: " + q(c.note || "") +
        (hasCoord(c) ? ", lat: " + Number(c.lat) + ", lng: " + Number(c.lng) : "") + " },");
    });
    if (concertList.length) out.push("];");
    out.push("");
    const travelList = d.travels || [];
    out.push("const TRAVELS = [");
    if (!travelList.length) out[out.length - 1] = "const TRAVELS = [];";
    travelList.forEach((c) => {
      out.push("  { date: " + q(c.date || "") + ", city: " + q(c.city || "") + ", spot: " + q(c.spot || "") +
        ", note: " + q(c.note || "") +
        (hasCoord(c) ? ", lat: " + Number(c.lat) + ", lng: " + Number(c.lng) : "") + " },");
    });
    if (travelList.length) out.push("];");
    out.push("");
    return out.join("\n");
  }

  /* 图片：正文里独立一行 ![](地址) 或 ![图注](地址) 会渲染成 <figure>；行内也支持 */
  const IMG_LINE = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;
  const IMG_SRC_OK = /^(https?:\/\/|assets\/|\.?\/)/i;

  // alt / src 需已转义
  function imgHTML(altEsc, srcEsc) {
    const src = String(srcEsc || "").trim();
    if (!IMG_SRC_OK.test(src)) return "";
    return `<img src="${src}" alt="${String(altEsc || "").trim()}" loading="lazy" decoding="async">`;
  }

  function imgMdPreview(text) {
    return String(text || "").replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt) =>
      alt.trim() ? "［图片：" + alt.trim() + "］" : "［图片］");
  }

  /* 纯文本 -> 文章 HTML（空行分段；## 小标题；- 列表；**加粗**；图片） */
  function inlineMd(s) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, src) => imgHTML(alt, src) || m);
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
      const img = line.match(IMG_LINE);
      if (img) {
        flushPara(); flushList();
        const tag = imgHTML(esc(img[1]), esc(img[2]));
        if (tag) {
          out.push(`<figure class="article-figure">${tag}${img[1].trim() ? `<figcaption>${esc(img[1].trim())}</figcaption>` : ""}</figure>`);
        } else {
          out.push("<p>" + inlineMd(line) + "</p>");
        }
      } else if (/^##\s+/.test(line)) {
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

  function htmlAttr(tag, name) {
    const re = new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')", "i");
    const m = String(tag || "").match(re);
    if (!m) return "";
    const v = m[1] != null ? m[1] : m[2];
    return String(v).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  }

  function imgTagToMd(tag) {
    const src = htmlAttr(tag, "src");
    if (!src) return "";
    return "![" + htmlAttr(tag, "alt") + "](" + src + ")";
  }

  /* 文章 HTML -> 可编辑纯文本 */
  function htmlToText(html) {
    let s = String(html || "");
    s = s.replace(/<figure[^>]*>([\s\S]*?)<\/figure>/gi, (m, inner) => {
      const tag = inner.match(/<img\b[^>]*>/i);
      const md = tag ? imgTagToMd(tag[0]) : "";
      return md ? "\n\n" + md + "\n\n" : "";
    });
    // 剩下的 <img> 都在段落里，按行内图片还原（不拆段）
    s = s.replace(/<img\b[^>]*>/gi, (m) => imgTagToMd(m));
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

  /* ---------------- 自动排版：把粘贴进来的纯文本整理成小标题 / 分点 / 加粗 ---------------- */

  const RE_LIST_BULLET = /^[-*]\s+(.+)$/;
  const RE_DECOR = /^[•·▪▫◆●○▶►✔✅⭐★☆♦※→]\s*/;
  const RE_HEAD_ANY = /^#{1,6}\s+(.+)$/;
  const RE_IMAGE_LINE2 = /^!\[[^\]]*\]\([^)\s]+\)$/;
  const RE_BLOCK_START = /^(?:[-*•·▪▫◆●○▶►✔✅⭐★☆♦※→]\s*|\d{1,2}\s*[.．、)）]|[一二三四五六七八九十]{1,3}[、.．]|[（(][一二三四五六七八九十\d]{1,3}[）)]|[①②③④⑤⑥⑦⑧⑨⑩⑪⑫]|#{1,6}\s)/;

  const stripDeco = (s) => String(s || "").replace(RE_DECOR, "").trim();

  function numberedOf(t) {
    let m = t.match(/^([一二三四五六七八九十]{1,3})\s*[、.．]\s*(.+)$/);
    if (m) return { marker: m[1] + "、", rest: m[2].trim(), cn: true };
    m = t.match(/^[（(]([一二三四五六七八九十]{1,3})[）)]\s*(.+)$/);
    if (m) return { marker: "（" + m[1] + "）", rest: m[2].trim(), cn: true };
    m = t.match(/^[（(](\d{1,2})[）)]\s*(.+)$/);
    if (m) return { marker: "（" + m[1] + "）", rest: m[2].trim() };
    m = t.match(/^([①②③④⑤⑥⑦⑧⑨⑩⑪⑫])\s*(.*)$/);
    if (m) return { marker: m[1], rest: m[2].trim() };
    m = t.match(/^(\d{1,2})\s*([.．、)）])\s*(.*)$/);
    if (m) {
      if (/[.．]/.test(m[2]) && /^\d/.test(m[3])) return null; // 1.5 这类不是列表
      if (m[3]) return { marker: m[1] + m[2], rest: m[3].trim() };
    }
    return null;
  }

  function nextNonEmptyLine(lines, idx) {
    for (let k = idx + 1; k < lines.length; k++) if (lines[k].trim()) return lines[k].trim();
    return "";
  }

  function looksLikeHeadingText(t) {
    return t.length >= 2 && t.length <= 20 && !/[，,。；;：:、！!?？]/.test(t) && !/[吗呢吧了着过的啊呀哦嗯]$/.test(t);
  }

  function classifyFmtLine(lines, idx) {
    const raw = lines[idx].trim();
    let m = raw.match(/^[•·▪▫◆●○▶►✔✅⭐★☆♦※→]\s*(.+)$/);
    if (m) return { type: "item", text: stripDeco(m[1]).trim() };
    const t = stripDeco(raw);
    m = t.match(RE_HEAD_ANY);
    if (m) return { type: "heading", text: m[1].trim() };
    if (RE_IMAGE_LINE2.test(t)) return { type: "image" };
    m = t.match(RE_LIST_BULLET);
    if (m) return { type: "item", text: m[1].trim() };
    m = t.match(/^【([^】]{2,26})】$/);
    if (m) return { type: "heading", text: m[1].trim() };
    const nm = numberedOf(t);
    if (nm) {
      const rest = nm.rest;
      if (!rest) return { type: "item", text: nm.marker };
      const nx = nextNonEmptyLine(lines, idx);
      const nextIsBlock = !!nx && RE_BLOCK_START.test(nx);
      if (rest.length <= 18 && looksLikeHeadingText(rest)) {
        if (nm.cn) return { type: "heading", text: t };
        if (nx && !nextIsBlock) return { type: "heading", text: t };
      }
      return { type: "item", text: rest };
    }
    // 没有标点的短行，位于段首且后面紧跟正文 → 当作小标题
    if (
      t.length >= 2 && t.length <= 22 &&
      !/[。！？!?，,；;：:、…]/.test(t) &&
      !/[吗呢吧了着过的啊呀哦嗯]$/.test(t) &&
      !/[我你他她它咱俺您]/.test(t) &&
      !/\*\*/.test(t) &&
      !RE_BLOCK_START.test(t) &&
      (idx === 0 || !lines[idx - 1].trim())
    ) {
      const nx = nextNonEmptyLine(lines, idx);
      if (nx && (nx.length > t.length || RE_BLOCK_START.test(nx))) return { type: "heading", text: t };
    }
    return { type: "plain" };
  }

  // 给一段文字的开头概括加粗：`标签：内容` → `**标签**：内容`，分点里还会兼容 `概括，内容`
  function boldFmtLead(text, isItem) {
    const s = String(text || "").trim();
    if (!s || /^\*\*/.test(s) || /!\[[^\]]*\]\(/.test(s)) return { text: s, bold: false };
    let m = s.match(/^【([^】]{1,14})】\s*([：:]?)\s*(.*)$/);
    if (m && !/\*\*/.test(m[1])) {
      return { text: "**" + m[1].trim() + "**" + (m[2] || " ") + m[3], bold: true };
    }
    m = s.match(/^([\u4e00-\u9fffA-Za-z0-9][\u4e00-\u9fffA-Za-z0-9·_+\-./#（）()]{1,13})\s*([：:])\s*(.+)$/);
    if (m) {
      const label = m[1];
      const bad = /^\d+$/.test(label) || /^(https?|ftp|mailto)$/i.test(label) || /^[我你他她它咱俺您]/.test(label) || /^(说|问|答|讲|喊|笑|哭|道)/.test(label);
      if (!bad && !/\*\*/.test(label)) return { text: "**" + label + "**" + m[2] + m[3], bold: true };
    }
    if (isItem) {
      m = s.match(/^([^\s，,。；;：:—\-【】]{2,14})([，,。；;]|——|—)(\s*)(.+)$/);
      if (m) {
        const label = m[1];
        const bad = /^\d+$/.test(label) || /^[我你他她它咱俺您]/.test(label) || /\*\*/.test(label);
        if (!bad) return { text: "**" + label + "**" + m[2] + m[3] + m[4], bold: true };
      }
      if (s.length <= 16 && !/\*\*/.test(s)) return { text: "**" + s + "**", bold: true };
    }
    return { text: s, bold: false };
  }

  const endsSentence = (s) => /[。！？!?…；;：:」』”"）)\]】.]\s*$/.test(String(s || ""));

  function joinSoft(a, b) {
    if (!a) return b;
    const cjk = /[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/;
    const last = a.slice(-1), first = b.slice(0, 1);
    return a + (cjk.test(last) || cjk.test(first) ? "" : " ") + b;
  }

  function makeExcerpt(blocks) {
    let pick = "";
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (/^#{1,6}\s/.test(b) || /^!\[/.test(b)) continue;
      pick = b.split("\n")[0].replace(/^-\s+/, "");
      break;
    }
    if (!pick) return "";
    const plain = String(pick)
      .replace(/!\[[^\]]*\]\([^)\s]+\)/g, " ")
      .replace(/\*\*/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!plain) return "";
    if (plain.length <= 54) return plain;
    const cut = plain.slice(0, 54);
    const m = cut.match(/^.*?[。！？!?；;]/);
    if (m && m[0].length >= 12) return m[0];
    return cut.replace(/[，,、；;：:\s]+$/, "") + "…";
  }

  const normTitleKey = (s) => String(s || "").replace(/[\s《》“”"'‘’·:：\-—|｜]/g, "").toLowerCase();

  function isTitleLine(t) {
    if (t.length < 2 || t.length > 30) return false;
    if (/[。！？!?；;，,：:…]/.test(t)) return false;
    if (RE_BLOCK_START.test(t) || RE_IMAGE_LINE2.test(t)) return false;
    if (/[吗呢吧了着过的啊呀哦嗯]$/.test(t)) return false;
    if (/\*\*/.test(t)) return false;
    return true;
  }

  function autoFormat(raw, opts) {
    opts = opts || {};
    const existingTitle = String(opts.title || "").trim();
    const existingExcerpt = String(opts.excerpt || "").trim();
    const stats = { headings: 0, items: 0, bolds: 0, paragraphs: 0 };
    const src = String(raw || "").replace(/\r\n?/g, "\n").replace(/[\u00a0\u3000]/g, " ");
    const lines = src.split("\n").map((l) => l.replace(/[ \t]+$/g, "").replace(/^[ \t]+/g, ""));
    while (lines.length && !lines[0].trim()) lines.shift();
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    if (!lines.length) return { text: "", title: existingTitle, excerpt: existingExcerpt, stats, titleFilled: false, excerptFilled: false };

    let title = existingTitle;
    let titleFilled = false;
    const top = lines.findIndex((l) => l.trim());
    const first = lines[top].trim();
    const restCount = lines.slice(top + 1).filter((l) => l.trim()).length;
    let cand = "";
    const tm = first.match(/^(?:标题|题目|文章标题)\s*[：:]\s*(.+)$/);
    if (tm) { cand = tm[1].trim(); lines.splice(top, 1); }
    else if (existingTitle && normTitleKey(first) === normTitleKey(existingTitle)) { lines.splice(top, 1); }
    else if (restCount >= 1 && isTitleLine(first)) {
      const afterBlank = top + 1 >= lines.length || !lines[top + 1].trim();
      const nextLine = nextNonEmptyLine(lines, top);
      if (afterBlank || nextLine.length >= first.length + 6) { cand = first; lines.splice(top, 1); }
    }
    if (cand) {
      if (!title) { title = cand; titleFilled = true; }
      else if (normTitleKey(cand) !== normTitleKey(title)) lines.splice(top, 0, "## " + cand);
    }

    const blocks = [];
    let para = "";
    let inList = false;
    const flushPara = () => {
      if (para) { blocks.push(para); para = ""; inList = false; stats.paragraphs++; }
    };
    for (let j = 0; j < lines.length; j++) {
      const line = lines[j].trim();
      if (!line) { flushPara(); continue; }
      const cls = classifyFmtLine(lines, j);
      if (cls.type === "heading") { flushPara(); blocks.push("## " + cls.text); inList = false; stats.headings++; continue; }
      if (cls.type === "image") { flushPara(); blocks.push(line); inList = false; continue; }
      if (cls.type === "item") {
        flushPara();
        const b = boldFmtLead(cls.text, true);
        if (b.bold) stats.bolds++;
        if (inList && blocks.length) blocks[blocks.length - 1] += "\n- " + b.text;
        else { blocks.push("- " + b.text); inList = true; }
        stats.items++;
        continue;
      }
      const pb = boldFmtLead(line, false);
      if (pb.bold) stats.bolds++;
      if (para) {
        // 只有上一行很长且没句末标点时才当成自动换行接起来，避免把短行硬拼在一起
        if (endsSentence(para) || para.length < 28) { flushPara(); para = pb.text; }
        else para = joinSoft(para, pb.text);
      } else para = pb.text;
    }
    flushPara();

    const text = blocks.join("\n\n");
    let excerpt = existingExcerpt;
    let excerptFilled = false;
    if (opts.fillExcerpt && !existingExcerpt) {
      const ex = makeExcerpt(blocks);
      if (ex) { excerpt = ex; excerptFilled = true; }
    }
    return { text, title, excerpt, stats, titleFilled, excerptFilled };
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

  function defaultIntro(site) {
    const owner = String((site && site.owner) || "晚").trim() || "晚";
    const since = (site && site.since) || "";
    return "你好，我是" + owner + "。这个站点从 " + since + " 开始，用来放我的观影笔记、生活碎片和随手写的随笔。\n\n喜欢悬疑，也喜欢综艺。喜欢夜里看片，白天写点东西。这里不追求更新频率，只记录当下真实在想的事。";
  }

  function sortPosts(posts) {
    return posts.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }

  const Core = {
    parseData, serialize, textToHtml, htmlToText, b64encode, b64decode,
    genId, today, sortPosts, tplEsc, playlistToText, parsePlaylistText, imgMdPreview, autoFormat,
    concertsToText, parseConcertText, travelsToText, parseTravelText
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
      token: getToken(), user: null, data: null, sha: "", raw: "", locked: false,
      ready: false, busy: false, tab: "posts", editing: null,
      msg: null, gateMsg: null, confirmPost: null, confirmNote: null, confirmLock: false,
      avatarPreview: null, bgPreview: null, fmtUndo: null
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

  /* 远程 data.js 可能是明文，也可能是带访问口令的加密文件（window.__WF_LOCK = {...}） */
  async function loadRemote() {
    const res = await gh("GET", "/repos/" + CFG.owner + "/" + CFG.repo + "/contents/" + CFG.path + "?ref=" + CFG.branch);
    const raw = b64decode(res.content || "");
    const L = G.WFLock;
    let plain = raw;
    if (/window\.__WF_LOCK\s*=/.test(raw)) {
      if (!L || !L.decryptStored) {
        throw new Error("线上内容已加密，但当前页面没有加载解密模块，请刷新页面后重试。");
      }
      try {
        plain = await L.decryptStored(raw);
      } catch (e) {
        throw new Error("当前浏览器还没有本站的访问口令密钥：请刷新页面、输入访问口令解锁后，再打开写作后台。");
      }
      state.locked = true;
    } else {
      state.locked = false;
    }
    state.sha = res.sha;
    state.raw = raw;
    state.data = parseData(plain);
  }

  /* opts.mode: "plain"（取消口令，公开明文）| "newpass"（用新口令重新加密）| 省略（按当前状态：已加密则用记住的密钥重新加密） */
  async function publish(message, opts) {
    opts = opts || {};
    const plain = serialize(state.data);
    const L = G.WFLock;
    let bodyText = plain;
    let nextStore = null;
    if (opts.mode === "plain") {
      bodyText = plain;
    } else if (opts.mode === "newpass") {
      if (!L || !L.encryptWithPass) throw new Error("当前页面没有加载加密模块，请刷新页面后重试。");
      const enc = await L.encryptWithPass(plain, opts.pass);
      bodyText = enc.text;
      nextStore = enc.store;
    } else if (state.locked) {
      if (!L || !L.encryptWithStored) throw new Error("当前页面没有加载加密模块，请刷新页面后重试。");
      try {
        bodyText = await L.encryptWithStored(plain);
      } catch (e) {
        throw new Error("当前浏览器没有记住访问口令，无法加密保存：请刷新页面、输入访问口令解锁后再试。");
      }
    }
    const res = await gh("PUT", "/repos/" + CFG.owner + "/" + CFG.repo + "/contents/" + CFG.path, {
      message: message,
      content: b64encode(bodyText),
      sha: state.sha,
      branch: CFG.branch
    });
    if (res && res.content && res.content.sha) state.sha = res.content.sha;
    state.raw = bodyText;
    if (opts.mode === "plain") {
      state.locked = false;
      if (L && L.clearStore) L.clearStore();
    } else if (opts.mode === "newpass") {
      state.locked = true;
      if (L && L.saveStore && nextStore) L.saveStore(nextStore);
    }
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
    html += state.tab === "posts" ? postsHTML() : state.tab === "notes" ? notesHTML() : settingsHTML();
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
      <button class="admin-tab ${state.tab === "settings" ? "active" : ""}" data-act="tab" data-tab="settings">设置</button>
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
        <div class="editor-tools">
          <input id="bodyImageFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden />
          <button type="button" class="btn btn-ghost btn-sm" data-act="pick-body-image" ${state.busy ? "disabled" : ""}>＋ 插入图片</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="auto-format" title="把粘贴进来的文字整理成小标题、分点列表和重点加粗（Ctrl+Shift+F）">✦ 自动排版</button>
          <span class="admin-hint" id="imgHint">图片会上传到仓库 assets/images/posts/ 并插入到光标处；粘贴整篇文字时会自动排版，也可以点「自动排版」整理小标题、分点和重点加粗。</span>
        </div>
        <div class="editor-tools editor-fmt-bar" id="fmtBar" hidden>
          <span class="admin-hint" id="fmtHint"></span>
          <button type="button" class="btn btn-ghost btn-sm" data-act="undo-format" hidden>撤销排版</button>
        </div>
        <textarea id="fBody" class="mono" rows="15" placeholder="在这里写正文，或把写好的整篇文章粘贴进来……">${esc(e.body)}</textarea>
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
        <p>${esc(imgMdPreview(n.text))}</p>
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
          <div class="editor-tools">
            <input id="noteImageFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden />
            <button type="button" class="btn btn-ghost btn-sm" data-act="pick-note-image" ${state.busy ? "disabled" : ""}>＋ 插入图片</button>
            <span class="admin-hint" id="imgHint">图片会上传到仓库 assets/images/posts/ 并插入到光标处；也可以直接粘贴截图或把图片拖进来。</span>
          </div>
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

  function settingsHTML() {
    const s = state.data.site || {};
    const owner = String(s.owner || "晚").trim() || "晚";
    const preview = state.avatarPreview || s.avatar || "";
    const bgPreviewSrc = state.bgPreview || s.bgImage || "";
    const avatarBox = preview
      ? `<div class="avatar admin-avatar"><img src="${esc(preview)}" alt="头像预览"></div>`
      : `<div class="avatar admin-avatar">${esc(owner.slice(-1))}</div>`;
    return `<div class="admin-panel">
      <div class="admin-panel-head"><b>头像</b><span class="admin-hint">上传后自动裁成正方形并压缩，存到仓库 ${esc(AVATAR_PATH)}</span></div>
      <div class="admin-avatar-row">
        ${avatarBox}
        <div class="admin-avatar-actions">
          <input id="avatarFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden />
          <div class="admin-actions">
            <button class="btn btn-ghost btn-sm" data-act="pick-avatar" ${state.busy ? "disabled" : ""}>选择图片…</button>
            ${state.avatarPreview ? `<button class="btn btn-primary btn-sm" data-act="save-avatar" ${state.busy ? "disabled" : ""}>保存头像</button>` : ""}
            ${s.avatar && !state.avatarPreview ? `<button class="btn btn-ghost btn-sm" data-act="clear-avatar" ${state.busy ? "disabled" : ""}>移除头像</button>` : ""}
          </div>
          <span class="admin-hint">${state.avatarPreview ? "已选好图片并裁剪为正方形，点「保存头像」上传。" : (s.avatar ? "正在使用图片头像。" : "当前是文字头像（取署名的最后一个字）。")}</span>
        </div>
      </div>
      <div class="field">
        <label for="setAvatar">头像图片地址 <span class="field-tip">留空则用文字头像；也可以直接填外部图片链接</span></label>
        <input id="setAvatar" type="text" value="${esc(s.avatar || "")}" placeholder="assets/images/avatar.png" spellcheck="false" />
      </div>

      <div class="admin-panel-head admin-settings-head"><b>背景图片</b><span class="admin-hint">全站背景换成一张图片，卡片浮在上面；没有背景图时是纯色</span></div>
      <div class="admin-bg-row">
        ${bgPreviewSrc
          ? `<div class="admin-bg-thumb"><img src="${esc(bgPreviewSrc)}" alt="背景预览"></div>`
          : `<div class="admin-bg-thumb">${s.bgImage ? "" : "暂无背景图"}</div>`}
        <div class="admin-avatar-actions">
          <input id="bgFile" type="file" accept="image/png,image/jpeg,image/webp" hidden />
          <div class="admin-actions">
            <button class="btn btn-ghost btn-sm" data-act="pick-bg" ${state.busy ? "disabled" : ""}>选择图片…</button>
            ${state.bgPreview ? `<button class="btn btn-primary btn-sm" data-act="save-bg" ${state.busy ? "disabled" : ""}>保存背景图</button>` : ""}
            ${s.bgImage && !state.bgPreview ? `<button class="btn btn-ghost btn-sm" data-act="clear-bg" ${state.busy ? "disabled" : ""}>移除背景图</button>` : ""}
          </div>
          <span class="admin-hint">${state.bgPreview ? "已选好并压缩，点「保存背景图」上传（建议横版图片）。" : (s.bgImage ? "正在使用图片背景。" : "当前是纯色背景；上传或填一个图片链接即可换成图片背景。")}</span>
        </div>
      </div>
      <div class="field">
        <label for="setBgImage">背景图片地址 <span class="field-tip">也可以直接填图片链接（https:// 开头）；留空则是纯色背景</span></label>
        <input id="setBgImage" type="text" value="${esc(s.bgImage || "")}" placeholder="assets/images/bg.jpg" spellcheck="false" />
      </div>

      <div class="admin-panel-head admin-settings-head"><b>站点与个人信息</b><span class="admin-hint">保存后首页名片、关于页、导航与浏览器标题一起更新</span></div>
      <div class="row-2">
        <div class="field"><label for="setName">站点名</label><input id="setName" type="text" value="${esc(s.name || "")}" placeholder="晚风小站" /></div>
        <div class="field"><label for="setOwner">署名 / 昵称</label><input id="setOwner" type="text" value="${esc(s.owner || "")}" placeholder="晚风" /></div>
      </div>
      <div class="row-2">
        <div class="field"><label for="setRole">状态（名片上的小字）</label><input id="setRole" type="text" value="${esc(s.role || "")}" placeholder="在读 · infp" /></div>
        <div class="field"><label for="setSince">建站时间</label><input id="setSince" type="date" value="${esc(s.since || "")}" /></div>
      </div>
      <div class="field">
        <label for="setDesc">网站简介 <span class="field-tip">显示在「关于」页标题下面</span></label>
        <textarea id="setDesc" rows="2" placeholder="观影笔记、生活碎片和随手写的随笔。">${esc(s.description || "")}</textarea>
      </div>

      <div class="admin-panel-head admin-settings-head"><b>关于页</b><span class="admin-hint">自我介绍里空一行可分段</span></div>
      <div class="field">
        <label for="setIntro">自我介绍</label>
        <textarea id="setIntro" rows="5" placeholder="你好，我是……">${esc(s.intro || defaultIntro(s))}</textarea>
      </div>
      <div class="row-2">
        <div class="field"><label for="setLikes">喜欢</label><input id="setLikes" type="text" value="${esc(s.likes || DEFAULT_LIKES)}" /></div>
        <div class="field"><label for="setContact">联系</label><input id="setContact" type="text" value="${esc(s.contact || DEFAULT_CONTACT)}" /></div>
      </div>

      <div class="admin-panel-head admin-settings-head"><b>标签</b><span class="admin-hint">首页标签云与「标签数量」，用逗号分隔；全部删掉就不再显示</span></div>
      <div class="field">
        <label for="setTags">标签列表</label>
        <input id="setTags" type="text" value="${esc((state.data.tags || []).join(", "))}" placeholder="悬疑, 综艺, 观影笔记" />
      </div>
      <p class="admin-hint admin-hint-block">首页的「技术栈」不需要手动维护：会根据文章和随笔里提到的技术关键词（如 STM32、Python、Git）自动生成。</p>

      <div class="admin-panel-head admin-settings-head"><b>正在听 · 歌单</b><span class="admin-hint">一行一首，第一首为默认显示；用 - 分隔歌名、歌手、时长</span></div>
      <div class="field">
        <label for="setPlaylist">播放列表 <span class="field-tip">首页播放器的上一首 / 下一首会按这个列表循环切换</span></label>
        <textarea id="setPlaylist" rows="8" spellcheck="false" placeholder="晴天 - 周杰伦 - 4:29">${esc(playlistToText(state.data.playlist))}</textarea>
      </div>

      <div class="admin-panel-head admin-settings-head"><b>演唱会地图</b><span class="admin-hint">一行一场，用 | 分隔；日期可省略，也可写区间（2025-06-21/22、2025-12-26~2026-01-13），城市会自动在地图上点亮</span></div>
      <div class="field">
        <label for="setConcerts">看过的演唱会 <span class="field-tip">格式：日期 | 城市 | 场馆 | 演出 | 备注（备注可省略；最后可再加一格「纬度,经度」精确到场馆）</span></label>
        <textarea id="setConcerts" rows="6" spellcheck="false" placeholder="2024-05-18 | 上海 | 梅赛德斯-奔驰文化中心 | 周杰伦 嘉年华世界巡回演唱会 | 内场第三排">${esc(concertsToText(state.data.concerts))}</textarea>
      </div>
      <div class="admin-panel-head admin-settings-head"><b>旅游地图</b><span class="admin-hint">一行一处，用 | 分隔；日期可省略，也可只写到月份（2025-05），城市会自动点亮并按第一次去的先后连成旅行轨迹</span></div>
      <div class="field">
        <label for="setTravels">去过的地方 <span class="field-tip">格式：日期 | 城市 | 景点 / 行程 | 备注（景点、备注可省略；最后可再加一格「纬度,经度」精确定位）</span></label>
        <textarea id="setTravels" rows="6" spellcheck="false" placeholder="2025-05-01 | 大理 | 洱海 · 大理古城 | 环洱海骑行&#10;2024-10 | 成都 | 宽窄巷子 · 大熊猫基地&#10;2023-08 | 东京 | 浅草寺 · 涩谷">${esc(travelsToText(state.data.travels))}</textarea>
      </div>
      <div class="field">
        <label for="setMapKey">腾讯地图 Key <span class="field-tip">「演唱会」和「旅行」两张地图共用这个 Key；留空则只显示城市列表和时间线</span></label>
        <input id="setMapKey" type="text" value="${esc((state.data.site && state.data.site.tmapKey) || "")}" placeholder="请到腾讯位置服务平台官网申请自己的 key 后替换此处占位符" spellcheck="false" autocomplete="off" />
      </div>
      <p class="admin-hint admin-hint-block">地图使用腾讯地图 GL JS（JavaScript API GL）。申请 Key：打开 <a href="https://lbs.qq.com/" target="_blank" rel="noopener">lbs.qq.com</a> 登录 →「控制台」→「应用管理」→「我的应用」→「创建应用」→「添加 Key」，勾选「Web 端 (JavaScript API GL)」、不勾任何产品；把生成的 Key 填进上面这一栏，并建议在 Key 设置里把域名白名单设为 <code>feng8899-ui.github.io</code>（Key 会写进公开的 data.js，白名单能防止被别人盗用）。城市按内置的常见城市坐标自动打点（旅行还内置了大理、丽江、敦煌、东京、巴黎等 100 多个热门目的地）；没收录的写成附近城市名，或在末尾补一格经纬度。</p>

      <div class="admin-panel-head admin-settings-head"><b>访问权限</b><span class="admin-hint">${state.locked ? "当前：已加密 —— 访客需要输入访问口令才能看到内容" : "当前：公开 —— 任何拿到链接的人都能查看内容"}</span></div>
      <p class="admin-hint admin-hint-block">设置后，文章、随笔、演唱会与旅行记录等所有内容会在提交前用你的口令加密，再写入 <code>assets/data.js</code>：别人即使打开链接或翻看仓库文件，没有口令也读不到内容。访客始终无法修改内容——改写需要你的 GitHub 令牌。<b>口令忘记无法找回</b>，请记牢；本机浏览器会记住解锁状态，换设备或清除浏览器数据后需重新输入一次。</p>
      <div class="row-2">
        <div class="field"><label for="setLockPass">${state.locked ? "修改访问口令" : "设置访问口令"} <span class="field-tip">${state.locked ? "留空表示保持当前口令不变" : "至少 6 位；留空保存则保持公开"}</span></label><input id="setLockPass" type="password" placeholder="${state.locked ? "输入新口令" : "输入访问口令（至少 6 位）"}" autocomplete="new-password" spellcheck="false" /></div>
        <div class="field"><label for="setLockPass2">再输入一次</label><input id="setLockPass2" type="password" placeholder="重复访问口令" autocomplete="new-password" spellcheck="false" /></div>
      </div>
      ${state.locked ? `<div class="admin-actions"><button class="btn btn-danger btn-sm${state.confirmLock ? " confirming" : ""}" data-act="clear-lock" ${state.busy ? "disabled" : ""}>${state.confirmLock ? "确认取消口令并公开？" : "取消访问口令（公开发布）"}</button></div>` : ""}

      <div class="admin-actions">
        <button class="btn btn-primary" data-act="save-settings" ${state.busy ? "disabled" : ""}>${state.busy ? "提交中…" : "保存并发布"}</button>
        <button class="btn btn-ghost" data-act="reset-settings" ${state.busy ? "disabled" : ""}>还原</button>
      </div>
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

  /* ---------------- 正文 / 随笔：插入图片（上传到仓库 assets/images/posts/） ---------------- */

  const UPLOAD_DIR = "assets/images/posts";
  const MAX_IMG_EDGE = 1600;

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ""));
      r.onerror = () => reject(new Error("读取图片失败，换一张试试。"));
      r.readAsDataURL(file);
    });
  }

  // 压到最长边 1600px：截图（png）尽量保留清晰度，照片 / 大图转 jpg
  async function prepareImage(file) {
    if (!/^image\//.test(file.type || "")) throw new Error("只支持图片文件（jpg / png / webp / gif）。");
    if (file.size > 20 * 1024 * 1024) throw new Error("图片太大了（超过 20MB），换一张小一点的。");
    if (file.type === "image/gif") {
      if (file.size > 6 * 1024 * 1024) throw new Error("GIF 太大了（超过 6MB），换一张小一点的。");
      return { dataUrl: await fileToDataUrl(file), ext: "gif" };
    }
    let img;
    try { img = await loadImage(file); } catch (e) { throw new Error("这张图片打不开，换一张试试。"); }
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    if (!w || !h) throw new Error("这张图片打不开，换一张试试。");
    const scale = Math.min(1, MAX_IMG_EDGE / Math.max(w, h));
    const cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    if (file.type === "image/png") {
      ctx.drawImage(img, 0, 0, cw, ch);
      const png = canvas.toDataURL("image/png");
      if (png.length <= 1600 * 1024) return { dataUrl: png, ext: "png" };
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, 0, 0, cw, ch);
    let q = 0.86, out = canvas.toDataURL("image/jpeg", q);
    while (out.length > 1500 * 1024 && q > 0.5) { q -= 0.1; out = canvas.toDataURL("image/jpeg", q); }
    return { dataUrl: out, ext: "jpg" };
  }

  async function uploadImage(file) {
    const prepared = await prepareImage(file);
    const dataUrl = prepared.dataUrl;
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    const name = "img-" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" +
      Date.now().toString(36) + Math.random().toString(36).slice(2, 5) + "." + prepared.ext;
    const b64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
    await gh("PUT", "/repos/" + CFG.owner + "/" + CFG.repo + "/contents/" + UPLOAD_DIR + "/" + name, {
      message: "上传图片：" + name,
      content: b64,
      branch: CFG.branch
    });
    return UPLOAD_DIR + "/" + name;
  }

  // 把 ![](地址) 作为独立一段插到光标处（前后各留空行）
  function insertBlockAtCursor(ta, snippet) {
    if (!ta) return;
    const val = ta.value;
    const start = typeof ta.selectionStart === "number" ? ta.selectionStart : val.length;
    const end = typeof ta.selectionEnd === "number" ? ta.selectionEnd : val.length;
    const before = val.slice(0, start);
    const after = val.slice(end);
    let pre = "", post = "";
    if (before) pre = /\n\s*\n$/.test(before) ? "" : (/\n$/.test(before) ? "\n" : "\n\n");
    if (after) post = /^\n\s*\n/.test(after) ? "" : (/^\n/.test(after) ? "\n" : "\n\n");
    ta.value = before + pre + snippet + post + after;
    const pos = before.length + pre.length + snippet.length;
    try { ta.focus(); ta.setSelectionRange(pos, pos); } catch (e) {}
  }

  function setImgHint(text, type) {
    const el = document.getElementById("imgHint");
    if (!el) return;
    el.textContent = text;
    el.className = "admin-hint" + (type ? " is-" + type : "");
  }

  async function handleImageFiles(files, targetId, kind) {
    const ta = document.getElementById(targetId);
    if (!ta) return;
    const list = Array.from(files || []).filter((f) => f && /^image\//.test(f.type || ""));
    if (!list.length) { setImgHint("只支持图片文件（jpg / png / webp / gif）。", "err"); return; }
    if (state.busy) return;
    const btn = root ? root.querySelector('[data-act="' + (kind === "post" ? "pick-body-image" : "pick-note-image") + '"]') : null;
    const oldLabel = btn ? btn.textContent : "";
    state.busy = true;
    if (btn) { btn.disabled = true; btn.textContent = "上传中…"; }
    let done = 0;
    try {
      for (let i = 0; i < list.length; i++) {
        setImgHint("正在上传第 " + (i + 1) + " / " + list.length + " 张图片…");
        const url = await uploadImage(list[i]);
        insertBlockAtCursor(ta, "![](" + url + ")");
        done++;
      }
      if (kind === "post" && state.editing) state.editing.body = ta.value;
      setImgHint("已插入 " + done + " 张图片。在方括号里写上说明会显示成图注；保存并发布后线上可见。", "ok");
    } catch (err) {
      const msg = err && !err.status && !err.network ? err.message : friendlyError(err);
      setImgHint((done ? "已插入 " + done + " 张，后面的图片上传失败：" : "") + msg, "err");
      if (kind === "post" && state.editing) state.editing.body = ta.value;
    }
    if (btn) { btn.disabled = false; btn.textContent = oldLabel || "＋ 插入图片"; }
    state.busy = false;
  }

  /* ---------------- 正文自动排版（界面逻辑） ---------------- */

  function showFmtHint(text, opts) {
    const bar = document.getElementById("fmtBar");
    const hint = document.getElementById("fmtHint");
    if (!bar || !hint) return;
    hint.textContent = text;
    hint.classList.toggle("is-ok", !!(opts && opts.ok));
    bar.hidden = false;
    const btn = bar.querySelector('[data-act="undo-format"]');
    if (btn) btn.hidden = !(opts && opts.undo);
  }

  function refreshPreviewIfOpen() {
    const box = document.getElementById("previewBox");
    const ta = document.getElementById("fBody");
    if (box && !box.hidden && ta) box.innerHTML = textToHtml(ta.value) || `<p class="admin-empty">还没有正文内容</p>`;
  }

  function applyAutoFormat(opts) {
    const ta = document.getElementById("fBody");
    if (!ta) return;
    const titleEl = document.getElementById("fTitle");
    const exEl = document.getElementById("fExcerpt");
    const raw = ta.value;
    if (!raw.trim()) {
      showFmtHint("正文还是空的，先粘贴或写点内容再排版。", { ok: false, undo: false });
      return;
    }
    const before = { title: titleEl ? titleEl.value : "", excerpt: exEl ? exEl.value : "", body: raw };
    let res;
    try {
      res = autoFormat(raw, { title: before.title, excerpt: before.excerpt, fillExcerpt: true });
    } catch (err) {
      showFmtHint("排版时出了点问题：" + (err && err.message ? err.message : "未知错误"), { ok: false, undo: false });
      return;
    }
    const nextTitle = before.title.trim() ? before.title : res.title;
    const nextExcerpt = before.excerpt.trim() ? before.excerpt : res.excerpt;
    const changed = res.text !== raw || nextTitle !== before.title || nextExcerpt !== before.excerpt;
    if (!changed) {
      showFmtHint("正文已经是排好版的样子，没有改动。", { ok: true, undo: !!state.fmtUndo });
      return;
    }
    ta.value = res.text;
    if (titleEl) titleEl.value = nextTitle;
    if (exEl) exEl.value = nextExcerpt;
    if (state.editing) { state.editing.body = res.text; state.editing.title = nextTitle; state.editing.excerpt = nextExcerpt; }
    state.fmtUndo = before;
    refreshPreviewIfOpen();
    const s = res.stats || {};
    const parts = [];
    if (s.headings) parts.push(s.headings + " 个小标题");
    if (s.items) parts.push(s.items + " 个要点");
    if (s.bolds) parts.push(s.bolds + " 处加粗");
    const filled = [];
    if (res.titleFilled) filled.push("标题");
    if (res.excerptFilled) filled.push("摘要");
    let detail = opts && opts.auto ? "粘贴完成，已自动排版" : "已自动排版";
    if (parts.length) detail += "：" + parts.join("、");
    if (filled.length) detail += (parts.length ? "，" : "：") + "并补上了" + filled.join("和");
    if (!parts.length && !filled.length) detail += "：整理了段落和换行";
    showFmtHint(detail + "。可以点「撤销排版」还原。", { ok: true, undo: true });
  }

  function undoAutoFormat() {
    const u = state.fmtUndo;
    if (!u) return;
    const ta = document.getElementById("fBody");
    const titleEl = document.getElementById("fTitle");
    const exEl = document.getElementById("fExcerpt");
    if (ta) ta.value = u.body;
    if (titleEl) titleEl.value = u.title;
    if (exEl) exEl.value = u.excerpt;
    if (state.editing) { state.editing.body = u.body; state.editing.title = u.title; state.editing.excerpt = u.excerpt; }
    state.fmtUndo = null;
    refreshPreviewIfOpen();
    showFmtHint("已撤销，正文、标题和摘要都恢复成排版前的样子。", { ok: false, undo: false });
  }

  function targetKind(t) {
    if (!t || !t.id) return "";
    if (t.id === "fBody") return "post";
    if (t.id === "noteText") return "note";
    return "";
  }

  function imageFilesOf(ev) {
    const cd = ev.clipboardData;
    const files = [];
    if (!cd) return files;
    if (cd.items && cd.items.length) {
      for (let i = 0; i < cd.items.length; i++) {
        const it = cd.items[i];
        if (it.kind === "file" && /^image\//.test(it.type || "")) {
          const f = it.getAsFile();
          if (f) files.push(f);
        }
      }
    } else if (cd.files) {
      for (let i = 0; i < cd.files.length; i++) {
        if (/^image\//.test(cd.files[i].type || "")) files.push(cd.files[i]);
      }
    }
    return files;
  }

  function onPaste(ev) {
    const kind = targetKind(ev.target);
    if (!kind) return;
    const files = imageFilesOf(ev);
    if (files.length) {
      ev.preventDefault();
      handleImageFiles(files, ev.target.id, kind);
      return;
    }
    if (kind !== "post") return;
    const ta = ev.target;
    const hadContent = ta.value.trim() !== "";
    setTimeout(() => {
      if (!ta.isConnected || document.getElementById("fBody") !== ta) return;
      if (!hadContent) {
        if (ta.value.trim()) applyAutoFormat({ auto: true });
      } else {
        showFmtHint("正文里已经有内容，这次粘贴没有自动改动；需要整理整篇可以点「自动排版」。", { ok: false, undo: !!state.fmtUndo });
      }
    }, 0);
  }

  function onDragOver(ev) {
    const kind = targetKind(ev.target);
    if (!kind) return;
    const dt = ev.dataTransfer;
    if (!dt || !dt.types) return;
    const hasFile = Array.prototype.indexOf.call(dt.types, "Files") >= 0;
    if (!hasFile) return;
    ev.preventDefault();
    dt.dropEffect = "copy";
    ev.target.classList.add("drop-target");
  }

  function onDragLeave(ev) {
    if (targetKind(ev.target)) ev.target.classList.remove("drop-target");
  }

  function onDrop(ev) {
    const kind = targetKind(ev.target);
    if (!kind) return;
    const files = ev.dataTransfer && ev.dataTransfer.files;
    ev.target.classList.remove("drop-target");
    if (!files || !files.length) return;
    ev.preventDefault();
    handleImageFiles(files, ev.target.id, kind);
  }

  /* ---------------- 设置：头像与个人信息 ---------------- */

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image")); };
      img.src = url;
    });
  }

  function avatarDataUrl(img) {
    const S = AVATAR_SIZE;
    const canvas = document.createElement("canvas");
    canvas.width = S;
    canvas.height = S;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#f1ece4";
    ctx.fillRect(0, 0, S, S);
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const side = Math.min(w, h);
    const sx = (w - side) / 2;
    const sy = (h - side) / 2;
    ctx.drawImage(img, sx, sy, side, side, 0, 0, S, S);
    return canvas.toDataURL("image/jpeg", 0.9);
  }

  function bgDataUrl(img) {
    const canvas = document.createElement("canvas");
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const scale = Math.min(1, BG_SIZE / Math.max(w, h));
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#101216";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  }

  async function pickAvatarFile(file) {
    if (!/^image\//.test(file.type)) {
      state.msg = { type: "err", text: "请选择图片文件（jpg / png / webp）。" };
      render();
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      state.msg = { type: "err", text: "图片太大了（超过 8MB），换一张小一点的。" };
      render();
      return;
    }
    try {
      const img = await loadImage(file);
      state.avatarPreview = avatarDataUrl(img);
      state.msg = { type: "ok", text: "图片已选好并裁成正方形，点「保存头像」上传。" };
    } catch (e) {
      state.msg = { type: "err", text: "这张图片打不开，换一张试试。" };
    }
    render();
  }

  async function pickBgFile(file) {
    if (!/^image\//.test(file.type)) {
      state.msg = { type: "err", text: "请选择图片文件（jpg / png / webp）。" };
      render();
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      state.msg = { type: "err", text: "图片太大了（超过 15MB），换一张小一点的。" };
      render();
      return;
    }
    try {
      const img = await loadImage(file);
      state.bgPreview = bgDataUrl(img);
      state.msg = { type: "ok", text: "背景图已选好并压缩，点「保存背景图」上传。" };
    } catch (e) {
      state.msg = { type: "err", text: "这张图片打不开，换一张试试。" };
    }
    render();
  }

  async function doSaveAvatar() {
    if (!state.avatarPreview) return;
    const full = state.avatarPreview;
    const b64 = full.slice(full.indexOf(",") + 1);
    const path = "/repos/" + CFG.owner + "/" + CFG.repo + "/contents/" + AVATAR_PATH;
    state.busy = true;
    state.msg = null;
    render();
    try {
      let sha = null;
      try {
        const cur = await gh("GET", path + "?ref=" + CFG.branch);
        if (cur && cur.sha) sha = cur.sha;
      } catch (e) {
        if (e.status !== 404) throw e;
      }
      const body = { message: "更新头像", content: b64, branch: CFG.branch };
      if (sha) body.sha = sha;
      await gh("PUT", path, body);
      state.data.site.avatar = AVATAR_PATH + "?v=" + Date.now().toString(36);
      await publish("更新头像");
      state.avatarPreview = null;
      state.busy = false;
      state.msg = { type: "ok", text: "头像已更新，约 1 分钟后线上生效。" };
    } catch (err) {
      state.busy = false;
      state.msg = { type: "err", text: friendlyError(err) };
    }
    render();
  }

  async function doClearAvatar() {
    const site = state.data.site;
    const prev = site.avatar || "";
    site.avatar = "";
    state.busy = true;
    state.msg = null;
    render();
    try {
      await publish("移除头像");
      state.busy = false;
      state.avatarPreview = null;
      state.msg = { type: "ok", text: "已改回文字头像，约 1 分钟后线上生效。" };
    } catch (err) {
      site.avatar = prev;
      state.busy = false;
      state.msg = { type: "err", text: friendlyError(err) };
    }
    render();
  }

  async function doSaveBg() {
    if (!state.bgPreview) return;
    const full = state.bgPreview;
    const b64 = full.slice(full.indexOf(",") + 1);
    const path = "/repos/" + CFG.owner + "/" + CFG.repo + "/contents/" + BG_PATH;
    state.busy = true;
    state.msg = null;
    render();
    try {
      let sha = null;
      try {
        const cur = await gh("GET", path + "?ref=" + CFG.branch);
        if (cur && cur.sha) sha = cur.sha;
      } catch (e) {
        if (e.status !== 404) throw e;
      }
      const body = { message: "更新背景图片", content: b64, branch: CFG.branch };
      if (sha) body.sha = sha;
      await gh("PUT", path, body);
      state.data.site.bgImage = BG_PATH + "?v=" + Date.now().toString(36);
      await publish("更新背景图片");
      state.bgPreview = null;
      state.busy = false;
      state.msg = { type: "ok", text: "背景图片已更新，约 1 分钟后线上生效（已打开的页面刷新一次就能看到）。" };
    } catch (err) {
      state.busy = false;
      state.msg = { type: "err", text: friendlyError(err) };
    }
    render();
  }

  async function doClearBg() {
    const site = state.data.site;
    const prev = site.bgImage || "";
    site.bgImage = "";
    state.busy = true;
    state.msg = null;
    render();
    try {
      await publish("移除背景图片");
      state.busy = false;
      state.bgPreview = null;
      state.msg = { type: "ok", text: "已移除背景图片，站点恢复纯色背景，约 1 分钟后线上生效。" };
    } catch (err) {
      site.bgImage = prev;
      state.busy = false;
      state.msg = { type: "err", text: friendlyError(err) };
    }
    render();
  }

  async function doSaveSettings() {
    const g = (id) => { const el = document.getElementById(id); return el ? el.value : ""; };
    if (!document.getElementById("setName")) return;
    const name = g("setName").trim();
    const owner = g("setOwner").trim();
    if (!name || !owner) {
      state.msg = { type: "err", text: "站点名和署名不能为空。" };
      render();
      return;
    }
    const since = g("setSince").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(since)) {
      state.msg = { type: "err", text: "请选择建站日期。" };
      render();
      return;
    }
    const tags = g("setTags").split(/[,，、]/).map((s) => s.trim()).filter(Boolean);
    const playlist = parsePlaylistText(g("setPlaylist"));
    if (!playlist.length) {
      state.msg = { type: "err", text: "歌单至少保留一首歌（每行：歌名 - 歌手 - 时长）。" };
      render();
      return;
    }
    const concerts = parseConcertText(g("setConcerts"));
    const travels = parseTravelText(g("setTravels"));
    const mapKey = g("setMapKey").trim();
    if (mapKey && !/^[A-Za-z0-9_-]{12,}$/.test(mapKey)) {
      state.msg = { type: "err", text: "腾讯地图 Key 格式看起来不对：应是一串字母、数字和短横线（例如 XXXXX-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX）。暂时留空也可以，演唱会页会显示配置提示。" };
      render();
      return;
    }
    const lockPass = ((document.getElementById("setLockPass") || {}).value || "").trim();
    const lockPass2 = ((document.getElementById("setLockPass2") || {}).value || "").trim();
    if (lockPass || lockPass2) {
      if (lockPass.length < 6) {
        state.msg = { type: "err", text: "访问口令至少要 6 位（前后空格会自动去掉）。" };
        render();
        return;
      }
      if (lockPass !== lockPass2) {
        state.msg = { type: "err", text: "两次输入的访问口令不一致，请再检查一下。" };
        render();
        return;
      }
      if (!G.WFLock || !G.WFLock.encryptWithPass) {
        state.msg = { type: "err", text: "当前页面没有加载加密模块，请刷新页面后再设置访问口令。" };
        render();
        return;
      }
    }
    const prevSite = Object.assign({}, state.data.site);
    const prevTags = state.data.tags.slice();
    const prevPlaylist = state.data.playlist.slice();
    const prevTrack = Object.assign({}, state.data.track);
    const prevConcerts = state.data.concerts.slice();
    const prevTravels = (state.data.travels || []).slice();
    const first = playlist[0];
    state.data.site = Object.assign({}, state.data.site, {
      name: name,
      owner: owner,
      role: g("setRole").trim(),
      since: since,
      description: g("setDesc").trim(),
      avatar: g("setAvatar").trim(),
      intro: g("setIntro").trim(),
      likes: g("setLikes").trim(),
      contact: g("setContact").trim(),
      bgImage: g("setBgImage").trim(),
      tmapKey: mapKey
    });
    state.data.tags = tags;
    state.data.playlist = playlist;
    state.data.concerts = concerts;
    state.data.travels = travels;
    state.data.track = Object.assign({}, state.data.track, {
      title: first.title,
      artist: first.artist,
      total: first.total || state.data.track.total || "",
      src: first.src || "",
      progress: 0,
      current: "0:00"
    });
    state.busy = true;
    state.msg = null;
    render();
    try {
      await publish("更新站点设置", lockPass ? { mode: "newpass", pass: lockPass } : undefined);
      state.busy = false;
      state.avatarPreview = null;
      state.msg = { type: "ok", text: lockPass
        ? "设置已提交：访问口令已更新（内容已用新口令加密），约 1 分钟后线上生效。新口令请记牢，本机浏览器已记住。"
        : "设置已提交到 GitHub，约 1 分钟后线上生效。" };
    } catch (err) {
      state.data.site = prevSite;
      state.data.tags = prevTags;
      state.data.playlist = prevPlaylist;
      state.data.track = prevTrack;
      state.data.concerts = prevConcerts;
      state.data.travels = prevTravels;
      state.busy = false;
      state.msg = { type: "err", text: friendlyError(err) };
    }
    render();
  }

  async function doClearLock() {
    state.busy = true;
    state.msg = null;
    state.confirmLock = false;
    render();
    try {
      await publish("取消访问口令（公开发布内容）", { mode: "plain" });
      state.busy = false;
      state.msg = { type: "ok", text: "已取消访问口令：现在任何拿到链接的人都能直接查看内容，约 1 分钟后线上生效。" };
    } catch (err) {
      state.busy = false;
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
      state.fmtUndo = null;
      state.avatarPreview = null;
      state.bgPreview = null;
      state.confirmLock = false;
      state.msg = null;
      state.confirmPost = null;
      state.confirmNote = null;
      render();
      return;
    }
    if (act === "pick-avatar") {
      const inp = document.getElementById("avatarFile");
      if (inp) inp.click();
      return;
    }
    if (act === "pick-bg") {
      const inp = document.getElementById("bgFile");
      if (inp) inp.click();
      return;
    }
    if (act === "pick-body-image") {
      const inp = document.getElementById("bodyImageFile");
      if (inp) inp.click();
      return;
    }
    if (act === "pick-note-image") {
      const inp = document.getElementById("noteImageFile");
      if (inp) inp.click();
      return;
    }
    if (act === "save-avatar") { if (!state.busy) doSaveAvatar(); return; }
    if (act === "clear-avatar") { if (!state.busy) doClearAvatar(); return; }
    if (act === "save-bg") { if (!state.busy) doSaveBg(); return; }
    if (act === "clear-bg") { if (!state.busy) doClearBg(); return; }
    if (act === "save-settings") { if (!state.busy) doSaveSettings(); return; }
    if (act === "clear-lock") {
      if (!state.confirmLock) {
        state.confirmLock = true;
        state.msg = null;
        render();
      } else if (!state.busy) {
        doClearLock();
      }
      return;
    }
    if (act === "reset-settings") {
      state.avatarPreview = null;
      state.bgPreview = null;
      state.confirmLock = false;
      state.msg = null;
      render();
      return;
    }
    if (act === "new-post") {
      state.editing = { mode: "new", id: "", title: "", date: today(), category: "", tags: "", excerpt: "", body: "" };
      state.fmtUndo = null;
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
      state.fmtUndo = null;
      state.msg = null;
      render();
      return;
    }
    if (act === "cancel-edit") { state.editing = null; state.fmtUndo = null; state.msg = null; render(); return; }
    if (act === "auto-format") { applyAutoFormat({ auto: false }); return; }
    if (act === "undo-format") { undoAutoFormat(); return; }
    if (act === "toggle-preview") {
      const box = document.getElementById("previewBox");
      const body = document.getElementById("fBody");
      if (!box || !body) return;
      if (box.hidden) {
        box.innerHTML = textToHtml(body.value) || `<p class="admin-empty">还没有正文内容</p>`;
        box.classList.add("article-body");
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
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.shiftKey && (ev.key === "F" || ev.key === "f") && ev.target && ev.target.id === "fBody") {
      ev.preventDefault();
      applyAutoFormat({ auto: false });
    }
  }

  function onChange(ev) {
    const t = ev.target;
    if (t && t.id === "avatarFile" && t.files && t.files[0]) {
      pickAvatarFile(t.files[0]);
      return;
    }
    if (t && t.id === "bgFile" && t.files && t.files[0]) {
      pickBgFile(t.files[0]);
      return;
    }
    if (t && t.id === "bodyImageFile" && t.files && t.files.length) {
      const files = Array.from(t.files);
      t.value = "";
      handleImageFiles(files, "fBody", "post");
      return;
    }
    if (t && t.id === "noteImageFile" && t.files && t.files.length) {
      const files = Array.from(t.files);
      t.value = "";
      handleImageFiles(files, "noteText", "note");
      return;
    }
  }

  function AdminView(app) {
    state = freshState();
    root = document.createElement("div");
    root.className = "admin-wrap";
    root.id = "adminRoot";
    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKeydown);
    root.addEventListener("change", onChange);
    root.addEventListener("paste", onPaste);
    root.addEventListener("dragover", onDragOver);
    root.addEventListener("dragleave", onDragLeave);
    root.addEventListener("drop", onDrop);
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
