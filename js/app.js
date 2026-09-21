(function () {
    'use strict';
    var root = document.documentElement;
    var btn = document.getElementById('theme-toggle');
    if (btn) btn.addEventListener('click', function () {
        var dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
        root.dataset.theme = dark ? 'light' : 'dark';
        try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    });

    var cd = document.getElementById('countdown');
    if (cd) {
        var days = Math.ceil((new Date(cd.dataset.date) - new Date()) / 864e5);
        cd.textContent = days > 0 ? '⏳ J-' + days + ' avant l\'examen (24 septembre 2026, 17h)' : (days === 0 ? '🔥 C\'est aujourd\'hui !' : 'Examen passé');
    }

    // Scores stockés par le quiz : { key: { best, last, total, date } }
    var store = {};
    try { store = JSON.parse(localStorage.getItem('quiz-scores') || '{}'); } catch (e) {}
    document.querySelectorAll('[data-score-for]').forEach(function (el) {
        var s = store[el.dataset.scoreFor];
        if (!s) return;
        el.hidden = false;
        el.textContent = 'meilleur : ' + Math.round(100 * s.best / s.total) + ' %';
        if (s.best / s.total < .7) el.classList.add('low');
    });
    var stats = document.getElementById('stats');
    if (stats) {
        var keys = Object.keys(store).filter(function (k) { return k !== 'exam'; });
        var done = keys.length;
        var avg = done ? Math.round(keys.reduce(function (a, k) { return a + 100 * store[k].best / store[k].total; }, 0) / done) : 0;
        var exams = [];
        try { exams = JSON.parse(localStorage.getItem('exam-history') || '[]'); } catch (e) {}
        var bestExam = exams.length ? Math.max.apply(null, exams.map(function (e) { return e.pct; })) : null;
        var total = document.querySelectorAll('.card').length;
        stats.innerHTML =
            '<div class="stat"><b>' + done + ' / ' + total + '</b><span>thèmes travaillés</span><div class="bar"><i style="width:' + (100 * done / Math.max(total, 1)) + '%"></i></div></div>' +
            '<div class="stat"><b>' + (done ? avg + ' %' : '—') + '</b><span>moyenne des meilleurs scores</span></div>' +
            '<div class="stat"><b>' + exams.length + '</b><span>examens blancs passés</span></div>' +
            '<div class="stat"><b>' + (bestExam === null ? '—' : bestExam + ' %') + '</b><span>meilleur examen blanc</span></div>';
    }
})();
