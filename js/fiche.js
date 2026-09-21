(function () {
    'use strict';
    var art = document.querySelector('.fiche');
    if (!art) return;
    // Colorer les points marqués par un emoji de convention.
    var map = { '🧪': 'piege', '➕': 'add', '⚠️': 'warn', '⚠': 'warn', '🆕': 'sf8' };
    art.querySelectorAll('li').forEach(function (li) {
        var t = (li.textContent || '').trim();
        Object.keys(map).forEach(function (e) {
            if (t.indexOf(e) === 0) li.classList.add('mark', map[e]);
        });
    });
    if (window.hljs) art.querySelectorAll('pre code').forEach(function (b) { hljs.highlightElement(b); });

    // Sommaire : entrée active au scroll.
    var links = Array.prototype.slice.call(document.querySelectorAll('.toc a'));
    var heads = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    function onScroll() {
        var idx = 0;
        heads.forEach(function (h, i) { if (h && h.getBoundingClientRect().top < 120) idx = i; });
        links.forEach(function (a, i) { a.classList.toggle('active', i === idx); });
    }
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
})();
