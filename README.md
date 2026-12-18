# Personal Time Tracker

Extension timer untuk jam kerja reguler dan lembur, termasuk shift malam yang lewat tengah malam. Jalan di Chrome, Edge dan Brave. Catatan disimpan di browser atau di Google Sheet sendiri.

![Desain: timer reguler, lembur, dijeda, dan rekap bulanan](mockup.png)

Gambar di atas adalah desain tujuannya. Extension di repo ini sudah punya timer, jeda, catatan, total harian, dan impor catatan lama dari CSV. Hitungan lembur, pita shift dan rekap bulanan dibuat oleh agent sesuai aturan kerja masing-masing.

<details><summary>Tampilan extension saat ini</summary>
<img src="preview.png" alt="Timer yang sedang jalan" width="348">
</details>

## Pasang lewat agent AI

Buka agent yang jalan di laptop (Claude Code, Codex, opencode), lalu tempel ini:

```
Bantu gue bikin time tracker pribadi dari repo ini:
https://github.com/Mortify4315/personal-time-tracker

Ambil repo-nya ke folder sementara, baca HANDOFF.md sampai habis, lalu ikuti urutannya.
Mulai dari mini-interview, satu pertanyaan per pesan. Jangan bikin apa-apa sebelum gue setuju sama ringkasannya.
Pakai bahasa sehari-hari. Kalau ada yang harus gue klik sendiri, pandu satu langkah per pesan.
```

Agent akan tanya soal jam kerja, aturan lembur, tampilan dan tempat simpan data (spreadsheet + Google Script, browser saja, atau cara lain), lalu menyesuaikan, mengetes, dan memandu pemasangannya.

## Pasang sendiri

1. Download repo ini dan simpan di folder tetap.
2. Ubah nama dan kategori di `extension/config.js`.
3. Buka `chrome://extensions`, nyalakan **Developer mode**, klik **Load unpacked**, pilih folder `extension`.

Untuk simpan ke Google Sheet, ikuti Step 5 di [HANDOFF.md](HANDOFF.md).

## For AI agents

Read [HANDOFF.md](HANDOFF.md) in full before doing anything, and follow its steps in order. Interview first, build only after the user approves the summary. Work on a copy outside this repo, and never commit the user's answers, access code or sheet URL.
