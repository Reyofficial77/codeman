# DESIGN.md - CodeMan

**Produk:** CodeMan (`codeman.web.id`) - Web-based HTML/CSS/JS code editor (3 panel editor, live preview sandbox, save/share, embed).
**Bahasa UI:** Inggris (`Save`, `Run`, `Share`, `Settings`, `Format`, `Result`).
**Arah Visual:** Minimalis dan elegan, terinspirasi disiplin permukaan *hairline* dan tangga kontras rendah gangguan agar kode dan hasil preview menjadi fokus utama.
**Stack Styling:** Next.js (App Router) + TypeScript + Tailwind CSS + CSS Custom Properties (`[data-theme="dark"]` default, `[data-theme="light"]` toggle) + CodeMirror 6 custom theme terikat variabel CSS.

---

## 1. Sistem Warna (60-30-10, Dual Theme)

- **60% Dominan Netral:** Kanvas dan permukaan editor (`--bg-canvas`, `--bg-surface-1`). Tidak memakai `#000000` atau `#FFFFFF` murni sebagai latar utama.
- **30% Sekunder:** Header panel, tombol sekunder, garis *hairline* 1px, teks sekunder (`--bg-surface-2`, `--border-subtle`, `--text-secondary`).
- **<= 10% Aksen Primer (`#1B78C8`):** Hanya untuk CTA utama (`Save`, `Run`), indikator panel/tab aktif, handle resizer saat drag, *focus ring*, dan tautan penting. Tidak dipakai pada judul halaman, badge dekoratif, atau ikon hiasan.

### Token Warna Utama

| Token | Dark Mode (Default) | Light Mode | Penggunaan |
|---|---|---|---|
| `--bg-canvas` | `#111317` | `#F4F6F8` | Frame aplikasi, gutter resizer, footer |
| `--bg-surface-1` | `#16191F` | `#FAFBFD` | Body panel editor, top bar |
| `--bg-surface-2` | `#1D2129` | `#EDF1F5` | Header panel, tombol sekunder, active line editor |
| `--bg-surface-3` | `#252A34` | `#E2E8F0` | Hover surface, item menu aktif, kbd badge |
| `--bg-elevated` | `#1F242D` | `#FFFFFF` | Khusus elemen melayang (modal, popover, dropdown) |
| `--border-subtle` | `#262B35` | `#DCE2EA` | Border hairline `1px` antar panel, input, divider |
| `--border-strong` | `#363D4B` | `#BFC8D6` | Border hover tombol/input/resizer, batas modal |
| `--text-primary` | `#EDF1F5` (14.7:1) | `#141922` (16.8:1) | Judul, teks aktif, nilai input |
| `--text-secondary` | `#9AA4B2` (6.9:1) | `#475467` (7.2:1) | Label kontrol, deskripsi dialog |
| `--text-muted` | `#7D8796` (4.8:1) | `#616E7F` (5.0:1) | Line number, timestamp footer, placeholder |
| `--accent` | `#1B78C8` | `#1B78C8` | Latar CTA utama (teks `#FFFFFF`, kontras 4.6:1), indikator aktif |
| `--accent-hover` | `#1666AD` | `#1666AD` | Hover CTA utama (teks `#FFFFFF`, kontras 5.8:1) |
| `--accent-active` | `#125692` | `#125692` | Pressed/active CTA utama (teks `#FFFFFF`, kontras 7.0:1) |
| `--accent-on-solid` | `#FFFFFF` | `#FFFFFF` | Teks di atas `--accent` |
| `--accent-text` | `#58A9EC` (6.9:1) | `#1563A8` (5.8:1) | Tautan teks dan label tab aktif (memenuhi WCAG AA) |
| `--accent-subtle` | `rgba(27, 120, 200, 0.14)` | `rgba(27, 120, 200, 0.10)` | Tint tab aktif dan latar seleksi kode |
| `--focus-ring` | `#58A9EC` | `#1B78C8` | `2px solid`, `outline-offset: 2px` untuk `focus-visible` |
| `--status-success` | `#3FB978` (7.8:1) | `#16794B` (5.2:1) | Status `Saved`, konfirmasi copy/format |
| `--status-warning` | `#E0A33A` (8.6:1) | `#9A5B00` (5.2:1) | Peringatan mendekati batas 1 MB, badge `JS Off` |
| `--status-error` | `#F06464` (5.8:1) | `#C42B2B` (5.6:1) | Ikon syntax error, strip error runtime, pesan 429/403 |
| `--status-error-bg` | `rgba(240, 100, 100, 0.12)` | `rgba(196, 43, 43, 0.08)` | Latar strip runtime error dan banner gagal |
| `--overlay-scrim` | `rgba(10, 12, 16, 0.68)` | `rgba(20, 25, 34, 0.42)` | Backdrop modal dan drawer mobile |
| `--preview-bg` | `#FFFFFF` | `#FFFFFF` | Kanvas default dokumen di `<iframe sandbox="allow-scripts">` |

