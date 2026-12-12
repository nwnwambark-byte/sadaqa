{
const C = window.SADAQA || {};
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const g = (m, f) => C.gender === 'f' ? f : m;
const Q = k => (window.QURAN_DUAS || {})[k] || ''; // آيات الأدعية من ملف quran-data.js
const arNum = n => Number(n).toLocaleString('ar-EG'); // أرقام الآيات
const hour = new Date().getHours();
const isDay = hour >= 4 && hour < 15;
const isSleep = hour >= 21 || hour < 2; // وقت أذكار النوم // من الفجر للعصر تقريبًا (يحدد أذكار الصباح أو المساء)

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

/* ===== لون الصفحة: داكن أو فاتح ===== */
// لو الزائر اختار لون يتحفظ، ولو ما اختارش يتبع الوقت
const root = document.documentElement;
let saved = null;
try { saved = localStorage.getItem('sadaqa:sky'); } catch (e) {}
root.dataset.sky = (saved === 'day' || saved === 'night') ? saved : (isDay ? 'day' : 'night');
const modeBtn = document.getElementById('mode');
const labelMode = () => {
  if (!modeBtn) return;
  const dark = root.dataset.sky === 'night';
  modeBtn.setAttribute('aria-label', dark ? 'التحويل للون الفاتح' : 'التحويل للون الداكن');
  modeBtn.title = dark ? 'فاتح' : 'داكن';
};
if (modeBtn) modeBtn.addEventListener('click', () => {
  root.dataset.sky = root.dataset.sky === 'night' ? 'day' : 'night';
  try { localStorage.setItem('sadaqa:sky', root.dataset.sky); } catch (e) {}
  labelMode();
});
labelMode();
const today = (() => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); })();
const key = k => 'sadaqa:' + (C.slug || 'page') + ':' + k;
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

// مؤسسة باري الإنسانية واسم المتوفى (من config.js أو من لوحة الإدارة)
const applyBasics = () => {
  const F = C.foundation;
  if (F) {
    ['found', 'found-foot'].forEach(id => { const el = document.getElementById(id); if (el && F.url) el.href = F.url; });
    const fn = document.getElementById('found-name'); if (fn && F.name) fn.textContent = F.name;
    const fl = document.getElementById('found-line'); if (fl && F.line) fl.textContent = F.line;
  }
  $$('[data-name]').forEach(el => { el.textContent = C.name || ''; });
};

