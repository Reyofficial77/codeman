# F02 — Live Preview (iframe Sandbox)

**Prioritas:** P0 (MVP) · **Status:** Draft

## Deskripsi
Preview live yang merender gabungan HTML/CSS/JS pengguna dalam iframe terisolasi dari aplikasi.

## Spesifikasi CodePen (fakta, sebagai baseline)
- **Auto-update saat jeda mengetik** — bukan tiap keystroke; refresh terjadi ketika terdeteksi pause mengetik ([Auto-Updating Previews](https://blog.codepen.io/documentation/auto-updating-previews/)).
- **Manual mode per pen:** Settings → tab Behavior → toggle "Auto-Updating Preview" off; alasan umum: animasi restart tiap update, atau processing berat. Tersedia juga default account-level.
- **Perilaku saat error:** dengan preprocessor, error tampil sebagai ikon merah kecil di editor; selama error ada, preview **tetap tidak berubah** — tidak menghilang dan tidak lompat scroll.
- **Stripping di editor view** ([Things We Strip](https://blog.codepen.io/documentation/things-we-strip/)): `<meta http-equiv="refresh">`, atribut `autofocus`, `location.reload()`. Di grid/screenshot tambahan: iframe, `alert/confirm/prompt`, keyword `download`. **Tidak ada stripping di Debug View.**
- **Manipulasi JS oleh CodePen** di view biasa, antara lain mem-break infinite loop agar browser tidak crash; tidak diterapkan di Debug View ([Debug View](https://blog.codepen.io/documentation/debug-view/)).
- **Debug View:** satu-satunya view tanpa wrapper iframe; URL mengganti `/pen/` → `/debug/`; gratis hanya untuk pen sendiri & harus login; pen anonim tidak bisa.

## Requirement & Acceptance Criteria
| ID | Requirement | Acceptance Criteria |
|---|---|---|
| F2.1 | `<iframe sandbox="allow-scripts">` (tanpa `allow-same-origin`) | Kode user tak bisa akses DOM/cookie/localStorage CodeMan (origin opaque) |
| F2.2 | Dokumen = HTML user + `<style>` + `<script>` sebelum `</body>`, via `srcdoc` | Perubahan ketiga panel terlihat di preview |
| F2.3 | Auto-run: debounce 800 ms setelah ketikan berhenti; manual: Ctrl/Cmd+Enter; toggle Auto-Update di Settings→Behavior | Matikan auto → preview hanya berubah saat run manual |
| F2.4 | Stripping ala CodePen editor view: meta refresh, `autofocus`, netralkan `location.reload` | Ketiga pola tidak berefek di preview; stripping hanya kenyamanan, sandbox tetap lapisan keamanan |
| F2.5 | Selama error syntax ada, preview menahan rebuild (pola CodePen) | Perbaiki error → preview rebuild tanpa lompat scroll |
| F2.6 | Runtime error via `window.onerror` → `postMessage` → strip error di bawah preview | Error JS tampil dengan pesan + line |
| F2.7 | Activity indicator rebuild (timestamp) di footer | Setiap rebuild memperbarui timestamp |
| F2.8 | Infinite-loop guard sederhana (pola CodePen): inject watchdog yang memutus loop sinkron > 5 s dengan pesan | Loop tak membuat tab hang |

**In/Out of Scope:** Debug View (`/debug/{id}`) masuk fase 2 — pen anonim CodeMan mengikuti aturan CodePen (debug disabled untuk anonim). Preprocessor & external resources fase 2. `allow-modals`: **tidak** (alert/confirm ditangkap, pesan diarahkan ke strip error).