### Syntax Highlighting CodeMirror 6 & Landing Page (WCAG AA, >= 4.5:1)

Plain user-typed text (such as HTML content) and local/bare identifiers remain neutral (`--text-primary`) so non-keyword words like `Hello` stay uncolored.

| Kategori Token | Token CSS | Dark (`#16191F`) | Light (`#FAFBFD`) |
|---|---|---|---|
| Keyword, At-Rule, Callee, Doctype | `--cm-keyword` | `#C68BFF` | `#7C3AED` |
| HTML Tag, CSS Tag Selector, Unit | `--cm-tag` | `#FF7B89` | `#C92A42` |
| Attribute, CSS Class, Type, `this` | `--cm-attr` | `#F2C166` | `#9A5B00` |
| CSS Property, JS Object Property | `--cm-property` | `#5FD1E8` | `#0B6E8A` |
| Function, Method Call, CSS `#id` | `--cm-function` | `#6CB6FF` | `#1563A8` |
| String, Template String, Attr Value | `--cm-string` | `#6EE09A` | `#16794B` |
| Number, Boolean, `null`, Atom | `--cm-number` | `#FF9F68` | `#B84A0E` |
| CSS Color, Pseudo-Class, RegExp, Escape | `--cm-color` | `#F48FB1` | `#B02367` |
| Operator (`=`, `+=`, `=>`, Logic/Compare) | `--cm-operator` | `#56D4C2` | `#0F766E` |
| Punctuation (`<`, `>`, `{ }`, `( )`, `.`, `:`) | `--cm-punctuation` | `#8F9BB3` | `#5A677D` |
| Local / Plain Identifier (neutral) | `--cm-variable` | `#EDF1F5` | `#141922` |
| Comment (italic) | `--cm-comment` | `#7D8796` | `#616E7F` |
| Invalid / Syntax Error | `--cm-invalid` | `#FF6B6B` | `#C42B2B` |

---

## 2. Tipografi

- **UI Sans:** `Inter`, fallback `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` (`next/font/google`, bobot `400`, `500`, `600`).
- **Code Mono:** `JetBrains Mono`, fallback `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` (`next/font/google`, bobot `400`, `500`).
- **Angka Tabular:** Wajib `font-variant-numeric: tabular-nums` pada nomor baris editor, penghitung karakter, dan timestamp rebuild di footer.

| Skala | Ukuran | Weight | Line Height | Letter Spacing | Penggunaan |
|---|---|---|---|---|---|
| `H1` | `28px` | `600` | `1.2` | `-0.02em` | Halaman state/error/404, judul halaman masa depan |
| `H2` | `18px` | `600` | `1.3` | `-0.015em` | Judul modal dan drawer |
| `H3` | `14px` | `600` | `1.35` | `-0.01em` | Sub-judul grup di Settings & Share |
| `Body` | `14px` | `400` | `1.5` | `0` | Teks dialog, deskripsi halaman status |
| `UI Control` | `13px` | `500` | `1.2` | `0` | Label tombol, item menu, judul pen inline |
| `Panel Label` | `12px` | `500` | `1.2` | `0.02em` | Label panel `HTML`, `CSS`, `JS`, `Result` |
| `Caption` | `12px` | `400` | `1.4` | `0` | Status footer, catatan helper, hint shortcut |
| `Code Editor` | `14px` default (`12px` - `20px`) | `400` | `1.6` | `0` | Area kode CodeMirror 6 (F4.4) |

---

## 3. Spacing, Radius, Border & Elevation

- **Base unit `4px`:** `4px` (`xxs`), `8px` (`xs`), `12px` (`sm`), `16px` (`md`), `24px` (`lg`), `32px` (`xl`).
- **Border Radius:**
  - `4px`: kbd cap, badge status kecil, tombol ikon di header panel.
  - `6px`: tombol, input teks, segmented tab, item menu.
  - `8px`: popover, dropdown, kartu error strip.
  - `10px`: modal dialog.
  - Tanpa pill CTA (`9999px` hanya untuk dot indikator status 8px).