/* ================= الأذكار ================= */
const kursi = 'أعوذ بالله من الشيطان الرجيم. اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ';
const quls = [
  { h: 'سورة الإخلاص', t: 'بسم الله الرحمن الرحيم. قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ', n: 3 },
  { h: 'سورة الفلق', t: 'بسم الله الرحمن الرحيم. قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ', n: 3 },
  { h: 'سورة الناس', t: 'بسم الله الرحمن الرحيم. قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ', n: 3 }
];
const common = [
  { t: 'اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك عليّ، وأبوء بذنبي فاغفر لي، فإنه لا يغفر الذنوب إلا أنت', n: 1, h: 'سيد الاستغفار' },
  { t: 'بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم', n: 3 },
  { t: 'رضيت بالله ربًا، وبالإسلام دينًا، وبمحمد صلى الله عليه وسلم نبيًا', n: 3 },
  { t: 'حسبي الله لا إله إلا هو، عليه توكلت وهو رب العرش العظيم', n: 7 }
];
let AZKAR = {
  morning: [
    { h: 'آية الكرسي', t: kursi, n: 1 }, ...quls,
    { t: 'أصبحنا وأصبح الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير، رب أسألك خير ما في هذا اليوم وخير ما بعده، وأعوذ بك من شر ما في هذا اليوم وشر ما بعده، رب أعوذ بك من الكسل وسوء الكبر، رب أعوذ بك من عذاب في النار وعذاب في القبر', n: 1 },
    { t: 'اللهم بك أصبحنا، وبك أمسينا، وبك نحيا، وبك نموت، وإليك النشور', n: 1 },
    ...common,
    { t: 'سبحان الله وبحمده', n: 100 }
  ],
  evening: [
    { h: 'آية الكرسي', t: kursi, n: 1 }, ...quls,
    { t: 'أمسينا وأمسى الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير، رب أسألك خير ما في هذه الليلة وخير ما بعدها، وأعوذ بك من شر ما في هذه الليلة وشر ما بعدها، رب أعوذ بك من الكسل وسوء الكبر، رب أعوذ بك من عذاب في النار وعذاب في القبر', n: 1 },
    { t: 'اللهم بك أمسينا، وبك أصبحنا، وبك نحيا، وبك نموت، وإليك المصير', n: 1 },
    ...common,
    { t: 'أعوذ بكلمات الله التامات من شر ما خلق', n: 3 },
    { t: 'سبحان الله وبحمده', n: 100 }
  ],
  sleep: [
    { h: 'آية الكرسي', t: kursi, n: 1 },
    ...quls.map(z => Object.assign({}, z, { n: 3 })),
    { h: 'آخر آيتين من سورة البقرة', t: "أعوذ بالله من الشيطان الرجيم. ءَامَنَ ٱلرَّسُولُ بِمَآ أُنزِلَ إِلَيۡهِ مِن رَّبِّهِۦ وَٱلۡمُؤۡمِنُونَۚ كُلٌّ ءَامَنَ بِٱللَّهِ وَمَلَـٰٓئِكَتِهِۦ وَكُتُبِهِۦ وَرُسُلِهِۦ لَا نُفَرِّقُ بَيۡنَ أَحَدٖ مِّن رُّسُلِهِۦۚ وَقَالُواْ سَمِعۡنَا وَأَطَعۡنَاۖ غُفۡرَانَكَ رَبَّنَا وَإِلَيۡكَ ٱلۡمَصِيرُ ۝ لَا يُكَلِّفُ ٱللَّهُ نَفۡسًا إِلَّا وُسۡعَهَاۚ لَهَا مَا كَسَبَتۡ وَعَلَيۡهَا مَا ٱكۡتَسَبَتۡۗ رَبَّنَا لَا تُؤَاخِذۡنَآ إِن نَّسِينَآ أَوۡ أَخۡطَأۡنَاۚ رَبَّنَا وَلَا تَحۡمِلۡ عَلَيۡنَآ إِصۡرٗا كَمَا حَمَلۡتَهُۥ عَلَى ٱلَّذِينَ مِن قَبۡلِنَاۚ رَبَّنَا وَلَا تُحَمِّلۡنَا مَا لَا طَاقَةَ لَنَا بِهِۦۖ وَٱعۡفُ عَنَّا وَٱغۡفِرۡ لَنَا وَٱرۡحَمۡنَآۚ أَنتَ مَوۡلَىٰنَا فَٱنصُرۡنَا عَلَى ٱلۡقَوۡمِ ٱلۡكَٰفِرِينَ", n: 1 },
    { h: 'سورة الملك', t: "تَبَٰرَكَ ٱلَّذِي بِيَدِهِ ٱلۡمُلۡكُ وَهُوَ عَلَىٰ كُلِّ شَيۡءٖ قَدِيرٌ … يُستحب قراءتها كاملة كل ليلة قبل النوم، من قسم القرآن.", n: 1 },
    { t: 'باسمك ربي وضعت جنبي، وبك أرفعه، فإن أمسكت نفسي فارحمها، وإن أرسلتها فاحفظها بما تحفظ به عبادك الصالحين', n: 1 },
    { t: 'اللهم إنك خلقت نفسي وأنت توفاها، لك مماتها ومحياها، إن أحييتها فاحفظها، وإن أمتها فاغفر لها، اللهم إني أسألك العافية', n: 1 },
    { t: 'اللهم قني عذابك يوم تبعث عبادك', n: 3 },
    { t: 'باسمك اللهم أموت وأحيا', n: 1 },
    { t: 'اللهم أسلمت نفسي إليك، وفوضت أمري إليك، ووجهت وجهي إليك، وألجأت ظهري إليك، رغبة ورهبة إليك، لا ملجأ ولا منجا منك إلا إليك، آمنت بكتابك الذي أنزلت، وبنبيك الذي أرسلت', n: 1 },
    { t: 'الحمد لله الذي أطعمنا وسقانا، وكفانا وآوانا، فكم ممن لا كافي له ولا مؤوي', n: 1 },
    { t: 'سبحان الله', n: 33 },
    { t: 'الحمد لله', n: 33 },
    { t: 'الله أكبر', n: 34 }
  ]
};
/* أدعية للمتوفى، مقسّمة: maghfira المغفرة والرحمة، qabr القبر، qiyama يوم القيامة، janna الجنة، quran من القرآن */
const DCATS = [['all', 'الكل'], ['maghfira', 'المغفرة والرحمة'], ['qabr', 'القبر'], ['qiyama', 'يوم القيامة'], ['janna', 'الجنة'], ['quran', 'من القرآن'], ['ahl', 'لأهله ومحبيه']];
const DICON = {
  maghfira: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/></svg>',
  qabr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M7 21V10a5 5 0 0 1 10 0v11zM4 21h16"/></svg>',
  qiyama: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v18M5 7h14M7 7l-3 7h6zM17 7l-3 7h6z"/></svg>',
  janna: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 21v-7M12 14c-4 0-6-3-6-6 3 0 6 2 6 6zM12 14c4 0 6-3 6-6-3 0-6 2-6 6z"/></svg>',
  ahl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.5c3 0 5.5 2 5.5 5"/></svg>',
  quran: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14"/></svg>'
};
let DUAS = [
  { c: 'maghfira', src: 'رواه مسلم', t: g('اللهم اغفر له وارحمه، وعافه واعف عنه، وأكرم نزله، ووسّع مدخله، واغسله بالماء والثلج والبرد، ونقّه من الخطايا كما نقّيت الثوب الأبيض من الدنس، وأبدله دارًا خيرًا من داره، وأهلًا خيرًا من أهله، وأدخله الجنة، وأعذه من عذاب القبر ومن عذاب النار',
    'اللهم اغفر لها وارحمها، وعافها واعف عنها، وأكرم نزلها، ووسّع مدخلها، واغسلها بالماء والثلج والبرد، ونقّها من الخطايا كما نقّيت الثوب الأبيض من الدنس، وأبدلها دارًا خيرًا من دارها، وأهلًا خيرًا من أهلها، وأدخلها الجنة، وأعذها من عذاب القبر ومن عذاب النار') },
  { c: 'maghfira', src: 'رواه مسلم', t: g('اللهم اغفر له، وارفع درجته في المهديين، واخلفه في عقبه في الغابرين، واغفر لنا وله يا رب العالمين، وافسح له في قبره، ونوّر له فيه',
    'اللهم اغفر لها، وارفع درجتها في المهديين، واخلفها في عقبها في الغابرين، واغفر لنا ولها يا رب العالمين، وافسح لها في قبرها، ونوّر لها فيه') },
  { c: 'maghfira', src: 'رواه أبو داود والترمذي', t: g('اللهم اغفر لحيّنا وميّتنا، وشاهدنا وغائبنا، وصغيرنا وكبيرنا، وذكرنا وأنثانا، اللهم من أحييته منا فأحيه على الإسلام، ومن توفيته منا فتوفه على الإيمان، اللهم لا تحرمنا أجره، ولا تضلّنا بعده',
    'اللهم اغفر لحيّنا وميّتنا، وشاهدنا وغائبنا، وصغيرنا وكبيرنا، وذكرنا وأنثانا، اللهم من أحييته منا فأحيه على الإسلام، ومن توفيته منا فتوفه على الإيمان، اللهم لا تحرمنا أجرها، ولا تضلّنا بعدها') },
  { c: 'maghfira', src: 'رواه الحاكم', t: g('اللهم عبدك وابن أمتك احتاج إلى رحمتك، وأنت غني عن عذابه، إن كان محسنًا فزد في حسناته، وإن كان مسيئًا فتجاوز عنه',
    'اللهم أمتك وبنت أمتك احتاجت إلى رحمتك، وأنت غني عن عذابها، إن كانت محسنة فزد في حسناتها، وإن كانت مسيئة فتجاوز عنها') },
  { c: 'maghfira', t: g('اللهم اجزه عن الإحسان إحسانًا، وعن الإساءة عفوًا وغفرانًا', 'اللهم اجزها عن الإحسان إحسانًا، وعن الإساءة عفوًا وغفرانًا') },
  { c: 'maghfira', t: g('اللهم إنه نزل بك وأنت خير منزول به، وأصبح فقيرًا إلى رحمتك وأنت غني عن عذابه', 'اللهم إنها نزلت بك وأنت خير منزول به، وأصبحت فقيرة إلى رحمتك وأنت غني عن عذابها') },
  { c: 'maghfira', t: g('اللهم اغفر له ذنوبه كلها، دقّها وجلّها، أولها وآخرها، علانيتها وسرّها', 'اللهم اغفر لها ذنوبها كلها، دقّها وجلّها، أولها وآخرها، علانيتها وسرّها') },
  { c: 'maghfira', t: g('اللهم اجعل ما أصابه من مرض أو ألم كفّارة لذنوبه، ورفعة لدرجاته', 'اللهم اجعل ما أصابها من مرض أو ألم كفّارة لذنوبها، ورفعة لدرجاتها') },
  { c: 'qabr', src: 'رواه أبو داود', t: g('اللهم إنه في ذمتك وحبل جوارك، فقِه من فتنة القبر وعذاب النار، وأنت أهل الوفاء والحق، فاغفر له وارحمه، إنك أنت الغفور الرحيم',
    'اللهم إنها في ذمتك وحبل جوارك، فقِها من فتنة القبر وعذاب النار، وأنت أهل الوفاء والحق، فاغفر لها وارحمها، إنك أنت الغفور الرحيم') },
  { c: 'qabr', t: g('اللهم اجعل قبره روضة من رياض الجنة، ولا تجعله حفرة من حفر النار', 'اللهم اجعل قبرها روضة من رياض الجنة، ولا تجعله حفرة من حفر النار') },
  { c: 'qabr', t: g('اللهم ثبّته عند السؤال', 'اللهم ثبّتها عند السؤال') },
  { c: 'qabr', t: g('اللهم آنس وحشته، وارحم غربته، ونوّر له في قبره', 'اللهم آنس وحشتها، وارحم غربتها، ونوّر لها في قبرها') },
  { c: 'qabr', t: g('اللهم افسح له في قبره مدّ بصره، وافرش قبره من فراش الجنة', 'اللهم افسح لها في قبرها مدّ بصرها، وافرش قبرها من فراش الجنة') },
  { c: 'qabr', t: g('اللهم جافِ الأرض عن جنبيه، وافتح أبواب السماء لروحه، وتقبّله منك بقبول حسن', 'اللهم جافِ الأرض عن جنبيها، وافتح أبواب السماء لروحها، وتقبّلها منك بقبول حسن') },
  { c: 'qabr', t: g('اللهم أعذه من عذاب القبر وفتنته، ومن عذاب النار', 'اللهم أعذها من عذاب القبر وفتنته، ومن عذاب النار') },
  { c: 'qiyama', t: g('اللهم اجعله في بطن القبر مطمئنًا، وعند قيام الأشهاد آمنًا، وبجود رضوانك واثقًا', 'اللهم اجعلها في بطن القبر مطمئنة، وعند قيام الأشهاد آمنة، وبجود رضوانك واثقة') },
  { c: 'qiyama', t: g('اللهم يمّن كتابه، ويسّر حسابه، وثقّل بالحسنات ميزانه، وثبّت على الصراط أقدامه', 'اللهم يمّن كتابها، ويسّر حسابها، وثقّل بالحسنات ميزانها، وثبّت على الصراط أقدامها') },
  { c: 'qiyama', t: g('اللهم اجعل عن يمينه نورًا، وعن شماله نورًا، ومن أمامه نورًا، ومن فوقه نورًا، حتى تبعثه آمنًا مطمئنًا في نور من نورك', 'اللهم اجعل عن يمينها نورًا، وعن شمالها نورًا، ومن أمامها نورًا، ومن فوقها نورًا، حتى تبعثها آمنة مطمئنة في نور من نورك') },
  { c: 'qiyama', t: g('اللهم أظلّه تحت ظل عرشك يوم لا ظل إلا ظلك', 'اللهم أظلّها تحت ظل عرشك يوم لا ظل إلا ظلك') },
  { c: 'qiyama', t: g('اللهم اسقه من حوض نبيك محمد ﷺ شربة هنيئة لا يظمأ بعدها أبدًا', 'اللهم اسقها من حوض نبيك محمد ﷺ شربة هنيئة لا تظمأ بعدها أبدًا') },
  { c: 'qiyama', t: g('اللهم آمنه يوم الفزع الأكبر، واجعله من أصحاب اليمين', 'اللهم آمنها يوم الفزع الأكبر، واجعلها من أصحاب اليمين') },
  { c: 'janna', t: g('اللهم اجمعنا به في الفردوس الأعلى من الجنة', 'اللهم اجمعنا بها في الفردوس الأعلى من الجنة') },
  { c: 'janna', t: g('اللهم انقله من ضيق اللحود إلى جنات الخلود، في سدر مخضود، وطلح منضود، وظل ممدود، وماء مسكوب', 'اللهم انقلها من ضيق اللحود إلى جنات الخلود، في سدر مخضود، وطلح منضود، وظل ممدود، وماء مسكوب') },
  { c: 'janna', t: g('اللهم اجعله من الذين يُقال لهم: كلوا واشربوا هنيئًا بما أسلفتم في الأيام الخالية', 'اللهم اجعلها من الذين يُقال لهم: كلوا واشربوا هنيئًا بما أسلفتم في الأيام الخالية') },
  { c: 'janna', t: g('اللهم ارزقه الفردوس الأعلى بغير حساب ولا سابقة عذاب', 'اللهم ارزقها الفردوس الأعلى بغير حساب ولا سابقة عذاب') },
  { c: 'janna', t: g('اللهم اجعل الجنة مستقرّه، وأبدله بالدنيا نعيمًا لا يزول', 'اللهم اجعل الجنة مستقرّها، وأبدلها بالدنيا نعيمًا لا يزول') },
  { c: 'janna', t: g('اللهم اجعله من ورثة جنة النعيم', 'اللهم اجعلها من ورثة جنة النعيم') },
  { c: 'quran', q: 1, src: 'سورة الحشر: ١٠', t: Q('59:10') },
  { c: 'quran', q: 1, src: 'سورة إبراهيم: ٤١', t: Q('14:41') },
  { c: 'quran', q: 1, src: 'سورة نوح: ٢٨', t: Q('71:28') },
  { c: 'quran', q: 1, src: 'سورة الإسراء: ٢٤', t: Q('17:24') },
  { c: 'quran', q: 1, src: 'سورة غافر: ٧', t: Q('40:7') },
  { c: 'quran', q: 1, src: 'سورة آل عمران: ١٩٣', t: Q('3:193') },
  /* أدعية عامة صحيحة المعنى، غير منسوبة لحديث */
  { c: 'maghfira', t: "اللهم اغفر له مغفرة لا تغادر ذنبًا، وارحمه رحمة تغنيه عن رحمة من سواك" },
  { c: 'maghfira', t: "اللهم إن كان محسنًا فزد في إحسانه، وإن كان مقصّرًا فتجاوز عن تقصيره" },
  { c: 'maghfira', t: "اللهم تجاوز عن سيئاته، وضاعف حسناته، وارفع درجاته" },
  { c: 'maghfira', t: "اللهم ارحمه فوق الأرض، وارحمه تحت الأرض، وارحمه يوم العرض عليك" },
  { c: 'maghfira', t: "اللهم بدّل سيئاته حسنات، واجعله من عبادك المقربين" },
  { c: 'maghfira', t: "اللهم اغفر له ما قدّم وما أخّر، وما أسرّ وما أعلن، وما أنت أعلم به منه" },
  { c: 'maghfira', t: "اللهم اجعل كل ذكر وتسبيح في هذه الصفحة نورًا في صحيفته، وثقلًا في ميزانه" },
  { c: 'maghfira', t: "اللهم اكتب له أجر كل من دعا له، وكل من قرأ القرآن وأهدى ثوابه إليه" },
  { c: 'maghfira', t: "اللهم عامله بما أنت أهله، ولا تعامله بما هو أهله" },
  { c: 'maghfira', t: "اللهم إنه كان يشهد أن لا إله إلا أنت وأن محمدًا عبدك ورسولك، فاغفر له وارحمه" },
  { c: 'maghfira', t: "اللهم انقله من دار الفناء إلى دار البقاء، في رحمتك ورضوانك" },
  { c: 'maghfira', t: "اللهم اجعل ما قدّمه من خير شاهدًا له لا عليه" },
  { c: 'maghfira', t: "اللهم اغفر له ولوالديه، ولجميع المسلمين والمسلمات، الأحياء منهم والأموات" },
  { c: 'maghfira', t: "اللهم اجعل الصدقة الجارية عنه نورًا له في قبره، وظلًا له يوم القيامة" },
  { c: 'maghfira', t: "اللهم ارحمه رحمة واسعة، واغفر له مغفرة جامعة" },
  { c: 'maghfira', t: "اللهم تقبّل منه أحسن ما عمل، وتجاوز عن سيئاته، واجعله في أصحاب الجنة" },
  { c: 'maghfira', t: "اللهم امحُ عنه خطاياه كما يمحو النور الظلام" },
  { c: 'maghfira', t: "اللهم اغفر له في الأولين والآخرين، وارحمه يا أرحم الراحمين" },
  { c: 'qabr', t: "اللهم اجعل قبره نورًا من فوقه، ونورًا من تحته، ونورًا عن يمينه، ونورًا عن شماله" },
  { c: 'qabr', t: "اللهم املأ قبره بالرضا والنور، والفسحة والسرور" },
  { c: 'qabr', t: "اللهم آنسه في وحدته، وفي وحشته، وفي غربته" },
  { c: 'qabr', t: "اللهم لقّنه حجته عند السؤال، وثبّته بالقول الثابت" },
  { c: 'qabr', t: "اللهم اجعل قبره روضة، ولا تجعله حفرة، وافتح له فيه بابًا إلى الجنة" },
  { c: 'qabr', t: "اللهم أرِه مقعده من الجنة، واجعله به مسرورًا" },
  { c: 'qabr', t: "اللهم ارزقه في قبره من نعيم الجنة، وأته من روحها وريحانها" },
  { c: 'qabr', t: "اللهم اجعل القرآن أنيسه في قبره، ونورًا له يوم حشره" },
  { c: 'qabr', t: "اللهم قِه ضمّة القبر وعذابه، وأعذه من وحشته وظلمته" },
  { c: 'qabr', t: "اللهم اجعل قبره مكان راحة وطمأنينة إلى يوم يُبعثون" },
  { c: 'qabr', t: "اللهم أنزل على قبره الضياء والنور، والفسحة والسرور" },
  { c: 'qabr', t: "اللهم أبدله بوحشة القبر أنسًا، وبضيقه سعة" },
  { c: 'qabr', t: "اللهم نوّر عليه قبره، ووسّع عليه مدخله" },
  { c: 'qabr', t: "اللهم اجعل عمله الصالح أنيسًا له في قبره" },
  { c: 'qiyama', t: "اللهم ثبّت قدميه على الصراط يوم تزلّ الأقدام" },
  { c: 'qiyama', t: "اللهم بيّض وجهه يوم تبيضّ وجوه وتسودّ وجوه" },
  { c: 'qiyama', t: "اللهم آته كتابه بيمينه، وحاسبه حسابًا يسيرًا" },
  { c: 'qiyama', t: "اللهم اجعله ممن ينقلبون إلى أهلهم في الجنة مسرورين" },
  { c: 'qiyama', t: "اللهم أمّنه من فزع ذلك اليوم، واجعل لقاءه بك لقاء رضا" },
  { c: 'qiyama', t: "اللهم ثقّل موازينه، وحقّق إيمانه، وارفع درجته" },
  { c: 'qiyama', t: "اللهم شفّع فيه نبيك محمدًا ﷺ، واحشره في زمرته" },
  { c: 'qiyama', t: "اللهم اجعله ممن يأتون يوم القيامة غُرًّا محجّلين من آثار الوضوء" },
  { c: 'qiyama', t: "اللهم يسّر عليه الحساب، وأجره من هول المطّلع" },
  { c: 'qiyama', t: "اللهم لا تخزه يوم يُبعثون، يوم لا ينفع مال ولا بنون" },
  { c: 'qiyama', t: "اللهم اجعل صدقاته وأعماله الصالحة ظلًا له يوم القيامة" },
  { c: 'qiyama', t: "اللهم اجعله يوم القيامة من الفائزين، ولا تجعله من الخاسرين" },
  { c: 'janna', t: "اللهم أدخله الجنة من غير مناقشة حساب، ولا سابقة عذاب" },
  { c: 'janna', t: "اللهم اجعله في جنات النعيم، مع الأحبة والصالحين" },
  { c: 'janna', t: "اللهم أسكنه الفردوس الأعلى، مع النبيين والصديقين والشهداء والصالحين، وحسُن أولئك رفيقًا" },
  { c: 'janna', t: "اللهم ارزقه لذة النظر إلى وجهك الكريم" },
  { c: 'janna', t: "اللهم اجعل منزله في الجنة نعيمًا لا يفنى، وقرة عين لا تنقطع" },
  { c: 'janna', t: "اللهم اجعل قبره بابًا إلى الجنة، واجعل الجنة داره وقراره" },
  { c: 'janna', t: "اللهم اسقه من أنهار الجنة، وأطعمه من ثمارها" },
  { c: 'janna', t: "اللهم اجعله من الذين سبقت لهم منك الحسنى" },
  { c: 'janna', t: "اللهم اجعله في مقعد صدق عند مليك مقتدر" },
  { c: 'janna', t: "اللهم اجعل آخر عهده بالدنيا خيرًا، وأول عهده بالآخرة جنة ورضوانًا" },
  { c: 'janna', t: "اللهم اجعله ممن يُقال لهم: سلام عليكم طبتم فادخلوها خالدين" },
  { c: 'janna', t: "اللهم أحلّ عليه رضوانك، فلا تسخط عليه بعده أبدًا" },
  { c: 'ahl', t: "اللهم اربط على قلوب أهله، وألهمهم الصبر والسلوان" },
  { c: 'ahl', t: "اللهم اجبر قلوب أهله ومحبيه، وعوّضهم خيرًا" },
  { c: 'ahl', t: "اللهم اجمعنا به في جنات النعيم، على سرر متقابلين" },
  { c: 'ahl', t: "اللهم اجعل صبر أهله على فراقه أجرًا وثوابًا في ميزان حسناتهم" },
  { c: 'ahl', t: "اللهم بارك في ذريته وأهله، واجعلهم صدقة جارية له" },
  { c: 'ahl', t: "اللهم اجعل أولاده وأهله ممن يدعون له، ويبرّونه بعد موته" },
  { c: 'ahl', t: "اللهم آجر أهله في مصيبتهم، واخلف لهم خيرًا منها" },
  { c: 'ahl', t: "اللهم املأ قلوب محبيه بالرضا والطمأنينة، واجعل ذكره بينهم طيبًا" },
  { c: 'quran', q: 1, src: 'سورة غافر: ٨', t: Q('40:8') },
  { c: 'quran', q: 1, src: 'سورة غافر: ٩', t: Q('40:9') },
  { c: 'quran', q: 1, src: 'سورة المؤمنون: ١١٨', t: Q('23:118') },
  { c: 'quran', q: 1, src: 'سورة المؤمنون: ١٠٩', t: Q('23:109') },
  { c: 'quran', q: 1, src: 'سورة التحريم: ٨', t: Q('66:8') },
  { c: 'quran', q: 1, src: 'سورة آل عمران: ١٩٤', t: Q('3:194') },
  { c: 'ahl', q: 1, src: 'سورة الأعراف: ١٢٦', t: Q('7:126') },
  { c: 'quran', q: 1, src: 'سورة آل عمران: ١٦', t: Q('3:16') },
  { c: 'quran', q: 1, src: 'سورة الفرقان: ٦٥', t: Q('25:65') },
  { c: 'quran', q: 1, src: 'سورة آل عمران: ١٤٧', t: Q('3:147') }
].filter(d => d.t);
const TASBIH = ['استغفر الله', 'سبحان الله', 'الحمد لله', 'الله أكبر', 'اللهم صلِّ على محمد'];
const isFri = new Date().getDay() === 5;

