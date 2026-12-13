# فاتورة — Invoice AR (v2)

تطبيق فواتير عربي للعاملين بالحساب الحر والمحلات الصغيرة. **نسختان** بواجهة واحدة وبيانات واحدة:

| | نسخة الخادم | نسخة الملف المحلي |
|---|---|---|
| أين البيانات | قاعدة بيانات SQLite على جهاز يشغّل Node | ملف JSON تختاره أنت |
| الدخول | بريد وكلمة مرور، جلسات بتنتهي | لا حساب |
| متعدد الأجهزة | نعم، على نفس الشبكة/الخادم | لا (الملف على جهازك، أو على Drive لمزامنته يدويًا) |
| نسخة احتياطية | زر + أمر `backup` | الملف نفسه (انسخه) |
| الأنسب لـ | محل عنده جهاز/لابتوب يشغّل الخادم، أو أكثر من شخص | شخص واحد يريد ملفًا يملكه ويتنقل به |

الواجهة والميزات واحدة في النسختين: بنود، خصم، ضريبة قيمة مضافة قابلة للتعديل (الافتراضي 14%)، إجمالي لحظي مع **المبلغ بالحروف بالعربية**، ترقيم مرن، عملاء وأصناف محفوظة، سجل فواتير مع بحث وحالة، تصدير PDF بترتيب عربي صحيح على A4، تصدير CSV، عربي أولًا مع تبديل إنجليزي، وضع فاتح وداكن.

---

## العربية

### ١) نسخة الخادم (Node + SQLite)

**المتطلبات:** Node 22.5 أو أحدث (يستخدم وحدة `node:sqlite` المدمجة، بدون أي حزم خارجية).

**التشغيل:**

```bash
cd invoice-ar-server
node server/server.js adduser you@example.com     # أول مرة: أنشئ مستخدمًا
./start.sh                                        # لينكس/ماك
start-windows.bat                                 # ويندوز (دبل كليك)
```

ثم افتح `http://localhost:4173` وسجّل الدخول.

المتغيرات (اختيارية): `PORT` (4173)، `HOST` (127.0.0.1 — اجعله `0.0.0.0` للوصول من الهاتف على نفس الشبكة)، `DATA_DIR`، `SESSION_DAYS` (7).

**الأوامر:**

```bash
node server/server.js adduser <email>      # إضافة مستخدم
node server/server.js passwd <email>       # تغيير كلمة المرور (يُنهي كل الجلسات)
node server/server.js users                # قائمة المستخدمين
node server/server.js backup               # نسخة احتياطية مؤرخة للقاعدة
```

**أين البيانات:** `server/data/invoices.db` (قاعدة SQLite) والنسخ في `server/data/backups/`.

**نقل القاعدة إلى جهاز آخر:**
1. `node server/server.js backup` — ينتج ملفًا واحدًا كاملًا `data/backups/invoices-YYYY-MM-DD_HH-MM-SS.db` (نسخة متسقة حتى والخادم يعمل).
2. انسخ هذا الملف إلى الجهاز الجديد باسم `server/data/invoices.db`.
3. شغّل الخادم. المستخدمون وكلمات المرور والفواتير كلها داخل الملف.
   (أو أوقف الخادم وانسخ `invoices.db` مع ملفي `-wal` و`-shm` إن وجدا.)

**الأمان في هذه النسخة:** كلمات المرور مُخزَّنة بـ scrypt مع ملح لكل مستخدم، جلسات في قاعدة البيانات بتنتهي بعد 7 أيام وتُحذف عند الانتهاء، كوكي `HttpOnly` و`SameSite=Strict`، رفض الطلبات القادمة من أصل آخر، رفض غير JSON، حد لحجم الطلب، حد لمحاولات الدخول الفاشلة، رؤوس أمان (CSP, X-Frame-Options)، وكل استعلامات SQL بمعاملات (لا حقن). كل مستخدم يرى مستنده فقط.

### ٢) نسخة الملف المحلي

**الطريقة (أندرويد كروم، كروم/إيدج على الكمبيوتر):** افتح `invoice-file.html` أو مجلد `file/`، اختر **إنشاء ملف بيانات** مرة واحدة، وبعدها يُحفظ كل تعديل تلقائيًا في الملف نفسه، وعند فتح التطبيق مرة أخرى يُعاد فتح نفس الملف (قد يطلب المتصفح تأكيد الوصول مرة واحدة).

**على سفاري في الآيفون:** سفاري لا يسمح للصفحة بالكتابة في ملف، فيظهر وضع **حفظ يدوي** واضح على الشاشة: زر «حفظ الملف» ينزّل ملف JSON، وزر «فتح ملف بيانات» يفتحه في المرة القادمة، وشريط أعلى الشاشة يظل يقول «التغييرات لم تُحفظ» حتى تحفظ. لا يوجد حفظ تلقائي ولا تخزين صامت في المتصفح.

### ما تم اختباره (النسختان)

- **٢١ اختبار وحدة** للحساب: البنود، الخصم، الضريبة، التقريب، المبلغ بالحروف، ترميز CSV.
- **١٨ اختبار API** على خادم حقيقي: تسجيل الدخول، كلمة مرور خاطئة، تحديد المحاولات، انتهاء الجلسة وحذفها، تغيير كلمة المرور يُنهي الجلسات، عزل بيانات مستخدم عن آخر، رفض المراجعة القديمة (409)، رفض المستندات غير الصالحة، رفض الطلبات من أصل آخر، رفض غير JSON، محاولة حقن SQL، منع الخروج من مجلد الملفات، النسخ الاحتياطي وقراءته، حد الحجم.
- **٣٠ فحصًا في متصفح حقيقي:** تسجيل الدخول عبر الواجهة، إنشاء فاتورة وحفظها ثم قراءتها من الـAPI، بقاؤها بعد إعادة التحميل، الخروج، نسخة الملف: اختيار الملف، الحفظ التلقائي داخل الملف، إعادة فتحه بعد إعادة التحميل، ووضع الآيفون اليدوي (تنزيل الملف ثم فتحه واستعادة الفاتورة). ومراجعة صفحات PDF المُصدَّرة بالعين.