- **Elevation & Shadow:**
  - **Level 0 (Workspace & Panel):** Flat. Pemisahan hanya lewat tangga permukaan (`--bg-canvas` -> `--bg-surface-1` -> `--bg-surface-2`) dan border `1px solid var(--border-subtle)`. Tanpa `box-shadow`.
  - **Level 1 (Popover / Dropdown):** `--bg-elevated`, `1px solid var(--border-strong)`, shadow `0 8px 24px rgba(0, 0, 0, 0.28)` (dark) / `0 8px 24px rgba(20, 25, 34, 0.10)` (light).
  - **Level 2 (Modal / Mobile Drawer):** `--bg-elevated`, `1px solid var(--border-strong)`, shadow `0 16px 40px rgba(0, 0, 0, 0.40)` (dark) / `0 16px 40px rgba(20, 25, 34, 0.14)` (light), backdrop `--overlay-scrim`.

---

## 4. Arsitektur Layout, Variasi Komposisi & Responsivitas

- **Prioritas Layar:** **Desktop-first** untuk ruang kerja 3 panel paralel, dengan adaptasi penuh **mobile & tablet (`<= 768px`)** tanpa horizontal scroll.

### Breakpoint

| Nama | Lebar | Perilaku Utama |
|---|---|---|
| Desktop Wide | `>= 1280px` | Workspace `100dvh`, tombol top bar tampil dengan ikon + label penuh; halaman non-editor `max-width: 1120px` |
| Desktop Compact | `769px - 1279px` | Split layout tetap aktif; tombol sekunder top bar boleh menyusut ke ikon + tooltip |
| Mobile / Tablet Portrait | `<= 768px` (F4.3) | Top bar `52px`, segmented tab tunggal (`HTML`, `CSS`, `JS`, `Result`) tinggi `44px`, satu panel penuh aktif, aksi sekunder di overflow drawer; 0 horizontal overflow di `375px` |
| Embed Side-by-Side | `>= 600px` (F03/F04) | Mendukung kode + result berdampingan di `/embed/[id]` |
| Embed Compact | `< 600px` (F03/F04) | Satu tab aktif atau result-only |

### Variasi Komposisi Antar-Rute

1. **Landing Page (`/`):**
   - Sticky navbar (`56px`), `max-width: 1120px`, wordmark `CodeMan`, tautan section (`Features`, `How It Works`, `Shortcuts`, `FAQ`), toggle Dark/Light mode, `Sign In` / `Your Pens`, dan CTA `Open Editor` (`/editor`).
   - Hero rata kiri + interactive preview frame yang menampilkan editor 1-sisi bertab (logo bahasa HTML/CSS/JS) dan counter interaktif, diikuti hairline 2x2 matrix fitur, split workflow & safeguards, tabel shortcuts/URL options, FAQ accordion, dan footer.
2. **Workspace Editor (`/editor` dan `/s/[id]`):**
   - App shell tetap `100dvh`: `<header>` `48px` (`52px` di mobile) + `<main>` `flex-1 min-h-0` + `<footer>` `28px`.
   - **Editor 1-sisi bertab tanpa remount CodeMirror (F4.1 & F4.2, undo history tetap utuh):**
     - `Left` (default): Editor 1-sisi bertab (`HTML`, `CSS`, `JS`) di kiri (50%) | Preview di kanan (50%), dipisah resizer draggable.
     - `Top`: Editor 1-sisi bertab di atas | Preview di bawah.
     - `Right` (`?layout=right`): Preview di kiri | Editor 1-sisi bertab di kanan.
   - **Fullscreen Editor (F1.4):** Mengisi 100% area `<main>`, tombol `Exit Fullscreen` dan keluar via `Esc`.
   - **Query `?tab=css` / `?editors=0100` (F3.6 & F4.2):** Membuka tab bahasa awal sesuai query parameter.
3. **Embed View (`/embed/[id]`, F3.8):**
   - Header minimal `36px` berisi tab panel (`HTML`, `CSS`, `JS`, `Result`) dan tautan `Edit on CodeMan` ke `/s/{id}`. Tanpa toolbar Save/Settings dan tanpa status footer penuh.
4. **Halaman Status / Error (`/s/[id]` tidak ditemukan, 404):**
   - Komposisi *single-column* terpusat (`max-width: 480px`), judul `H1`, penjelasan singkat 1-2 kalimat, satu CTA utama `Open New Editor` (`/editor`).