/* ورد اليوم: يتبدل كل يوم */
let WIRD = [
  { t: Q('59:10'), src: 'سورة الحشر: ١٠', q: 1 },
  { t: 'كلمتان خفيفتان على اللسان، ثقيلتان في الميزان، حبيبتان إلى الرحمن: سبحان الله وبحمده، سبحان الله العظيم', src: 'متفق عليه' },
  { t: Q('14:41'), src: 'سورة إبراهيم: ٤١', q: 1 },
  { t: 'من صلّى عليّ صلاة صلّى الله عليه بها عشرًا', src: 'رواه مسلم' },
  { t: Q('17:24'), src: 'سورة الإسراء: ٢٤', q: 1 },
  { t: 'أحب الكلام إلى الله أربع: سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر', src: 'رواه مسلم' },
  { t: Q('71:28'), src: 'سورة نوح: ٢٨', q: 1 },
  { t: 'من قال: سبحان الله وبحمده، في يوم مائة مرة، حُطّت خطاياه وإن كانت مثل زبد البحر', src: 'متفق عليه' },
  { t: Q('2:201'), src: 'سورة البقرة: ٢٠١', q: 1 },
  { t: 'اللهم إني أسألك العفو والعافية في الدنيا والآخرة', src: 'رواه ابن ماجه' },
  { t: Q('3:8'), src: 'سورة آل عمران: ٨', q: 1 },
  { t: Q('3:193'), src: 'سورة آل عمران: ١٩٣', q: 1 },
  { t: Q('7:23'), src: 'سورة الأعراف: ٢٣', q: 1 },
  { t: Q('25:74'), src: 'سورة الفرقان: ٧٤', q: 1 },
  { t: Q('2:286'), src: 'سورة البقرة: ٢٨٦', q: 1 }
].filter(d => d.t);


