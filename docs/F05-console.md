# F05 — Console

**Prioritas:** P1 · **Status:** Draft

## Deskripsi
Panel console untuk melihat log & error runtime tanpa DevTools.

## Spesifikasi CodePen (fakta, sebagai baseline)
- Console adalah fitur editor terdokumentasi ([Console](https://blog.codepen.io/documentation/console/)); panel keempat di urutan `?editors=` digit (HTML, CSS, JS, **console**) ([URL Extensions](https://blog.codepen.io/documentation/url-extensions/)).
- Console CodePen **selalu berjalan dalam konteks yang benar** (iframe preview) — masalah yang dihindari: di DevTools biasa, console menunjuk ke situs CodePen sehingga variabel user melempar ReferenceError sampai context diganti manual ([Debug View](https://blog.codepen.io/documentation/debug-view/)).
- `?editors=` digit ke-4 membuka panel console.

## Requirement & Acceptance Criteria
| ID | Requirement | Acceptance Criteria |
|---|---|---|
| F5.1 | Panel console ke-4; `?editors=0011` membukanya | Param URL membuka console + result |
| F5.2 | Shim `console.log/info/warn/error/debug/table` di iframe → postMessage → panel | Log tampil < 10 ms, format value expandable (depth 4) |
| F5.3 | `window.onerror` + `unhandledrejection` tampil merah | Error runtime muncul tanpa DevTools |
| F5.4 | REPL input dievaluasi di konteks iframe | `1+1` → `2`; konteks selalu preview (pola CodePen) |
| F5.5 | Clear (Ctrl/Cmd+L); FIFO 500 entri | Entri ke-501 menghapus tertua |
| F5.6 | Console off di `/embed` | Embed tidak memuat shim console |

**Dependensi:** F02 (channel postMessage).
