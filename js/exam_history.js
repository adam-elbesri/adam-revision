(function () {
    var h = [];
    try { h = JSON.parse(localStorage.getItem('exam-history') || '[]'); } catch (e) {}
    var el = document.getElementById('history');
    if (!el || !h.length) return;
    el.innerHTML = '<h2>Historique</h2><table><thead><tr><th>Date</th><th>Score</th><th>Temps</th></tr></thead><tbody>' +
        h.slice().reverse().map(function (e) {
            return '<tr><td>' + new Date(e.date).toLocaleString('fr-FR') + '</td><td>' + e.score + ' / ' + e.total + ' (' + e.pct + ' %)</td><td>' + Math.round(e.seconds / 60) + ' min</td></tr>';
        }).join('') + '</tbody></table>';
})();
