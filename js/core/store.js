/* Thai Law Lab — core/store.js
   สถานะผู้เรียน + การบันทึกถาวร (IndexedDB พร้อม try/catch, fallback เป็นหน่วยความจำ)
   ตามข้อกำหนด: ไม่ใช้ localStorage/sessionStorage */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const S = (TLL.store = {});

  const DB_NAME = 'thai-law-lab';
  const DB_VER = 1;
  const STORE = 'state';
  const KEY = 'learner';

  const DEFAULTS = () => ({
    v: 1,
    theme: null,                       // null = ตามระบบ
    readArticles: {},                  // { "pc:288": "2026-11-14" }
    bookmarks: { articles: [], scenarios: [], quiz: [] },
    scenarios: {},                     // { id: { done:true, score:{facts:80,...}, total:92, at:'..' , tries:1 } }
    quiz: {
      unlockedLevel: 1,
      attempts: [],                    // { id, level, category, total, correct, at, items:[{qid, ok}] }
      seenQids: [],                    // สำหรับกันออกข้อซ้ำก่อนวนครบ
      wrongQids: [],
      byCategory: {},                  // { cat: { asked, correct } }
      byLevel: {},                     // { lvl: { asked, correct } }
    },
    prefs: { dailyScenarioId: null, dailyScenarioDate: null, sound: false },
  });

  let state = DEFAULTS();
  let db = null;
  let mode = 'memory';                 // 'indexeddb' | 'memory'
  let saveTimer = null;
  const listeners = new Set();

  /* ---------- IndexedDB ---------- */
  function openDB() {
    return new Promise((resolve) => {
      try {
        if (!('indexedDB' in window) || !window.indexedDB) return resolve(null);
        const req = window.indexedDB.open(DB_NAME, DB_VER);
        req.onupgradeneeded = () => {
          const d = req.result;
          if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
        setTimeout(() => resolve(null), 2500);
      } catch (e) { resolve(null); }
    });
  }

  async function load() {
    db = await openDB();
    if (!db) { mode = 'memory'; }
    else {
      mode = 'indexeddb';
      try {
        const tx = db.transaction(STORE, 'readonly');
        const got = tx.objectStore(STORE).get(KEY);
        const saved = await new Promise((res) => { got.onsuccess = () => res(got.result); got.onerror = () => res(null); });
        if (saved && typeof saved === 'object') state = merge(DEFAULTS(), saved);
      } catch (e) { mode = 'memory'; }
    }
    // test/demo hook: ?theme=light|dark (ไม่บันทึกถาวร)
    try {
      const q = new URLSearchParams(location.search).get('theme');
      if (q === 'light' || q === 'dark') state.theme = q;
    } catch (e) { }
    applyTheme();
  }

  /** เขียน state ลง IndexedDB — คืน Promise<boolean> ว่า "เขียนลงเครื่องสำเร็จหรือไม่"
      เดิมฟังก์ชันนี้ไม่รอผล transaction ทำให้ UI รายงานสำเร็จก่อนรู้ผลจริง
      (เช่น toast "ล้างความคืบหน้าแล้ว" เด้งทั้งที่ write ยังไม่เสร็จ หรือล้มเหลว)
      ออกแบบให้ไม่ reject — ผู้เรียกแบบ fire-and-forget (scheduleSave) จะไม่เจอ
      unhandled rejection และ mode memory ถือว่าสำเร็จในระดับเซสชัน */
  function persist() {
    if (mode !== 'indexeddb' || !db) return Promise.resolve(true);
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(JSON.parse(JSON.stringify(state)), KEY);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => { mode = 'memory'; resolve(false); };
        tx.onabort = () => { mode = 'memory'; resolve(false); };
      } catch (e) { mode = 'memory'; resolve(false); }
    });
  }

  /** รวมแบบตื้นต่อ key ระดับบน + ลึก 1 ชั้นสำหรับ object */
  function merge(base, over) {
    const out = Object.assign({}, base);
    for (const k in over) {
      if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && base[k] && typeof base[k] === 'object')
        out[k] = Object.assign({}, base[k], over[k]);
      else if (over[k] !== undefined) out[k] = over[k];
    }
    return out;
  }

  /* ---------- API ---------- */
  S.init = async function () { await load(); applyTheme(); return state; };
  S.mode = () => mode;
  S.all = () => state;

  S.get = (path, fallback) => {
    let cur = state;
    for (const p of String(path).split('.')) {
      if (cur == null) return fallback;
      cur = cur[p];
    }
    return cur === undefined ? fallback : cur;
  };

  S.set = function (path, value) {
    const parts = String(path).split('.');
    let cur = state;
    for (let i = 0; i < parts.length - 1; i++) {
      if (typeof cur[parts[i]] !== 'object' || cur[parts[i]] === null) cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = value;
    scheduleSave();
    emit(path, value);
    return value;
  };

  S.update = function (fn) { fn(state); scheduleSave(); emit('*', state); };

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 320);
  }
  function emit(path, value) { listeners.forEach((f) => { try { f(path, value); } catch (e) { } }); }

  S.onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
  S.saveNow = persist;

  S.reset = function () {
    state = DEFAULTS();
    const done = persist(); emit('*', state);
    return done;   // ผู้เรียกใช้รอผลเขียนจริงก่อนแจ้งผู้ใช้ (ดูปุ่มล้างความคืบหน้า)
  };

  /* ---------- theme ---------- */
  const systemDark = () => window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  S.effectiveTheme = () => state.theme || (systemDark() ? 'dark' : 'light');
  function applyTheme() { document.documentElement.setAttribute('data-theme', S.effectiveTheme()); }
  S.applyTheme = applyTheme;
  // ตั้งธีมทันทีตอน parse สคริปต์ เพื่อไม่ให้ flash ธีมผิดก่อน IDB พร้อม
  // (ค่าที่ผู้ใช้เลือกเองจะถูกทาบทับอีกครั้งหลัง init())
  applyTheme();
  S.toggleTheme = function () {
    state.theme = S.effectiveTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(); scheduleSave(); emit('theme', state.theme);
    return state.theme;
  };
  if (window.matchMedia) {
    try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!state.theme) applyTheme(); }); } catch (e) { }
  }

  /* ---------- domain shortcuts ---------- */
  S.isRead = (aid) => !!state.readArticles[aid];
  S.markRead = function (aid) {
    if (state.readArticles[aid]) return false;
    state.readArticles[aid] = new Date().toISOString().slice(0, 10);
    scheduleSave(); emit('read', aid); return true;
  };
  S.unmarkRead = function (aid) {
    const had = !!state.readArticles[aid]; delete state.readArticles[aid];
    if (had) { scheduleSave(); emit('read', aid); } return had;
  };
  S.readCount = () => Object.keys(state.readArticles).length;

  S.isBookmarked = (kind, id) => (state.bookmarks[kind] || []).indexOf(id) >= 0;
  S.toggleBookmark = function (kind, id) {
    const arr = state.bookmarks[kind] = state.bookmarks[kind] || [];
    const i = arr.indexOf(id);
    if (i >= 0) arr.splice(i, 1); else arr.unshift(id);
    scheduleSave(); emit('bookmark', { kind, id });
    return i < 0;
  };

  S.recordScenario = function (id, result) {
    const prev = state.scenarios[id];
    state.scenarios[id] = Object.assign({}, prev, result, {
      at: new Date().toISOString(),
      tries: (prev ? prev.tries || 0 : 0) + 1,
      best: Math.max(prev && prev.total || 0, result.total || 0),
    });
    scheduleSave(); emit('scenario', id);
  };
  S.scenarioDone = (id) => !!(state.scenarios[id] && state.scenarios[id].done);
  S.scenarioCount = () => Object.keys(state.scenarios).filter((k) => state.scenarios[k].done).length;

  S.recordQuizAttempt = function (attempt) {
    state.quiz.attempts.unshift(attempt);
    state.quiz.attempts = state.quiz.attempts.slice(0, 120);
    const q = state.quiz;
    q.seenQids = (q.seenQids.concat(attempt.items.map((i) => i.qid))).slice(-900);
    const c = q.byCategory[attempt.category] = q.byCategory[attempt.category] || { asked: 0, correct: 0 };
    c.asked += attempt.total; c.correct += attempt.correct;
    const l = q.byLevel[attempt.level] = q.byLevel[attempt.level] || { asked: 0, correct: 0 };
    l.asked += attempt.total; l.correct += attempt.correct;
    const wrong = attempt.items.filter((i) => !i.ok).map((i) => i.qid);
    q.wrongQids = U_uniq(q.wrongQids.concat(wrong)).slice(-400);
    wrong.forEach(() => { });
    attempt.items.filter((i) => i.ok).forEach((i) => {
      const k = q.wrongQids.indexOf(i.qid); if (k >= 0) q.wrongQids.splice(k, 1);
    });
    // ปลดล็อกระดับถัดไปเมื่อทำได้ >= 70%
    const PASS = 0.7;
    if (attempt.level === q.unlockedLevel && attempt.total && attempt.correct / attempt.total >= PASS && q.unlockedLevel < 5)
      q.unlockedLevel += 1;
    scheduleSave(); emit('quiz', attempt);
    return q.unlockedLevel;
  };
  function U_uniq(a) { return Array.from(new Set(a)); }

  S.quizStats = function () {
    const q = state.quiz;
    const tot = q.attempts.reduce((a, x) => a + x.total, 0);
    const cor = q.attempts.reduce((a, x) => a + x.correct, 0);
    return { attempts: q.attempts.length, asked: tot, correct: cor, pct: tot ? Math.round((cor / tot) * 100) : 0, unlockedLevel: q.unlockedLevel };
  };

  /* เคสประจำวัน: ผูกกับวันที่ + seed จาก id ของผู้ใช้ทั้งเครื่อง */
  S.dailySeed = function (todayISO) {
    const d = todayISO || new Date().toISOString().slice(0, 10);
    return { date: d, seed: hash(d) };
  };
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
})();
