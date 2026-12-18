# Personal time tracker: handoff for the AI agent

You are building a personal time tracker (a Chrome extension) for the user's **other work**, outside the team whose tracker they already use. They like that team tracker and want something similar, just for themself. This repo holds a working, tested starter. Your job: a short interview, then adapt the starter, test it, and help them install it.

Talk in casual Indonesian ("gue/lo"), short messages, no technical terms. Ask one question at a time.

## What's in this repo
| Path | What |
|---|---|
| `preview.png` | What the starter looks like. It has no overtime yet. |
| `mockup.html` | The target design: regular, overtime, paused, and monthly recap, in light and dark. The numbers and the 20:00 to 04:00 schedule are examples. |
| `extension/` | The extension. Works as is, without any account or server. |
| `extension/config.js` | Name, task list, and the Google Sheet connection (empty = local mode). |
| `apps-script/Code.gs` | Only for Google Sheet mode: the small script that writes to the user's own sheet. |

## Hard rules
- **Keep it separate from the team tracker.** Never read from, write to, or copy codes from the team's sheet, script or extension folder. Don't edit or remove the team extension; team hours still go there.
- Use the user's **personal** Google account for the sheet and script, not a team account. If this other work has its own Google account, ask which one they prefer.
- No code before the interview is done and the user has approved your summary (Step 3).
- Never delete the user's files or data. This repo is public, their copy is not: never commit or push their copy, because in Sheet mode `config.js` holds the access code to their sheet. Don't put their answers, company names or codes in this repo, issues or pull requests.
- Don't rewrite the starter from scratch. The timer logic in `background.js` already handles the hard parts. Change only what the answers need.

## Step 1: Check where you are
- Your commands must run on the user's own laptop, not in a sandbox or cloud. If they don't, stop and ask the user to paste the prompt into an agent that runs on the laptop (Claude Code, or the Code tab in the Claude desktop app).
- Note the OS and the browser. Chrome, Edge and Brave work. Safari and Firefox don't; suggest Chrome.
- Read all the files in `extension/` and `apps-script/` before the interview, so you know what is easy to change.

## Step 2: Mini-interview
The user has one full-time annotation job for a company abroad, and works through the night in Indonesia to match its hours. So one shift usually covers two dates. They are fine with seeing only Indonesian time (WIB); **what matters is that the day is always clear.** **The main point of this tracker is regular hours versus overtime.** Everything else is secondary.

Open with something like: *"Gue mau tanya 7 hal singkat dulu biar tracker-nya pas buat lo. Kalau mau cepet, bilang 'default semua' kapan aja."*

Use your question tool with clickable options if you have one. Put the default first. If the user says "default semua", use the defaults for everything left, but still ask questions 1 and 2: only they know the answers. Skip anything they already answered. They don't need to name the company.

1. **Versi yang udah lo bikin, apa yang kurang?** They already made an overtime timer and weren't happy with it. Ask for the files or a screenshot, what bothers them most, and what must stay. Also ask: udah ada jam yang kecatat di situ, dan mau dipindahin ke yang baru? (default: ya) Take ideas from it, but build on this starter unless they prefer to keep theirs.
2. **Jam kerja sama lemburnya dihitung gimana?** Ask these one at a time:
   - Jam kerja resminya jam berapa sampai jam berapa, hari apa aja, dalam WIB? Then ask whether those WIB hours move when the office country changes its clocks. If so, ask which city the office is in.
   - Shift yang lewat tengah malam masuk hari apa? Use an example with their own hours: *"Mulai Kamis 20:00, selesai Jumat 05:00. Di laporan itu Kamis atau Jumat?"* Default: hari mulainya. If a shift can start after midnight, ask about that case too, because HR may use the office's date, which is a day earlier.
   - Lembur itu yang mana: di luar jam resmi, lewat sekian jam sehari, lewat sekian jam seminggu, atau lo tandain sendiri?
   - Weekend dan hari libur dihitung lembur semua? Libur negara mana? Istirahat dipotong nggak?
   - If they are not sure about a rule, suggest they check their contract or ask their manager. Don't invent one, and don't use labour law as the default.
3. **Tampilannya mau gimana?** Open `mockup.html` in their browser first.
   - Default: seperti `mockup.html` (bidang timer ungu pas jam reguler, kuning pas lembur, abu pas dijeda; ada pita shift yang nunjukin ganti hari).
   - Layout sama, warna dari versi yang udah dia bikin, atau warna lain.
   - Desain sendiri dari nol. Ask at most two follow-ups: suasana yang disuka, and contoh app atau screenshot.
4. **Tiap sesi mau nyatet apa?**
   - Default: satu tombol "Mulai kerja" plus catatan bebas.
   - Pakai kategori, 3 sampai 5: Anotasi, Review / QC, Revisi, Baca guideline, Other. Don't suggest office categories such as client communication, meetings or admin.
