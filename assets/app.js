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
    return `<section class="card">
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
        <section class="card">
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
        <section class="card">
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
        <section class="card">
          <h3 class="card-title">技术栈</h3>
          <div class="skill-grid">${SKILLS.map((s) => `<div class="skill-item"><span class="skill-icon" style="background:${s.bg}">${s.text}</span><span>${s.label}</span></div>`).join("")}</div>
        </section>
      </aside>
      <section class="col col-mid">
        <button class="searchbar" id="homeSearch">
          ${icon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>', 15)}
          <span>搜索文章、随笔……</span><span class="kbd">Ctrl K</span>
        </button>
        <section class="card list-card">
          <div class="list-head"><h2>最近更新</h2><small>${POSTS.length} 篇文章</small></div>
          ${visible.map(postRow).join("")}
        </section>
      </section>
      <aside class="col col-right">
        ${calendarHTML()}
        <section class="card">
          <div class="stat-head">站点文章统计</div>
          <div class="stat-row"><span>已发布文章</span><b>${POSTS.length}</b></div>
          <div class="stat-row"><span>随笔条数</span><b>${NOTES.length}</b></div>
          <div class="stat-row"><span>标签数量</span><b>${TAGS.length}</b></div>
        </section>
        <section class="card">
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
      <div class="card list-card">${groups[y].map(postRow).join("")}</div>
    `).join("");
    app.innerHTML = `<div class="page-head"><div class="page-kicker">ARCHIVE</div><h1 class="page-title">归档</h1><p class="page-desc">所有写过的东西，按时间排好放在这里。</p></div>${body}`;
  }

  function notes() {
    app.innerHTML = `<div class="page-head"><div class="page-kicker">THOUGHTS</div><h1 class="page-title">随笔墙</h1><p class="page-desc">一些不成篇的碎片，想到就写一句。</p></div>
      ${NOTES.map((n) => `<div class="note-card"><div class="note-date">${fmt(n.date)}</div><div class="note-text">${esc(n.text)}</div></div>`).join("")}`;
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
      <section class="card">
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

  function runSearch(q) {
    const query = q.trim().toLowerCase();
    if (!query) { results.innerHTML = `<div class="search-empty">输入关键词，搜索标题、标签和内容摘要。</div>`; return; }
    const hits = POSTS.filter((p) => (p.title + p.excerpt + p.category + p.tags.join(" ")).toLowerCase().includes(query));
    const noteHits = NOTES.filter((n) => n.text.toLowerCase().includes(query));
    if (!hits.length && !noteHits.length) { results.innerHTML = `<div class="search-empty">没有命中「${esc(q)}」，换个更短的词试试。</div>`; return; }
    results.innerHTML = hits.map((p) => `<a class="search-item" href="#/post/${p.id}"><b>${esc(p.title)}</b><span>${fmt(p.date)} · ${esc(p.category)} · ${esc(p.excerpt)}</span></a>`).join("") +
      noteHits.map((n) => `<div class="search-item"><b>随笔 · ${fmt(n.date)}</b><span>${esc(n.text)}</span></div>`).join("");
    results.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => closeSearch()));
  }

  function openSearch(prefill) {
    modal.hidden = false;
    input.value = typeof prefill === "string" ? prefill : "";
    runSearch(input.value);
    setTimeout(() => input.focus(), 0);
  }
  function closeSearch() { modal.hidden = true; }

  document.getElementById("searchBtn").addEventListener("click", () => openSearch());
  document.getElementById("searchClose").addEventListener("click", closeSearch);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeSearch(); });
  input.addEventListener("input", () => runSearch(input.value));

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
