// ===============================================
//  بيانات المتوفى: عدّل هذا الملف فقط
//  (القيم الحالية تجريبية، بدّلها بالبيانات الحقيقية)
// ===============================================
window.SADAQA = {
  // معرّف قصير يُستعمل لحفظ عدّاد الزائر (حروف إنجليزية بدون مسافات)
  slug: "abdulbari",

  // اسم المتوفى كما تحب أن يظهر (لو فارغ "" ما يظهر اسم في الصفحة)
  name: "عبد الباري لطفي المرغني",

  // "m" للذكر، "f" للأنثى (تتبدل الأدعية تلقائيًا: له / لها)
  gender: "m",

  // صورة: ارفعها في مجلد images واكتب مسارها، مثلًا "images/photo.jpg"
  // اتركها فارغة "" فيظهر هلال بدل الصورة
  photo: "photo-cut.png",

  // فيديوهات يوتيوب: اكتب معرّف الفيديو فقط
  // مثال: الرابط https://www.youtube.com/watch?v=ABC123xyz  ←  المعرّف هو ABC123xyz
  // ولقائمة تشغيل كاملة اكتب معرّف القائمة اللي يبدأ بـ PL
  youtube: {
    yasin: "",
    mulk: "",
    baqarah: "",
    ruqyah: ""
  },

  // ملفات صوتية للأذكار (mp3) من مصدر يسمح بإعادة النشر
  // مثلًا ارفعها في مجلد audio واكتب "audio/morning.mp3"
  audio: {
    morning: "",
    evening: ""
  },

  // القارئ: المصحف المرتل من mp3quran.net (ملف لكل سورة: 001.mp3 ... 114.mp3)
  reciter: { name: "ماهر المعيقلي", server: "https://cdn.mp3quran.net/audio/maher-muaiqly/r1/" },

  // مؤسسة باري الإنسانية: البطاقة في الرئيسية والرابط في أسفل الموقع
  foundation: {
    name: "مؤسسة باري الإنسانية",
    line: "تابعوا أعمال مؤسسة باري الإنسانية، وكونوا جزءًا من الخير.",
    url: "https://www.facebook.com/share/1KBwA1kCf5/"
  },

  // Firebase: لوحة الإدارة والمحتوى (هذي البيانات علنية وعادية، والحماية في قواعد Firestore)
  firebase: {
    apiKey: "AIzaSyDmsj9jyuQRE2gfAQtdHzVoTb1HIeKrGCo",
    authDomain: "sadaqa-2789b.firebaseapp.com",
    projectId: "sadaqa-2789b",
    storageBucket: "sadaqa-2789b.firebasestorage.app",
    messagingSenderId: "568501480679",
    appId: "1:568501480679:web:db4bdb4a809bf8a8d2c642"
  },
  adminUid: "8LdLOlIp2UW0c6tDeKztIdf8SG62",

  // رابط الصفحة بعد النشر (اختياري). لو فارغ يستعمل الرابط الحالي
  siteUrl: "https://nwnwambark-byte.github.io/sadaqa/"
};
