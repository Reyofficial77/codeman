(function () {
  var DEFAULT_ORIGIN = 'https://codeman.web.id';
  var VALID_ID_RE = /^[A-Za-z0-9_-]{6,32}$/;
  var VALID_TABS = { result: true, html: true, css: true, js: true };

  function resolveSafeOrigin(rawOrigin) {
    if (!rawOrigin || typeof rawOrigin !== 'string') return DEFAULT_ORIGIN;
    try {
      var parsed = new URL(rawOrigin);
      if (
        parsed.origin === 'https://codeman.web.id' ||
        parsed.origin === 'https://www.codeman.web.id'
      ) {
        return parsed.origin;
      }
      if (
        parsed.protocol === 'http:' &&
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
      ) {
        return parsed.origin;
      }
      return DEFAULT_ORIGIN;
    } catch (_) {
      return DEFAULT_ORIGIN;
    }
  }

  function initEmbeds() {
    var nodes = document.querySelectorAll('p.codeman[data-id], div.codeman[data-id]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.getAttribute('data-cm-mounted') === '1') continue;
      var id = el.getAttribute('data-id');
      if (!id || !VALID_ID_RE.test(id)) continue;

      var rawTab = el.getAttribute('data-default-tab') || 'result';
      var defaultTab = VALID_TABS[rawTab] ? rawTab : 'result';
      var rawHeight = parseInt(el.getAttribute('data-height') || '300', 10);
      var height = isFinite(rawHeight) ? Math.min(1200, Math.max(150, rawHeight)) : 300;
      var origin = resolveSafeOrigin(el.getAttribute('data-origin'));

      var iframe = document.createElement('iframe');
      iframe.src =
        origin +
        '/embed/' +
        encodeURIComponent(id) +
        '?default-tab=' +
        encodeURIComponent(defaultTab);
      iframe.height = String(height);
      iframe.style.width = '100%';
      iframe.style.height = height + 'px';
      iframe.style.border = '1px solid #dce2ea';
      iframe.style.borderRadius = '8px';
      iframe.style.display = 'block';
      iframe.setAttribute('loading', 'lazy');
      iframe.setAttribute('title', 'CodeMan Embed ' + id);
      iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups');

      el.setAttribute('data-cm-mounted', '1');
      if (el.parentNode) {
        el.parentNode.replaceChild(iframe, el);
      }
    }
  }

  if (typeof window !== 'undefined') {
    window.__CMEmbed = initEmbeds;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initEmbeds);
    } else {
      initEmbeds();
    }
  }
})();
