import { describe, expect, it } from 'vitest';
import {
  buildPreviewDocument,
  injectLoopGuard,
  stripUnsafeEditorPatterns,
} from '@/lib/preview-builder';

describe('preview-builder', () => {
  it('strips meta refresh, autofocus attributes, and location.reload', () => {
    const html = `<meta http-equiv="refresh" content="0;url=https://example.org"><input type="text" autofocus><button autofocus="autofocus">Go</button>`;
    const js = `const s = "location.reload()";\nwindow.location.reload();\nlocation.reload(true);`;
    const stripped = stripUnsafeEditorPatterns(html, js);

    expect(stripped.html).not.toContain('http-equiv="refresh"');
    expect(stripped.html).not.toContain('autofocus');
    expect(stripped.js).toContain('"location.reload()"');
    expect(stripped.js).not.toContain('window.location.reload()');
    expect(stripped.js).not.toContain('\nlocation.reload(true)');
  });

  it('injects loop guard and breaks infinite synchronous loops', () => {
    const guarded = injectLoopGuard('while (true) { }', 5);
    expect(guarded).toContain('__cmLoopCheck()');
    expect(() => new Function(guarded)()).toThrow(/Infinite loop detected/);
  });

  it('omits user script when disableJs is true', () => {
    const doc = buildPreviewDocument({
      html: '<p>Hello</p>',
      css: 'p { color: red; }',
      js: 'window.__ran = 1;',
      disableJs: true,
    });
    expect(doc).toContain('<p>Hello</p>');
    expect(doc).toContain('p { color: red; }');
    expect(doc).not.toContain('window.__ran = 1');
  });

  it('includes error relay and dialog blockers inside head', () => {
    const doc = buildPreviewDocument({
      html: '<div>Test</div>',
      css: '',
      js: 'console.log(1);',
    });
    expect(doc).toContain('codeman-preview');
    expect(doc).toContain('Blocked alert()');
    expect(doc).toContain('console.log(1);');
    expect(doc.indexOf('codeman-preview')).toBeLessThan(doc.indexOf('</head>'));
  });

  it('sanitizes incomplete trailing HTML tags so scripts never leak into body text', () => {
    const doc = buildPreviewDocument({
      html: '<nav',
      css: '',
      js: 'const x = 1;',
    });
    const bodyMatch = /<body>([\s\S]*?)<\/body>/.exec(doc);
    expect(bodyMatch?.[1] ?? '').not.toContain('<nav');
    expect(bodyMatch?.[1] ?? '').not.toContain('codeman-preview');
    expect(doc).toContain('<script>\nvar __cmLoopStart');

    const partialAttr = buildPreviewDocument({
      html: '<h1>Hello</h1><div class="a',
      css: '',
      js: '',
    });
    expect(partialAttr).toContain('<h1>Hello</h1>');
    expect(partialAttr).not.toContain('<div class="a');
  });
});
