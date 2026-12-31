/*
 * klil-ship.js - מסך "משלוחים" (31.12, יורם: "מה שאמור להופיע במשלוחים זה רק אם הוא מוכן להספקה").
 * ----------------------------------------------------------------------
 * - רשימה של הזמנות בסטטוס "מוכן לאספקה" בלבד, מהחדשה לישנה.
 * - לחיצה על שורה פותחת את חלון היציאה הקיים (KlilPurchase.ship). סגירה מחזירה לרשימה.
 * - קריאה בלבד: המסך עצמו לא משנה סטטוס, מלאי או הזמנה.
 * - אספקה חלקית לפני שהכול מוכן נשארת בתוך ההזמנה.
 * - הזמנה שהגיע רק חלק ממנה לא מופיעה כאן, ובמסכי המנהל היא רשומה "הגיע חלקית, 26 מתוך 40" (או "סופק חלקית" אם חלק כבר יצא).
 *   מחושב מהמלאי ומהיציאות (klil_orders_partial, קריאה בלבד). הסטטוס של ההזמנה לא משתנה.
 */
(function (window, document) {
    'use strict';
    if (window.KlilShip) return;
    var READY = 'מוכן לאספקה', st = { q: '' }, last = '', shipping = false, part = {}, partSig = '', partAt = 0, partStamp = '', partBusy = false;

    function root() { return document.getElementById('mgrTabShip'); }
    function shown() { var r = root(); return !!(r && r.style.display !== 'none' && r.offsetParent); }
    function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
    function fmt(v, d) { return num(v).toLocaleString('he-IL', { maximumFractionDigits: d || 0 }); }
    function orders() { return typeof ordersRepository !== 'undefined' && Array.isArray(ordersRepository) ? ordersRepository : []; }
    function customer(o) { return o.businessName || o.clientLabel || o.customerUsername || ''; }

    function ready() {
        return orders().filter(function (o) {
            return o && o.orderNumber && !o.deleted && !o.deletedAt && String(o.status || '').trim() === READY && !partial(o);
        }).map(function (o) {
            var u = 0, kg = 0;
            (o.items || []).forEach(function (it) { u += num(it.qty); kg += num(it.weight); });
            var d = typeof klilOrderHeadDate === 'function' ? klilOrderHeadDate(o) : null;
            return { no: o.orderNumber, who: customer(o), to: o.deliveryLocation || '', units: u, kg: kg,
                date: d ? String(d.text).replace(/^[^\d]+/, '') : '', late: !!(d && d.late) };
        }).sort(function (a, b) { return num(String(b.no).replace(/\D/g, '')) - num(String(a.no).replace(/\D/g, '')); });
    }

    // ---------- הגיע חלקית / סופק חלקית ----------
    function partial(o) {
        var p = o && part[o.orderNumber];
        if (!p || ['בטיפול', 'נשלח לצבע', READY].indexOf(String(o.status || '').trim()) < 0) return null;
        var out = num(p.shipped) > 0;
        return { text: (out ? 'סופק חלקית, ' : 'הגיע חלקית, ') + fmt(out ? p.shipped : p.arrived) + ' מתוך ' + fmt(p.qty), qty: num(p.qty), arrived: num(p.arrived), shipped: num(p.shipped) };
    }
    function token() { try { return window.sessionStorage.getItem('klil_auth_admin_token_v1') || window.localStorage.getItem('klil_auth_admin_token_v1') || ''; } catch (e) { return ''; } }
    function client() { return window.supabaseClient || (typeof supabaseClient !== 'undefined' ? supabaseClient : null); }
    function adminOpen() { var o = document.getElementById('profileManagerOverlay'); return !!(o && token() && window.getComputedStyle(o).display !== 'none'); }
    // נטען כשמרכז הניהול פתוח: כשמשהו השתנה בהזמנות, בצבע או ברכש (החתימה של klil-live.js), ולכל היותר פעם בדקה
    async function loadPart(force) {
        if (partBusy || document.hidden || !adminOpen()) return;
        var L = window.KlilLive && window.KlilLive._state && window.KlilLive._state().last, sg = L ? [L.orders, L.paint, L.pos].join('~') : '';
        if (!force && sg === partStamp && Date.now() - partAt < 60000) return;
        var c = client(); if (!c) return;
        partBusy = true; partStamp = sg; partAt = Date.now();
        try {
            var r = (await c.rpc('klil_orders_partial', { p_token: token() })).data;
            if (!r || !r.ok || !Array.isArray(r.rows)) return;
            var s = JSON.stringify(r.rows); if (s === partSig) return;
            partSig = s; part = {}; r.rows.forEach(function (x) { part[x.order] = x; });
            draw();
            var a = document.activeElement, l = document.getElementById('adminOrdersListContainer');
            if (l && l.offsetParent && !(a && l.contains(a) && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) && typeof renderAdminOrdersRepository === 'function') renderAdminOrdersRepository();
        } catch (e) {} finally { partBusy = false; }
    }

    function css() {
        if (document.getElementById('klilShipCss')) return;
        var s = document.createElement('style'); s.id = 'klilShipCss';
        s.textContent = [
            '#mgrTabShip{direction:rtl;flex:1 1 0%;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:0 12px 12px;box-sizing:border-box;background:#fff}',
            '#mgrTabShip .ks-bar{position:sticky;top:0;z-index:6;display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#fff;padding:6px 0;margin-bottom:6px}',
            '#mgrTabShip .ks-bar input{flex:0 1 280px;min-width:0;height:36px;box-sizing:border-box;padding:6px 8px;border:1px solid #94a3b8;border-radius:7px;font-size:0.9rem;font-family:inherit}',
            '#mgrTabShip .ks-bar button{height:36px;border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:7px 12px;font-size:0.88rem;cursor:pointer;color:#0f172a;font-family:inherit}',
            '#mgrTabShip .ks-bar button[hidden]{display:none}',
            '#mgrTabShip table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:0.9rem;background:#fff}',
            '#mgrTabShip th{background:#002060;color:#fff;padding:8px;text-align:right}',
            '#mgrTabShip td{padding:9px 8px;border-bottom:1px solid #eef2f7;vertical-align:middle;text-align:right;overflow-wrap:anywhere;font-weight:normal}',
            '#mgrTabShip tbody tr{cursor:pointer}',
            '#mgrTabShip tbody tr:focus-visible{outline:2px solid #002060;outline-offset:-2px}',
            '#mgrTabShip td.late{color:#dc2626}',
            '#mgrTabShip .empty{padding:18px;text-align:center;color:#64748b}'
        ].join('\n');
        document.head.appendChild(s);
    }
    var COLS = [['הזמנה', 12], ['לקוח', 26], ['מקום אספקה', 24], ['מוטות בהזמנה', 12], ['משקל (ק״ג)', 11], ['בטיפול מתאריך', 15]];

    function listHtml() {
        var all = ready(), q = st.q.trim().toLowerCase();
        var rows = q ? all.filter(function (r) { return [r.no, r.who, r.to].join(' ').toLowerCase().indexOf(q) >= 0; }) : all;
        if (!all.length) return '<div class="empty">אין הזמנות שמוכנות לאספקה.</div>';
        if (!rows.length) return '<div class="empty">לא נמצאה הזמנה מתאימה בין אלה שמוכנות לאספקה.</div>';
        return '<div class="kfit"><table><colgroup>' + COLS.map(function (c) { return '<col style="width:' + c[1] + '%">'; }).join('') + '</colgroup><thead><tr>' +
            COLS.map(function (c) { return '<th>' + c[0] + '</th>'; }).join('') + '</tr></thead><tbody>' +
            rows.map(function (r) {
                return '<tr tabindex="0" data-no="' + esc(r.no) + '"><td>' + esc(r.no) + '</td><td>' + esc(r.who) + '</td><td>' + esc(r.to) + '</td><td>' + fmt(r.units) + '</td><td>' + fmt(r.kg, 1) + '</td><td' + (r.late ? ' class="late"' : '') + '>' + esc(r.date) + '</td></tr>';
            }).join('') + '</tbody></table></div>';
    }
    function draw(force) {
        var r = root(); if (!r) return;
        if (!r.querySelector('.ks-list')) {
            r.innerHTML = '<div class="ks-bar klil-stk-own"><input type="text" id="ksSearch" placeholder="חיפוש: הזמנה, לקוח, מקום" autocomplete="off"><button type="button" id="ksClear" hidden>נקה</button></div><div class="ks-list"></div>';
            r.querySelector('#ksSearch').addEventListener('input', function () { st.q = this.value; draw(); });
            r.querySelector('#ksClear').addEventListener('click', function () { st.q = ''; draw(); r.querySelector('#ksSearch').focus(); });
            var list = r.querySelector('.ks-list');
            list.addEventListener('click', function (e) { var t = e.target.closest('tr[data-no]'); if (t) open(t.getAttribute('data-no')); });
            list.addEventListener('keydown', function (e) { var t = e.key === 'Enter' && e.target.closest('tr[data-no]'); if (t) open(t.getAttribute('data-no')); });
            force = true;
        }
        var i = r.querySelector('#ksSearch'); if (i.value !== st.q) i.value = st.q;
        r.querySelector('#ksClear').hidden = !st.q;
        var h = listHtml();
        if (force || h !== last) { last = h; r.querySelector('.ks-list').innerHTML = h; }
    }
    var opening = false;
    async function open(no) {
        if (opening || !window.KlilPurchase || typeof window.KlilPurchase.ship !== 'function') return;
        opening = true; // לחיצה כפולה לא פותחת פעמיים
        try { await window.KlilPurchase.ship(no); } finally { opening = false; }
    }
    // הרשימה מתעדכנת לבד: כשהזמנה הופכת למוכנה, וכשהיציאה נרשמה והיא כבר לא כאן
    setInterval(function () {
        loadPart();
        if (!shown()) return;
        var d = window.KlilPurchase && window.KlilPurchase._state && window.KlilPurchase._state.dlg, now = !!(d && d.kind === 'ship');
        if (shipping && !now) { loadPart(true); try { window.KlilSync && window.KlilSync.pullOrders && window.KlilSync.pullOrders(); } catch (e) {} }
        shipping = now;
        draw();
    }, 1000);

    // ---------- הלשונית ----------
    function ensure() {
        var bar = document.querySelector('#profileManagerOverlay .mgr-tabs'), body = document.querySelector('#profileManagerOverlay .mgr-modal-body');
        if (!bar || !body) return false;
        css();
        if (!document.getElementById('mgrTabShipBtn')) {
            var b = document.createElement('button'); b.type = 'button'; b.id = 'mgrTabShipBtn'; b.className = 'mgr-tab-btn'; b.textContent = 'משלוחים';
            b.onclick = function () { window.switchMgrTab('ship'); }; bar.appendChild(b);
        }
        if (!root()) { var d = document.createElement('div'); d.id = 'mgrTabShip'; d.style.display = 'none'; body.appendChild(d); }
        return true;
    }
    function show() {
        if (!ensure()) return;
        Array.prototype.forEach.call(document.querySelector('#profileManagerOverlay .mgr-modal-body').children, function (c) { if (c.id !== 'mgrTabShip') c.style.display = 'none'; });
        document.querySelectorAll('#profileManagerOverlay .mgr-tab-btn').forEach(function (b) { b.classList.remove('active'); });
        document.querySelectorAll('.active-header-tab').forEach(function (b) { b.classList.remove('active-header-tab'); });
        document.body.classList.remove('admin-chat-tab-open');
        document.getElementById('mgrTabShipBtn').classList.add('active');
        root().style.display = 'block';
        draw(true);
    }
    function wrap() {
        var orig = window.switchMgrTab;
        if (typeof orig !== 'function' || orig.__klilShip) return;
        var w = function (tab) {
            if (tab === 'ship') { show(); return; }
            var el = root(); if (el) el.style.display = 'none';
            var b = document.getElementById('mgrTabShipBtn'); if (b) b.classList.remove('active');
            var r = orig.apply(this, arguments); ensure(); return r;
        };
        Object.keys(orig).forEach(function (k) { if (!(k in w)) w[k] = orig[k]; });
        w.__klilShip = true; window.switchMgrTab = w;
    }
    // כניסה מהתפריט: הרשימה המלאה מההתחלה
    function menu() { st.q = ''; draw(true); var r = root(); if (r) r.scrollTop = 0; }
    window.KlilShip = { menu: menu, open: open, partial: partial, _load: loadPart, _ready: ready, _state: st };
    function boot() { wrap(); ensure(); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
    var tries = 0, t = setInterval(function () { wrap(); if (ensure() || ++tries > 40) clearInterval(t); }, 500);
})(window, document);