5. **Halaman & Modal Autentikasi (`/login` dan Auth Modal, F07):**
   - Dapat dibuka sebagai modal dari tombol `Sign In` di Top Bar (kode di editor tetap utuh, tanpa reload) atau melalui rute standalone `/login`.
   - Komposisi *single-column* terpusat (`max-width: 400px`), kartu flat `--bg-surface-1` (`--bg-elevated` saat modal) dengan border `1px solid var(--border-subtle)`, padding `24px`, radius `10px`.
   - Urutan vertikal: Wordmark + judul `H2` -> stack 3 tombol OAuth (`GitHub`, `Google`, `Discord`) -> divider tipis `or continue with email` -> form `Email & Password` -> tautan ganti mode (`Sign in` / `Create account`).
6. **Pewarisan Fase Pasca-MVP (F05-F08):**
   - Console drawer (F05) di bawah preview memakai `--bg-surface-1` + hairline `--border-subtle`.
   - Banner fork 1 baris (F06) memakai `--bg-surface-2` + `--accent-text` link.
   - Dashboard & Explore (F07/F08) memakai skala grid `max-width: 1120px`, kartu flat hairline 1px, tanpa aksen dekoratif tambahan.

---

## 5. Komponen Inti & Status Interaksi

### 5.1 Top Bar (`<header>`)
- **Zona Kiri:** Wordmark `CodeMan` (ikon kode geometris `18x18` + teks `14px` weight `600`, tanpa badge/eyebrow) + input judul pen inline (`Untitled`, max 100 karakter) + status save (`Unsaved`, `Saving...`, `Saved`, `Save failed - Retry`).
- **Zona Kanan:** Segmented layout switcher (`Left`, `Top`, `Right`), tombol sekunder `Settings` & `Share` (nonaktif sampai pen tersimpan, dengan tooltip penjelasan), tombol `Run` (tampil menonjol saat Auto-Update off, hint `Ctrl+Enter`), Primary CTA `Save`, dan kontrol akun di ujung paling kanan.
- **Kontrol Akun (Ujung Kanan):**
  - Belum login: tombol sekunder/ghost `Sign In` (membuka Auth Modal).
  - Sudah login: tombol avatar ringkas `28px` (hit area `32px` desktop / `44px` mobile, radius penuh `9999px` atau inisial di atas `--bg-surface-3` + border `1px solid var(--border-subtle)`) yang membuka Account Popover (`Your Pens` -> `/dashboard`, `Claim Anonymous Pens` jika ada `ownerKey` lokal, dan `Sign Out`).
- **Validasi Judul Pen:** > 100 karakter memicu border `--status-error` dan pesan inline `Title must be 100 characters or fewer`.

### 5.2 Editor Tab Bar & Panel (`40px` desktop / `44px` mobile)
- Tab Bar `--bg-surface-2`, border bawah `1px solid var(--border-subtle)`.
- **3 Tab Bahasa (`HTML`, `CSS`, `JS`):** Ikon SVG resmi bahasa (`16x16`) di **sebelah kiri nama**, tab aktif berlatar `--bg-surface-1`, garis bawah `2px solid var(--accent)`, dan teks `--text-primary` (non-aktif `--text-secondary`). Dot `--status-error` muncul bila tab memiliki syntax error. Mendukung navigasi panah dan shortcut `Alt+1/2/3`.
- **Kontrol Kanan Tab Bar:**
  - Ikon syntax error merah (`--status-error`, F1.6) saat parser mendeteksi error; klik membuka popover detail error + baris.
  - Tombol `Format` (Prettier, F1.5): `default` teks `--text-secondary`, `hover` `--bg-surface-3` + `--text-primary`, saat memproses berlabel `Formatting...` dan `disabled`.
  - Tombol `Fullscreen` (F1.4): toggle ikon expand/collapse, shortcut `Esc` saat aktif.

### 5.3 Resizer Divider
- Garis visual `1px solid var(--border-subtle)` di dalam hitbox `8px` (`cursor: col-resize` / `row-resize`).
- `hover`: menebal menjadi `2px` `--border-strong`.
- `active` / drag & `focus-visible`: menebal menjadi `2px` `--accent`.
- Wajib `role="separator"` dengan `aria-orientation` dan dukungan panah keyboard untuk aksesibilitas.

