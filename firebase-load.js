// يجيب محتوى الموقع من Firebase (اللي تعدّله من لوحة الإدارة) ويشغّل الصفحة بيه
// لو Firebase ما وصلش (نت مقطوع مثلًا)، الصفحة تشتغل بآخر نسخة محفوظة أو بالمحتوى الأصلي
const C = window.SADAQA || {};
const V = 'https://www.gstatic.com/firebasejs/10.12.2/';
const cached = () => { try { return JSON.parse(localStorage.getItem('sadaqa:content')); } catch (e) { return null; } };
const go = d => { if (window.__sadaqaStart) window.__sadaqaStart(d); };
try {
  const [{ initializeApp }, { getFirestore, doc, getDoc }] = await Promise.all([
    import(V + 'firebase-app.js'), import(V + 'firebase-firestore.js')
  ]);
  const snap = await getDoc(doc(getFirestore(initializeApp(C.firebase)), 'site', 'content'));
  const data = snap.exists() ? snap.data() : null;
  if (data) { delete data.updatedAt; try { localStorage.setItem('sadaqa:content', JSON.stringify(data)); } catch (e) {} }
  go(data);
} catch (e) {
  go(cached());
}
