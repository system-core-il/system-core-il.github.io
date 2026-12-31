// 31.12.2026 (יורם): אישור לקוח בהזמנה. לקוחות ששולחים אישור הזמנה מתוך המערכת שלהם:
// קובץ האישור נשמר בהזמנה, ולידו מספר ההזמנה שלהם (הזמנתכם) ושם הפרויקט. שניהם מודפסים גם באישור ההזמנה.
// שם הפרויקט הוא השדה הקיים של ההזמנה (שייך ללקוח / פרויקט), כדי שלא יהיו שני שדות לאותו דבר.
// רק מנהל מחובר רואה, מצרף, פותח ומסיר. הקובץ נשמר בבסיס הנתונים, לא בתיקייה ציבורית.
(function () {
    'use strict';
    var TOKEN_ADMIN = 'klil_auth_admin_token_v1';
    var MAX = 5 * 1048576;
    var st = { refs: {}, files: {}, loaded: false, loading: null, busy: {} };
    window.klilOrderRefs = st;

    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function toast(msg, type) { try { if (typeof showToast === 'function') showToast(msg, type || 'info'); } catch (e) {} }
    function token() {
        try { var v = window.sessionStorage.getItem(TOKEN_ADMIN); if (v) return v; } catch (e) {}
        try { var w = window.localStorage.getItem(TOKEN_ADMIN); if (w) return w; } catch (e) {}
        return '';
    }
    async function rpc(name, args) {
        var c = window.supabaseClient;
        if (!c || typeof c.rpc !== 'function') return { ok: false, reason: 'no-client' };
        try {
            var r = await c.rpc(name, args);
            if (r.error) return { ok: false, reason: r.error.message || 'error' };
            return r.data || { ok: false, reason: 'empty' };
        } catch (e) { return { ok: false, reason: String(e && e.message || e) }; }
    }
    function why(r) { return (r && (r.detail || r.reason)) || 'שגיאה'; }
    function isAdmin() { try { return typeof isAdminAuthenticated !== 'undefined' && !!isAdminAuthenticated; } catch (e) { return false; } }
    function orderOf(no) {
        try { return (typeof ordersRepository !== 'undefined' ? ordersRepository : []).find(function (o) { return o.orderNumber === no; }) || null; } catch (e) { return null; }
    }
    function projectOf(o) { var p = String(o && o.clientLabel || '').trim(); return p === 'לא צוין' ? '' : p; }
    function sizeText(n) { n = Number(n) || 0; return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
    function redraw() {
        try { if (typeof renderAdminOrdersRepository === 'function') renderAdminOrdersRepository(); } catch (e) {}
    }

    async function load(force) {
        if (!isAdmin() || !token()) return;
        if (st.loading) return st.loading;
        if (st.loaded && !force) return;
        st.loading = (async function () {
            var r = await rpc('klil_order_approvals', { p_token: token() });
            if (r && r.ok) { st.refs = r.refs || {}; st.files = r.files || {}; st.loaded = true; redraw(); }
        })();
        try { await st.loading; } finally { st.loading = null; }
    }

    // השורה בכרטיס ההזמנה, מתחת לשורת תאריך האספקה והערת הספק
    function stripHtml(o) {
        if (!o || !isAdmin()) return '';
        if (!st.loaded) { load(); }
        var no = esc(o.orderNumber), f = st.files[o.orderNumber], po = st.refs[o.orderNumber] || '', busy = st.busy[o.orderNumber];
        var lab = 'font-size:0.84rem; font-weight:bold; color:#002060; white-space:nowrap;';
        var inp = 'padding:5px 8px; border:1px solid #002060; border-radius:6px; font-size:0.84rem; min-width:0; flex:1;';
        var btn = 'padding:5px 12px; font-size:0.84rem; white-space:nowrap; background:#ffffff; color:#002060; border:1.5px solid #002060;';
        var file = f
            ? '<span style="font-size:0.84rem; color:#0f172a; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:220px;" title="' + esc(f.name) + '">' + esc(f.name) + ' (' + sizeText(f.size) + ')</span>' +
              '<button type="button" class="btn-mgr-edit" style="' + btn + '" onclick="KlilOrderApproval.open(\'' + no + '\')">פתח</button>' +
              '<button type="button" class="btn-mgr-edit" style="' + btn + '" onclick="KlilOrderApproval.pick(\'' + no + '\')">החלף</button>' +
              '<button type="button" class="btn-mgr-del" style="padding:5px 12px; font-size:0.84rem;" onclick="KlilOrderApproval.remove(\'' + no + '\')">הסר</button>'
            : '<button type="button" class="btn-mgr-edit" style="' + btn + '" onclick="KlilOrderApproval.pick(\'' + no + '\')">' + (busy ? 'שומר...' : 'צרף קובץ') + '</button>';
        return '<div class="kord-approval" data-order="' + no + '" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:8px 14px; align-items:center; margin-top:8px; background:#f8fafc; padding:8px 12px; border-radius:8px; border:1px solid #e2e8f0;">' +
            '<div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; min-width:0;"><label style="' + lab + '">אישור הלקוח:</label>' + file + '</div>' +
            '<div style="display:flex; align-items:center; gap:6px; min-width:0;"><label style="' + lab + '">הזמנתכם:</label><input type="text" maxlength="60" value="' + esc(po) + '" placeholder="מספר ההזמנה אצל הלקוח" onchange="KlilOrderApproval.setPo(\'' + no + '\', this.value)" style="' + inp + '"></div>' +
            '<div style="display:flex; align-items:center; gap:6px; min-width:0;"><label style="' + lab + '">שם פרויקט:</label><input type="text" maxlength="120" value="' + esc(projectOf(o)) + '" placeholder="שם הפרויקט אצל הלקוח" onchange="KlilOrderApproval.setProject(\'' + no + '\', this.value)" style="' + inp + '"></div>' +
            '</div>';
    }

    function pick(no) {
        if (!isAdmin() || st.busy[no]) return;
        var cur = st.files[no];
        if (cur && !window.confirm(no + ': כבר שמור אישור לקוח "' + cur.name + '". להחליף אותו בקובץ חדש?')) return;
        var i = document.createElement('input');
        i.type = 'file'; i.accept = 'application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png';
        i.style.display = 'none';
        i.onchange = function () { var f = i.files && i.files[0]; i.remove(); if (f) upload(no, f); };
        document.body.appendChild(i); i.click();
    }
    function fileToB64(f) {
        return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1] || ''); }; r.onerror = function () { rej(new Error('הקובץ לא נקרא')); }; r.readAsDataURL(f); });
    }
    function shrinkImage(f) {
        return new Promise(function (res, rej) {
            var url = URL.createObjectURL(f), img = new Image();
            img.onload = function () {
                var k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
                c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
                var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
                URL.revokeObjectURL(url);
                c.toBlob(function (b) { b ? res(new File([b], String(f.name).replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg' })) : rej(new Error('התמונה לא נקראה')); }, 'image/jpeg', 0.85);
            };
            img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('התמונה לא נקראה')); };
            img.src = url;
        });
    }
    function mimeOf(f) {
        var n = String(f && f.name || ''), t = String(f && f.type || '');
        if (t === 'application/pdf' || /\.pdf$/i.test(n)) return 'application/pdf';
        if (t === 'image/png' || /\.png$/i.test(n)) return 'image/png';
        if (t === 'image/jpeg' || /\.jpe?g$/i.test(n)) return 'image/jpeg';
        return '';
    }
    async function upload(no, f) {
        var mime = mimeOf(f);
        if (!mime) { window.alert('רק PDF, JPG או PNG.'); return; }
        st.busy[no] = true; redraw();
        try {
            if (f.size > MAX) {
                if (mime === 'application/pdf') throw new Error('הקובץ גדול מ-5MB. אפשר לשמור אותו כתמונה או לסרוק ברזולוציה נמוכה יותר.');
                f = await shrinkImage(f); mime = 'image/jpeg';
                if (f.size > MAX) throw new Error('גם אחרי הקטנה התמונה גדולה מ-5MB.');
            }
            var r = await rpc('klil_order_approval_add', { p_token: token(), p_order: no, p_name: f.name, p_mime: mime, p_b64: await fileToB64(f) });
            if (!r || !r.ok) throw new Error(why(r));
            st.files[no] = { id: r.id, name: f.name, mime: mime, size: r.size };
            toast(no + ': אישור הלקוח נשמר בהזמנה.', 'success');
            log(no, 'צורף אישור לקוח "' + f.name + '"');
        } catch (e) { toast(no + ': אישור הלקוח לא נשמר. ' + String(e && e.message || e), 'error'); }
        st.busy[no] = false; redraw();
        load(true);
    }
    async function open(no) {
        var f = st.files[no]; if (!f) return;
        var r = await rpc('klil_order_approval_get', { p_token: token(), p_id: f.id });
        if (!r || !r.ok) { toast('הקובץ לא נפתח: ' + why(r), 'error'); return; }
        var bin = atob(r.b64), u8 = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        var url = URL.createObjectURL(new Blob([u8], { type: r.mime }));
        var w = window.open(url, '_blank');
        if (!w) { var a = document.createElement('a'); a.href = url; a.download = r.name; document.body.appendChild(a); a.click(); a.remove(); }
        setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    }
    async function remove(no) {
        var f = st.files[no]; if (!f) return;
        if (!window.confirm('להסיר מהזמנה ' + no + ' את אישור הלקוח "' + f.name + '"?')) return;
        var r = await rpc('klil_order_approval_remove', { p_token: token(), p_id: f.id });
        if (!r || !r.ok) { toast('האישור לא הוסר: ' + why(r), 'error'); return; }
        delete st.files[no];
        toast(no + ': אישור הלקוח הוסר מההזמנה.', 'success');
        log(no, 'הוסר אישור לקוח "' + f.name + '"');
        redraw();
    }
    async function setPo(no, val) {
        var v = String(val || '').trim().slice(0, 60), prev = st.refs[no] || '';
        if (v === prev) return;
        var r = await rpc('klil_order_customer_po_set', { p_token: token(), p_order: no, p_po: v });
        if (!r || !r.ok) { toast('מספר ההזמנה של הלקוח לא נשמר: ' + why(r), 'error'); redraw(); return; }
        if (r.customer_po) st.refs[no] = r.customer_po; else delete st.refs[no];
        toast(no + ': הזמנתכם נשמר.', 'success');
        log(no, 'הזמנתכם: "' + (prev || '-') + '" ל-"' + (v || '-') + '"');
    }
    async function setProject(no, val) {
        var o = orderOf(no); if (!o) return;
        var v = String(val || '').trim().slice(0, 120), prev = projectOf(o);
        if (v === prev) return;
        o.clientLabel = v;
        try { if (typeof saveOrdersRepositoryData === 'function') saveOrdersRepositoryData(); } catch (e) {}
        try {
            if (window.KlilSync && typeof window.KlilSync.updateOrderFields === 'function') {
                await window.KlilSync.updateOrderFields(no, { client_label: v, updated_at: new Date().toISOString() });
            }
            toast(no + ': שם הפרויקט נשמר.', 'success');
            log(no, 'שם פרויקט: "' + (prev || '-') + '" ל-"' + (v || '-') + '"');
        } catch (e) { toast('שם הפרויקט לא נשמר בשרת.', 'error'); }
    }
    function log(no, text) {
        try { if (typeof recordAdminAuditLog === 'function') recordAdminAuditLog('אישור לקוח בהזמנה', 'הזמנה #' + no, 'הזמנה #' + no + ': ' + text, 'order_edit'); } catch (e) {}
    }

    window.KlilOrderApproval = { stripHtml: stripHtml, load: load, pick: pick, open: open, remove: remove, setPo: setPo, setProject: setProject,
        customerPo: function (no) { return st.refs[no] || ''; }, project: function (no) { return projectOf(orderOf(no)); } };
})();
