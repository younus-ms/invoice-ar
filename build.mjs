/* Build: dist/pwa (installable PWA) and dist/invoice.html (single file). */
import fs from 'node:fs';
import path from 'node:path';

const root = path.dirname(new URL(import.meta.url).pathname);
const src = path.join(root, 'src');
const dist = path.join(root, 'dist');
const pwa = path.join(dist, 'pwa');

function rmrf(p) { fs.rmSync(p, { recursive: true, force: true }); }
function read(p) { return fs.readFileSync(p, 'utf8'); }
function write(p, data) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); }
function b64(p) { return fs.readFileSync(p).toString('base64'); }

rmrf(dist);
fs.mkdirSync(pwa, { recursive: true });

const css = read(path.join(src, 'styles.css'));
const core = read(path.join(src, 'core.js'));
const app = read(path.join(src, 'app.js'));
const indexTpl = read(path.join(src, 'index.html'));
const sw = read(path.join(src, 'sw.js'));
const manifest = read(path.join(src, 'manifest.webmanifest'));

/* ---------- 1. PWA build ---------- */
write(path.join(pwa, 'index.html'), indexTpl);
write(path.join(pwa, 'styles.css'), css);
write(path.join(pwa, 'core.js'), core);
write(path.join(pwa, 'app.js'), app);
write(path.join(pwa, 'sw.js'), sw);
write(path.join(pwa, 'manifest.webmanifest'), manifest);
for (const f of ['app-arabic.woff2', 'icon-192.png', 'icon-512.png', 'icon-180.png', 'icon-maskable-512.png']) {
  fs.mkdirSync(path.join(pwa, 'assets'), { recursive: true });
  fs.copyFileSync(path.join(root, 'assets', f), path.join(pwa, 'assets', f));
}

/* ---------- 2. single-file build ---------- */
const fontB64 = b64(path.join(root, 'assets', 'app-arabic.woff2'));
const cssInline = css.replace(
  'url("assets/app-arabic.woff2") format("woff2")',
  'url(data:font/woff2;base64,' + fontB64 + ') format("woff2")'
);
const icon192 = b64(path.join(root, 'assets', 'icon-192.png'));
const icon180 = b64(path.join(root, 'assets', 'icon-180.png'));
const manifestInline = Buffer.from(manifest, 'utf8').toString('base64');

// String.replace treats $&, $`, $' and $$ in the replacement specially, which
// silently corrupts inlined code, so every replacement goes through a function.
const rep = (haystack, needle, replacement) => haystack.replace(needle, () => replacement);

const guard = (code) => {
  if (code.indexOf('</script') !== -1) throw new Error('inlined script would close the tag early');
  return code;
};

let single = indexTpl;
single = rep(single, '<link rel="manifest" href="manifest.webmanifest">',
  '<link rel="manifest" href="data:application/manifest+json;base64,' + manifestInline + '">');
single = rep(single, '<link rel="apple-touch-icon" href="assets/icon-180.png">',
  '<link rel="apple-touch-icon" href="data:image/png;base64,' + icon180 + '">');
single = rep(single, '<link rel="icon" href="assets/icon-192.png" type="image/png">',
  '<link rel="icon" href="data:image/png;base64,' + icon192 + '" type="image/png">');
single = rep(single, '<link rel="stylesheet" href="styles.css">', '<style>\n' + cssInline + '\n</style>');
single = rep(single, '<script src="core.js"></script>', '<script>\n' + guard(core) + '\n</script>');
single = rep(single, '<script src="app.js"></script>', '<script>\n' + guard(app) + '\n</script>');

write(path.join(dist, 'invoice.html'), single);

/* ---------- 3. v2 editions ---------- */
const store = read(path.join(src, 'store.js'));

// server edition: plain files under /public, served by server/server.js
const srv = path.join(root, 'server', 'public');
fs.mkdirSync(srv, { recursive: true });
write(path.join(srv, 'index.html'),
  indexTpl
   .replace('<link rel="manifest" href="manifest.webmanifest">', '')
   .replace('<link rel="apple-touch-icon" href="assets/icon-180.png">', '')
   .replace('<link rel="icon" href="assets/icon-192.png" type="image/png">', '')
   .replace('<script src="core.js"></script>',
     '<script>window.__EDITION__="server";</script>\n<script src="core.js"></script>')
   .replace('<script src="app.js"></script>',
     '<script src="store.js"></script>\n<script src="app.js"></script>'));
