# F01 — Panel Editor Kode

**Prioritas:** P0 (MVP) · **Status:** Draft

## Deskripsi
Tiga panel editor — HTML, CSS, JavaScript — masing-masing satu instance CodeMirror 6.

## Spesifikasi CodePen (fakta, sebagai baseline)
- CodePen menyediakan autocomplete bawaan ([Autocomplete](https://blog.codepen.io/documentation/autocomplete/)) dan Tab Triggers / Emmet untuk HTML ([Tab Triggers](https://blog.codepen.io/documentation/tab-triggers/)).
- Panel editor dapat di-resize dan di-fullscreen satu per satu ([Resizing Code Editor Panels](https://blog.codepen.io/documentation/full-screen-editing/)).
- Footer editor menampilkan activity indicator yang menampilkan proses di belakang layar: processing code, rebuilding preview, linting/formatting ([Activity Indicator](https://blog.codepen.io/documentation/pen-editor/), post Feb 2020).
- Editor mendukung code commenting dan pen templates.

## Requirement & Acceptance Criteria
| ID | Requirement | Acceptance Criteria |
|---|---|---|
| F1.1 | 3 panel HTML/CSS/JS, CodeMirror 6 + lang paket resmi | Syntax highlighting aktif di ketiga panel |
| F1.2 | Auto-close bracket & tag, tab size 2 | Mengetik `<div>` + `>` menutup tag otomatis |
| F1.3 | Resize via drag divider; posisi persist di localStorage | Reload halaman → ukuran panel tetap |
| F1.4 | Fullscreen per panel (ikon header, ESC keluar) | Klik ikon → panel memenuhi viewport; ESC kembali |
| F1.5 | Format via Prettier standalone (html/postcss/babel) | Klik Format → kode ter-indent konsisten |
| F1.6 | Error syntax: ikon merah kecil di panel, klik untuk detail | Persis pola error preprocessor CodePen |
| F1.7 | Activity indicator footer (processing/linting/rebuild) | Saat preview rebuild, teks status muncul di footer |
| F1.8 | Batas konten per panel 1 MB | Field > 1 MB ditolak saat save dengan dialog peringatan |

## In/Out of Scope
- **In:** di atas.
- **Out:** preprocessor (Pug/Sass/Babel — CodePen mendukung HTML/CSS/JS preprocessor + CSS add-ons, ditunda), Vim keybinding, code commenting, debugger.

## Non-Fungsional
- Keystroke → highlight < 16 ms; CodeMirror 6 virtualisasi render untuk dokumen besar.
- Kinerja CodePen terdegradasi pada 5.000–10.000+ baris ([Pen Limitations](https://blog.codepen.io/documentation/limitations/)) — CodeMan menargetkan tetap responsif di rentang itu via virtualisasi.