5. **Extension-nya mau dibuka kayak gimana?**
   - Default: popup kecil dari ikon di toolbar, sama kayak tracker tim.
   - Panel samping yang tetap kebuka sambil kerja.
   - Also ask for the name (default: "My Time Tracker"). The icon comes with the starter; offer another color or symbol.
6. **Catatannya disimpan di mana, dan rekapnya buat siapa?**
   - Default: spreadsheet + Google Script. Tiap sesi otomatis masuk ke Google Sheet di Drive sendiri, dan rekapnya gampang dibagi ke HR. Aman kalau ganti laptop. Perlu setup beberapa klik sekali di awal.
   - Di browser aja, tanpa spreadsheet. Langsung jadi dan rekapnya diunduh tiap bulan, tapi hilang kalau extension-nya dihapus. Nanti bisa pindah ke spreadsheet.
   - Cara lain. Ask what they have in mind, for example a template from HR or an app they already use. Say honestly what it needs and whether it is harder than the spreadsheet before they choose.
   - If they choose the spreadsheet: bikin sheet baru, or is there an existing sheet or HR template whose layout the recap should follow? Read an existing file only; never change it.
   - The monthly overtime recap goes to HR, one report per person. Ask which columns and which period HR needs, or for an example, and whether HR wants a link, Excel or PDF.
   - Coworkers may use the same extension. Ask who, and whether their hours and overtime rules are the same. Each person keeps their own sheet in their own Drive; see "Sharing with coworkers". If they use a work laptop, ask whether they may install extensions and keep work hours in a personal sheet; if unsure, choose the browser.
7. **Ada yang mau ditambah?** Already included: jeda/lanjut, catatan, tambah manual, lupa stop, pengingat kalau nggak aktif, total hari ini. Always build: jam reguler dan lembur hari ini, pita shift dengan nama harinya, rekap per bulan. Offer, choose any (default: nggak ada): pengingat pas masuk jam lembur, jumlah item yang selesai per sesi, perkiraan uang lembur.

## Step 3: Summary and approval
1. Summarise the choices in at most 8 short lines, including anything you will *not* build. Add a small worked example of their overtime rule with real clock times, such as *"Kamis 20:00 sampai Jumat 06:00 = 8 jam reguler + 2 jam lembur, masuk hari Kamis"*, and ask if the numbers are right. This is the most important check in the whole process.
2. Adapt a copy of `mockup.html` to their answers, with the timer running, paused, in overtime, and empty, plus the monthly recap, in light and dark. Open it in their browser and revise until they like it.
3. Ask: *"Udah pas? Gue lanjut bikin?"* Wait for a yes.

## Step 4: Build
Permanent folder, because the browser reads the extension from it every day:
- Mac / Linux: `~/my-time-tracker`
- Windows: `%USERPROFILE%\my-time-tracker`

If it already exists, stop and ask. Otherwise copy `extension/`, `apps-script/` and this file there (not the `.git` folder) and work on the copy. Write the interview answers to `KEPUTUSAN.md` in it, so a later session knows why things are the way they are.

| Answer | Change |
|---|---|
| Name | `name` in `config.js`; `name` and `default_title` in `manifest.json` |
| Categories | `tasks` in `config.js`. Keep the exact word `Other` for the free-text one; the code looks for it |
| Colors | The variables in the first two lines of `popup.css` (light, then dark), and the badge colors in `paintBadge` in `background.js`. Keep text contrast at 4.5:1 or better in both modes. Solid yellow means overtime and nothing else (the pale idle warning is the only other yellow), always with a label, with dark text on it |
| Icon | `icons/` at 16, 32, 48 and 128 px. Make it look different from the team icon, since both sit in the same toolbar |
| Side panel | `manifest.json`: add the `sidePanel` permission and `"side_panel": {"default_path": "popup.html"}`, remove `default_popup`. `background.js`: call `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })`, and replace `openPopup()`, which has nothing to open any more. `popup.css`: replace the fixed body width with a fluid one |
| One button instead of categories | A single item in `tasks`, shown as one large "Mulai kerja" button |

### Design
Follow `mockup.html`. What makes it work:
- The color of the timer area is the status, so it can be read at a glance. The status word is always there too.
- The shift strip shows official hours, worked hours and overtime in WIB, with a line at midnight and the day name on each side. Its scale must follow the real schedule and cover the earliest start and latest end. Draw a pause as a gap.
- The recap uses the same strip for each day, on one shared scale.
- Never show a bare time where the day could be in doubt: "sejak Jumat 04:00", and "Kam 3–Jum 4" in the recap. Show office time only if the user asks for it.
- Everything else stays quiet: no extra cards, no all-caps labels, and each number appears once.