/* ===== شجرة الاستغفار: تكبر مع كل "استغفر الله" ===== */
const treeStage = n => n === 0 ? 'بذرة تستنى أول استغفار' : n < 33 ? 'نبتة صغيرة' : n < 100 ? 'شجيرة تكبر' : n < 330 ? 'شجرة' : 'شجرة مزهرة';
// الشجرة المشتركة: مراحل أكبر لأن العدد من كل الزوار (نبتة لين 300، شجيرة لين 1000، شجرة لين 3000، بعدها تزهر)
const sharedStage = n => n === 0 ? 'بذرة تستنى أول استغفار' : n < 300 ? 'نبتة صغيرة' : n < 1000 ? 'شجيرة تكبر' : n < 3000 ? 'شجرة' : 'شجرة مزهرة';
const sharedScale = n => n < 300 ? n * 33 / 300 : n < 1000 ? 33 + (n - 300) * 67 / 700 : n < 3000 ? 100 + (n - 1000) * 230 / 2000 : 330 + (n - 3000) * 33 / 300;
const drawTree = n => {
  const G = 186, g = Math.min(1, n / 330);
  const rnd = i => { let s = (i + 1) * 9301 % 2147483647; const r = () => (s = s * 16807 % 2147483647) / 2147483647; return [r(), r(), r(), r()]; };
  const greens = ['#5e8a63', '#7aa37c', '#4f7a57', '#93b98f'];
  let s = '<ellipse cx="100" cy="' + (G + 5) + '" rx="74" ry="10" fill="var(--soil)"/>';
  const big = inner => '<g transform="translate(100 ' + G + ') scale(1.9) translate(-100 -' + G + ')">' + inner + '</g>';
  if (n === 0) return s + big('<ellipse cx="100" cy="' + (G - 2) + '" rx="8" ry="5.5" fill="#8a6a45"/><path d="M100 ' + (G - 7) + 'q2 -6 6 -7" stroke="#7aa37c" stroke-width="2.4" fill="none" stroke-linecap="round"/>');
  if (n < 33) {
    const h = 16 + n * 1.15;
    let p = '';
    p += '<path d="M100 ' + G + 'Q97 ' + (G - h / 2) + ' 100 ' + (G - h) + '" stroke="#5e7d52" stroke-width="3.2" fill="none" stroke-linecap="round"/>';
    const L = Math.min(8, 2 + Math.floor(n / 4));
    for (let i = 0; i < L; i++) {
      const y = G - h + 6 + i * (h - 10) / L, side = i % 2 ? 1 : -1;
      p += '<g class="' + (i === L - 1 ? 'new' : '') + '"><ellipse cx="' + (100 + side * 8) + '" cy="' + y.toFixed(1) + '" rx="8" ry="3.6" fill="' + greens[i % 4] + '" transform="rotate(' + (side * -28) + ' ' + (100 + side * 8) + ' ' + y.toFixed(1) + ')"/></g>';
    }
    return s + big('<g class="sway">' + p + '</g>');
  }
  const soil = s; s = '';
  const h = 56 + 64 * g, top = G - h, tw = 4 + 7 * g;
  const cy = top + 8, rx = 34 + 40 * g, ry = 26 + 22 * g;
  s += '<path d="M' + (100 - tw) + ' ' + G + 'C' + (100 - tw * .6) + ' ' + (G - h * .4) + ' ' + (100 - tw * .45) + ' ' + (top + 30) + ' 100 ' + (top + 18) + 'C' + (100 + tw * .45) + ' ' + (top + 30) + ' ' + (100 + tw * .6) + ' ' + (G - h * .4) + ' ' + (100 + tw) + ' ' + G + 'Z" fill="#7a5a3c"/>';
  const br = n >= 100 ? 4 : 2;
  for (let i = 0; i < br; i++) {
    const y = top + 30 + i * h * .12, side = i % 2 ? 1 : -1;
    s += '<path d="M100 ' + y.toFixed(1) + 'Q' + (100 + side * rx * .4) + ' ' + (y - 8) + ' ' + (100 + side * rx * .7) + ' ' + (y - 18 - i * 3) + '" stroke="#7a5a3c" stroke-width="' + (tw * .55).toFixed(1) + '" fill="none" stroke-linecap="round"/>';
  }
  [[0, 0, 1], [-.5, .25, .72], [.5, .25, .72], [-.25, -.35, .7], [.28, -.38, .66]].forEach(([dx, dy, k], i) => {
    s += '<ellipse cx="' + (100 + dx * rx).toFixed(1) + '" cy="' + (cy + dy * ry).toFixed(1) + '" rx="' + (rx * .62 * k).toFixed(1) + '" ry="' + (ry * .62 * k).toFixed(1) + '" fill="' + (i % 2 ? '#6f9a72' : '#5e8a63') + '"/>';
  });
  const L = Math.min(90, Math.floor(n / 10));
  for (let i = 0; i < L; i++) {
    const [a, b, c] = rnd(i), ang = a * Math.PI * 2, rr = Math.sqrt(b) * .95;
    const x = 100 + Math.cos(ang) * rr * rx, y = cy + Math.sin(ang) * rr * ry;
    s += '<g class="' + (i === L - 1 ? 'new' : '') + '"><ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="5.4" ry="2.7" fill="' + greens[i % 4] + '" transform="rotate(' + Math.round(c * 180) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/></g>';
  }
  const F = n >= 330 ? Math.min(36, Math.floor((n - 330) / 15) + 1) : 0;
  for (let i = 0; i < F; i++) {
    const [, , , d] = rnd(i + 500), [a, b] = rnd(i + 900), ang = a * Math.PI * 2, rr = Math.sqrt(b) * .9;
    const x = 100 + Math.cos(ang) * rr * rx, y = cy + Math.sin(ang) * rr * ry;
    s += '<g class="' + (i === F - 1 ? 'new' : '') + '"><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (3 + d * 1.4).toFixed(1) + '" fill="#f6eedf"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="1.4" fill="#e6c79a"/></g>';
  }
  // أوراق تطيح بهدوء من الشجرة
  let fall = '';
  if (n >= 60) [[-.5, 0], [.4, 3.5], [.1, 7]].forEach(([dx, delay], i) => {
    fall += '<g class="fall" style="animation-delay:' + delay + 's"><ellipse cx="' + (100 + dx * rx).toFixed(1) + '" cy="' + (cy + ry * .5).toFixed(1) + '" rx="4.6" ry="2.3" fill="' + greens[(i + 1) % 4] + '"/></g>';
  });
  return soil + '<g class="sway">' + s + '</g>' + fall;
};
window.drawTree = drawTree;
// شجرة ثابتة في الصفحة الرئيسية للموقع
document.querySelectorAll('svg[data-tree]').forEach(el => { el.innerHTML = drawTree(+el.dataset.tree || 0); });