### 5.4 Live Preview & Runtime Error Strip (F02)
- Header Preview sejajar (`40px` desktop, `--bg-surface-2`, border bawah `1px solid var(--border-subtle)`) berisi label `Preview`, badge mode `Auto` / `Manual`, badge `JS Off` (jika aktif), dan tombol refresh (`RotateCw`).
- Container `<iframe sandbox="allow-scripts" title="Live preview">` berlatar `--preview-bg` (`#FFFFFF`).
- Saat terjadi runtime error atau pemblokiran `alert`/`confirm`/`prompt`, tampilkan strip di bagian bawah area preview:
  - Latar `--status-error-bg`, border atas `1px solid var(--status-error)`, teks `--status-error`, menampilkan pesan + nomor baris + tombol `Dismiss`.
  - Selama error syntax aktif di editor, preview tidak di-rebuild dan tidak lompat scroll (F2.5).

### 5.5 Status Footer (`28px`, `<footer>`)
- Latar `--bg-canvas`, border atas `1px solid var(--border-subtle)`, teks `12px` `--text-muted`.
- **Kiri (`aria-live="polite"`):** Activity indicator (`Ready`, `Formatting...`, `Rebuilding preview...`, `Built at HH:MM:SS`).
- **Kanan:** Badge `JS Off` (`--status-warning`, klik membuka Settings) jika F4.5 aktif, penghitung total karakter `tabular-nums` (muncul saat >= 750.000 karakter, berubah `--status-error` di 1.000.000), dan hint shortcut (`Alt+1/2/3 Tabs`, `Ctrl+S Save`, `Ctrl+Enter Run`).

### 5.6 Settings Popover / Drawer (F4.4, F4.5)
- Desktop: popover `320px` di bawah tombol `Settings`. Mobile (`<= 768px`): bottom/side drawer penuh.
- Grup pengaturan:
  - `Appearance`: Theme segmented toggle (`Dark` / `Light`).
  - `Editor`: `Word Wrap` toggle switch, `Font Size` stepper `12px - 20px` (step `1px`, tombol `-` / `+` disabled di batas min/max).
  - `Preview`: `Auto-Updating Preview` switch, `Disable JS in Preview` switch.
- Perubahan langsung diterapkan ke UI & editor serta disimpan di `localStorage`.

### 5.7 Share & Embed Modal (F03)
- Lebar max `520px`, latar `--bg-elevated`, border `1px solid var(--border-strong)`.
- **Tab `Share Link`:** Input readonly `https://codeman.web.id/s/{id}` + tombol `Copy Link` (saat sukses berubah 1.5s menjadi `Copied` berikon centang `--status-success`), serta tautan raw `.html`, `.css`, `.js` dengan catatan `Raw files - not for production use`.
- **Tab `Embed`:** Pilihan `Default Tab` (`Result`, `HTML`, `CSS`, `JS`), input `Height (px)` dengan validasi inline `150 - 1200` (error per field jika di luar rentang), preview snippet `<p class="codeman" ...>` + tombol `Copy Embed Code`.

### 5.8 Autentikasi (Discord, GitHub, Google, Email & Password)
- **OAuth Provider Buttons (`Continue with GitHub`, `Continue with Google`, `Continue with Discord`):**
  - Lebar penuh (`width: 100%`), tinggi `40px` desktop / `44px` mobile, jarak antar tombol `8px`, radius `6px`.
  - Gaya netral seragam: latar `--bg-surface-2`, teks `--text-primary`, border `1px solid var(--border-subtle)`, hover `--bg-surface-3` + `--border-strong`, dengan ikon SVG masing-masing provider berukuran eksplisit `width="18" height="18"`. Tidak memakai latar warna-warni brand agar tetap minimalis dan menjaga `#1B78C8` sebagai aksen tunggal.
- **Form Email & Password:**
  - Mode `Sign In`: input `Email` (`type="email"`, `autocomplete="email"`) dan `Password` (`type="password"`, `autocomplete="current-password"`) lengkap dengan tombol toggle `Show password` / `Hide password` (`aria-pressed`) di sisi kanan input.
  - Mode `Create Account`: tambah input opsional `Name` (max 60 karakter) dan ubah `Password` ke `autocomplete="new-password"` dengan helper text `At least 8 characters`.
  - Input tinggi `40px` desktop / `44px` mobile, latar `--bg-surface-1`, border `1px solid var(--border-subtle)`, focus ring `--focus-ring`.
  - Tombol submit Primary CTA (`--accent` `#1B78C8`, lebar penuh, tinggi `40px` / `44px`): `Sign In` atau `Create Account`; saat memproses berlabel `Signing in...` / `Creating account...` dalam state `disabled`.
