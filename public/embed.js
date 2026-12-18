(function () {
  function initEmbeds() {
    var nodes = document.querySelectorAll('p.codeman[data-id], div.codeman[data-id]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.getAttribute('data-cm-mounted') === '1') continue;
      var id = el.getAttribute('data-id');
      if (!id) continue;

      var defaultTab = el.getAttribute('data-default-tab') || 'result';
      var rawHeight = parseInt(el.getAttribute('data-height') || '300', 10);
      var height = isFinite(rawHeight) ? Math.min(1200, Math.max(150, rawHeight)) : 300;
      var origin = el.getAttribute('data-origin') || 'https://codeman.web.id';

      var iframe = document.createElement('iframe');
      iframe.src = origin.replace(/\/$/, '') + '/embed/' + encodeURIComponent(id) + '?default-tab=' + encodeURIComponent(defaultTab);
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
