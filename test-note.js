// TEST PAGE ONLY, invented names and numbers. #run=note checks the delivery note; #show=note draws it full page; #show=notepart the partial one.
(function () {
  var RUN = /run=note/.test(location.hash), SHOW = (location.hash.match(/show=(note\w*)/) || [])[1];
  if (!RUN && !SHOW) return;
  var J = function (b) { return Promise.resolve(new Response(JSON.stringify(b), { status: 200, headers: { 'content-type': 'application/json' } })); };
  var at = new Date(Date.now() - 5 * 86400000).toISOString(), calls = [], failShip = false;
  function o(n, who, st, items) { return { id: n, order_number: 'KG-' + n, order_seq: n, business_name: who, customer_username: 'yoram_test', status: st, delivery_location: 'רחוב הדוגמה 1, עיר לדוגמה', created_at: at, updated_at: at, revision: 1, deleted_at: null, client_label: 'פרויקט לדוגמה', status_history: [{ s: 'בטיפול', at: at }], items: items }; }
  var it = function (id, cat, d, q, w, c, l) { return { itemId: id, cat: cat, desc: d, qty: q, length: l || 6, color: c, weight: w }; };
  var IT = [it('1', 'KGA6001', 'פרופיל לדוגמה 150T', 12, 310.4, 'RAL 9005'), it('39', 'KGP1001', 'פרופיל לדוגמה 40x20', 30, 96.75, 'לבן'), it('43', 'KGP1021', 'פרופיל לדוגמה 60x60', 8, 61.2, 'ללא ציפוי', 7)];
  var DB = [o(9201, 'Sample Ltd לדוגמה', 'מוכן לאספקה', IT), o(9202, 'לקוח לדוגמה', 'מוכן לאספקה', IT), o(9203, 'לקוח לדוגמה ב', 'סופק', IT.slice(0, 1))];
  var SH = [{ id: 1, shipment_number: 'SH-9001', order_number: 'KG-9203', customer_name: 'לקוח לדוגמה ב', items: [{ line: 0, itemId: '1', cat: 'KGA6001', desc: 'פרופיל לדוגמה 150T', qty: 12, weight: 310.4, length: 6, color: '9005 שחור' }], total_units: 12, total_weight: 310.4, status: 'יצא', shipped_at: at, shipped_by: 'בודק' }];
  var f0 = window.fetch;
  window.fetch = function (u, opt) {
    var m = String(u && u.url || u).match(/\/rpc\/([a-z_0-9]+)/), n = m && m[1], a = {}; try { a = JSON.parse(opt.body); } catch (e) {}
    if (n === 'klil_orders_sigs' || n === 'klil_orders_get') return J({ ok: true, rows: DB.filter(function (x) { return !a.p_numbers || a.p_numbers.indexOf(x.order_number) >= 0; }) });
    if (n === 'klil_order_shipments') return J({ ok: true, rows: SH.filter(function (s) { return !a.p_order || s.order_number === a.p_order; }) });
    if (n === 'klil_order_arrival') { var d = DB.filter(function (x) { return x.order_number === a.p_order; })[0], q = d.items.reduce(function (t, x) { return t + x.qty; }, 0); return J({ ok: true, status: d.status, qty: q, arrived: q, ready: d.status === 'סופק' ? 0 : q, missing: 0, hasNoPaint: true, complete: true, lines: d.items.map(function (x, i) { return { i: i, cat: x.cat, qty: x.qty, arrived: x.qty, ready: x.qty, missing: 0, atPaint: 0, noPaint: i === 2 }; }) }); }
    if (n === 'klil_order_ship') { calls.push(a); if (failShip) return J({ ok: false, reason: 'failed', detail: 'בדיקה' }); var x = DB.filter(function (y) { return y.order_number === a.p_order; })[0], no = 'SH-900' + (SH.length + 1), its = a.p_lines.map(function (l) { var z = x.items[l.i]; return { line: l.i, itemId: z.itemId, cat: z.cat, desc: z.desc, qty: l.qty, weight: Math.round(z.weight * l.qty / z.qty * 1000) / 1000, length: z.length, color: l.color }; }); SH.unshift({ id: SH.length + 1, shipment_number: no, order_number: x.order_number, customer_name: x.business_name, items: its, total_units: its.reduce(function (t, y) { return t + y.qty; }, 0), total_weight: its.reduce(function (t, y) { return t + y.weight; }, 0), status: 'יצא', shipped_at: new Date().toISOString(), shipped_by: 'בודק', notes: a.p_reason }); x.status = 'סופק'; x.revision++; return J({ ok: true, shipment_number: no }); }
    return f0.apply(this, arguments);
  };
  var wins = [], blocked = false;
  function fakeOpen() { if (blocked) return null; var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;width:794px;height:1123px;border:0;background:#fff;z-index:2147483000;visibility:hidden'; document.body.appendChild(f); var w = f.contentWindow; w.close = function () { f.dataset.closed = '1'; }; wins.push(f); return w; }
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, L = [], P = 0, F = 0, out;
  function ok(n, v, d) { v ? P++ : F++; L.push((v ? 'PASS ' : 'FAIL ') + n + (v ? '' : ' | ' + JSON.stringify(d))); if (out) out.textContent = L.join('\n'); }
  var txt = function (f) { return f.contentDocument.body.innerText; }, all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  async function start() {
    for (var i = 0; i < 100 && !(window.KlilPurchase && KlilPurchase.printShip && window.klilBuildShipNoteHtml && window.KlilSync && document.querySelector('.item-row')); i++) await sleep(200);
    await sleep(3000); window.open = fakeOpen; await KlilSync.pullOrders(); await sleep(500);
    var df = document.getElementById('klilSyncDiffOverlay'); if (df) df.remove();
    if (SHOW) { var part = SHOW === 'notepart', od = ordersRepository.filter(function (x) { return x.orderNumber === 'KG-9201'; })[0]; var s = { shipment_number: 'SH-9002', order_number: 'KG-9201', customer_name: od.businessName, shipped_at: new Date().toISOString(), items: IT.slice(0, part ? 2 : 3).map(function (x, i) { var q = part && !i ? 5 : x.qty; return { line: i, itemId: x.itemId, cat: x.cat, desc: x.desc, qty: q, weight: x.weight * q / x.qty, length: x.length, color: x.color }; }) }; s.total_weight = s.items.reduce(function (t, x) { return t + x.weight; }, 0); var h = window.klilBuildShipNoteHtml(od, s); document.open(); document.write(h); document.close(); return; }
    out = document.createElement('pre'); out.id = 'testOut'; out.setAttribute('role', 'log'); out.style.cssText = 'position:fixed;left:0;bottom:0;z-index:2147483647;background:#fff;color:#000;font:11px monospace;margin:0;padding:4px;direction:ltr;width:100%;white-space:pre-wrap'; document.body.appendChild(out);
    await KlilPurchase.ship('KG-9201'); await sleep(700);
    var b = all('#klilPurDlg button').filter(function (x) { return x.textContent.trim() === 'הפק תעודת משלוח'; })[0]; ok('the button says הפק תעודת משלוח', !!b, all('#klilPurDlg button').map(function (x) { return x.textContent; }));
    ok('the old words are gone', !/(^|[^י])רשום יציאה|רישום פנימי/.test(document.getElementById('klilPurDlg').innerText));
    b.click(); await sleep(1800); var f = wins[0], t = f && txt(f); ok('one press: one exit recorded, one note opened', calls.length === 1 && wins.length === 1, [calls.length, wins.length]);
    ok('customer, address, order, note number, contact', /Sample Ltd לדוגמה/.test(t) && /רחוב הדוגמה 1/.test(t) && /KG-9201/.test(t) && /תעודת משלוח SH-9002/.test(t) && /פרויקט לדוגמה/.test(t), t);
    ok('every line: description, colour, length, bars, weight', /150T/.test(t) && /9005 שחור/.test(t) && /9016 לבן/.test(t) && /ללא ציפוי/.test(t) && /7\.00/.test(t) && /310\.40/.test(t) && /96\.75/.test(t) && /61\.20/.test(t), t);
    ok('totals', /50/.test(all('tr.tot', f.contentDocument)[0].innerText) && /468\.35/.test(all('tr.tot', f.contentDocument)[0].innerText), all('tr.tot', f.contentDocument)[0].innerText);
    ok('no prices anywhere', !/₪|מחיר|מע"מ \d|לתשלום/.test(t), t); ok('profile pictures', all('td.img img', f.contentDocument).length === 3 && all('td.img img', f.contentDocument).every(function (x) { return x.naturalWidth > 0; }), all('td.img img', f.contentDocument).map(function (x) { return x.naturalWidth; }));
    ok('logo loaded', all('img.logo', f.contentDocument)[0].naturalWidth > 0); ok('receiver: full name, role, then signature', all('.dsign div', f.contentDocument).map(function (x) { return x.textContent; }).join() === 'שם הנהג,שם מלא של המקבל,תפקיד,חתימה'); ok('no partial words on a full note', !/אספקה חלקית|הוזמנו/.test(t));
    ok('fits A4 width', f.contentDocument.documentElement.scrollWidth <= 794, f.contentDocument.documentElement.scrollWidth);
    await KlilPurchase.ship('KG-9202'); await sleep(700); KlilPurchase.dlgQty(0, 5); await sleep(300); all('#klilPurDlg button').filter(function (x) { return /תעודת משלוח/.test(x.textContent); })[0].click(); await sleep(500); ok('partial without a reason: nothing recorded, no window', calls.length === 1 && wins.length === 1, [calls.length, wins.length]);
    KlilPurchase.shipReason('הלקוח ביקש'); failShip = true; KlilPurchase.doShip(); await sleep(1000); ok('server refused: the window closes, the exit dialog stays', wins[1].dataset.closed === '1' && !!document.querySelector('#klilPurDlg .box')); failShip = false;
    KlilPurchase.doShip(); await sleep(1800); var t2 = txt(wins[2]); ok('partial note: ordered and shipped', /אספקה חלקית/.test(t2) && /הוזמנו/.test(t2) && /129\.33/.test(t2) && !/הלקוח ביקש/.test(t2), t2);
    openLargeOrderViewEditModal('KG-9203'); await sleep(1800); var pb = all('#klilOrderPurchase button').filter(function (x) { return x.textContent.trim() === 'הדפס' && /SH-9001/.test(x.closest('tr').textContent); })[0]; ok('a supplied order has the print button', !!pb); if (pb) { pb.click(); await sleep(1000); ok('the old exit opens as a note', /תעודת משלוח SH-9001/.test(txt(wins[3])) && calls.length === 3, calls.length); }
    closeLargeOrderViewEditModal(); blocked = true; await KlilPurchase.printShip('SH-9001', 'KG-9203'); await sleep(300); ok('blocked window: a clear message', /חסם את חלון ההדפסה/.test(document.body.innerText)); blocked = false;
    var oh = window.klilBuildOrderPrintHtml(ordersRepository[0]); ok('order print still whole', /אישור הזמנה KG-/.test(oh) && /סיכום לתשלום/.test(oh) && /klil-logo-full/.test(oh) && /table\.lines/.test(oh)); ok('no page errors', !window.__testErrors.length, window.__testErrors);
    L.push('SUMMARY width ' + innerWidth + ': ' + P + ' pass, ' + F + ' fail. DONE'); out.textContent = L.join('\n');
  }
  function go() { start().catch(function (e) { ok('script', false, String(e && e.stack || e).slice(0, 300)); L.push('DONE'); if (out) out.textContent = L.join('\n'); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