- **Validasi Per Kolom, Error Fallback & Sukses:**
  - Error per kolom (`12px` `--status-error`, border input `--status-error`, `aria-invalid="true"`, `aria-describedby`): `Enter a valid email address.` dan `Password must be at least 8 characters.`
  - Banner error umum (`--status-error-bg`, border `1px solid var(--status-error)`, `role="alert"`): `Invalid email or password.`, `An account with this email already exists. Sign in instead.`, `Sign-in with <Provider> did not complete. Try again or use email.`, atau `Unable to reach the server. Check your connection and try again.`
  - Sukses login: modal tertutup (`120ms`), sesi aktif di Top Bar tanpa menghapus isi editor; bila ditemukan `ownerKey` anonim di `localStorage`, tampilkan banner non-intrusif dengan tombol `Claim Saved Pens`.

### 5.9 Status Interaksi Umum & Fallback Error

| State | Perilaku Visual |
|---|---|
| `default` | Primary: `--accent` + `--accent-on-solid`; Secondary: `--bg-surface-2` + `1px solid var(--border-subtle)` |
| `hover` | Primary: `--accent-hover`; Secondary: `--bg-surface-3` + `--border-strong` |
| `active` | Primary: `--accent-active`; Secondary: `transform: translateY(0.5px)` |
| `focus-visible` | `outline: 2px solid var(--focus-ring); outline-offset: 2px` pada semua kontrol interaktif |
| `disabled` | Opasitas `0.45`, `cursor: not-allowed`, tanpa efek hover |
| Limit 1 MB (F1.8/F3.4) | Tombol `Save` disabled + dialog peringatan menampilkan total karakter saat ini vs `1,000,000` |
| Rate Limit `429` (F3.9) | Banner non-destruktif: `Save limit reached (30 pens/hour). Wait a moment and try again.` Kode di editor tetap aman |
| `403` / Network Error | Banner `--status-error-bg` dengan tombol aksi `Save as New Pen` (403) atau `Retry` (network) |

---

## 6. Motion, Aksesibilitas & Performa

- **Minim Animasi:**
  - `0ms` untuk pengetikan kode, drag resizer, perpindahan tab panel, dan rebuild preview.
  - `120ms ease-out` hanya untuk hover background/border, switch toggle, dan transisi muncul/tutup modal atau popover (hanya properti `opacity` dan `transform`).
  - Wajib menyertakan:
    ```css
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        transition-duration: 0.01ms !important;
        animation-duration: 0.01ms !important;
      }
    }
    ```
- **Aksesibilitas & Performa:**
  - Kontras WCAG AA minimal `4.5:1` teks normal dan `3:1` komponen UI di kedua tema.
  - Target sentuh minimal `44x44px` pada breakpoint `<= 768px`.
  - Navigasi keyboard penuh (`Tab`, `Esc`, `Ctrl+S`, `Ctrl+Enter`), landmark semantik (`header`, `main`, `footer`), `aria-live="polite"` pada activity indicator dan error strip.
  - Semua `<svg>`/`<img>` memakai `width` dan `height` eksplisit; skrip non-kritis memakai `defer` atau dynamic import agar keystroke tetap `< 16ms`.

---

## 7. Checklist Anti-AI-Slop (Panduan Implementasi)

1. **Nol em dash (`U+2014`)** di seluruh kode, metadata, judul, copywriting UI, dan komentar.
2. **Tanpa dekorasi generik:** tidak ada pill eyebrow di atas judul, tidak ada radial glow/blur blob, tidak ada glassmorphism, dan tidak ada bayangan melayang pada panel editor biasa.
3. **Disiplin warna `#1B78C8`:** hanya untuk CTA utama, indikator panel/tab aktif, resizer aktif, *focus ring*, dan tautan penting.
4. **Copywriting spesifik:** gunakan label aksi nyata berbahasa Inggris (`Save`, `Run`, `Copy Link`, `Copy Embed Code`, `Open New Editor`), hindari buzzword generik.
5. **Tanpa data fiktif:** tidak ada email palsu, statistik karangan, atau tautan mati `#`.
6. **Layout teruji:** 0 *horizontal overflow* pada viewport `375px` maupun desktop `1440px`.
