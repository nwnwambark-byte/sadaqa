// لوحة الإدارة: تعديل محتوى الموقع في Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const C = window.SADAQA || {};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));

const app = initializeApp(C.firebase);
const auth = getAuth(app);
const db = getFirestore(app);
const REF = doc(db, 'site', 'content');

const DEF = window.SADAQA_DEFAULTS ? window.SADAQA_DEFAULTS() : {};
const CATS = window.SADAQA_DCATS || [];
const catName = k => (CATS.find(c => c[0] === k) || [, k])[1];

let state = null;      // المحتوى اللي نعدّلو فيه
let dirty = false;
let tab = 'info';
let editing = null;    // { list, index } أو { list, index: -1 } لعنصر جديد
let filter = { q: '', c: 'all' };
let armed = null;      // زر حذف ينتظر التأكيد

/* ---------- الدخول ---------- */
const showLogin = () => { $('#v-login').hidden = false; $('#v-panel').hidden = true; $('#savebar').hidden = true; $('#logout').hidden = true; };
const loginErr = m => { $('#l-err').textContent = m; };
const authMsg = code => ({
  'auth/invalid-credential': 'الإيميل أو كلمة السر غلط.',
  'auth/wrong-password': 'كلمة السر غلط.',
  'auth/user-not-found': 'الإيميل هذا مش مسجّل.',
  'auth/invalid-email': 'اكتب إيميل صحيح.',
  'auth/too-many-requests': 'محاولات كثيرة. استنى شوية وجرب مرة ثانية.',
  'auth/network-request-failed': 'تأكد من الاتصال بالنت.'
}[code] || 'صار خطأ، جرب مرة ثانية.');

$('#login-form').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('#l-email').value.trim(), pass = $('#l-pass').value;
  if (!email || !pass) { loginErr('اكتب الإيميل وكلمة السر.'); return; }
  loginErr(''); $('#l-btn').disabled = true; $('#l-btn').textContent = 'جاري الدخول…';
  try { await signInWithEmailAndPassword(auth, email, pass); }
  catch (err) { loginErr(authMsg(err.code)); }
  $('#l-btn').disabled = false; $('#l-btn').textContent = 'دخول';
});
$('#l-email').addEventListener('input', () => loginErr(''));
$('#l-pass').addEventListener('input', () => loginErr(''));
$('#l-reset').addEventListener('click', async () => {
  const email = $('#l-email').value.trim();
  if (!email) { loginErr('اكتب إيميلك فوق، وبعدها اضغط «نسيت كلمة السر».'); return; }
  try { await sendPasswordResetEmail(auth, email); $('#l-err').innerHTML = '<span class="okmsg">بعتنالك رسالة على الإيميل فيها رابط تغيير كلمة السر.</span>'; }
  catch (err) { loginErr(authMsg(err.code)); }
});
$('#logout').addEventListener('click', async () => {
  if (dirty && !confirmLeave()) return;
  await signOut(auth);
});

onAuthStateChanged(auth, async user => {
  if (!user) { showLogin(); return; }
  if (C.adminUid && user.uid !== C.adminUid) {
    await signOut(auth); showLogin(); loginErr('الحساب هذا ما عندهش صلاحية على لوحة الإدارة.'); return;
  }
  $('#v-login').hidden = true; $('#v-panel').hidden = false; $('#savebar').hidden = false; $('#logout').hidden = false;
  await load();
});

