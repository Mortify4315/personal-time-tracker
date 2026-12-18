# Personal time tracker: handoff for the AI agent

You are building a personal time tracker (a Chrome extension) for the user's **other work**, outside the team whose tracker they already use. They like that team tracker and want something similar, just for themself. This repo holds a working, tested starter. Your job: a short interview, then adapt the starter, test it, and help them install it.

Talk in casual Indonesian ("gue/lo"), short messages, no technical terms. Ask one question at a time.

## What's in this repo
| Path | What |
|---|---|
| `preview.png` | What the starter looks like. Show it, or open it for the user, at interview question 2. |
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
Open with something like: *"Gue mau tanya 6 hal singkat dulu biar tracker-nya pas buat lo. Kalau mau cepet, bilang 'default semua' kapan aja."*

Use your question tool with clickable options if you have one. Put the default first. If the user says "default semua", use the defaults for everything left, but still ask question 3, because only they know their categories. Skip anything they already answered.

1. **Jam kerjanya kayak gimana?** The user has one full-time job doing data annotation (image, video or similar). Ask: jamnya tetap atau fleksibel, targetnya berapa jam sehari, dan catatannya buat diri sendiri atau perlu dilaporkan? They don't need to name the company. Don't ask about projects or clients. (No default. The answer shapes question 6.)
2. **Tampilannya mau gimana?** Show `preview.png` first.
   - Default: mirip tracker tim (hijau, simpel, ikut mode terang/gelap laptop).
   - Layout sama, warna dan gaya sendiri.
   - Desain sendiri dari nol.
   - If not the default, ask at most two follow-ups: warna atau suasana yang disuka, and apakah ada contoh app atau screenshot yang jadi acuan.
3. **Kategorinya apa aja?** Keep it short, 3 to 5. Suggest Anotasi, Review / QC, Revisi, Baca guideline. Don't suggest categories per project or client, or office categories such as client communication, meetings or admin. Ask whether they want "Other" for free text (default: ya).
4. **Extension-nya mau dibuka kayak gimana?**
   - Default: popup kecil dari ikon di toolbar, sama kayak tracker tim.
   - Panel samping yang tetap kebuka sambil kerja.
   - Also ask for the name (default: "My Time Tracker"). The icon comes with the starter; offer another color or symbol.
5. **Catatannya mau disimpan di mana?**
   - Default: Google Sheet pribadi. Aman kalau ganti laptop dan gampang diolah. Perlu setup beberapa klik.
   - Di browser aja. Langsung jadi, bisa diunduh sebagai CSV, tapi hilang kalau extension-nya dihapus. Nanti bisa pindah ke Sheet.
6. **Ada yang mau ditambah?** Already included: jeda/lanjut, catatan, tambah manual, lupa stop, pengingat kalau nggak aktif, total hari ini. Offer, choose any (default: nggak ada): rekap mingguan per kategori, rekap jam buat laporan (suggest it if the hours are reported), jumlah item yang selesai per sesi plus rata-rata per jam, target jam per hari dengan sisa atau lemburnya (suggest it if they have fixed hours), mode Pomodoro, warna per kategori.

## Step 3: Summary and approval
1. Summarise the choices in at most 8 short lines, including anything you will *not* build.
2. If the look is not the default, or they chose the side panel or extra features: make a static HTML mockup with the timer running, paused, and empty, in light and dark. Open it in their browser and revise until they like it.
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
| Colors | The variables in the first two lines of `popup.css` (light, then dark), and the badge colors in `paintBadge` in `background.js`. Keep text contrast at 4.5:1 or better in both modes |
| Icon | `icons/` at 16, 32, 48 and 128 px. Make it look different from the team icon, since both sit in the same toolbar |
| Side panel | `manifest.json`: add the `sidePanel` permission and `"side_panel": {"default_path": "popup.html"}`, remove `default_popup`. `background.js`: call `chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })`, and replace `openPopup()`, which has nothing to open any more. `popup.css`: replace the fixed body width with a fluid one |
| Extra features | Compute from entries in `log`. In Sheet mode `log` only holds yesterday and today, so put weekly recaps in a new tab of the sheet with formulas |

Things that must stay true:
- All timer changes go through `mutate()` in `background.js`. The popup only sends messages.
- The timer keeps running when the popup is closed, and survives a browser restart.
- In local mode `log` is the only copy of the data. Never trim it.
- The UI explains itself: no subtitles, hint text or instructions.
- No external libraries, fonts, analytics or new network hosts.
- Keep the shortcuts in the manifest (Alt+Shift+L opens, Alt+Shift+K pauses). The team extension already uses Alt+Shift+T and Alt+Shift+P.

## Step 5: Google Sheet (skip for local mode)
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

## Step 6: Test before installing
- Run a syntax check on every `.js` file and check that `manifest.json` parses.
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

## Step 8: Wrap up
Tell the user, briefly:
- Klik kategori = mulai. Klik kategori lain = pindah. Popup ditutup, timer tetap jalan.
- Folder-nya jangan dipindah atau dihapus.
- Local mode only: jangan hapus extension sebelum unduh CSV. Mau pindah ke Sheet nanti: kerjakan Step 5 dengan kategori yang sama, termasuk kategori lama yang pernah dipakai; catatan lama ikut terkirim otomatis.
- Jam kerja tim tetap dicatat di tracker tim.
- Mau ubah apa pun nanti: buka folder itu di agent dan bilang maunya apa. Naikkan `version` di `manifest.json`, lalu klik reload.

Finish with the folder path, where the data is stored, and anything you could not test.
