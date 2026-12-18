# CodeMan

Web-based code editor untuk HTML/CSS/JS: tulis kode di tiga panel, lihat hasil live, bagikan URL permanen (`codeman.web.id/s/{id}`). UI dalam bahasa Inggris.

> **Sumber kebenaran:** spesifikasi lengkap ada di [`docs/00-overview.md`](docs/00-overview.md) dan PRD per fitur (`docs/F01`–`F08`); arsitektur di [`docs/01-architecture.md`](docs/01-architecture.md). Dokumen ini hanya ringkas.

**Lisensi:** [MIT](LICENSE)

## Fitur Utama (P0 / MVP)

- **Editor 3 panel** — CodeMirror 6, syntax highlighting, auto-close, Prettier, resize & fullscreen panel ([F01](docs/F01-editor.md))
- **Live preview** — iframe `sandbox="allow-scripts"`, auto-update saat jeda mengetik (debounce 800 ms) atau Ctrl+Enter, stripping meta-refresh/autofocus/reload, infinite-loop guard ([F02](docs/F02-live-preview.md))
- **Save & share** — simpan tanpa akun, URL `/s/{id}`, raw panel via `/s/{id}.html|.css|.js`, embed `/embed/{id}`, batas 1 juta karakter ([F03](docs/F03-save-share.md))
- **Layout & settings** — preset layout, `?layout=right`, `?editors=1010`, tema, auto-run toggle ([F04](docs/F04-layout-settings.md))

Fase lanjutan (P1–P2): console, fork & template, akun + dashboard, gallery explore — lihat [ROADMAP.md](ROADMAP.md).

## Tech Stack

- **Next.js** (App Router) — deploy di Vercel
- **Neon Postgres** (Vercel Marketplace) via `@neondatabase/serverless`
- **CodeMirror 6**, **Prettier standalone**

## Struktur Folder (rencana awal)

```
codeman/
├── docs/                 # PRD per fitur (sumber kebenaran)
├── app/
│   ├── page.tsx          # editor baru
│   ├── s/[id]/page.tsx   # pen tersimpan (SSR)
│   ├── embed/[id]/       # preview-only
│   └── api/pens/         # POST/PUT/DELETE + fork
├── components/editor/    # panel CodeMirror, preview, footer indicator
└── lib/                  # db (neon), sandbox doc builder, stripping
```

## Menjalankan Lokal

1. Install: `npm install`
2. Salin env: `vercel env pull .env.local` (atau buat manual — lihat tabel di bawah)
3. Dev: `npm run dev` · Build: `npm run build`

### Variabel Lingkungan (`.env.local`)

| Variabel | Sumber |
|---|---|
| `DATABASE_URL` | Neon connection string (Vercel Marketplace / console Neon) |
