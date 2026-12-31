/* 晚风小站 · 双模式音乐播放器（A 本地音乐 / C 在线音乐：网易云 · QQ 音乐 · 酷狗）
 *
 * A 模式（本地音乐，不上传）：
 *   - 「导入音乐」用浏览器目录选择（showDirectoryPicker，或退化为 <input webkitdirectory>）选一个文件夹（如 D 盘的 music 目录）
 *   - 只在本机浏览器读取 mp3 / wav / m4a / ogg / flac / aac：解析 ID3 歌名 / 歌手 / 封面 + 读取时长
 *   - File 对象放进浏览器 IndexedDB（wf-music-lib），刷新后仍然可用；任何文件都不会上传到服务器
 *   - 记忆播放进度、歌单顺序；支持随机、单曲循环、列表循环；音频元素挂在 body 上，切换路由不中断
 * C 模式（在线音乐，多平台）：
 *   - 歌单来自 data.js 的 PLAYLIST（写作后台 → 设置 → 首页歌单 手动维护）
 *   - 点歌时优先匹配本地曲库（歌名 + 歌手），有就直接播本地文件；没有就打开所选平台（网易云 / QQ音乐 / 酷狗）的官方搜索页收听
 *   - 「扫码登录」：新窗口打开所选平台官网，用户用自己的 APP 扫码登录自己的账号（登录态在该平台自己的页面里，博客不接触账号密码）
 *   - 平台官方 OAuth 直连（在博客内扫码、同步我喜欢）需平台对个人开放；已预留 QQ_OAUTH（window.WF_QQ_OAUTH）与 WFPlayer.qqAuth.register()
 *   - 平台表可通过 window.WF_MUSIC_PLATFORMS 整体替换/追加（结构见 DEFAULT_PLATFORMS）
 *
 * 对外接口：window.WFPlayer = { mount, state, QQ_OAUTH, qqAuth, platforms, platform, importFiles }
 */
