'use strict';
// Site search. The index (assets/search-index.js) loads the first time search opens.
(() => {
  const button = document.querySelector('#find'), box = document.querySelector('#search');
  if (!button || !box || !box.showModal) return;
  const input = box.querySelector('input'), list = box.querySelector('#results'), found = box.querySelector('#found');
  const fold = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase();
  let entries = null, goFirst = false;

  function load() {
    if (entries) return;
    const ready = () => {
      entries = window.searchIndex.map(e => ({...e, title: fold(e.t), text: fold(e.x)}));
      search();
      if (goFirst) list.querySelector('a')?.click();
      goFirst = false;
    };
    if (window.searchIndex) return ready();
    const script = document.createElement('script');
    script.src = 'assets/search-index.js';
    script.onload = ready;
    script.onerror = () => { found.textContent = 'Search could not load. Check your connection and try again.'; };
    document.head.appendChild(script);
  }
  function open() {
    if (box.open) return;
    box.showModal();
    input.select();
    load();
  }

  // Adds text to a parent, wrapping every match in <mark>.
  function mark(parent, text, words) {
    const low = text.toLowerCase();
    let at = 0;
    while (at < text.length) {
      let next = -1, size = 0;
      for (const w of words) {
        const i = low.indexOf(w, at);
        if (i >= 0 && (next < 0 || i < next || (i === next && w.length > size))) { next = i; size = w.length; }
      }
      if (next < 0) break;
      parent.append(text.slice(at, next));
      const m = document.createElement('mark');
      m.textContent = text.slice(next, next + size);
      parent.append(m);
      at = next + size;
    }
    parent.append(text.slice(at));
  }
  function excerpt(text, words) {
    const low = text.toLowerCase();
    const hits = words.map(w => low.indexOf(w)).filter(i => i >= 0);
    const start = hits.length ? Math.max(0, Math.min(...hits) - 50) : 0;
    const from = start ? text.indexOf(' ', start) + 1 : 0;
    let to = text.length;
    if (from + 150 < to) to = Math.max(text.lastIndexOf(' ', from + 150), from + 100);
    return (from ? '… ' : '') + text.slice(from, to) + (to < text.length ? ' …' : '');
  }
  function search() {
    if (!entries) return;
    const words = fold(input.value).split(/\s+/).filter(Boolean);
    list.replaceChildren();
    if (!words.length) { found.textContent = 'Try “fir”, “North Korea” or “구상나무”.'; return; }
    const hits = [];
    for (const e of entries) {
      let score = 0;
      for (const w of words) {
        const inTitle = e.title.includes(w), inText = e.text.includes(w);
        if (!inTitle && !inText) { score = 0; break; }
        score += (inTitle ? 4 : 0) + (inText ? 1 : 0) + ((' ' + e.title).includes(' ' + w) ? 2 : 0);
      }
      if (score) hits.push([score, e]);
    }
    hits.sort((a, b) => b[0] - a[0]);
    found.textContent = hits.length ? hits.length + (hits.length === 1 ? ' result' : ' results') : 'Nothing found for “' + input.value.trim() + '”. Try a shorter word.';
    for (const [, e] of hits.slice(0, 12)) {
      const li = document.createElement('li'), a = document.createElement('a');
      const kind = document.createElement('span'), title = document.createElement('b'), text = document.createElement('p');
      a.href = e.u;
      kind.textContent = e.k;
      mark(title, e.t, words);
      mark(text, excerpt(e.x, words), words);
      a.append(kind, title, text);
      li.append(a);
      list.append(li);
    }
  }

  button.hidden = false;
  button.addEventListener('click', open);
  input.addEventListener('input', () => { goFirst = false; search(); });
  box.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const first = list.querySelector('a');
    if (first) first.click();
    else if (!entries) goFirst = true;
  });
  box.addEventListener('click', e => {
    if (e.target === box || e.target.closest('form button') || e.target.closest('#results a')) box.close();
  });
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); box.close(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const stops = [input, ...list.querySelectorAll('a')];
    const now = stops.indexOf(document.activeElement);
    const to = stops[now + (e.key === 'ArrowDown' ? 1 : -1)];
    if (to) { e.preventDefault(); to.focus(); }
  });
  document.addEventListener('keydown', e => {
    if (!button.isConnected) return;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range';
    if ((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
      e.preventDefault();
      open();
    }
  });
})();