/* ---------- التحميل والحفظ ---------- */
const merge = d => {
  const s = clone(DEF);
  if (!d) return s;
  ['name', 'duaLine', 'photo'].forEach(k => { if (typeof d[k] === 'string') s[k] = d[k]; });
  if (d.foundation) s.foundation = Object.assign(s.foundation || {}, d.foundation);
  if (d.sections) s.sections = Object.assign(s.sections || {}, d.sections);
  if (Array.isArray(d.duas)) s.duas = d.duas;
  if (d.azkar) ['morning', 'evening', 'sleep'].forEach(k => { if (Array.isArray(d.azkar[k])) s.azkar[k] = d.azkar[k]; });
  if (Array.isArray(d.wird)) s.wird = d.wird;
  if (Array.isArray(d.lines)) s.lines = d.lines;
  return s;
};
async function load() {
  $('#ad-body').innerHTML = '<p class="empty-l">جاري التحميل…</p>';
  try {
    const snap = await getDoc(REF);
    state = merge(snap.exists() ? snap.data() : null);
    $('#import-box').hidden = snap.exists();
    setDirty(false);
    render();
  } catch (err) {
    $('#ad-body').innerHTML = '<p class="err">ما قدرناش نجيبو المحتوى: ' + esc(err.code === 'permission-denied' ? 'قواعد الأمان في Firestore مش مضبوطة.' : 'تأكد من الاتصال بالنت.') + '</p>';
  }
}
$('#import-btn').addEventListener('click', () => {
  state = clone(DEF); $('#import-box').hidden = true; setDirty(true); render();
});
const setDirty = v => {
  dirty = v;
  $('#save-btn').disabled = !v;
  const st = $('#save-st'); st.textContent = v ? 'فيه تعديلات ما تحفظتش' : 'كل شي محفوظ'; st.classList.toggle('dirty', v);
};
const confirmLeave = () => window.confirm ? window.confirm('فيه تعديلات ما تحفظتش. تبي تطلع؟') : true;
window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
$('#save-btn').addEventListener('click', async () => {
  const b = $('#save-btn'); b.disabled = true; b.textContent = 'جاري الحفظ…';
  try {
    await setDoc(REF, Object.assign(clone(state), { updatedAt: serverTimestamp() }));
    setDirty(false); $('#save-st').textContent = 'تحفظ وانتشر على الموقع ✓';
  } catch (err) {
    $('#save-st').textContent = err.code === 'permission-denied' ? 'ما عندكش صلاحية الحفظ: راجع قواعد الأمان.' : 'ما تحفظش، تأكد من الاتصال وجرب مرة ثانية.';
    b.disabled = false;
  }
  b.textContent = 'حفظ ونشر';
});

/* ---------- الأقسام ---------- */
const LISTS = {
  duas: { title: 'أدعية للمتوفى', get: () => state.duas, set: v => { state.duas = v; }, fields: ['t', 'c', 'src', 'q'], one: 'دعاء' },
  morning: { title: 'أذكار الصباح', get: () => state.azkar.morning, set: v => { state.azkar.morning = v; }, fields: ['h', 't', 'n'], one: 'ذكر' },
  evening: { title: 'أذكار المساء', get: () => state.azkar.evening, set: v => { state.azkar.evening = v; }, fields: ['h', 't', 'n'], one: 'ذكر' },
  sleep: { title: 'أذكار النوم', get: () => state.azkar.sleep || (state.azkar.sleep = []), set: v => { state.azkar.sleep = v; }, fields: ['h', 't', 'n'], one: 'ذكر' },
  wird: { title: 'ورد اليوم', get: () => state.wird, set: v => { state.wird = v; }, fields: ['t', 'src', 'q'], one: 'ورد' },
  lines: { title: 'السطور تحت الاسم', get: () => state.lines, set: v => { state.lines = v; }, fields: ['t', 's', 'q'], one: 'سطر' }
};
const TABS = [['info', 'المعلومات'], ['sections', 'إظهار الأقسام'], ['duas', 'الأدعية'], ['morning', 'أذكار الصباح'], ['evening', 'أذكار المساء'], ['sleep', 'أذكار النوم'], ['wird', 'ورد اليوم'], ['lines', 'السطور']];
const SECS = [
  ['rot', 'السطور اللي تتبدل تحت الاسم', 'آيات وأدعية قصيرة تتبدل كل 7 ثواني'],
  ['tree', 'شجرة الاستغفار', 'الشجرة وزر «استغفر الله» في الأعلى'],
  ['wird', 'ورد اليوم', 'بطاقة الدعاء اليومي في الرئيسية'],
  ['hadith', 'الحديث', 'بطاقة حديث «إذا مات الإنسان…»'],
  ['foundation', 'مؤسسة باري الإنسانية', 'البطاقة في الرئيسية والرابط في الأسفل'],
  ['prayer', 'مواعيد الصلاة', 'مواعيد الصلاة حسب مكان الزائر وزر «ذكّرني»'],
  ['friday', 'شريط يوم الجمعة', 'سورة الكهف والصلاة على النبي ﷺ يوم الجمعة'],
  ['audio', 'صوت القرآن', 'أزرار الاستماع بصوت القارئ']
];

