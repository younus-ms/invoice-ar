/* ============================================================
   فاتورة — offline invoice app for freelancers and small shops.
   Vanilla JS, no build step needed at runtime, no network calls.
   ============================================================ */
(function () {
  'use strict';
  var C = window.Core;

  /* ================= i18n ================= */
  var STR = {
    ar: {
      appName: 'فاتورة', tagline: 'فواتير احترافية، بدون إنترنت',
      tabInvoices: 'الفواتير', tabClients: 'العملاء', tabItems: 'الأصناف', tabSettings: 'الإعدادات',
      newInvoice: 'فاتورة جديدة', search: 'ابحث بالرقم أو العميل أو الملاحظات',
      all: 'الكل', paid: 'مدفوعة', unpaid: 'غير مدفوعة', partial: 'مدفوعة جزئيًا',
      statCount: 'عدد الفواتير', statTotal: 'إجمالي الفواتير', statPaid: 'المحصّل', statDue: 'المستحق',
      emptyInvoices: 'لا توجد فواتير بعد', emptyInvoicesHint: 'اضغط «فاتورة جديدة» لإنشاء أول فاتورة.',
      emptyClients: 'لا يوجد عملاء محفوظون', emptyClientsHint: 'أضف عميلًا ليظهر تلقائيًا في الفواتير القادمة.',
      emptyItems: 'لا توجد أصناف محفوظة', emptyItemsHint: 'أضف أصنافًا متكررة لتضيفها للفاتورة بضغطة.',
      noResults: 'لا نتائج مطابقة', 
      invoice: 'فاتورة', invoiceNo: 'رقم الفاتورة', issueDate: 'تاريخ الفاتورة', dueDate: 'تاريخ الاستحقاق',
      client: 'العميل', chooseClient: 'اختر من العملاء', newClient: 'عميل جديد',
      clientName: 'اسم العميل', phone: 'الهاتف', email: 'البريد الإلكتروني', address: 'العنوان', taxId: 'الرقم الضريبي',
      lineItems: 'البنود', desc: 'الوصف', qty: 'الكمية', price: 'سعر الوحدة', lineTotal: 'الإجمالي', unit: 'الوحدة',
      addLine: 'إضافة بند', fromCatalog: 'من الأصناف', removeLine: 'حذف',
      discount: 'الخصم', discountType: 'نوع الخصم', percent: 'نسبة %', amount: 'مبلغ',
      vat: 'ضريبة القيمة المضافة', vatRate: 'النسبة %', enableVat: 'تطبيق الضريبة',
      notes: 'ملاحظات', terms: 'شروط الدفع', payment: 'السداد',
      subtotal: 'المجموع الفرعي', beforeVat: 'الإجمالي قبل الضريبة', total: 'الإجمالي المستحق',
      paidAmount: 'المدفوع', remaining: 'المتبقي', status: 'الحالة',
      save: 'حفظ', cancel: 'إلغاء', edit: 'تعديل', del: 'حذف', duplicate: 'نسخ', print: 'طباعة / PDF',
      back: 'رجوع', preview: 'معاينة', close: 'إغلاق', confirm: 'تأكيد',
      confirmDeleteInvoice: 'حذف هذه الفاتورة نهائيًا؟', confirmDeleteClient: 'حذف هذا العميل؟ الفواتير السابقة لن تتأثر.',
      confirmDeleteItem: 'حذف هذا الصنف من القائمة؟',
      confirmWipe: 'حذف كل الفواتير والعملاء والأصناف والإعدادات نهائيًا؟ لا يمكن التراجع.',
      saved: 'تم الحفظ', deleted: 'تم الحذف', copied: 'تم إنشاء نسخة',
      requiredClient: 'اسم العميل مطلوب', requiredLines: 'أضف بندًا واحدًا على الأقل',
      settings: 'الإعدادات', business: 'بيانات النشاط', businessName: 'اسم النشاط',
      logo: 'الشعار', uploadLogo: 'رفع شعار', removeLogo: 'إزالة',
      invoiceSettings: 'إعدادات الفواتير', numberPrefix: 'بادئة الترقيم', nextNumber: 'الرقم التالي',
      digits: 'عدد الخانات', resetYearly: 'تصفير الترقيم كل سنة', defaultTerms: 'شروط الدفع الافتراضية',
      termsDays: 'مدة السداد (أيام)', appearance: 'المظهر', language: 'اللغة', theme: 'الوضع',
      light: 'فاتح', dark: 'داكن', data: 'البيانات والنسخ الاحتياطي',
      exportJson: 'نسخة احتياطية (JSON)', importJson: 'استيراد نسخة', exportCsv: 'تصدير الفواتير CSV',
      wipe: 'حذف كل البيانات',
      dataWarning: 'البيانات محفوظة داخل هذا المتصفح فقط. مسح بيانات المتصفح أو حذف التطبيق يمسح كل الفواتير نهائيًا. احتفظ بنسخة احتياطية بانتظام.',
      installHint: 'للتثبيت على الآيفون: افتح الصفحة في Safari ← مشاركة ← إضافة إلى الشاشة الرئيسية.',
      backupSaved: 'تم تنزيل النسخة الاحتياطية', importDone: 'تم استيراد النسخة', importError: 'ملف النسخة غير صالح',
      storageFull: 'مساحة التخزين ممتلئة — صدّر نسخة احتياطية واحذف فواتير قديمة.',
      docTitle: 'فاتورة', billTo: 'فاتورة إلى', thanks: 'شكرًا لتعاملكم معنا',
      sheetDate: 'التاريخ', sheetDue: 'الاستحقاق', colDesc: 'الوصف', colQty: 'الكمية', colPrice: 'سعر الوحدة', colTotal: 'الإجمالي',
      currency: 'ج.م', vatLabel: 'ضريبة القيمة المضافة',
      addClient: 'إضافة عميل', addItem: 'إضافة صنف', editClient: 'تعديل عميل', editItem: 'تعديل صنف',
      itemDesc: 'وصف الصنف', defaultPrice: 'السعر الافتراضي', itemsCount: 'الأصناف', clientsCount: 'العملاء',
      open: 'فتح', actions: 'إجراءات', invoiceCount: 'فاتورة',
      draft: 'مسودة', statusOf: 'تغيير الحالة', markPaid: 'تعيين كمدفوعة', markUnpaid: 'تعيين كغير مدفوعة',
      paidMore: 'المدفوع أكبر من الإجمالي — تم ضبطه', nothingYet: 'ابدأ بإضافة بيانات نشاطك من الإعدادات',
      errTotal: 'تحقق من الأرقام', selectItem: 'اختر صنفًا', amountWords: 'المبلغ بالحروف',
      paidExceeds: 'المدفوع يتجاوز الإجمالي', invoiceSaved: 'تم حفظ الفاتورة',
      storage: 'التخزين', loginTitle: 'تسجيل الدخول', password: 'كلمة المرور', signIn: 'دخول',
      signOut: 'خروج', badLogin: 'البريد أو كلمة المرور غير صحيحة', signedInAs: 'مسجل الدخول',
      fileTitle: 'ملف البيانات', pickNewFile: 'إنشاء ملف بيانات', pickExistingFile: 'فتح ملف موجود',
      fileExplain: 'الفواتير تُحفظ في ملف على جهازك تختاره أنت، وليست في المتصفح. بعد كل تعديل يُحدَّث الملف تلقائيًا، وعند فتح التطبيق مرة أخرى يُعاد فتح نفس الملف.',
      grantTitle: 'إعادة الاتصال بملف البيانات', grant: 'السماح بالوصول',
      grantExplain: 'المتصفح يحتاج إذنك مرة أخرى للكتابة في ملف البيانات.',
      manualTitle: 'حفظ يدوي', manualExplain: 'متصفحك (سفاري على الآيفون) لا يسمح للصفحة بالكتابة في ملف مباشرة. هنا تحفظ الملف بنفسك بعد التعديلات، وتفتحه بنفسك في المرة القادمة. لا يوجد حفظ تلقائي في هذا الوضع.',
      manualOpen: 'فتح ملف بيانات', manualSave: 'حفظ الملف', startEmpty: 'بدء ملف جديد',
      manualUnsaved: 'تغييرات غير محفوظة', unsavedWarn: 'التغييرات لم تُحفظ بعد — اضغط «حفظ الملف»',
      savedNow: 'محفوظ', savingNow: 'جارٍ الحفظ…', saveError: 'تعذر الحفظ', retry: 'إعادة المحاولة',
      conflict: 'البيانات تغيّرت من مكان آخر', reload: 'إعادة تحميل',
      serverBackup: 'نسخة احتياطية للقاعدة', changeFile: 'تغيير الملف', autoSaveOn: 'حفظ تلقائي',
      loading: 'جارٍ التحميل…', loadError: 'تعذر تحميل البيانات', openFailed: 'تعذر فتح الملف',
      fileMode: 'ملف محلي', serverMode: 'نسخة الخادم', noFileYet: 'لم يُختر ملف بعد',
      signedIn: 'متصل', logoutDone: 'تم تسجيل الخروج',
      dataWarningServer: 'البيانات محفوظة في قاعدة بيانات الخادم. خُد نسخة احتياطية دوريًا من الزر أدناه أو بأمر backup.',
      dataWarningFile: 'البيانات محفوظة في ملف JSON على جهازك. لا يمسحها مسح بيانات المتصفح، لكن احتفظ بنسخة إضافية على Drive أو USB.', saveBeforeLeave: 'لم تُحفظ التغييرات. هل تريد المغادرة؟'
    },
    en: {
      appName: 'Invoice', tagline: 'Professional invoices, fully offline',
      tabInvoices: 'Invoices', tabClients: 'Clients', tabItems: 'Items', tabSettings: 'Settings',
      newInvoice: 'New invoice', search: 'Search by number, client or notes',
      all: 'All', paid: 'Paid', unpaid: 'Unpaid', partial: 'Partial',
      statCount: 'Invoices', statTotal: 'Invoiced', statPaid: 'Collected', statDue: 'Outstanding',
      emptyInvoices: 'No invoices yet', emptyInvoicesHint: 'Tap "New invoice" to create your first one.',
      emptyClients: 'No saved clients', emptyClientsHint: 'Add a client and it appears in future invoices.',
      emptyItems: 'No saved items', emptyItemsHint: 'Add repeated items to insert them with one tap.',
      noResults: 'No matching results',
      invoice: 'Invoice', invoiceNo: 'Invoice number', issueDate: 'Invoice date', dueDate: 'Due date',
      client: 'Client', chooseClient: 'Choose a client', newClient: 'New client',
      clientName: 'Client name', phone: 'Phone', email: 'Email', address: 'Address', taxId: 'Tax ID',
      lineItems: 'Line items', desc: 'Description', qty: 'Qty', price: 'Unit price', lineTotal: 'Amount', unit: 'Unit',
      addLine: 'Add item', fromCatalog: 'From items', removeLine: 'Remove',
      discount: 'Discount', discountType: 'Discount type', percent: 'Percent %', amount: 'Amount',
      vat: 'VAT', vatRate: 'Rate %', enableVat: 'Apply VAT',
      notes: 'Notes', terms: 'Payment terms', payment: 'Payment',
      subtotal: 'Subtotal', beforeVat: 'Total before VAT', total: 'Total due',
      paidAmount: 'Paid', remaining: 'Balance', status: 'Status',
      save: 'Save', cancel: 'Cancel', edit: 'Edit', del: 'Delete', duplicate: 'Duplicate', print: 'Print / PDF',
      back: 'Back', preview: 'Preview', close: 'Close', confirm: 'Confirm',
      confirmDeleteInvoice: 'Delete this invoice permanently?', confirmDeleteClient: 'Delete this client? Past invoices are unaffected.',
      confirmDeleteItem: 'Remove this item from the catalogue?',
      confirmWipe: 'Delete all invoices, clients, items and settings? This cannot be undone.',
      saved: 'Saved', deleted: 'Deleted', copied: 'Copy created',
      requiredClient: 'Client name is required', requiredLines: 'Add at least one line item',
      settings: 'Settings', business: 'Business details', businessName: 'Business name',
      logo: 'Logo', uploadLogo: 'Upload logo', removeLogo: 'Remove',
      invoiceSettings: 'Invoice settings', numberPrefix: 'Number prefix', nextNumber: 'Next number',
      digits: 'Digits', resetYearly: 'Reset numbering each year', defaultTerms: 'Default payment terms',
      termsDays: 'Payment term (days)', appearance: 'Appearance', language: 'Language', theme: 'Theme',
      light: 'Light', dark: 'Dark', data: 'Data and backup',
      exportJson: 'Backup (JSON)', importJson: 'Restore backup', exportCsv: 'Export invoices CSV',
      wipe: 'Delete all data',
      dataWarning: 'Data lives only in this browser. Clearing browser data or deleting the app erases every invoice permanently. Keep a backup.',
      installHint: 'To install on iPhone: open in Safari → Share → Add to Home Screen.',
      backupSaved: 'Backup downloaded', importDone: 'Backup restored', importError: 'That backup file is not valid',
      storageFull: 'Storage is full — export a backup and delete old invoices.',
      docTitle: 'INVOICE', billTo: 'Bill to', thanks: 'Thank you for your business',
      sheetDate: 'Date', sheetDue: 'Due', colDesc: 'Description', colQty: 'Qty', colPrice: 'Unit price', colTotal: 'Amount',
      currency: 'EGP', vatLabel: 'VAT',
      addClient: 'Add client', addItem: 'Add item', editClient: 'Edit client', editItem: 'Edit item',
      itemDesc: 'Item description', defaultPrice: 'Default price', itemsCount: 'Items', clientsCount: 'Clients',
      open: 'Open', actions: 'Actions', invoiceCount: 'invoices',
      draft: 'Draft', statusOf: 'Change status', markPaid: 'Mark as paid', markUnpaid: 'Mark as unpaid',
      paidMore: 'Paid amount was larger than the total — adjusted', nothingYet: 'Start with your business details in Settings',
      errTotal: 'Check the numbers', selectItem: 'Choose an item', amountWords: 'Amount in words',
      paidExceeds: 'Paid exceeds the total', invoiceSaved: 'Invoice saved',
      storage: 'Storage', loginTitle: 'Sign in', password: 'Password', signIn: 'Sign in',
      signOut: 'Sign out', badLogin: 'Wrong email or password', signedInAs: 'Signed in',
      fileTitle: 'Data file', pickNewFile: 'Create a data file', pickExistingFile: 'Open an existing file',
      fileExplain: 'Invoices are saved to a file on your device that you choose, not in the browser. The file is updated after every change and reopened next time you use the app.',
      grantTitle: 'Reconnect the data file', grant: 'Allow access',
      grantExplain: 'The browser needs your permission again to write to the data file.',
      manualTitle: 'Manual save', manualExplain: 'This browser (Safari on iPhone) does not let a page write to a file directly. You save the file yourself after changes and open it yourself next time. There is no automatic saving in this mode.',
      manualOpen: 'Open a data file', manualSave: 'Save file', startEmpty: 'Start a new file',
      manualUnsaved: 'Unsaved changes', unsavedWarn: 'Changes are not saved yet — tap "Save file"',
      savedNow: 'Saved', savingNow: 'Saving…', saveError: 'Could not save', retry: 'Retry',
      conflict: 'The data changed somewhere else', reload: 'Reload',
      serverBackup: 'Back up the database', changeFile: 'Change file', autoSaveOn: 'Auto-save',
      loading: 'Loading…', loadError: 'Could not load the data', openFailed: 'Could not open that file',
      fileMode: 'Local file', serverMode: 'Server edition', noFileYet: 'No file chosen yet',
      signedIn: 'Connected', logoutDone: 'Signed out',
      dataWarningServer: 'Data lives in the server database. Take a backup regularly with the button below or the backup command.',
      dataWarningFile: 'Data lives in a JSON file on your device. Clearing browser data will not delete it, but keep an extra copy on Drive or USB.', saveBeforeLeave: 'Unsaved changes. Leave anyway?'
    }
  };
  var lang = 'ar';
  function t(k) { return (STR[lang] && STR[lang][k]) || STR.ar[k] || k; }
  var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* ================= helpers ================= */
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function uid() {
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }
  function pad(n, w) { var s = String(n); while (s.length < (w || 2)) s = '0' + s; return s; }
  function isoLocal(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return isoLocal(new Date()); }
  function parseISO(iso) {
    var p = String(iso || '').split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2] || 1));
  }
  function addDays(iso, n) {
    var d = parseISO(iso); d.setDate(d.getDate() + (n || 0)); return isoLocal(d);
  }
  function fmtDate(iso) {
    if (!iso) return '—';
    var d = parseISO(iso);
    if (isNaN(d.getTime())) return esc(iso);
    return lang === 'ar'
      ? d.getDate() + ' ' + AR_MONTHS[d.getMonth()] + ' ' + d.getFullYear()
      : d.getDate() + ' ' + EN_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }
  function money(cents) { return C.formatCents(cents || 0) + ' ' + t('currency'); }
  function num(cents) { return C.formatCents(cents || 0, { thousands: '' }); }
  function bpFromInput(v) {
    var n = parseFloat(String(v || '').replace(',', '.'));
    if (!isFinite(n) || n < 0) n = 0;
    return Math.round(n * 100);
  }
  function statusPill(s) {
    var cls = s === 'paid' ? 'paid' : s === 'partial' ? 'partial' : 'unpaid';
    return '<span class="pill ' + cls + '">' + esc(t(s === 'paid' ? 'paid' : s === 'partial' ? 'partial' : 'unpaid')) + '</span>';
  }
  function toast(msg, kind) {
    var root = $('#toast-root');
    if (!root) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(function () { el.remove(); }, 2600);
  }

  /* ================= icons ================= */
  var ICONS = {
    moon: '<path d="M20.5 13.5A8.5 8.5 0 1 1 10.5 3.5a7 7 0 0 0 10 10Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>',
    back: '<path d="M9 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    printer: '<path d="M7 9V4h10v5"/><path d="M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><path d="M7 14h10v6H7z"/>',
    edit: '<path d="M4 20h4l10-10-4-4L4 16v4Z"/><path d="M14 6l4 4"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5H6a1 1 0 0 0-1 1v9"/>',
    trash: '<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 20V9M7 13l5-5 5 5M5 4h14"/>',
    doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
    receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 2.7-5 6-5s6 2 6 5"/><path d="M16 6.5a3 3 0 0 1 0 5.8M17.5 15.2c2 .7 3.5 2.3 3.5 4.8"/>',
    box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M4.5 7.2l2 1.2M17.5 15.6l2 1.2M4.5 16.8l2-1.2M17.5 8.4l2-1.2"/>',
    empty: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h4"/>'
  };
  function svg(name, size) {
    var body = ICONS[name] || '';
    var s = size || 18;
    return '<svg class="ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      body + '</svg>';
  }

  /* ================= state ================= */
  function defaultState() {
    return {
      version: 1,
      settings: {
        lang: 'ar',
        theme: 'light',
        business: { name: '', phone: '', email: '', address: '', taxId: '', logo: '' },
        vat: { enabled: true, rateBp: 1400 },
        numbering: { prefix: 'INV-', next: 1, padding: 4, resetYearly: false, year: new Date().getFullYear() },
        termsDays: 30,
        defaultTerms: '',
        defaultNotes: ''
      },
      clients: [],
      items: [],
      invoices: []
    };
  }
  var state = defaultState();

  function normalize(s) {
    var d = defaultState();
    if (!s || typeof s !== 'object') return d;
    s.settings = s.settings || {};
    var st = s.settings;
    st.business = Object.assign({}, d.settings.business, st.business || {});
    st.vat = Object.assign({}, d.settings.vat, st.vat || {});
    st.numbering = Object.assign({}, d.settings.numbering, st.numbering || {});
    if (!Array.isArray(s.clients)) s.clients = [];
    if (!Array.isArray(s.items)) s.items = [];
    if (!Array.isArray(s.invoices)) s.invoices = [];
    s.version = 1;
    return s;
  }

  // Every mutation goes through save(), which hands the whole document to the
  // active store (server API or the user's JSON file). Neither edition keeps
  // invoices in browser storage.
  function save() {
    Store.persist(state);
    updateStoreBar();
    return true;
  }

  /* ================= theme / direction ================= */
  function applyChrome() {
    var html = document.documentElement;
    html.setAttribute('data-theme', state.settings.theme === 'dark' ? 'dark' : 'light');
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.settings.theme === 'dark' ? '#0a1018' : '#0f766e');
  }

  /* ================= storage status ================= */
  function storeState() {
    var a = Store.api;
    if (a.mode === 'server') {
      if (a.status === 'saving') return { cls: 'saving', text: t('savingNow') };
      if (a.status === 'error') return { cls: 'err', text: t('saveError') + (a.message === 'conflict' ? ' — ' + t('conflict') : '') };
      return { cls: 'ok', text: t('signedIn') + ': ' + (a.userName || '') };
    }
    if (Store.supportsFSA()) {
      if (a.status === 'saving') return { cls: 'saving', text: t('savingNow') };
      if (a.status === 'error') return { cls: 'err', text: t('saveError') };
      return { cls: 'ok', text: t('autoSaveOn') + ' · ' + (a.fileName || t('noFileYet')) };
    }
    if (a.dirty || a.status === 'unsaved') return { cls: 'warn', text: t('unsavedWarn') };
    return { cls: 'ok', text: t('savedNow') + ' · ' + (a.fileName || t('noFileYet')) };
  }

  function storeBar() {
    var st = storeState();
    var extra = '';
    if (Store.api.mode === 'file' && !Store.supportsFSA()) {
      extra = '<button class="btn sm soft" data-action="manual-save">' + esc(t('manualSave')) + '</button>';
    }
    if (Store.api.status === 'error') {
      extra = '<button class="btn sm soft" data-action="retry-save">' + esc(t('retry')) + '</button>';
    }
    return '<div class="storebar ' + st.cls + ' no-print" id="store-bar">' +
      '<span class="dot"></span><span class="txt">' + esc(st.text) + '</span>' + extra + '</div>';
  }

  function updateStoreBar() {
    var el = document.getElementById('store-bar');
    if (!el) return;
    var holder = document.createElement('div');
    holder.innerHTML = storeBar();
    var fresh = holder.firstChild;
    el.className = fresh.className;
    el.innerHTML = fresh.innerHTML;
  }

  /* ================= startup gates ================= */
  function gateHeader(sub) {
    return '<header class="topbar no-print"><div class="brand"><div class="brand-mark">ف</div>' +
      '<div><h1>' + esc(t('appName')) + '</h1><p>' + esc(sub || t('tagline')) + '</p></div></div>' +
      '<div class="topbar-actions"><button class="icon-btn" data-action="toggle-lang" aria-label="' + esc(t('language')) + '">' +
      (lang === 'ar' ? 'EN' : 'ع') + '</button></div></header>';
  }

  function viewGate(gate) {
    var a = Store.api;
    var body = '';
    if (gate === 'login') {
      body = '<div class="card"><div class="card-head"><h2>' + esc(t('loginTitle')) + '</h2></div>' +
        '<label class="field"><span>' + esc(t('email')) + '</span>' +
        '<input type="email" id="login-email" autocomplete="username" inputmode="email" autocapitalize="off" spellcheck="false"></label>' +
        '<label class="field"><span>' + esc(t('password')) + '</span>' +
        '<input type="password" id="login-password" autocomplete="current-password"></label>' +
        '<button class="btn wide" data-action="do-login">' + esc(t('signIn')) + '</button>' +
        '<p class="small" id="login-error" style="margin-top:10px;color:var(--danger);min-height:1.2em"></p></div>';
    } else if (gate === 'file-pick') {
      body = '<div class="card"><div class="card-head"><h2>' + esc(t('fileTitle')) + '</h2></div>' +
        '<p class="small muted" style="margin-bottom:14px">' + esc(t('fileExplain')) + '</p>' +
        '<div class="btn-row"><button class="btn" data-action="pick-new-file">' + svg('plus', 18) + esc(t('pickNewFile')) + '</button>' +
        '<button class="btn ghost" data-action="pick-existing-file">' + svg('upload', 17) + esc(t('pickExistingFile')) + '</button></div></div>';
    } else if (gate === 'file-permission') {
      body = '<div class="card"><div class="card-head"><h2>' + esc(t('grantTitle')) + '</h2></div>' +
        '<p class="small muted" style="margin-bottom:14px">' + esc(t('grantExplain')) + '<br><b>' + esc(a.fileName || '') + '</b></p>' +
        '<div class="btn-row"><button class="btn" data-action="grant-file">' + esc(t('grant')) + '</button>' +
        '<button class="btn ghost" data-action="pick-existing-file">' + esc(t('pickExistingFile')) + '</button></div></div>';
    } else if (gate === 'manual') {
      body = '<div class="card"><div class="card-head"><h2>' + esc(t('manualTitle')) + '</h2></div>' +
        '<div class="notice">⚠️ <div>' + esc(t('manualExplain')) + '</div></div>' +
        '<div class="btn-row"><label class="btn" style="cursor:pointer">' + esc(t('manualOpen')) +
        '<input type="file" id="manual-file" accept="application/json,.json" hidden></label>' +
        '<button class="btn ghost" data-action="start-empty">' + esc(t('startEmpty')) + '</button></div></div>';
    } else {
      body = '<div class="card"><div class="card-head"><h2>' + esc(t('loadError')) + '</h2></div>' +
        '<p class="small muted">' + esc(a.message || '') + '</p>' +
        '<div class="btn-row" style="margin-top:12px"><button class="btn" data-action="retry-init">' + esc(t('retry')) + '</button></div></div>';
    }
    return gateHeader(a.mode === 'server' ? t('serverMode') : t('fileMode')) + body + '<p class="small muted center" style="text-align:center;margin-top:16px">فاتورة · v2</p>';
  }

  function renderGate(gate) {
    Store.api.gate = gate;
    $('#app').innerHTML = viewGate(gate);
    window.scrollTo(0, 0);
  }

  function applyLoaded(parsed) {
    state = normalize(parsed || defaultState());
    lang = state.settings.lang === 'en' ? 'en' : 'ar';
    Store.api.gate = null;
    if (Store.api.status === 'init' || Store.api.status === 'gate') Store.api.status = 'ready';
    applyChrome();
    render();
  }

  function bootstrap() {
    $('#app').innerHTML = '<div style="padding:60px 20px;text-align:center"><div class="brand-mark" style="margin:0 auto 14px">ف</div>' +
      '<p class="muted">' + esc(t('loading')) + '</p></div>';
    Store.init().then(function (res) {
      if (res && res.gate) { renderGate(res.gate); return; }
      if (res && res.error) { Store.api.message = res.error; renderGate('error'); return; }
      applyLoaded(res ? res.state : null);
    });
  }

  /* ================= navigation ================= */
  var NAV = [
    { href: '#/invoices', key: 'tabInvoices', ico: 'receipt' },
    { href: '#/clients', key: 'tabClients', ico: 'users' },
    { href: '#/items', key: 'tabItems', ico: 'box' },
    { href: '#/settings', key: 'tabSettings', ico: 'gear' }
  ];

  function topbar(title, subtitle, right) {
    return '<header class="topbar no-print">' +
      '<div class="brand">' +
      '<div class="brand-mark">ف</div>' +
      '<div><h1>' + esc(title) + '</h1><p>' + esc(subtitle || '') + '</p></div>' +
      '</div>' +
      '<div class="topbar-actions">' + (right || '') +
      '<button class="icon-btn" data-action="toggle-theme" title="' + esc(t('theme')) + '" aria-label="' + esc(t('theme')) + '">' +
      svg(state.settings.theme === 'dark' ? 'sun' : 'moon', 19) + '</button>' +
      '<button class="icon-btn" data-action="toggle-lang" title="' + esc(t('language')) + '">' + (lang === 'ar' ? 'EN' : 'ع') + '</button>' +
      '</div></header>' + storeBar();
  }

  function tabs(active) {
    return '<nav class="tabs no-print">' + NAV.map(function (n) {
      return '<a href="' + n.href + '" class="' + (active === n.href ? 'active' : '') + '">' + esc(t(n.key)) + '</a>';
    }).join('') + '</nav>';
  }

  function tabbar(active) {
    return '<nav class="tabbar no-print">' + NAV.map(function (n) {
      return '<a href="' + n.href + '" class="' + (active === n.href ? 'active' : '') + '">' +
        svg(n.ico, 21) + '<span>' + esc(t(n.key)) + '</span></a>';
    }).join('') + '</nav>';
  }

  function route() {
    var h = location.hash.replace(/^#/, '') || '/invoices';
    return h;
  }

  function go(hash) { location.hash = hash; }

  /* ================= invoices list ================= */
  var listQuery = '';
  var listFilter = 'all';

  function invoiceMatches(inv, q) {
    if (!q) return true;
    var s = (inv.number + ' ' + (inv.client && inv.client.name || '') + ' ' + (inv.notes || '') + ' ' + (inv.terms || '')).toLowerCase();
    return s.indexOf(q.toLowerCase()) >= 0;
  }

  function computeStats() {
    var total = 0, paid = 0;
    state.invoices.forEach(function (inv) {
      total += inv.totals.total;
      paid += Math.min(inv.paidCents || 0, inv.totals.total);
    });
    return { count: state.invoices.length, total: total, paid: paid, due: total - paid };
  }

  function viewInvoices() {
    var s = computeStats();
    return topbar(t('appName'), t('tagline')) + tabs('#/invoices') +
      '<div class="stats no-print">' +
      '<div class="stat"><div class="k">' + esc(t('statCount')) + '</div><div class="v">' + s.count + '</div></div>' +
      '<div class="stat"><div class="k">' + esc(t('statTotal')) + '</div><div class="v">' + esc(money(s.total)) + '</div></div>' +
      '<div class="stat ok"><div class="k">' + esc(t('statPaid')) + '</div><div class="v">' + esc(money(s.paid)) + '</div></div>' +
      '<div class="stat warn"><div class="k">' + esc(t('statDue')) + '</div><div class="v">' + esc(money(s.due)) + '</div></div>' +
      '</div>' +
      '<div class="toolbar no-print">' +
      '<div class="search"><input id="q" type="search" placeholder="' + esc(t('search')) + '" value="' + esc(listQuery) + '"></div>' +
      '<button class="btn" data-action="new-invoice">' + svg('plus', 18) + esc(t('newInvoice')) + '</button>' +
      '</div>' +
      '<div class="chips no-print">' +
      ['all', 'unpaid', 'partial', 'paid'].map(function (f) {
        return '<button class="chip ' + (listFilter === f ? 'active' : '') + '" data-action="filter" data-filter="' + f + '">' + esc(t(f)) + '</button>';
      }).join('') + '</div>' +
      '<div id="inv-list-host">' + listBody() + '</div>' +
      tabbar('#/invoices');
  }

  /* ================= clients ================= */
  function viewClients() {
    var list = state.clients.slice().sort(function (a, b) { return (a.name || '').localeCompare(b.name || '', 'ar'); });
    var body = list.length ? '<div class="inv-list">' + list.map(function (c) {
      var count = state.invoices.filter(function (i) { return i.client && i.client.name === c.name; }).length;
      return '<div class="inv-row static">' +
        '<div class="inv-main"><div class="num">' + esc(c.name) + '</div>' +
        '<div class="cli">' + esc([c.phone, c.email].filter(Boolean).join(' · ') || '—') + '</div></div>' +
        '<div class="inv-side"><span class="bal">' + count + ' ' + esc(t('invoiceCount')) + '</span>' +
        '<div class="btn-row"><button class="btn sm ghost" data-action="edit-client" data-id="' + esc(c.id) + '">' + esc(t('edit')) + '</button>' +
        '<button class="btn sm danger" data-action="del-client" data-id="' + esc(c.id) + '" aria-label="' + esc(t('del')) + '">' + svg('trash', 15) + '</button></div>' +
        '</div></div>';
    }).join('') + '</div>'
      : '<div class="empty"><div class="big">' + svg('users', 40) + '</div><p><b>' + esc(t('emptyClients')) + '</b></p><p class="small">' + esc(t('emptyClientsHint')) + '</p></div>';

    return topbar(t('tabClients'), state.clients.length + ' ' + t('clientsCount')) + tabs('#/clients') +
      '<div class="toolbar no-print"><button class="btn" data-action="add-client">＋ ' + esc(t('addClient')) + '</button></div>' +
      body + tabbar('#/clients');
  }

  /* ================= items ================= */
  function viewItems() {
    var list = state.items.slice().sort(function (a, b) { return (a.desc || '').localeCompare(b.desc || '', 'ar'); });
    var body = list.length ? '<div class="inv-list">' + list.map(function (it) {
      return '<div class="inv-row static">' +
        '<div class="inv-main"><div class="num">' + esc(it.desc) + '</div>' +
        '<div class="cli">' + esc(it.unit || '') + '</div></div>' +
        '<div class="inv-side"><div class="amt">' + esc(money(it.unitCents)) + '</div>' +
        '<div class="btn-row"><button class="btn sm ghost" data-action="edit-item" data-id="' + esc(it.id) + '">' + esc(t('edit')) + '</button>' +
        '<button class="btn sm danger" data-action="del-item" data-id="' + esc(it.id) + '" aria-label="' + esc(t('del')) + '">' + svg('trash', 15) + '</button></div>' +
        '</div></div>';
    }).join('') + '</div>'
      : '<div class="empty"><div class="big">' + svg('box', 40) + '</div><p><b>' + esc(t('emptyItems')) + '</b></p><p class="small">' + esc(t('emptyItemsHint')) + '</p></div>';

    return topbar(t('tabItems'), state.items.length + ' ' + t('itemsCount')) + tabs('#/items') +
      '<div class="toolbar no-print"><button class="btn" data-action="add-item">＋ ' + esc(t('addItem')) + '</button></div>' +
      body + tabbar('#/items');
  }

  /* ================= editor ================= */
  var draft = null;
  var draftIsNew = false;

  function nextNumber() {
    var n = state.settings.numbering;
    var year = new Date().getFullYear();
    if (n.resetYearly && Number(n.year) !== year) { n.year = year; n.next = 1; }
    var seq = Math.max(1, Number(n.next) || 1);
    return { seq: seq, label: (n.prefix || '') + pad(seq, Number(n.padding) || 4) };
  }

  function rateStr(bp) {
    var v = (Number(bp) || 0) / 100;
    return String(v).replace(/\.0+$/, '');
  }

  function newDraft() {
    var s = state.settings;
    var n = nextNumber();
    var issue = todayISO();
    return {
      id: uid(), number: n.label, seq: n.seq,
      issueDate: issue, dueDate: addDays(issue, Number(s.termsDays) || 0),
      client: { name: '', phone: '', email: '', address: '', taxId: '' },
      lines: [{ desc: '', qty: '1', price: '', unit: '' }],
      discount: { type: 'percent', value: '' },
      vat: { enabled: !!s.vat.enabled, rate: rateStr(s.vat.rateBp) },
      notes: s.defaultNotes || '', terms: s.defaultTerms || '',
      status: 'unpaid', paid: '',
      createdAt: Date.now()
    };
  }

  function draftFromInvoice(inv) {
    return {
      id: inv.id, number: inv.number, seq: inv.seq,
      issueDate: inv.issueDate, dueDate: inv.dueDate,
      client: Object.assign({ name: '', phone: '', email: '', address: '', taxId: '' }, inv.client || {}),
      lines: (inv.lines || []).map(function (l) {
        return { desc: l.desc, qty: l.qty, price: l.price, unit: l.unit || '' };
      }),
      discount: { type: inv.discount.type, value: inv.discount.value },
      vat: { enabled: inv.vat.enabled, rate: inv.vat.rate },
      notes: inv.notes || '', terms: inv.terms || '',
      status: inv.status, paid: inv.paidCents ? C.formatCents(inv.paidCents, { thousands: '' }) : '',
      createdAt: inv.createdAt, updatedAt: inv.updatedAt
    };
  }

  function draftTotals() {
    var lines = draft.lines.map(function (l) {
      return { qtyMilli: C.parseQty(l.qty) || 0, unitCents: C.parseAmount(l.price) || 0 };
    });
    var disc = draft.discount.type === 'percent'
      ? { type: 'percent', valueBp: bpFromInput(draft.discount.value) }
      : { type: 'amount', valueCents: C.parseAmount(draft.discount.value) || 0 };
    return C.computeTotals(lines, {
      discount: disc,
      vat: { enabled: !!draft.vat.enabled, rateBp: bpFromInput(draft.vat.rate) }
    });
  }

  function totalsInner(tot) {
    var rows = '<div class="trow"><span>' + esc(t('subtotal')) + '</span><b>' + esc(money(tot.subtotal)) + '</b></div>';
    if (tot.discount) rows += '<div class="trow"><span>' + esc(t('discount')) + '</span><b dir="ltr">− ' + esc(money(tot.discount)) + '</b></div>';
    if (draft.vat.enabled) {
      rows += '<div class="trow"><span>' + esc(t('beforeVat')) + '</span><b>' + esc(money(tot.taxable)) + '</b></div>';
      rows += '<div class="trow"><span>' + esc(t('vatLabel')) + ' ' + esc(draft.vat.rate || '0') + '%</span><b>' + esc(money(tot.vat)) + '</b></div>';
    }
    rows += '<div class="trow grand"><span>' + esc(t('total')) + '</span><b>' + esc(money(tot.total)) + '</b></div>';
    var words = lang === 'ar' ? C.moneyToWordsAr(tot.total) : C.moneyToWordsEn(tot.total);
    return rows + '<div class="words"><b>' + esc(t('amountWords')) + ':</b> ' + esc(words) + '</div>';
  }

  function lineRow(l, i) {
    return '<div class="line" data-line="' + i + '">' +
      '<label class="field desc"><span>' + esc(t('desc')) + '</span>' +
      '<input type="text" data-field="line.' + i + '.desc" value="' + esc(l.desc) + '" placeholder="' + esc(t('desc')) + '"></label>' +
      '<label class="field"><span>' + esc(t('qty')) + '</span>' +
      '<input type="text" inputmode="decimal" data-field="line.' + i + '.qty" value="' + esc(l.qty) + '"></label>' +
      '<label class="field"><span>' + esc(t('price')) + '</span>' +
      '<input type="text" inputmode="decimal" data-field="line.' + i + '.price" value="' + esc(l.price) + '" placeholder="0.00"></label>' +
      '<div class="line-total" data-line-total="' + i + '">0.00</div>' +
      '<button class="icon-btn del" data-action="del-line" data-idx="' + i + '" aria-label="' + esc(t('removeLine')) + '">' + svg('close', 16) + '</button>' +
      '</div>';
  }

  function viewEditor() {
    var tot = draftTotals();
    var html = topbar(t('appName'), draftIsNew ? t('newInvoice') : draft.number,
      '<button class="icon-btn" data-action="go-back" title="' + esc(t('back')) + '" aria-label="' + esc(t('back')) + '">' +
      svg('back', 19) + '</button>') + tabs('#/invoices');

    html += '<div class="card"><div class="grid-2">' +
      '<label class="field"><span>' + esc(t('invoiceNo')) + '</span><input type="text" data-field="number" value="' + esc(draft.number) + '"></label>' +
      '<div></div>' +
      '<label class="field"><span>' + esc(t('issueDate')) + '</span><input type="date" data-field="issueDate" value="' + esc(draft.issueDate) + '"></label>' +
      '<label class="field"><span>' + esc(t('dueDate')) + '</span><input type="date" data-field="dueDate" value="' + esc(draft.dueDate) + '"></label>' +
      '</div></div>';

    html += '<div class="card"><div class="card-head"><h2>' + esc(t('client')) + '</h2>' +
      '<button class="btn sm soft" data-action="pick-client">' + esc(t('chooseClient')) + '</button></div>' +
      '<label class="field"><span>' + esc(t('clientName')) + '</span><input type="text" id="client-name" data-field="client.name" value="' + esc(draft.client.name) + '"></label>' +
      '<div class="grid-2">' +
      '<label class="field"><span>' + esc(t('phone')) + '</span><input type="tel" data-field="client.phone" value="' + esc(draft.client.phone) + '"></label>' +
      '<label class="field"><span>' + esc(t('email')) + '</span><input type="email" inputmode="email" data-field="client.email" value="' + esc(draft.client.email) + '"></label>' +
      '</div>' +
      '<label class="field"><span>' + esc(t('address')) + '</span><input type="text" data-field="client.address" value="' + esc(draft.client.address) + '"></label>' +
      '<label class="field" style="margin-bottom:0"><span>' + esc(t('taxId')) + '</span><input type="text" data-field="client.taxId" value="' + esc(draft.client.taxId) + '"></label>' +
      '</div>';

    html += '<div class="card"><div class="card-head"><h2>' + esc(t('lineItems')) + '</h2>' +
      '<button class="btn sm soft" data-action="pick-item">' + esc(t('fromCatalog')) + '</button></div>' +
      '<div class="lines">' + draft.lines.map(lineRow).join('') + '</div>' +
      '<div class="btn-row" style="margin-top:10px">' +
      '<button class="btn sm ghost" data-action="add-line">' + svg('plus', 16) + esc(t('addLine')) + '</button></div></div>';

    html += '<div class="card"><div class="grid-3 keep">' +
      '<label class="field"><span>' + esc(t('discountType')) + '</span>' +
      '<select data-field="discount.type">' +
      '<option value="percent"' + (draft.discount.type === 'percent' ? ' selected' : '') + '>' + esc(t('percent')) + '</option>' +
      '<option value="amount"' + (draft.discount.type === 'amount' ? ' selected' : '') + '>' + esc(t('amount')) + '</option>' +
      '</select></label>' +
      '<label class="field"><span>' + esc(t('discount')) + '</span><input type="text" inputmode="decimal" data-field="discount.value" value="' + esc(draft.discount.value) + '" placeholder="0"></label>' +
      '<label class="field"><span>' + esc(t('vatRate')) + '</span><input type="text" inputmode="decimal" data-field="vat.rate" value="' + esc(draft.vat.rate) + '"></label>' +
      '</div>' +
      '<label class="field" style="margin-bottom:0;display:flex;align-items:center;gap:10px">' +
      '<input type="checkbox" data-field="vat.enabled" ' + (draft.vat.enabled ? 'checked' : '') + ' style="width:22px;height:22px;min-height:22px;flex:0 0 auto">' +
      '<span style="margin:0">' + esc(t('enableVat')) + '</span></label></div>';

    html += '<div class="card"><div class="totals" id="totals-host">' + totalsInner(tot) + '</div></div>';

    html += '<div class="card"><div class="grid-2">' +
      '<label class="field"><span>' + esc(t('status')) + '</span><select data-field="status">' +
      ['unpaid', 'partial', 'paid'].map(function (s) {
        return '<option value="' + s + '"' + (draft.status === s ? ' selected' : '') + '>' + esc(t(s)) + '</option>';
      }).join('') + '</select></label>' +
      '<label class="field"><span>' + esc(t('paidAmount')) + '</span><input type="text" inputmode="decimal" data-field="paid" value="' + esc(draft.paid) + '" placeholder="0.00"></label>' +
      '</div>' +
      '<label class="field"><span>' + esc(t('notes')) + '</span><textarea data-field="notes" placeholder="' + esc(t('notes')) + '">' + esc(draft.notes) + '</textarea></label>' +
      '<label class="field" style="margin-bottom:0"><span>' + esc(t('terms')) + '</span><textarea data-field="terms" placeholder="' + esc(t('terms')) + '">' + esc(draft.terms) + '</textarea></label>' +
      '</div>';

    html += '<div class="sticky-actions no-print">' +
      '<button class="btn wide" data-action="save-invoice">' + esc(t('save')) + '</button>' +
      '<button class="btn ghost" data-action="cancel-edit">' + esc(t('cancel')) + '</button>' +
      '</div>' + tabbar('#/invoices');
    return html;
  }

  function updateComputed() {
    if (!draft) return;
    var tot = draftTotals();
    var host = document.getElementById('totals-host');
    if (host) host.innerHTML = totalsInner(tot);
    draft.lines.forEach(function (l, i) {
      var cell = document.querySelector('[data-line-total="' + i + '"]');
      if (cell) cell.textContent = C.formatCents(tot.lineTotals[i]);
    });
  }

  function setField(path, value) {
    var p = path.split('.');
    if (p[0] === 'line') {
      var i = Number(p[1]);
      if (!draft.lines[i]) return;
      draft.lines[i][p[2]] = value;
    } else if (p[0] === 'client') {
      draft.client[p[1]] = value;
    } else if (p[0] === 'discount') {
      draft.discount[p[1]] = value;
    } else if (p[0] === 'vat') {
      draft.vat[p[1]] = (p[1] === 'enabled') ? !!value : value;
    } else {
      draft[p[0]] = value;
    }
  }

  function saveDraft() {
    var tot = draftTotals();
    var problems = [];
    if (!String(draft.client.name || '').trim()) problems.push(t('requiredClient'));
    var hasLine = draft.lines.some(function (l) {
      return String(l.desc || '').trim() || (C.parseAmount(l.price) || 0) !== 0;
    });
    if (!hasLine) problems.push(t('requiredLines'));
    if (problems.length) { toast(problems[0], 'err'); return; }

    var discBp = draft.discount.type === 'percent' ? bpFromInput(draft.discount.value) : 0;
    var discCents = draft.discount.type === 'amount' ? (C.parseAmount(draft.discount.value) || 0) : 0;
    var paidCents = C.parseAmount(draft.paid) || 0;
    if (draft.status === 'paid') paidCents = tot.total;
    if (draft.status === 'unpaid') paidCents = 0;
    if (draft.status === 'partial') {
      if (paidCents > tot.total) { paidCents = tot.total; toast(t('paidMore')); }
      if (paidCents <= 0) paidCents = 0;
    }

    var inv = {
      id: draft.id,
      number: String(draft.number || '').trim() || nextNumber().label,
      seq: draft.seq,
      issueDate: draft.issueDate || todayISO(),
      dueDate: draft.dueDate || '',
      client: {
        name: String(draft.client.name || '').trim(),
        phone: draft.client.phone || '', email: draft.client.email || '',
        address: draft.client.address || '', taxId: draft.client.taxId || ''
      },
      lines: draft.lines.map(function (l, i) {
        return {
          desc: l.desc || '', qty: l.qty || '0', price: l.price || '0', unit: l.unit || '',
          qtyMilli: C.parseQty(l.qty) || 0,
          unitCents: C.parseAmount(l.price) || 0,
          totalCents: tot.lineTotals[i]
        };
      }),
      discount: { type: draft.discount.type, value: draft.discount.value || '', bp: discBp, cents: discCents },
      vat: { enabled: !!draft.vat.enabled, rate: draft.vat.rate || '0', rateBp: bpFromInput(draft.vat.rate), cents: tot.vat },
      totals: { subtotal: tot.subtotal, discount: tot.discount, taxable: tot.taxable, vat: tot.vat, total: tot.total },
      notes: draft.notes || '', terms: draft.terms || '',
      status: draft.status || 'unpaid',
      paidCents: paidCents,
      createdAt: draft.createdAt || Date.now(),
      updatedAt: Date.now()
    };

    var idx = state.invoices.findIndex(function (x) { return x.id === inv.id; });
    if (idx >= 0) state.invoices[idx] = inv; else state.invoices.push(inv);

    var n = state.settings.numbering;
    if (Number(inv.seq) >= Number(n.next)) n.next = Number(inv.seq) + 1;
    n.year = new Date().getFullYear();

    if (inv.client.name) {
      var exists = state.clients.some(function (c) { return (c.name || '').trim() === inv.client.name; });
      if (!exists) {
        state.clients.push({
          id: uid(), name: inv.client.name, phone: inv.client.phone, email: inv.client.email,
          address: inv.client.address, taxId: inv.client.taxId, createdAt: Date.now()
        });
      }
    }

    save();
    draft = null; draftIsNew = false;
    toast(t('saved'), 'ok');
    go('#/invoice/' + inv.id);
  }

  /* ================= invoice view / print ================= */
  function renderSheet(inv) {
    var s = state.settings;
    var biz = s.business;
    var dir = lang === 'ar' ? 'rtl' : 'ltr';
    var showVat = inv.vat && inv.vat.enabled;
    var total = inv.totals.total;

    var rows = (inv.lines || []).map(function (l, i) {
      var qty = C.formatQty(l.qtyMilli || 0);
      return '<tr><td class="idx">' + (i + 1) + '</td>' +
        '<td>' + esc(l.desc || '—') + '</td>' +
        '<td class="num">' + esc(qty) + '</td>' +
        '<td class="num">' + esc(C.formatCents(l.unitCents || 0)) + '</td>' +
        '<td class="num">' + esc(C.formatCents(l.totalCents || 0)) + '</td></tr>';
    }).join('');

    var tot = '<div class="trow"><span>' + esc(t('subtotal')) + '</span><b>' + esc(C.formatCents(inv.totals.subtotal)) + '</b></div>';
    if (inv.totals.discount) tot += '<div class="trow"><span>' + esc(t('discount')) + '</span><b dir="ltr">− ' + esc(C.formatCents(inv.totals.discount)) + '</b></div>';
    if (showVat) {
      if (inv.totals.discount) tot += '<div class="trow"><span>' + esc(t('beforeVat')) + '</span><b>' + esc(C.formatCents(inv.totals.taxable)) + '</b></div>';
      tot += '<div class="trow"><span>' + esc(t('vatLabel')) + ' ' + esc(inv.vat.rate) + '%</span><b>' + esc(C.formatCents(inv.totals.vat)) + '</b></div>';
    }
    tot += '<div class="trow grand"><span>' + esc(t('total')) + '</span><b>' + esc(C.formatCents(total)) + ' ' + esc(t('currency')) + '</b></div>';
    if (inv.paidCents > 0 && inv.paidCents < total) {
      tot += '<div class="trow"><span>' + esc(t('paidAmount')) + '</span><b>' + esc(C.formatCents(inv.paidCents)) + '</b></div>';
      tot += '<div class="trow"><span>' + esc(t('remaining')) + '</span><b>' + esc(C.formatCents(total - inv.paidCents)) + '</b></div>';
    }

    var words = lang === 'ar' ? C.moneyToWordsAr(total) : C.moneyToWordsEn(total);
    var statusCls = inv.status === 'paid' ? 'paid' : inv.status === 'partial' ? 'partial' : 'unpaid';
    var bizMeta = [biz.address, [biz.phone, biz.email].filter(Boolean).join(' · '), biz.taxId ? t('taxId') + ': ' + biz.taxId : '']
      .filter(Boolean).map(esc).join('<br>');
    var clientMeta = [inv.client.address, inv.client.phone, inv.client.email, inv.client.taxId ? t('taxId') + ': ' + inv.client.taxId : '']
      .filter(Boolean).map(esc).join('<br>');

    return '<div class="sheet" dir="' + dir + '" id="sheet">' +
      '<div class="sheet-head">' +
      '<div class="sheet-biz">' +
      (biz.logo ? '<img class="sheet-logo" src="' + esc(biz.logo) + '" alt="">' : '') +
      '<div><div class="biz-name">' + esc(biz.name || t('appName')) + '</div>' +
      (bizMeta ? '<div class="biz-meta">' + bizMeta + '</div>' : '') + '</div></div>' +
      '<div class="sheet-meta"><div class="doc-title">' + esc(t('docTitle')) + '</div>' +
      '<div class="doc-num">' + esc(inv.number) + '</div>' +
      '<table class="meta-table"><tbody>' +
      '<tr><th>' + esc(t('sheetDate')) + '</th><td>' + esc(fmtDate(inv.issueDate)) + '</td></tr>' +
      '<tr><th>' + esc(t('sheetDue')) + '</th><td>' + esc(fmtDate(inv.dueDate)) + '</td></tr>' +
      '</tbody></table></div></div>' +
      '<div class="sheet-client"><div class="client-block"><div class="label">' + esc(t('billTo')) + '</div>' +
      '<div class="client-name">' + esc(inv.client.name || '—') + '</div>' +
      (clientMeta ? '<div class="client-meta">' + clientMeta + '</div>' : '') + '</div>' +
      '<div class="status-badge ' + statusCls + '">' + esc(t(statusCls)) + '</div></div>' +
      '<table class="items"><colgroup><col class="c-idx"><col><col class="c-qty"><col class="c-price"><col class="c-total"></colgroup>' +
      '<thead><tr><th>#</th><th>' + esc(t('colDesc')) + '</th><th class="num">' + esc(t('colQty')) + '</th>' +
      '<th class="num">' + esc(t('colPrice')) + '</th><th class="num">' + esc(t('colTotal')) + '</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table>' +
      '<div class="sheet-foot"><div class="notes">' +
      (inv.notes ? '<div class="label">' + esc(t('notes')) + '</div><p>' + esc(inv.notes) + '</p>' : '') +
      (inv.terms ? '<div class="label">' + esc(t('terms')) + '</div><p>' + esc(inv.terms) + '</p>' : '') +
      '</div><div class="totals-box">' + tot + '</div></div>' +
      '<div class="words-line">' + esc(words) + '</div>' +
      '<div class="sheet-footer"><span>' + esc(biz.name || '') + '</span><span>' + esc(t('thanks')) + '</span></div>' +
      '</div>';
  }

  function viewInvoice(id) {
    var inv = state.invoices.find(function (x) { return x.id === id; });
    if (!inv) return '<div class="card">' + esc(t('noResults')) + '</div>' + tabbar('#/invoices');
    var bal = inv.totals.total - (inv.paidCents || 0);
    return topbar(t('invoice'), inv.number,
      '<button class="icon-btn" data-action="go-back" title="' + esc(t('back')) + '" aria-label="' + esc(t('back')) + '">' +
      svg('back', 19) + '</button>') + tabs('#/invoices') +
      '<div class="card no-print"><div class="btn-row">' +
      '<button class="btn" data-action="print">' + svg('printer', 18) + esc(t('print')) + '</button>' +
      '<button class="btn ghost" data-action="edit-invoice" data-id="' + esc(inv.id) + '">' + svg('edit', 17) + esc(t('edit')) + '</button>' +
      '<button class="btn ghost" data-action="duplicate-invoice" data-id="' + esc(inv.id) + '">' + svg('copy', 17) + esc(t('duplicate')) + '</button>' +
      '<button class="btn danger" data-action="del-invoice" data-id="' + esc(inv.id) + '">' + svg('trash', 17) + esc(t('del')) + '</button>' +
      '</div><div class="hr"></div>' +
      '<div class="btn-row">' +
      ['unpaid', 'partial', 'paid'].map(function (s) {
        return '<button class="chip ' + (inv.status === s ? 'active' : '') + '" data-action="set-status" data-id="' + esc(inv.id) + '" data-status="' + s + '">' + esc(t(s)) + '</button>';
      }).join('') +
      '</div>' +
      (inv.status === 'partial' ? '<div class="kv" style="margin-top:8px"><span>' + esc(t('paidAmount')) + '</span><b>' + esc(money(inv.paidCents)) + '</b></div>' +
        '<div class="kv"><span>' + esc(t('remaining')) + '</span><b>' + esc(money(bal)) + '</b></div>' : '') +
      '</div>' +
      '<div class="sheet-wrap">' + renderSheet(inv) + '</div>' +
      tabbar('#/invoices');
  }

  /* ================= settings ================= */
  function field(labelKey, value, path, opts) {
    opts = opts || {};
    return '<label class="field"><span>' + esc(t(labelKey)) + '</span>' +
      '<input type="' + (opts.type || 'text') + '" data-setting="' + path + '" value="' + esc(value) + '"' +
      (opts.inputmode ? ' inputmode="' + opts.inputmode + '"' : '') +
      (opts.placeholder ? ' placeholder="' + esc(opts.placeholder) + '"' : '') + '></label>';
  }

  function storageCard() {
    var a = Store.api;
    var rows = '';
    if (a.mode === 'server') {
      rows = '<div class="kv"><span>' + esc(t('signedInAs')) + '</span><b dir="ltr">' + esc(a.userName || '') + '</b></div>' +
        '<div class="kv"><span>' + esc(t('storage')) + '</span><b>' + esc(t('serverMode')) + '</b></div>' +
        '<div class="btn-row" style="margin-top:12px">' +
        '<button class="btn ghost" data-action="server-backup">' + svg('download', 17) + esc(t('serverBackup')) + '</button>' +
        '<button class="btn danger" data-action="logout">' + esc(t('signOut')) + '</button></div>';
    } else if (Store.supportsFSA()) {
      rows = '<div class="kv"><span>' + esc(t('fileTitle')) + '</span><b>' + esc(a.fileName || t('noFileYet')) + '</b></div>' +
        '<div class="kv"><span>' + esc(t('storage')) + '</span><b>' + esc(t('autoSaveOn')) + '</b></div>' +
        '<div class="btn-row" style="margin-top:12px">' +
        '<button class="btn ghost" data-action="pick-existing-file">' + esc(t('changeFile')) + '</button></div>';
    } else {
      rows = '<div class="notice">⚠️ <div>' + esc(t('manualExplain')) + '</div></div>' +
        '<div class="kv"><span>' + esc(t('fileTitle')) + '</span><b>' + esc(a.fileName || t('noFileYet')) + '</b></div>' +
        '<div class="btn-row" style="margin-top:12px">' +
        '<button class="btn" data-action="manual-save">' + svg('download', 17) + esc(t('manualSave')) + '</button>' +
        '<label class="btn ghost" style="cursor:pointer">' + esc(t('manualOpen')) +
        '<input type="file" id="manual-file" accept="application/json,.json" hidden></label></div>';
    }
    return '<div class="card"><div class="card-head"><h2>' + esc(t('storage')) + '</h2></div>' + rows + '</div>';
  }

  function viewSettings() {
    var s = state.settings;
    var b = s.business;
    var n = s.numbering;
    return topbar(t('settings'), t('appName')) + tabs('#/settings') +
      '<div class="card"><div class="card-head"><h2>' + esc(t('business')) + '</h2></div>' +
      '<div style="display:flex;gap:14px;align-items:center;margin-bottom:14px">' +
      '<div class="logo-preview">' + (b.logo ? '<img src="' + esc(b.logo) + '" alt="">' : '<span class="muted small">' + esc(t('logo')) + '</span>') + '</div>' +
      '<div class="btn-row">' +
      '<label class="btn sm soft" style="cursor:pointer">' + esc(t('uploadLogo')) +
      '<input type="file" id="logo-input" accept="image/*" hidden></label>' +
      (b.logo ? '<button class="btn sm danger" data-action="remove-logo">' + esc(t('removeLogo')) + '</button>' : '') +
      '</div></div>' +
      field('businessName', b.name, 'business.name', { placeholder: lang === 'ar' ? 'مثال: استوديو النور للتصميم' : 'e.g. Al Noor Design Studio' }) +
      '<div class="grid-2">' +
      field('phone', b.phone, 'business.phone', { type: 'tel' }) +
      field('email', b.email, 'business.email', { type: 'email', inputmode: 'email' }) +
      '</div>' +
      field('address', b.address, 'business.address') +
      field('taxId', b.taxId, 'business.taxId') +
      '</div>' +

      '<div class="card"><div class="card-head"><h2>' + esc(t('invoiceSettings')) + '</h2></div>' +
      '<div class="grid-3 keep">' +
      field('numberPrefix', n.prefix, 'numbering.prefix') +
      field('nextNumber', n.next, 'numbering.next', { inputmode: 'numeric' }) +
      field('digits', n.padding, 'numbering.padding', { inputmode: 'numeric' }) +
      '</div>' +
      '<div class="grid-2">' +
      field('vatRate', rateStr(s.vat.rateBp), 'vat.rate', { inputmode: 'decimal' }) +
      field('termsDays', s.termsDays, 'termsDays', { inputmode: 'numeric' }) +
      '</div>' +
      '<label class="field" style="margin-bottom:0"><span>' + esc(t('defaultTerms')) + '</span>' +
      '<textarea data-setting="defaultTerms" placeholder="' + esc(lang === 'ar' ? 'مثال: السداد خلال 30 يومًا من تاريخ الفاتورة.' : 'e.g. Payment due within 30 days of the invoice date.') + '">' + esc(s.defaultTerms) + '</textarea></label>' +
      '</div>' +

      '<div class="card"><div class="card-head"><h2>' + esc(t('appearance')) + '</h2></div>' +
      '<div class="field"><span>' + esc(t('language')) + '</span><div class="btn-row">' +
      '<button class="chip ' + (lang === 'ar' ? 'active' : '') + '" data-action="set-lang" data-lang="ar">العربية</button>' +
      '<button class="chip ' + (lang === 'en' ? 'active' : '') + '" data-action="set-lang" data-lang="en">English</button>' +
      '</div></div>' +
      '<div class="field" style="margin-bottom:0"><span>' + esc(t('theme')) + '</span><div class="btn-row">' +
      '<button class="chip ' + (s.theme !== 'dark' ? 'active' : '') + '" data-action="set-theme" data-theme="light">☀️ ' + esc(t('light')) + '</button>' +
      '<button class="chip ' + (s.theme === 'dark' ? 'active' : '') + '" data-action="set-theme" data-theme="dark">🌙 ' + esc(t('dark')) + '</button>' +
      '</div></div></div>' +

      storageCard() +
      '<div class="card"><div class="card-head"><h2>' + esc(t('data')) + '</h2></div>' +
      '<div class="notice">⚠️ <div>' + esc(Store.api.mode === 'server' ? t('dataWarningServer') : t('dataWarningFile')) + '</div></div>' +
      '<div class="btn-row">' +
      '<button class="btn ghost" data-action="export-json">' + svg('download', 17) + esc(t('exportJson')) + '</button>' +
      '<label class="btn ghost" style="cursor:pointer">' + svg('upload', 17) + esc(t('importJson')) +
      '<input type="file" id="import-input" accept="application/json,.json" hidden></label>' +
      '<button class="btn ghost" data-action="export-csv">' + svg('doc', 17) + esc(t('exportCsv')) + '</button>' +
      '</div><div class="hr"></div>' +
      '<button class="btn danger" data-action="wipe">' + svg('trash', 17) + esc(t('wipe')) + '</button>' +
      '<p class="small muted" style="margin-top:14px">' + esc(t('installHint')) + '</p>' +
      '</div>' + tabbar('#/settings');
  }

  function setSetting(path, value) {
    var p = path.split('.');
    if (p[0] === 'business') state.settings.business[p[1]] = value;
    else if (p[0] === 'numbering') state.settings.numbering[p[1]] = (p[1] === 'prefix') ? value : Math.max(0, parseInt(value, 10) || 0);
    else if (p[0] === 'vat') state.settings.vat.rateBp = bpFromInput(value);
    else if (p[0] === 'termsDays') state.settings.termsDays = Math.max(0, parseInt(value, 10) || 0);
    else state.settings[p[0]] = value;
  }

  /* ================= files ================= */
  function downloadFile(name, mime, content) {
    var blob = content instanceof Blob ? content : new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }

  function exportJson() {
    var payload = JSON.stringify(state, null, 2);
    downloadFile('invoice-backup-' + todayISO() + '.json', 'application/json', payload);
    toast(t('backupSaved'), 'ok');
  }

  function exportCsv() {
    var head = ['number', 'issueDate', 'dueDate', 'client', 'status', 'subtotal', 'discount', 'vat', 'total', 'paid', 'balance', 'currency'];
    var rows = [head];
    state.invoices.slice().sort(function (a, b) { return a.issueDate < b.issueDate ? -1 : 1; }).forEach(function (inv) {
      rows.push([inv.number, inv.issueDate, inv.dueDate, inv.client.name, inv.status,
        num(inv.totals.subtotal), num(inv.totals.discount), num(inv.totals.vat), num(inv.totals.total),
        num(inv.paidCents || 0), num(inv.totals.total - (inv.paidCents || 0)), 'EGP']);
    });
    downloadFile('invoices-' + todayISO() + '.csv', 'text/csv;charset=utf-8', '\ufeff' + C.toCsv(rows));
    toast(t('backupSaved'), 'ok');
  }

  function importJsonFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var data = null;
      try { data = JSON.parse(String(reader.result)); } catch (e) { data = null; }
      if (!data || typeof data !== 'object' || !Array.isArray(data.invoices) || !Array.isArray(data.clients) || !Array.isArray(data.items)) {
        toast(t('importError'), 'err');
        return;
      }
      confirmDialog(t('importJson') + ' — ' + t('confirm'), function () {
        state = normalize(data);
        lang = state.settings.lang === 'en' ? 'en' : 'ar';
        save(); applyChrome(); render();
        toast(t('importDone'), 'ok');
      });
    };
    reader.readAsText(file);
  }

  function resizeLogo(file, cb) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      var max = 480;
      var w = img.naturalWidth || max, h = img.naturalHeight || max;
      var scale = Math.min(1, max / Math.max(w, h));
      var cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
      var canvas = document.createElement('canvas');
      canvas.width = cw; canvas.height = ch;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, cw, ch);
      var data = canvas.toDataURL('image/png');
      if (data.length > 420000) data = canvas.toDataURL('image/jpeg', 0.86);
      URL.revokeObjectURL(url);
      cb(data);
    };
    img.onerror = function () { URL.revokeObjectURL(url); cb(null); };
    img.src = url;
  }

  /* ================= modals ================= */
  function openModal(html, onMount) {
    var root = $('#modal-root');
    root.innerHTML = '<div class="modal-backdrop" data-backdrop><div class="modal" role="dialog" aria-modal="true">' + html + '</div></div>';
    document.body.style.overflow = 'hidden';
    root.querySelector('[data-backdrop]').addEventListener('click', function (e) {
      if (e.target === e.currentTarget) closeModal();
    });
    if (onMount) onMount(root);
  }
  function closeModal() {
    $('#modal-root').innerHTML = '';
    document.body.style.overflow = '';
  }
  function confirmDialog(msg, onYes) {
    openModal('<h3>' + esc(t('confirm')) + '</h3><p>' + esc(msg) + '</p>' +
      '<div class="modal-actions"><button class="btn ghost" data-action="modal-close">' + esc(t('cancel')) + '</button>' +
      '<button class="btn danger" data-action="modal-yes">' + esc(t('confirm')) + '</button></div>',
      function (root) {
        root.querySelector('[data-action="modal-yes"]').onclick = function () { closeModal(); onYes(); };
      });
  }

  function modalInput(labelKey, key, value, opts) {
    opts = opts || {};
    return '<label class="field"><span>' + esc(t(labelKey)) + '</span>' +
      '<input type="' + (opts.type || 'text') + '" data-k="' + key + '" value="' + esc(value || '') + '"' +
      (opts.inputmode ? ' inputmode="' + opts.inputmode + '"' : '') + '></label>';
  }

  function clientModal(client) {
    var c = client ? Object.assign({}, client) : { id: uid(), name: '', phone: '', email: '', address: '', taxId: '' };
    openModal('<h3>' + esc(t(client ? 'editClient' : 'addClient')) + '</h3>' +
      modalInput('clientName', 'name', c.name) +
      '<div class="grid-2">' + modalInput('phone', 'phone', c.phone, { type: 'tel' }) + modalInput('email', 'email', c.email, { type: 'email', inputmode: 'email' }) + '</div>' +
      modalInput('address', 'address', c.address) +
      modalInput('taxId', 'taxId', c.taxId) +
      '<div class="modal-actions"><button class="btn ghost" data-action="modal-close">' + esc(t('cancel')) + '</button>' +
      '<button class="btn" data-action="modal-save">' + esc(t('save')) + '</button></div>',
      function (root) {
        root.querySelector('[data-action="modal-save"]').onclick = function () {
          var get = function (k) { return root.querySelector('[data-k="' + k + '"]').value.trim(); };
          var name = get('name');
          if (!name) { toast(t('requiredClient'), 'err'); return; }
          var obj = {
            id: c.id, name: name, phone: get('phone'), email: get('email'),
            address: get('address'), taxId: get('taxId'), createdAt: c.createdAt || Date.now()
          };
          var i = state.clients.findIndex(function (x) { return x.id === obj.id; });
          if (i >= 0) state.clients[i] = obj; else state.clients.push(obj);
          save(); closeModal();
          if (draft && !client) {
            draft.client = { name: obj.name, phone: obj.phone, email: obj.email, address: obj.address, taxId: obj.taxId };
          }
          render();
          toast(t('saved'), 'ok');
        };
      });
  }

  function itemModal(item) {
    var it = item ? Object.assign({}, item) : { id: uid(), desc: '', unitCents: 0, unit: '' };
    openModal('<h3>' + esc(t(item ? 'editItem' : 'addItem')) + '</h3>' +
      modalInput('itemDesc', 'desc', it.desc) +
      '<div class="grid-2">' +
      modalInput('defaultPrice', 'price', it.unitCents ? C.formatCents(it.unitCents, { thousands: '' }) : '', { inputmode: 'decimal' }) +
      modalInput('unit', 'unit', it.unit) +
      '</div>' +
      '<div class="modal-actions"><button class="btn ghost" data-action="modal-close">' + esc(t('cancel')) + '</button>' +
      '<button class="btn" data-action="modal-save">' + esc(t('save')) + '</button></div>',
      function (root) {
        root.querySelector('[data-action="modal-save"]').onclick = function () {
          var get = function (k) { return root.querySelector('[data-k="' + k + '"]').value.trim(); };
          var desc = get('desc');
          if (!desc) { toast(t('itemDesc'), 'err'); return; }
          var obj = { id: it.id, desc: desc, unitCents: C.parseAmount(get('price')) || 0, unit: get('unit'), createdAt: it.createdAt || Date.now() };
          var i = state.items.findIndex(function (x) { return x.id === obj.id; });
          if (i >= 0) state.items[i] = obj; else state.items.push(obj);
          save(); closeModal(); render();
          toast(t('saved'), 'ok');
        };
      });
  }

  function clientPicker() {
    var list = state.clients.slice().sort(function (a, b) { return (a.name || '').localeCompare(b.name || '', 'ar'); });
    var body = list.length ? '<div class="pick-list">' + list.map(function (c) {
      return '<button class="pick-item" data-action="choose-client" data-id="' + esc(c.id) + '">' +
        '<span>' + esc(c.name) + '</span><span class="pi-sub">' + esc(c.phone || '') + '</span></button>';
    }).join('') + '</div>' : '<p class="muted small">' + esc(t('emptyClientsHint')) + '</p>';
    openModal('<h3>' + esc(t('chooseClient')) + '</h3><div class="modal-body">' + body + '</div>' +
      '<div class="modal-actions"><button class="btn ghost" data-action="modal-close">' + esc(t('close')) + '</button>' +
      '<button class="btn" data-action="modal-new-client">' + svg('plus', 16) + esc(t('newClient')) + '</button></div>');
  }

  function itemPicker() {
    var list = state.items.slice().sort(function (a, b) { return (a.desc || '').localeCompare(b.desc || '', 'ar'); });
    var body = list.length ? '<div class="pick-list">' + list.map(function (it) {
      return '<button class="pick-item" data-action="choose-item" data-id="' + esc(it.id) + '">' +
        '<span>' + esc(it.desc) + '</span><span class="pi-sub">' + esc(C.formatCents(it.unitCents)) + '</span></button>';
    }).join('') + '</div>' : '<p class="muted small">' + esc(t('emptyItemsHint')) + '</p>';
    openModal('<h3>' + esc(t('selectItem')) + '</h3><div class="modal-body">' + body + '</div>' +
      '<div class="modal-actions"><button class="btn ghost" data-action="modal-close">' + esc(t('close')) + '</button>' +
      '<button class="btn" data-action="modal-new-item">' + svg('plus', 16) + esc(t('addItem')) + '</button></div>');
  }

  /* ================= list rendering ================= */
  function sortedInvoices() {
    return state.invoices.slice().sort(function (a, b) {
      if (a.issueDate === b.issueDate) return (b.createdAt || 0) - (a.createdAt || 0);
      return a.issueDate < b.issueDate ? 1 : -1;
    });
  }

  function listBody() {
    var invs = sortedInvoices().filter(function (inv) {
      if (listFilter !== 'all' && inv.status !== listFilter) return false;
      return invoiceMatches(inv, listQuery);
    });
    if (!invs.length) {
      var none = state.invoices.length ? t('noResults') : t('emptyInvoices');
      var hint = state.invoices.length ? '' : t('emptyInvoicesHint');
      return '<div class="empty"><div class="big">' + svg('empty', 40) + '</div><p><b>' + esc(none) + '</b></p>' +
        (hint ? '<p class="small">' + esc(hint) + '</p>' : '') + '</div>';
    }
    return '<div class="inv-list">' + invs.map(function (inv) {
      var bal = inv.totals.total - (inv.paidCents || 0);
      var sub = inv.status === 'partial' ? '<div class="bal">' + esc(t('remaining')) + ' ' + esc(money(bal)) + '</div>' : '';
      return '<button class="inv-row" data-action="open-invoice" data-id="' + esc(inv.id) + '">' +
        '<div class="inv-main">' +
        '<div class="num">' + esc(inv.number) + '</div>' +
        '<div class="cli"><bdi>' + esc((inv.client && inv.client.name) || '—') + '</bdi> · ' + esc(fmtDate(inv.issueDate)) + '</div>' +
        '</div>' +
        '<div class="inv-side">' +
        '<div class="amt">' + esc(C.formatCents(inv.totals.total)) + ' <span class="cur">' + esc(t('currency')) + '</span></div>' +
        '<div class="sub">' + statusPill(inv.status) + '</div>' + sub +
        '</div></button>';
    }).join('') + '</div>';
  }

  function refreshList() {
    var host = document.getElementById('inv-list-host');
    if (host) host.innerHTML = listBody();
    $$('.chip[data-action="filter"]').forEach(function (c) {
      c.classList.toggle('active', c.getAttribute('data-filter') === listFilter);
    });
  }

  /* ================= events ================= */
  function findInvoice(id) {
    for (var i = 0; i < state.invoices.length; i++) if (state.invoices[i].id === id) return state.invoices[i];
    return null;
  }
  function findClient(id) {
    for (var i = 0; i < state.clients.length; i++) if (state.clients[i].id === id) return state.clients[i];
    return null;
  }
  function findItem(id) {
    for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) return state.items[i];
    return null;
  }

  function startNewInvoice() {
    draft = newDraft();
    draftIsNew = true;
    if (route() === '/new') render(); else go('#/new');
  }

  function doLogin() {
    var emailEl = document.getElementById('login-email');
    var passEl = document.getElementById('login-password');
    var errEl = document.getElementById('login-error');
    var email = emailEl ? emailEl.value.trim() : '';
    var pass = passEl ? passEl.value : '';
    if (errEl) errEl.textContent = '';
    if (!email || !pass) { if (errEl) errEl.textContent = t('badLogin'); return; }
    Store.login(email, pass).then(function () {
      Store.api.gate = null;
      bootstrap();
    }).catch(function () {
      if (errEl) errEl.textContent = t('badLogin');
    });
  }

  function onClick(e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    var a = el.getAttribute('data-action');
    var id = el.getAttribute('data-id');
    var inv, client, item;

    switch (a) {
      case 'toggle-theme':
        state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
        save(); applyChrome(); render(); break;
      case 'toggle-lang':
        state.settings.lang = lang === 'ar' ? 'en' : 'ar';
        lang = state.settings.lang;
        save(); applyChrome(); render(); break;
      case 'set-lang':
        state.settings.lang = el.getAttribute('data-lang') === 'en' ? 'en' : 'ar';
        lang = state.settings.lang;
        save(); applyChrome(); render(); break;
      case 'set-theme':
        state.settings.theme = el.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        save(); applyChrome(); render(); break;
      case 'new-invoice':
        startNewInvoice(); break;
      case 'open-invoice':
        go('#/invoice/' + id); break;
      case 'edit-invoice':
        inv = findInvoice(id);
        if (!inv) return;
        draft = draftFromInvoice(inv); draftIsNew = false;
        go('#/edit/' + id); break;
      case 'duplicate-invoice':
        inv = findInvoice(id);
        if (!inv) return;
        var nn = nextNumber();
        var copy = JSON.parse(JSON.stringify(inv));
        copy.id = uid(); copy.number = nn.label; copy.seq = nn.seq;
        copy.issueDate = todayISO();
        copy.dueDate = addDays(copy.issueDate, Number(state.settings.termsDays) || 0);
        copy.status = 'unpaid'; copy.paidCents = 0;
        copy.createdAt = Date.now(); copy.updatedAt = Date.now();
        state.invoices.push(copy);
        if (copy.seq >= Number(state.settings.numbering.next)) state.settings.numbering.next = copy.seq + 1;
        save(); toast(t('copied'), 'ok'); go('#/invoice/' + copy.id); break;
      case 'del-invoice':
        inv = findInvoice(id);
        if (!inv) return;
        confirmDialog(t('confirmDeleteInvoice'), function () {
          state.invoices = state.invoices.filter(function (x) { return x.id !== id; });
          save(); toast(t('deleted'), 'ok'); go('#/invoices'); render();
        }); break;
      case 'set-status':
        inv = findInvoice(id);
        if (!inv) return;
        inv.status = el.getAttribute('data-status');
        inv.paidCents = inv.status === 'paid' ? inv.totals.total : (inv.status === 'unpaid' ? 0 : (inv.paidCents || 0));
        if (inv.status === 'partial' && !(inv.paidCents > 0)) inv.paidCents = 0;
        inv.updatedAt = Date.now();
        save(); render(); break;
      case 'print':
        window.print(); break;
      case 'go-back':
        if (history.length > 1) history.back(); else go('#/invoices');
        break;
      case 'filter':
        listFilter = el.getAttribute('data-filter');
        refreshList(); break;
      case 'add-client': clientModal(null); break;
      case 'edit-client': clientModal(findClient(id)); break;
      case 'del-client':
        client = findClient(id);
        if (!client) return;
        confirmDialog(t('confirmDeleteClient'), function () {
          state.clients = state.clients.filter(function (x) { return x.id !== id; });
          save(); render(); toast(t('deleted'), 'ok');
        }); break;
      case 'add-item': itemModal(null); break;
      case 'edit-item': itemModal(findItem(id)); break;
      case 'del-item':
        item = findItem(id);
        if (!item) return;
        confirmDialog(t('confirmDeleteItem'), function () {
          state.items = state.items.filter(function (x) { return x.id !== id; });
          save(); render(); toast(t('deleted'), 'ok');
        }); break;
      case 'pick-client': clientPicker(); break;
      case 'pick-item': itemPicker(); break;
      case 'choose-client':
        client = findClient(id);
        if (client && draft) {
          draft.client = { name: client.name, phone: client.phone || '', email: client.email || '', address: client.address || '', taxId: client.taxId || '' };
          closeModal(); render();
        } break;
      case 'choose-item':
        item = findItem(id);
        if (item && draft) {
          var empty = draft.lines.length === 1 && !draft.lines[0].desc && !draft.lines[0].price;
          var row = { desc: item.desc, qty: '1', price: C.formatCents(item.unitCents, { thousands: '' }), unit: item.unit || '' };
          if (empty) draft.lines[0] = row; else draft.lines.push(row);
          closeModal(); render();
        } break;
      case 'add-line':
        if (draft) { draft.lines.push({ desc: '', qty: '1', price: '', unit: '' }); render(); }
        break;
      case 'del-line':
        if (draft) {
          var idx = Number(el.getAttribute('data-idx'));
          if (draft.lines.length <= 1) draft.lines = [{ desc: '', qty: '1', price: '', unit: '' }];
          else draft.lines.splice(idx, 1);
          render();
        } break;
      case 'save-invoice':
        if (draft) saveDraft(); break;
      case 'cancel-edit':
        draft = null; draftIsNew = false;
        go('#/invoices'); break;
      case 'export-json': exportJson(); break;
      case 'export-csv': exportCsv(); break;
      case 'remove-logo':
        state.settings.business.logo = '';
        save(); render(); break;
      case 'wipe':
        confirmDialog(t('confirmWipe'), function () {
          state = defaultState();
          lang = state.settings.lang;
          save(); applyChrome(); render();
          toast(t('deleted'), 'ok');
        }); break;
      case 'do-login': doLogin(); break;
      case 'pick-new-file':
        Store.pickNew().then(function () { applyLoaded(null); })
          .catch(function (err) { if (!err || err.name !== 'AbortError') toast(t('openFailed'), 'err'); });
        break;
      case 'pick-existing-file':
        Store.pickExisting().then(function (parsed) { applyLoaded(parsed); })
          .catch(function (err) { if (!err || err.name !== 'AbortError') toast(t('openFailed'), 'err'); });
        break;
      case 'grant-file':
        Store.grant().then(function (parsed) {
          if (Store.api.gate) { renderGate(Store.api.gate); return; }
          applyLoaded(parsed);
        }).catch(function () { toast(t('openFailed'), 'err'); });
        break;
      case 'start-empty':
        Store.api.gate = null;
        Store.api.status = 'unsaved';
        Store.api.dirty = true;   // nothing is on disk yet, so say so
        applyLoaded(null);
        break;
      case 'manual-save': Store.saveManual(state); break;
      case 'retry-save': Store.persist(state); break;
      case 'retry-init': bootstrap(); break;
      case 'logout':
        Store.logout().then(function () {
          Store.api.gate = 'login';
          Store.api.status = 'gate';
          state = defaultState();
          renderGate('login');
        });
        break;
      case 'server-backup':
        Store.backup().then(function (out) {
          toast(t('backupSaved') + (out && out.file ? ': ' + out.file : ''), 'ok');
        }).catch(function () { toast(t('saveError'), 'err'); });
        break;
      case 'modal-close': closeModal(); break;
      case 'modal-new-client': closeModal(); clientModal(null); break;
      case 'modal-new-item': closeModal(); itemModal(null); break;
      default: break;
    }
  }

  function onInput(e) {
    var el = e.target;
    if (!el) return;
    if (el.id === 'q') { listQuery = el.value; refreshList(); return; }
    var f = el.getAttribute('data-field');
    if (f && draft) {
      setField(f, el.type === 'checkbox' ? el.checked : el.value);
      updateComputed();
    }
  }

  function onChange(e) {
    var el = e.target;
    if (!el) return;
    if (el.id === 'logo-input') {
      if (el.files && el.files[0]) {
        resizeLogo(el.files[0], function (data) {
          if (!data) { toast(t('errTotal'), 'err'); return; }
          state.settings.business.logo = data;
          save(); render();
        });
      }
      return;
    }
    if (el.id === 'manual-file') {
      if (el.files && el.files[0]) {
        Store.openManual(el.files[0]).then(function (parsed) { applyLoaded(parsed); })
          .catch(function () { toast(t('openFailed'), 'err'); });
      }
      return;
    }
    if (el.id === 'import-input') {
      if (el.files && el.files[0]) importJsonFile(el.files[0]);
      return;
    }
    var s = el.getAttribute('data-setting');
    if (s) {
      setSetting(s, el.type === 'checkbox' ? el.checked : el.value);
      save();
      if (el.tagName === 'SELECT' || el.type === 'checkbox') render();
      return;
    }
    var f = el.getAttribute('data-field');
    if (f && draft) {
      if (f === 'discount.type' || f === 'status') { setField(f, el.value); render(); return; }
      if (f === 'vat.enabled') { setField(f, el.checked); updateComputed(); return; }
    }
  }

  /* ================= router ================= */
  function render() {
    var r = route();
    var app = $('#app');
    var html;
    if (Store.api.gate) { app.innerHTML = viewGate(Store.api.gate); return; }

    if (r === '/clients') html = viewClients();
    else if (r === '/items') html = viewItems();
    else if (r === '/settings') html = viewSettings();
    else if (r.indexOf('/invoice/') === 0) html = viewInvoice(r.slice('/invoice/'.length));
    else if (r === '/new') {
      if (!draft || !draftIsNew) { draft = newDraft(); draftIsNew = true; }
      html = viewEditor();
    } else if (r.indexOf('/edit/') === 0) {
      var eid = r.slice('/edit/'.length);
      if (!draft || draft.id !== eid || draftIsNew) {
        var inv = findInvoice(eid);
        if (!inv) { go('#/invoices'); return; }
        draft = draftFromInvoice(inv); draftIsNew = false;
      }
      html = viewEditor();
    } else html = viewInvoices();

    app.innerHTML = html;
    if (draft && (r === '/new' || r.indexOf('/edit/') === 0)) updateComputed();
  }

  /* ================= boot ================= */
  applyChrome();
  Store.onChange(function () { updateStoreBar(); });
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  window.addEventListener('hashchange', function () { if (!Store.api.gate) render(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeModal();
    if (e.key === 'Enter' && e.target && e.target.id === 'login-password') doLogin();
  });
  window.addEventListener('beforeunload', function (e) {
    if (Store.api.mode === 'file' && !Store.supportsFSA() && Store.api.dirty) {
      e.preventDefault();
      e.returnValue = t('saveBeforeLeave');
      return t('saveBeforeLeave');
    }
    return undefined;
  });
  if (!location.hash) {
    try { history.replaceState(null, '', '#/invoices'); } catch (err) { location.hash = '#/invoices'; }
  }
  bootstrap();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  /* hooks used by the automated browser tests */
  window.__app = {
    getState: function () { return state; },
    setState: function (s) { state = normalize(s); lang = state.settings.lang === 'en' ? 'en' : 'ar'; applyChrome(); render(); },
    render: render,
    bootstrap: bootstrap,
    store: function () { return Store.api; },
    save: save,
    setLang: function (l) { state.settings.lang = l; lang = l; applyChrome(); render(); },
    setTheme: function (t) { state.settings.theme = t; applyChrome(); render(); }
  };
})();
