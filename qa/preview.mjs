// Server pratinjau web lokal. Tidak diimpor ke aplikasi atau dikirim dalam bundle.
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';

const root = resolve(process.argv[2] || '.expo/qa-web');
const entry = resolve(root, 'index.html');
const phoneView = new URL('./ponsel.html', import.meta.url);
if (!existsSync(entry)) throw new Error('Ekspor web belum tersedia di ' + root);
const mime = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.ttf': 'font/ttf', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

// Diaktifkan hanya saat URL pratinjau berisi ?demo=...
function setPreview() {
  const url = new URL(window.location.href);
  const mode = url.searchParams.get('demo');
  const cases = { normal: 4, ekstrem: 8, kosong: 0, satu: 1, banyak: 1000, awal: 0 };
  if (!Object.hasOwn(cases, mode)) return;
  if (mode === 'awal') {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('mento-')) localStorage.removeItem(key);
    }
    localStorage.setItem('mento-profile', JSON.stringify({ version: 2, state: {
      onboardingDone: false, themeMode: url.searchParams.get('tema') === 'light' ? 'light' : 'dark',
    }}));
    history.replaceState(null, '', '/');
    return;
  }
  const extreme = mode === 'ekstrem' || mode === 'banyak';
  const now = Date.now();
  const themeMode = url.searchParams.get('tema') === 'light' ? 'light' : 'dark';
  const save = (domain, state) => window.localStorage.setItem('mento-' + domain, JSON.stringify({ state, version: 1 }));
  const sessions = Array.from({ length: cases[mode] }, (_, i) => {
    const endedAt = now - i * 86400000;
    const durationSeconds = i === 0 && extreme ? 86400 : (25 + i % 35) * 60;
    return {
      id: 'demo-' + i, mode: 'manual', startedAt: endedAt - durationSeconds * 1000,
      endedAt, durationSeconds, calories: extreme && !i ? 12474 : 265 + i % 50,
      exerciseId: ['beban_bebas', 'lari_outdoor', 'kettlebell', 'jalan_cepat'][i % 4],
      ...(extreme && !i && { catatan: 'Latihan kekuatan 💪 Tempo terkontrol. '.repeat(6).slice(0, 200),
        tags: ['RomanianDeadliftSingleLegKanan', 'Squat', 'Bench press', 'Pemanasan bahu', 'Pendinginan'] }),
    };
  });
  const ledger = sessions.map(({id, endedAt, durationSeconds}) => ({
    id: 'base:' + id, sessionId: id, occurredAt: endedAt, amount: durationSeconds / 60,
    reason: 'session_minutes', dateKey: new Date(endedAt).toLocaleDateString('sv-SE'),
    weekKey: new Date(endedAt - (new Date(endedAt).getDay() + 6) % 7 * 86400000).toLocaleDateString('sv-SE'),
  }));
  save('profile', { tinggiCm: 170, beratKg: extreme ? 82.5 : 75, targetKaloriHarian: extreme ? 10000 : 1000,
    targetMenitMingguan: extreme ? 3000 : 150, themeMode, onboardingDone: mode !== 'awal',
    ...(extreme && { goal: 'gain', programId: 'naik-gym-dasar', gelarAktif: 'Master 5.000 Menit' }) });
  save('sessions', { sessions });
  save('progress', { ledger, awardedKeys: ledger.map(item => item.id),
    saldo: ledger.reduce((sum, item) => sum + item.amount, 0), rescueCount: 0 });
  const unlocked = {};
  if (sessions.length) unlocked['langkah-pertama'] = { sessionId: 'demo-0', unlockedAt: now };
  if (extreme) unlocked['menit-5000'] = { sessionId: 'demo-0', unlockedAt: now };
  save('achievements', { unlocked });
  const workout = url.pathname.match(/^\/sesi\/([a-z_]+)$/);
  save('active-session', { activeSession: workout && workout[1] !== 'ringkasan' ? {
    sessionId: 'demo-aktif', exerciseId: workout[1], startedAt: now - (extreme ? 43198000 : 95000),
    status: 'running', accumulatedPausedMs: 0,
  } : null });
  if (url.searchParams.has('capture')) return;
  window.addEventListener('load', () => {
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;bottom:76px;right:6px;z-index:2147483647;background:#333;color:white;border-radius:8px;padding:4px;font:12px system-ui;';
    for (const [key, value, options] of [['demo', mode, Object.keys(cases)], ['tema', themeMode, ['dark', 'light']]]) {
      const select = document.createElement('select');
      select.setAttribute('aria-label', key);
      for (const item of options) select.add(new Option(item, item, false, item === value));
      select.onchange = () => {
        const next = new URL(window.location.href);
        next.searchParams.set('demo', mode);
        next.searchParams.set('tema', themeMode);
        next.searchParams.set(key, select.value);
        if (next.searchParams.get('demo') === 'awal' || next.pathname === '/onboarding') next.pathname = '/';
        window.location.assign(next);
      };
      box.append(select);
    }
    const hide = document.createElement('button');
    hide.textContent = '×';
    hide.setAttribute('aria-label', 'Tutup panel uji');
    hide.onclick = () => box.remove();
    box.append(hide);
    document.body.append(box);
  });
}

const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const file = resolve(root, '.' + url.pathname);
  res.setHeader('Cache-Control', 'no-store');
  if (url.pathname === '/ponsel') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(readFileSync(phoneView));
    return;
  }
  if (url.pathname === '/first-open') {
    res.writeHead(302, { Location: '/ponsel?fresh=1' });
    res.end();
    return;
  }
  if (file.startsWith(root + sep) && existsSync(file) && statSync(file).isFile() && mime[extname(file)]) {
    res.setHeader('Content-Type', mime[extname(file)]);
    createReadStream(file).pipe(res);
    return;
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (!existsSync(entry)) {
    res.writeHead(503);
    res.end('Ekspor web belum siap. Muat ulang setelah ekspor selesai.');
    return;
  }
  const index = readFileSync(entry, 'utf8');
  res.end(index.replace('</head>', '<script>(' + setPreview.toString() + ')()</script></head>'));
});
const port = Number(process.argv[3] || 4179);
server.listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/?demo=normal'));
