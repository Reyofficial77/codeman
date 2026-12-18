# F04 — Layout Editor & Settings

**Prioritas:** P0 (MVP) · **Status:** Draft

## Deskripsi
Tata letak workspace dan perilaku preview yang dapat diatur pengguna; preferensi persist antar kunjungan.

## Spesifikasi CodePen (fakta, sebagai baseline)
- **Per-panel layout:** panel editor dapat di-resize dan di-fullscreen ([full-screen-editing](https://blog.codepen.io/documentation/full-screen-editing/)).
- **URL-driven layout** ([URL Extensions](https://blog.codepen.io/documentation/url-extensions/)): `?layout=right` (editors di kanan) dan `?editors=1010` (digit urutan HTML, CSS, JS, console; 1=open, 0=closed).
- **Setting perilaku per pen:** Settings → tab **Behavior** → toggle "Auto-Updating Preview"; plus default account-level di Editor settings → "Preprocessor & Library Defaults" ([Auto-Updating Previews](https://blog.codepen.io/documentation/auto-updating-previews/)).
- **Turn off JS in preview** adalah fitur terdokumentasi ([Turn Off JavaScript in Previews](https://blog.codepen.io/documentation/turn-off-javascript-in-previews/)).
- **Mobile embed CodePen:** lebar ≥ 600 px tampil side-by-side; di bawah itu satu tab atau result saja ([Embedded Pens](https://blog.codepen.io/documentation/embedded-pens/)).

## Requirement & Acceptance Criteria
| ID | Requirement | Acceptance Criteria |
|---|---|---|
| F4.1 | Layout preset: editors-kiri/preview-kanan (default), editors-atas/preview-bawah | Ganti preset → panel tersusun ulang tanpa remount editor (undo history utuh) |
| F4.2 | URL params `?layout=right` & `?editors=1100` mengikuti semantik CodePen | Param mengubah layout/panel saat load |
| F4.3 | Responsive ≤ 768 px: tab editor (HTML/CSS/JS) + toggle "Result" | Di 375 px tidak ada horizontal scroll |
| F4.4 | Settings: Auto-Update on/off, tema gelap/terang (default gelap), word wrap, font size 12–20 | Semua opsi tersimpan & berlaku reload berikutnya (localStorage) |
| F4.5 | Toggle "JS off in preview" per pen (pola CodePen) | Aktif → script user tidak dieksekusi; strip error tidak berubah |

**Out of Scope:** default account-level settings (butuh F07), preprocessor defaults, custom embed theme builder (CodePen punya Embed Theme Builder, light/dark + 1 tema kustom gratis — kandidat fase 2).
