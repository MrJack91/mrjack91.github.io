// Suche auf der Startseite. Titel und Tags kommen aus der Liste im HTML,
// der Volltext aus search.json (wird beim ersten Gebrauch geladen).
(() => {
  const form = document.getElementById('search');

  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest('input, textarea, select, [contenteditable]')) return;
    e.preventDefault();
    if (form) focusInput();
    else location.href = document.getElementById('search-link').href;
  });

  if (!form) return;

  const input = form.elements.q;
  const status = document.getElementById('search-status');
  const results = document.getElementById('results');
  const list = results.querySelector('ol');
  const archive = document.getElementById('archive');

  const posts = [...archive.querySelectorAll('.posts > li')].map((el) => {
    const link = el.querySelector('.post-title');
    return {
      el,
      url: link.getAttribute('href'),
      title: link.textContent.toLowerCase(),
      tags: [...el.querySelectorAll('.tags a')].map((a) => a.textContent.toLowerCase()).join(', '),
      text: '',
      lower: '',
    };
  });

  let loading;
  function loadIndex() {
    loading ??= fetch(form.dataset.index)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((entries) => {
        const byUrl = new Map(entries.map((e) => [e.url, e.text]));
        const decoder = document.createElement('textarea');
        for (const p of posts) {
          decoder.innerHTML = byUrl.get(p.url) ?? '';
          p.text = decoder.value;
          p.lower = p.text.toLowerCase();
        }
        search();
      })
      .catch(() => { loading = undefined; }); // Titel und Tags bleiben durchsuchbar
    return loading;
  }

  function focusInput() {
    input.focus();
    input.select();
  }

  function score(post, terms) {
    let total = 0;
    for (const t of terms) {
      const s = (post.title.includes(t) ? 10 : 0) + (post.tags.includes(t) ? 5 : 0) + (post.lower.includes(t) ? 1 : 0);
      if (!s) return 0; // alle Wörter müssen vorkommen
      total += s;
    }
    return total;
  }

  // Text mit <mark> um die Treffer, ohne innerHTML
  function highlight(text, terms) {
    const out = document.createDocumentFragment();
    const escaped = [...terms].sort((a, b) => b.length - a.length).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    text.split(new RegExp(`(${escaped.join('|')})`, 'gi')).forEach((part, i) => {
      if (i % 2) {
        const mark = document.createElement('mark');
        mark.textContent = part;
        out.append(mark);
      } else out.append(part);
    });
    return out;
  }

  function snippet(post, terms) {
    const hits = terms.map((t) => post.lower.indexOf(t)).filter((i) => i >= 0);
    if (!hits.length) return null;
    const at = Math.min(...hits);
    const start = at < 60 ? 0 : post.text.indexOf(' ', at - 60) + 1 || at;
    const from = Math.min(start, at);
    const p = document.createElement('p');
    p.className = 'snippet';
    p.append(from ? '… ' : '', highlight(post.text.slice(from, from + 180), terms), from + 180 < post.text.length ? ' …' : '');
    return p;
  }

  function search() {
    const query = input.value.trim();
    const terms = [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))];

    const url = new URL(location.href);
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    history.replaceState(null, '', url);

    archive.hidden = terms.length > 0;
    results.hidden = !terms.length;
    list.replaceChildren();
    if (!terms.length) {
      status.textContent = '';
      return;
    }

    const hits = posts
      .map((post) => ({ post, s: score(post, terms) }))
      .filter((h) => h.s)
      .sort((a, b) => b.s - a.s); // stabil: bei Gleichstand bleibt das Neuste oben

    for (const { post } of hits) {
      const li = post.el.cloneNode(true);
      const time = li.querySelector('time');
      time.textContent = time.dateTime.split('-').reverse().join('.');
      for (const a of li.querySelectorAll('a')) a.replaceChildren(highlight(a.textContent, terms));
      const s = snippet(post, terms);
      if (s) li.querySelector('.post-title').after(s);
      list.append(li);
    }
    status.textContent = hits.length
      ? `${hits.length} Treffer`
      : `Nichts gefunden für «${query}». Versuch es mit weniger oder kürzeren Wörtern.`;
  }

  input.addEventListener('focus', loadIndex);
  input.addEventListener('input', () => { loadIndex(); search(); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    list.querySelector('.post-title')?.click();
  });

  // Pfeiltasten: vom Suchfeld durch die Treffer und zurück
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.activeElement === input) {
      input.value = '';
      search();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const stops = [input, ...(results.hidden ? archive : results).querySelectorAll('.post-title')];
    const i = stops.indexOf(document.activeElement);
    if (i < 0) return;
    const next = stops[i + (e.key === 'ArrowDown' ? 1 : -1)];
    if (next) {
      e.preventDefault();
      next.focus();
    }
  });

  function fromHash() {
    if (location.hash === '#suche') focusInput();
  }
  window.addEventListener('hashchange', fromHash);

  form.hidden = false;
  input.value = new URLSearchParams(location.search).get('q') ?? '';
  if (input.value) {
    search();
    loadIndex();
  }
  fromHash();
})();
