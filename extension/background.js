// Semua perubahan timer terjadi di sini dan disimpan lokal dulu, baru dikirim ke sheet.
const MIN = 60000;
const DEFAULTS = {
  cfg: null,        // salinan CONFIG dari config.js; url kosong = mode lokal
  tasks: [],
  running: null,    // { id, taskType, other, note, start, doneMs }
  paused: null,     // { taskType, other, note, doneMs, since }
  gaps: [],         // waktu nggak aktif yang belum diputuskan: { from, to }
  queue: [],        // entri yang belum sampai ke sheet
  rejected: [],     // entri yang ditolak server
  log: [],          // mode sheet: sejak kemarin. mode lokal: SEMUA catatan, jangan dipangkas
  sync: { status: 'idle', msg: '', at: 0 },
  idleMin: 15, idleSince: null, lastSeen: 0, rev: 0,
};

// ---------- state ----------
let chain = Promise.resolve();
const load = async () => ({ ...structuredClone(DEFAULTS), ...(await chrome.storage.local.get(null)) });

/** Jalankan perubahan satu per satu supaya klik cepat dan sinkron nggak saling timpa. */
function mutate(fn) {
  const run = chain.then(async () => {
    const s = await load();
    const out = await fn(s);
    await chrome.storage.local.set(s);
    await paintBadge(s);
    return out;
  });
  chain = run.catch(() => {});
  return run;
}

function newId(t) {
  const d = new Date(t), p = (n) => String(n).padStart(2, '0');
  return `T${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}-${Math.floor(Math.random() * 900000 + 100000)}`;
}

function enqueue(s, e) {
  const entry = { id: e.id, taskType: e.taskType, other: e.other || '', note: e.note || '', start: e.start, end: e.end ?? null, source: e.source || 'Timer' };
  const op = { op: crypto.randomUUID(), ...entry };
  const q = s.queue.findIndex((x) => x.id === e.id);
  if (q >= 0) s.queue[q] = op; else s.queue.push(op);
  const l = s.log.findIndex((x) => x.id === e.id);
  if (l >= 0) s.log[l] = entry; else s.log.push(entry);
}

function open(s, f, start, doneMs = 0) {
  s.running = { id: newId(start), taskType: f.taskType, other: f.other || '', note: f.note || '', start, doneMs };
  s.paused = null; s.gaps = []; s.idleSince = null; s.lastSeen = Date.now();
  enqueue(s, s.running);
}

function close(s, at) {
  const r = s.running;
  const end = Math.max(r.start, Math.min(at, Date.now()));
  enqueue(s, { ...r, end });
  s.running = null; s.gaps = []; s.idleSince = null;
  return { ...r, doneMs: r.doneMs + end - r.start };
}

// ---------- aksi dari popup / shortcut ----------
const actions = {
  start(s, f) {
    if (!s.tasks.includes(f.taskType)) throw new Error('Task nggak dikenal');
    if (f.taskType === 'Other' && !f.other?.trim()) throw new Error('Isi dulu kerjaannya apa');
    const now = Date.now(), r = s.running;
    // Salah pencet: ganti dalam 1 menit pertama dianggap koreksi, bukan entri baru.
    if (r && !r.doneMs && now - r.start < MIN) {
      Object.assign(r, { taskType: f.taskType, other: f.other || '' });
      return enqueue(s, r);
    }
    if (r) close(s, now);
    open(s, f, now);
  },
  pause(s) {
    if (!s.running) return;
    const { taskType, other, note, doneMs } = close(s, Date.now());
    s.paused = { taskType, other, note, doneMs, since: Date.now() };
  },
  resume(s) {
    if (s.paused) open(s, s.paused, Date.now(), s.paused.doneMs);
  },
  stop(s, { at } = {}) {
    if (s.running) close(s, at ?? Date.now());
    s.paused = null;
  },
  note(s, { id, note }) {
    if (s.running?.id !== id) return;
    s.running.note = note.slice(0, 500);
    enqueue(s, s.running);
  },
  manual(s, e) {
    if (!s.tasks.includes(e.taskType)) throw new Error('Pilih task dulu');
    if (e.taskType === 'Other' && !e.other?.trim()) throw new Error('Isi dulu kerjaannya apa');
    if (!(e.end > e.start)) throw new Error('Jam selesai harus setelah jam mulai');
    if (e.end > Date.now()) throw new Error('Jam selesai belum lewat');
    enqueue(s, { ...e, id: newId(Date.now()), source: 'Manual' });
  },
  /** Semua baris dicek dulu; kalau satu salah, nggak ada yang masuk. ID dibuat dari isinya, jadi impor ulang nggak dobel. */
  import(s, { rows }) {
    const list = rows.map((r, i) => {
      const bad = (m) => { throw new Error(`Baris ${i + 2}: ${m}`); };
      if (!(r.start > 0) || !(r.end > r.start)) bad('jam mulai atau selesai salah');
      if (r.end > Date.now()) bad('jam selesai belum lewat');
      const e = { taskType: r.taskType, other: (r.other || '').slice(0, 200), note: (r.note || '').slice(0, 500), start: r.start, end: r.end, source: 'Manual' };
      if (!s.tasks.includes(e.taskType)) {
        if (!s.tasks.includes('Other')) bad(`kategori "${e.taskType}" nggak ada`);
        e.other = [e.taskType, e.other].filter(Boolean).join(': ').slice(0, 200); e.taskType = 'Other';
      }
      let h = 0;
      for (const c of JSON.stringify([e.start, e.end, e.taskType, e.other, e.note])) h = (h * 31 + c.charCodeAt(0)) % 900000;
      return { ...e, id: newId(e.start).replace(/\d+$/, String(h + 100000)) };
    });
    const ada = new Set(s.log.map((e) => e.id)), baru = list.filter((e) => !ada.has(e.id) && ada.add(e.id));
    baru.forEach((e) => enqueue(s, e));
    return { masuk: baru.length, dobel: list.length - baru.length };
  },
  /** mode: keep = hitung semua, cut = buang jeda lalu lanjut, stop = berhenti sejak jeda */
  gap(s, { mode }) {
    const g = s.gaps[0];
    if (!g || !s.running) { s.gaps = []; return; }
    if (mode === 'keep') { s.gaps.shift(); return; }
    const rest = s.gaps.slice(1), lastSeen = s.lastSeen, idleSince = s.idleSince;
    const f = close(s, g.from);
    if (mode === 'stop') return;
    open(s, f, g.to, f.doneMs);
    Object.assign(s, { gaps: rest, lastSeen, idleSince });
  },
  dropRejected(s) { s.rejected = []; },
  settings(s, { idleMin }) { s.idleMin = Math.min(120, Math.max(5, Number(idleMin) || 15)); },
};

