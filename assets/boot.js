/* 晚风小站 · 启动器 + 访问口令（内容加密）
 *
 * 页面启动顺序：
 *   1. 加载 assets/data.js（带时间戳，避免 10 分钟缓存）
 *   2. 如果 data.js 是加密文件（window.__WF_LOCK = {...}），先显示口令页；
 *      验证通过后用口令解密出内容，才加载 admin.js / app.js
 *   3. 如果是普通明文 data.js（未设口令），直接加载 admin.js / app.js，和以前一样
 *
 * 加密方式：PBKDF2-SHA256（20 万次）派生 256 位密钥，AES-256-GCM 加密整个 data.js 内容。
 * 线上仓库里只有密文，没有口令拿不到文章、随笔、演唱会、联系方式。
 * 解锁成功后，本机浏览器 localStorage 会记住派生密钥（wx-lock-key），
 * 刷新 / 写文章保存时无需反复输入口令；清除浏览器数据或换设备后需重新输入。
 * 注意：口令只存在你的记忆里，忘记后无法通过邮箱找回。
 */
(function () {
  "use strict";

  var G = typeof window !== "undefined" ? window : globalThis;
  var STORE_KEY = "wx-lock-key";
  var ITER = 200000;

  function te() { return new TextEncoder(); }
  function td() { return new TextDecoder(); }

  function b64FromBytes(bytes) {
    var arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    var s = "", chunk = 0x8000;
    for (var i = 0; i < arr.length; i += chunk) {
      s += String.fromCharCode.apply(null, arr.subarray(i, i + chunk));
    }
    return btoa(s);
  }

  function bytesFromB64(b64) {
    var bin = atob(String(b64 || ""));
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function rand(n) {
    var a = new Uint8Array(n);
    G.crypto.getRandomValues(a);
    return a;
  }

  function subtle() {
    if (!G.crypto || !G.crypto.subtle) {
      throw new Error("当前浏览器环境不支持加密（请用 https 地址打开页面）。");
    }
    return G.crypto.subtle;
  }

  function isEncrypted(raw) {
    return /window\.__WF_LOCK\s*=/.test(String(raw || ""));
  }

  function parseEnvelope(raw) {
    var s = String(raw || "");
    var i = s.indexOf("window.__WF_LOCK");
    if (i < 0) return null;
    var j = s.indexOf("=", i);
    var k = s.lastIndexOf("}");
    if (j < 0 || k < j) return null;
    var obj;
    try { obj = JSON.parse(s.slice(j + 1, k + 1)); } catch (e) { return null; }
    if (!obj || !obj.salt || !obj.iv || typeof obj.data !== "string") return null;
    return {
      v: obj.v || 1,
      kdf: obj.kdf || "PBKDF2-SHA256",
      iter: Number(obj.iter) || ITER,
      salt: String(obj.salt),
      iv: String(obj.iv),
      data: obj.data
    };
  }

  function buildEnvelopeText(saltB64, iter, ivBytes, ctBytes) {
    var env = {
      v: 1,
      kdf: "PBKDF2-SHA256",
      iter: iter,
      salt: saltB64,
      iv: b64FromBytes(ivBytes),
      data: b64FromBytes(ctBytes)
    };
    return "/* 晚风小站内容已加密：需要访问口令。请用浏览器打开站点并输入口令，页面会自动解密显示。 */\n" +
      "window.__WF_LOCK = " + JSON.stringify(env) + ";\n";
  }

  async function deriveBits(pass, saltBytes, iter) {
    var sub = subtle();
    var base = await sub.importKey("raw", te().encode(String(pass)), "PBKDF2", false, ["deriveBits"]);
    var bits = await sub.deriveBits({ name: "PBKDF2", salt: saltBytes, iterations: iter, hash: "SHA-256" }, base, 256);
    return new Uint8Array(bits);
  }

  function importAes(keyBytes) {
    return subtle().importKey("raw", keyBytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  }

  async function encryptBytes(key, iv, plainBytes) {
    var out = await subtle().encrypt({ name: "AES-GCM", iv: iv }, key, plainBytes);
    return new Uint8Array(out);
  }

  async function decryptBytes(key, iv, ctBytes) {
    var out = await subtle().decrypt({ name: "AES-GCM", iv: iv }, key, ctBytes);
    return new Uint8Array(out);
  }

  /* ---------- 本机记住的派生密钥（只在这台设备的这个浏览器里） ---------- */

  function getStore() {
    try {
      var ls = G.localStorage;
      var s = ls && ls.getItem(STORE_KEY);
      if (!s) return null;
      var o = JSON.parse(s);
      if (!o || !o.salt || !o.key) return null;
      return { salt: String(o.salt), iter: Number(o.iter) || ITER, key: String(o.key) };
    } catch (e) { return null; }
  }

  function setStore(st) {
    try {
      var ls = G.localStorage;
      if (!ls) return;
      if (st) ls.setItem(STORE_KEY, JSON.stringify(st));
      else ls.removeItem(STORE_KEY);
    } catch (e) {}
  }

  /* ---------- 对外接口（后台 admin.js 保存设置时也用） ---------- */

  var WFLock = {
    isEncrypted: isEncrypted,
    parseEnvelope: parseEnvelope,
    iter: ITER,

    hasStoredKey: function (raw) {
      var env = parseEnvelope(raw);
      var st = getStore();
      return !!(env && st && st.salt === env.salt);
    },

    /* 用口令解锁：口令错时抛出的错误带 badPass = true */
    unlock: async function (raw, pass) {
      var env = parseEnvelope(raw);
      if (!env) throw new Error("数据格式无法识别");
      var salt = bytesFromB64(env.salt);
      var bits = await deriveBits(pass, salt, env.iter);
      var key = await importAes(bits);
      var plainBytes;
      try {
        plainBytes = await decryptBytes(key, bytesFromB64(env.iv), bytesFromB64(env.data));
      } catch (e) {
        var err = new Error("bad passphrase");
        err.badPass = true;
        throw err;
      }
      return {
        text: td().decode(plainBytes),
        store: { salt: env.salt, iter: env.iter, key: b64FromBytes(bits) }
      };
    },

    /* 用本机记住的密钥自动解锁（刷新页面时免再输口令） */
    autoUnlock: async function (raw) {
      var env = parseEnvelope(raw);
      if (!env) throw new Error("数据格式无法识别");
      var st = getStore();
      if (!st || st.salt !== env.salt) {
        var e0 = new Error("no stored key");
        e0.noKey = true;
        throw e0;
      }
      var key = await importAes(bytesFromB64(st.key));
      var plainBytes;
      try {
        plainBytes = await decryptBytes(key, bytesFromB64(env.iv), bytesFromB64(env.data));
      } catch (e) {
        var e1 = new Error("stale stored key");
        e1.noKey = true;
        throw e1;
      }
      return { text: td().decode(plainBytes) };
    },

    decryptStored: async function (raw) {
      var r = await WFLock.autoUnlock(raw);
      return r.text;
    },

    /* 保持当前口令不变：用记住的密钥重新加密（后台每次保存都会走这里） */
    encryptWithStored: async function (plain) {
      var st = getStore();
      if (!st || !st.salt || !st.key) {
        var e0 = new Error("missing stored key");
        e0.noKey = true;
        throw e0;
      }
      var key = await importAes(bytesFromB64(st.key));
      var iv = rand(12);
      var ct = await encryptBytes(key, iv, te().encode(String(plain)));
      return buildEnvelopeText(st.salt, st.iter || ITER, iv, ct);
    },

    /* 设置 / 修改口令：用新口令派生新密钥并加密，返回新密文与新密钥记录 */
    encryptWithPass: async function (plain, pass) {
      var salt = rand(16);
      var iv = rand(12);
      var bits = await deriveBits(pass, salt, ITER);
      var key = await importAes(bits);
      var ct = await encryptBytes(key, iv, te().encode(String(plain)));
      return {
        text: buildEnvelopeText(b64FromBytes(salt), ITER, iv, ct),
        store: { salt: b64FromBytes(salt), iter: ITER, key: b64FromBytes(bits) }
      };
    },

    saveStore: function (st) { setStore(st); },
    getStore: getStore,
    clearStore: function () { setStore(null); }
  };

  G.WFLock = WFLock;

  /* ---------------- 以下只在浏览器里执行 ---------------- */

  if (typeof document === "undefined" || !document.body) return;

  var DATA_NAMES = ["SITE", "TRACK", "PLAYLIST", "SKILLS", "POSTS", "NOTES", "TAGS", "CONCERTS", "TRAVELS"];
  var raw = "";
  var booted = false;

  function myVersion() {
    try {
      var cur = document.currentScript;
      var m = cur && cur.src && cur.src.match(/[?&]v=([^&#]+)/);
      if (m) return decodeURIComponent(m[1]);
    } catch (e) {}
    return String(Math.floor(Date.now() / 3600000));
  }
  var V = myVersion();

  function loadScript(url, done) {
    var s = document.createElement("script");
    s.src = url;
    s.async = false;
    s.onload = function () { done(true); };
    s.onerror = function () {
      if (url.indexOf("?") > 0) loadScript(url.split("?")[0], done);
      else done(false);
    };
    document.body.appendChild(s);
  }

  /* 把解密后的明文（const SITE = …）挂成全局变量，供 app.js / admin.js 使用 */
  function applyPlain(plain) {
    var ret = DATA_NAMES.map(function (n) {
      return n + ": (typeof " + n + ' !== "undefined" ? ' + n + " : undefined)";
    }).join(", ");
    var obj = new Function(String(plain) + "\nreturn { " + ret + " };")();
    DATA_NAMES.forEach(function (n) {
      if (obj[n] !== undefined) G[n] = obj[n];
    });
  }

  function continueBoot() {
    if (booted) return;
    booted = true;
    removeLock();
    loadScript("assets/admin.js?v=" + V, function () {
      loadScript("assets/app.js?v=" + V, function () {});
    });
  }

  function removeLock() {
    document.body.classList.remove("wf-locked");
    var el = document.getElementById("siteLock");
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function showLock(message) {
    document.body.classList.add("wf-locked");
    var old = document.getElementById("siteLock");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var box = document.createElement("div");
    box.id = "siteLock";
    box.className = "site-lock";
    box.innerHTML =
      '<form class="lock-card" id="lockForm" autocomplete="off" novalidate>' +
        '<div class="lock-mark" aria-hidden="true">' +
          '<svg viewBox="0 0 64 64" width="28" height="28"><path d="M32 10 L38 28 L56 34 L38 40 L32 58 L26 40 L8 34 L26 28 Z" fill="currentColor"/></svg>' +
        "</div>" +
        '<div class="lock-kicker">PRIVATE · SITE</div>' +
        '<h1 class="lock-title">这是一个私人小站</h1>' +
        '<p class="lock-desc">内容已加密，输入访问口令后查看。</p>' +
        '<div class="lock-field">' +
          '<label for="lockPass">访问口令</label>' +
          '<input id="lockPass" name="lockPass" type="password" placeholder="请输入访问口令" autocomplete="current-password" spellcheck="false" />' +
        "</div>" +
        '<button type="submit" class="lock-submit" id="lockSubmit">进入小站</button>' +
        '<div id="lockMsg" class="lock-msg" role="alert"></div>' +
        '<p class="lock-foot">访客只能浏览，无法修改内容。</p>' +
      "</form>";
    document.body.appendChild(box);

    var form = box.querySelector("#lockForm");
    var input = box.querySelector("#lockPass");
    var msg = box.querySelector("#lockMsg");
    var btn = box.querySelector("#lockSubmit");

    if (message) msg.textContent = message;
    try { setTimeout(function () { input.focus(); }, 40); } catch (e) {}

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var pass = input.value;
      if (!pass) {
        msg.textContent = "请输入访问口令。";
        input.focus();
        return;
      }
      btn.disabled = true;
      btn.textContent = "验证中…";
      msg.className = "lock-msg";
      msg.textContent = "";
      WFLock.unlock(raw, pass).then(function (r) {
        WFLock.saveStore(r.store);
        applyPlain(r.text);
        continueBoot();
      }).catch(function (err) {
        btn.disabled = false;
        btn.textContent = "进入小站";
        if (err && err.badPass) {
          msg.textContent = "访问口令不对，请再试一次。";
          input.value = "";
          input.focus();
        } else if (!G.crypto || !G.crypto.subtle) {
          msg.textContent = "当前浏览器环境不支持解密，请用 https 地址在浏览器里打开。";
        } else {
          msg.textContent = "解密失败：" + String((err && err.message) || err);
        }
      });
    });
  }

  function start() {
    var env = G.__WF_LOCK;
    if (!env) {
      // 普通明文 data.js：不需要口令，直接启动
      continueBoot();
      return;
    }
    raw = "window.__WF_LOCK = " + JSON.stringify(env) + ";\n";
    // 先尝试用本机记住的密钥自动解锁
    WFLock.autoUnlock(raw).then(function (r) {
      applyPlain(r.text);
      continueBoot();
    }).catch(function () {
      if (!G.crypto || !G.crypto.subtle) {
        showLock("当前浏览器环境不支持解密，请用 https 地址在浏览器里打开。");
        return;
      }
      // 记住的密钥不存在或已失效（比如口令被改过）：清掉旧的，让用户输入口令
      if (WFLock.getStore()) WFLock.clearStore();
      showLock();
    });
  }

  var t = Math.floor(Date.now() / 30000);
  loadScript("assets/data.js?t=" + t, function () {
    start();
  });
})();