### ما لم يُختبر

- **مُنتقي الملفات الحقيقي في نظام التشغيل** لا يمكن تشغيله آليًا؛ مسار File System Access اختُبر بمقبض ملف مطابق للمواصفة (يكتب ويقرأ ملفًا فعليًا) وليس بنافذة النظام نفسها.
- لم يُجرَّب على آيفون فعلي، ولا على ويندوز فعلي (سكربت `.bat` مكتوب ومراجع لكنه لم يُنفَّذ على ويندوز).
- لا مزامنة تلقائية بين جهازين في نسخة الملف المحلي.

### البناء من المصدر

```bash
npm i                 # مرة واحدة (puppeteer-core لفحص المتصفح)
npm test              # اختبارات الحساب
node build.mjs        # dist/invoice-file.html + dist/file/ + server/public/
node --test test/server.test.cjs
node test/browser-v2.mjs
```

هيكل المشروع:

```
src/core.js       الحساب والمبلغ بالحروف (يعمل في المتصفح وفي Node)
src/app.js        الواجهة: الشاشات، المحرر، ورقة A4
src/store.js      التخزين: خادم أو ملف (File System Access / حفظ يدوي)
src/styles.css    التنسيقات + الطباعة
server/           الخادم: server.js، db.js، public/، start.sh، start-windows.bat
android/          غلاف WebView قديم (النسخة الأولى بلا صلاحيات)
test/             اختبارات الوحدة، اختبارات الـAPI، فحص المتصفح
```

---

## English

### Which edition

- **Server edition** — Node + SQLite, real login, one database, works from more than one device on the same machine or LAN. Best when a shop has a laptop or small server that can stay on.
- **Local-file edition** — the data is a JSON file the user picks. Automatic saving through the File System Access API on Android Chrome and desktop Chrome/Edge; on iOS Safari (no such API) an explicit save/open mode with a clear on-screen warning. Best for one person who wants a file they own.

The UI and features are identical: line items, discount, configurable VAT (default 14%), live total with the amount in Arabic words, flexible numbering, saved clients and items, invoice history with search and status, clean A4 PDF with correct RTL shaping, CSV export, Arabic-first with an English switch, light and dark themes.

### Server edition

Needs Node 22.5 or newer (uses the built-in `node:sqlite`; no external packages).

```bash
cd invoice-ar-server
node server/server.js adduser you@example.com
./start.sh                # or start-windows.bat on Windows
```

Open http://localhost:4173 and sign in. Optional env: `PORT`, `HOST` (set `0.0.0.0` to reach it from a phone on the same network), `DATA_DIR`, `SESSION_DAYS`.

Commands: `adduser <email>`, `passwd <email>` (ends every session), `users`, `backup`.

Data lives in `server/data/invoices.db`, backups in `server/data/backups/`.

**Moving the database to another machine:** run `backup`, copy the produced single-file `.db` to the new machine as `server/data/invoices.db`, start the server. Users, password hashes and invoices all travel inside that file. (Or stop the server and copy `invoices.db` together with its `-wal` and `-shm` files.)

**Security:** scrypt password hashing with a per-user salt, sessions stored in the database and expired after 7 days (and deleted on expiry), `HttpOnly` + `SameSite=Strict` cookie, same-origin enforcement and JSON-only writes for mutations, request size limits, failed-login rate limiting, security headers (CSP, X-Frame-Options), parameterized SQL throughout. Each user can only read and write their own document.

### Local-file edition

Open `invoice-file.html` (or the `file/` folder) in Chrome or Edge: pick **Create a data file** once. Every change is written to that file automatically, and the file reopens next time (the browser may ask once for permission again).

Safari on iOS cannot write to a chosen file, so the app switches to a visible **manual save** mode: "Save file" downloads the JSON, "Open a data file" restores it, and the bar at the top keeps saying the changes are not saved until you do. There is no automatic saving and no silent browser storage in this mode.

### Tested

21 unit tests (money, VAT, rounding, Arabic words, CSV), 18 API tests against a real server (login, wrong password, rate limiting, session expiry and deletion, password change ending sessions, per-user isolation, stale revision 409, invalid documents, cross-origin and non-JSON refusal, SQL-injection attempt, directory traversal, backup and restore, size limits), and 30 browser checks covering both editions end to end, plus a visual review of the exported PDF pages.

### Not tested

- The real OS file picker cannot be automated; the File System Access path was driven through a contract-compatible file handle that really reads and writes a file, not through the native dialog.
- No physical iPhone and no real Windows machine; the `.bat` is written and reviewed but was not executed on Windows.
- No automatic sync between two machines in the local-file edition.

### Building

```bash
npm i                 # once, for puppeteer-core
npm test              # money tests
node build.mjs        # dist/invoice-file.html + dist/file/ + server/public/
node --test test/server.test.cjs
node test/browser-v2.mjs
```

### License

App code: yours. Bundled font: Noto Sans Arabic, SIL Open Font License 1.1.