const initMemorial = () => {
  /* --- الهوية --- */
  document.title = C.name ? 'صدقة جارية على روح ' + C.name : 'صفحة صدقة جارية';
  $('#m-name').textContent = C.name || '';
  $('#m-name').hidden = !C.name;
  if (C.name) $('#m-kick').textContent = 'صدقة جارية على روح';
  $('#m-dua').textContent = C.duaLine || g('اللهم اغفر له وارحمه', 'اللهم اغفر لها وارحمها');
  if (C.slug !== 'sample') $('#sample-tag').hidden = true;
  const ph = $('#m-photo');
  if (C.photo) {
    const img = document.createElement('img');
    img.src = C.photo; img.alt = C.name || ''; ph.appendChild(img);
  } else {
    ph.hidden = true; // بدون صورة: نخفي البطاقة باش الاسم يطلع أوضح
  }

  $('.lamp-count .mut').textContent = g('تسبيحاتك وأذكارك لروحه', 'تسبيحاتك وأذكارك لروحها');

  /* --- النور --- */
  let total = store.get(key('total'), 0);
  const lamp = $('.lantern');
  const glow = () => {
    const mc = $('#my-count'); if (mc) mc.textContent = total.toLocaleString('en-US');
    lamp.style.setProperty('--glow', (0.25 + 0.75 * Math.min(1, total / 500)).toFixed(3));
  };
  const addLight = () => { total++; store.set(key('total'), total); glow(); };
  glow();

  /* --- نقاط نور تطفو في المساحة اللي فوق --- */
  const motes = $('#motes');
  if (motes) motes.innerHTML = Array.from({ length: 16 }, (_, i) => '<i style="left:' + ((i * 61) % 100) + '%;animation-duration:' + (14 + (i * 7) % 12) + 's;animation-delay:-' + ((i * 5) % 20) + 's;--s:' + (3 + (i % 4)) + 'px"></i>').join('');

  /* --- سطر يتبدل تحت الاسم --- */
  const HL = window.HERO_LINES || [];
  if (HL.length && $('#rot-t')) {
    let hi = 0;
    const showLine = () => {
      const l = HL[hi % HL.length]; const box = $('#rot');
      box.classList.remove('in'); void box.offsetWidth;
      $('#rot-t').textContent = l.t; $('#rot-t').classList.toggle('mq', !!l.q);
      $('#rot-s').textContent = l.s || ''; box.classList.add('in'); hi++;
    };
    showLine(); setInterval(showLine, 7000);
  }

  /* --- ورد اليوم + الجمعة --- */
  const now = new Date();
  const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5);
  const w = WIRD[dayOfYear % WIRD.length];
  if (w && $('#wird-text')) {
    $('#wird-text').textContent = w.t;
    $('#wird-text').classList.toggle('mq', !!w.q);
    $('#wird-src').textContent = w.src || '';
    $('#wird-copy').addEventListener('click', e => copyText(w.t + (w.src ? ' (' + w.src + ')' : ''), e.currentTarget, 'تم النسخ'));
  }
  if (isFri && $('#friday') && SECTIONS.friday !== false) { $('#friday').hidden = false; $('#fri-salawat').dataset.got = TASBIH.length - 1; }

  /* --- التنقل بين الأقسام --- */
  const views = ['home', 'azkar', 'duas', 'tasbih', 'quran', 'share'];
  const show = () => {
    const h = location.hash.slice(1);
    const v = views.includes(h) ? h : 'home';
    views.forEach(n => $('#v-' + n).classList.toggle('on', n === v));
    $$('.tabs a').forEach(a => a.getAttribute('href') === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    if (views.includes(h)) window.scrollTo({ top: 0 });
  };
  window.addEventListener('hashchange', show);
  show();

  /* --- الأذكار --- */
  let set = isSleep ? 'sleep' : isDay ? 'morning' : 'evening';
  let dcat = 'all';
  $('#quick-azkar').textContent = isSleep ? 'أذكار النوم' : isDay ? 'أذكار الصباح' : 'أذكار المساء';
  const azKey = s => key('az:' + s + ':' + today);
  const renderAz = () => {
    $$('.seg [data-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.set === set));
    const au = C.audio && C.audio[set];
    $('#az-audio').innerHTML = au ? '<audio controls preload="none" src="' + esc(au) + '"></audio>' : '';
    const list = AZKAR[set];
    let left = store.get(azKey(set), list.map(z => z.n));
    if (!Array.isArray(left) || left.length !== list.length) left = list.map(z => z.n);
    const done = left.filter(n => n === 0).length;
    $('#az-bar').style.width = (100 * done / list.length) + '%';
    $('#az-prog').textContent = 'أكملت ' + done + ' من ' + list.length;
    $('#az-list').innerHTML = list.map((z, i) => '<button type="button" class="card' + (left[i] === 0 ? ' done' : '') + '" data-i="' + i + '">' + (z.h ? '<h3>' + esc(z.h) + '</h3>' : '') + '<p class="quran">' + esc(z.t) + '</p><span class="cnt"><b>' + (left[i] === 0 ? '✓' : left[i]) + '</b>' + (left[i] === 0 ? 'تم' : (z.n > 1 ? 'من ' + z.n : 'مرة واحدة')) + '</span></button>').join('');
  };
  $('#az-seg').addEventListener('click', e => { const b = e.target.closest('[data-set]'); if (b) { set = b.dataset.set; renderAz(); } });
  $('#az-list').addEventListener('click', e => {
    const c = e.target.closest('[data-i]');
    if (!c) return;
    const list = AZKAR[set];
    let left = store.get(azKey(set), list.map(z => z.n));
    if (!Array.isArray(left) || left.length !== list.length) left = list.map(z => z.n);
    const i = +c.dataset.i;
    if (left[i] === 0) return;
    left[i]--; store.set(azKey(set), left); addLight();
    buzz(left[i] === 0 ? 60 : 12);
    renderAz();
  });
  $('#az-reset').addEventListener('click', () => { store.set(azKey(set), AZKAR[set].map(z => z.n)); renderAz(); });
  renderAz();

  /* --- مواعيد الصلاة: تنحسب في جهاز الزائر حسب مكانه (طريقة الهيئة المصرية العامة للمساحة) --- */
  const PR = [['fajr', 'الفجر'], ['sunrise', 'الشروق'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
  const CITIES = [['طرابلس', 32.8872, 13.1913], ['بنغازي', 32.1167, 20.0667], ['مصراتة', 32.3754, 15.0925], ['الزاوية', 32.7522, 12.7278], ['البيضاء', 32.7627, 21.7551], ['طبرق', 32.0836, 23.9764], ['درنة', 32.767, 22.6367], ['زليتن', 32.4674, 14.5687], ['الخمس', 32.6486, 14.2619], ['غريان', 32.1722, 13.0203], ['سرت', 31.2089, 16.5887], ['أجدابيا', 30.7554, 20.2263], ['سبها', 27.0377, 14.4283], ['غدامس', 30.1337, 9.5007], ['أوباري', 26.5903, 12.7751], ['الكفرة', 24.1997, 23.2905]];
  const A = window.adhan;
  const LOCK = 'sadaqa:loc';
  let loc = store.get(LOCK, null);
  const hasPr = !!(A && $('#prayer'));
  const prParams = () => { const p = A.CalculationMethod.Egyptian(); p.madhab = A.Madhab.Shafi; return p; };
  const prTimes = d => { const L = loc || { lat: CITIES[0][1], lng: CITIES[0][2] }; return new A.PrayerTimes(new A.Coordinates(L.lat, L.lng), d, prParams()); };
  const two = n => String(n).padStart(2, '0');
  const hm = d => { const h = d.getHours(); return [(h % 12) || 12, two(d.getMinutes()), h < 12 ? 'ص' : 'م']; };
  const plural = (n, one, dual, few, many) => n === 1 ? one : n === 2 ? dual : (n <= 10 ? n + ' ' + few : n + ' ' + many);
  const dur = ms => {
    let m = Math.max(1, Math.ceil(ms / 60000)); const h = Math.floor(m / 60); m %= 60;
    const p = [];
    if (h) p.push(plural(h, 'ساعة', 'ساعتين', 'ساعات', 'ساعة'));
    if (m) p.push(plural(m, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة'));
    return p.join(' و');
  };
  const nextPrayer = () => {
    const now = new Date(), t = prTimes(now);
    for (const [k, n] of PR) if (k !== 'sunrise' && t[k] > now) return { k, n, at: t[k] };
    const tm = new Date(now); tm.setDate(tm.getDate() + 1);
    return { k: 'fajr', n: 'الفجر', at: prTimes(tm).fajr };
  };
  const renderPr = () => {
    if (!hasPr) return;
    const t = prTimes(new Date()), nx = nextPrayer();
    $('#pr-city').textContent = loc ? loc.name : 'طرابلس';
    $('#pr-grid').innerHTML = PR.map(([k, n]) => { const [h, m, s] = hm(t[k]); return '<div class="' + (k === 'sunrise' ? 'sr' : '') + (nx.k === k && nx.at.toDateString() === new Date().toDateString() ? ' now' : '') + '"><span>' + n + '</span><b>' + h + ':' + m + '<small>' + s + '</small></b></div>'; }).join('');
    $('#pr-next').innerHTML = esc(nx.n) + ' بعد <em>' + esc(dur(nx.at - new Date())) + '</em>';
  };
  const renderCities = () => { $('#pr-cities').innerHTML = CITIES.map(([n]) => '<button type="button" data-city="' + esc(n) + '" aria-pressed="' + (!!loc && loc.name === n) + '">' + esc(n) + '</button>').join(''); };
  if (hasPr) {
    renderPr(); renderCities();
    setInterval(renderPr, 30000);
    $('#pr-loc').addEventListener('click', () => { const p = $('#pr-pick'); p.hidden = !p.hidden; $('#pr-loc').setAttribute('aria-expanded', String(!p.hidden)); });
    $('#pr-cities').addEventListener('click', e => {
      const b = e.target.closest('[data-city]'); if (!b) return;
      const c = CITIES.find(x => x[0] === b.dataset.city);
      loc = { name: c[0], lat: c[1], lng: c[2] }; store.set(LOCK, loc);
      $('#pr-pick').hidden = true; $('#pr-loc').setAttribute('aria-expanded', 'false'); $('#pr-gps-st').textContent = '';
      renderCities(); renderPr(); fillRem();
    });
    $('#pr-gps').addEventListener('click', () => {
      const st = $('#pr-gps-st');
      if (!navigator.geolocation) { st.textContent = 'جهازك ما يدعمش تحديد المكان، اختار مدينتك من القائمة.'; return; }
      st.textContent = 'جاري تحديد مكانك…';
      navigator.geolocation.getCurrentPosition(p => {
        loc = { name: 'مكانك الحالي', lat: +p.coords.latitude.toFixed(4), lng: +p.coords.longitude.toFixed(4) }; store.set(LOCK, loc);
        st.textContent = ''; $('#pr-pick').hidden = true; $('#pr-loc').setAttribute('aria-expanded', 'false');
        renderCities(); renderPr(); fillRem();
      }, () => { st.textContent = 'ما قدرناش نحددو مكانك. تأكد إنك سمحت للموقع، أو اختار مدينتك من القائمة.'; }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 3600000 });
    });
  }

  /* --- التذكيرات: ملف تقويم (يرن والموقع مسكّر) + تنبيه داخل الموقع --- */
  const REMK = 'sadaqa:rem';
  const roundTo5 = d => { const x = new Date(d); x.setSeconds(0, 0); x.setMinutes(Math.ceil(x.getMinutes() / 5) * 5); return two(x.getHours()) + ':' + two(x.getMinutes()); };
  const remDefaults = () => {
    const t = hasPr ? prTimes(new Date()) : null;
    const plus = (d, m) => new Date(d.getTime() + m * 60000);
    return [
      { id: 'morning', n: 'أذكار الصباح', s: 'كل يوم', at: t ? roundTo5(plus(t.fajr, 30)) : '07:00', on: true, go: 'azkar', set: 'morning' },
      { id: 'evening', n: 'أذكار المساء', s: 'كل يوم', at: t ? roundTo5(plus(t.asr, 30)) : '17:00', on: true, go: 'azkar', set: 'evening' },
      { id: 'sleep', n: 'أذكار النوم', s: 'كل يوم', at: '22:00', on: true, go: 'azkar', set: 'sleep' },
      { id: 'friday', n: 'سورة الكهف والصلاة على النبي', s: 'كل جمعة', at: '10:00', on: true, go: 'quran', fri: true }
    ];
  };
  let rem = (() => { const d = remDefaults(), s = store.get(REMK, null); if (s && Array.isArray(s.items)) d.forEach(x => { const o = s.items.find(y => y.id === x.id); if (o) { x.at = o.at || x.at; x.on = o.on !== false; } }); return { items: d, live: !!(s && s.live), custom: !!(s && s.custom) }; })();
  const saveRem = () => store.set(REMK, { items: rem.items.map(x => ({ id: x.id, at: x.at, on: x.on })), live: rem.live, custom: rem.custom });
  function fillRem() {
    if (!rem.custom) { const d = remDefaults(); rem.items.forEach(x => { const o = d.find(y => y.id === x.id); if (o) x.at = o.at; }); }
    const rows = $('#rem-rows'); if (!rows) return;
    rows.innerHTML = rem.items.map(x => '<div class="rem-row"><label><input type="checkbox" data-on="' + x.id + '"' + (x.on ? ' checked' : '') + '><span>' + esc(x.n) + '<small>' + esc(x.s) + '</small></span></label><input type="time" data-at="' + x.id + '" value="' + x.at + '" aria-label="وقت ' + esc(x.n) + '"></div>').join('');
    $('#rem-live').checked = rem.live;
  }
  const dlg = $('#rem-dlg');
  if (dlg) {
    fillRem();
    $('#pr-rem').addEventListener('click', () => { fillRem(); $('#rem-st').textContent = ''; if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); });
    dlg.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.on) { rem.items.find(x => x.id === t.dataset.on).on = t.checked; }
      if (t.dataset.at && t.value) { rem.items.find(x => x.id === t.dataset.at).at = t.value; rem.custom = true; }
      if (t.id === 'rem-live') {
        rem.live = t.checked;
        if (t.checked && 'Notification' in window && Notification.permission === 'default') { try { Notification.requestPermission(); } catch (er) {} }
        if (t.checked) chime();
      }
      saveRem();
    });
    // ملف التقويم (ics): تذكير يومي يرن في التلفون حتى والموقع مسكّر
    const icsText = s => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const fold = line => {
      const enc = new TextEncoder(); const out = []; let cur = '', n = 0;
      for (const ch of line) { const b = enc.encode(ch).length; if (n + b > 73) { out.push(cur); cur = ' '; n = 1; } cur += ch; n += b; }
      out.push(cur); return out.join('\r\n');
    };
    const stamp = d => d.getUTCFullYear() + two(d.getUTCMonth() + 1) + two(d.getUTCDate()) + 'T' + two(d.getUTCHours()) + two(d.getUTCMinutes()) + '00Z';
    const local = d => d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate()) + 'T' + two(d.getHours()) + two(d.getMinutes()) + '00';
    const buildIcs = items => {
      const url = (C.siteUrl || location.href.split('#')[0]);
      const who = C.name ? 'صدقة جارية على روح ' + C.name : 'صدقة جارية';
      const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//sadaqa//reminders//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
      const now = new Date();
      items.forEach(x => {
        const [h, m] = x.at.split(':').map(Number);
        const d = new Date(); d.setHours(h, m, 0, 0);
        if (x.fri) { while (d.getDay() !== 5 || d < now) d.setDate(d.getDate() + 1); } else if (d < now) d.setDate(d.getDate() + 1);
        const link = url + '#' + x.go;
        L.push('BEGIN:VEVENT', 'UID:sadaqa-' + (C.slug || 'page') + '-' + x.id + '@nwnwambark-byte.github.io', 'DTSTAMP:' + stamp(now),
          'DTSTART:' + local(d), 'DURATION:PT10M', 'RRULE:' + (x.fri ? 'FREQ=WEEKLY;BYDAY=FR' : 'FREQ=DAILY'),
          'SUMMARY:' + icsText(x.n), 'DESCRIPTION:' + icsText(who + '\n' + link), 'URL:' + link,
          'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(x.n), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
      });
      L.push('END:VCALENDAR');
      return L.map(fold).join('\r\n') + '\r\n';
    };
    window.__sadaqaIcs = () => buildIcs(rem.items.filter(x => x.on));
    $('#rem-add').addEventListener('click', () => {
      const items = rem.items.filter(x => x.on);
      if (!items.length) { $('#rem-st').textContent = 'اختار تذكير واحد على الأقل.'; return; }
      const blob = new Blob([buildIcs(items)], { type: 'text/calendar;charset=utf-8' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'تذكير-الأذكار.ics';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      $('#rem-st').textContent = 'تمام. لو التلفون سألك، اختار «إضافة الكل» أو «Add All». ولو نزل كملف، افتحه من التنزيلات.';
    });
  }
  // صوت خفيف للتنبيه
  let actx = null;
  function chime() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      [[660, 0], [880, .35]].forEach(([f, t0]) => {
        const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f;
        const t = actx.currentTime + t0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.18, t + .04); g.gain.exponentialRampToValueAtTime(.001, t + 1.1);
        o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 1.2);
      });
    } catch (e) {}
  }
  const alertBox = $('#pr-alert');
  const showAlert = (txt, href, label) => {
    if (!alertBox) return;
    $('#pr-alert-t').textContent = txt;
    const go = $('#pr-alert-go'); go.hidden = !href; if (href) { go.href = href; go.textContent = label; }
    alertBox.hidden = false; chime(); buzz([120, 80, 120]);
    try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification(txt, { icon: 'icon-192.png', lang: 'ar', dir: 'rtl' }); } catch (e) {}
    clearTimeout(showAlert.t); showAlert.t = setTimeout(() => { alertBox.hidden = true; }, 60000);
  };
  if (alertBox) {
    $('#pr-alert-x').addEventListener('click', () => { alertBox.hidden = true; });
    $('#pr-alert-go').addEventListener('click', () => { alertBox.hidden = true; });
  }
  window.__sadaqaAlert = showAlert;
  const firedK = 'sadaqa:fired';
  const tick = () => {
    if (!rem.live) return;
    const now = new Date(), day = now.toDateString();
    let fired = store.get(firedK, {}); if (fired.d !== day) fired = { d: day, k: [] };
    const due = [];
    if (hasPr && SECTIONS.prayer !== false) { const t = prTimes(now); PR.forEach(([k, n]) => { if (k !== 'sunrise') due.push(['p:' + k, t[k], 'حان الآن وقت صلاة ' + n, null]); }); }
    rem.items.filter(x => x.on && (!x.fri || now.getDay() === 5)).forEach(x => { const [h, m] = x.at.split(':').map(Number); const d = new Date(now); d.setHours(h, m, 0, 0); due.push(['r:' + x.id, d, 'وقت ' + x.n, x.go]); });
    for (const [k, at, txt, go] of due) {
      const diff = now - at;
      if (diff >= 0 && diff < 120000 && !fired.k.includes(k)) {
        fired.k.push(k); store.set(firedK, fired);
        const x = rem.items.find(y => 'r:' + y.id === k);
        if (x && x.set) { set = x.set; renderAz(); }
        showAlert(txt, go ? '#' + go : null, go === 'quran' ? 'افتح القرآن' : 'افتح الأذكار');
        break;
      }
    }
  };
  setInterval(tick, 20000); setTimeout(tick, 3000);

  /* --- أدعية للمتوفى (صفحة مستقلة) --- */
  const PAGE = 24;
  let dShow = PAGE, rIdx = -1;
  const dCard = ([d, i]) => '<div class="dcard' + (d.t.length > 140 ? ' long' : '') + '" data-d="' + i + '" data-c="' + d.c + '"><span class="dtag">' + (DICON[d.c] || '') + esc((DCATS.find(x => x[0] === d.c) || [, ''])[1]) + '</span><p class="quran' + (d.q ? ' mq' : '') + '">' + esc(d.t) + '</p><div class="dfoot"><span class="src">' + esc(d.src || '') + '</span>' + (d.t.length > 140 ? '<button class="more" type="button">اقرأ كامل</button>' : '') + '<button class="dcopy" type="button" data-copy="' + i + '" aria-label="نسخ الدعاء" title="نسخ"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg></button></div></div>';
  const renderDuas = () => {
    const all = DUAS.map((d, i) => [d, i]);
    const shown = all.filter(([d]) => dcat === 'all' || d.c === dcat);
    const cnt = k => k === 'all' ? DUAS.length : DUAS.filter(d => d.c === k).length;
    $('#du-list').innerHTML = '<div class="dcats" role="group" aria-label="أقسام الأدعية">' + DCATS.map(([k, l]) => '<button type="button" data-cat="' + k + '" aria-pressed="' + (k === dcat) + '">' + l + ' <small>' + cnt(k) + '</small></button>').join('') + '</div>'
      + '<p class="mut small dcount">' + shown.length + ' دعاء</p>'
      + '<div class="dgrid">' + shown.slice(0, dShow).map(dCard).join('') + '</div>'
      + (shown.length > dShow ? '<div class="dmore"><button class="btn" type="button" id="du-more">عرض المزيد (' + (shown.length - dShow) + ' دعاء)</button></div>' : '');
  };
  const showRandom = () => {
    const pool = DUAS.map((d, i) => i).filter(i => (dcat === 'all' || DUAS[i].c === dcat) && i !== rIdx);
    rIdx = pool[Math.floor(Math.random() * pool.length)];
    const d = DUAS[rIdx];
    const box = $('#du-rand'); box.hidden = false;
    $('#dr-text').textContent = d.t; $('#dr-text').classList.toggle('mq', !!d.q);
    $('#dr-src').textContent = d.src || '';
    box.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  $('#du-random').addEventListener('click', showRandom);
  $('#dr-next').addEventListener('click', showRandom);
  $('#dr-close').addEventListener('click', () => { $('#du-rand').hidden = true; });
  $('#dr-copy').addEventListener('click', e => { if (rIdx >= 0) copyText(DUAS[rIdx].t, e.currentTarget, 'تم النسخ'); });
  $('#du-list').addEventListener('click', e => {
    if (e.target.closest('#du-more')) { dShow += PAGE; renderDuas(); return; }
    const cp = e.target.closest('[data-copy]');
    if (cp) { copyText(DUAS[+cp.dataset.copy].t, null, 'تم نسخ الدعاء'); cp.classList.add('ok'); setTimeout(() => cp.classList.remove('ok'), 1500); return; }
    const ct = e.target.closest('[data-cat]');
    if (ct) { dcat = ct.dataset.cat; dShow = PAGE; renderDuas(); return; }
    const dc = e.target.closest('.dcard.long');
    if (dc) { dc.classList.toggle('open'); const m = dc.querySelector('.more'); if (m) m.textContent = dc.classList.contains('open') ? 'أقل' : 'اقرأ كامل'; }
  });
  if (C.name) $('#du-name').textContent = C.name;
  renderDuas();


  /* --- المسبحة --- */
  const tb = store.get(key('tb'), { i: 0, c: [] });
  while (tb.c.length < TASBIH.length) tb.c.push(0);
  if (isFri) tb.i = TASBIH.length - 1; // يوم الجمعة: الصلاة على النبي أولًا
  const RING = 653.5;
  const renderTb = () => {
    const n = tb.c[tb.i];
    $('#tb-name').textContent = TASBIH[tb.i];
    $('#tb-count').textContent = n.toLocaleString('en-US');
    let p = n % 33; if (p === 0 && n > 0) p = 33;
    $('#tb-ring').setAttribute('stroke-dashoffset', (RING * (1 - p / 33)).toFixed(1));
    const r = Math.floor(n / 33);
    $('#tb-rounds').textContent = n === 0 ? 'اضغط للتسبيح' : (r > 0 ? 'أكملت ' + r + ' × 33' : 'من 33');
    $('#tb-chips').innerHTML = TASBIH.map((t, i) => '<button type="button" class="chip" data-t="' + i + '" aria-pressed="' + (i === tb.i) + '"><b>' + tb.c[i].toLocaleString('en-US') + '</b>' + esc(t) + '</button>').join('');
    store.set(key('tb'), tb);
    renderTree();
  };
  const step = d => { tb.i = (tb.i + d + TASBIH.length) % TASBIH.length; renderTb(); };
  // استغفارك أنت (ما يتصفرش مع زر التصفير في المسبحة)
  let mine = store.get(key('mine'), tb.c[0]);
  let lastDrawn = -1;
  function renderTree() {
    const el = $('#tree'); if (!el) return;
    const sh = window.__treeShared;
    const all = sh != null;
    const n = all ? sh : tb.c[0];
    const d = all ? (n > 0 ? Math.max(1, Math.floor(sharedScale(n))) : 0) : n;
    if (d !== lastDrawn) { el.innerHTML = drawTree(d); lastDrawn = d; }
    $('#tree-n').textContent = n.toLocaleString('en-US');
    $('#tree-stage').textContent = all ? sharedStage(n) : treeStage(n);
    $('#tree-lbl').textContent = all ? g('استغفار لروحه من الجميع', 'استغفار لروحها من الجميع') : 'استغفار';
    const lc = $('.lamp-count');
    lc.innerHTML = all ? 'منها <b>' + mine.toLocaleString('en-US') + '</b> منك' : '<span class="mut">' + g('تسبيحاتك وأذكارك لروحه', 'تسبيحاتك وأذكارك لروحها') + '</span> <b id="my-count">' + total.toLocaleString('en-US') + '</b>';
  }
  window.__treeRender = renderTree;
  const istighfar = () => {
    mine++; store.set(key('mine'), mine);
    if (window.__treeShared != null) window.__treeShared++;
    if (window.__treeAdd) window.__treeAdd(1);
  };
  const treeTap = $('#tree-tap');
  const orb = () => {
    const hero = document.querySelector('.hero'); if (!hero || !treeTap) return;
    const hb = hero.getBoundingClientRect(), bb = treeTap.getBoundingClientRect();
    const o = document.createElement('span'); o.className = 'orb';
    o.style.left = (bb.left - hb.left + bb.width / 2 + (Math.random() * 40 - 20)) + 'px';
    o.style.top = (bb.top - hb.top) + 'px';
    hero.appendChild(o); setTimeout(() => o.remove(), 2600);
  };
  if (treeTap) treeTap.addEventListener('click', () => {
    orb();
    tb.c[0]++; addLight(); istighfar();
    buzz(tb.c[0] % 100 === 0 ? [80, 60, 80] : tb.c[0] % 10 === 0 ? 60 : 12);
    renderTb();
  });
  $('#tb-bead').addEventListener('click', () => {
    tb.c[tb.i]++; addLight();
    if (tb.i === 0) istighfar();
    const n = tb.c[tb.i];
    buzz(n % 100 === 0 ? [80, 60, 80] : n % 33 === 0 ? 120 : 12);
    renderTb();
  });
  $('#tb-prev').addEventListener('click', () => step(-1));
  $('#tb-next').addEventListener('click', () => step(1));
  $('#tb-chips').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { tb.i = +b.dataset.t; renderTb(); } });
  $('#tb-reset').addEventListener('click', () => { tb.c[tb.i] = 0; renderTb(); });
  let sx = null;
  const main = $('#tb-main');
  main.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  main.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  });
  renderTb();

  /* --- القرآن: المصحف كامل + متابعة الختمة + الاستماع --- */
  const QI = window.QURAN_INDEX || [];
  const QJ = window.QURAN_JUZ || [];
  const BASMALA = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';
  const qCache = {};
  const loadSurah = n => qCache[n] ? Promise.resolve(qCache[n])
    : fetch('quran/' + n + '.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(v => (qCache[n] = v));
  const juzOf = (s, a) => { let j = 1; QJ.forEach((p, i) => { if (s > p[0] || (s === p[0] && a >= p[1])) j = i + 1; }); return j; };
  let by = 'surah';
  let mark = store.get(key('qmark'), null); // { s, a }
  let kh = store.get(key('khatma'), { done: [], count: 0 });

  /* متابعة الختمة: 30 جزء */
  const renderKh = () => {
    const d = kh.done.length;
    $('#kh-pct').textContent = Math.round(100 * d / 30) + '%';
    $('#kh-txt').textContent = d === 30 ? 'تمّت الختمة، تقبّل الله' : 'قريت ' + d + ' من 30 جزء';
    $('#kh-count').textContent = kh.count ? 'ختمات سابقة: ' + kh.count : '';
    $('#kh-bar').style.width = (100 * d / 30) + '%';
    $('#kh-grid').innerHTML = Array.from({ length: 30 }, (_, i) => '<button type="button" data-j="' + (i + 1) + '" aria-pressed="' + kh.done.includes(i + 1) + '" aria-label="الجزء ' + (i + 1) + '">' + (i + 1) + '</button>').join('');
    $('#kh-new').hidden = d < 30;
    store.set(key('khatma'), kh);
  };
  $('#kh-grid').addEventListener('click', e => {
    const b = e.target.closest('[data-j]'); if (!b) return;
    const j = +b.dataset.j;
    kh.done = kh.done.includes(j) ? kh.done.filter(x => x !== j) : kh.done.concat(j);
    if (!kh.done.includes(j)) { renderKh(); return; }
    addLight(); buzz(kh.done.length === 30 ? [80, 60, 80] : 20); renderKh();
  });
  $('#kh-new').addEventListener('click', () => { kh.count++; kh.done = []; renderKh(); });

  /* الفهرس: سور أو أجزاء */
  const renderList = () => {
    $$('#qr-by [data-by]').forEach(b => b.setAttribute('aria-pressed', b.dataset.by === by));
    const term = ($('#qr-search').value || '').trim().replace(/[ًٌٍَُِّْـ]/g, '');
    $('#qr-search').hidden = by !== 'surah';
    if (by === 'juz') {
      $('#qr-list').innerHTML = QJ.map((p, i) => '<button type="button" class="qitem" data-s="' + p[0] + '" data-a="' + p[1] + '"><i>' + (i + 1) + '</i><span><b>الجزء ' + (i + 1) + '</b><small>يبدأ من ' + esc(QI[p[0] - 1][0]) + ' ' + arNum(p[1]) + '</small></span></button>').join('');
      return;
    }
    const items = QI.map((s, i) => ({ n: i + 1, name: s[0], c: s[1], m: s[2] }))
      .filter(s => !term || s.name.replace(/[ًٌٍَُِّْـ]/g, '').includes(term) || String(s.n) === term);
    $('#qr-list').innerHTML = items.length ? items.map(s => '<button type="button" class="qitem" data-s="' + s.n + '"><i>' + s.n + '</i><span><b>' + esc(s.name) + '</b><small>' + arNum(s.c) + ' آية · ' + (s.m ? 'مدنية' : 'مكية') + '</small></span></button>').join('')
      : '<p class="mut">ما لقيناش سورة بهذا الاسم.</p>';
  };
  $('#qr-by').addEventListener('click', e => { const b = e.target.closest('[data-by]'); if (b) { by = b.dataset.by; renderList(); } });
  $('#qr-search').addEventListener('input', renderList);
  $('#qr-list').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) openSurah(+b.dataset.s, +(b.dataset.a || 0)); });

  const renderResume = () => {
    const r = $('#qr-resume');
    if (!mark || !QI[mark.s - 1]) { r.hidden = true; return; }
    r.hidden = false;
    $('#qr-resume-txt').textContent = 'سورة ' + QI[mark.s - 1][0] + '، الآية ' + arNum(mark.a);
  };
  $('#qr-resume').addEventListener('click', () => { if (mark) openSurah(mark.s, mark.a); });


  /* --- صوت الشيخ ماهر المعيقلي (المصحف المرتل، من mp3quran.net) --- */
  const RECITER = C.reciter || { name: 'ماهر المعيقلي', server: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/' };
  const au = new Audio(); au.preload = 'none';
  let auS = 0;
  let autoNext = store.get('sadaqa:autonext', true);
  const pad3 = n => String(n).padStart(3, '0');
  const fmt = t => { if (!isFinite(t)) return '0:00'; t = Math.floor(t); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
  const pl = $('#player');
  const syncPlayer = () => {
    pl.hidden = !auS;
    if (!auS) return;
    $('#pl-title').textContent = 'سورة ' + QI[auS - 1][0];
    $('#pl-sub').textContent = 'بصوت الشيخ ' + RECITER.name;
    pl.classList.toggle('playing', !au.paused);
    $('#pl-play').setAttribute('aria-label', au.paused ? 'تشغيل' : 'إيقاف مؤقت');
    $('#pl-auto').setAttribute('aria-pressed', autoNext);
    $$('[data-play]').forEach(b => { const on = +b.dataset.play === auS && !au.paused; b.classList.toggle('on', on); const l = b.querySelector('.pl-l'); if (l) l.textContent = on ? 'إيقاف' : (b.dataset.lbl || 'استمع'); });
  };
  const playSurah = n => {
    if (auS === n && au.src) { au.paused ? au.play().catch(audioFail) : au.pause(); return; }
    auS = n; au.src = RECITER.server + pad3(n) + '.mp3';
    $('#pl-bar').value = 0; $('#pl-cur').textContent = '0:00'; $('#pl-dur').textContent = '…';
    au.play().catch(audioFail);
    syncPlayer();
  };
  const audioFail = () => {
    try { au.pause(); } catch (e) {}
    const t = $('#qr-toast'); t.textContent = 'تعذّر تشغيل الصوت. تأكد من الاتصال وجرب مرة ثانية.'; t.hidden = false;
    clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 3000); syncPlayer();
  };
  ['play', 'pause'].forEach(ev => au.addEventListener(ev, syncPlayer));
  au.addEventListener('error', () => { if (auS) audioFail(); });
  au.addEventListener('loadedmetadata', () => { $('#pl-dur').textContent = fmt(au.duration); });
  au.addEventListener('timeupdate', () => {
    if (!au.duration) return;
    $('#pl-bar').value = Math.round(1000 * au.currentTime / au.duration);
    $('#pl-cur').textContent = fmt(au.currentTime);
  });
  au.addEventListener('ended', () => { if (autoNext && auS < 114) playSurah(auS + 1); else syncPlayer(); });
  $('#pl-bar').addEventListener('input', e => { if (au.duration) au.currentTime = au.duration * e.target.value / 1000; });
  $('#pl-play').addEventListener('click', () => { if (auS) playSurah(auS); });
  $('#pl-prev').addEventListener('click', () => { if (auS > 1) playSurah(auS - 1); });
  $('#pl-next').addEventListener('click', () => { if (auS && auS < 114) playSurah(auS + 1); });
  $('#pl-close').addEventListener('click', () => { au.pause(); au.removeAttribute('src'); au.load(); auS = 0; syncPlayer(); });
  $('#pl-auto').addEventListener('click', () => { autoNext = !autoNext; store.set('sadaqa:autonext', autoNext); syncPlayer(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-play]'); if (b) { e.preventDefault(); playSurah(+b.dataset.play); } });
  const playBtn = (n, lbl) => '<button class="btn pbtn" type="button" data-play="' + n + '" data-lbl="' + (lbl || 'استمع') + '"><svg class="i-p" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><svg class="i-s" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg><span class="pl-l">' + (lbl || 'استمع') + '</span></button>';

  /* القارئ */
  let cur = 0;
  const showIndex = () => {
    cur = 0;
    $('#qr-text').hidden = true; $('#qr-index').hidden = false;
    renderResume(); renderList();
  };
  const openSurah = (n, ayah) => {
    if (location.hash !== '#quran') location.hash = '#quran';
    setMode('read');
    cur = n;
    const meta = QI[n - 1];
    const tx = $('#qr-text');
    $('#qr-index').hidden = true; tx.hidden = false;
    tx.innerHTML = '<p class="mut" style="text-align:center">جاري تحميل السورة…</p>';
    window.scrollTo({ top: 0 });
    loadSurah(n).then(vs => {
      if (cur !== n) return;
      let body = '';
      vs.forEach((v, i) => {
        const a = i + 1;
        const jStart = QJ.findIndex(p => p[0] === n && p[1] === a);
        if (jStart > 0 || (jStart === 0 && a > 1)) body += '<span class="jz">الجزء ' + (jStart + 1) + '</span> ';
        body += '<span class="v' + (mark && mark.s === n && mark.a === a ? ' mk' : '') + '" data-a="' + a + '" id="ay-' + a + '">' + esc(v) + ' <span class="ayah">' + arNum(a) + '</span></span> ';
      });
      tx.innerHTML = '<div class="rbar"><button class="btn" type="button" id="qr-back">← الفهرس</button><button class="btn" type="button" id="qr-font">الخط</button></div>'
        + '<div class="listen">' + playBtn(n, 'استمع بصوت الشيخ ' + RECITER.name) + '</div>'
        + '<div class="mhead"><b>سورة ' + esc(meta[0]) + '</b><span class="mut">' + arNum(meta[1]) + ' آية · ' + (meta[2] ? 'مدنية' : 'مكية') + ' · الجزء ' + juzOf(n, 1) + '</span></div>'
        + (n !== 1 && n !== 9 ? '<p class="bism mq">' + BASMALA + '</p>' : '')
        + '<p class="mushaf mq">' + body + '</p>'
        + '<p class="mut small hint2">اضغط على أي آية باش نحفظلك وين وقفت.</p>'
        + '<div class="rnav">' + (n > 1 ? '<button class="btn" type="button" data-s="' + (n - 1) + '">→ ' + esc(QI[n - 2][0]) + '</button>' : '<span></span>')
        + (n < 114 ? '<button class="btn pri" type="button" data-s="' + (n + 1) + '">' + esc(QI[n][0]) + ' ←</button>' : '') + '</div>'
        + '<p class="mut small">نص المصحف بالرسم العثماني من موسوعة القرآن الكريم (quranenc.com)</p>';
      syncPlayer();
      if (ayah > 1) { const el = document.getElementById('ay-' + ayah); if (el) el.scrollIntoView({ block: 'center' }); }
    }).catch(() => {
      if (cur !== n) return;
      tx.innerHTML = '<div class="rbar"><button class="btn" type="button" id="qr-back">← الفهرس</button></div><p>تعذّر تحميل السورة. تأكد من الاتصال وجرب مرة ثانية.</p>';
    });
  };
  $('#qr-text').addEventListener('click', e => {
    if (e.target.closest('#qr-back')) { showIndex(); return; }
    if (e.target.closest('#qr-font')) { const v = root.dataset.qf === 'amiri' ? '' : 'amiri'; root.dataset.qf = v; store.set('sadaqa:qf', v); return; }
    const nb = e.target.closest('.rnav [data-s]'); if (nb) { openSurah(+nb.dataset.s, 0); return; }
    const v = e.target.closest('.v'); if (!v) return;
    $$('#qr-text .v.mk').forEach(x => x.classList.remove('mk'));
    v.classList.add('mk');
    mark = { s: cur, a: +v.dataset.a };
    store.set(key('qmark'), mark);
    const t = $('#qr-toast'); t.textContent = 'حفظنا مكانك: الآية ' + arNum(mark.a); t.hidden = false;
    clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 1800);
  });

  /* الاستماع: كل السور بصوت القارئ */
  const setMode = m => {
    $$('#qr-mode [data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
    $('#qr-read').hidden = m !== 'read';
    $('#qr-listen').hidden = m !== 'listen';
    if (m === 'listen' && !$('#ls-list').children.length) {
      $('#ls-list').innerHTML = QI.map((s, i) => '<div class="lsrow"><i>' + (i + 1) + '</i><span><b>' + esc(s[0]) + '</b><small>' + arNum(s[1]) + ' آية</small></span>' + playBtn(i + 1, 'تشغيل') + '</div>').join('');
      syncPlayer();
    }
  };
  $('#qr-mode').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) setMode(b.dataset.m); });
  $('#ls-reciter').textContent = RECITER.name;

  // أزرار تفتح سورة أو ذكر معيّن (مثل بلاطة الجمعة)
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-surah]'); if (a) { e.preventDefault(); openSurah(+a.dataset.surah, 0); }
    const t2 = e.target.closest('[data-got]'); if (t2) { tb.i = +t2.dataset.got; renderTb(); }
  });
  setMode('read');
  renderKh();
  showIndex();

  /* --- المشاركة --- */
  const url = C.siteUrl || location.href.split('#')[0];
  const msg = (C.name ? 'صدقة جارية على روح ' + C.name : 'صدقة جارية') + ' 🤍\nادعوا ' + g('له', 'لها') + ' بالرحمة والمغفرة، وسبّحوا واقرأوا من هنا:\n' + url;
  $('#sh-msg').textContent = msg;
  $('#sh-wa').href = 'https://wa.me/?text=' + encodeURIComponent(msg);
  $('#sh-fb').href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url);
  $('#sh-copy').addEventListener('click', () => copyText(url, null, 'تم نسخ الرابط'));
  if (navigator.share) {
    const nb = $('#sh-native'); nb.hidden = false;
    nb.addEventListener('click', () => { navigator.share({ title: document.title, text: msg }).catch(() => {}); });
  }
};