function render() {
  const cnt = k => LISTS[k] ? LISTS[k].get().length : 0;
  $('#ad-tabs').innerHTML = TABS.map(([k, l]) => '<button type="button" data-tab="' + k + '" aria-pressed="' + (k === tab) + '">' + l + (LISTS[k] ? ' <small>' + cnt(k) + '</small>' : '') + '</button>').join('');
  const body = $('#ad-body');
  if (tab === 'info') body.innerHTML = infoHTML();
  else if (tab === 'sections') body.innerHTML = SECS.map(([k, l, d]) => '<label class="tog"><span><b>' + l + '</b><span>' + d + '</span></span><span class="sw"><input type="checkbox" data-sec="' + k + '"' + (state.sections[k] !== false ? ' checked' : '') + ' aria-label="' + l + '"><i></i></span></label>').join('');
  else body.innerHTML = listHTML(tab);
}

const infoHTML = () => {
  const f = state.foundation || {};
  return '<div class="panel">'
    + '<div class="field"><label for="f-name">اسم المرحوم</label><input id="f-name" data-k="name" value="' + esc(state.name) + '"></div>'
    + '<div class="field"><label for="f-dua">الدعاء تحت الاسم</label><input id="f-dua" data-k="duaLine" value="' + esc(state.duaLine) + '" placeholder="اللهم اغفر له وارحمه"><small>لو تخليه فاضي، يطلع «اللهم اغفر له وارحمه».</small></div>'
    + '<div class="field"><label>صورة المرحوم</label><div class="ph">' + (state.photo ? '<img src="' + esc(state.photo) + '" alt="">' : '<span class="noimg">بدون صورة</span>')
    + '<label class="btn" for="f-photo">اختار صورة</label><input id="f-photo" type="file" accept="image/*" hidden>'
    + (state.photo ? '<button class="btn" type="button" id="f-photo-rm">شيل الصورة</button>' : '') + '</div><small>الصورة تتصغر بروحها باش الموقع يقعد خفيف.</small></div>'
    + '<h3 style="margin-top:22px">مؤسسة باري الإنسانية</h3>'
    + '<div class="row2"><div class="field"><label for="f-fn">الاسم</label><input id="f-fn" data-f="name" value="' + esc(f.name) + '"></div>'
    + '<div class="field"><label for="f-fu">رابط الصفحة</label><input id="f-fu" data-f="url" dir="ltr" value="' + esc(f.url) + '"></div></div>'
    + '<div class="field"><label for="f-fl">السطر التعريفي</label><input id="f-fl" data-f="line" value="' + esc(f.line) + '"></div>'
    + '</div>';
};

const ICON = {
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeoff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.3 2 12 2 12s3.5 7 10 7c1.6 0 3-.4 4.3-1"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>'
};

