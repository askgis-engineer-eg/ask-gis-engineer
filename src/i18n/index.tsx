import React, { createContext, useContext, useEffect, useState } from 'react';
import { I18nManager, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
const Updates = { reloadAsync: async () => { try { const m = require('expo-updates'); await m.reloadAsync(); } catch {} } };

export type Lang = 'ar' | 'en';
const ar = {
  appName: 'اسأل مهندس GIS', appNameEn: 'Ask GIS Engineer',
  home: 'الرئيسية', learn: 'التعلم', ask: 'اسأل المهندس', tools: 'الأدوات', account: 'حسابي',
  welcome: 'أهلاً', welcomeSub: 'تعلّم GIS والمساحة واسأل المهندس الذكي', search: 'ابحث في الدروس والأدوات', noResults: 'لا توجد نتائج',
  recent: 'شاهدتها مؤخراً', popular: 'مواضيع شائعة', paths: 'مسارات تعلم مقترحة', featured: 'مشاريع عملية مميزة', quick: 'وصول سريع', seeAll: 'عرض الكل',
  askShortcut: 'اسأل مهندس GIS الذكي', askShortcutSub: 'اسأل بالعربي أو الإنجليزي وارفع لقطة شاشة للخطأ',
  courses: 'الكورسات', lessons: 'الدروس', projects: 'المشاريع العملية', lesson: 'درس', minutes: 'دقيقة', steps: 'الخطوات', related: 'دروس مرتبطة', video: 'فيديو', openVideo: 'فتح الفيديو',
  bookmark: 'حفظ', bookmarked: 'محفوظ', markDone: 'تم إنهاء الدرس', done: 'مكتمل', progress: 'التقدم',
  beginner: 'مبتدئ', intermediate: 'متوسط', advanced: 'متقدم', premium: 'مدفوع', free: 'مجاني',
  requiredData: 'البيانات المطلوبة', objectives: 'أهداف التعلم', expected: 'النتيجة المتوقعة', description: 'الوصف', reference: 'مرجع',
  chats: 'المحادثات', newChat: 'محادثة جديدة', rename: 'إعادة تسمية', delete: 'حذف', cancel: 'إلغاء', save: 'حفظ', confirmDelete: 'تأكيد الحذف؟', copy: 'نسخ', copied: 'تم النسخ', regenerate: 'إعادة توليد', send: 'إرسال',
  typeQuestion: 'اكتب سؤالك عن GIS...', attachImage: 'إرفاق صورة', attachShot: 'إرفاق لقطة شاشة', thinking: 'المهندس يكتب...', report: 'إبلاغ عن الإجابة', reportSent: 'تم إرسال البلاغ',
  aiNotReady: 'خدمة الذكاء الاصطناعي غير مفعّلة بعد. راجع إعداد Firebase والـ Functions في ملف README.', aiLimit: 'وصلت للحد اليومي للأسئلة المجانية. رقّ حسابك للمزيد.', loginForAI: 'سجّل دخولك أو ادخل كضيف لاستخدام المساعد.',
  privacyShot: 'الصور تُرفع لحسابك فقط وتُستخدم لتحليل سؤالك. لا تشارك بيانات حساسة.',
  areaCalc: 'حاسبة المساحة', distCalc: 'حاسبة المسافة', coordConv: 'محوّل الإحداثيات', gps: 'موقعي GPS', map: 'الخريطة',
  value: 'القيمة', from: 'من', to: 'إلى', result: 'النتيجة', calc: 'احسب', fqs: 'فدان / قيراط / سهم', fedRule: '١ فدان = ٤٢٠٠ م²  |  ١ فدان = ٢٤ قيراط  |  ١ قيراط = ١٧٥ م²',
  m2: 'متر مربع', km2: 'كيلومتر مربع', ha: 'هكتار', acre: 'أكر', feddan: 'فدان', qirat: 'قيراط', sahm: 'سهم',
  geographic: 'جغرافية (خط عرض/طول)', projected: 'مسقطة (E/N بالمتر)', pointA: 'النقطة الأولى', pointB: 'النقطة الثانية', lat: 'خط العرض', lon: 'خط الطول', easting: 'Easting (م)', northing: 'Northing (م)',
  distance: 'المسافة', bearing: 'الاتجاه', projNote: 'المسافة المستوية صحيحة فقط إذا كانت النقطتان في نفس نظام الإحداثيات المسقط ونفس المنطقة.', geoNote: 'المسافة على سطح كرة (Haversine) تقريبية؛ للدقة العالية استخدم حسابات على الإهليلج.',
  datum: 'المرجع (Datum)', utmZone: 'منطقة UTM (1-60)', hemisphere: 'نصف الكرة', north: 'شمال', south: 'جنوب', dd: 'درجات عشرية', dms: 'درجات/دقائق/ثواني', utm: 'UTM',
  datumOnlyWgs: 'يدعم التطبيق WGS84 فقط. إحداثيات أي مرجع محلي آخر تحتاج تحويل مرجعي صحيح (Geographic Transformation) قبل استخدام هذه الأداة، ولن نخمّن معاملات تحويل.',
  egyptZones: 'مصر تقع تقريباً في المنطقتين 35 و 36 (ويمتد جزء صغير للمنطقة 34). تحقق من منطقتك قبل التحويل.', zoneRequired: 'اكتب رقم منطقة UTM صحيحاً بين 1 و 60', invalid: 'قيمة غير صالحة',
  getLocation: 'احصل على موقعي', accuracy: 'الدقة', saveLoc: 'حفظ الموقع', savedLocs: 'المواقع المحفوظة', permDenied: 'تم رفض إذن الموقع. فعّله من إعدادات الجهاز.', showOnMap: 'عرض على الخريطة', meters: 'متر',
  login: 'تسجيل الدخول', register: 'إنشاء حساب', email: 'البريد الإلكتروني', password: 'كلمة المرور', name: 'الاسم', forgot: 'نسيت كلمة المرور؟', resetSent: 'أرسلنا رابط إعادة التعيين إلى بريدك', guest: 'الدخول كضيف', logout: 'تسجيل الخروج',
  haveAccount: 'عندي حساب', noAccount: 'ليس لدي حساب', pwShort: 'كلمة المرور 6 أحرف على الأقل', emailBad: 'بريد غير صالح', authErr: 'تعذر تنفيذ العملية. تحقق من البيانات.',
  profile: 'الملف الشخصي', changePhoto: 'تغيير الصورة', savedLessons: 'الدروس المحفوظة', savedChats: 'المحادثات المحفوظة', settings: 'الإعدادات', adminPanel: 'لوحة الإدارة', subscription: 'الاشتراك', guestNote: 'أنت داخل كضيف. أنشئ حساباً لحفظ تقدمك ومحادثاتك.',
  language: 'اللغة', theme: 'المظهر', system: 'حسب الجهاز', light: 'فاتح', dark: 'داكن', notifications: 'الإشعارات', notifNote: 'تفضيلات محفوظة على الجهاز. إرسال الإشعارات يتطلب إعداد FCM لاحقاً.', deleteAccount: 'حذف الحساب', privacy: 'سياسة الخصوصية', terms: 'شروط الاستخدام', about: 'عن التطبيق', contact: 'تواصل مع الدعم', restartNeeded: 'سيُعاد تشغيل التطبيق لتطبيق اللغة.',
  plan: 'الخطة', planFree: 'مجانية', planPremium: 'Premium', freeQuota: 'أسئلة AI المجانية يومياً', premiumInfo: 'اشتراك Premium: أسئلة AI أكثر وكورسات متقدمة. الدفع غير مفعّل حتى يتم ربط مزود دفع (Google Play Billing / RevenueCat).', payNotReady: 'الدفع غير مفعّل بعد.', lockedPremium: 'هذا المحتوى ضمن Premium.',
  admin: 'لوحة الإدارة', manageCourses: 'الكورسات', manageLessons: 'الدروس', manageProjects: 'المشاريع', manageCategories: 'التصنيفات', manageUsers: 'المستخدمون', reportsTitle: 'بلاغات إجابات AI', add: 'إضافة', edit: 'تعديل', publish: 'منشور', uploadImage: 'رفع صورة', importSeed: 'استيراد المحتوى المدمج إلى Firestore', importDone: 'تم الاستيراد', notAdmin: 'غير مصرح لك.', resolve: 'تم الحل',
  offline: 'المحتوى الأساسي متاح بدون إنترنت.', loading: 'جارِ التحميل...', error: 'حدث خطأ', retry: 'إعادة المحاولة', fbMissing: 'Firebase غير مُعد. أضف ملف .env (راجع README). التطبيق يعمل بالمحتوى المدمج والأدوات فقط.',
  disclaimer: 'تنبيه: المساعد الذكي قد يخطئ. راجع الأوامر المهمة والتحويلات المرجعية قبل الاعتماد عليها في عمل رسمي.',
};
type Dict = typeof ar;
const en: Dict = {
  appName: 'Ask GIS Engineer', appNameEn: 'اسأل مهندس GIS',
  home: 'Home', learn: 'Learn', ask: 'Ask Engineer', tools: 'Tools', account: 'Account',
  welcome: 'Welcome', welcomeSub: 'Learn GIS and surveying, and ask the AI engineer', search: 'Search lessons and tools', noResults: 'No results',
  recent: 'Recently viewed', popular: 'Popular topics', paths: 'Recommended learning paths', featured: 'Featured projects', quick: 'Quick access', seeAll: 'See all',
  askShortcut: 'Ask the AI GIS Engineer', askShortcutSub: 'Ask in Arabic or English and upload a screenshot of your error',
  courses: 'Courses', lessons: 'Lessons', projects: 'Practical projects', lesson: 'Lesson', minutes: 'min', steps: 'Steps', related: 'Related lessons', video: 'Video', openVideo: 'Open video',
  bookmark: 'Save', bookmarked: 'Saved', markDone: 'Mark lesson complete', done: 'Completed', progress: 'Progress',
  beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced', premium: 'Premium', free: 'Free',
  requiredData: 'Required data', objectives: 'Learning objectives', expected: 'Expected result', description: 'Description', reference: 'Reference',
  chats: 'Conversations', newChat: 'New conversation', rename: 'Rename', delete: 'Delete', cancel: 'Cancel', save: 'Save', confirmDelete: 'Confirm delete?', copy: 'Copy', copied: 'Copied', regenerate: 'Regenerate', send: 'Send',
  typeQuestion: 'Type your GIS question...', attachImage: 'Attach image', attachShot: 'Attach screenshot', thinking: 'Engineer is typing...', report: 'Report answer', reportSent: 'Report sent',
  aiNotReady: 'The AI service is not enabled yet. See the Firebase/Functions setup in the README.', aiLimit: 'You reached the daily free question limit. Upgrade for more.', loginForAI: 'Sign in or continue as guest to use the assistant.',
  privacyShot: 'Images are uploaded to your account only and used to analyze your question. Do not share sensitive data.',
  areaCalc: 'Area calculator', distCalc: 'Distance calculator', coordConv: 'Coordinate converter', gps: 'My GPS location', map: 'Map',
  value: 'Value', from: 'From', to: 'To', result: 'Result', calc: 'Calculate', fqs: 'Feddan / Qirat / Sahm', fedRule: '1 feddan = 4200 m²  |  1 feddan = 24 qirat  |  1 qirat = 175 m²',
  m2: 'Square meter', km2: 'Square km', ha: 'Hectare', acre: 'Acre', feddan: 'Feddan', qirat: 'Qirat', sahm: 'Sahm',
  geographic: 'Geographic (lat/lon)', projected: 'Projected (E/N in meters)', pointA: 'Point A', pointB: 'Point B', lat: 'Latitude', lon: 'Longitude', easting: 'Easting (m)', northing: 'Northing (m)',
  distance: 'Distance', bearing: 'Bearing', projNote: 'Planar distance is valid only if both points share the same projected CRS and zone.', geoNote: 'Spherical (Haversine) distance is approximate; use ellipsoidal methods for high precision.',
  datum: 'Datum', utmZone: 'UTM zone (1-60)', hemisphere: 'Hemisphere', north: 'North', south: 'South', dd: 'Decimal degrees', dms: 'Deg/Min/Sec', utm: 'UTM',
  datumOnlyWgs: 'The app supports WGS84 only. Coordinates in any other local datum need a proper geographic transformation first; we never guess transformation parameters.',
  egyptZones: 'Egypt lies roughly in UTM zones 35 and 36 (a small part in 34). Verify your zone before converting.', zoneRequired: 'Enter a valid UTM zone from 1 to 60', invalid: 'Invalid value',
  getLocation: 'Get my location', accuracy: 'Accuracy', saveLoc: 'Save location', savedLocs: 'Saved locations', permDenied: 'Location permission denied. Enable it in device settings.', showOnMap: 'Show on map', meters: 'm',
  login: 'Sign in', register: 'Create account', email: 'Email', password: 'Password', name: 'Name', forgot: 'Forgot password?', resetSent: 'We sent a reset link to your email', guest: 'Continue as guest', logout: 'Sign out',
  haveAccount: 'I have an account', noAccount: 'I have no account', pwShort: 'Password must be at least 6 characters', emailBad: 'Invalid email', authErr: 'Could not complete. Check your details.',
  profile: 'Profile', changePhoto: 'Change photo', savedLessons: 'Saved lessons', savedChats: 'Saved conversations', settings: 'Settings', adminPanel: 'Admin dashboard', subscription: 'Subscription', guestNote: 'You are a guest. Create an account to keep your progress and chats.',
  language: 'Language', theme: 'Theme', system: 'System', light: 'Light', dark: 'Dark', notifications: 'Notifications', notifNote: 'Preference stored on device. Sending notifications needs FCM setup later.', deleteAccount: 'Delete account', privacy: 'Privacy policy', terms: 'Terms of service', about: 'About', contact: 'Contact support', restartNeeded: 'The app will restart to apply the language.',
  plan: 'Plan', planFree: 'Free', planPremium: 'Premium', freeQuota: 'free AI questions per day', premiumInfo: 'Premium: more AI questions and advanced courses. Payments are not active until a payment provider (Google Play Billing / RevenueCat) is configured.', payNotReady: 'Payments are not active yet.', lockedPremium: 'This content is Premium.',
  admin: 'Admin dashboard', manageCourses: 'Courses', manageLessons: 'Lessons', manageProjects: 'Projects', manageCategories: 'Categories', manageUsers: 'Users', reportsTitle: 'Reported AI answers', add: 'Add', edit: 'Edit', publish: 'Published', uploadImage: 'Upload image', importSeed: 'Import bundled content into Firestore', importDone: 'Imported', notAdmin: 'Not authorized.', resolve: 'Resolved',
  offline: 'Core content works offline.', loading: 'Loading...', error: 'Something went wrong', retry: 'Retry', fbMissing: 'Firebase is not configured. Add a .env file (see README). The app runs with bundled content and tools only.',
  disclaimer: 'Note: the AI assistant can make mistakes. Verify important commands and datum transformations before relying on them in official work.',
};
const dicts = { ar, en };
export type TKey = keyof Dict;
const Ctx = createContext<{ lang: Lang; t: (k: TKey) => string; setLang: (l: Lang) => void; rtl: boolean }>({ lang: 'ar', t: k => ar[k], setLang: () => {}, rtl: true });
export const useI18n = () => useContext(Ctx);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(I18nManager.isRTL ? 'ar' : 'en');
  useEffect(() => {
    AsyncStorage.getItem('lang').then(async v => {
      const want: Lang = (v as Lang) || 'ar';
      if (!v) await AsyncStorage.setItem('lang', want);
      const wantRtl = want === 'ar';
      if (I18nManager.isRTL !== wantRtl) { I18nManager.allowRTL(wantRtl); I18nManager.forceRTL(wantRtl); try { await Updates.reloadAsync(); } catch {} }
      setLangState(want);
    });
  }, []);
  const setLang = async (l: Lang) => {
    await AsyncStorage.setItem('lang', l); setLangState(l);
    const wantRtl = l === 'ar';
    if (I18nManager.isRTL !== wantRtl) {
      I18nManager.allowRTL(wantRtl); I18nManager.forceRTL(wantRtl);
      Alert.alert(dicts[l].language, dicts[l].restartNeeded, [{ text: 'OK', onPress: () => Updates.reloadAsync().catch(() => {}) }]);
    }
  };
  return <Ctx.Provider value={{ lang, t: k => dicts[lang][k], setLang, rtl: lang === 'ar' }}>{children}</Ctx.Provider>;
}
export type Bi = { ar: string; en: string };
export const pick = (b: Bi | undefined, lang: Lang) => (b ? b[lang] || b.ar || b.en : '');
