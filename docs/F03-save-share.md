# F03 — Simpan & Share Link

**Prioritas:** P0 (MVP, tanpa akun) · **Status:** Draft

## Deskripsi
Save pen tanpa akun, URL share permanen, dan embed untuk situs lain. DB: Neon Postgres (Vercel Marketplace), driver `@neondatabase/serverless`.

## Spesifikasi CodePen (fakta, sebagai baseline)
- **Batas save:** save dinonaktifkan pada pen melebihi **1 juta karakter total / 1 MB kode**, dengan dialog peringatan ([Pen Limitations](https://blog.codepen.io/documentation/limitations/)).
- **Tidak ada rate limit / view limit** yang didokumentasikan CodePen — CodeMan tetap memasang rate limit sendiri untuk proteksi.
- **URL extensions:** pen URL mendukung ekstensi file yang mengembalikan kode panel — `.html`, `.css`, `.js` (raw), dan ekstensi preprocessor (source) vs base (processed) ([URL Extensions](https://blog.codepen.io/documentation/url-extensions/)); plus screenshot `image/large.png` & `image/small.png`. CodePen memperingatkan URL ini "not for production use".
- **Query param editor:** `?editors=1010` membuka/menutup panel (urutan digit: HTML, CSS, JS, console; 1=open), `?layout=right` mengubah layout.
- **Embed builder:** embed default CodePen adalah `<p class="codepen">` + script yang menggantinya dengan iframe — "semantic, accessible, progressively-enhanced" ([Embedded Pens](https://blog.codepen.io/documentation/embedded-pens/)). Alternatif: direct iframe `/embed/`, click-to-load (gambar + tombol Run), oEmbed, delayed embed via `window.__CPEmbed()`. Atribut penting: `data-slug-hash` (wajib), `data-default-tab` (default `result`), `data-height` (default 300), `data-preview`, `data-theme-id`.
- **Autosave** adalah fitur terdokumentasi editor CodePen ([Autosave](https://blog.codepen.io/documentation/autosave/)).

## Requirement & Acceptance Criteria
| ID | Requirement | Acceptance Criteria |
|---|---|---|
| F3.1 | POST `/api/pens` `{html,css,js,title?}` → `{id,slug}` + `ownerKey` (sekali) | Save sukses → URL `/s/{id}` aktif |
| F3.2 | `ownerKey` uuid disimpan localStorage `{penId→key}`; PUT dengan header `X-Owner-Key` cocok → update; else 403 | Pemilik bisa re-save; orang lain tidak |
| F3.3 | Auto-save ala CodePen: debounce 2 s setelah edit, hanya jika pen sudah punya ownerKey | Edit → tunggu 2 s → PUT otomatis |
| F3.4 | Batas total kode 1 juta karakter (pola CodePen) + dialog peringatan saat save dinonaktifkan | Save > limit ditolak dengan pesan jelas |
| F3.5 | URL extensions: `/s/{id}.html` / `.css` / `.js` mengembalikan raw panel (`Content-Type` teks, header `X-Robots-Tag: noindex`, disclaimernya sama dengan CodePen) | curl URL → kode panel |
| F3.6 | Query param: `?editors=1010`, `?layout=right` bekerja di `/s/{id}` | Param mengubah panel/layout yang terbuka |
| F3.7 | Halaman `/s/{id}` SSR dari Neon | Preview render tanpa fetch tambahan; cold start Neon ~300–500 ms di-query pertama saja |
| F3.8 | Embed: `/embed/{id}` direct iframe (`sandbox="allow-scripts"`); Embed Builder menghasilkan pola `<p class="codeman" data-id=... data-default-tab="result" data-height=300>` + loader script (semantic & progressive-enhanced ala CodePen) | Tempel di halaman statis → pen tampil |
| F3.9 | Rate limit per-IP: 30 pen/jam | Pen ke-31 dalam 1 jam → 429 |
| F3.10 | ID nanoid 10 char url-safe; tidak pernah didaur ulang | URL share permanen |

## Model Data (Neon Postgres)
```sql
create table pens (
  id text primary key,                     -- nanoid 10
  title text not null default 'Untitled',
  html text not null default '',
  css  text not null default '',
  js   text not null default '',
  owner_key uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  view_count integer not null default 0
);
```

**Out of Scope:** akun (F07), fork (F06), oEmbed endpoint & click-to-load embed (kandidat fase 2), screenshot PNG generator (fase 2+).
