# ROADMAP — CodeMan

Progres dilacak per fitur; detail acceptance criteria ada di `docs/{F}.md` (jangan diduplikasi di sini).

## Fase 1 — Setup & Fondasi
- [ ] Scaffold Next.js (App Router) + TypeScript + ESLint
- [ ] Provision Neon Postgres di Vercel Marketplace, `DATABASE_URL` env
- [ ] Migration awal: tabel `pens` (lihat F03)
- [ ] Design tokens & layout shell (tema gelap default)

## Fase 2 — Fitur Inti (MVP / P0)
- [ ] **F01** Panel editor CodeMirror 6 ×3 (highlight, auto-close, resize, fullscreen, Prettier, activity indicator, limit 1 MB)
- [ ] **F02** Live preview sandbox (srcdoc, debounce 800 ms, stripping, error-hold, infinite-loop guard, runtime error strip)
- [ ] **F03** Save & share (POST/PUT + ownerKey, auto-save debounce 2 s, `/s/{id}` SSR, raw extensions, `?editors=`/`?layout=`, embed `/embed/{id}` + loader, rate limit 30/jam)
- [ ] **F04** Layout & settings (preset, URL params, responsive ≤768 px, tema/wrap/font, JS-off toggle)

## Fase 3 — Polish, QA & Deployment
- [ ] Responsivitas & aksesibilitas (keyboard penuh, label panel)
- [ ] Security pass: sandbox flags, rate limit, validasi input, X-Robots-Tag raw URLs
- [ ] Perf: keystroke < 16 ms, save P95 < 800 ms, cold start Neon
- [ ] Build & deploy ke Vercel; domain `codeman.web.id`

## Fase 4 — Pasca-MVP (P1/P2)
- [ ] **F05 (P1)** Console + REPL, `?editors=` digit ke-4
- [ ] **F06 (P1)** Fork (`forked_from_id`, root attribution, banner "View Fork") + starter templates `/new`
- [ ] **F07 (P1)** Auth.js, klaim pen anonim, `/dashboard`, visibility, debug view rules
- [ ] **F08 (P2)** Explore + featured, thumbnail deferred, report/moderasi
- [ ] Backlog: preprocessor, screenshot PNG generator, oEmbed, click-to-load embed, collections/tags