/* نسخ نص مع بديل لو المتصفح رفض */
const copyText = (text, btn, okMsg) => {
  const done = () => {
    if (btn) { const o = btn.textContent; btn.textContent = okMsg; setTimeout(() => { btn.textContent = o; }, 1600); }
    if (!btn) { const t = $('#qr-toast'); const n = $('#sh-note'); const shareOpen = n && n.offsetParent; const el = shareOpen ? n : t; if (el) { el.textContent = okMsg; el.hidden = false; clearTimeout(el._h); el._h = setTimeout(() => { if (el === t) el.hidden = true; else el.textContent = ''; }, 1800); } }
  };
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) {}
    ta.remove();
  };
  try { navigator.clipboard.writeText(text).then(done, fallback); } catch (e) { fallback(); }
};

/* ===== خط المصحف (شهرزاد أو أميري) ===== */
{ const qf = store.get('sadaqa:qf', ''); if (qf) root.dataset.qf = qf; }

/* ===== حجم الخط ===== */
const FS = [1, 1.15, 1.3, 1.5];
let fsi = store.get('sadaqa:fs', 0);
const applyFs = () => {
  root.style.setProperty('--fs', FS[fsi] || 1);
  const b = document.getElementById('fs');
  if (b) { b.setAttribute('aria-label', 'تكبير الخط، المستوى ' + (fsi + 1) + ' من ' + FS.length); b.dataset.level = fsi + 1; }
};
const fsBtn = document.getElementById('fs');
if (fsBtn) fsBtn.addEventListener('click', () => { fsi = (fsi + 1) % FS.length; store.set('sadaqa:fs', fsi); applyFs(); });
applyFs();

