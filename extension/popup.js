const $ = (id) => document.getElementById(id);
let S = null, showSetup = false;

// Chrome menutup popup begitu user klik ke luar, jadi isian form disimpan per ketikan.
const DRAFTS = { manual: ['mTask', 'mOther', 'mDate', 'mStart', 'mEnd', 'mNote'], otherForm: ['other'] };
const readDraft = (f) => JSON.parse(localStorage.getItem('draft_' + f) || 'null');
const clearDraft = (f) => localStorage.removeItem('draft_' + f);
function applyDraft(f) { const d = readDraft(f); if (d) for (const id of DRAFTS[f]) $(id).value = d[id]; return !!d; }
for (const f in DRAFTS) $(f).addEventListener('input', () => localStorage.setItem('draft_' + f, JSON.stringify(Object.fromEntries(DRAFTS[f].map((id) => [id, $(id).value])))));

const p2 = (n) => String(n).padStart(2, '0');
const hm = (t) => { const d = new Date(t); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const ymd = (t) => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const clock = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 3600)}:${p2(Math.floor(s / 60) % 60)}:${p2(s % 60)}`; };
const dur = (ms) => { const m = Math.round(ms / 60000); return m < 60 ? `${m} mnt` : `${Math.floor(m / 60)} j ${m % 60} mnt`; };
const label = (e) => (e.taskType === 'Other' && e.other ? e.other : e.taskType);

function fail(msg) { $('error').textContent = msg || ''; $('error').hidden = !msg; }
async function send(type, arg, extra) {
  fail('');
  const r = await chrome.runtime.sendMessage({ type, arg, ...extra });
  if (!r?.ok) fail(r?.error || 'Gagal');
  return r?.ok;
}

function render() {
  const ready = !!S.cfg, cur = S.running || S.paused;
  $('person').textContent = CONFIG.name;
  $('gear').hidden = !ready;
  $('gear').textContent = showSetup ? 'Tutup' : 'Setelan';
  $('gear').setAttribute('aria-expanded', showSetup);
  $('setup').hidden = !ready || !showSetup;
  $('main').hidden = !ready || showSetup;
  $('csv').hidden = !!S.cfg?.url; // mode sheet: datanya sudah ada di sheet
  $('idleMin').value = String(S.idleMin || 15);

  const sync = S.sync || {}, n = (S.queue || []).length;
  $('sync').hidden = !ready;
  $('sync').className = 'sync' + (sync.status === 'error' ? ' bad' : '');
  $('sync').textContent = sync.status === 'error' ? (n ? `${n} belum terkirim` : 'Gagal sinkron') : n ? 'Mengirim…' : 'Tersimpan';
  $('sync').title = sync.msg || 'Sinkron sekarang';
  if (!ready) return;

  const g = (S.gaps || [])[0];
  $('gap').hidden = !g || !S.running;
  if (g) { $('gapTitle').textContent = `Lo nggak aktif ${hm(g.from)} sampai ${hm(g.to)} (${dur(g.to - g.from)})`; $('gapStop').textContent = `Stop di ${hm(g.from)}`; }

  $('timer').hidden = !cur;
  $('timer').classList.toggle('paused', !S.running);
  if (cur) {
    $('task').textContent = label(cur);
    $('meta').textContent = S.running ? `Mulai ${ymd(cur.start) === ymd(Date.now()) ? '' : ymd(cur.start) + ' '}${hm(cur.start)}` : `Dijeda sejak ${hm(cur.since)}`;
    $('toggle').textContent = S.running ? 'Jeda' : 'Lanjut';
    $('toggle').disabled = $('stop').disabled = !!g;
    $('stop').textContent = S.running ? 'Stop' : 'Selesai';
    $('note').disabled = !S.running;
    $('lateBtn').hidden = !S.running || !!g;
    if (!S.running || g) $('late').hidden = true;
    if (document.activeElement !== $('note')) $('note').value = cur.note || '';
  }

  $('pickTitle').textContent = cur ? 'Ganti ke' : 'Mulai kerja';
  const tasks = S.tasks || [];
  $('chips').replaceChildren(...tasks.filter((t) => t === 'Other' || t !== S.running?.taskType).map((t) => {
    const b = document.createElement('button');
    b.textContent = t; b.disabled = !!g;
    b.onclick = () => {
      if (t === 'Other') { $('otherForm').hidden = false; $('other').focus(); } else { $('otherForm').hidden = true; $('other').value = ''; clearDraft('otherForm'); send('start', { taskType: t }); }
    };
    return b;
  }));
  if ($('mTask').options.length !== tasks.length) $('mTask').replaceChildren(...tasks.map((t) => new Option(t, t)));

  const rej = S.rejected || [];
  $('rejected').hidden = !rej.length;
  if (rej.length) $('rejectedText').textContent = `Ditolak sheet: ${rej.map((r) => `${label(r)} ${hm(r.start)} (${r.error})`).join(', ')}`;
  tick();
}

function tick() {
  if (!S?.cfg) return;
  const now = Date.now(), cur = S.running || S.paused;
  if (cur) $('clock').textContent = clock(cur.doneMs + (S.running ? now - cur.start : 0));
  const day = new Date(now).setHours(0, 0, 0, 0);
  const rows = (S.log || []).filter((e) => (e.end ?? now) > day && (e.end || e.id === S.running?.id));
  const len = (e) => Math.max(0, Math.min(e.end ?? now, now) - Math.max(e.start, day));
  $('total').textContent = dur(rows.reduce((a, e) => a + len(e), 0));
  const sig = JSON.stringify(rows) + Math.floor(now / 60000);
  if ($('list').dataset.sig === sig) return;
  $('list').dataset.sig = sig;
  $('list').replaceChildren(...(rows.length ? rows.sort((a, b) => b.start - a.start).map((e) => {
    const li = document.createElement('li');
    for (const t of [`${hm(e.start)}–${e.end ? hm(e.end) : '…'}`, label(e) + (e.note ? ` · ${e.note}` : ''), dur(len(e))]) {
      const c = document.createElement('span'); c.textContent = t; li.append(c);
    }
    li.title = e.note || label(e);
    return li;
  }) : [Object.assign(document.createElement('li'), { className: 'empty', textContent: 'Belum ada entri.' })]));
}

const reveal = (btn, el) => { $(el).hidden = !$(el).hidden; $(btn).setAttribute('aria-expanded', !$(el).hidden); };

$('gear').onclick = () => { showSetup = !showSetup; render(); };
$('sync').onclick = () => send('sync').then(() => S.sync.status === 'error' && fail(S.sync.msg));
$('toggle').onclick = () => send(S.running ? 'pause' : 'resume');
$('stop').onclick = () => send('stop');
$('note').oninput = () => S.running && send('note', { id: S.running.id, note: $('note').value });
$('note').onkeydown = (e) => { if (e.key === 'Enter') $('note').blur(); };
$('drop').onclick = () => send('dropRejected');
document.querySelectorAll('[data-gap]').forEach((b) => { b.onclick = () => send('gap', { mode: b.dataset.gap }); });
$('otherForm').onsubmit = async (e) => { e.preventDefault(); if (await send('start', { taskType: 'Other', other: $('other').value.trim() })) { $('other').value = ''; $('otherForm').hidden = true; clearDraft('otherForm'); } };
$('lateBtn').onclick = () => { $('lateAt').value = `${ymd(Date.now())}T${hm(Date.now())}`; reveal('lateBtn', 'late'); };
$('late').onsubmit = (e) => {
  e.preventDefault();
  const at = new Date($('lateAt').value).getTime();
  if (at < S.running.start || at > Date.now()) return fail('Jamnya harus di antara mulai dan sekarang');
  $('late').hidden = true; send('stop', { at });
};
$('manualBtn').onclick = () => { $('mDate').value ||= ymd(Date.now()); reveal('manualBtn', 'manual'); if ($('manual').hidden) clearDraft('manual'); };
$('mTask').onchange = () => { $('mOtherWrap').hidden = $('mTask').value !== 'Other'; };
const manualRange = () => {
  const start = new Date(`${$('mDate').value}T${$('mStart').value}`).getTime(), end = new Date(`${$('mDate').value}T${$('mEnd').value}`);
  if (end.getTime() < start) end.setDate(end.getDate() + 1); // lewat tengah malam
  return { start, end: end.getTime() };
};
$('manual').oninput = () => { const r = manualRange(); $('mSave').textContent = r.end > r.start ? `Simpan ${dur(r.end - r.start)}` : 'Simpan'; };
$('manual').onsubmit = async (e) => {
  e.preventDefault();
  if (!(await send('manual', { taskType: $('mTask').value, other: $('mOther').value.trim(), note: $('mNote').value.trim(), ...manualRange() }))) return;
  clearDraft('manual'); $('manual').reset(); $('manual').hidden = true; $('mOtherWrap').hidden = true; $('mSave').textContent = 'Simpan';
};
$('idleMin').onchange = () => send('settings', { idleMin: $('idleMin').value });
$('csv').onclick = () => {
  // Awalan =+-@ diberi kutip supaya nggak dibaca sebagai rumus di Excel/Sheets.
  const cell = (v) => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const at = (t) => (t ? `${ymd(t)} ${hm(t)}` : '');
  const rows = [['Mulai', 'Selesai', 'Menit', 'Task', 'Detail', 'Catatan', 'Sumber'],
    ...(S.log || []).map((e) => [at(e.start), at(e.end), e.end ? Math.round((e.end - e.start) / 60000) : '', e.taskType, e.other, e.note, e.source])];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
  a.download = `time-tracker-${ymd(Date.now())}.csv`;
  a.click();
};

// Dibuka di tab, karena popup bisa tertutup sendiri waktu jendela pilih file muncul.
const inTab = location.hash === '#impor';
$('imp').onclick = () => (inTab ? $('impFile').click() : chrome.tabs.create({ url: 'popup.html#impor' }));
function parseCsv(text) {
  const rows = [[]]; let cell = '', q = false;
  const s = text.replace(/^\ufeff/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; }
    else if (c === '"') q = true;
    else if (c === ',') { rows.at(-1).push(cell); cell = ''; }
    else if (c === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  rows.at(-1).push(cell);
  return rows.filter((r) => r.some((c) => c.trim())).map((r) => r.map((c) => c.trim().replace(/^'(?=[=+\-@])/, '')));
}
$('impFile').onchange = async () => {
  const file = $('impFile').files[0];
  if (!file) return;
  fail(''); $('impDone').hidden = true;
  const [head, ...body] = parseCsv(await file.text());
  $('impFile').value = '';
  const col = (n) => head?.indexOf(n) ?? -1;
  const miss = ['Mulai', 'Selesai', 'Task'].filter((n) => col(n) < 0);
  if (miss.length) return fail(`Kolom ${miss.join(', ')} nggak ada di file ini`);
  const time = (v) => (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(v) ? new Date(v.replace(' ', 'T')).getTime() : 0);
  const rows = body.map((r) => ({ start: time(r[col('Mulai')]), end: time(r[col('Selesai')]), taskType: r[col('Task')], other: r[col('Detail')], note: r[col('Catatan')] }));
  const res = await chrome.runtime.sendMessage({ type: 'import', arg: { rows } });
  if (!res?.ok) return fail(res?.error || 'Gagal');
  $('impDone').textContent = `${res.result.masuk} catatan masuk${res.result.dobel ? `, ${res.result.dobel} sudah ada` : ''}`;
  $('impDone').hidden = false;
};
if (inTab) showSetup = true;

const refresh = async () => { S = await chrome.storage.local.get(null); render(); };
chrome.storage.onChanged.addListener(refresh);
refresh().then(async () => {
  if (JSON.stringify(S.cfg) !== JSON.stringify(CONFIG) && await send('connect', null, { cfg: CONFIG })) await refresh();
  if (applyDraft('otherForm')) $('otherForm').hidden = false;
  if (applyDraft('manual')) { reveal('manualBtn', 'manual'); $('mTask').onchange(); $('manual').oninput(); }
  if (S.cfg) chrome.runtime.sendMessage({ type: 'opened' });
});
setInterval(tick, 1000);
