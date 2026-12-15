/* «أنا وجسمي»: سيناريوهات الطفل وولي الأمر في DOM مزيّف (jsdom).
   تُتخطّى إن لم تكن jsdom مثبّتة؛ لتشغيلها: NODE_PATH=<مجلد فيه jsdom> npm test */
const test = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
let hasDom = true; try { require.resolve('jsdom'); } catch { hasDom = false; }
const root = path.join(__dirname, '..');
const run = f => spawnSync(process.execPath, [path.join(root, 'tools/nursery-check', f), path.join(root, 'nursery')], { encoding: 'utf8', timeout: 240000, env: process.env });
for (const [f, name] of [['studio.cjs', 'استوديو التسجيل: كل الحالات'], ['audit.cjs', 'حالات الطفل وولي الأمر'], ['play.cjs', 'كل الوحدات للولد والبنت من أولها إلى آخرها']]) {
  test(name, { skip: !hasDom && 'jsdom غير مثبّتة' }, () => {
    const r = run(f); const out = r.stdout + r.stderr;
    assert.strictEqual(r.status, 0, out);
    assert.ok(!/^✗/m.test(out), out);
    assert.ok(/لا أخطاء/.test(out), out);
  });
}
