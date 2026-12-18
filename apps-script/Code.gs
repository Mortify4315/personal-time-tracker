/**
 * Penghubung extension ke Google Sheet pribadi.
 * 1) Jalankan `siapkan` sekali: bikin sheet-nya. 2) Deploy > Web app, Execute as: Me, Who has access: Anyone.
 */
const KODE = '__KODE__';            // sama dengan key di config.js
const NAMA_SHEET = '__NAMA_SHEET__';
const TASKS = ['__TASKS__'];        // sama dengan tasks di config.js; sesudah siapkan, ubah lewat tab Task Types
const ZONA = 'Asia/Jakarta';

/** Aman dijalankan ulang: sheet yang sudah ada nggak dibuat lagi. */
function siapkan() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SHEET_ID')) {
    const ss = SpreadsheetApp.create(NAMA_SHEET);
    ss.setSpreadsheetTimeZone(ZONA);
    const log = ss.getSheets()[0].setName('Log');
    log.getRange(1, 1, 1, 7).setValues([['ID', 'Task', 'Detail', 'Catatan', 'Mulai', 'Selesai', 'Sumber']]).setFontWeight('bold');
    log.setFrozenRows(1);
    ss.insertSheet('Task Types').getRange(1, 1, TASKS.length + 1, 1).setValues([['Task']].concat(TASKS.map((t) => [t])));
    props.setProperty('SHEET_ID', ss.getId());
  }
  Logger.log('Sheet: https://docs.google.com/spreadsheets/d/' + props.getProperty('SHEET_ID'));
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const req = JSON.parse(e.postData.contents);
    const key = String(req.key || '');
    if (!/^[0-9a-f]{32}$/.test(KODE) || key !== KODE) return json_({ ok: false, error: 'Kode akses nggak valid' });

    lock.waitLock(20000);
    const tasks = kolomA_('Task Types');
    const log = bacaLog_();
    const results = (req.ops || []).slice(0, 50).map((op) => {
      try { simpan_(log, tasks, op); return { op: op.op, ok: true }; } catch (err) {
        if (!err.tolak) throw err; // gangguan Google: biarkan extension kirim ulang
        return { op: op.op, ok: false, error: err.message };
      }
    });
    SpreadsheetApp.flush();

    const mine = log.rows.filter((r) => r.start);
    const running = mine.filter((r) => !r.end).sort((a, b) => b.start - a.start)[0] || null;
    const recent = mine.filter((r) => (r.end || Infinity) >= (Number(req.since) || 0));
    return json_({ ok: true, tasks, results, running: running && keluar_(running), recent: recent.map(keluar_) });
  } catch (err) {
    return json_({ ok: false, error: 'Sheet lagi bermasalah: ' + err.message });
  } finally {
    lock.releaseLock();
  }
}

/** Simpan satu entri. Aman dikirim ulang: ID yang sama nggak bikin baris baru. */
function simpan_(log, tasks, op) {
  if (!/^T\d{8}-\d{6}-\d{1,6}$/.test(op.id)) tolak_('ID salah');
  if (!tasks.includes(op.taskType)) tolak_('Task nggak ada di tab Task Types');
  const start = Number(op.start), end = op.end == null ? null : Number(op.end);
  if (!(start > 0) || start > Date.now() + 600000) tolak_('Jam mulai salah');
  if (end !== null && !(end >= start && end <= Date.now() + 600000)) tolak_('Jam selesai salah');
  const isi = { taskType: op.taskType, other: String(op.other || '').slice(0, 200), note: String(op.note || '').slice(0, 500) };

  let r = log.rows.find((x) => x.id === op.id);
  if (r) {
    Object.assign(r, isi);
    log.sheet.getRange(r.row, 2, 1, 3).setValues([[isi.taskType, teks_(isi.other), teks_(isi.note)]]);
    if (end !== null && !r.end) { r.end = end; tulisEnd_(log, r); }
    return;
  }
  // Satu timer saja: timer lain yang masih jalan ditutup saat timer baru mulai.
  if (end === null) log.rows.filter((x) => x.start && !x.end && x.start <= start).forEach((x) => { x.end = start; tulisEnd_(log, x); });

  r = Object.assign({ id: op.id, start, end, source: op.source === 'Manual' ? 'Manual' : 'Timer', row: log.next++ }, isi);
  if (r.row > log.sheet.getMaxRows()) log.sheet.insertRowAfter(log.sheet.getMaxRows());
  log.sheet.getRange(r.row, 5, 1, 2).setNumberFormat('dd mmm yyyy hh:mm');
  log.sheet.getRange(r.row, 1, 1, 7).setValues([[r.id, r.taskType, teks_(r.other), teks_(r.note), new Date(start), end ? new Date(end) : '', r.source]]);
  log.rows.push(r);
}

function bacaLog_() {
  const sheet = buka_().getSheetByName('Log');
  const v = sheet.getRange(1, 1, sheet.getMaxRows(), 7).getValues();
  const rows = [];
  let last = 1;
  v.forEach((c, i) => {
    if (c.some((x) => x !== '')) last = i + 1;
    if (i === 0 || !c[0]) return;
    rows.push({ row: i + 1, id: String(c[0]), taskType: c[1], other: String(c[2]), note: String(c[3]), start: ms_(c[4]), end: ms_(c[5]), source: c[6] });
  });
  return { sheet, rows, next: last + 1 };
}

function buka_() { return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID')); }
function tulisEnd_(log, r) { log.sheet.getRange(r.row, 6).setNumberFormat('dd mmm yyyy hh:mm').setValue(new Date(r.end)); }
function keluar_(r) { return { id: r.id, taskType: r.taskType, other: r.other, note: r.note, start: r.start, end: r.end, source: r.source }; }
function ms_(v) { return v && typeof v.getTime === 'function' ? v.getTime() : null; }
function teks_(s) { return /^[=+\-@']/.test(s) ? "'" + s : s; } // jangan sampai catatan dibaca sebagai rumus
function kolomA_(tab) { return buka_().getSheetByName(tab).getRange('A2:A').getValues().map((r) => String(r[0]).trim()).filter(String); }
function tolak_(msg) { const e = new Error(msg); e.tolak = true; throw e; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
