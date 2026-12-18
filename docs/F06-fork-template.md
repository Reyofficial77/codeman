# F06 — Fork & Template Pen

**Prioritas:** P1 · **Status:** Draft

## Deskripsi
Duplikasi pen milik siapa pun ke akun/browser sendiri, dan starter templates.

## Spesifikasi CodePen (fakta, sebagai baseline)
- **Fork** = salinan penuh pen (kode + dependencies) ke akun sendiri; tombol Fork di footer kanan-bawah editor; bisa fork sebelum atau sesudah edit ([Forks](https://blog.codepen.io/documentation/forks/)).
- **Cmd/Ctrl-klik** membuka fork di tab baru; popup blocker menggagalkan → CodePen menyediakan link "View Fork" di banner atas pen asli.
- **Atribusi:** fork menautkan ke parent di Details View; fork-of-fork menautkan ke **root pen asli** (C → A, bukan C → B).
- **Pemisahan:** fork tampil terpisah di profil (Pens > Forked) dan **tidak muncul di global search**; CodePen tidak mem-"pick" fork kecuali berbeda signifikan.
- **Frequent self-fork → gunakan Pen Template** ([Forks](...), [Templates](https://blog.codepen.io/documentation/templates/)).

## Requirement & Acceptance Criteria
| ID | Requirement | Acceptance Criteria |
|---|---|---|
| F6.1 | Tombol Fork footer editor → POST `/api/pens/{id}/fork` → pen baru (ownerKey baru untuk fork-er) | Pen sumber tidak berubah; fork berisi kode + title identik |
| F6.2 | Atribusi `forked_from_id`; fork-of-fork menautkan ke root (pola CodePen) | Halaman fork menampilkan "Forked from {root}" |
| F6.3 | Fork terpisah dari pen asli di daftar milik sendiri; tidak masuk search global | F8 mengecualikan pen dengan `forked_from_id` |
| F6.4 | Banner di pen asli saat fork-nya baru dibuat: link "View Fork" | Pemilik sumber melihat banner |
| F6.5 | Starter templates (Blank, Landing, Canvas anim, Flexbox) di `/new` — konstanta di kode, bukan DB | Pilih template → editor terisi starter |

## Model Data
```sql
alter table pens add column forked_from_id text references pens(id);
alter table pens add column root_fork_id  text references pens(id);
```

**Out of Scope:** "Save as template" (butuh F07), notifikasi fork ke pemilik, fork counter publik.
