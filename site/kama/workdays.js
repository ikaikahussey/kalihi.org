(function () {
  var sel = document.getElementById('wd-date');
  var detail = document.getElementById('wd-detail');
  var byId = {};
  var today = new Date().toISOString().slice(0, 10);
  fetch('/kama/data/workdays.json', { cache: 'no-cache' })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      (d.workdays || [])
        .filter(function (w) { return w.date >= today; })
        .sort(function (a, b) { return a.date < b.date ? -1 : 1; })
        .forEach(function (w) {
          byId[w.id] = w;
          var o = document.createElement('option');
          o.value = w.id;
          var day = new Date(w.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
          o.textContent = day + (w.task ? ' · ' + w.task : '');
          sel.insertBefore(o, sel.lastElementChild);
        });
    })
    .catch(function () {});
  sel.addEventListener('change', function () {
    var w = byId[sel.value];
    detail.textContent = w ? [w.time, w.meet && 'Meet: ' + w.meet].filter(Boolean).join(' · ') : '';
  });
})();
