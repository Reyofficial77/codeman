# Arsitektur — CodeMan

**Status:** Draft (mengacu PRD `00-overview.md` + F01–F08) · **Lisensi proyek:** [MIT](../LICENSE)

## 1. Gambaran Tingkat Tinggi

```
Browser (user)
 ├─ Next.js App (React, client) ── CodeMirror 6 editors, preview iframe (sandbox), console shim
 ├─ SSR/RSC pages ────────────── /s/[id] dirender server-side (fetch Neon langsung)
 └─ API Routes (Vercel Functions, Fluid Compute / Node.js)
      └─ Neon Postgres (@neondatabase/serverless, HTTP driver)
```

- **Satu repo, satu deployment Vercel.** Tidak ada server terpisah: API routes jalan sebagai Vercel Functions (Node.js runtime default; streaming & WebSocket didukung bila F05+ butuh).
- **Konten pengguna tidak pernah menyentuh origin CodeMan saat eksekusi** — semua kode user dieksekusi di `<iframe sandbox="allow-scripts">` dengan origin opaque (tanpa `allow-same-origin`).

## 2. Komponen

| Komponen | Teknologi | Tanggung Jawab | PRD |
|---|---|---|---|
| Editor panels | CodeMirror 6 (`lang-html/css/javascript`, autocomplete, search) | 3 panel, resize, fullscreen, Prettier via `prettier/standalone` | F01 |
| Preview engine | Builder dokumen + `<iframe sandbox="allow-scripts" srcdoc>` | Gabungkan html/css/js, stripping, loop-guard, error relay via `postMessage` | F02 |
| Save/share API | Next.js Route Handlers | POST/PUT/DELETE pens, ownerKey, rate limit, raw extensions | F03 |
| Layout/settings | React state + localStorage | Preset, tema, `?editors=`/`?layout=` parser | F04 |
| Console (P1) | Shim in-iframe → `postMessage` → panel | log/error/REPL di konteks iframe | F05 |
| Fork/template (P1) | Route handler + konstanta starter | Duplikasi + atribusi root | F06 |
| Auth (P1) | Auth.js (NextAuth v5) | OAuth (Discord, GitHub, Google) + Email & Password; sesi JWT cookie httpOnly | F07 |
| Gallery (P2) | RSC + ISR 60 s | Explore/featured, thumbnail deferred, report | F08 |

## 3. Alur Kritis

### 3.1 Keystroke → preview
```
editor change → (debounce 800 ms) → buildDocument(html,css,js)
  → strip: <meta refresh>, autofocus, location.reload → inject loop-guard + error relay
  → iframe.srcdoc = doc → window.onerror di iframe → postMessage → error strip UI
```
Error syntax di editor menahan rebuild (pola CodePen, F02).

### 3.2 Save
```
POST /api/pens → validasi (≤1jt char/panel, title ≤100) → rate limit IP (30/jam)
  → nanoid(10) + ownerKey(uuid) → INSERT Neon → kembalikan {id, ownerKey}
  → client simpan {penId→ownerKey} di localStorage, tampilkan URL codeman.web.id/s/{id}
```
Auto-save (debounce 2 s, pen yang sudah punya ownerKey): `PUT /api/pens/:id` + header `X-Owner-Key`.

### 3.3 Buka pen
`GET /s/[id]` (RSC) → query Neon → render editor terisi + preview langsung dari data SSR (tanpa fetch klien tambahan). Cold start Neon (~300–500 ms) hanya di query pertama setelah autosuspend.

## 4. Model Data (Neon Postgres)

Sumber kebenaran skema: F03, F06, F07. Ringkas:

- `pens(id nanoid-10 PK, title, html, css, js, owner_key uuid, user_id uuid?, visibility, forked_from_id?, root_fork_id?, view_count, featured_at?, created_at, updated_at)`
- `users(id uuid PK, email unique, name, avatar_url, created_at)` — fase 2
- `reports(pen_id, reason, created_at)` — fase 3
- Indeks: `pens(user_id)`, `pens(created_at desc)` untuk explore, `pens(view_count desc)`.

## 5. Keamanan

| Vektor | Mitigasi |
|---|---|
| Eksekusi kode user | iframe `sandbox="allow-scripts"` tanpa `allow-same-origin` — origin opaque; DOM/cookie/localStorage CodeMan tak terjangkau |
| `alert/confirm/prompt` | Tanpa `allow-modals` → no-op; pesan diarahkan ke strip error |
| Meta refresh / reload / autofocus | Stripping di builder dokumen (kenyamanan; sandbox tetap lapisan utama) |
| Infinite loop | Watchdog injected, putus loop sinkron > 5 s (pola CodePen) |
| Abuse save | Rate limit 30 pen/jam/IP (Vercel Firewall atau in-app counter) |
| Raw panel URLs | `X-Robots-Tag: noindex` |
| Pen private (fase 2) | Cek `visibility` di RSC + API; non-pemilik → halaman "Private pen" |

## 6. Deployment & Env

- **Vercel**, framework Next.js. Domain: `codeman.web.id` (`/s/{id}`).
- **Env:** `DATABASE_URL` (Neon; `vercel env pull` untuk lokal). Fase 2: `AUTH_SECRET`, provider OAuth keys.
- **Neon autosuspend:** pertahankan koneksi pool minimal / gunakan HTTP driver agar cold start terisolasi per query; halaman publik memakai ISR untuk memangkas query.

## 7. Keputusan Arsitektur (ADR ringkas)

| # | Keputusan | Alasan |
|---|---|---|
| ADR-1 | CodeMirror 6, bukan Monaco | Ukuran jauh lebih kecil (~5 MB Monaco), cukup untuk 3 panel; virtualisasi bawaan |
| ADR-2 | Preview via `srcdoc` + sandbox, bukan blob URL worker | Isolasi origin opaque paling kuat; pola teruji untuk konten user |
| ADR-3 | Penyimpanan 3 kolom teks (html/css/js), bukan file system | Sesuai scope MVP; CodePen 2.0 punya file system tapi itu out-of-scope |
| ADR-4 | ownerKey anonim di localStorage, bukan cookie | OwnerKey per-pen, bekerja lintas pen tanpa akun; cookie site-wide lebih berisiko CSRF |
| ADR-5 | ISR untuk halaman publik (fase 3) | Menghindari query Neon per-request pada trafik explore |
