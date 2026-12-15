// غلاف ويندوز لـ«أنا وجسمي» (نسخة الحضانة) — Electron، تطبيق مستقل عن «رحلة داخل جسمي» لا يمسّه:
// AnaWaJismi.exe، ومجلد البيانات %APPDATA%\AnaWaJismi، ومجلد التثبيت AnaWaJismi.
// يعرض التطبيق من الملفات المحلية (www/) بلا إنترنت؛ التقدّم والتسجيلات في مجلد المستخدم.
const { app, BrowserWindow, Menu, shell, session, dialog } = require('electron');
const path = require('path'); const fs = require('fs'); const { fileURLToPath } = require('url');

app.setName('AnaWaJismi');                     // مجلد البيانات: %APPDATA%\AnaWaJismi
if (process.platform === 'win32') app.setAppUserModelId('com.feras.humanbody.nursery');
if (!app.requestSingleInstanceLock()) { app.quit(); }

const WWW = path.join(__dirname, 'www');
const ICON = path.join(__dirname, 'app.ico');
const page = (name) => path.join(WWW, name);
let win = null;
const isWeb = u => /^https?:/i.test(u);
const isLocal = u => { try { const rel = path.relative(WWW, fileURLToPath(u)); return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel); } catch { return false; } };
function buildInfo() { try { return JSON.parse(fs.readFileSync(page('build-info.json'), 'utf8')); } catch { return {}; } }

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 700, minHeight: 520,
    title: 'أنا وجسمي', icon: ICON, backgroundColor: '#FFF8EC',
    autoHideMenuBar: true, show: false,
    webPreferences: { contextIsolation: true, sandbox: true, spellcheck: false }
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (isWeb(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!isLocal(url)) { e.preventDefault(); if (isWeb(url)) shell.openExternal(url); } });
  win.on('page-title-updated', (e) => { e.preventDefault(); });
  win.loadFile(page('index.html'));
}

function buildMenu() {
  const template = [
    { label: 'التطبيق', submenu: [
      { label: 'الصفحة الرئيسية', accelerator: 'Alt+Home', click: () => win && win.loadFile(page('index.html')) },
      { type: 'separator' },
      { label: 'خروج', role: 'quit' }
    ]},
    { label: 'العرض', submenu: [
      { label: 'ملء الشاشة', role: 'togglefullscreen' },
      { label: 'تكبير', role: 'zoomIn' },
      { label: 'تصغير', role: 'zoomOut' },
      { label: 'الحجم الأصلي', role: 'resetZoom' }
    ]},
    { label: 'مساعدة', submenu: [
      { label: 'عن التطبيق', click: () => { const bi = buildInfo(); dialog.showMessageBox(win, {
        type: 'info', title: 'أنا وجسمي', buttons: ['حسنًا'],
        message: '«أنا وجسمي»: العربية والعلوم للأطفال دون السادسة',
        detail: `الإصدار ${app.getVersion()}${bi.kind ? ' · ' + bi.kind : ''}${bi.commit ? ' · ' + bi.commit : ''}${bi.built ? ' · ' + bi.built : ''} · Electron ${process.versions.electron}\n\n` +
          `يعمل بلا إنترنت. يُحفظ التقدّم والتسجيلات على هذا الجهاز.\n\n` +
          `النطق الآلي يحتاج أصواتًا مثبّتة في ويندوز للعربية والإنجليزية والصينية:\nالإعدادات ← الوقت واللغة ← الكلام ← إضافة أصوات.`
      }); } }
    ]}
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  // الميكروفون فقط (استوديو التسجيل في شاشة ولي الأمر)؛ كل الصلاحيات الأخرى مرفوضة
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb, details) => cb(isLocal(wc.getURL()) && perm === 'media' && Array.isArray(details.mediaTypes) && details.mediaTypes.length > 0 && details.mediaTypes.every(t => t === 'audio')));
  session.defaultSession.setPermissionCheckHandler((wc, perm, origin, details) => !!wc && isLocal(wc.getURL()) && perm === 'media' && details.mediaType === 'audio');
  // تصدير التسجيلات: نافذة حفظ تبدأ في «المستندات»
  session.defaultSession.on('will-download', (e, item) => {
    item.setSaveDialogOptions({ title: 'حفظ ملف التسجيلات', defaultPath: path.join(app.getPath('documents'), item.getFilename()) });
  });
  buildMenu();
  createWindow();
});

app.on('window-all-closed', () => app.quit());