/* ===== يتركّب كتطبيق ويفتح من غير نت ===== */
try {
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
} catch (e) {}
let installEvt = null;
const instBtn = document.getElementById('install');
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (instBtn) instBtn.hidden = false; });
if (instBtn) instBtn.addEventListener('click', () => {
  if (!installEvt) return;
  installEvt.prompt();
  installEvt.userChoice.finally(() => { installEvt = null; instBtn.hidden = true; });
});
const standalone = window.matchMedia && matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const iosTip = document.getElementById('ios-tip');
if (iosTip && /iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone) iosTip.hidden = false;

/* ===== المحتوى من لوحة الإدارة (Firebase) ===== */
let SECTIONS = {};
const clean = arr => (Array.isArray(arr) ? arr : []).filter(x => x && !x.hidden && x.t);
// المحتوى الأصلي، تستعمله لوحة الإدارة عند النقل أول مرة
const DEFAULTS = JSON.parse(JSON.stringify({
  name: C.name || '', duaLine: '', photo: C.photo || '',
  foundation: C.foundation || { name: '', line: '', url: '' },
  sections: { wird: true, hadith: true, foundation: true, friday: true, prayer: true, tree: true, audio: true, rot: true },
  duas: DUAS.map(d => ({ c: d.c, t: d.t, src: d.src || '', q: !!d.q, hidden: false })),
  azkar: {
    morning: AZKAR.morning.map(z => ({ h: z.h || '', t: z.t, n: z.n, hidden: false })),
    evening: AZKAR.evening.map(z => ({ h: z.h || '', t: z.t, n: z.n, hidden: false })),
    sleep: AZKAR.sleep.map(z => ({ h: z.h || '', t: z.t, n: z.n, hidden: false }))
  },
  wird: WIRD.map(w => ({ t: w.t, src: w.src || '', q: !!w.q, hidden: false })),
  lines: (window.HERO_LINES || []).map(l => ({ t: l.t, s: l.s || '', q: !!l.q, hidden: false }))
}));
window.SADAQA_DEFAULTS = () => JSON.parse(JSON.stringify(DEFAULTS));
window.SADAQA_DCATS = DCATS.filter(c => c[0] !== 'all');

