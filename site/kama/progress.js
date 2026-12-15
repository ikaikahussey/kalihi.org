(function () {
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }

  fetch('/kama/data/progress.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) {
      if (d.summary) document.getElementById('summary').textContent = d.summary;
      if (d.placeholder) document.getElementById('placeholder-notice').classList.remove('hidden');
      document.getElementById('updated').textContent = d.updated || '—';

      var m = document.getElementById('metrics');
      m.textContent = '';
      (d.metrics || []).forEach(function (x) {
        var c = el('div', 'card');
        c.appendChild(el('div', 'label', x.label));
        c.appendChild(el('div', 'num', fmt(x.value)));
        if (x.goal) {
          c.appendChild(el('div', 'goal', 'of ' + fmt(x.goal) + ' ' + (x.unit || '')));
          var pct = Math.max(0, Math.min(100, (x.value / x.goal) * 100));
          var bar = el('div', 'bar');
          bar.setAttribute('role', 'progressbar');
          bar.setAttribute('aria-valuenow', Math.round(pct));
          bar.setAttribute('aria-valuemin', 0);
          bar.setAttribute('aria-valuemax', 100);
          bar.setAttribute('aria-label', x.label);
          var fill = el('span');
          fill.style.width = pct + '%';
          bar.appendChild(fill);
          c.appendChild(bar);
        }
        m.appendChild(c);
      });

      var ol = document.getElementById('milestones');
      (d.milestones || []).forEach(function (x) {
        var li = el('li', x.done ? 'done' : '');
        li.appendChild(el('time', null, x.date + (x.done ? ' · done' : '')));
        li.appendChild(el('span', null, x.title));
        ol.appendChild(li);
      });

      var ups = d.updates || [];
      if (ups.length) {
        document.getElementById('updates-section').classList.remove('hidden');
        var box = document.getElementById('updates');
        ups.forEach(function (u) {
          var a = el('article', 'card');
          a.appendChild(el('time', 'hint', u.date));
          a.appendChild(el('h3', null, u.title));
          a.appendChild(el('p', null, u.body));
          box.appendChild(a);
        });
      }
    })
    .catch(function () {
      document.getElementById('metrics').textContent = 'Progress data could not be loaded.';
    });
})();
