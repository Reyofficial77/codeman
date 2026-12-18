# F07 — Akun & Dashboard

**Prioritas:** P1 · **Status:** Draft

## Deskripsi
Login, dashboard pen milik sendiri, dan kontrol visibilitas.

## Spesifikasi CodePen (fakta, sebagai baseline)
- **Debug View & visibilitas** ([Debug View](https://blog.codepen.io/documentation/debug-view/)): free member hanya bisa debug pen sendiri & harus login; anonymous pens debug-nya disabled.
- **"Your Work"** ([Your Work](https://blog.codepen.io/documentation/your-work/)): daftar semua pen milik sendiri, termasuk filter "All My Pens (No Forks)" dan fork-only.
- **Privacy adalah fitur PRO CodePen** ([PRO Privacy](https://blog.codepen.io/documentation/private-items/)) — CodeMan tidak meniru model berbayar: visibility gratis (owner menolak monetisasi).
- **Deleting Pens** terdokumentasi ([Deleting Pens](https://blog.codepen.io/documentation/how-do-i-delete-a-pen/)).
- **Collections & Tags** ada di CodePen ([Collections](...), [Tags](...)) — kandidat backlog.

## Requirement & Acceptance Criteria
| ID | Requirement | Acceptance Criteria |
|---|---|---|
| F7.1 | Auth.js (NextAuth v5): OAuth Discord/GitHub/Google + Email & Password (hash bcrypt/argon2); sesi JWT cookie httpOnly 30 hari rolling | Login → cookie sesi; logout menghapus |
| F7.2 | Klaim pen anonim: pen tanpa `user_id` bisa di-claim saat login jika ownerKey localStorage cocok | Setelah klaim, pen muncul di dashboard |
| F7.3 | `/dashboard`: grid pen (filter "no forks" ala CodePen), title inline-edit, Delete dengan konfirmasi | Delete menghapus pen permanen |
| F7.4 | Visibility: `public` / `private` / `secret-link`; private → `/s/{id}` & `/embed/{id}` menampilkan halaman "Private pen" bagi non-pemilik | Non-pemilik tidak bisa melihat isi |
| F7.5 | Debug view: pen anonim tanpa debug (pola CodePen); pen milik sendiri bisa debug saat login | `/debug/{id}` anonim → error page |
| F7.6 | Tabel `users`; `pens.user_id` nullable; `visibility` default 'public' | Migration jalan di Neon |

## Model Data
```sql
create table users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text,
  name text, avatar_url text,
  created_at timestamptz not null default now()
);
alter table pens add column user_id uuid references users(id) on delete cascade;
alter table pens add column visibility text not null default 'public';
```

**Out of Scope:** Collections, Tags, email verification flow, blocking user.