(() => {
  'use strict';

  /* ---------------- 常量 ---------------- */
  const AUDIO_EXT = /\.(mp3|wav|m4a|ogg|flac|aac)$/i;
  const DB_NAME = 'wf-music-lib';
  const DB_STORE = 'tracks';
  const STATE_KEY = 'wf-player-v1';
  /* 在线音源平台：search(q) 返回「关键词搜索页」，login 返回「官网首页（右上角登录 → APP 扫码）」
     short 用于标签（2~4 字），color 用于平台小圆点；加载前设 window.WF_MUSIC_PLATFORMS 可整体替换 */
  const DEFAULT_PLATFORMS = [
    {
      id: 'netease', name: '网易云音乐', short: '网易云', color: '#ff3d3d',
      search: (q) => 'https://music.163.com/#/search/m/?type=1&s=' + encodeURIComponent(q),
      login: 'https://music.163.com/', loginTip: '在打开的官网右上角点「登录」，用网易云音乐 APP 扫码'
    },
    {
      id: 'qq', name: 'QQ音乐', short: 'QQ音乐', color: '#2fc27a',
      search: (q) => 'https://y.qq.com/n/ryqq/search?w=' + encodeURIComponent(q),
      login: 'https://y.qq.com/', loginTip: '在打开的官网右上角点「登录」，用 QQ 音乐 APP 扫码'
    },
    {
      id: 'kugou', name: '酷狗音乐', short: '酷狗', color: '#2f8bff',
      search: (q) => 'https://www.kugou.com/yy/html/search.html#searchType=song&searchKeyWord=' + encodeURIComponent(q),
      login: 'https://www.kugou.com/', loginTip: '在打开的官网右上角点「登录」，用酷狗音乐 APP 扫码'
    }
  ];
  const PLATFORMS = (Array.isArray(window.WF_MUSIC_PLATFORMS) && window.WF_MUSIC_PLATFORMS.length ? window.WF_MUSIC_PLATFORMS : DEFAULT_PLATFORMS)
    .filter((p) => p && p.id && typeof p.search === 'function')
    .map((p) => Object.assign({ name: p.id, short: p.id, color: '#ff5d4d', login: '', loginTip: '' }, p));
  function platformById(id) { return PLATFORMS.find((p) => p.id === id) || PLATFORMS[0]; }
  // 卡通字体的大写 Q 像方框：平台名里的「QQ」单独用常规粗体
  function platHtml(p) { return esc(p.name).replace(/QQ/g, '<span class="plr-lat">QQ</span>'); }
  // 预留：平台官方 OAuth 直连（QQ 音乐开发者平台等目前未对个人开放注册，默认不启用）
  const QQ_OAUTH = Object.assign(
    { enabled: false, clientId: '', redirectUri: '', authorizeUrl: '' },
    window.WF_QQ_OAUTH || {}
  );
  const IC = {
    play: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="6.6" y="5" width="3.8" height="14" rx="1"/><rect x="13.6" y="5" width="3.8" height="14" rx="1"/></svg>',
    prev: '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M19 5v14L8 12z"/><rect x="4.4" y="5" width="2.4" height="14" rx="1"/></svg>',
    next: '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M5 5v14l11-7z"/><rect x="17.2" y="5" width="2.4" height="14" rx="1"/></svg>',
    shuffle: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h3.1c2.2 0 3.5 1.1 4.7 2.8l2.4 3.4c1.2 1.7 2.5 2.8 4.7 2.8H21"/><path d="M3 16h3.1c1.5 0 2.6-.5 3.5-1.4"/><path d="M17.8 7H21"/><path d="M18.6 4.2 21 7l-2.4 2.8"/><path d="M18.6 13.2 21 16l-2.4 2.8"/></svg>',
    repeat: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12V9.5A2.5 2.5 0 0 1 6.5 7H19"/><path d="M16.6 4.4 19.2 7l-2.6 2.6"/><path d="M20 12v2.5A2.5 2.5 0 0 1 17.5 17H5"/><path d="M7.4 14.4 4.8 17l2.6 2.6"/></svg>',
    jump: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 16 16 8M9 8h7v7"/></svg>',
    note: '<svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true"><rect width="44" height="44" fill="#45b6ff"/><circle cx="22" cy="22" r="14" fill="#fff3c4" stroke="#221a16" stroke-width="3"/><circle cx="22" cy="22" r="5" fill="#ff5d4d" stroke="#221a16" stroke-width="3"/><circle cx="22" cy="22" r="1.6" fill="#221a16"/></svg>'
  };

  /* ---------------- 小工具 ---------------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtTime = (sec) => {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const s = Math.floor(sec);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  const normKey = (s) => String(s || '').toLowerCase().replace(/[\s\u3000\-–—_·・.,，。、!！?？:：;；'"“”‘’()（）\[\]【】《》+&]+/g, '');

  /* ---------------- 状态 ---------------- */
  const S = {
    mode: 'local',        // 'local' | 'online'（旧版存的 'qq' 会自动迁移成 'online'）
    platform: 'netease',  // 在线音源平台 id：netease / qq / kugou …
    lib: [],              // [{id, path, name, size, lastModified, title, artist, album, dur, cover(Blob), file(File), coverUrl}]
    loaded: false,        // 是否已从 IndexedDB 读完
    folder: '',           // 上次导入的文件夹名
    localId: null,        // 当前（或上次）本地曲目
    qqKey: null,          // 在线歌单当前选中项（title|artist）
    shuffle: false,
    repeat: 'all',        // 'all' | 'one' | 'off'
    queue: [],
    qi: -1,
    progress: {},         // { trackId: 秒 }
    dur: 0,
    playing: false,
    busy: false,
    busyText: '',
    hint: '',
    pendingSeek: 0,
    curUrl: '',
    el: null              // 当前挂载的卡片元素
  };
  let audio = null;
  let hintTimer = null;

  /* ---------------- 本地存储（状态） ---------------- */
  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STATE_KEY) || '{}');
      if (raw && typeof raw === 'object') {
        if (raw.mode === 'qq' || raw.mode === 'online') S.mode = 'online';
        else if (raw.mode === 'local') S.mode = 'local';
        if (typeof raw.platform === 'string') S.platform = raw.platform;
        if (typeof raw.shuffle === 'boolean') S.shuffle = raw.shuffle;
        if (raw.repeat === 'all' || raw.repeat === 'one' || raw.repeat === 'off') S.repeat = raw.repeat;
        if (typeof raw.localId === 'string') S.localId = raw.localId;
        if (typeof raw.qqKey === 'string') S.qqKey = raw.qqKey;
        if (typeof raw.folder === 'string') S.folder = raw.folder;
        if (raw.progress && typeof raw.progress === 'object') S.progress = raw.progress;
      }
    } catch (e) { /* 忽略损坏的本地记录 */ }
  }
  let saveTimer = null;
  function saveState() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(STATE_KEY, JSON.stringify({
          mode: S.mode, platform: S.platform, shuffle: S.shuffle, repeat: S.repeat,
          localId: S.localId, qqKey: S.qqKey, folder: S.folder, progress: S.progress
        }));
      } catch (e) { /* 隐私模式等场景写不进去就算了 */ }
    }, 120);
  }
  function saveProgressNow() {
    if (audio && S.localId && audio.dataset.trackId === S.localId && isFinite(audio.currentTime)) {
      S.progress[S.localId] = Math.round(audio.currentTime);
      saveState();
    }
  }

  /* ---------------- IndexedDB（本地曲库，只存在本机浏览器） ---------------- */
  function openDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('no indexedDB'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(DB_STORE)) req.result.createObjectStore(DB_STORE, { keyPath: 'id' }); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbAll() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const req = tx.objectStore(DB_STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  }
  async function idbReplaceAll(recs) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      const st = tx.objectStore(DB_STORE);
      st.clear();
      recs.forEach((r) => st.put(r));
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }
  async function idbPut(rec) {
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, 'readwrite');
        tx.objectStore(DB_STORE).put(rec);
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { db.close(); reject(tx.error); };
      });
    } catch (e) { /* 忽略 */ }
  }
  const recOf = (t) => {
    const { coverUrl, ...rest } = t;
    return rest;
  };
  const withCoverUrl = (rec) => Object.assign({}, rec, { coverUrl: rec.cover ? URL.createObjectURL(rec.cover) : '' });

  /* ---------------- ID3v2 解析：歌名 / 歌手 / 专辑 / 封面 ---------------- */
  function decText(bytes, enc) {
    if (!bytes || !bytes.length) return '';
    const trim = (s) => s.replace(/\u0000+$/g, '').replace(/\u0000/g, ' ').trim();
    try {
      if (enc === 0) {
        // 国内不少 mp3 把 GBK 字节标成 ISO-8859-1（enc=0）：先按 GBK 严格解码，能解出中文就采用，否则退回 latin1
        try {
          const gbk = new TextDecoder('gbk', { fatal: true }).decode(bytes);
          if (/[\u4e00-\u9fff]/.test(gbk)) return trim(gbk);
        } catch (e) { /* 不是合法 GBK */ }
        return trim(new TextDecoder('windows-1252').decode(bytes));
      }
      if (enc === 1) {
        if (bytes[0] === 0xFF && bytes[1] === 0xFE) return trim(new TextDecoder('utf-16le').decode(bytes.subarray(2)));
        if (bytes[0] === 0xFE && bytes[1] === 0xFF) return trim(new TextDecoder('utf-16be').decode(bytes.subarray(2)));
        return trim(new TextDecoder('utf-16le').decode(bytes));
      }
      if (enc === 2) return trim(new TextDecoder('utf-16be').decode(bytes));
      if (enc === 3) return trim(new TextDecoder('utf-8').decode(bytes));
    } catch (e) { /* 解码失败就用文件名 */ }
    return '';
  }
  function skipTerminatedStr(body, q, enc) {
    if (enc === 1 || enc === 2) {
      while (q + 1 < body.length) {
        if (body[q] === 0 && body[q + 1] === 0) return q + 2;
        q += 2;
      }
      return body.length;
    }
    while (q < body.length && body[q] !== 0) q++;
    return q + 1;
  }
  function parseID3(buf) {
    const u8 = new Uint8Array(buf);
    const out = {};
    if (u8.length < 10 || u8[0] !== 0x49 || u8[1] !== 0x44 || u8[2] !== 0x33) return out; // 'ID3'
    const ver = u8[3];
    if (ver < 2 || ver > 4) return out;
    const flags = u8[5];
    const size = ((u8[6] & 0x7f) << 21) | ((u8[7] & 0x7f) << 14) | ((u8[8] & 0x7f) << 7) | (u8[9] & 0x7f);
    let p = 10;
    try {
      if (flags & 0x40) { // 扩展头
        if (ver === 4) p += ((u8[p] & 0x7f) << 21) | ((u8[p + 1] & 0x7f) << 14) | ((u8[p + 2] & 0x7f) << 7) | (u8[p + 3] & 0x7f);
        else p += ((u8[p] << 24) | (u8[p + 1] << 16) | (u8[p + 2] << 8) | u8[p + 3]) + 4;
      }
      const end = Math.min(u8.length, 10 + size);
      const idLen = ver === 2 ? 3 : 4;
      const headLen = ver === 2 ? 6 : 10;
      while (p + headLen <= end) {
        if (u8[p] === 0) break;
        let id = '';
        for (let i = 0; i < idLen; i++) id += String.fromCharCode(u8[p + i]);
        if (!/^[A-Z0-9]{3,4}$/.test(id)) break;
        let fsize;
        if (ver === 2) fsize = (u8[p + 3] << 16) | (u8[p + 4] << 8) | u8[p + 5];
        else if (ver === 4) fsize = ((u8[p + 4] & 0x7f) << 21) | ((u8[p + 5] & 0x7f) << 14) | ((u8[p + 6] & 0x7f) << 7) | (u8[p + 7] & 0x7f);
        else fsize = (u8[p + 4] << 24) | (u8[p + 5] << 16) | (u8[p + 6] << 8) | u8[p + 7];
        if (fsize <= 0) break;
        const body = u8.subarray(p + headLen, p + headLen + fsize);
        if (id === 'TIT2' || id === 'TT2') out.title = decText(body.subarray(1), body[0]);
        else if (id === 'TPE1' || id === 'TP1') out.artist = decText(body.subarray(1), body[0]);
        else if (id === 'TALB' || id === 'TAL') out.album = decText(body.subarray(1), body[0]);
        else if ((id === 'APIC' || id === 'PIC') && !out._pic && body.length > 40) {
          const enc = body[0];
          if (id === 'PIC') {
            const fmt = String.fromCharCode(body[1], body[2], body[3]).toLowerCase();
            let q = 5; // 1 编码 + 3 格式 + 1 类型
            q = skipTerminatedStr(body, q, enc);
            out._pic = body.subarray(q);
            out._picMime = fmt === 'png' ? 'image/png' : 'image/jpeg';
          } else {
            let q = 1, mime = '';
            while (q < body.length && body[q] !== 0 && q < 60) { mime += String.fromCharCode(body[q]); q++; }
            q++; // mime 结尾 0
            q++; // 图片类型
            q = skipTerminatedStr(body, q, enc);
            if (!/^image\//i.test(mime)) mime = 'image/jpeg';
            out._pic = body.subarray(q);
            out._picMime = mime;
          }
        }
        p += headLen + fsize;
      }
    } catch (e) { /* 截断或异常帧：保留已解析出的字段 */ }
    return out;
  }

  function fallbackName(filename) {
    const base = String(filename || '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' ').trim();
    const parts = base.split(/\s*(?:-|－|\+-\+|\+|＋|–|—)\s*/).filter(Boolean);
    if (parts.length >= 2) {
      const first = parts[0];
      const rest = parts.slice(1).join(' ');
      const looksTitle = (x) => /[，,。！!？?]/.test(x) || x.length >= 6;
      // 「亲爱的，那不是爱情-张韶涵」这类“歌名在前、歌手在后”的命名：长且带标点的是歌名
      if (looksTitle(first) && !looksTitle(rest) && rest.length <= 6) return { artist: rest, title: first };
      return { artist: first, title: rest };
    }
    return { artist: '', title: base };
  }

  function probeDuration(file) {
    return new Promise((resolve) => {
      let done = false;
      const a = new Audio();
      const u = URL.createObjectURL(file);
      const finish = (d) => {
        if (done) return;
        done = true;
        URL.revokeObjectURL(u);
        a.removeAttribute('src');
        resolve(d && isFinite(d) ? d : 0);
      };
      a.preload = 'metadata';
      a.onloadedmetadata = () => finish(a.duration);
      a.onerror = () => finish(0);
      a.src = u;
      setTimeout(() => finish(0), 8000);
    });
  }

  async function buildRecord(item) {
    const file = item.file;
    let tags = {};
    try { tags = parseID3(await file.slice(0, 512 * 1024).arrayBuffer()); } catch (e) { tags = {}; }
    let title = String(tags.title || '').trim();
    let artist = String(tags.artist || '').trim();
    if (!title) {
      const fb = fallbackName(item.name);
      title = fb.title;
      artist = artist || fb.artist;
    }
    const dur = await probeDuration(file);
    let cover = null;
    try {
      if (tags._pic && tags._pic.length > 100 && tags._pic.length < 6 * 1024 * 1024) cover = new Blob([tags._pic], { type: tags._picMime || 'image/jpeg' });
    } catch (e) { cover = null; }
    return {
      id: item.name + '|' + file.size + '|' + (file.lastModified || 0),
      path: item.path || item.name,
      name: item.name,
      size: file.size,
      lastModified: file.lastModified || 0,
      title: title || item.name,
      artist,
      album: String(tags.album || '').trim(),
      dur,
      cover,
      file
    };
  }

  /* ---------------- QQ 歌单 & 本地匹配 ---------------- */
  function qqList() {
    const raw = (typeof PLAYLIST !== 'undefined' && Array.isArray(PLAYLIST)) ? PLAYLIST : [];
    let list = raw
      .filter((s) => s && (s.title || s.artist))
      .map((s) => ({ title: String(s.title || '').trim(), artist: String(s.artist || '').trim(), total: String(s.total || '').trim() }));
    if (!list.length && typeof TRACK !== 'undefined' && TRACK && TRACK.title) {
      list = [{ title: String(TRACK.title || '').trim(), artist: String(TRACK.artist || '').trim(), total: String(TRACK.total || '').trim() }];
    }
    return list.map((s) => Object.assign(s, { key: s.title + '|' + s.artist }));
  }
  // 当前选中的在线平台 + 歌名歌手 → 该平台官方搜索页
  function onlineUrl(song) {
    const q = (song.title + ' ' + (song.artist || '')).trim();
    return platformById(S.platform).search(q);
  }

  function matchLocal(title, artist) {
    const t = normKey(title);
    if (!t || !S.lib.length) return null;
    const a = normKey(artist);
    let hit = S.lib.find((x) => normKey(x.title) === t && (!a || !normKey(x.artist) || normKey(x.artist) === a));
    if (hit) return hit;
    hit = S.lib.find((x) => normKey(x.title) === t);
    if (hit) return hit;
    hit = S.lib.find((x) => { const n = normKey(x.name); return n.includes(t) && (!a || n.includes(a)); });
    return hit || null;
  }
  function qqKeyForLocal(id) {
    const t = S.lib.find((x) => x.id === id);
    if (!t) return null;
    const m = qqList().find((s) => { const hit = matchLocal(s.title, s.artist); return hit && hit.id === id; });
    return m ? m.key : null;
  }
  function qqCurrent() {
    const list = qqList();
    return list.find((s) => s.key === S.qqKey) || list[0] || null;
  }
  function collectionText() {
    const list = qqList();
    const names = [];
    list.forEach((s) => String(s.artist || '').split(/\s*[\/&、,，]\s*/).forEach((n) => { n = n.trim(); if (n && names.indexOf(n) < 0) names.push(n); }));
    return (names.length ? names.slice(0, 2).join(' & ') + ' · ' : '') + list.length + ' 首';
  }

  /* ---------------- 音频元素 ---------------- */
  function ensureAudio() {
    if (audio) return audio;
    audio = document.getElementById('wfAudio') || document.createElement('audio');
    audio.id = 'wfAudio';
    audio.preload = 'metadata';
    audio.hidden = true;
    if (!audio.parentNode) document.body.appendChild(audio);
    audio.addEventListener('play', () => { S.playing = true; syncPlaying(); paint(); });
    audio.addEventListener('pause', () => { S.playing = false; syncPlaying(); paint(); });
    audio.addEventListener('loadedmetadata', () => {
      S.dur = isFinite(audio.duration) ? audio.duration : 0;
      const t = S.lib.find((x) => x.id === S.localId);
      if (t && S.dur && Math.abs((t.dur || 0) - S.dur) > 1) {
        t.dur = S.dur;
        idbPut(recOf(t));
      }
      if (S.pendingSeek > 1 && S.dur && S.pendingSeek < S.dur - 2) {
        try { audio.currentTime = S.pendingSeek; } catch (e) { /* 忽略 */ }
      }
      S.pendingSeek = 0;
      paint();
    });
    audio.addEventListener('timeupdate', () => {
      updateProgressUI();
      if (audio.dataset.trackId) {
        S.progress[audio.dataset.trackId] = Math.round(audio.currentTime || 0);
        throttleSaveProgress();
      }
    });
    audio.addEventListener('ended', () => {
      if (S.repeat === 'one') { try { audio.currentTime = 0; } catch (e) {} audio.play().catch(() => {}); return; }
      stepLocal(1, true);
    });
    audio.addEventListener('error', () => {
      if (!S.localId || !audio.getAttribute('src') || !audio.error) return;
      const t = S.lib.find((x) => x.id === S.localId);
      hint('这首本地文件播放失败' + (t ? '（' + t.title + '），可能是格式不受支持' : ''));
    });
    return audio;
  }
  function syncPlaying() {
    if (S.el && S.el.classList) S.el.classList.toggle('is-playing', !!S.playing);
  }
  let progressTimer = null;
  function throttleSaveProgress() {
    if (progressTimer) return;
    progressTimer = setTimeout(() => { progressTimer = null; saveState(); }, 2500);
  }

  function buildQueue() {
    const ids = S.lib.map((t) => t.id);
    if (S.shuffle) {
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = ids[i]; ids[i] = ids[j]; ids[j] = tmp;
      }
      if (S.localId) {
        const k = ids.indexOf(S.localId);
        if (k > 0) { ids.splice(k, 1); ids.unshift(S.localId); }
      }
    }
    S.queue = ids;
    S.qi = ids.indexOf(S.localId);
  }

  function playLocal(id, opts) {
    opts = opts || {};
    const t = S.lib.find((x) => x.id === id);
    if (!t || !t.file) { hint('本地库里找不到这首文件'); return; }
    ensureAudio();
    if (S.localId === id && audio.dataset.trackId === id && !opts.restart) {
      if (audio.paused) audio.play().catch(() => hint('浏览器拦截了自动播放，再点一次播放'));
      else audio.pause();
      return;
    }
    S.localId = id;
    if (S.curUrl) URL.revokeObjectURL(S.curUrl);
    S.curUrl = URL.createObjectURL(t.file);
    audio.dataset.trackId = id;
    audio.src = S.curUrl;
    S.dur = t.dur || 0;
    S.pendingSeek = typeof opts.seek === 'number' ? opts.seek : (S.progress[id] || 0);
    audio.load();
    const k = qqKeyForLocal(id);
    if (k) S.qqKey = k;
    S.queue.indexOf(id) < 0 && buildQueue();
    S.qi = S.queue.indexOf(id);
    audio.play().catch(() => { hint('浏览器拦截了自动播放，再点一次播放'); paint(); });
    saveState();
    paint();
  }

  function stepLocal(dir, auto) {
    if (!S.lib.length) return;
    if (!S.queue.length) buildQueue();
    let ni = S.qi + dir;
    if (!auto) {
      // 手动上一首 / 下一首：到边界就循环
      if (ni < 0) ni = S.queue.length - 1;
      if (ni >= S.queue.length) ni = 0;
    } else if (ni >= S.queue.length) {
      if (S.repeat === 'off') { S.playing = false; try { audio.pause(); audio.currentTime = 0; } catch (e) {} paint(); return; }
      ni = 0;
    } else if (ni < 0) ni = 0;
    const id = S.queue[ni];
    if (id) playLocal(id, { seek: 0 });
  }

  function stepQQ(dir) {
    const list = qqList();
    if (!list.length) return;
    let i = list.findIndex((s) => s.key === (S.qqKey || list[0].key));
    if (i < 0) i = 0;
    i = (i + dir + list.length) % list.length;
    S.qqKey = list[i].key;
    saveState();
    paint();
  }

  // 在线歌单里点一首歌：本地有 → 播本地；没有 → 打开当前在线平台的官方搜索页
  function openOnlineSong(song) {
    if (!song) return;
    const hit = matchLocal(song.title, song.artist);
    S.qqKey = song.key;
    if (hit) {
      playLocal(hit.id);
      hint('本地曲库有《' + hit.title + '》，直接播放本地文件');
      paint();
    } else {
      const plat = platformById(S.platform);
      saveState();
      try { window.open(onlineUrl(song), '_blank', 'noopener'); } catch (e) { /* 弹窗被拦 */ }
      hint('本地库没有《' + song.title + '》，已打开' + plat.name + '官方搜索页');
      paint();
    }
  }


  /* ---------------- 提示 ---------------- */
  function hint(text) {
    S.hint = String(text || '');
    clearTimeout(hintTimer);
    if (S.hint) hintTimer = setTimeout(() => { S.hint = ''; paint(); }, 4200);
    paint();
  }

  /* ---------------- 导入本地音乐 ---------------- */
  function ensureInput() {
    let input = document.getElementById('wfDirInput');
    if (!input) {
      input = document.createElement('input');
      input.type = 'file';
      input.id = 'wfDirInput';
      input.hidden = true;
      input.multiple = true;
      input.setAttribute('webkitdirectory', '');
      input.setAttribute('directory', '');
      document.body.appendChild(input);
      input.addEventListener('change', async () => {
        const files = Array.from(input.files || []).filter((f) => AUDIO_EXT.test(f.name) || AUDIO_EXT.test(f.type));
        if (!files.length) { hint('这个文件夹里没有找到 mp3 / wav 等音频文件'); return; }
        const folder = String(files[0].webkitRelativePath || '').split('/')[0] || '';
        await ingest(files.map((f) => ({ name: f.name, path: f.webkitRelativePath || f.name, file: f })), folder);
      });
    }
    return input;
  }
  async function scanDir(dir, out, depth) {
    for await (const entry of dir.values()) {
      if (entry.kind === 'file') {
        if (AUDIO_EXT.test(entry.name)) out.push({ name: entry.name, path: entry.name, file: await entry.getFile() });
      } else if (entry.kind === 'directory' && depth < 2 && !entry.name.startsWith('.')) {
        await scanDir(entry, out, depth + 1);
      }
    }
  }
  async function pickFolder() {
    if (S.busy) return;
    if (window.showDirectoryPicker && !navigator.webdriver) {
      try {
        const dir = await window.showDirectoryPicker({ id: 'wf-music', mode: 'read' });
        const items = [];
        await scanDir(dir, items, 0);
        if (!items.length) { hint('「' + dir.name + '」里没有找到 mp3 / wav 等音频文件'); return; }
        await ingest(items, dir.name);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        // 选择被拒绝或环境不支持：退回 <input webkitdirectory>
      }
    }
    const input = ensureInput();
    input.value = '';
    input.click();
  }
  async function ingest(items, folder) {
    if (!items.length) return;
    S.busy = true;
    let done = 0;
    const total = items.length;
    S.busyText = '正在读取 0 / ' + total + ' 首…';
    paint();
    let next = 0;
    const recs = [];
    const worker = async () => {
      while (next < total) {
        const it = items[next++];
        try { recs.push(await buildRecord(it)); } catch (e) { /* 单个坏文件跳过 */ }
        done++;
        S.busyText = '正在读取 ' + done + ' / ' + total + ' 首…';
        paint();
      }
    };
    try {
      await Promise.all(Array.from({ length: Math.min(4, total) }, worker));
      recs.sort((a, b) => String(a.path).localeCompare(String(b.path), 'zh'));
      await idbReplaceAll(recs);
      S.lib.forEach((t) => t.coverUrl && URL.revokeObjectURL(t.coverUrl));
      S.lib = recs.map(withCoverUrl);
      S.folder = folder || '';
      // 只保留新曲库相关的播放进度
      const keep = {};
      S.lib.forEach((t) => { if (S.progress[t.id]) keep[t.id] = S.progress[t.id]; });
      S.progress = keep;
      if (!S.lib.some((t) => t.id === S.localId)) { S.localId = null; S.qi = -1; }
      buildQueue();
      S.mode = 'local';
      S.busy = false;
      const matched = qqList().filter((s) => matchLocal(s.title, s.artist)).length;
      S.hint = S.lib.length
        ? '已载入 ' + S.lib.length + ' 首本地音乐' + (folder ? '（' + folder + '）' : '') + (matched ? '，歌单里 ' + matched + ' 首可直接本地播放' : '')
        : '没有读到可用的音频文件';
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => { S.hint = ''; paint(); }, 5200);
      saveState();
    } catch (e) {
      S.busy = false;
      S.hint = '读取本地音乐失败：' + (e && e.message ? e.message : '未知错误');
    }
    paint();
  }
  async function clearLib() {
    S.lib.forEach((t) => t.coverUrl && URL.revokeObjectURL(t.coverUrl));
    S.lib = [];
    S.folder = '';
    S.localId = null;
    S.progress = {};
    S.queue = []; S.qi = -1;
    try { if (audio) { audio.pause(); audio.removeAttribute('src'); audio.dataset.trackId = ''; delete audio.dataset.trackId; } } catch (e) {}
    if (S.curUrl) { URL.revokeObjectURL(S.curUrl); S.curUrl = ''; }
    S.playing = false;
    try { await idbReplaceAll([]); } catch (e) {}
    saveState();
    hint('已清空本地音乐库（不会影响任何线上文件）');
  }
  async function loadLibFromDB() {
    try {
      const recs = await idbAll();
      S.lib = recs.map(withCoverUrl).sort((a, b) => String(a.path).localeCompare(String(b.path), 'zh'));
      if (S.localId && !S.lib.some((t) => t.id === S.localId)) S.localId = null;
      buildQueue();
      S.loaded = true;
      if (!S.lib.some((t) => t.id === S.localId)) S.localId = S.localId || null;
      syncPlaying();
      paint();
    } catch (e) { S.loaded = true; }
  }

  /* ---------------- 渲染：首页卡片 ---------------- */
  function proxyCover(t) {
    if (!t) return IC.note;
    return t.coverUrl ? '<img src="' + esc(t.coverUrl) + '" alt="" loading="lazy">' : IC.note;
  }
  function loadedCurrent() {
    return !!(audio && S.localId && audio.dataset.trackId === S.localId && audio.getAttribute('src'));
  }
  // 只有「卡片上显示的这首歌」正好是音频元素里加载的那首，才把实时进度画到卡片上
  function isLiveShown() {
    if (!audio || !audio.getAttribute('src')) return false;
    if (S.mode === 'local') return loadedCurrent();
    const curQQ = qqCurrent();
    if (!curQQ) return false;
    const hit = matchLocal(curQQ.title, curQQ.artist);
    return !!(hit && audio.dataset.trackId === hit.id);
  }
  function times() {
    const local = S.mode === 'local';
    const curLocal = S.lib.find((t) => t.id === S.localId) || S.lib[0] || null;
    const curQQ = qqCurrent();
    if (isLiveShown() && S.dur) {
      const ct = isFinite(audio.currentTime) ? audio.currentTime : 0;
      return { cur: fmtTime(ct), tot: fmtTime(S.dur), pct: Math.max(0, Math.min(100, ct / S.dur * 100)) };
    }
    if (local && curLocal) {
      const saved = S.progress[curLocal.id] || 0;
      const d = curLocal.dur || 0;
      return { cur: fmtTime(saved), tot: d ? fmtTime(d) : '--:--', pct: d ? Math.min(100, saved / d * 100) : 0 };
    }
    if (!local && curQQ) {
      // QQ 模式：这首歌本地有文件时，显示上次听到哪儿了
      const hit = matchLocal(curQQ.title, curQQ.artist);
      if (hit) {
        const saved = S.progress[hit.id] || 0;
        const d = hit.dur || 0;
        return { cur: fmtTime(saved), tot: d ? fmtTime(d) : (curQQ.total || '--:--'), pct: d ? Math.min(100, saved / d * 100) : 0 };
      }
    }
    return { cur: '0:00', tot: (curQQ && curQQ.total) || '--:--', pct: 0 };
  }

  function cardHTML() {
    const local = S.mode === 'local';
    const plat = platformById(S.platform);
    const list = qqList();
    const curLocal = S.lib.find((t) => t.id === S.localId) || S.lib[0] || null;
    const curQQ = qqCurrent();
    const matched = list.filter((s) => matchLocal(s.title, s.artist)).length;
    const tm = times();

    /* 顶部：NOW PLAYING + 统计标签 */
    const badge = local
      ? (S.lib.length ? (S.folder ? esc(S.folder) + ' · ' : '') + S.lib.length + ' 首' : '还没有本地音乐')
      : (list.length ? esc(collectionText()) : '歌单为空');

    /* 唱片信息区 */
    let body = '';
    if (local) {
      if (S.busy) {
        body = '<div class="now-body plr-window"><div class="now-cover">' + IC.note + '</div><div class="now-meta"><span class="now-song">' + esc(S.busyText) + '</span><span class="now-artist">文件只在本机浏览器读取</span></div></div>';
      } else if (!S.lib.length) {
        body = '<div class="now-body plr-window plr-nolib"><div class="now-cover">' + IC.note + '</div><div class="now-meta"><span class="now-song">还没有本地音乐</span><span class="now-artist">点「导入音乐」选择 D:\\music</span></div></div>';
      } else if (curLocal) {
        body = '<div class="now-body plr-window"><div class="now-cover">' + proxyCover(curLocal) + '</div><div class="now-meta"><span class="now-song">' + esc(curLocal.title) + '</span><span class="now-artist">' + esc(curLocal.artist || '未知歌手') + '</span></div></div>';
      }
    } else if (curQQ) {
      const hit = matchLocal(curQQ.title, curQQ.artist);
      body = '<div class="now-body plr-window"><div class="now-cover">' + (hit ? proxyCover(hit) : IC.note) + '</div><div class="now-meta"><span class="now-song">' + esc(curQQ.title) + '</span><span class="now-artist">' + esc(curQQ.artist || '未知歌手') + (hit ? ' · 本地可播' : ' · ' + esc(plat.short)) + '</span></div></div>';
    } else {
      body = '<div class="now-body plr-window plr-nolib"><div class="now-cover">' + IC.note + '</div><div class="now-meta"><span class="now-song">歌单还是空的</span><span class="now-artist">写作后台 → 设置 → 首页歌单</span></div></div>';
    }

    /* 播放控制 */
    let playingThis = false;
    let jump = false; // 在线模式下没有本地文件 → 主按钮变成「去所选平台听」
    if (local) {
      playingThis = S.playing && loadedCurrent() && S.localId === (curLocal && curLocal.id);
    } else {
      const hit = curQQ ? matchLocal(curQQ.title, curQQ.artist) : null;
      if (hit) playingThis = S.playing && loadedCurrent() && S.localId === hit.id;
      else jump = true;
    }
    const playIcon = playingThis ? IC.pause : (jump ? IC.jump : IC.play);
    const playLabel = jump ? '去' + plat.name + '听' + (curQQ ? '《' + curQQ.title + '》' : '') : (playingThis ? '暂停' : '播放');

    const ctlShuffle = local ? '<button type="button" class="plr-ctl' + (S.shuffle ? ' is-on' : '') + '" data-plr-act="shuffle" aria-pressed="' + S.shuffle + '" title="' + (S.shuffle ? '随机播放：开' : '随机播放：关') + '" aria-label="随机播放">' + IC.shuffle + '</button>' : '';
    const repeatTitle = S.repeat === 'one' ? '单曲循环' : S.repeat === 'all' ? '列表循环' : '顺序播放（播完停下）';
    const ctlRepeat = local ? '<button type="button" class="plr-ctl' + (S.repeat === 'off' ? ' is-off' : ' is-on') + '" data-plr-act="repeat" title="' + repeatTitle + '" aria-label="循环模式：' + repeatTitle + '">' + IC.repeat + (S.repeat === 'one' ? '<i class="plr-one">1</i>' : '') + '</button>' : '';

    const controls =
      '<div class="player-row">' +
        '<span class="plr-cur">' + tm.cur + '</span>' +
        '<span class="player-btns">' + ctlShuffle +
          '<button type="button" class="plr-ctl" data-plr-act="prev" title="上一首" aria-label="上一首">' + IC.prev + '</button>' +
          '<button type="button" class="play-btn' + (jump ? ' is-jump' : '') + '" data-plr-act="play" title="' + esc(playLabel) + '" aria-label="' + esc(playLabel) + '">' + playIcon + '</button>' +
          '<button type="button" class="plr-ctl" data-plr-act="next" title="下一首" aria-label="下一首">' + IC.next + '</button>' + ctlRepeat +
        '</span>' +
        '<span class="plr-tot">' + tm.tot + '</span>' +
      '</div>';

    /* 在线音乐：平台切换 + 去所选平台官网扫码登录（登录在对方官网完成，博客不接触账号） */
    const platBtns = PLATFORMS.map((p) =>
      '<button type="button" class="plr-plat' + (p.id === plat.id ? ' is-on' : '') + '" data-plr-platform="' + esc(p.id) + '" style="--p:' + esc(p.color || '#ff5d4d') + '" aria-pressed="' + (p.id === plat.id) + '" title="切到' + esc(p.name) + '"><i aria-hidden="true"></i>' + esc(p.short) + '</button>'
    ).join('');
    const onlineBlock = local ? '' :
      '<div class="plr-plats" role="group" aria-label="在线音源平台">' + platBtns + '</div>' +
      '<div class="plr-login">' +
        '<button type="button" class="plr-loginbtn" data-plr-act="login" title="' + esc(plat.loginTip) + '">📱 去' + platHtml(plat) + '扫码登录 ↗</button>' +
        '<small>' + (matched ? '歌单里 ' + matched + ' / ' + list.length + ' 首本地可播，其余去' + esc(plat.name) + '官方页听' : '点歌：本地有就直接播，没有就去' + esc(plat.name) + '官方页听') + '</small>' +
        '<small class="plr-reserve">登录在官方页面完成，博客不保存你的账号；' + (QQ_OAUTH.enabled ? '官方直连已启用' : '官方直连接口已预留（待平台对个人开放）') + '</small>' +
      '</div>';

    const shortHint = local && S.lib.length && !S.hint
      ? '' : '';
    const hintHTML = '<div class="plr-hint"' + (S.hint ? '' : ' hidden') + '>' + esc(S.hint) + '</div>' + shortHint;

    return '' +
      '<div class="now-label"><span>NOW PLAYING</span><span class="now-collection" title="当前曲库">' + badge + '</span></div>' +
      '<div class="plr-tabs" role="tablist" aria-label="音源">' +
        '<button type="button" role="tab" class="plr-tab' + (local ? ' is-on' : '') + '" data-plr-mode="local" aria-selected="' + local + '">📁 本地音乐</button>' +
        '<button type="button" role="tab" class="plr-tab' + (!local ? ' is-on' : '') + '" data-plr-mode="online" aria-selected="' + !local + '">🎵 在线音乐</button>' +
      '</div>' +
      body +
      '<div class="progress" role="slider" aria-label="播放进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(tm.pct) + '" title="点击跳转进度"><i style="width:' + tm.pct.toFixed(1) + '%"></i><b class="plr-thumb" style="left:' + tm.pct.toFixed(1) + '%" aria-hidden="true">F</b></div>' +
      controls +
      '<div class="plr-foot">' +
        '<button type="button" class="plr-btn" data-plr-act="import">📂 导入音乐</button>' +
        '<button type="button" class="plr-btn" data-plr-act="list">☰ 播放列表</button>' +
      '</div>' +
      onlineBlock + hintHTML;
  }

  function updateProgressUI() {
    if (!S.el || !audio) return;
    if (!isLiveShown()) return; // 卡片显示的不是正在播的那首：别把实时进度写上去
    const fill = S.el.querySelector('.progress i');
    const thumb = S.el.querySelector('.plr-thumb');
    const cur = S.el.querySelector('.plr-cur');
    const tot = S.el.querySelector('.plr-tot');
    if (!fill) return;
    const d = isFinite(audio.duration) && audio.duration ? audio.duration : S.dur;
    if (d) {
      const pct = Math.max(0, Math.min(100, audio.currentTime / d * 100)).toFixed(1) + '%';
      fill.style.width = pct;
      if (thumb) thumb.style.left = pct; // 粉色 F 进度头跟着填充一起走
      if (cur) cur.textContent = fmtTime(audio.currentTime);
      if (tot) tot.textContent = fmtTime(d);
    }
  }

  function paint() {
    if (!S.el) return;
    S.el.innerHTML = cardHTML();
    syncPlaying();
  }

  /* ---------------- 播放列表弹窗 ---------------- */
  function ensureDialog() {
    let dlg = document.getElementById('plrDialog');
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.id = 'plrDialog';
    dlg.className = 'plr-dialog';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) { dlg.close(); return; }
      const close = e.target.closest('[data-plr-close]');
      if (close) { dlg.close(); return; }
      const track = e.target.closest('[data-plr-track]');
      if (track) { dlg.close(); playLocal(track.dataset.plrTrack); return; }
      const qq = e.target.closest('[data-plr-qq]');
      if (qq) {
        dlg.close();
        const song = qqList().find((s) => s.key === qq.dataset.plrQq);
        openOnlineSong(song);
        return;
      }
      const act = e.target.closest('[data-plr-act]');
      if (act) {
        const a = act.dataset.plrAct;
        if (a === 'import') { dlg.close(); pickFolder(); }
        else if (a === 'clear') { dlg.close(); clearLib(); }
      }
    });
    return dlg;
  }
  function listHTML() {
    const local = S.mode === 'local';
    if (local) {
      const rows = S.lib.map((t, i) => {
        const on = t.id === S.localId;
        return '<button type="button" class="plr-row' + (on ? ' is-cur' : '') + '" data-plr-track="' + esc(t.id) + '">' +
          '<span class="plr-n">' + String(i + 1).padStart(2, '0') + '</span>' +
          '<span class="plr-info"><b>' + esc(t.title) + '</b><small>' + esc(t.artist || '未知歌手') + '</small></span>' +
          '<span class="plr-dur">' + (t.dur ? fmtTime(t.dur) : '--:--') + '</span>' +
        '</button>';
      }).join('');
      return '<div class="plr-dhead"><b>本地音乐库</b><span>' + (S.folder ? esc(S.folder) + ' · ' : '') + S.lib.length + ' 首</span><button type="button" class="plr-x" data-plr-close aria-label="关闭">×</button></div>' +
        '<div class="plr-list">' + (rows || '<p class="plr-empty">还没有导入本地音乐。<br>点下方「导入音乐」选一个文件夹（如 D:\\music）。</p>') + '</div>' +
        '<div class="plr-dfoot"><button type="button" class="plr-btn" data-plr-act="import">📂 导入 / 更换文件夹</button>' + (S.lib.length ? '<button type="button" class="plr-btn" data-plr-act="clear">清空本地库</button>' : '') + '<span class="plr-note">文件只保存在本机浏览器，不会上传</span></div>';
    }
    const list = qqList();
    const plat = platformById(S.platform);
    const rows = list.map((s, i) => {
      const hit = matchLocal(s.title, s.artist);
      return '<button type="button" class="plr-row' + (s.key === S.qqKey ? ' is-cur' : '') + '" data-plr-qq="' + esc(s.key) + '">' +
        '<span class="plr-n">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="plr-info"><b>' + esc(s.title) + '</b><small>' + esc(s.artist || '未知歌手') + '</small></span>' +
        (hit ? '<span class="plr-tag is-local">本地可播</span>' : '<span class="plr-tag is-qq">' + esc(plat.short) + ' ↗</span>') +
        '<span class="plr-dur">' + esc(s.total || '--:--') + '</span>' +
      '</button>';
    }).join('');
    const matched = list.filter((s) => matchLocal(s.title, s.artist)).length;
    return '<div class="plr-dhead"><b>我的歌单</b><span>' + list.length + ' 首 · 本地可播 ' + matched + ' 首</span><button type="button" class="plr-x" data-plr-close aria-label="关闭">×</button></div>' +
      '<div class="plr-list">' + (rows || '<p class="plr-empty">歌单是空的。<br>去写作后台 → 设置 → 首页歌单 里添加歌曲。</p>') + '</div>' +
      '<div class="plr-dfoot"><span class="plr-note">点歌：本地有 → 直接播本地文件；没有 → 打开' + esc(plat.name) + '官方搜索页收听</span>' + (list.length ? '<button type="button" class="plr-btn" data-plr-act="import">📂 导入本地音乐</button>' : '') + '</div>';
  }
  function openList() {
    const dlg = ensureDialog();
    dlg.innerHTML = listHTML();
    if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); }
    else dlg.setAttribute('open', '');
  }

  /* ---------------- 事件 ---------------- */
  function onCardClick(e) {
    const t = e.target;
    if (!t || !t.closest) return;
    const bar = t.closest('.progress');
    if (bar && audio && audio.getAttribute('src') && isFinite(audio.duration) && audio.duration > 0) {
      const r = bar.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / (r.width || 1)));
      audio.currentTime = ratio * audio.duration;
      return;
    }
    const modeBtn = t.closest('[data-plr-mode]');
    if (modeBtn) {
      const m = modeBtn.dataset.plrMode;
      if ((m === 'online' || m === 'local') && S.mode !== m) { S.mode = m; saveState(); paint(); }
      return;
    }
    const platBtn = t.closest('[data-plr-platform]');
    if (platBtn) {
      const id = platBtn.dataset.plrPlatform;
      if (PLATFORMS.some((p) => p.id === id) && S.platform !== id) {
        S.platform = id;
        saveState();
        hint('在线音源已切到 ' + platformById(id).name + '：点歌会去它的官方搜索页');
        paint();
      }
      return;
    }
    const actBtn = t.closest('[data-plr-act]');
    if (!actBtn) {
      if (t.closest('[data-qq-oauth]')) {
        if (!QQ_OAUTH.enabled) hint('官方直连接口已预留（QQ 音乐等暂未对个人开发者开放）；现在请用「去…扫码登录」到官网登录');
      }
      return;
    }
    const act = actBtn.dataset.plrAct;
    if (act === 'import') { pickFolder(); return; }
    if (act === 'list') { openList(); return; }
    if (act === 'login') {
      const p = platformById(S.platform);
      if (p.login) { try { window.open(p.login, '_blank', 'noopener'); } catch (e) { /* 弹窗被拦 */ } }
      hint('已打开' + p.name + '官网：' + (p.loginTip || '在官网登录后回来点歌即可'));
      return;
    }
    if (act === 'shuffle') { S.shuffle = !S.shuffle; buildQueue(); saveState(); paint(); return; }
    if (act === 'repeat') { S.repeat = S.repeat === 'all' ? 'one' : S.repeat === 'one' ? 'off' : 'all'; saveState(); paint(); return; }
    if (act === 'prev') {
      if (S.mode === 'local') { if (S.lib.length) stepLocal(-1, false); else hint('先点「导入音乐」选择本地文件夹'); }
      else stepQQ(-1);
      return;
    }
    if (act === 'next') {
      if (S.mode === 'local') { if (S.lib.length) stepLocal(1, false); else hint('先点「导入音乐」选择本地文件夹'); }
      else stepQQ(1);
      return;
    }
    if (act === 'play') {
      if (S.mode === 'local') {
        if (!S.lib.length) { hint('先点「导入音乐」选择本地文件夹（如 D:\\music）'); return; }
        const cur = S.localId ? S.localId : (S.lib[0] && S.lib[0].id);
        if (!cur) return;
        if (S.localId !== cur) { playLocal(cur); return; }
        if (!audio || !audio.getAttribute('src') || audio.dataset.trackId !== cur) { playLocal(cur); return; }
        if (audio.paused) audio.play().catch(() => hint('浏览器拦截了自动播放，再点一次播放'));
        else audio.pause();
      } else {
        const song = qqCurrent();
        if (!song) { hint('歌单为空：写作后台 → 设置 → 首页歌单 里添加'); return; }
        const hit = matchLocal(song.title, song.artist);
        S.qqKey = song.key;
        if (hit) {
          if (S.localId === hit.id && audio && audio.dataset.trackId === hit.id && audio.getAttribute('src')) {
            if (audio.paused) audio.play().catch(() => {}); else audio.pause();
          } else playLocal(hit.id);
        } else {
          const plat = platformById(S.platform);
          try { window.open(onlineUrl(song), '_blank', 'noopener'); } catch (err) { /* 弹窗被拦 */ }
          hint('本地库没有《' + song.title + '》，已打开' + plat.name + '官方搜索页');
          paint();
        }
      }
      return;
    }
  }

  function mount(el) {
    if (!el) return;
    if (S.el !== el) {
      S.el = el;
      if (!el.dataset.plrBound) {
        el.dataset.plrBound = '1';
        el.addEventListener('click', onCardClick);
      }
    }
    ensureAudio();
    paint();
  }

  function init() {
    loadState();
    ensureAudio();
    loadLibFromDB();
  }

  window.WFPlayer = {
    mount,
    platforms: PLATFORMS,
    platform() { return platformById(S.platform); },
    QQ_OAUTH,
    qqAuth: {
      // 预留：拿到 QQ 音乐官方接入资格后，把 provider 传进来（返回 Promise），按钮就会启用
      register(provider) {
        if (typeof provider === 'function') { QQ_OAUTH.enabled = true; QQ_OAUTH.impl = provider; paint(); }
      }
    },
    /* 调试 / 测试用：自己塞 File 列表进来，等价于从文件夹导入 */
    async importFiles(files, folder) {
      const items = Array.from(files).filter((f) => AUDIO_EXT.test(f.name) || AUDIO_EXT.test(f.type)).map((f) => ({ name: f.name, path: f.name, file: f }));
      await ingest(items, folder || '');
    },
    state() {
      return {
        mode: S.mode, platform: S.platform, lib: S.lib.length, loaded: S.loaded, folder: S.folder, localId: S.localId,
        qqKey: S.qqKey, shuffle: S.shuffle, repeat: S.repeat, playing: S.playing,
        dur: audio && isFinite(audio.duration) ? audio.duration : S.dur,
        time: audio ? audio.currentTime : 0, paused: audio ? audio.paused : true,
        track: S.lib.map((t) => ({ title: t.title, artist: t.artist, dur: t.dur, cover: !!t.coverUrl }))
      };
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
