<div dir="rtl">

# فاتورة

</div>

# Invoice AR

> **تطبيق فواتير عربي يعمل بدون إنترنت للعاملين بالحساب الحر والمحلات الصغيرة.**
>
> An Arabic invoicing app that works offline, for freelancers and small shops.

**نسخة مباشرة / Live demo:** https://younus-ms.github.io/invoice-ar/

<div dir="rtl">

## عن المشروع

تطبيق فواتير عربي بواجهة واحدة ونسختين: نسخة ملف محلي تفتح في المتصفح وتحفظ الفواتير في ملف تختاره أنت، ونسخة خادم بمستخدمين وتسجيل دخول وقاعدة بيانات. بيعمل فواتير بعملاء وأصناف محفوظة، ضريبة وخصم، معاينة وطباعة PDF، وتصدير CSV. موجّه للعاملين بالحساب الحر وأصحاب المحلات الصغيرة اللي عايزين فواتير مرتبة بدون اشتراك ولا إنترنت.

</div>

## About

An Arabic invoicing app with one interface and two editions: a local-file edition that runs in the browser and saves invoices into a file you pick, and a server edition with users, sign-in and a database. It creates invoices with saved clients and items, VAT and discount, PDF preview and print, and CSV export. Made for freelancers and small-shop owners who want tidy invoices with no subscription and no internet.

<div dir="rtl">

## لقطات من التطبيق

</div>

<table>
<tr><td align="center"><img src="docs/screenshots/01-login.png" width="440" alt="Server edition sign-in"><br><sub>دخول نسخة الخادم · Server edition sign-in</sub></td><td align="center"><img src="docs/screenshots/02-invoices.png" width="440" alt="Invoice list"><br><sub>قائمة الفواتير · Invoice list</sub></td></tr>
<tr><td align="center"><img src="docs/screenshots/03-editor.png" width="440" alt="New invoice"><br><sub>إنشاء فاتورة · New invoice</sub></td><td align="center"><img src="docs/screenshots/04-editor-filled.png" width="440" alt="Lines, client and VAT"><br><sub>بنود وعميل وضريبة · Lines, client and VAT</sub></td></tr>
<tr><td align="center"><img src="docs/screenshots/05-preview.png" width="440" alt="PDF preview"><br><sub>معاينة وطباعة PDF · PDF preview</sub></td><td align="center"><img src="docs/screenshots/06-mobile.png" width="440" alt="Mobile view"><br><sub>على الموبايل · Mobile view</sub></td></tr>
</table>

<div dir="rtl">

## المزايا

- فواتير ببنود متعددة، خصم نسبة أو مبلغ، وضريبة قابلة للتعديل
- عملاء وأصناف محفوظة لإدخال أسرع
- معاينة وطباعة PDF بمقاس A4
- تصدير CSV وحساب الإجماليات بالعربي
- نسخة خادم: تسجيل دخول، عزل بيانات كل مستخدم، نسخ احتياطي واستعادة
- تطبيق ويب تقدمي (PWA) يعمل أوفلاين

</div>

## Features

- Multi-line invoices, percent or fixed discount, editable VAT
- Saved clients and items for faster entry
- A4 PDF preview and print
- CSV export and totals written out in Arabic
- Server edition: sign-in, per-user data isolation, backup and restore
- Installable PWA that works offline

<div dir="rtl">

## التشغيل

</div>

```bash
# ملف محلي (النسخة المباشرة)
node build.mjs && open dist/file/index.html

# نسخة خادم
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='change-me' node server/server.js
```

<div dir="rtl">

النسخة المباشرة على GitHub Pages هي نسخة الملف المحلي. الصور فوق من نسخة الخادم.

</div>

The live GitHub Pages build is the local-file edition. The screenshots above are the server edition.

## Tech stack

JavaScript (vanilla), Node.js, node:sqlite, Service Worker / PWA

---

<div dir="rtl">

التوثيق التفصيلي السابق (واجهات API، الأمان، تفاصيل البناء) محفوظ كما هو في [`docs/README-full.md`](docs/README-full.md).

</div>

**Full previous documentation** (API, security notes, build details) is preserved in [`docs/README-full.md`](docs/README-full.md).

---

<div dir="rtl">

الملفات التنفيذية الجاهزة (APK / HTML مبني / ZIP) تُطلب من صاحب المشروع.

</div>
