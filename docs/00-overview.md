# PRD — CodeMan (Overview)

**Tanggal:** 2026-12-18 · **Status:** Draft · **Skill:** zero-prd

## 1. Ringkasan & Tujuan
- **Produk:** CodeMan adalah web-based code editor untuk HTML/CSS/JS: pengguna menulis kode di tiga panel editor, melihat hasil render live, dan membagikan URL permanen.
- **Masalah & Solusi:** Cara tercepat membuat, menguji, dan membagikan prototipe front-end tanpa setup proyek — buka browser, tulis kode, bagi link.
- **Target Metrik Sukses:** buka pen → preview render < 2 s; save → share link < 800 ms (P95); keystroke → highlight < 16 ms tanpa jank.

## 2. Target Pengguna & Peran
| Peran | Deskripsi | Hak Akses Utama |
|---|---|---|
| Pengunjung anonim | Hobiis & pembelajar, tanpa akun | Buat/edit/save pen sendiri (ownerKey), lihat pen publik |
| Pengguna terdaftar (fase 2) | Pemilik koleksi pen | Semua di atas + dashboard, visibility, klaim pen anonim |

## 3. Ruang Lingkup
- **In-Scope (MVP/P0):** editor 3 panel, live preview sandbox, save anonim + share link + embed, layout & settings.
- **Out-of-Scope (ditunda):** console (F05), fork/template (F06), akun (F07), gallery (F08), preprocessor, collab real-time, monetisasi (ditolak owner — semua gratis).

## 4. Sitemap & Alur Utama
- **Halaman:** `/` (editor baru), `/s/{id}` (pen tersimpan), `/embed/{id}` (preview saja), `/new` (pilih template, fase 2); fase 2: `/dashboard`, `/debug/{id}`; fase 3: `/explore`.
- **Alur inti:** Buka `/` → tulis kode → preview auto-update (pause 800 ms) atau Ctrl+Enter → Save → dapat `ownerKey` + URL `https://codeman.web.id/s/{id}` → bagikan.

## 5. Daftar PRD per Fitur
| File | Fitur | Prioritas |
|---|---|---|
| [F01-editor.md](F01-editor.md) | Panel editor kode | P0 |
| [F02-live-preview.md](F02-live-preview.md) | Live preview sandbox | P0 |
| [F03-save-share.md](F03-save-share.md) | Save & share link | P0 |
| [F04-layout-settings.md](F04-layout-settings.md) | Layout & settings | P0 |
| [F05-console.md](F05-console.md) | Console | P1 |
| [F06-fork-template.md](F06-fork-template.md) | Fork & template | P1 |
| [F07-akun-dashboard.md](F07-akun-dashboard.md) | Akun & dashboard | P1 |
| [F08-gallery.md](F08-gallery.md) | Gallery explore | P2 |
| [01-architecture.md](01-architecture.md) | Arsitektur teknis & ADR | — |

**Lisensi:** [MIT](../LICENSE) — copyright 2026 CodeMan.

## 6. Model Data & Integrasi
Lihat F03 (tabel `pens`), F06 (`forked_from_id`), F07 (`users`, `visibility`). DB: Neon Postgres via Vercel Marketplace, driver `@neondatabase/serverless`.

## 7. Non-Fungsional & Tech Stack
- **Stack:** Next.js App Router + Vercel; Neon Postgres; CodeMirror 6; Prettier standalone.
- **Standar:** responsif (mobile-first, ≤768 px tab layout), aksesibel (navigasi keyboard penuh), sandbox iframe tanpa `allow-same-origin` untuk semua konten user, rate limit per-IP. **Bahasa UI: Inggris.**
- **Domain & URL share:** `codeman.web.id` — pen tersimpan di `/s/{id}` (keputusan owner, 2026-12-18).

## 8. Referensi Fakta (dokumentasi resmi CodePen)
Spesifikasi perilaku di tiap PRD mengutip dokumentasi CodePen sebagai baseline factual: [Pen Editor](https://blog.codepen.io/documentation/pen-editor/), [Auto-Updating Previews](https://blog.codepen.io/documentation/auto-updating-previews/), [Things We Strip](https://blog.codepen.io/documentation/things-we-strip/), [Debug View](https://blog.codepen.io/documentation/debug-view/), [Embedded Pens](https://blog.codepen.io/documentation/embedded-pens/), [URL Extensions](https://blog.codepen.io/documentation/url-extensions/), [Forks](https://blog.codepen.io/documentation/forks/), [Pen Limitations](https://blog.codepen.io/documentation/limitations/).

## Open Questions (owner)
1. ~~Bahasa UI~~ → **Inggris** (keputusan owner).
2. ~~Domain~~ → **codeman.web.id/s/{id}**.
3. ~~Dokumen pendukung~~ → README.md & ROADMAP.md dibuat (ada di root repo).
4. Keputusan kecil dari F02–F08: `allow-modals` (usulan: tidak), delete pen di MVP (usulan: ya), thumbnail dashboard (usulan: iframe scaled), collections (usulan: tunda).
5. `DESIGN.md` — ditunda (owner, 2026-12-18); lanjut ke skill zero-design saat diminta.
