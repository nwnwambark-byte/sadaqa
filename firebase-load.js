// يجيب محتوى الموقع من Firebase (اللي تعدّله من لوحة الإدارة) ويشغّل الصفحة بيه
// لو Firebase ما وصلش (نت مقطوع مثلًا)، الصفحة تشتغل بآخر نسخة محفوظة أو بالمحتوى الأصلي
const C = window.SADAQA || {};
const V = 'https://www.gstatic.com/firebasejs/10.12.2/';
const cached = () => { try { return JSON.parse(localStorage.getItem('sadaqa:content')); } catch (e) { return null; } };
const go = d => { if (window.__sadaqaStart) window.__sadaqaStart(d); };
let fs = null;
try {
  const [{ initializeApp }, F] = await Promise.all([
    import(V + 'firebase-app.js'), import(V + 'firebase-firestore.js')
  ]);
  const db = F.getFirestore(initializeApp(C.firebase));
  fs = { F, db };
  const snap = await F.getDoc(F.doc(db, 'site', 'content'));
  const data = snap.exists() ? snap.data() : null;
  if (data) { delete data.updatedAt; try { localStorage.setItem('sadaqa:content', JSON.stringify(data)); } catch (e) {} }
  go(data);
} catch (e) {
  go(cached());
}

/* ===== الشجرة المشتركة: استغفار كل الزوار في عداد واحد =====
   الضغطات تتجمع وتنبعت في مرة وحدة كل كم ثانية (باش نقعدوا في الحد المجاني) */
if (fs) {
  const { F, db } = fs;
  const ref = F.doc(db, 'stats', 'tree');
  const MAX = 200;          // أقصى زيادة في المرة الوحدة (نفس قواعد الأمان)
  let pending = 0, busy = false, server = null;
  const show = () => { if (server != null) { window.__treeShared = server + pending; window.__treeRender && window.__treeRender(); } };
  const read = async () => {
    try { const s = await F.getDoc(ref); server = s.exists() ? (+s.data().count || 0) : 0; show(); } catch (e) {}
  };
  const flush = async () => {
    if (busy || pending <= 0) return;
    busy = true;
    const n = Math.min(pending, MAX);
    try {
      await F.setDoc(ref, { count: F.increment(n) }, { merge: true });
      pending -= n; if (server != null) server += n;
    } catch (e) {}
    busy = false;
  };
  window.__treeAdd = k => { pending += k; if (server == null) return; };
  await read();
  setInterval(flush, 4000);
  setInterval(() => { if (!document.hidden) read(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else read(); });
  window.addEventListener('pagehide', flush);
}