const editorHTML = (k, item, i) => {
  const L = LISTS[k], fl = L.fields, v = item || {};
  let h = '<div class="editor" id="editor"><h3>' + (i < 0 ? 'إضافة ' + L.one + ' جديد' : 'تعديل ال' + L.one) + '</h3>';
  if (fl.includes('h')) h += '<div class="field"><label for="e-h">العنوان (اختياري)</label><input id="e-h" value="' + esc(v.h) + '" placeholder="مثلًا: آية الكرسي"></div>';
  h += '<div class="field"><label for="e-t">النص</label><textarea id="e-t">' + esc(v.t) + '</textarea></div>';
  h += '<div class="row2">';
  if (fl.includes('c')) h += '<div class="field"><label for="e-c">القسم</label><select id="e-c">' + CATS.map(([ck, cl]) => '<option value="' + ck + '"' + (ck === (v.c || 'maghfira') ? ' selected' : '') + '>' + cl + '</option>').join('') + '</select></div>';
  if (fl.includes('src')) h += '<div class="field"><label for="e-src">المصدر (اختياري)</label><input id="e-src" value="' + esc(v.src) + '" placeholder="مثلًا: رواه مسلم"></div>';
  if (fl.includes('s')) h += '<div class="field"><label for="e-s">المصدر (اختياري)</label><input id="e-s" value="' + esc(v.s) + '" placeholder="مثلًا: سورة الزمر: ٥٣"></div>';
  if (fl.includes('n')) h += '<div class="field"><label for="e-n">عدد التكرار</label><input id="e-n" type="number" min="1" max="1000" value="' + esc(v.n || 1) + '"></div>';
  h += '</div>';
  if (fl.includes('q')) h += '<label class="chk"><input type="checkbox" id="e-q"' + (v.q ? ' checked' : '') + '> نص من القرآن (يطلع بخط المصحف)</label>';
  h += '<p class="err" id="e-err" role="alert"></p><div class="ed-btns"><button class="btn pri" type="button" id="e-ok">' + (i < 0 ? 'إضافة' : 'حفظ التعديل') + '</button><button class="btn" type="button" id="e-cancel">إلغاء</button></div></div>';
  return h;
};

const listHTML = k => {
  const L = LISTS[k], arr = L.get();
  let h = '<div class="ltools"><button class="btn pri" type="button" id="add-btn">+ إضافة ' + L.one + '</button>';
  if (k === 'duas') h += '<input type="search" id="q" placeholder="ابحث في الأدعية" value="' + esc(filter.q) + '" aria-label="ابحث في الأدعية"><select id="cf" aria-label="القسم"><option value="all">كل الأقسام</option>' + CATS.map(([ck, cl]) => '<option value="' + ck + '"' + (filter.c === ck ? ' selected' : '') + '>' + cl + '</option>').join('') + '</select>';
  h += '</div>';
  if (editing && editing.list === k && editing.index < 0) h += editorHTML(k, null, -1);
  const shown = arr.map((it, i) => [it, i]).filter(([it]) => k !== 'duas' || ((filter.c === 'all' || it.c === filter.c) && (!filter.q || (it.t || '').includes(filter.q))));
  if (!shown.length) h += '<p class="empty-l">ما فيش عناصر هني.</p>';
  h += '<div class="items">' + shown.map(([it, i]) => {
    if (editing && editing.list === k && editing.index === i) return editorHTML(k, it, i);
    const meta = [];
    if (it.hidden) meta.push('<span class="chipm h">مخفي</span>');
    if (it.h) meta.push('<span class="chipm">' + esc(it.h) + '</span>');
    if (k === 'duas') meta.push('<span class="chipm">' + esc(catName(it.c)) + '</span>');
    if (it.n) meta.push('<span class="chipm">× ' + esc(it.n) + '</span>');
    if (it.src || it.s) meta.push('<span class="chipm">' + esc(it.src || it.s) + '</span>');
    return '<div class="it' + (it.hidden ? ' hid' : '') + '"><span class="no">' + (i + 1) + '</span><div><div class="tx">' + esc(it.t) + '</div><div class="mt">' + meta.join('') + '</div></div>'
      + '<div class="acts-i">'
      + '<button class="ib" type="button" data-act="up" data-i="' + i + '" aria-label="لفوق" title="لفوق"' + (i === 0 ? ' disabled' : '') + '>' + ICON.up + '</button>'
      + '<button class="ib" type="button" data-act="down" data-i="' + i + '" aria-label="لتحت" title="لتحت"' + (i === arr.length - 1 ? ' disabled' : '') + '>' + ICON.down + '</button>'
      + '<button class="ib" type="button" data-act="hide" data-i="' + i + '" aria-label="' + (it.hidden ? 'إظهار' : 'إخفاء') + '" title="' + (it.hidden ? 'إظهار' : 'إخفاء') + '">' + (it.hidden ? ICON.eyeoff : ICON.eye) + '</button>'
      + '<button class="ib" type="button" data-act="edit" data-i="' + i + '" aria-label="تعديل" title="تعديل">' + ICON.edit + '</button>'
      + '<button class="ib del" type="button" data-act="del" data-i="' + i + '" aria-label="حذف" title="حذف">' + ICON.del + '</button>'
      + '</div></div>';
  }).join('') + '</div>';
  return h;
};

