// TEST PAGE ONLY. #run=ship : the shipments screen on sample orders. #show=ship | shipwin | shipempty : for pictures.
(function () {
  var MODE = (location.hash.match(/run=(ship)\b/) || [])[1], SHOW = (location.hash.match(/show=(\w+)/) || [])[1];
  if (!MODE && !SHOW) return;
  var calls = [], DB = [], rev = 1, PART = [{ order: 'KG-9113', qty: 40, arrived: 26, shipped: 0 }, { order: 'KG-9114', qty: 30, arrived: 10, shipped: 10 }];
  var stamp = function (o) { o.revision = ++rev; o.updated_at = new Date().toISOString(); };
  var byNo = function (n) { return DB.find(function (x) { return x.order_number === n; }); };
  var f0 = window.fetch;
  window.fetch = function (url, opt) {
    var u = String(url && url.url || url), m = u.match(/\/rpc\/([a-z_0-9]+)/), name = m && m[1];
    if (name === 'klil_orders_sigs' || name === 'klil_orders_get') {
      var want = null; try { want = JSON.parse(opt.body).p_numbers; } catch (e) {}
      return Promise.resolve(new Response(JSON.stringify({ ok: true, rows: DB.filter(function (x) { return !want || want.indexOf(x.order_number) >= 0; }) }), { status: 200, headers: { 'content-type': 'application/json' } }));
    }
    if (name && /upsert|chat_(send|save|put)|set_status|update_status/.test(name)) calls.push('WRITE ' + name);
    if (name === 'klil_orders_partial') { calls.push(name); return Promise.resolve(new Response(JSON.stringify({ ok: true, rows: PART }), { status: 200, headers: { 'content-type': 'application/json' } })); }
    if (name === 'klil_order_arrival' || name === 'klil_order_ship') {
      var a = {}; try { a = JSON.parse(opt.body); } catch (e) {}
      calls.push(name); var o = byNo(a.p_order), b;
      if (name === 'klil_order_arrival') {
        var ls = o.items.map(function (it, i) { return { i: i, cat: it.cat, length: it.length, color: it.color, qty: it.qty, arrived: it.qty, ready: it.qty, missing: 0, atPaint: 0, noPaint: false }; });
        var q = ls.reduce(function (t, x) { return t + x.qty; }, 0);
        b = { ok: true, status: o.status, qty: q, arrived: q, ready: q, missing: 0, hasNoPaint: false, complete: true, lines: ls };
      } else { b = { ok: true, shipment_number: 'SH-9001' }; o.status = 'סופק'; stamp(o); }
      return Promise.resolve(new Response(JSON.stringify(b), { status: 200, headers: { 'content-type': 'application/json' } }));
    }
    return f0.apply(this, arguments);
  };
  var out = document.createElement('pre'), L = []; out.id = 'testOut'; out.setAttribute('role', 'log');
  out.style.cssText = 'position:fixed;left:0;bottom:0;max-height:45vh;overflow:auto;z-index:2147483647;background:#fff;color:#000;font:11px monospace;margin:0;padding:4px;direction:ltr;white-space:pre-wrap;width:100%';
  var P = 0, F = 0;
  function ok(n, v, d) { v ? P++ : F++; L.push((v ? 'PASS ' : 'FAIL ') + n + (v ? '' : ' | ' + JSON.stringify(d))); out.textContent = L.join('\n'); }
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var $ = function (s) { return document.querySelector(s); }, all = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var rows = function () { return all('#mgrTabShip tbody tr').map(function (r) { return r.getAttribute('data-no'); }); };
  var dlg = function () { var d = $('#klilPurDlg'); return !!(d && d.getClientRects().length); };
  var here = function () { var r = $('#mgrTabShip'); return !!(r && r.offsetParent); };
  var press = async function (k) { KlilAdminNav.press(k, true); await sleep(600); };
  var over = function () { var a = []; all('#mgrTabShip *, #klilPurDlg *').forEach(function (e) { var r = e.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1)) a.push(e.tagName + '.' + e.className + ':' + e.textContent.slice(0, 20)); }); return a; };
  var DAY = 86400000;
  if (SHOW === 'orders') setTimeout(async function () { await sleep(6000); await press('orders'); }, 10);
  function mk(n, who, st, to, items, days, x) {
    var at = new Date(Date.now() - days * DAY).toISOString();
    return Object.assign({ id: n, order_number: 'KG-' + n, order_seq: n, business_name: who, customer_username: 'yoram_test', status: st, delivery_location: to, created_at: at, updated_at: at, revision: 1, deleted_at: null,
      status_history: [{ s: 'לא טופל', at: at }, { s: 'בטיפול', at: at }],
      items: items.map(function (i) { return { itemId: '1', profileId: 1, cat: i[0], desc: 'פרופיל לדוגמה', qty: i[1], length: 6, color: 'RAL 9016', weight: i[2] }; }) }, x || {});
  }
  function seed(empty) {
    var S = [ mk(9101, 'לקוח לדוגמה א', 'לא טופל', 'חיפה', [['KGP2020', 4, 31]], 1), mk(9102, 'לקוח לדוגמה ב', 'בטיפול', 'חיפה', [['KGP2020', 4, 31]], 2),
      mk(9103, 'לקוח לדוגמה ג', 'נשלח לצבע', 'נתניה', [['KGP2020', 4, 31]], 3), mk(9104, 'לקוח לדוגמה ד', 'סופק', 'נתניה', [['KGP2020', 4, 31]], 30),
      mk(9105, 'לקוח לדוגמה ה', 'בוטל', 'נתניה', [['KGP2020', 4, 31]], 4), mk(9106, 'לקוח שנמחק', 'מוכן לאספקה', 'נתניה', [['KGP2020', 4, 31]], 4, { deleted_at: new Date().toISOString() }) ];
    if (!empty) S.push(mk(9110, 'מסגריית הדוגמה הצפונית', 'מוכן לאספקה', 'אזור התעשייה, עיר לדוגמה', [['KGP2020', 120, 930.4], ['KGA6001', 312, 1319.2]], 17),
      mk(9111, 'Sample Pergola לדוגמה', 'מוכן לאספקה', 'אשדוד', [['KGP2020', 40, 310.5]], 5), mk(9112, 'חיפוי מבנים לדוגמה בע״מ', 'מוכן לאספקה', '', [['KGP1044', 7, 18.2]], 2));
    S.push(mk(9113, 'לקוח שהגיע לו חלק', 'מוכן לאספקה', 'חולון', [['KGP2020', 26, 200], ['KGA6003', 14, 60]], 6), mk(9114, 'לקוח שיצא לו חלק', 'נשלח לצבע', 'לוד', [['KGP2020', 30, 230]], 6));
    if (/lots/.test(location.hash)) for (var i = 0; i < 60; i++) S.push(mk(9200 + i, 'לקוח לדוגמה ' + i, 'מוכן לאספקה', 'עיר ' + i, [['KGP2020', i + 1, 7.7 * (i + 1)]], i % 20));
    DB = S; DB.forEach(stamp);
  }
  var put = async function () { await KlilSync.pullOrders(); await sleep(400); var d = $('#klilSyncDiffOverlay'); if (d) d.remove(); };
  seed(SHOW === 'shipempty');
  async function start() {
    for (var i = 0; i < 100 && !(window.KlilShip && window.KlilAdminNav && KlilAdminNav.press && $('#profileManagerOverlay') && $('#profileManagerOverlay').getClientRects().length); i++) await sleep(200);
    await sleep(2500);
    var again = sessionStorage.getItem('ship_phase');
    if (SHOW) { if (SHOW === 'orders') return; await sleep(500); var d0 = $('#klilSyncDiffOverlay'); if (d0) d0.remove(); await press('ship'); if (SHOW === 'shipwin') { await KlilShip.open('KG-9110'); } return; }
    document.body.appendChild(out);
    if (again) { sessionStorage.removeItem('ship_phase'); sessionStorage.removeItem('navtest_phase'); L = JSON.parse(again).L; P = JSON.parse(again).P; F = JSON.parse(again).F; await sleep(1300); ok('F5 stays on the shipments screen', here(), KlilNav._state().sig); ok('F5 list shows again', rows().length === 3 && rows().indexOf('KG-9113') < 0, rows()); return end(); }
    await put(); await KlilShip._load(true); await press('customers'); await press('ship');
    ok('menu opens a screen of its own', here() && !dlg() && !$('#klilInvDialog'), KlilNav._state().sig);
    ok('stock screen is not opened', !($('#mgrTabInventory') && $('#mgrTabInventory').offsetParent));
    ok('menu marks shipments', /משלוחים/.test(($('#klilAdminNav .kn-item.active') || {}).textContent || ''), ($('#klilAdminNav .kn-item.active') || {}).textContent);
    ok('only ready orders, newest first, deleted one hidden', rows().join() === 'KG-9112,KG-9111,KG-9110', rows());
    var r = $('tr[data-no="KG-9110"]'); ok('bars and weight summed', /432/.test(r.cells[3].textContent) && /2,249.6/.test(r.cells[4].textContent), r.textContent);
    ok('late date red, others not', r.cells[5].className === 'late' && all('#mgrTabShip td.late').length === 1);
    ok('no overflow in the list', !over().length, over());
    var s = $('#ksSearch'); s.value = 'אשדוד'; s.dispatchEvent(new Event('input', { bubbles: true })); await sleep(100); ok('search by place', rows().join() === 'KG-9111', rows()); ok('search box keeps focus element', $('#ksSearch') === s);
    s.value = '9110'; s.dispatchEvent(new Event('input', { bubbles: true })); await sleep(100); ok('search by number', rows().join() === 'KG-9110', rows());
    $('#ksClear').click(); await sleep(100); ok('clear returns the full list', rows().length === 3 && s.value === '' && $('#ksClear').hidden, rows());
    s.value = 'zzz'; s.dispatchEvent(new Event('input', { bubbles: true })); await press('ship'); ok('menu click starts from the full list', rows().length === 3 && s.value === '');
    var xof = function (root, w) { var t = document.createTreeWalker(root, 4), n; while ((n = t.nextNode())) { var i = n.data.indexOf(w); if (i >= 0) { var g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + w.length); var q = g.getBoundingClientRect(); if (q.width) return q; } } return null; };
    var first = function (root) { var a = xof(root, 'KG-9111'), b = xof(root, 'Sample'); return !!a && !!b && (a.top < b.top - 4 || a.left > b.right - 2); };
    var probe = document.createElement('div'); probe.dir = 'rtl'; probe.style.cssText = 'position:fixed;top:0;right:0;background:#fff;white-space:nowrap'; document.body.appendChild(probe); probe.textContent = 'KG-9111 · Sample Pergola'; ok('the test sees the old fault', !first(probe)); probe.remove();
    ok('English name: number first in shipments', first($('tr[data-no="KG-9111"]') || document.body));
    KlilInventory.openIssue && KlilInventory.openIssue(); await sleep(500); var op = all('option').filter(function (o) { return /KG-91/.test(o.textContent) && / · /.test(o.textContent); }); ok('pickers: a direction mark after every number', op.every(function (o) { return /KG-91\d\d\u200F/.test(o.textContent); }), op.map(function (o) { return o.textContent; }).slice(0, 3)); L.push('  pickers seen: ' + op.length); KlilInventory.closeDialog && KlilInventory.closeDialog(); await sleep(300);
    $('tr[data-no="KG-9110"] td').click(); await sleep(900); ok('a click opens the exit window of that order', dlg() && /KG-9110/.test($('#klilPurDlg').innerText), dlg() && $('#klilPurDlg').innerText.slice(0, 80)); ok('weight is text only, no box to fill', all('#klilPurDlg td[data-l="משקל"]').length > 0 && all('#klilPurDlg td[data-l="משקל"] input').length === 0 && /ק״ג/.test(($('#klilPurDlg td[data-l="משקל"]') || {}).textContent || ''), ($('#klilPurDlg td[data-l="משקל"]') || {}).textContent); ok('the button says delivery note', /הפק תעודת משלוח/.test($('#klilPurDlg').innerText)); ok('no overflow in the window', !over().length, over());
    $('#klilPurDlg').click(); await sleep(500); ok('a click outside the window does not close it', dlg());
    var x = all('#klilPurDlg button').filter(function (b) { return /^✕$|^ביטול$|^סגור$/.test(b.textContent.trim()); })[0]; x.click(); await sleep(600); ok('closing returns to the list', !dlg() && here() && rows().length === 3, KlilNav._state().sig);
    $('tr[data-no="KG-9111"] td').click(); await sleep(900); var was = dlg(); history.back(); await sleep(900); ok('browser Back closes the window first, list stays', was && !dlg() && here(), KlilNav._state());
    $('tr[data-no="KG-9111"] td').click(); $('tr[data-no="KG-9111"] td').click(); await sleep(900); ok('double click opens one window', dlg() && all('#klilPurDlg').length === 1);
    await KlilPurchase.doShip(); await sleep(3000); ok('after the exit the order leaves the list', !dlg() && here() && rows().join() === 'KG-9112,KG-9110', rows());
    ok('one ship call', calls.filter(function (c) { return c === 'klil_order_ship'; }).length === 1);
    var o3 = byNo('KG-9103'); o3.status = 'מוכן לאספקה'; stamp(o3); await KlilSync.pullOrders(); await sleep(1300); ok('an order that became ready appears by itself', rows().indexOf('KG-9103') >= 0, rows());
    ok('an order that arrived in part is not in shipments', rows().indexOf('KG-9113') < 0 && KlilShip._ready().every(function (x) { return x.no !== 'KG-9113'; }));
    await press('orders'); setSupplierStatusFilter('all'); await sleep(400);
    var card = function (n) { return all('#adminOrdersListContainer .supplier-order-card').filter(function (c) { return c.innerText.indexOf(n) >= 0; })[0]; }, badge = function (n) { var c = card(n), b = c && c.querySelector('.status-badge'); return b ? b.textContent.trim() : null; };
    ok('orders: arrived in part with the numbers', badge('KG-9113') === 'הגיע חלקית, 26 מתוך 40', badge('KG-9113')); ok('orders: supplied in part', badge('KG-9114') === 'סופק חלקית, 10 מתוך 30', badge('KG-9114')); ok('orders: the others unchanged', /מוכן לאספקה/.test(badge('KG-9110')) && /בטיפול/.test(badge('KG-9102')), [badge('KG-9110'), badge('KG-9102')]);
    setSupplierStatusFilter('מוכן לאספקה'); await sleep(300); ok('filter ready: without the partial one', !card('KG-9113') && !!card('KG-9110')); setSupplierStatusFilter('בטיפול'); await sleep(300); ok('filter in work: holds the partial one', !!card('KG-9113')); setSupplierStatusFilter('open'); await sleep(300);
    openLargeOrderViewEditModal('KG-9113'); await sleep(900); var wb = $('#largeOrderViewEditOverlay .status-badge'); ok('order window: same words', wb && wb.textContent.trim() === 'הגיע חלקית, 26 מתוך 40', wb && wb.textContent); closeLargeOrderViewEditModal(); await sleep(400);
    ok('stored status untouched, nothing written to the server', byNo('KG-9113').status === 'מוכן לאספקה' && !calls.some(function (c) { return /^WRITE/.test(c); }), calls.filter(function (c) { return /^WRITE/.test(c); }));
    PART = PART.slice(1); await KlilShip._load(true); await sleep(300); ok('when the rest arrives the words go', /מוכן לאספקה/.test(badge('KG-9113')), badge('KG-9113')); await press('ship'); ok('and it enters shipments', rows().indexOf('KG-9113') >= 0, rows());
    await press('customers'); await press('ship'); history.back(); await sleep(900); ok('Back from the list goes to the screen before it', !here() && KlilNav._state().sig.key === 'customers', KlilNav._state().sig);
    await press('stock'); ok('stock screen opens clean, shipments hidden', !here() && !!$('#mgrTabInventory').offsetParent); await press('log'); ok('no exit button in the stock log', !/יציאה ללקוח/.test(all('#mgrTabInventory .inv-actions button').map(function (b) { return b.textContent; }).join()));
    DB.forEach(function (x) { if (x.status === 'מוכן לאספקה') { x.status = 'סופק'; stamp(x); } }); await KlilSync.pullOrders(); await press('ship'); ok('empty state in one line', /אין הזמנות שמוכנות לאספקה/.test($('#mgrTabShip').innerText) && !$('#mgrTabShip table'));
    ok('no page errors', !window.__testErrors.length, window.__testErrors);
    sessionStorage.setItem('ship_phase', JSON.stringify({ L: L, P: P, F: F })); sessionStorage.setItem('navtest_phase', 'ship'); location.reload();
  }
  function end() { L.push('SUMMARY width ' + innerWidth + ': ' + P + ' pass, ' + F + ' fail. DONE'); out.textContent = L.join('\n'); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go1); else go1();
  function go1() { start().catch(function (e) { ok('test script', false, String(e && e.stack || e).slice(0, 300)); end(); }); }
})();
