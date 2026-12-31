// חלון "ספירת מלאי / תיקון" (יורם 31.12.2026), בנוי קודם לטלפון של המחסנאי.
// מנהל פותח ספירה מתאריך עד תאריך, סופרים שורה שורה, המנהל נועל, ורק אישור מנהל עם שם מלא ותפקיד משנה את המלאי ואת המדף.
// שורה שנשמרה נערכת רק עם סיבה, והערך הקודם נשמר. הסופר לא רואה כמה רשום, כדי שיכתוב רק מה שספר. הכללים נבדקים גם בשרת: sql/stock_count_2026-12-31.sql
(function (window, document) {
    'use strict';
    if (window.KlilCount) return;
    var L = [], S = {}, busy = false, again = '', req = { key: '', id: '' }, pop = null;

    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
    function r2(v) { return Math.round(num(v) * 100) / 100; }
    function fmt(v) { return r2(v).toLocaleString('he-IL'); }
    function I() { return window.KlilInventory._in; }
    function W() { return window.KlilWarehouse; }
    function X() { return W()._index(); }
    function box() { return document.getElementById('klilInvDialog'); }
    function norm(s) { return String(s || '').toLowerCase().replace(/[״"'׳]/g, '').trim(); }
    function pname(p) { return p.sku && p.sku !== p.desc ? p.sku + ' · ' + p.desc : p.desc || p.sku; }
    function finish(c) { try { return window.KlilColors.finish(c); } catch (e) { return c || 'גולמי'; } }

    function day(iso) { var m = String(iso || '').match(/^(\d{4})-(\d\d)-(\d\d)/); return m ? m[3] + '.' + m[2] + '.' + m[1] : ''; }
    function when(ts) { try { return new Date(ts).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ''); } catch (e) { return ''; } }
    function span(p) { return p.from === p.to ? day(p.from) : day(p.from) + ' עד ' + day(p.to); }
    function signed(n) { return n > 0 ? '+' + fmt(n) : n < 0 ? '\u200e-' + fmt(-n) : '0'; }
    function mgr() { return !!(S.data && S.data.manager); }
    // הספירה הפתוחה היום. בלי מנהל שפתח אין מה לספור
    function live() { var c = S.data && S.data.current; return c && c.started ? c : null; }
    function small() { return window.innerWidth <= 760; }
    // תמונת הפרופיל מהקטלוג. פרופיל בלי תמונה: שורה רגילה בלי מקום ריק
    function pic(p, cls) {
        var im = p && document.querySelector('.item-row[data-id="' + String(p.id).replace(/["\\]/g, '') + '"] .item-img'), s = im && im.getAttribute('src') || '';
        try { if (s && typeof window.klilIsDefaultImg === 'function' && window.klilIsDefaultImg(s)) s = ''; } catch (e) {}
        if (!s || /^data:image\/svg/i.test(s)) return ''; var web = /^https?:/i.test(s);
        return cut[s] ? '<img class="' + cls + '" src="' + cut[s] + '" alt="">' : '<img class="' + cls + ' raw" data-src="' + esc(s) + '"' + (web ? ' crossorigin="anonymous"' : '') + ' src="' + esc(web ? s + (s.indexOf('?') < 0 ? '?' : '&') + 'rack=1' : s) + '" alt="" loading="lazy" onload="KlilCount._cut(this)" onerror="KlilCount._cut(this, 1)">';
    }
    // בתמונות הקטלוג השרטוט קטן ומוקף בשוליים לבנים. כאן מציגים רק את השרטוט, כדי שיהיה ברור גם בטלפון
    var cut = {};
    function trim(e, bad) {
        var s = e.dataset.src; if (!s) { if (bad) e.remove(); return; } delete e.dataset.src;
        if (!bad) try {
            var k = Math.min(1, 600 / Math.max(e.naturalWidth, e.naturalHeight)), w = Math.max(1, Math.round(e.naturalWidth * k)), h = Math.max(1, Math.round(e.naturalHeight * k)), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), d, i, l = w, t = h, r = -1, b = -1;
            c.width = w; c.height = h; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(e, 0, 0, w, h); d = x.getImageData(0, 0, w, h).data;
            for (i = 0; i < w * h; i++) if (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] < 690) { var cx = i % w, cy = (i - cx) / w; if (cx < l) l = cx; if (cx > r) r = cx; if (cy < t) t = cy; if (cy > b) b = cy; }
            if (r >= l) { var m = 4, o = document.createElement('canvas'); o.width = r - l + 1 + 2 * m; o.height = b - t + 1 + 2 * m; var y = o.getContext('2d'); y.fillStyle = '#fff'; y.fillRect(0, 0, o.width, o.height); y.drawImage(c, l, t, r - l + 1, b - t + 1, m, m, r - l + 1, b - t + 1); cut[s] = o.toDataURL(); }
        } catch (z) {}
        if (!cut[s] && bad) e.removeAttribute('crossorigin'); if (cut[s] || bad) e.src = cut[s] || s; e.classList.remove('raw');
    }

    // ---------- מה רשום ----------
    function bucketsOf(l) { var B = X().bucket; if (!l.p || !l.len) return []; return Object.keys(B).map(function (k) { return B[k]; }).filter(function (b) { return b.pid === l.p.id && b.len === l.len && (l.fin == null || (b.state === 'painted' ? b.color : '') === l.fin); }); }
    function spots(l) {
        var out = [];
        bucketsOf(l).forEach(function (b) {
            var by = {}, fin = b.state === 'painted' ? b.color : ''; b.rows.forEach(function (r) { var p = X().by[r.place]; if (!p) return; if (!by[p.id]) out.push(by[p.id] = { p: p, q: 0, fin: fin }); by[p.id].q = r2(by[p.id].q + r.qty); });
            var left = r2(b.total - b.placed); if (left) out.push({ p: null, q: left, fin: fin });
        });
        return out.filter(function (o) { return o.q; }).sort(function (a, b) { return (a.p ? a.p.order : 1e9) - (b.p ? b.p.order : 1e9); });
    }
    function spotText(o) { return o.p ? o.p.path.slice(o.p.path.length > 1 ? 1 : 0).map(function (x) { return x.name; }).join('-') : 'בלי מדף'; }
    // המקום נבחר עד הסוף: מדף, או "בלי מדף"
    function leaf(l) { if (l.none) return { p: null }; var p = l.sh && X().by[l.sh]; return p && !kids(p.id).length ? { p: p } : null; }
    function kids(id) { return X().kids[id] || []; }
    // הקנטיליברים מכל המחסנים. שם שחוזר בשני מחסנים מקבל לידו את שם המחסן
    function ups() { var out = []; X().leaves.forEach(function (p) { var u = p.path.length > 2 ? X().by[p.parentId] : p; if (out.indexOf(u) < 0) out.push(u); }); return out; }
    function upName(p) { var same = ups().filter(function (x) { return norm(x.name) === norm(p.name); }).length > 1; return p.name + (same && p.path.length > 1 ? ' · ' + p.path[0].name : ''); }
    // ---------- הרשימות ----------
    var F = {
        prof: { t: 'פרופיל', ph: 'מק״ט או שם', opts: function () { return I().profiles().map(function (p) { return { v: p.id, t: pname(p), o: p }; }); },
            text: function (l) { return l.p ? pname(l.p) : ''; },
            set: function (l, o) { l.p = o.o; var a = I().lengths(l.p.id); if (a.indexOf(l.len) < 0) l.len = a.length === 1 || a.indexOf(6) < 0 ? a[0] : 6; guess(l); } },
        len: { t: 'אורך', ph: '', opts: function (l) { return (l.p ? I().lengths(l.p.id) : [5, 6, 7, 8]).map(function (n) { return { v: n, t: fmt(n) + ' מ׳' }; }); },
            text: function (l) { return l.len ? fmt(l.len) + ' מ׳' : ''; }, set: function (l, o) { l.len = o.v; guess(l); } },
        fin: { t: 'גימור', ph: 'גולמי או צבע', opts: finOpts, text: function (l) { return l.fin == null ? '' : finish(l.fin); }, set: function (l, o) { l.fin = o.v; l.mine = true; } },
        up: { t: 'קנטיליבר', ph: 'בחר', opts: function (l) {
                // המקומות שבהם הפרופיל רשום מופיעים ראשונים
                var sp = spots(l), a = ups().map(function (p) { return { v: p.id, t: upName(p), d: sp.some(function (o) { return o.p && o.p.path.indexOf(p) >= 0; }) ? 'רשום כאן' : '' }; }), u = { v: 0, t: 'בלי מדף', d: sp.some(function (o) { return !o.p; }) ? 'רשום כאן' : '' };
                return a.filter(function (o) { return o.d; }).concat(u.d ? [u] : [], a.filter(function (o) { return !o.d; }), u.d ? [] : [u]);
            }, text: function (l) { return l.none ? 'בלי מדף' : l.up && X().by[l.up] ? upName(X().by[l.up]) : ''; },
            set: function (l, o) { if (l.up !== o.v || l.none) l.sh = 0; l.none = !o.v; l.up = o.v; if (o.v && !kids(o.v).length) l.sh = o.v; guess(l); } },
        sh: { t: 'מדף', ph: 'בחר', off: function (l) { return l.none || !l.up || !kids(l.up).length; }, opts: function (l) { var sp = spots(l); return kids(l.up).map(function (p) { return { v: p.id, t: p.name, d: sp.some(function (o) { return o.p === p; }) ? 'רשום כאן' : '' }; }); },
            text: function (l) { return !F.sh.off(l) && X().by[l.sh] ? X().by[l.sh].name : ''; }, set: function (l, o) { l.sh = o.v; guess(l); } },
        per: { t: 'ספירה', ph: '', opts: function () { return S.data.periods.map(function (p) { return { v: p.id, t: span(p), d: p.waiting ? fmt(p.waiting) + ' ממתינות' : fmt(p.rows) + ' שורות' }; }); }, text: function () { var p = period(); return p ? span(p) : ''; }, set: function (l, o) { S.day = ''; load(o.v); } },
        day: { t: 'תאריך', ph: '', opts: function () { return [{ v: '', t: 'כל הימים' }].concat(days().map(function (d) { return { v: d, t: day(d) }; })); }, text: function () { return S.day ? day(S.day) : 'כל הימים'; }, set: function (l, o) { S.day = o.v; draw(); } }
    };
    function period() { return S.data.periods.filter(function (p) { return p.id === S.data.periodId; })[0]; }
    function days() { var out = []; S.data.rows.forEach(function (r) { if (out.indexOf(r.date) < 0) out.push(r.date); }); return out.sort().reverse(); }
    // קודם גולמי, אחר כך הגימורים שיש מהם במלאי בפרופיל ובאורך האלה, ואז שאר רשימת הצבעים
    function finOpts(l) {
        var out = [], seen = {}, add = function (v, more) { var t = finish(v); if (seen[t]) return; seen[t] = 1; out.push({ v: t === 'גולמי' ? '' : v, t: t, d: more || '' }); }, b = X().bucket;
        add('');
        if (l.p) Object.keys(b).forEach(function (k) { var z = b[k]; if (z.pid === l.p.id && z.len === l.len && z.state === 'painted' && z.total) add(z.color, 'במלאי'); });
        try { window.KlilColors.list().forEach(function (c) { if (c.group !== 'A00') add(c.name); }); } catch (e) {}
        return out;
    }
    // על המדף הזה רשום הפרופיל רק בגימור אחד: הוא נכתב לבד. גימור שנבחר ביד לא מוחלף
    function guess(l) { if (l.mine) return; l.fin = null; var f = leaf(l); if (!f || !l.p) return; var a = spots(l).filter(function (o) { return f.p ? o.p === f.p : !o.p; }); if (a.length === 1) l.fin = a[0].fin; }
    function goSpot(l, o) { l.none = !o.p; l.sh = o.p ? o.p.id : 0; l.up = o.p ? (o.p.path.length > 2 ? o.p.parentId : o.p.id) : 0; l.fin = o.fin; l.mine = true; }

    // ---------- ציור ----------
    function cell(l, k) { var f = F[k]; return '<label class="fld c-' + k + '"><span>' + f.t + '</span><input type="text" class="klil-listfield" id="ct_' + k + '_' + l.id + '" data-k="' + k + '" data-l="' + l.id + '" placeholder="' + f.ph + '" autocomplete="off"' + (k === 'sh' ? ' inputmode="numeric"' : k === 'per' || k === 'day' ? ' inputmode="none"' : small() && (k === 'len' || k === 'fin') ? ' inputmode="none"' : '') + ' role="combobox" aria-expanded="false"></label>'; }
    function field(id, t, v, more, cls) { return '<label class="fld ' + (cls || '') + '"><span>' + t + '</span><input id="' + id + '" value="' + esc(v || '') + '" autocomplete="off" ' + (more || 'type="text"') + '></label>'; }
    function btn(id, t, act) { return '<button type="button" class="b" ' + (id ? 'id="' + id + '" ' : '') + 'data-act="' + act + '">' + t + '</button>'; }
    function line(id) { return id === 'v' ? S : L.filter(function (l) { return String(l.id) === String(id); })[0]; }
    function newLine() { var l = { id: 1, p: null, len: 0, fin: null, mine: false, up: 0, sh: 0, none: false, q: '', note: '', why: '', row: null }; L = [l]; return l; }
    // הפרופיל נבחר והמקום עוד לא: איפה הוא רשום, בלי כמויות
    function hint(l) {
        if (!l.p || leaf(l)) return '';
        var s = spots(l); return s.length ? 'רשום ב: ' + s.slice(0, 6).map(function (o) { return '<a role="button" tabindex="0" data-act="spot" data-spot="' + (o.p ? o.p.id : 0) + '|' + esc(o.fin) + '">' + esc(spotText(o)) + '</a>' + (l.fin == null ? ' ' + esc(finish(o.fin)) : ''); }).join(', ') + (s.length > 6 ? ' ועוד ' + (s.length - 6) : '') : '';
    }
    function changed(l) { var r = l.row; return !r || l.p.id !== String(r.profileId) || l.len !== num(r.lengthM) || l.fin !== (r.state === 'painted' ? r.color : '') || (l.none ? null : l.sh) !== (r.placeId || null) || num(l.q) !== num(r.counted) || l.note.trim() !== r.note; }
    function barHtml() {
        var c = S.data.current, x = '';
        if (!mgr()) return c ? '<div class="bar"><span>ספירה פתוחה: ' + span(c) + '</span>' + btn('', 'הצג ספירה', 'list') + '</div>' : '';
        if (S.panel === 'lock') x = '<div class="ask"><span>לנעול את הספירה ' + span(c) + '? אחרי הנעילה אי אפשר להוסיף שורות.</span>' + btn('', 'נעל', 'dolock') + btn('', 'ביטול', 'nopanel') + '</div>';
        else if (S.panel === 'extend') x = '<div class="ask">' + field('ctTo', 'עד תאריך', c.to, 'type="date" min="' + (c.from > S.data.today ? c.from : S.data.today) + '"') + btn('ctExt', 'שמור', 'doextend') + btn('', 'ביטול', 'nopanel') + '</div>';
        return '<div class="bar"><span>' + (c ? (c.started ? 'ספירה פתוחה: ' : 'הספירה תתחיל ב-' + day(c.from) + ': ') + span(c) + '. פתח: ' + esc(c.openedBy) : 'אין ספירה פתוחה') + '</span>' +
            (S.data.periods.length ? btn('', 'הצג ספירה', 'list') : '') + (c ? btn('', 'שנה תאריך סיום', 'extend') + btn('', 'נעל ספירה', 'lock') : '') + '</div>' + x;
    }
    function formHtml(l) {
        var e = l.row;
        return (e ? '<div class="bar"><span>עריכת שורה שנספרה ב-' + when(e.at) + ', ספר: ' + esc(e.by) + '</span></div>' : barHtml()) +
            '<div class="ln" id="ctl_1">' + cell(l, 'prof') + cell(l, 'len') + '<label class="fld c-q"><span>מוטות שנספרו</span><input type="number" min="0" step="1" inputmode="numeric" class="ct-q" id="ctQ" value="' + esc(l.q) + '"></label>' + cell(l, 'up') + cell(l, 'sh') + cell(l, 'fin') +
            '<div class="under"><div class="ph" id="ctPic"></div><div class="hint" id="ctHint"></div></div></div>' +
            '<div class="two' + (e ? ' one' : '') + '">' + (e ? '' : field('ctDate', 'תאריך הספירה', S.date, 'type="date" min="' + live().from + '" max="' + S.data.today + '"')) + field('invRef', 'הערה', l.note, 'type="text" maxlength="500"') + '</div>' +
            (e ? '<div class="two one">' + field('ctWhy', 'סיבה לעריכה (חובה)', l.why, 'type="text" maxlength="500"') + '</div>' : '');
    }
    function openHtml() {
        return barHtml() + '<div class="help">מנהל פותח ספירה מתאריך עד תאריך. רק אז אפשר לספור.</div><div class="two dates">' + field('ctFrom', 'מתאריך', S.from, 'type="date" min="' + S.data.today + '"') + field('ctTill', 'עד תאריך', S.till, 'type="date" min="' + S.data.today + '"') + '</div>';
    }
    // ---------- הצג ספירה ----------
    function profOf(r) { return I().profiles().filter(function (p) { return p.id === String(r.profileId); })[0] || { id: String(r.profileId), desc: r.profileDesc, sku: '' }; }
    function where(t) { var a = String(t || '').split(' · '); return a.length > 2 ? [a[1], a.slice(2).join('-')] : a.length === 2 ? [a[1], ''] : [t, '']; }
    function whereText(t) { return where(t).filter(Boolean).join('-'); }
    function finOf(r) { return finish(r.state === 'painted' ? r.color : ''); }
    function shown() { return S.data.rows.filter(function (r) { return !S.day || r.date === S.day; }); }
    function waiting(r) { return !r.approvedAt && !r.later; }
    // מה השתנה בכל עריכה, ומי אישר לפניה
    function past(r) {
        var h = r.history || [], out = [];
        h.forEach(function (x, i) {
            if (x.type === 'approve') { if (h.slice(i + 1).some(function (y) { return y.type === 'edit'; })) out.push('אושר ב-' + when(x.at) + ': ' + fmt(x.counted) + ' מוטות. אישר: ' + x.by + ', ' + x.role); return; }
            var nx = h.slice(i + 1).filter(function (y) { return y.type === 'edit'; })[0], o = x.old, n = nx ? nx.old : r, d = [];
            if (String(o.profileId) !== String(n.profileId)) d.push('פרופיל: היה ' + pname(profOf(o)) + ', עכשיו ' + pname(profOf(n)));
            if (num(o.lengthM) !== num(n.lengthM)) d.push('אורך: היה ' + fmt(o.lengthM) + ' מ׳, עכשיו ' + fmt(n.lengthM) + ' מ׳');
            if (finOf(o) !== finOf(n)) d.push('גימור: היה ' + finOf(o) + ', עכשיו ' + finOf(n));
            if ((o.placeId || 0) !== (n.placeId || 0)) d.push('מקום: היה ' + whereText(o.placeText) + ', עכשיו ' + whereText(n.placeText));
            if (num(o.counted) !== num(n.counted)) d.push('מוטות: היו ' + fmt(o.counted) + ', עכשיו ' + fmt(n.counted));
            if (o.note !== n.note) d.push('הערה: ' + (o.note ? 'הייתה "' + o.note + '"' : 'נוספה'));
            out.push('נערך ב-' + when(x.at) + '. ' + d.join('. ') + '. סיבה: ' + x.reason + '. ערך: ' + x.by);
        });
        return out;
    }
    function left(r) { var b = X().bucket[[String(r.profileId), num(r.lengthM), r.state, r.state === 'painted' ? r.color : ''].join('|')], res = I().reserved(r.profileId, r.lengthM, r.state === 'painted' ? r.color : ''), t = r2((b ? b.total : 0) + num(r.todo)); return waiting(r) && num(r.todo) < 0 && res > t ? 'שמורים להזמנות ' + fmt(res) + ', יישארו ' + fmt(t) : ''; }
    function td(k, t, h, cls) { return '<td data-t="' + t + '" class="k-' + k + (cls || '') + '">' + h + '</td>'; }
    function listHtml() {
        var p = period(), rows = p ? shown() : [], m = mgr(), D = days(), many = p && p.from !== p.to, h = '<div class="bar pick">' + cell(S, 'per') + (D.length > 1 ? cell(S, 'day') : '') + btn('', live() || !m ? 'חזור לספירה' : 'חזור', 'form') + '</div>';
        if (!p) return h + '<div class="help">עוד לא הייתה ספירה.</div>';
        h += '<div class="bar"><span>פתח: ' + esc(p.openedBy) + ', ' + when(p.openedAt) + '. ' + (p.lockedAt ? 'נעל: ' + esc(p.lockedBy) + ', ' + when(p.lockedAt) : p.ended ? 'ננעלה בתום התאריך' : 'פתוחה') + (p.history || []).filter(function (x) { return x.type === 'extend'; }).map(function (x) { return '. תאריך הסיום היה ' + day(x.was) + ', שינה: ' + esc(x.by) + ', ' + when(x.at); }).join('') + '</span></div>';
        if (!rows.length) return h + '<div class="help">אין שורות בספירה הזאת.</div>';
        h += '<table class="tb"><thead><tr>' + ['פרופיל', 'אורך', 'גימור', 'קנטיליבר', 'מדף'].concat(m ? ['רשום', 'נספר', 'הפרש'] : ['נספר'], ['הערה', 'ספר', 'אישור', '']).map(function (t) { return '<th>' + t + '</th>'; }).join('') + '</tr></thead>';
        return h + rows.map(function (r) {
            var pr = profOf(r), w = where(r.placeText), df = r2(num(r.counted) - num(r.seen)), more = left(r), hs = past(r);
            var st = r.approvedAt ? 'אושר, ' + when(r.approvedAt) + '<br>' + esc(r.approvedName) + ', ' + esc(r.approvedRole) : r.later ? 'נספר שוב ב-' + when(r.later) : 'ממתין לאישור' + (m && r2(r.todo) !== df ? '<br>ישתנה: ' + signed(r.todo) : '');
            return '<tbody data-row="' + r.id + '"><tr>' + td('p', 'פרופיל', pic(pr, 'th') + '<span>' + esc(pname(pr)) + '</span>') + td('l', 'אורך', fmt(r.lengthM) + ' מ׳') + td('f', 'גימור', esc(finOf(r))) + td('u', 'קנטיליבר', esc(w[0])) + td('s', 'מדף', esc(w[1])) +
                (m ? td('n', 'רשום', fmt(r.seen)) : '') + td('n', 'נספר', fmt(r.counted)) + (m ? td('n', 'הפרש', signed(df) + (more ? '<br>' + more : '')) : '') + td('t', 'הערה', esc(r.note), r.note ? '' : ' nil') + td('b', 'ספר', esc(r.by) + '<br>' + (many ? 'יום ' + day(r.date) + ', ' : '') + when(r.at).split(' ').pop()) + td('a', 'אישור', st) +
                '<td class="k-x">' + (m || live() ? btn('', 'ערוך', 'edit') : '') + (m && waiting(r) ? btn('', 'אשר', 'ok1') : '') + '</td></tr>' + (hs.length ? '<tr class="hs"><td colspan="12">' + hs.map(esc).join('<br>') + '</td></tr>' : '') + '</tbody>';
        }).join('') + '</table>';
    }
    function draw() {
        var d = box(); if (!d || !d.querySelector('.kcount')) return; shutPop();
        var l = L[0], b = document.getElementById('ctBody'), f = document.getElementById('ctFoot'), v = S.view, wait = v === 'list' && mgr() ? shown().filter(waiting).length : 0; d.querySelector('.kcount').classList.toggle('wide', v === 'list');
        b.innerHTML = v === 'list' ? listHtml() : v === 'open' ? openHtml() : v === 'none' ? barHtml() : formHtml(l);
        f.innerHTML = (v === 'form' ? btn('invSaveBtn', 'שמור', 'save') + (l.row ? btn('', 'ביטול', 'noedit') : '') : v === 'open' ? btn('ctOpen', 'פתח ספירה', 'doopen') :
            wait ? '<div class="sig">' + field('ctName', 'שם מלא של המנהל', S.name, 'type="text" maxlength="80"') + field('ctRole', 'תפקיד', S.role, 'type="text" maxlength="80"') + btn('ctAll', wait > 1 ? 'אשר את כל ' + fmt(wait) + ' השורות' : 'אשר את השורה', 'okall') + '</div>' : '') + '<span id="ctMsg" role="alert"></span>';
        f.classList.toggle('bare', !(v === 'form' || v === 'open' || wait)); paint();
    }
    function lit(id, on) { var b = typeof id === 'string' ? document.getElementById(id) : id; if (!b) return; b.disabled = !on; b.classList.toggle('klil-sr-on', on); b.classList.toggle('klil-sr-off', !on); }
    function signedBy() { return /\S{2,}\s+\S{2,}/.test((S.name || '').trim()) && (S.role || '').trim().length > 1; }
    function paint(keep) {
        var d = box(), l = L[0]; if (!d || !d.querySelector('.kcount')) return;
        d.querySelectorAll('input[data-k]').forEach(function (e) {
            if (keep && e === document.activeElement) return; var f = F[e.dataset.k], x = line(e.dataset.l);
            e.value = f.text(x); e.disabled = !!(f.off && f.off(x)); if (f.off) e.placeholder = e.disabled ? '' : f.ph;
        });
        document.getElementById('ctBody').inert = busy; // בזמן שמירה לא כותבים, כדי שלא יימחק מה שנכתב
        var h = document.getElementById('ctHint'); if (h) { h.innerHTML = hint(l); var ph = document.getElementById('ctPic'), pid = l.p ? l.p.id : ''; if (ph.dataset.p !== pid) { ph.dataset.p = pid; ph.innerHTML = l.p ? pic(l.p, 'big') : ''; } h.parentNode.hidden = !h.innerHTML && !ph.innerHTML; }
        lit('invSaveBtn', !busy && !!l.p && l.q !== '' && (!l.row || changed(l))); lit('ctOpen', !busy && !!S.from && S.till >= S.from); lit('ctExt', !busy && !!S.to && S.data.current && S.to !== S.data.current.to);
        lit('ctAll', !busy && signedBy()); d.querySelectorAll('[data-act="ok1"]').forEach(function (b) { lit(b, !busy && signedBy()); });
    }
    function say(t) { var m = document.getElementById('ctMsg'); if (m) m.textContent = t || ''; }

    // ---------- רשימה קטנה שנפתחת מתחת לתיבה: עד 9 שורות, והשאר בגלילה ----------
    function rowH(k) { return k === 'prof' ? (small() ? 52 : 40) : small() ? 44 : 30; }
    function openPop(e, q) {
        var l = line(e.dataset.l), k = e.dataset.k; if (!l || e.disabled) return;
        if (!pop || pop.e !== e) { shutPop(); pop = { e: e, l: l, k: k, el: document.createElement('div'), i: -1 }; pop.el.className = 'ct-pop'; pop.el.style.setProperty('--r', rowH(k) + 'px'); pop.el.setAttribute('role', 'listbox'); box().appendChild(pop.el); pop.all = F[k].opts(l); e.setAttribute('aria-expanded', 'true'); }
        var w = norm(q).split(/\s+/).filter(Boolean); pop.list = w.length ? pop.all.filter(function (o) { var t = norm(o.t); return w.every(function (x) { return t.indexOf(x) >= 0; }); }) : pop.all; if (w.length) { var z = w.join(' '), rk = function (o) { var t = norm(o.t); return t === z ? 0 : t.indexOf(z) === 0 ? 1 : 2; }; pop.list = pop.list.map(function (o, i) { return [rk(o), i, o]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (a) { return a[2]; }); }
        var cur = F[k].text(l); pop.i = pop.list.findIndex(function (o) { return o.t === cur; }); if (pop.i < 0 && w.length && pop.list.length) pop.i = 0;
        pop.el.innerHTML = pop.list.length ? pop.list.slice(0, 300).map(function (o, i) { return '<div class="o" role="option" data-i="' + i + '">' + (k === 'prof' ? pic(o.o, 'th') : '') + '<span>' + esc(o.t) + '</span>' + (o.d ? '<small>' + esc(o.d) + '</small>' : '') + '</div>'; }).join('') + (pop.list.length > 300 ? '<div class="no">כתוב עוד כדי לצמצם</div>' : '') : '<div class="no">לא נמצא</div>';
        place(); mark();
    }
    function place() {
        if (!pop) return; var r = pop.e.getBoundingClientRect(), h = Math.min(9, Math.max(1, pop.list.length)) * rowH(pop.k) + 2, V = window.visualViewport, under = (V ? V.height + V.offsetTop : window.innerHeight) - r.bottom - 8, over = r.top - 8, up = under < h && over > under, w = Math.min(Math.max(r.width, 150), window.innerWidth - 16);
        h = Math.min(h, up ? over : under); pop.el.style.cssText = '--r:' + rowH(pop.k) + 'px;width:' + w + 'px;max-height:' + h + 'px;left:' + Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8)) + 'px;' + (up ? 'bottom:' + (window.innerHeight - r.top + 2) + 'px' : 'top:' + (r.bottom + 2) + 'px');
    }
    // המקלדת של הטלפון נפתחת או שגוללים: הרשימה נשארת צמודה לתיבה
    function follow() { if (!pop) return; if (!pop.e.isConnected) { shutPop(); return; } var r = pop.e.getBoundingClientRect(); if (r.bottom < 0 || r.top > window.innerHeight) shutPop(); else place(); }
    window.addEventListener('resize', follow); if (window.visualViewport) window.visualViewport.addEventListener('resize', follow);
    function mark() { if (!pop) return; pop.el.querySelectorAll('.o').forEach(function (x, i) { x.classList.toggle('on', i === pop.i); }); var o = pop.el.querySelector('.on'); if (o) { var t = o.offsetTop, el = pop.el, R = o.offsetHeight; if (t < el.scrollTop) el.scrollTop = t; else if (t + R > el.scrollTop + el.clientHeight) el.scrollTop = t + R - el.clientHeight; } }
    function shutPop() { if (!pop) return; var p = pop; pop = null; p.el.remove(); p.e.setAttribute('aria-expanded', 'false'); }
    function pick(i) { if (!pop) return; var o = pop.list[i], p = pop; if (!o) return; shutPop(); F[p.k].set(p.l, o); again = ''; say(''); if (p.k === 'per' || p.k === 'day') return; paint(); try { p.e.setSelectionRange(0, 0); } catch (x) {} next(p.e); }
    function next(e) { var a = Array.prototype.slice.call(document.getElementById('ctl_1').querySelectorAll('input')).filter(function (x) { return !x.disabled; }), n = a.slice(a.indexOf(e) + 1).filter(function (x) { return !x.value; })[0]; if (n) n.focus(); else if (small()) e.blur(); }

    // ---------- פתיחה ----------
    async function open() {
        S = { id: 'v', view: '', panel: '', name: '', role: '', day: '', data: null }; busy = false; again = ''; shutPop(); newLine(); var d = document.createElement('div'); d.id = 'klilInvDialog';
        d.innerHTML = '<div class="dlg kcount"><div class="dlg-h"><span>ספירת מלאי / תיקון</span><button type="button" title="סגור" aria-label="סגור" onclick="KlilInventory._close()">✕</button></div>' +
            '<div class="dlg-b" id="ctBody"></div><div class="dlg-f" id="ctFoot"><span id="ctMsg" role="alert">טוען…</span></div></div>';
        document.body.appendChild(d); wire(d);
        var r = (await Promise.all([I().rpc('klil_stock_count_list', { p_token: I().token() }), fresh()]))[0]; if (box() !== d) return;
        if (!r || !r.ok) { say(r && r.reason === 'not_open' ? 'אין עכשיו ספירה פתוחה. מנהל צריך לפתוח אותה.' : why(r)); return; }
        if (!W()._state.loaded || W()._state.error) { say('המקומות לא נטענו. סגור ונסה שוב.'); return; }
        S.data = r; home();
    }
    async function fresh() { await W().refresh(); for (var i = 0; i < 60 && W()._state.loading; i++) await new Promise(function (r) { setTimeout(r, 100); }); }
    // יש ספירה פתוחה: סופרים. אין: מנהל פותח
    function home() { S.panel = ''; S.date = S.date || S.data.today; S.from = S.from || S.data.today; S.till = S.till || S.data.today; if (!L[0] || L[0].row) newLine(); S.view = live() ? 'form' : S.data.current ? 'none' : 'open'; draw(); if (S.view === 'form' && !small()) focus('ct_prof_1'); }
    function focus(id) { var e = document.getElementById(id); if (e) e.focus(); }
    async function load(id, keep) {
        busy = true; if (!keep) say('טוען…'); var win = box(), r = await I().rpc('klil_stock_count_list', { p_token: I().token(), p_period: id || null }); busy = false; if (box() !== win) return false;
        if (!r || !r.ok) { say(why(r)); paint(true); return false; } S.data = r; if (S.day && days().indexOf(S.day) < 0) S.day = ''; draw(); return true;
    }
    async function period_(p, text) {
        if (busy) return; busy = true; paint(true); var win = box(), r = await I().rpc('klil_stock_count_period', { p_token: I().token(), p: p }); busy = false; if (box() !== win) return;
        if (!r || !r.ok) { paint(true); say(why(r)); return; }
        S.panel = ''; S.view = ''; var q = await I().rpc('klil_stock_count_list', { p_token: I().token() }); if (box() !== win) return; if (q && q.ok) S.data = q; S.date = S.from = S.till = ''; home(); say(text);
    }
    function edit(id) {
        var r = S.data.rows.filter(function (x) { return x.id === id; })[0], l = newLine(), p = r.placeId && X().by[r.placeId]; l.row = r; l.p = profOf(r); l.len = num(r.lengthM); l.fin = r.state === 'painted' ? r.color : ''; l.mine = true; l.q = String(num(r.counted)); l.note = r.note;
        l.none = !r.placeId; if (p) { l.sh = p.id; l.up = p.path.length > 2 ? p.parentId : p.id; } S.view = 'form'; draw(); document.getElementById('ctBody').scrollTop = 0;
    }
    async function approve(rows) {
        if (busy || !rows.length || !signedBy()) return; busy = true; say(''); paint(true); var win = box();
        var r = await I().rpc('klil_stock_count_approve', { p_token: I().token(), p: { name: S.name.trim(), role: S.role.trim(), rows: rows.map(function (x) { return { id: x.id, rev: x.rev }; }) } }); busy = false;
        if (r && r.ok) { if (r.movements.length) I().added(r.movements); await fresh(); } if (box() !== win) return;
        if (!r || !r.ok) { paint(true); say(why(r)); return; }
        var bad = r.bad || [], txt = r.approved ? (r.approved > 1 ? 'אושרו ' + fmt(r.approved) + ' שורות.' : 'השורה אושרה.') + (r.movements.length ? ' המלאי עודכן.' : ' אין הפרש, המלאי לא השתנה.') : '';
        bad.forEach(function (b) { var x = S.data.rows.filter(function (y) { return y.id === b.id; })[0]; txt += (txt ? ' ' : '') + (x ? pname(profOf(x)) + ', ' + whereText(x.placeText) + ': ' : '') + 'לא אושר. ' + (b.reason === 'moved' || b.reason === 'moved_old' ? 'הסחורה זזה מאז הספירה, נשארו רשומים שם ' + fmt(b.have) + '. צריך לספור שוב.' : WHY[b.reason] || I().reason(b.reason)); });
        await load(S.data.periodId, true); say(txt);
    }
    function wire(d) {
        var ready = function () { return !!S.data; }, fld = function (e) { return e.target.closest && e.target.closest('input[data-k]'); };
        // לחיצה על התיבה פותחת. מעבר עם Tab או בחירה בתיבה הקודמת רק מביא אליה
        d.addEventListener('mousedown', function (e) {
            var o = e.target.closest('.ct-pop .o'); if (o) { e.preventDefault(); pick(+o.dataset.i); return; } if (e.target.closest('.ct-pop')) return;
            var f = fld(e); if (f && S.data && !f.disabled) { if (pop && pop.e === f) shutPop(); else { openPop(f, ''); setTimeout(function () { f.select(); }, 0); } } else shutPop();
        });
        d.addEventListener('click', function (e) {
            var b = e.target.closest('[data-act]'), c = S.data && S.data.current; if (!b || b.disabled) return; var a = b.dataset.act, row = b.closest('tbody[data-row]');
            if (a === 'spot') { var t = b.dataset.spot.split('|'); goSpot(L[0], { p: +t[0] ? X().by[t[0]] : null, fin: t.slice(1).join('|') }); again = ''; paint(); if (!L[0].q) focus('ctQ'); }
            else if (a === 'save') save();
            else if (a === 'list') { S.panel = ''; S.view = 'list'; S.day = ''; load(c ? c.id : null); }
            else if (a === 'form') home();
            else if (a === 'noedit') { S.view = 'list'; newLine(); draw(); }
            else if (a === 'edit') edit(+row.dataset.row);
            else if (a === 'ok1') approve(S.data.rows.filter(function (r) { return r.id === +row.dataset.row; }));
            else if (a === 'okall') approve(shown().filter(waiting));
            else if (a === 'lock' || a === 'extend') { S.panel = a; S.to = c.to; draw(); }
            else if (a === 'nopanel') { S.panel = ''; draw(); }
            else if (a === 'dolock') period_({ action: 'lock', id: c.id }, 'הספירה ' + span(c) + ' ננעלה.');
            else if (a === 'doextend') period_({ action: 'extend', id: c.id, to: S.to }, 'תאריך הסיום השתנה ל-' + day(S.to) + '.');
            else if (a === 'doopen') period_({ action: 'open', from: S.from, to: S.till }, 'הספירה נפתחה.');
        });
        var MAP = { ctDate: 'date', ctFrom: 'from', ctTill: 'till', ctTo: 'to', ctName: 'name', ctRole: 'role' }, LM = { ctQ: 'q', invRef: 'note', ctWhy: 'why' };
        d.addEventListener('input', function (e) {
            again = ''; say(''); var f = fld(e), id = e.target.id; if (f) { if (ready()) openPop(f, f.value); return; }
            if (MAP[id]) { S[MAP[id]] = e.target.value; if (id === 'ctFrom' && S.till < S.from) { S.till = S.from; document.getElementById('ctTill').value = S.till; } } else if (LM[id]) L[0][LM[id]] = id === 'ctQ' ? e.target.value.trim() : e.target.value; paint(true);
        });
        d.addEventListener('focusout', function (e) { var f = fld(e); if (!f || !ready()) return; setTimeout(function () { if (document.activeElement === f) return; if (pop && pop.e === f) shutPop(); var l = line(f.dataset.l), k = F[f.dataset.k]; if (!l) return; if (!f.disabled && f.value && f.value !== k.text(l)) { var v = norm(f.value), a = k.opts(l).filter(function (o) { return norm(o.t) === v || norm(o.o && o.o.sku) === v; }); if (a.length === 1) { k.set(l, a[0]); paint(true); } } f.value = k.text(l); }, 0); });
        d.addEventListener('keydown', function (e) {
            if (e.target.dataset && e.target.dataset.spot != null && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.target.click(); return; }
            if (e.target.classList.contains('ct-q') && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); return; }
            var f = fld(e); if (!f || !ready()) return;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!pop || pop.e !== f) { openPop(f, ''); return; } pop.i = Math.max(0, Math.min(pop.list.length - 1, pop.i + (e.key === 'ArrowDown' ? 1 : -1))); mark(); }
            else if (e.key === 'Enter' && pop && pop.e === f) { e.preventDefault(); if (pop.i >= 0) pick(pop.i); }
            else if (e.key === 'Escape' && pop) { e.preventDefault(); e.stopPropagation(); shutPop(); f.value = F[f.dataset.k].text(line(f.dataset.l)); }
        });
        d.addEventListener('wheel', function (e) { if (e.target.classList.contains('ct-q') && e.target === document.activeElement) e.target.blur(); }, { passive: true });
        d.querySelector('.dlg-b').addEventListener('scroll', follow);
    }
    var WHY = { not_found: 'השורה לא נמצאה.', place_not_found: 'המקום הזה כבר לא קיים. בחר מקום אחר.', pick_inner_place: 'צריך לבחור מדף.', profile_not_found: 'הפרופיל לא נמצא.', not_open: 'אין עכשיו ספירה פתוחה.', already_open: 'כבר יש ספירה פתוחה.', not_manager: 'רק מנהל יכול לעשות את זה.', bad_date: 'התאריך לא מתאים.', bad_input: 'אחד הפרטים לא תקין.',
        reason_required: 'כתוב סיבה לעריכה.', no_change: 'לא השתנה כלום.', name_required: 'כתוב שם פרטי ושם משפחה.', role_required: 'כתוב תפקיד.', changed: 'השורה השתנתה בינתיים. בדוק אותה שוב.', counted_again: 'נספר שוב אחר כך.', stock_short: 'במלאי הכללי רשום פחות ממה שרשום על המדפים. צריך לתקן קודם את רישום המדף.', 'no-sql': 'השרת עוד לא מוכן לספירה. לא נרשם כלום.' };
    function offline(r) { return !r || r.reason === 'no-client' || /fetch|network|load failed|timeout|abort/i.test(r.reason || ''); }
    function why(r) { return offline(r) ? 'אין קליטה. נסה שוב.' : WHY[r.reason] || I().reason(r.reason); }
    async function save() {
        if (busy) return; var l = L[0], f = leaf(l), bad = '';
        if (!l.p) bad = 'בחר פרופיל.'; else if (!l.len) bad = 'בחר אורך.'; else if (!/^\d+$/.test(l.q)) bad = 'כתוב כמה מוטות ספרת.'; else if (!f) bad = l.up ? 'בחר מדף.' : 'בחר קנטיליבר ומדף.'; else if (l.fin == null) bad = 'בחר גימור.'; else if (l.row && l.why.trim().length < 2) bad = 'כתוב סיבה לעריכה.';
        if (bad) { say(bad); return; }
        var p = { profileId: l.p.id, profileDesc: l.p.desc, lengthM: l.len, state: l.fin ? 'painted' : 'raw', color: l.fin, placeId: f.p ? f.p.id : null, counted: num(l.q), note: l.note.trim() };
        if (l.row) { p.id = l.row.id; p.rev = l.row.rev; p.reason = l.why.trim(); } else p.date = S.date;
        // אותה שורה שנשלחת שוב כי לא הייתה קליטה נושאת אותו מספר, והשרת לא רושם אותה פעמיים
        var key = JSON.stringify(p); if (req.key !== key) req = { key: key, id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12) }; p.requestId = req.id; if (again === key) p.again = true;
        busy = true; say('שומר…'); paint(true); var win = box(), r = await I().rpc('klil_stock_count_save', { p_token: I().token(), p: p }); busy = false; if (box() !== win) return;
        if (r && r.ok) {
            req = { key: '', id: '' }; again = ''; var txt = pname(l.p) + ', ' + spotText(f) + ', ' + fmt(l.q) + ' מוטות';
            if (l.row) { newLine(); S.view = 'list'; if (await load(S.data.periodId, true)) say('השינוי נשמר: ' + txt + (r.row.approvedAt ? '.' : '. ממתין לאישור מנהל.')); return; }
            // "ברגע שהוא שומר, אז השורה מתרוקנת"
            newLine(); draw(); document.getElementById('ctBody').scrollTop = 0; focus('ct_prof_1'); say('נשמר: ' + txt + '.'); return;
        }
        paint(true);
        if (r && r.reason === 'again') { again = key; say('כבר נספר שם: ' + fmt(r.counted) + ' מוטות, ' + r.by + ', ' + when(r.at) + '. לחץ שוב על "שמור" כדי שהספירה הזאת תחליף אותה.'); return; }
        say(offline(r) ? 'לא נשמר, אין קליטה. השורה נשארת כאן, נסה שוב.' : 'לא נשמר. ' + why(r));
    }

    var s = document.createElement('style'), C = '#klilInvDialog .kcount';
    s.textContent = [
        C + '{max-width:1020px}' + C + '.wide{max-width:1280px}' + C + ' .ln{display:grid;grid-template-columns:minmax(0,3.1fr) minmax(110px,1.1fr) minmax(0,1.2fr) minmax(130px,1.2fr) minmax(110px,1.1fr) minmax(0,2fr);gap:8px;align-items:end;border:0;margin:0 0 10px;padding:0}' + C + ' .two{display:grid;grid-template-columns:180px minmax(0,1fr);gap:8px;margin:0 0 10px}' + C + ' .two.one{grid-template-columns:minmax(0,1fr)}' + C + ' .two.dates{grid-template-columns:180px 180px}',
        C + ' .fld{display:block;min-width:0;margin:0}' + C + ' .fld>span{display:block;font-size:0.82rem;line-height:1.3;margin-bottom:3px;color:#475569}',
        C + ' .fld input{display:block;width:100%;min-width:0;height:36px;box-sizing:border-box;margin:0;padding:0 8px;border:1px solid #94a3b8;border-radius:7px;font-size:0.9rem;font-family:inherit;color:#0f172a;background-color:#fff;text-overflow:ellipsis}' + C + ' .fld input:disabled{background-color:#f1f5f9;opacity:1}' + C + ' .ct-q{appearance:textfield;-moz-appearance:textfield}' + C + ' .ct-q::-webkit-inner-spin-button,' + C + ' .ct-q::-webkit-outer-spin-button{appearance:none;-webkit-appearance:none;margin:0}',
        C + ' .under{grid-column:1 / -1;display:flex;align-items:center;gap:12px}' + C + ' .under[hidden]{display:none}' + C + ' .hint{flex:1;font-size:0.86rem;line-height:1.5;color:#334155;min-height:0}' + C + ' .hint a{color:#174a8b;text-decoration:underline;cursor:pointer}' + C + ' .ph:empty{display:none}' + C + ' .big{display:block;width:150px;height:84px;object-fit:contain;background:#fff}',
        C + ' .bar,' + C + ' .ask{display:flex;align-items:flex-end;flex-wrap:wrap;gap:8px;margin:0 0 12px;font-size:0.9rem;line-height:1.4;color:#0f172a}' + C + ' .bar>span,' + C + ' .ask>span{flex:1 1 240px;align-self:center}' + C + ' .ask{border:1px solid #cbd5e1;border-radius:8px;padding:10px}' + C + ' .ask .fld{width:210px}' + C + ' .pick .fld{width:270px}' + C + ' .pick .b{margin-inline-start:auto}',
        C + ' .b{border:1px solid #cbd5e1;background:#fff;border-radius:8px;height:36px;padding:0 12px;font-size:0.88rem;font-weight:400;color:#0f172a;font-family:inherit;white-space:nowrap}' + C + ' .b.klil-sr-on{font-weight:bold}' + C + ' .dlg-f{align-items:center}' + C + ' .dlg-f.bare:has(#ctMsg:empty){display:none}' + C + ' #ctMsg{flex:1 1 200px;font-size:0.9rem;line-height:1.4;color:#0f172a}' + C + ' .sig{display:flex;align-items:flex-end;gap:8px;flex-wrap:wrap}' + C + ' .sig .fld{width:210px}',
        C + ' .tb{width:100%;border-collapse:collapse;font-size:0.86rem;color:#0f172a}' + C + ' .tb th{position:sticky;top:-14px;z-index:2;background:#f1f5f9;text-align:start;font-weight:bold;padding:8px 6px;white-space:nowrap}' + C + ' .tb td{padding:6px;vertical-align:middle;text-align:start;line-height:1.35}' + C + ' .tb tbody{border-bottom:1px solid #e2e8f0}' + C + ' .tb .k-p{min-width:150px}' + C + ' .tb .k-p .th{display:inline-block;vertical-align:middle;margin-inline-end:8px}' + C + ' .tb .k-l{white-space:nowrap}' + C + ' .tb .k-x{white-space:nowrap}' + C + ' .tb .k-x .b{height:32px;padding:0 10px;margin-inline-end:6px}' + C + ' .tb .k-t{overflow-wrap:anywhere}' + C + ' .tb .hs td{padding:0 6px 8px;color:#475569}',
        '#klilInvDialog .kcount .th,#klilInvDialog .ct-pop .th{width:34px;height:34px;object-fit:contain;background:#fff;flex:none}#klilInvDialog .kcount img.raw,#klilInvDialog .ct-pop img.raw{visibility:hidden}',
        '#klilInvDialog .ct-pop{position:fixed;z-index:5;overflow-y:auto;overscroll-behavior:contain;background:#fff;border:1px solid #94a3b8;border-radius:8px;box-shadow:0 8px 24px rgba(15,23,42,.2);box-sizing:border-box}#klilInvDialog .ct-pop .o,#klilInvDialog .ct-pop .no{min-height:var(--r,30px);box-sizing:border-box;padding:4px 8px;display:flex;align-items:center;gap:8px;font-size:0.88rem;line-height:1.2;color:#0f172a;cursor:pointer}#klilInvDialog .ct-pop .o span{flex:1;min-width:0}#klilInvDialog .ct-pop .no{cursor:default;color:#64748b}#klilInvDialog .ct-pop small{font-size:0.78rem;color:#64748b;white-space:nowrap}#klilInvDialog .ct-pop .o:hover,#klilInvDialog .ct-pop .o.on{background:#dfe9f6}',
        '@media (min-width:761px) and (max-width:940px){' + C + ' .ln{grid-template-columns:repeat(4,minmax(0,1fr))}' + C + ' .c-prof,' + C + ' .c-fin{grid-column:span 2}}',
        // מסך צר: כל שורה היא כרטיס, הכותרת ליד הערך
        '@media (max-width:1000px){' + C + ' .tb,' + C + ' .tb tbody,' + C + ' .tb tr,' + C + ' .tb td{display:block}' + C + ' .tb thead{display:none}' + C + ' .tb tbody{border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;margin:0 0 10px}' + C + ' .tb tr:not(.hs){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:12px}' + C + ' .tb td{display:flex;gap:8px;padding:3px 0;min-width:0}' + C + ' .tb td[data-t]:before{content:attr(data-t);flex:0 0 72px;color:#475569}' + C + ' .tb .k-p,' + C + ' .tb .k-f,' + C + ' .tb .k-t,' + C + ' .tb .k-b,' + C + ' .tb .k-a,' + C + ' .tb .k-x{grid-column:1 / -1}' + C + ' .tb .k-p,' + C + ' .tb .k-f{order:-3}' + C + ' .tb .k-u,' + C + ' .tb .k-s{order:-2}' + C + ' .tb .k-l{order:-1}' + C + ' .tb .k-p{align-items:center;padding-bottom:6px}' + C + ' .tb .k-p:before{display:none}' + C + ' .tb .k-p span{font-weight:bold;font-size:1rem}' + C + ' .tb .nil,' + C + ' .tb .k-x:empty{display:none}' + C + ' .tb .k-x{padding-top:8px}' + C + ' .tb .hs td{padding:6px 0 0}}',
        '@media (max-width:760px){#klilInvDialog:has(.kcount){padding:0;align-items:stretch}' + C + ',' + C + '.wide{max-width:none;max-height:none;height:100%;border-radius:0}' + C + ' .dlg-b{flex:1}' + C + ' .dlg-h{border-radius:0}' + C + ' .dlg-h button{width:44px;height:44px;margin:-8px 0 -8px -10px}' + C + ' .ln{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:12px}' + C + ' .c-prof,' + C + ' .ln .c-fin{grid-column:1 / -1}' + C + ' .ln>*{order:3}' + C + ' .ln .c-prof{order:1}' + C + ' .ln .under{order:2}' + C + ' .two,' + C + ' .two.dates{grid-template-columns:minmax(0,1fr);gap:12px;margin-bottom:12px}' + C + ' .bar .b{flex:1 1 auto;padding:0 10px}' + C + ' .fld>span{font-size:0.92rem}' + C + ' .fld input{height:46px;font-size:16px}' + C + ' .b,' + C + ' .tb .k-x .b{height:44px;font-size:1rem;padding:0 16px}' + C + ' .hint{font-size:1rem;line-height:1.9}' + C + ' .bar,' + C + ' .ask,' + C + ' .tb,' + C + ' #ctMsg,' + C + ' .help{font-size:1rem}' + C + ' .bar>span,' + C + ' .ask>span{flex-basis:100%}' + C + ' .ask .fld,' + C + ' .pick .fld,' + C + ' .sig{width:100%}' + C + ' .sig .fld{flex:1 1 130px;width:auto}' + C + ' .sig .b{flex:1 1 100%}' + C + ' .pick .b{margin:0}#klilInvDialog .kcount .th{width:56px;height:56px}' + C + ' #ctMsg:not(:empty){flex-basis:100%}#klilInvDialog .ct-pop .o,#klilInvDialog .ct-pop .no{font-size:1rem}#klilInvDialog .ct-pop small{font-size:0.86rem}#klilInvDialog .ct-pop .th{width:44px;height:44px}}'
    ].join('\n');
    document.head.appendChild(s);
    window.KlilCount = { open: open, _lines: function () { return L; }, _view: function () { return S; }, _cut: trim };
})(window, document);