### Regular hours and overtime
The starter only counts total time, so this part is yours to build. Keep it simple:
- **Store raw sessions, calculate the rest.** Entries keep only start and end. Work out regular and overtime when showing them, so a changed rule or corrected entry never leaves old numbers behind. Only if the user marks overtime by hand does the mark get stored.
- Put the rule in `config.js` (time zone, days, start, end or hour limit, holidays, breaks) and the calculation in one pure function in its own file, used by both the popup and the recap.
- **Time zones:** show WIB (`Asia/Jakarta`). If the official hours follow the office's clock, calculate them with a name such as `America/New_York` and `Intl.DateTimeFormat`, never a fixed offset. Many countries change their clocks twice a year and Indonesia doesn't, so the official hours shift by an hour in Indonesian time.
- **Which day:** a shift can pass midnight in Indonesia. Split a session wherever it crosses the start or end of official hours, and count the whole shift, overtime included, on the day the user chose in question 2. "Hari ini" means the current shift, so it must not reset to zero at midnight. The starter still resets at midnight: change that in `tick()` in `popup.js`. A shift that crosses into a new month goes to the month of its work day.
- Pausing creates a new entry, so add up all entries of a work day before applying a daily or weekly limit.
- **Recap:** per month, with per day: start, end, regular, overtime, note, and totals. In local mode calculate it from `log`. In Sheet mode `log` only holds yesterday and today, so get the month from the sheet: add a read action to `Code.gs`, or a recap tab. The popup and the sheet must give the same numbers.

Things that must stay true:
- All timer changes go through `mutate()` in `background.js`. The popup only sends messages.
- The timer keeps running when the popup is closed, and survives a browser restart.
- In local mode `log` is the only copy of the data. Never trim it.
- The UI explains itself: no subtitles, hint text or instructions.
- No external libraries, analytics or new network hosts. The font is bundled in `extension/fonts/` (open license, keep `LICENSE.txt` next to it); never load one from the web.
- Keep the shortcuts in the manifest (Alt+Shift+L opens, Alt+Shift+K pauses). The team extension already uses Alt+Shift+T and Alt+Shift+P.

## Step 5: Spreadsheet and Google Script (skip for local mode)
The spreadsheet the user ends up with:

| Tab | Contents | Made by |
|---|---|---|
| `Log` | One row per session, written by the extension | `siapkan`, already in `Code.gs` |
| `Task Types` | The categories | `siapkan`, already in `Code.gs` |
| `Rekap` | One month, chosen in a cell at the top: a row per day with start, end, regular, overtime, note, plus totals | You add this, in the layout HR needs |

Finish and test `Code.gs`, including `Rekap`, before the user pastes it, so they go through these clicks only once.

1. Generate a 32-character lowercase hex code. Put it in `KODE` in the copy of `Code.gs` and in `key` in `config.js`. Don't print it in chat.
2. In `Code.gs`, set `NAMA_SHEET` and make `TASKS` match `tasks` in `config.js`. Change `ZONA` if they don't live in Jakarta time.
3. Copy the whole file to the clipboard, then guide the user one step per message:
   1. Open https://script.google.com and check the account picture at the top right: it must be the personal account. Click **New project** and give it a name.
   2. Select everything in the editor, paste, save.
   3. Choose `siapkan` next to the Run button and click **Run**. Google asks for permission. Because it is their own script, Google shows "Google hasn't verified this app": **Advanced** > **Go to (project name)** > **Allow**. The link to the new sheet appears in the Execution log.
   4. **Deploy** > **New deployment** > gear icon > **Web app**. Execute as: **Me**. Who has access: **Anyone**. Click **Deploy** and send you the URL ending in `/exec`.
4. "Anyone" only means the address can be called without a Google login; requests without the code are refused. The sheet itself stays private. Tell the user this in one sentence.
5. Put the URL in `url` in `config.js`.

If `Code.gs` changes later: **Deploy** > **Manage deployments** > edit > **New version**, so the URL stays the same. After setup, categories are edited in the sheet's **Task Types** tab. Don't reorder the columns in the **Log** tab.

### Report for HR
Use the `Rekap` tab: name, month, the daily rows and the totals. Default: download only that tab as PDF or Excel and send the file. If HR wants a link, share the sheet with HR's email as **Viewer**, and tell the user first that HR can then also see every session and note in `Log`. Never use "Anyone with the link". Keep the script as its own project, as in the steps above, not attached to the sheet: anyone who can view a sheet can copy it, and an attached script would be copied along with the access code.

