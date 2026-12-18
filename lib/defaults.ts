import type { EditorSettings } from './types';

export const DEFAULT_SETTINGS: EditorSettings = {
  theme: 'dark',
  wordWrap: false,
  fontSize: 14,
  autoUpdate: true,
  disableJs: false,
};

export const STARTER_HTML = `<main class="card">
  <h1>Interactive Counter</h1>
  <p>Edit HTML, CSS, or JavaScript to see live updates.</p>
  <div class="controls">
    <button id="decrement" type="button" aria-label="Decrease count">-</button>
    <span id="value" class="value">0</span>
    <button id="increment" type="button" aria-label="Increase count">+</button>
  </div>
</main>`;

export const STARTER_CSS = `:root {
  color-scheme: light;
  font-family: system-ui, -apple-system, sans-serif;
}

body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #f4f6f8;
  color: #141922;
}

.card {
  width: min(360px, 90vw);
  padding: 24px;
  border-radius: 10px;
  background: #ffffff;
  border: 1px solid #dce2ea;
}

h1 {
  margin: 0 0 8px;
  font-size: 20px;
}

p {
  margin: 0 0 20px;
  font-size: 14px;
  color: #475467;
  line-height: 1.5;
}

.controls {
  display: flex;
  align-items: center;
  gap: 12px;
}

button {
  width: 36px;
  height: 36px;
  border-radius: 6px;
  border: 1px solid #1b78c8;
  background: #1b78c8;
  color: #ffffff;
  font-size: 18px;
  cursor: pointer;
}

button:hover {
  background: #1666ad;
}

.value {
  min-width: 32px;
  text-align: center;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}`;

export const STARTER_JS = `let count = 0;
const valueEl = document.getElementById('value');

function render() {
  if (valueEl) {
    valueEl.textContent = String(count);
  }
}

document.getElementById('increment')?.addEventListener('click', () => {
  count += 1;
  render();
});

document.getElementById('decrement')?.addEventListener('click', () => {
  count -= 1;
  render();
});`;
