// TEST PAGE ONLY. #run=inv opens "מצב מלאי"; with &check=1 it also checks it and writes PASS/FAIL. s = a search to start with, div/scroll as is
(function () {
  if (!window.__inv) return; var Q = window.__inv, W = window, wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var out = document.createElement('pre'), pass = 0, fail = 0; out.id = 'invOut'; out.style.cssText = 'position:fixed;bottom:0;left:0;z-index:999999;background:#fff;font-size:11px;max-height:45vh;max-width:60vw;overflow:auto;margin:0;border:1px solid #000;direction:ltr;white-space:pre-wrap';
  function ok(w, c, x) { if (c) pass++; else fail++; out.textContent += (c ? 'PASS ' : 'FAIL ') + w + (c ? '' : ' :: ' + String(x == null ? '' : x).slice(0, 400)) + '\n'; }
  function tab() { return document.getElementById('mgrTabInventory'); } function T() { return tab().innerText.replace(/\s+/g, ' '); }
  function rows() { return Array.prototype.slice.call(tab().querySelectorAll('.ist tbody tr')); } function rt(r) { return r.innerText.replace(/\s+/g, ' '); }
  function find(re) { return rows().filter(function (r) { return re.test(rt(r)); })[0]; }
  function cell(r, l) { var c = r && r.querySelector('td[data-l="' + l + '"]'); return c ? c.innerText.trim() : 'NONE'; }
  // ---- the count window ----
  var C = (function () {
    var $ = function (i) { return document.getElementById(i); }, dlg = function () { return $('klilInvDialog'); }, txt = function () { return dlg() ? dlg().innerText.replace(/\s+/g, ' ') : 'closed'; }, sku = function (i) { return document.querySelector('.item-row[data-id="' + i + '"]').dataset.cat; };
    var put = function (i, v) { var e = typeof i === 'string' ? $(i) : i; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, act = function (a, n) { var b = dlg().querySelectorAll('[data-act="' + a + '"]')[n || 0]; if (!b) throw new Error('no button ' + a); b.click(); };
    var press = function (e) { e.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })); }, type = function (id, t) { put(id, t); var o = dlg().querySelector('.ct-pop .o.on') || dlg().querySelector('.ct-pop .o'); if (!o) throw new Error(id + ' has no answer for ' + t); press(o); };
    var lit = function (i) { var b = $(i); return !b.disabled && getComputedStyle(b).backgroundColor === 'rgb(0, 32, 96)'; }, stock = function (p, s) { return W.KlilWarehouse._index().bucket[p + '|6|' + s]; };
    var fill = async function (p, n, up, sh, fin) { type('ct_prof_1', sku(p)); put('ctQ', String(n)); type('ct_up_1', up); type('ct_sh_1', sh); if (fin) type('ct_fin_1', fin); };
    var align = function (ok, tag) { if (innerWidth < 941) return; var f = Array.prototype.slice.call(dlg().querySelectorAll('.ln .fld')), u = function (g) { return Array.from(new Set(f.map(g))); }, b = function (e) { return e.querySelector('input').getBoundingClientRect(); }; var t = u(function (e) { return Math.round(b(e).top); }), h = u(function (e) { return Math.round(b(e).height); }), l = u(function (e) { return Math.round(e.querySelector('span').getBoundingClientRect().top); }); ok('boxes on one line, same height, ' + tag, t.length === 1 && h.length === 1 && l.length === 1, t + ' / ' + h + ' / ' + l); };
    var plus = function (n) { return new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }); };
    async function openIt() { if ($('ctOpen')) { put('ctTill', plus(3)); act('doopen'); for (var i = 0; i < 40 && !$('ct_prof_1'); i++) await wait(200); await wait(200); } }
    async function kept() { $('ctMsg').textContent = ''; act('save'); for (var i = 0; i < 50 && !/^נשמר/.test($('ctMsg').textContent); i++) await wait(100); }
    async function sample() { await openIt(); if (W.__countCalls.some(function (x) { return /save/.test(x.n); })) return; await fill(1, 45, 'X2', '8'); await kept(); await fill(62, 512, 'A', '1', 'גולמי'); put('invRef', 'שני מוטות פגומים'); await kept(); await fill(1, 3, 'B', '6', 'גולמי'); await kept(); }
    return {
      show: async function (k) {
        await sample(); if (k === 'form') return; if (k === 'full') { type('ct_prof_1', sku(62)); return; } if (k === 'where') { type('ct_prof_1', sku(62)); put('ctQ', '512'); type('ct_up_1', 'A'); type('ct_sh_1', '2'); document.getElementById('ctBody').scrollTop = 0; return; } if (k === 'pop') { put('ct_prof_1', 'KGP10'); return; } if (k === 'saved') return; if (k === 'lock') { act('lock'); return; }
        act('list'); await wait(500); if (k === 'edit') { act('edit'); await wait(200); return; }
        if (k === 'done') { put('ctName', 'דנה כהן'); put('ctRole', 'מנהלת מחסן'); act('ok1', 1); await wait(900); act('edit', 0); await wait(200); put('ctQ', '5'); put('ctWhy', 'נמצאו עוד שניים מאחור'); act('save'); await wait(700); }
      },
      run: async function (ok) {
        W.__role = 'worker'; W.KlilInventory._close(); W.KlilCount.open(); await wait(900); ok('no open count: a worker gets no window to count in', /אין עכשיו ספירה פתוחה/.test(txt()) && !$('ct_prof_1'), txt());
        W.__role = ''; W.KlilInventory._close(); W.KlilCount.open(); await wait(900); ok('no open count: a manager gets from-to dates only', $('ctFrom') && $('ctTill') && !$('ct_prof_1'), txt());
        await openIt(); ok('count opened, with dates and who opened', /ספירה פתוחה: \d\d\.\d\d\.\d{4} עד \d\d\.\d\d\.\d{4}\. פתח: יורם כהן/.test(txt()), txt()); align(ok, 'empty');
        ok('one row, no add-row, no reason, no price', dlg().querySelectorAll('.ln').length === 1 && !/שורה נוספת|הוסף שורה|למה יש|מחיר|אסמכתא|במצבעה/.test(txt()), txt()); ok('order of the boxes', Array.prototype.map.call(dlg().querySelectorAll('.ln .fld>span'), function (e) { return e.textContent; }).join() === 'פרופיל,אורך,מוטות שנספרו,קנטיליבר,מדף,גימור');
        ok('empty: save white and locked', !lit('invSaveBtn') && $('invSaveBtn').disabled);
        put('ct_prof_1', 'KGP10'); var pop = dlg().querySelector('.ct-pop'), r = pop && pop.getBoundingClientRect(); ok('typing a code shows pictures in the list', pop && pop.querySelectorAll('img.th').length > 0); ok('small list, scrolls inside', pop && r.height <= 9 * pop.querySelector('.o').offsetHeight + 4 && pop.scrollHeight > pop.clientHeight, r && r.height);
        W.dispatchEvent(new Event('resize')); $('ctBody').dispatchEvent(new Event('scroll')); ok('the phone keyboard opens: the list stays', !!dlg().querySelector('.ct-pop'));
        type('ct_prof_1', sku(1)); ok('picture after choosing', !!$('ctPic').querySelector('img')); ok('says where, never how many', /רשום ב: X2-8/.test($('ctHint').innerText) && !/50|32/.test($('ctHint').innerText), $('ctHint').innerText); align(ok, 'filled');
        put('ctQ', '45'); ok('save is blue', lit('invSaveBtn')); act('save'); await wait(200); ok('no shelf: says what is missing', /בחר קנטיליבר ומדף/.test($('ctMsg').textContent)); type('ct_up_1', 'X2'); type('ct_sh_1', '8'); ok('finish known by the shelf', $('ct_fin_1').value === '9016 לבן', $('ct_fin_1').value);
        W.__offline = true; act('save'); await wait(300); ok('no reception: the row stays, and says so', /לא נשמר, אין קליטה/.test($('ctMsg').textContent) && $('ctQ').value === '45', $('ctMsg').textContent); W.__offline = false; W.__lost = 1; act('save'); await wait(300); act('save'); act('save'); await wait(500);
        ok('saved: the row is empty', /^נשמר: /.test($('ctMsg').textContent) && !$('ct_prof_1').value && !$('ctQ').value && !$('ct_up_1').value && !$('ct_sh_1').value && !$('ct_fin_1').value, $('ctMsg').textContent); ok('stock not touched by a count', stock(1, 'painted|9016 לבן').total === 50);
        await fill(1, 44, 'X2', '8'); act('save'); await wait(300); ok('counted already: asks first', /כבר נספר שם: 45/.test($('ctMsg').textContent), $('ctMsg').textContent); act('list'); await wait(500);
        ok('list: one line only, waiting', dlg().querySelectorAll('tbody').length === 1 && /ממתין לאישור/.test(txt()), txt()); var c = function (k) { return Array.prototype.map.call(dlg().querySelectorAll('tbody:first-of-type .k-' + k), function (e) { return e.textContent; }).join('|'); }; ok('list: recorded, counted, difference', c('n').replace(/\u200e/g, '') === '50|45|-5', c('n'));
        act('edit'); await wait(200); put('ctQ', '47'); act('save'); await wait(200); ok('edit without a reason is refused', /כתוב סיבה/.test($('ctMsg').textContent)); put('ctWhy', 'ספרתי שוב'); act('save'); await wait(500); ok('edit kept with the old number and the reason', /מוטות: היו 45, עכשיו 47\. סיבה: ספרתי שוב\. ערך: יורם כהן/.test(txt()), txt());
        ok('approve locked without name and role', $('ctAll').disabled); put('ctName', 'דנה'); put('ctRole', 'מנהלת מחסן'); ok('first name only: still locked', $('ctAll').disabled); put('ctName', 'דנה כהן'); ok('full name and role: open', lit('ctAll')); act('okall'); await wait(1200);
        ok('approved: name, role, time', /אושר, .*דנה כהן, מנהלת מחסן/.test(txt()) && /המלאי עודכן/.test(txt()), txt()); ok('only now the stock and the shelf change', stock(1, 'painted|9016 לבן').total === 47 && stock(1, 'painted|9016 לבן').placed === 47, JSON.stringify([stock(1, 'painted|9016 לבן').total, stock(1, 'painted|9016 לבן').placed]));
        act('edit'); await wait(200); put('ctQ', '48'); put('ctWhy', 'מוט מאחור'); act('save'); await wait(500); ok('edit after approval waits again, +1 only', /ממתין לאישור/.test(txt()) && /ישתנה: \+1/.test(txt()) && /אושר ב-/.test(txt()) && stock(1, 'painted|9016 לבן').total === 47, txt()); act('ok1'); await wait(1000); ok('then +1', stock(1, 'painted|9016 לבן').total === 48);
        act('form'); await wait(200); act('extend'); put('ctTo', plus(5)); act('doextend'); await wait(500); act('lock'); ok('lock asks first, naming the count', /לנעול את הספירה \d\d\./.test(txt())); act('dolock'); await wait(500); ok('locked: no counting', !$('ct_prof_1') && /ננעלה/.test($('ctMsg').textContent), txt()); act('list'); await wait(500); ok('who locked, old end date kept', /נעל: יורם כהן/.test(txt()) && /תאריך הסיום היה/.test(txt()), txt());
        W.__role = 'worker'; W.KlilInventory._close(); W.KlilCount.open(); await wait(900); ok('locked: the worker is out', !$('ct_prof_1') && /אין עכשיו/.test(txt())); W.__role = ''; W.KlilInventory._close(); W.KlilCount.open(); await wait(900); await openIt(); W.__role = 'worker'; W.KlilInventory._close(); W.KlilCount.open(); await wait(900); ok('open: the worker counts, without lock or approval', $('ct_prof_1') && !dlg().querySelector('[data-act=lock],[data-act=extend]'), txt()); await fill(62, 1, 'A', '1', 'גולמי'); act('save'); await wait(400); act('list'); await wait(500); ok('the worker does not see recorded or approve', !/רשום|הפרש/.test(txt()) && !$('ctName') && !dlg().querySelector('[data-act=ok1]') && !!dlg().querySelector('[data-act=edit]'), txt()); W.__role = '';
        ok('no emoji in the count window', !/\p{Extended_Pictographic}/u.test(txt().replace(/✕/g, '')), txt()); W.KlilInventory._close(); W.KlilInventory.setView('log'); await wait(300); ok('log: who counted, who approved', /נספרו 47, היו רשומים 50\. ספר: יורם כהן\. אישר: דנה כהן, מנהלת מחסן/.test(T()), T().slice(0, 600));
      }
    };
  })();
  async function run() {
    for (var i = 0; i < 80 && !(W.KlilAdminNav && document.getElementById('klilAdminNav') && document.querySelector('.item-row')); i++) await wait(250);
    await wait(1200); (Q.n || '').split(';').filter(Boolean).forEach(function (t) { var a = t.split(','); if (document.querySelector('.item-row[data-id="' + a[0] + '"]')) return; var e = document.createElement('div'); e.className = 'item-row'; e.style.display = 'none'; e.dataset.id = a[0]; e.dataset.cat = a[1]; e.dataset.weight = a[2]; e.dataset.desc = a[3]; document.body.appendChild(e); }); W.KlilAdminNav.go('stock'); await wait(2500);
    if (Q.s) { W.KlilInventory.setFilter('q', Q.s); await wait(300); }
    if (!Q.check) { document.title = 'READY rows ' + rows().length + ' errors ' + (W.__testErrors || []).length; return; }
    document.body.appendChild(out); var nm = function (id) { return document.querySelector('.item-row[data-id="' + id + '"]').dataset.cat; }, A = nm(1), B = nm(62), D3 = nm(3);
    var a = rows().filter(function (r) { return rt(r).indexOf(A) >= 0; }), raw = a.filter(function (r) { return cell(r, 'גימור') === 'גולמי'; })[0], white = a.filter(function (r) { return /9016/.test(cell(r, 'גימור')); })[0];
    ok('a row per colour', a.length === 2 && raw && white, a.map(rt).join(' / '));
    ok('free = in stock less reserved, per colour', cell(white, 'במחסן') === '50' && cell(white, 'שמור') === '10' && cell(white, 'פנוי') === '40' && cell(raw, 'פנוי') === '32', rt(white));
    ok('on the way: no draft, customer part included', cell(raw, 'בדרך') === '75', rt(raw));
    ok('mill finish on the way joins the raw row', !!find(/200/) && rows().filter(function (r) { return rt(r).indexOf(D3) >= 0 && cell(r, 'בדרך') === '200' && cell(r, 'גימור') === 'גולמי'; }).length === 1, T());
    ok('at the paint shop', rows().some(function (r) { return cell(r, 'במצבעה') === '3'; }) && !/הצבעי/.test(T()), T());
    ok('colour in words beside the code', rows().some(function (r) { return /TESTCODE9.*\(9007 מטאלי\)/.test(cell(r, 'גימור')); }), T());
    ok('shelf is written', cell(raw, 'מדף') === 'B-6', rt(raw)); ok('three shelves all written', /GL7-6, GL7-7, GL7-8/.test(T()), T());
    ok('no internal number, no pill, no coloured status', !tab().querySelector('.ist .chip,.ist .len,.ist .badge-low'));
    var cs = getComputedStyle(raw.querySelector('td[data-l="אורך"]')); ok('length is plain text on white', cs.backgroundColor === 'rgb(255, 255, 255)' && cs.fontWeight === '400', cs.backgroundColor + cs.fontWeight);
    ok('row is tight', raw.offsetHeight <= 32, raw.offsetHeight);
    W.KlilInventory.setFilter('q', '9016'); await wait(200); ok('colour search: only rows in that colour', rows().length >= 1 && rows().every(function (r) { return /9016/.test(cell(r, 'גימור')); }), rows().map(rt).join(' / '));
    W.KlilInventory.setFilter('q', '9007'); await wait(200); ok('search finds a supplier code by its colour', rows().length === 1, rows().map(rt).join(' / '));
    W.KlilInventory.setFilter('q', ''); await wait(200); var n = rows().length; W.KlilInventory.setFilter('all', true); await wait(500); ok('without stock only when asked', rows().length > n, n + '/' + rows().length); W.KlilInventory.setFilter('all', false); await wait(300);
    var hasMin = !!document.getElementById('invMinEdit'); if (Q.min) ok('the minimum button is there', hasMin); else ok('the minimum is not on the screen at all', !hasMin && !tab().querySelector('.mn') && !/מינימום|חסר להזמנה|מה שחסר/.test(T()));
    ok('bars without a shelf are written', /X1-2 \(10 בלי מדף\)/.test(T()), T());
    if (hasMin) {
    ok('no minimum set: no empty columns and no fields', !/חסר להזמנה/.test(T()) && !tab().querySelector('.mn')); document.getElementById('invMinEdit').click(); await wait(200); var b = document.getElementById('invMinSave'); ok('save is white before a change', b.disabled && b.classList.contains('klil-sr-off'));
    var inp = find(new RegExp(A + '.*גולמי')).querySelector('.mn'); inp.value = '150'; inp.dispatchEvent(new Event('input', { bubbles: true })); ok('save turns blue', !b.disabled && b.classList.contains('klil-sr-on'));
    W.KlilInventory.render(); ok('a redraw keeps what was typed', tab().querySelector('.mn[data-k="' + inp.dataset.k + '"]').value === '150');
    W.__minsChanged = true; document.getElementById('invMinSave').click(); await wait(300); ok('changed by someone else: not saved, still typed', !document.getElementById('invMinSave').disabled); W.__minsChanged = false;
    document.getElementById('invMinSave').click(); await wait(400); raw = find(new RegExp(A + '.*גולמי')); ok('missing = minimum - free - on the way to stock (150-32-70)', cell(raw, 'חסר להזמנה') === '48', rt(raw)); ok('after saving the number is plain text, no field', cell(raw, 'מינימום') === '150' && !tab().querySelector('.mn') && !document.getElementById('invMinSave'));
    W.KlilInventory.setFilter('onlyLow', true); await wait(200); ok('only what is missing', rows().length === 1); W.KlilInventory.setFilter('onlyLow', false); await wait(200);
    }
    find(new RegExp(A + '.*גולמי')).querySelector('td[data-l="בדרך"] a').click(); await wait(500); var ps = document.getElementById('klilProfStat'); ok('press on the way: which PO and when', !!ps && /PO-9001/.test(ps.innerText) && /PO-9002/.test(ps.innerText) && !/PO-9003/.test(ps.innerText) && /10\.0?3\.2027/.test(ps.innerText), ps && ps.innerText.slice(0, 500)); W.KlilPurchase.profileStatusClose(); await wait(200);
    W.KlilInventory.setFilter('q', B); await wait(200); find(/T-1/).querySelector('td[data-l="מדף"] a').click(); await wait(1500);
    ok('press a shelf: opens the place screen', getComputedStyle(tab()).display === 'none' && document.querySelector('#klilAdminNav .kn-item.active').textContent === 'מלאי לפי מיקום');
    var bk = document.getElementById('whFrom'); ok('a way back is written on the shelf screen', bk && /חזור למצב מלאי/.test(bk.innerText)); ok('the profile is marked on the shelf', !!document.querySelector('.kwh tr.at')); if (bk) bk.click(); await wait(1200); var mk = tab().querySelector('tr.mark'); ok('back: same search, the row he left is marked', document.getElementById('invSearch').value === B && mk && /T-1/.test(rt(mk)), T().slice(0, 200));
    W.KlilInventory.setView('log'); await wait(200); ok('the log still draws', /אסמכתא/.test(T())); W.KlilAdminNav.go('count'); await wait(1200); ok('count window still opens', !!document.getElementById('klilInvDialog'));
    // 31.12: the count window from start to end: open, count, edit with a reason, lock, approve. Only the approval changes the stock
    await C.run(ok); W.KlilInventory._close();
    W.__noMins = true; W.KlilAdminNav.go('stock'); await W.KlilInventory.refresh(); await wait(900); ok('no server part: the minimum columns are not shown', !tab().querySelector('.mn') && !document.getElementById('invMinSave') && rows().length > 0);
    ok('no script errors', !(W.__testErrors || []).length, (W.__testErrors || []).join(' | ')); ok('no emoji', !/\p{Extended_Pictographic}/u.test(T()), T());
    out.textContent += 'SUMMARY pass ' + pass + ' fail ' + fail + '\n'; document.title = 'DONE ' + pass + '/' + fail;
  }
  // ---- fit=1: called by fit.html at each window size ----
  function shut() { ['klilInvDialog', 'klilProfStat', 'klilCfPop'].forEach(function (i) { var e = document.getElementById(i); if (e) { if (i === 'klilInvDialog') W.KlilInventory._close(); else if (i === 'klilProfStat') W.KlilPurchase.profileStatusClose(); else W.KlilColFilter.close(); } }); var p = document.getElementById('klilPurDlg'); if (p) { var c = W.confirm; W.confirm = function () { return true; }; W.KlilPurchase.close(); W.confirm = c; } }
  W.__fitOpen = async function (k) {
    shut(); var a = k.split('>'); W.KlilAdminNav.go(a[0]); await wait(500);
    if (a[0] === 'count') { await wait(900); if (a[1]) await C.show(a[1]); }
    if (a[1] === 'status') { W.KlilPurchase.profileStatus(1); await wait(400); } if (a[1] === 'po') { W.KlilPurchase.editPo('PO-9110-ARZ'); await wait(900); }
    if (/^cf/.test(a[1] || '')) { var b = document.querySelector('.cf-btn[data-cf="incoming|' + a[1].slice(2) + '"]'); if (b) { b.scrollIntoView({ block: 'nearest' }); b.click(); await wait(250); } }
  };
  function scr() { return document.getElementById(document.getElementById('mgrTabInventory').offsetParent ? 'mgrTabInventory' : 'mgrTabPurchase'); }
  W.__fitDown = function (n) { var e = scr(); while (e && e.scrollHeight <= e.clientHeight + 1) e = e.parentElement; if (e) e.scrollTop = n; };
  function name(e) { return (e.tagName + ' ' + (e.innerText || e.value || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 26)).trim(); }
  function look(box, area, bad) {
    var L = Math.max(0, area.left), R = Math.min(innerWidth, area.right), cut = [];
    box.querySelectorAll('td,th,button,input,select,a,h3,h4,label,span,.muted').forEach(function (e) { if (!e.offsetWidth || getComputedStyle(e).visibility === 'hidden') return; var r = e.getBoundingClientRect(); if (r.left < L - 1 || r.right > R + 1) cut.push(name(e)); });
    if (cut.length) bad.push('cut ' + cut.length + ': ' + cut.slice(0, 3).join(', '));
    [box].concat(Array.prototype.slice.call(box.querySelectorAll('*'))).forEach(function (e) { if (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX)) bad.push('sideways ' + (e.id || e.className || e.tagName) + ' ' + e.scrollWidth + '>' + e.clientWidth); });
    // text wider than its own cell runs over the next one
    var over = []; box.querySelectorAll('td,th').forEach(function (e) { if (e.offsetWidth && e.scrollWidth > e.clientWidth + 1) over.push(name(e) + ' ' + e.scrollWidth + '>' + e.clientWidth); }); if (over.length) bad.push('runs over its column ' + over.length + ': ' + over.slice(0, 3).join(', '));
  }
  // the text inside a box of the count window is never cut
  function inBox(box, bad) { var c = document.createElement('canvas').getContext('2d'); box.querySelectorAll('.kcount input').forEach(function (e) { var t = e.type === 'date' ? '' : e.value || e.placeholder, st = getComputedStyle(e); c.font = st.fontWeight + ' ' + st.fontSize + ' ' + st.fontFamily; var room = e.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight); if (t && e.offsetWidth && c.measureText(t).width > room + 1) bad.push('text cut in a box: ' + t + ' ' + Math.round(c.measureText(t).width) + '>' + Math.round(room)); }); }
  function reach(box, bad) { box.querySelectorAll('button,input,select').forEach(function (e) { if (!e.offsetWidth || e.disabled) return; e.scrollIntoView({ block: 'center', inline: 'nearest' }); var r = e.getBoundingClientRect(), p = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!p || !(e === p || e.contains(p) || p.contains(e))) bad.push('not reachable: ' + name(e)); }); }
  W.__fit = async function () {
    var out = [], K = ['stock', 'reserved', 'incoming', 'log', 'count', 'count>form', 'count>full', 'count>where', 'count>edit', 'count>list', 'count>lock', 'stock>status', 'incoming>cfprof', 'incoming>cfdest', 'incoming>po'];
    for (var i = 0; i < K.length; i++) {
      var k = K[i], bad = []; await W.__fitOpen(k);
      var d = /^count/.test(k) ? document.querySelector('#klilInvDialog .dlg') : />status/.test(k) ? document.querySelector('#klilProfStat .box') : />cf/.test(k) ? document.getElementById('klilCfPop') : />po/.test(k) ? document.querySelector('#klilPurDlg .box') : null;
      if (/^count/.test(k) || k.indexOf('>') > 0) { if (!d) { bad.push('did not open'); } else { var r = d.getBoundingClientRect(); if (r.left < -1 || r.right > innerWidth + 1) bad.push('window wider than the screen'); if (!/>status/.test(k) && (r.top < -1 || r.bottom > innerHeight + 1)) bad.push('window higher than the screen ' + Math.round(r.top) + '..' + Math.round(r.bottom) + '/' + innerHeight); look(d, r, bad); inBox(d.parentNode, bad); reach(d, bad); } }
      else {
        var t = scr(), v = t.getBoundingClientRect(), th; W.__fitDown(0); look(t, v, bad); reach(t.querySelector('.klil-stk-own,.inv-filters') || t, bad); W.__fitDown(500); await wait(150);
        th = innerWidth > 760 && t.querySelector('table thead th'); if (th) { var h = th.getBoundingClientRect(); if (h.top < v.top - 1 || h.top > v.bottom) bad.push('table header not staying up (' + Math.round(h.top) + ')'); }
        W.__fitDown(99999); await wait(150); var last = t.querySelectorAll('tbody tr'); last = last[last.length - 1]; if (last) { var b = last.getBoundingClientRect().bottom, lim = Math.min(innerHeight, document.querySelector('.mgr-modal-footer').getBoundingClientRect().top || innerHeight); if (b > lim + 1) bad.push('last row hidden under the bottom bar'); } W.__fitDown(0);
      }
      out.push({ k: k, bad: bad });
    }
    shut(); return out;
  };
  if (document.readyState === 'complete') run(); else window.addEventListener('load', run);
})();