### Sharing with coworkers
Everyone has their own sheet, script, URL and code, all in their own Google account. Nobody can see anyone else's hours, and nothing is written to another person's Drive. Only do this after the user's own version works.
1. Add a first-run screen to the extension for the person's name, URL and code, stored in `chrome.storage.local`, so nobody has to edit `config.js`.
2. Let `siapkan` generate the code itself, store it in Script Properties and print it in the log, so everyone can paste the same `Code.gs` unchanged. Update `doPost` to check that code.
3. Make the zip from a clean copy with `url` and `key` empty. Search it for the user's URL, code and name before it is shared.
4. Include a one-page guide in Indonesian: the Google steps from Step 5, then the install steps from Step 7.
5. Test it with a second Google account if the user has one.

## Step 6: Test before installing
- Run a syntax check on every `.js` file and check that `manifest.json` parses.
- Test the overtime function with fixed dates, and check these by hand: a session fully inside official hours, one that runs past the end, one that starts early, one past midnight in Indonesia, a paused day with several entries, a weekend, a holiday, the last night of a month, and the same shift before and after the clocks change in the office's country. Include the worked example the user approved.
- If there are old hours to bring over, test the converted file in the temporary profile first.
- If you can drive a Chromium browser, load the extension in a temporary profile **with `url` empty** (so no test rows reach the sheet) and check: start, switch, pause, resume, stop, manual entry, close and reopen while running, light and dark, the CSV download, no console errors. Look at screenshots yourself.
- If you can't, say so, and go through the same list with the user after Step 7.

## Step 7: Install (only the user can click this)
Browsers block programs from installing extensions, so don't try flags, policies or profile edits. Guide one step per message:
1. Copy the full path of the `extension` folder to the clipboard and show it in chat.
2. Open `chrome://extensions` (Edge: `edge://extensions`, Brave: `brave://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `extension` folder. Mac: **Cmd+Shift+G**, paste, Enter, **Select**. Windows: paste into the **Folder** box, **Select Folder**.
4. Click the puzzle icon, then pin the new tracker.
5. Open it. **Tersimpan** at the top means it works.
6. Let the user start and stop one real entry. In Sheet mode, check together that the row shows up in the **Log** tab.

| Problem | Cause |
|---|---|
| "Manifest file is missing" | Wrong folder: pick the one with `manifest.json` directly inside |
| "Balasan Apps Script bukan JSON" | The deployment isn't set to **Anyone**, or the URL is wrong |
| "Kode akses nggak valid" | `key` and `KODE` differ, or `Code.gs` was changed without a new version |
| "Task nggak ada di tab Task Types" | The category is missing from that tab |
| A change doesn't show up | Click the reload arrow on the extension's card, then reopen the popup |

### Bring over the old hours
Skip this if they have none. The extension can import a CSV: **Setelan** > **Impor catatan (CSV)**.
1. **Find the data.** Start with the old version's own export (Excel or CSV). If it has none, read its code to see where it keeps entries, and guide the user to get them out. It may exist in two places, such as a web version and an extension, so ask which ones they really used and watch for the same session in both.
2. **Ask the user to stop any timer still running** in the old version, then export. Keep the original file untouched, and don't remove the old version.
3. **Convert** to this layout, with times in the laptop's time zone:
   ```
   Mulai,Selesai,Task,Detail,Catatan
   2026-12-01 20:00,2026-12-02 05:30,Anotasi,,Batch 3
   ```
   - The end date is the next day when a session passes midnight.
   - Check which time zone the old times are in, and whether pauses were taken off. Split a session at its pause if you know when it was.
   - Old project names go in `Catatan`. A category that isn't in the list is imported as `Other` with its old name.
   - If the old version only stored a duration or an overtime total without clock times, don't make up times. Show those rows to the user and ask.
   - Import sessions only. Regular and overtime are calculated again with the new rule.
4. **Show a check before importing:** number of sessions, first and last date, total hours per month, old next to new, and any rows you skipped and why. Wait for a yes.
5. The user imports the file. If one row is wrong, nothing is imported and the message names the row. Importing the same file twice adds nothing new.
6. Compare the totals per month again in the recap. In Sheet mode also check the `Log` tab. If overtime differs from the old version, explain which rule causes it, especially for a month already sent to HR.
7. From then on, use only the new one. The old one can be removed by the user after a full month that matches.

## Step 8: Wrap up
Tell the user, briefly:
- Klik kategori = mulai. Klik kategori lain = pindah. Popup ditutup, timer tetap jalan.
- Folder-nya jangan dipindah atau dihapus.
- Local mode only: jangan hapus extension sebelum unduh CSV. Mau pindah ke Sheet nanti: kerjakan Step 5 dengan kategori yang sama, termasuk kategori lama yang pernah dipakai; catatan lama ikut terkirim otomatis.
- Jam kerja tim tetap dicatat di tracker tim.
- Mau ubah apa pun nanti: buka folder itu di agent dan bilang maunya apa. Naikkan `version` di `manifest.json`, lalu klik reload.

Finish with the folder path, where the data is stored, and anything you could not test.
