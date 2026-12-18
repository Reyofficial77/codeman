# F08 — Gallery Publik & Explore

**Prioritas:** P2 · **Status:** Draft

## Deskripsi
Discovery pen publik di halaman depan & halaman explore.

## Spesifikasi CodePen (fakta, sebagai baseline)
- **Picked Pens:** CodePen meng-"pick" pen untuk halaman depan, dan **tidak mem-pick fork** kecuali berbeda signifikan dari aslinya ([Forks](https://blog.codepen.io/documentation/forks/)).
- **Screenshots:** CodePen menghasilkan screenshot pen otomatis (`image/large.png`, `image/small.png`) untuk grid/thumbnail ([URL Extensions](...), [Screenshots](https://blog.codepen.io/documentation/screenshots/)).
- **Tags & Collections** mengorganisir pen publik ([Tags](...), [Collections](...)).
- **Moderasi:** CodePen menyediakan Blocking antar pengguna ([Blocking](...)).

## Requirement & Acceptance Criteria
| ID | Requirement | Acceptance Criteria |
|---|---|---|
| F8.1 | `/` hero + grid pen featured (`featured_at` diisi manual admin) | Grid render via ISR revalidate 60 s |
| F8.2 | `/explore`: sort Terbaru/Populer (view_count)/Paling di-fork; fork dikecualikan (pola CodePen) | Query mengecualikan `forked_from_id is not null` |
| F8.3 | Thumbnail: iframe scaled + `pointer-events:none`, deferred load via IntersectionObserver (maks 12 aktif) | Scroll 100 pen tanpa 100 iframe hidup |
| F8.4 | Screenshot endpoint `/s/{id}/image/large.png` + `small.png` (pola URL CodePen) — implementasi fase ini: placeholder/iframe-render; generator PNG di backlog | URL valid; PNG di-backlog |
| F8.5 | Search by title (ILIKE) | Hasil < 500 ms P95 |
| F8.6 | Tombol Report per pen → tabel `reports`; pen reported disembunyikan dari explore sampai review | Report menghapus pen dari grid explore |

**Out of Scope:** Tags, Collections, CodePen TV, generator screenshot PNG, blocking antar user.