write(path.join(srv, 'styles.css'), css);
write(path.join(srv, 'core.js'), core);
write(path.join(srv, 'store.js'), store);
write(path.join(srv, 'app.js'), app);
for (const f of ['app-arabic.woff2', 'icon-192.png', 'icon-512.png', 'icon-180.png']) {
  fs.mkdirSync(path.join(srv, 'assets'), { recursive: true });
  fs.copyFileSync(path.join(root, 'assets', f), path.join(srv, 'assets', f));
}

// local-file edition: installable folder + single file
const fileDir = path.join(dist, 'file');
fs.mkdirSync(fileDir, { recursive: true });
write(path.join(fileDir, 'index.html'),
  indexTpl
   .replace('<script src="core.js"></script>',
     '<script>window.__EDITION__="file";</script>\n<script src="core.js"></script>')
   .replace('<script src="app.js"></script>',
     '<script src="store.js"></script>\n<script src="app.js"></script>'));
write(path.join(fileDir, 'styles.css'), css);
write(path.join(fileDir, 'core.js'), core);
write(path.join(fileDir, 'store.js'), store);
write(path.join(fileDir, 'app.js'), app);
write(path.join(fileDir, 'sw.js'), sw);
write(path.join(fileDir, 'manifest.webmanifest'), manifest);
for (const f of ['app-arabic.woff2', 'icon-192.png', 'icon-512.png', 'icon-180.png', 'icon-maskable-512.png']) {
  fs.mkdirSync(path.join(fileDir, 'assets'), { recursive: true });
  fs.copyFileSync(path.join(root, 'assets', f), path.join(fileDir, 'assets', f));
}

let singleFile = indexTpl;
singleFile = rep(singleFile, '<link rel="manifest" href="manifest.webmanifest">',
  '<link rel="manifest" href="data:application/manifest+json;base64,' + manifestInline + '">');
singleFile = rep(singleFile, '<link rel="apple-touch-icon" href="assets/icon-180.png">',
  '<link rel="apple-touch-icon" href="data:image/png;base64,' + icon180 + '">');
singleFile = rep(singleFile, '<link rel="icon" href="assets/icon-192.png" type="image/png">',
  '<link rel="icon" href="data:image/png;base64,' + icon192 + '" type="image/png">');
singleFile = rep(singleFile, '<link rel="stylesheet" href="styles.css">', '<style>\n' + cssInline + '\n</style>');
singleFile = rep(singleFile, '<script src="core.js"></script>',
  '<script>window.__EDITION__="file";</script>\n<script>\n' + guard(core) + '\n</script>');
singleFile = rep(singleFile, '<script src="app.js"></script>',
  '<script>\n' + guard(store) + '\n</script>\n<script>\n' + guard(app) + '\n</script>');
write(path.join(dist, 'invoice-file.html'), singleFile);
if (singleFile.indexOf(app) === -1 || singleFile.indexOf(store) === -1) throw new Error('single-file edition was altered while inlining');
const sizeOf = (p) => (fs.statSync(p).size / 1024).toFixed(0) + ' KB';
console.log('dist/invoice-file.html', sizeOf(path.join(dist, 'invoice-file.html')));
console.log('server/public/index.html', sizeOf(path.join(srv, 'index.html')));
console.log('dist/file/index.html', sizeOf(path.join(fileDir, 'index.html')));

// sanity: the inlined scripts must be byte-identical to the sources
if (single.indexOf(core) === -1) throw new Error('core.js was altered while inlining');
if (single.indexOf(app) === -1) throw new Error('app.js was altered while inlining');

const kb = (p) => (fs.statSync(p).size / 1024).toFixed(0) + ' KB';
console.log('dist/invoice.html', kb(path.join(dist, 'invoice.html')));
console.log('dist/pwa/index.html', kb(path.join(pwa, 'index.html')));