/* ---------- الأحداث ---------- */
$('#ad-tabs').addEventListener('click', e => {
  const b = e.target.closest('[data-tab]'); if (!b) return;
  tab = b.dataset.tab; editing = null; armed = null; render();
});
const body = $('#ad-body');
body.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.k) { state[t.dataset.k] = t.value; setDirty(true); }
  if (t.dataset.f) { state.foundation = state.foundation || {}; state.foundation[t.dataset.f] = t.value; setDirty(true); }
  if (t.id === 'q') { filter.q = t.value.trim(); const pos = t.selectionStart; render(); const q = $('#q'); q.focus(); q.setSelectionRange(pos, pos); }
});
body.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.sec) { state.sections[t.dataset.sec] = t.checked; setDirty(true); }
  if (t.id === 'cf') { filter.c = t.value; render(); }
  if (t.id === 'f-photo' && t.files && t.files[0]) shrinkPhoto(t.files[0]);
});
body.addEventListener('click', e => {
  if (e.target.closest('#f-photo-rm')) { state.photo = ''; setDirty(true); render(); return; }
  if (e.target.closest('#add-btn')) { editing = { list: tab, index: -1 }; render(); const ta = $('#e-t'); if (ta) ta.focus(); return; }
  if (e.target.closest('#e-cancel')) { editing = null; render(); return; }
  if (e.target.closest('#e-ok')) { saveEditor(); return; }
  const b = e.target.closest('[data-act]'); if (!b || !LISTS[tab]) return;
  const L = LISTS[tab], arr = L.get(), i = +b.dataset.i, act = b.dataset.act;
  if (act !== 'del' && armed) { armed = null; }
  if (act === 'up' && i > 0) { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; }
  else if (act === 'down' && i < arr.length - 1) { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; }
  else if (act === 'hide') { arr[i].hidden = !arr[i].hidden; }
  else if (act === 'edit') { editing = { list: tab, index: i }; render(); return; }
  else if (act === 'del') {
    if (armed !== i) { armed = i; b.classList.add('arm'); b.textContent = 'تأكيد الحذف'; return; }
    arr.splice(i, 1); armed = null;
  } else return;
  setDirty(true); render();
});

function saveEditor() {
  const L = LISTS[editing.list], fl = L.fields;
  const t = ($('#e-t').value || '').trim();
  if (!t) { $('#e-err').textContent = 'اكتب النص أول.'; $('#e-t').focus(); return; }
  const item = editing.index >= 0 ? L.get()[editing.index] : { hidden: false };
  item.t = t;
  if (fl.includes('h')) item.h = $('#e-h').value.trim();
  if (fl.includes('c')) item.c = $('#e-c').value;
  if (fl.includes('src')) item.src = $('#e-src').value.trim();
  if (fl.includes('s')) item.s = $('#e-s').value.trim();
  if (fl.includes('n')) { const n = parseInt($('#e-n').value, 10); if (!(n >= 1)) { $('#e-err').textContent = 'عدد التكرار لازم يكون 1 أو أكثر.'; return; } item.n = n; }
  if (fl.includes('q')) item.q = $('#e-q').checked;
  if (editing.index < 0) L.get().unshift(item);
  editing = null; setDirty(true); render();
}

function shrinkPhoto(file) {
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const max = 420, k = Math.min(1, max / Math.max(img.width, img.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    state.photo = cv.toDataURL('image/jpeg', 0.82); URL.revokeObjectURL(url);
    setDirty(true); render();
  };
  img.onerror = () => { URL.revokeObjectURL(url); alertMsg('ما قدرناش نقراو الصورة، جرب صورة ثانية.'); };
  img.src = url;
}
const alertMsg = m => { $('#save-st').textContent = m; };