const applyContent = d => {
  if (!d || typeof d !== 'object') return;
  if (typeof d.name === 'string' && d.name.trim()) C.name = d.name.trim();
  if (typeof d.duaLine === 'string' && d.duaLine.trim()) C.duaLine = d.duaLine.trim();
  if (typeof d.photo === 'string' && d.photo) C.photo = d.photo; // صورة من لوحة الإدارة، وإلا الصورة اللي في الملفات
  if (d.foundation && typeof d.foundation === 'object') C.foundation = Object.assign({}, C.foundation, d.foundation);
  if (Array.isArray(d.duas)) { const x = clean(d.duas); if (x.length) DUAS = x; }
  if (d.azkar) ['morning', 'evening', 'sleep'].forEach(k => { if (Array.isArray(d.azkar[k])) { const x = clean(d.azkar[k]).map(z => Object.assign({}, z, { n: Math.max(1, +z.n || 1) })); if (x.length) AZKAR[k] = x; } });
  if (Array.isArray(d.wird)) { const x = clean(d.wird); if (x.length) WIRD = x; }
  if (Array.isArray(d.lines)) window.HERO_LINES = clean(d.lines);
  if (d.sections && typeof d.sections === 'object') SECTIONS = d.sections;
  Object.keys(SECTIONS).forEach(k => document.body.classList.toggle('off-' + k, SECTIONS[k] === false));
};

let started = false;
const startSite = d => {
  if (started) return; started = true;
  try { applyContent(d); } catch (e) {}
  applyBasics();
  if (document.body.dataset.page === 'memorial') initMemorial();
};
window.__sadaqaStart = startSite;
if (document.body.dataset.page === 'memorial' && C.firebase) {
  // نستنو المحتوى من Firebase شوية، ولو تأخر نكمّلو بآخر نسخة محفوظة
  setTimeout(() => startSite(store.get('sadaqa:content', null)), 4000);
} else {
  startSite(null);
}
}
