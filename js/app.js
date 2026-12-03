/* Thai Law Lab — js/app.js
   บูตแอป: โหลดไฟล์ข้อมูลตาม manifest → สร้าง registry → ต่อ router */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload = () => resolve(src);
      s.onerror = () => reject(new Error('โหลดไม่สำเร็จ: ' + src));
      document.head.appendChild(s);
    });
  }

  async function loadAll() {
    const M = window.TLL_MANIFEST || { core: [], laws: [], scenarios: [], quiz: [] };
    const list = [].concat(M.core, M.laws, M.scenarios, M.quiz);
    const base = window.TLL_DATA_BASE || '';
    const host = document.getElementById('boot-status');
    for (let i = 0; i < list.length; i++) {
      if (host) host.textContent = `กำลังโหลดข้อมูล ${i + 1}/${list.length} …`;
      try { await loadScript(base + list[i]); }
      catch (e) {
        console.warn('[boot]', e.message);
        if (host) host.innerHTML = '<span style="color:var(--warn)">โหลดบางไฟล์ไม่สำเร็จ: ' + list[i] + ' — จะข้ามไฟล์นั้น</span>';
      }
    }
  }

  function registerRoutes() {
    const R = TLL.router;
    // skeleton ประกาศเฉพาะ route ที่สร้าง DOM หนักจนสังเกตอาการค้างได้จริง
    // (วัดจากขนาด DOM ที่เรนเดอร์: sources ~80k ตัวอักษร, หน้ามาตรา ~7k, search ~10k)
    // route เบา ๆ อย่างหน้าแรก/quiz ไม่ใส่ เพราะจะแลกมาหนึ่งเฟรมของ latency โดยไม่ได้อะไร
    const SK_LIST = { skeleton: 'articleList', skeletonOpts: { count: 8 } };
    const SK_PAGE = { skeleton: 'articlePage' };
    const SK_CARDS = (n, label) => ({ skeleton: 'cards', skeletonOpts: { count: n, label } });

    R.register('/', (c) => TLL.pages.home());
    R.register('/law', () => TLL.pages.lawIndex());
    R.register('/law/:lawId', (c) => TLL.pages.lawView(c.params.lawId, c.query), SK_LIST);
    R.register('/law/:lawId/:slug', (c) => TLL.pages.articleView(c.params.lawId, c.params.slug), SK_PAGE);
    R.register('/sim', (c) => TLL.pages.simIndex(c.query), SK_CARDS(4, 'กำลังโหลดเหตุการณ์จำลอง'));
    R.register('/sim/:id', (c) => TLL.pages.simPlay(c.params.id), SK_PAGE);
    R.register('/quiz', (c) => TLL.pages.quizIndex(c.query));
    R.register('/quiz/review/:id', (c) => TLL.pages.quizReviewOne(c.params.id), SK_PAGE);
    R.register('/progress', () => TLL.pages.progress());
    R.register('/sources', (c) => TLL.pages.sources(c.query), SK_CARDS(5, 'กำลังโหลดรายการแหล่งอ้างอิง'));
    R.register('/coverage', () => TLL.pages.coverage());
    R.register('/search', (c) => TLL.pages.searchPage(c.query.q || ''), { skeleton: 'articleList', skeletonOpts: { count: 6 } });
    // ลิงก์สั้นแบบที่เอกสารอ้างอิงนิยมใช้: #/pc/288, #/ccc/420, #/pc/335-ทวิ
    R.register('/:law/:num', (c) => {
      const law = c.params.law, num = c.params.num;
      if (!TLL.registry.law(law)) { TLL.pages.home(); return; }
      const m = String(num).match(/^(\d+)(?:-(.+))?$/);
      const a = m ? TLL.registry.findArticle(law, parseInt(m[1], 10), m[2] ? decodeURIComponent(m[2]) : '') : null;
      if (a) TLL.router.replace('#/law/' + a.slug);
      else TLL.pages.lawView(law, c.query);
    });
    R.fallback((c) => { TLL.pages.home(); });
  }

  async function boot() {
    const bootEl = document.getElementById('boot');
    try {
      await TLL.store.init();
      await loadAll();
      TLL.registry.build();
      TLL.chrome.build();
      TLL.chrome.buildFooter();
      TLL.linkify.init();
      registerRoutes();
      TLL.router.start();
      if (bootEl) bootEl.remove();
      const errs = TLL.registry.issues.filter((i) => i.sev === 'error');
      if (errs.length) console.warn('[data] ปัญหาข้อมูลที่ตรวจพบ:', errs.length, errs.slice(0, 20));
    } catch (e) {
      console.error('[boot] ล้มเหลว', e);
      // ถ้าล้มเหลวก่อน chrome.build() โครงร่าง header จะยังค้างอยู่ — เก็บออกให้หมด
      // ไม่อย่างนั้นผู้ใช้จะเห็น header เทา ๆ ค้างเหนือข้อความ error
      document.querySelectorAll('[data-boot-sk]').forEach((el) => el.remove());
      if (bootEl) bootEl.innerHTML = '<div class="empty-state"><h3>เปิดแอปไม่สำเร็จ</h3><p class="small">' +
        String(e && e.message || e).replace(/</g, '&lt;') +
        '</p><p class="small muted">ถ้าเปิดจาก file:// แล้วมีปัญหา ให้รันเซิร์ฟเวอร์ท้องถิ่น: <code>python3 -m http.server</code> ในโฟลเดอร์โปรเจกต์</p></div>';
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
