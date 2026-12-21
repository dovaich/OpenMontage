(async () => {
const { chromium } = require('playwright'); const fs = require('fs');
const [,, dir, fpsA, wA, list] = process.argv; const fps = +fpsA, NW = +wA; fs.mkdirSync(dir, { recursive: true });
const dur = JSON.parse(fs.readFileSync('lines.js', 'utf8').slice('window.LINES_DATA='.length).split('\nwindow.CUES')[0].replace(/;$/, '')).dur;
let jobs; if (list && list.includes(',')) jobs = list.split(',').filter(Boolean).map(t => [+t, `t${(+t).toFixed(2)}.jpg`]);
else { jobs = []; for (const rg of (list || `0-${Math.ceil(dur * fps)}`).split('+')) { const [a, b] = rg.split('-').map(Number); for (let i = a; i < b; i++) jobs.push([i / fps, `f${String(i).padStart(5, '0')}.jpg`]); } }
const N = jobs.length, t0 = Date.now(); let done = 0;
await Promise.all(Array.from({ length: Math.min(NW, N) }, async (_, w) => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const pg = await br.newPage({ viewport: { width: 540, height: 960 } });
  pg.on('console', m => { if (m.type() === 'error') console.log('PAGE', m.text()); }); pg.on('pageerror', e => { console.log('PAGEERR', e.message); process.exit(1); });
  await pg.goto('http://127.0.0.1:8811/index.html'); await pg.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
  while (jobs.length) { const [t, n] = jobs.shift(); const d = await pg.evaluate(t => { window.renderFrame(t); return document.getElementById('out').toDataURL('image/jpeg', 0.95); }, t); fs.writeFileSync(`${dir}/${n}`, Buffer.from(d.split(',')[1], 'base64')); if (++done % 150 === 0) console.log(done, '/', N, ((Date.now() - t0) / done).toFixed(0) + 'ms/frame'); }
  await br.close(); }));
console.log('done', N, ((Date.now() - t0) / 1000).toFixed(0) + 's');
})();