async function act(name, arg) {
  const out = await mutate((s) => { s.rev++; return actions[name](s, arg || {}); });
  if (name === 'settings') setIdleInterval();
  if (name === 'gap') chrome.notifications.clear('gap');
  if (name === 'note') scheduleFlush(); else flush();
  return out;
}

// ---------- sinkron ke sheet ----------
let flushing = null, again = false, noteTimer;
function scheduleFlush() { clearTimeout(noteTimer); noteTimer = setTimeout(flush, 1500); }
function flush() {
  if (flushing) { again = true; return flushing; }
  flushing = (async () => {
    let ok;
    do { again = false; ok = await syncOnce(); } while (ok && (again || (await load()).queue.length));
  })().finally(() => { flushing = null; });
  return flushing;
}

async function call(cfg, body) {
  const res = await fetch(cfg.url, {
    method: 'POST', credentials: 'omit', redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ key: cfg.key, ...body }),
    signal: AbortSignal.timeout(45000),
  });
  const text = await res.text();
  try { return JSON.parse(text); } catch { throw new Error('Balasan Apps Script bukan JSON. Cek deployment-nya (Who has access: Anyone).'); }
}

function since() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 1); return d.getTime(); }

async function syncOnce() {
  const s0 = await load();
  if (!s0.cfg) return false;
  if (!s0.cfg.url) return mutate((s) => { s.queue = []; s.sync = { status: 'ok', msg: '', at: Date.now() }; return true; });
  const ops = s0.queue.slice(0, 50);
  let res, err;
  try { res = await call(s0.cfg, { ops, since: since() }); if (!res.ok) err = res.error; } catch (e) {
    err = e.name === 'TypeError' || e.name === 'TimeoutError' ? 'Belum nyambung, nanti dicoba lagi' : e.message;
  }
  return mutate((s) => {
    if (err) { s.sync = { status: 'error', msg: err, at: s.sync.at }; return false; }
    for (const r of res.results) {
      const i = s.queue.findIndex((x) => x.op === r.op);
      if (i < 0) continue; // sudah diganti versi yang lebih baru
      const [op] = s.queue.splice(i, 1);
      if (!r.ok) s.rejected.push({ ...op, error: r.error });
    }
    s.tasks = res.tasks;
    s.sync = { status: 'ok', msg: '', at: Date.now() };
    if (!s.queue.length && s.rev === s0.rev) reconcile(s, res);
    return true;
  });
}

/** Sheet yang jadi acuan kalau nggak ada perubahan lokal (mis. baris di sheet diedit tangan). */
function reconcile(s, res) {
  s.log = res.recent;
  const r = res.running;
  if (!r) { if (s.running) { s.running = null; s.gaps = []; s.idleSince = null; } return; }
  if (s.running?.id === r.id) { Object.assign(s.running, { taskType: r.taskType, other: r.other, note: r.note }); return; }
  s.running = { id: r.id, taskType: r.taskType, other: r.other, note: r.note, start: r.start, doneMs: 0 };
  s.paused = null; s.gaps = []; s.idleSince = null; s.lastSeen = Date.now();
}

