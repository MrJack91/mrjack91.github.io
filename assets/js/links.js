---
---
// Externe Links und Links auf /assets/ (Einzelseiten, Dateien) im neuen Tab öffnen.
// Läuft beim Klick, damit auch nachträglich eingefügte Links (Suche) erfasst werden.
(() => {
  const assets = new URL('{{ "/assets/" | relative_url }}', location.href).pathname;
  const opensNewTab = (a) =>
    /^https?:$/.test(a.protocol) &&
    (a.origin !== location.origin || a.pathname.startsWith(assets));

  const mark = (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.hasAttribute('target') || !opensNewTab(a)) return;
    a.target = '_blank';
    a.relList.add('noopener');
  };
  document.addEventListener('click', mark, true);
})();
