# فاتورة — نسخة الخادم (server edition)

هذه الحزمة هي نسخة الخادم كاملة: واجهة الفواتير + قاعدة بيانات SQLite + تسجيل دخول.

## المتطلبات

Node 22.5 أو أحدث (يستخدم وحدة `node:sqlite` المدمجة، بدون أي حزم خارجية).
تأكد بالأمر: `node -v`

## التشغيل (من داخل هذا المجلد)

```bash
node server.js adduser you@example.com     # أول مرة فقط: إنشاء مستخدم
./start.sh                                 # لينكس / ماك
start-windows.bat                          # ويندوز: دبل كليك
```

ثم افتح http://localhost:4173 وسجّل الدخول بالبريد وكلمة المرور.

للاستخدام من الهاتف على نفس شبكة الواي فاي:

```bash
HOST=0.0.0.0 ./start.sh
```

(على ويندوز: `set HOST=0.0.0.0` ثم `node server.js`، وافتح `http://<ip-اللابتوب>:4173` من الهاتف.)

## الأوامر

```bash
node server.js adduser <email>     # إضافة مستخدم
node server.js passwd <email>      # تغيير كلمة المرور (يُنهي كل الجلسات)
node server.js users               # قائمة المستخدمين
node server.js backup              # نسخة احتياطية مؤرخة
```

## أين البيانات

- قاعدة البيانات: `data/invoices.db`
- النسخ الاحتياطية: `data/backups/invoices-YYYY-MM-DD_HH-MM-SS.db`

## نقل القاعدة إلى جهاز آخر

1. `node server.js backup` — ينتج ملفًا واحدًا كاملًا (متسق حتى والخادم يعمل).
2. انسخ هذا الملف إلى الجهاز الجديد باسم `data/invoices.db`.
3. شغّل الخادم: المستخدمون وكلمات المرور وكل الفواتير داخل الملف.

## متغيرات اختيارية

`PORT` (4173) · `HOST` (127.0.0.1) · `DATA_DIR` · `SESSION_DAYS` (7)

## الأمان

كلمات المرور بـ scrypt مع ملح لكل مستخدم، جلسات في القاعدة تنتهي بعد 7 أيام وتُحذف عند الانتهاء، كوكي `HttpOnly` و`SameSite=Strict`، رفض الطلبات من أصل آخر، رفض غير JSON، حد لحجم الطلب، حد لمحاولات الدخول الفاشلة، رؤوس أمان، واستعلامات SQL بمعاملات. كل مستخدم يرى بياناته فقط.

---

## English (quick start)

Needs Node 22.5+ (built-in `node:sqlite`, no packages).

```bash
node server.js adduser you@example.com
./start.sh            # or start-windows.bat on Windows
```

Open http://localhost:4173 and sign in. `HOST=0.0.0.0 ./start.sh` to reach it from a phone on the same network.

Data: `data/invoices.db`. Backups: `data/backups/`. Move the database by running `node server.js backup` and copying that single file to the new machine as `data/invoices.db`.