async function connect(cfg) {
  const old = await load();
  if (!cfg.url) {
    if (old.cfg?.url) throw new Error('Pindah dari sheet ke mode lokal belum didukung');
    return mutate((s) => { Object.assign(s, { cfg, tasks: cfg.tasks, sync: { status: 'ok', msg: '', at: Date.now() } }); });
  }
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(cfg.url)) throw new Error('URL harus diawali https://script.google.com/macros/s/ dan diakhiri /exec');
  const res = await call(cfg, { ops: [], since: since() });
  if (!res.ok) throw new Error(res.error);
  await mutate((s) => {
    // Dari mode lokal ke sheet: kirim semua catatan lama.
    if (s.cfg && !s.cfg.url) s.queue = s.log.map((e) => ({ op: crypto.randomUUID(), ...e }));
    Object.assign(s, { cfg, tasks: res.tasks, sync: { status: 'ok', msg: '', at: Date.now() } });
    if (!s.queue.length) reconcile(s, res);
  });
}

// ---------- deteksi nggak aktif / laptop tidur ----------
async function checkActivity() {
  const { idleMin } = await load();
  const st = await chrome.idle.queryState(idleMin * 60);
  const gap = await mutate((s) => {
    const now = Date.now(), lim = s.idleMin * MIN, prev = s.lastSeen;
    s.lastSeen = now;
    if (!s.running) { s.idleSince = null; return null; }
    if (!s.idleSince && prev && now - prev > lim) s.idleSince = prev; // laptop tidur / Chrome ditutup
    if (st !== 'active') { s.idleSince ??= st === 'idle' ? now - lim : now; return null; }
    if (!s.idleSince) return null;
    const g = { from: Math.max(s.idleSince, s.running.start), to: now };
    s.idleSince = null;
    if (g.to - g.from < lim) return null;
    s.gaps.push(g);
    return g;
  });
  if (gap) notifyGap(gap);
}

function notifyGap(g) {
  const hm = (t) => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  chrome.notifications.create('gap', {
    type: 'basic', iconUrl: 'icons/128.png', requireInteraction: true,
    title: 'Timer masih jalan waktu lo nggak aktif',
    message: `${hm(g.from)} sampai ${hm(g.to)}. Waktu ini mau dihitung?`,
    buttons: [{ title: 'Potong & lanjut' }, { title: 'Hitung semua' }],
  });
}

async function setIdleInterval() { chrome.idle.setDetectionInterval((await load()).idleMin * 60); }

// ---------- ikon ----------
async function paintBadge(s) {
  let text = '', color = '#6b59d3', title = chrome.runtime.getManifest().name;
  if (s.running) {
    const m = Math.floor((s.running.doneMs + Date.now() - s.running.start) / MIN);
    text = m < 60 ? `${m}m` : m < 600 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` : `${Math.floor(m / 60)}j`;
    title = `${s.running.taskType} sedang jalan`;
  } else if (s.paused) { text = 'II'; color = '#7a5a00'; title = `${s.paused.taskType} dijeda`; }
  if (s.gaps.length) { text = '?'; color = '#b3402a'; title = 'Ada waktu nggak aktif yang perlu dicek'; }
  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color });
  await chrome.action.setBadgeTextColor({ color: '#ffffff' });
  await chrome.action.setTitle({ title });
}

// ---------- event ----------
function boot() {
  chrome.alarms.create('tick', { periodInMinutes: 1 });
  setIdleInterval();
  checkActivity().then(flush);
}
chrome.runtime.onInstalled.addListener(boot);
chrome.runtime.onStartup.addListener(boot);
chrome.alarms.onAlarm.addListener(async () => {
  await checkActivity();
  const s = await load();
  if (s.queue.length || Date.now() - s.sync.at > 10 * MIN) flush();
});
chrome.idle.onStateChanged.addListener(checkActivity);
chrome.notifications.onButtonClicked.addListener((id, i) => { if (id === 'gap') act('gap', { mode: i === 0 ? 'cut' : 'keep' }); });
chrome.notifications.onClicked.addListener(openPopup);
chrome.commands.onCommand.addListener(async (c) => {
  if (c !== 'toggle-timer') return;
  const s = await load();
  if (s.gaps.length || (!s.running && !s.paused)) openPopup();
  else act(s.running ? 'pause' : 'resume');
});
function openPopup() { chrome.action.openPopup?.().catch(() => {}); }

chrome.runtime.onMessage.addListener((m, _sender, reply) => {
  (async () => {
    if (m.type === 'connect') { await connect(m.cfg); flush(); }
    else if (m.type === 'opened') { await checkActivity(); flush(); }
    else if (m.type === 'sync') await flush();
    else if (Object.hasOwn(actions, m.type)) return act(m.type, m.arg);
    else throw new Error('Perintah nggak dikenal');
  })().then((result) => reply({ ok: true, result }), (e) => reply({ ok: false, error: e.message }));
  return true;
});
