(function () {
    'use strict';
    var cfg = JSON.parse(document.getElementById('quiz-data').textContent);
    var root = document.getElementById('quiz-root');
    var timerEl = document.getElementById('timer');
    var isExam = cfg.mode === 'exam';
    var TYPE_LABEL = { tf: 'Vrai / Faux', single: 'Une seule réponse', multiple: 'Plusieurs réponses' };

    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function md(s) { return esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>'); }
    function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function sameSet(a, b) { return a.length === b.length && a.every(function (x) { return b.indexOf(x) !== -1; }); }

    // Prépare chaque question : ordre d'affichage des choix (mélangé sauf vrai/faux).
    function prepare(list) {
        return list.map(function (q) {
            var order = q.choices.map(function (_, i) { return i; });
            if (q.type !== 'tf') order = shuffle(order);
            return { q: q, order: order, sel: [], flag: false, validated: false };
        });
    }

    var items, cur = 0, finished = false, startedAt, deadline, tick;

    function start(list) {
        if (cfg.pick && list === cfg.questions) list = shuffle(list).slice(0, cfg.pick);
        items = prepare(isExam ? list : shuffle(list));
        cur = 0; finished = false; startedAt = Date.now();
        if (isExam) {
            deadline = startedAt + cfg.minutes * 60000;
            timerEl.hidden = false;
            clearInterval(tick);
            tick = setInterval(updateTimer, 1000);
            updateTimer();
        }
        render();
    }

    function updateTimer() {
        var left = Math.max(0, Math.round((deadline - Date.now()) / 1000));
        var m = Math.floor(left / 60), s = left % 60;
        timerEl.textContent = '⏱ ' + m + ':' + (s < 10 ? '0' : '') + s;
        timerEl.classList.toggle('low', left <= 300);
        if (left === 0 && !finished) finish(true);
    }

    function isCorrect(it) { return sameSet(it.sel, it.q.answers); }

    function choiceHtml(it, k, review) {
        var idx = it.order[k], q = it.q;
        var picked = it.sel.indexOf(idx) !== -1, good = q.answers.indexOf(idx) !== -1;
        var cls = 'choice';
        if (review) { if (good && picked) cls += ' correct'; else if (picked) cls += ' wrong'; else if (good) cls += ' missed'; }
        else if (picked) cls += ' selected';
        var type = q.type === 'multiple' ? 'checkbox' : 'radio';
        var mark = review ? (good ? ' ✅' : (picked ? ' ❌' : '')) : '';
        return '<label class="' + cls + '"><input type="' + type + '" name="c' + q.id + '" value="' + idx + '"' + (picked ? ' checked' : '') + (review ? ' disabled' : '') + '><span>' + md(q.choices[idx]) + mark + '</span></label>';
    }

    function questionHtml(it, n, total, review) {
        var q = it.q;
        var hint = q.type === 'multiple' ? ' — sélectionnez ' + q.answers.length + ' réponses' : '';
        return '<div class="qcard' + (review ? ' locked' : '') + '">' +
            '<div class="qmeta"><span>Question ' + n + ' / ' + total + '</span><span class="qtype">' + TYPE_LABEL[q.type] + hint + '</span></div>' +
            '<div class="qtext">' + md(q.question) + '</div>' +
            (q.code ? '<pre class="qcode"><code class="language-php">' + esc(q.code) + '</code></pre>' : '') +
            '<div class="choices">' + it.order.map(function (_, k) { return choiceHtml(it, k, review); }).join('') + '</div>' +
            (review ? explainHtml(it) : '') + '</div>';
    }

    function explainHtml(it) {
        var ok = isCorrect(it);
        var good = it.q.answers.map(function (i) { return md(it.q.choices[i]); }).join(' · ');
        return '<div class="explain"><div class="verdict ' + (ok ? 'ok' : 'ko') + '">' + (ok ? '✅ Correct' : (it.sel.length ? '❌ Incorrect' : '⚪ Sans réponse')) + '</div>' +
            (ok ? '' : '<div><strong>Bonne réponse :</strong> ' + good + '</div>') +
            (it.q.explanation ? '<div>' + md(it.q.explanation) + '</div>' : '') + '</div>';
    }

    function highlight() { if (window.hljs) root.querySelectorAll('pre code').forEach(function (b) { hljs.highlightElement(b); }); }

    function render() {
        if (finished) return;
        var it = items[cur], total = items.length;
        var answered = items.filter(function (x) { return x.sel.length; }).length;
        var review = !isExam && it.validated;
        var html = '<div class="progress"><i style="width:' + (100 * (isExam ? answered : cur + (review ? 1 : 0)) / total) + '%"></i></div>' +
            questionHtml(it, cur + 1, total, review);

        html += '<div class="qnav"><div class="grow">';
        if (isExam) {
            html += '<button class="btn" data-a="prev"' + (cur === 0 ? ' disabled' : '') + '>← Précédente</button>' +
                '<button class="btn" data-a="flag">' + (it.flag ? '🚩 Retirer le marquage' : '🏳 Marquer à revoir') + '</button>';
        }
        html += '</div><div class="grow">';
        if (isExam) {
            html += (cur < total - 1 ? '<button class="btn primary" data-a="next">Suivante →</button>' : '') +
                '<button class="btn' + (cur === total - 1 ? ' primary' : '') + '" data-a="finish">Terminer l\'examen</button>';
        } else if (!review) {
            html += '<button class="btn primary" data-a="validate"' + (it.sel.length ? '' : ' disabled') + '>Valider</button>';
        } else {
            html += '<button class="btn primary" data-a="next">' + (cur < total - 1 ? 'Suivante →' : 'Voir le résultat') + '</button>';
        }
        html += '</div></div>';

        if (isExam) {
            html += '<div class="palette">' + items.map(function (x, i) {
                return '<button data-go="' + i + '" class="' + (x.sel.length ? 'answered ' : '') + (x.flag ? 'flag ' : '') + (i === cur ? 'current' : '') + '" title="Question ' + (i + 1) + '">' + (i + 1) + '</button>';
            }).join('') + '</div><p class="crumb">' + answered + ' / ' + total + ' répondues · 🚩 = à revoir</p>';
        }
        root.innerHTML = html;
        highlight();
        scrollTo({ top: 0 });
    }

    root.addEventListener('change', function (e) {
        if (finished || e.target.tagName !== 'INPUT') return;
        var it = items[cur];
        if (!isExam && it.validated) return;
        var v = parseInt(e.target.value, 10), q = it.q;
        if (q.type === 'multiple') {
            var i = it.sel.indexOf(v);
            if (e.target.checked && i === -1) it.sel.push(v); else if (!e.target.checked && i !== -1) it.sel.splice(i, 1);
        } else it.sel = [v];
        // Mise à jour légère sans tout re-rendre (évite de perdre le focus)
        root.querySelectorAll('.choice').forEach(function (l) { l.classList.toggle('selected', l.querySelector('input').checked); });
        var vb = root.querySelector('[data-a="validate"]'); if (vb) vb.disabled = !it.sel.length;
        if (isExam) { var p = root.querySelector('.palette button.current'); if (p) p.classList.toggle('answered', it.sel.length > 0); }
    });

    root.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b || (finished && !b.dataset.retry && !b.dataset.filter)) return;
        if (b.dataset.go) { cur = +b.dataset.go; return render(); }
        switch (b.dataset.a) {
            case 'prev': cur--; return render();
            case 'next':
                if (cur < items.length - 1) { cur++; render(); } else finish(false);
                return;
            case 'flag': items[cur].flag = !items[cur].flag; return render();
            case 'validate': items[cur].validated = true; return render();
            case 'finish':
                var left = items.filter(function (x) { return !x.sel.length; }).length;
                var flagged = items.filter(function (x) { return x.flag; }).length;
                var msg = 'Terminer l\'examen ?' + (left ? '\n' + left + ' question(s) sans réponse.' : '') + (flagged ? '\n' + flagged + ' question(s) marquée(s) à revoir.' : '');
                if (confirm(msg)) finish(false);
                return;
        }
        if (b.dataset.retry === 'all') start(cfg.questions);
        if (b.dataset.retry === 'wrong') {
            var wrong = items.filter(function (x) { return !isCorrect(x); }).map(function (x) { return x.q; });
            start(wrong);
        }
        if (b.dataset.filter) { showReview(b.dataset.filter); }
    });

    function save(score, total, seconds) {
        try {
            var s = JSON.parse(localStorage.getItem('quiz-scores') || '{}');
            var prev = s[cfg.key];
            s[cfg.key] = { best: prev && prev.total === total ? Math.max(prev.best, score) : score, last: score, total: total, date: Date.now() };
            localStorage.setItem('quiz-scores', JSON.stringify(s));
            if (isExam) {
                var h = JSON.parse(localStorage.getItem('exam-history') || '[]');
                h.push({ date: Date.now(), score: score, total: total, pct: Math.round(100 * score / total), seconds: seconds });
                localStorage.setItem('exam-history', JSON.stringify(h.slice(-30)));
            }
        } catch (e) {}
    }

    function finish() {
        finished = true; clearInterval(tick); timerEl.hidden = true;
        var total = items.length, score = items.filter(isCorrect).length, pct = Math.round(100 * score / total);
        var seconds = Math.round((Date.now() - startedAt) / 1000);
        save(score, total, seconds);
        var pass = pct >= 70;
        var html = '<div class="qcard result"><div>' + (isExam ? 'Résultat de l\'examen blanc' : 'Résultat du quiz') + '</div>' +
            '<div class="big-score ' + (pass ? 'pass' : 'fail') + '">' + score + ' / ' + total + '</div>' +
            '<div>' + pct + ' % — ' + (pass ? '🎉 au-dessus de l\'objectif de 70 %' : '📚 en dessous de l\'objectif de 70 %, à retravailler') + '</div>' +
            '<div class="crumb">Durée : ' + Math.floor(seconds / 60) + ' min ' + (seconds % 60) + ' s</div>';
        if (isExam) {
            var by = {};
            items.forEach(function (x) { var t = x.q.theme; by[t] = by[t] || { ok: 0, n: 0 }; by[t].n++; if (isCorrect(x)) by[t].ok++; });
            html += '<div class="theme-scores">' + Object.keys(by).sort().map(function (t) {
                var p = Math.round(100 * by[t].ok / by[t].n);
                return '<div class="row"><div>' + esc(cfg.themes[t] || t) + '<div class="bar"><i style="width:' + p + '%"></i></div></div><div>' + by[t].ok + '/' + by[t].n + '</div></div>';
            }).join('') + '</div>';
        }
        html += '<div class="qnav" style="justify-content:center">' +
            '<button class="btn primary" data-retry="all">🔁 Recommencer</button>' +
            (score < total && !isExam ? '<button class="btn" data-retry="wrong">Refaire les erreurs</button>' : '') +
            '<button class="btn" data-filter="wrong">Voir mes erreurs</button>' +
            '<button class="btn" data-filter="all">Tout revoir</button></div></div><div id="review" class="review-list"></div>';
        root.innerHTML = html;
        scrollTo({ top: 0 });
        showReview(score < total ? 'wrong' : 'all');
    }

    function showReview(mode) {
        var el = document.getElementById('review');
        var list = items.map(function (x, i) { return { x: x, i: i }; }).filter(function (o) { return mode === 'all' || !isCorrect(o.x); });
        el.innerHTML = list.length ? list.map(function (o) { return questionHtml(o.x, o.i + 1, items.length, true); }).join('') : '<p>Aucune erreur 🎯</p>';
        highlight();
    }

    // "finished" bloque les clics ; les boutons de fin ont data-retry / data-filter
    start(cfg.questions);
})();
