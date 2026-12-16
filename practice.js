const PRACTICE = (() => { try { return localStorage.getItem('woahPosPractice') === '1'; } catch (e) { return false; } })();
const SIM = (() => {
  const KEY = 'woahPosSim';
  const PAY = { cash: 'CASH', qris: 'QRIS', xendit: 'CARD (XENDIT)', transfer: 'TRANSFER', later: 'NOT YET PAID', foc: 'FOC' };
  const PAYTEXT = { cash: 'Cash', qris: 'QRIS', xendit: 'Card (Xendit)', transfer: 'Bank transfer' };
  const METHODS = ['CASH', 'QRIS', 'CARD (XENDIT)', 'TRANSFER', 'NOT YET PAID', 'FOC'];
  const PHOTO = ['qris', 'xendit', 'transfer'];
  let S = null;
  function get() { if (S) return S; try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; } if (!S) S = { days: {}, orders: null, seq: 9000, done: {} }; return S; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function reset() { S = null; try { localStorage.removeItem(KEY); Object.keys(localStorage).filter(k => k.indexOf('P.') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) {} }
  function wait(x) { return new Promise((ok, bad) => setTimeout(() => x instanceof Error ? bad(x) : ok(JSON.parse(JSON.stringify(x))), 250)); }
  function err(t) { return new Error(t); }
  function me() { return (typeof ME !== 'undefined' && ME && ME.name) || 'You'; }
  function brand(n) { return /soap/i.test(n || '') ? 'SOAP' : 'WOAH'; }
  function nm(x) { return [x.product, x.colour, x.fit, x.size].filter(Boolean).join(' '); }
  function today() { return (typeof D !== 'undefined' && D && D.today) || 'Today'; }

  function line(l) {
    if (l.custom) { const n = String(l.custom).trim(); if (!n) throw err('Type a name for the extra item.'); return { product: n, colour: '', fit: '', size: '', item: l.misc ? 'Miscellaneous' : '', key: '', price: Math.max(0, Math.round(Number(l.price) || 0)) }; }
    const p = D.products.find(x => x.key === l.key); if (!p) throw err('One item isn\'t in Dom\'s sheet any more. Refresh the page and add it again.');
    const v = p.variants.find(x => (x.colour || '') === (l.colour || '') && (x.fit || '') === (l.fit || '') && (x.size || '') === (l.size || ''));
    if (!v) throw err(p.name + ': that size/colour isn\'t in Dom\'s sheet any more. Refresh the page.');
    return { product: p.name, colour: v.colour, fit: v.fit, size: v.size, item: v.item, key: p.key, price: v.price, preorder: !!p.preorder };
  }
  function dayOut(name) {
    const d = get().days[name || today()];
    if (!d) return null;
    const sales = d.sales.map(s => {
      const x = Object.assign({}, s, { total: 0, n: s.items.length, nx: 0, dom: true });
      s.items.forEach(i => { if (i.cancelled) x.nx++; else x.total += i.amount; if (i.kind === 'Sale' && !s.dom) x.dom = false; });
      x.status = x.nx === 0 ? 'OK' : x.nx === x.n ? 'Cancelled' : 'Part cancelled';
      return x;
    });
    const sum = {}; METHODS.forEach(m => sum[m] = { n: 0, amount: 0 });
    const live = sales.filter(s => s.status !== 'Cancelled');
    live.forEach(s => { sum[s.pay].n++; sum[s.pay].amount += s.total; });
    const toDom = live.filter(s => !s.dom && s.pay !== 'NOT YET PAID').reduce((a, s) => a + s.items.filter(i => !i.cancelled && i.item).length, 0);
    sales.forEach((x, i) => { x.sent = !!d.sales[i].dom; });
    return { name: d.name, revisit: (get().revisit || {})[d.name] || null, sales: sales.slice().reverse(), sum, counted: d.counted || {}, check: d.check || { note: '', by: '', at: 0 }, toDom, sentDom: d.sentDom || '',
      count: live.filter(s => s.kind === 'Sale').length, paid: live.filter(s => s.pay !== 'NOT YET PAID').reduce((a, s) => a + s.total, 0),
      owed: live.filter(s => s.pay === 'NOT YET PAID').reduce((a, s) => a + s.total, 0), url: '' };
  }
  function addSale(id, kind, pay, by, note, items) {
    const s = get(), n = today();
    const d = s.days[n] || (s.days[n] = { name: n, sales: [], counted: {}, check: { note: '', by: '', at: 0 } });
    d.sales.push({ sale: id, at: Date.now(), kind, pay, by, note, dom: false, pre: items.map(i => (i.product.match(/WOAH-\d+/) || [])[0]).filter((x, i, a) => x && a.indexOf(x) === i), items });
    save();
  }
  function orders() {
    const s = get();
    if (!s.orders) {
      const ps = (D.products || []).filter(p => p.variants.some(v => v.price > 0));
      const pick = (i, pre) => { const p = ps[i % Math.max(1, ps.length)]; if (!p) return null; const v = p.variants.find(x => x.price > 0); return { product: p.name, colour: v.colour, fit: v.fit, size: v.size, qty: 1, price: v.price, type: pre ? 'Pre-order' : 'Buy now', status: pre ? 'Waiting for stock' : 'Received' }; };
      const mk = (no, name, phone, pay, paid, collect, items, status) => { items = items.filter(Boolean); return { order: no, placed: Date.now() - 86400000, name, email: '', phone, pay, paid, proof: '', collect, status, total: items.reduce((a, i) => a + i.price * i.qty, 0), notes: 'Practice order', items }; };
      const sf = (D.settings.collect || {}).spirit || 'Spirit Friday', sh = (D.settings.collect || {}).shanti || 'Shanti House';
      s.orders = [
        mk('WOAH-9001', 'Maya Practice', '6281200000001', 'Card / e-wallet (Xendit)', 'Yes', sf, [pick(0), pick(1)], 'Ready to collect'),
        mk('WOAH-9002', 'Kai Example', '6281200000002', 'Cash at pick-up', 'No', sh, [pick(2)], 'Ready to collect'),
        mk('WOAH-9003', 'Lena Sample', '6281200000003', 'QRIS', 'Proof sent', sf, [pick(3)], 'Ready to collect'),
        mk('WOAH-9004', 'Tom Testing', '6281200000004', 'Cash at pick-up', 'No', sf, [pick(4, true)], 'Waiting for stock')];
      save();
    }
    return s.orders;
  }

  function sale(req) {
    const x = req.sale || {}, s = get(), id = String(x.id || '');
    if (s.done[id]) return s.done[id];
    const pay = String(x.pay || ''); if (!PAY[pay]) throw err('Pick how they paid.');
    const lines = Array.isArray(x.lines) ? x.lines : [];
    const don = Math.max(0, Math.round(Number(String(x.donation == null ? '' : x.donation).replace(/[^\d]/g, '')) || 0));
    if (!lines.length && !don) throw err('The cart is empty.');
    if (don && (pay === 'later' || pay === 'foc')) throw err('A donation has to be paid: pick Cash, QRIS, Card or Transfer (or take the donation out).');
    const nowL = lines.filter(l => !l.pre), preL = lines.filter(l => l.pre);
    const reason = String(x.reason || '').trim(), owes = String(x.owes || '').trim();
    if (pay === 'foc' && preL.length) throw err('FOC can\'t include pre-orders. Take the pre-order items out or pick another payment.');
    if (pay === 'foc' && !reason) throw err('Say why it\'s free (FOC).');
    if (pay === 'later' && nowL.length && !owes) throw err('Type who still has to pay (name and phone).');
    if (PHOTO.includes(pay) && !x.photo) throw err('Take a photo of the payment with your phone first, then tick the box.');
    let buyer = null;
    if (preL.length) {
      const b = x.buyer || {}; buyer = { name: String(b.name || '').trim(), phone: String(b.phone || '').replace(/\D/g, ''), email: String(b.cemail || '').trim() };
      if (buyer.name.length < 2) throw err('Type the buyer\'s name (for the pre-order).');
      if (!/@/.test(buyer.email) && buyer.phone.length < 8) throw err('Type the buyer\'s phone or email, so we can tell them when the pre-order arrives.');
      if (!D.settings.collect[x.collect]) throw err('Pick where they\'ll collect the pre-order.');
    }
    const by = me() + (x.helper ? ' + ' + String(x.helper).trim() : '');
    const photoNote = PHOTO.includes(pay) ? 'Payment photo on ' + me() + '\'s phone' : '';
    const note = [pay === 'later' && nowL.length ? 'Owes: ' + owes : String(x.note || '').trim(), photoNote].filter(Boolean).join(' · ');
    const items = nowL.map(l => {
      const v = line(l), qty = Math.max(1, Math.min(50, Math.floor(Number(l.qty) || 1))), full = v.price * qty;
      const disc = pay === 'foc' ? full : Math.max(0, Math.min(full, Math.round(Number(l.discount) || 0)));
      const why = pay === 'foc' ? 'FOC: ' + reason : String(l.reason || '').trim();
      if (disc > 0 && !why) throw err('Give a reason for the discount on ' + v.product + '.');
      return { product: nm(v), item: v.item, qty, amount: full - disc, discount: disc, reason: disc ? why : '', brand: brand(v.product), kind: 'Sale', cancelled: false };
    });
    const res = { sale: id };
    if (preL.length) {
      const pre = preL.map(l => { const v = line(l); if (l.hold) { const q = Math.max(1, Math.min(20, Math.floor(Number(l.qty) || 1))), d = Math.max(0, Math.min(v.price * q, Math.round(Number(l.discount) || 0))); if (d && !String(l.reason || '').trim()) throw err('Give a reason for the discount on ' + v.product + '.'); return Object.assign(v, { qty: q, hold: true, disc: d, why: String(l.reason || '').trim() }); } if (!v.preorder) throw err(v.product + ' isn\'t open for pre-orders.'); if (!(v.price > 0)) throw err(v.product + ' has no price yet in Dom\'s sheet.'); return Object.assign(v, { qty: Math.max(1, Math.min(20, Math.floor(Number(l.qty) || 1))) }); });
      const order = 'WOAH-' + (++s.seq + 100), paidNow = pay !== 'later';
      orders().push({ order, placed: Date.now(), name: buyer.name, email: buyer.email, phone: buyer.phone, pay: paidNow ? PAYTEXT[pay] + ' (at the stall)' : 'Cash at pick-up', paid: paidNow ? 'Yes' : 'No', proof: '',
        collect: D.settings.collect[x.collect], status: pre.every(l => l.hold) ? 'Ready to collect' : 'Waiting for stock', total: pre.reduce((a, l) => a + l.price * l.qty - (l.disc || 0), 0), notes: 'Practice order',
        items: pre.map(l => ({ product: l.product, colour: l.colour, fit: l.fit, size: l.size, qty: l.qty, price: l.price, type: l.hold ? 'Buy now' : 'Pre-order', status: l.hold ? 'Ready to collect' : 'Waiting for stock' })) });
      if (paidNow) pre.forEach(l => items.push({ product: (l.hold ? 'Pick up later ' : 'Pre-order ') + order + ': ' + nm(l), item: l.item, qty: l.qty, amount: l.price * l.qty - (l.disc || 0), discount: l.disc || 0, reason: l.disc ? l.why : '', brand: brand(l.product), kind: l.hold ? 'Shop order' : 'Pre-order', cancelled: false }));
      Object.assign(res, { order, buyer: buyer.name, collect: D.settings.collect[x.collect], paidNow, preTotal: pre.reduce((a, l) => a + l.price * l.qty - (l.disc || 0), 0), hold: pre.some(l => l.hold), preOnly: pre.some(l => !l.hold) });
    }
    if (don) items.push({ product: 'Donation', item: '', qty: 1, amount: don, discount: 0, reason: x.keptChange ? 'Kept the change' : '', brand: '', kind: 'Donation', cancelled: false });
    if (items.length) addSale(id, items[0].kind, PAY[pay], by, note, items);
    res.total = items.reduce((a, i) => a + i.amount, 0); res.day = dayOut();
    s.done[id] = res; save();
    return res;
  }
  function collect(req) {
    const id = String(req.order || '').toUpperCase(), take = !!req.take, hand = !!req.collect, pay = String(req.pay || '');
    if (!take && !hand) throw err('Nothing to do: tick "Take payment" or "Hand over".');
    if (take && !PAYTEXT[pay]) throw err('Pick how they paid.');
    if (take && PHOTO.includes(pay) && !req.photo) throw err('Take a photo of the payment with your phone first, then tick the box.');
    const o = orders().find(x => x.order === id); if (!o) throw err('Order ' + id + ' not found.');
    if (take && o.paid === 'Yes') throw err('Order ' + id + ' is already marked paid.');
    if (hand && o.items.some(i => i.status === 'Waiting for stock') && !req.force) throw err('Some items are still "Waiting for stock". Hand over anyway?');
    const adj = req.prices || {}, don = take ? Math.round(Number(req.donation) || 0) : 0;
    if (!take && (Object.keys(adj).length || don)) throw err('A price change or donation goes with taking the payment.');
    if (don < 0 || don > 10000000) throw err('Check the donation amount.');
    if (take) {
      Object.keys(adj).forEach(k => {
        const i = o.items[Number(k)], raw = String(adj[k]).replace(/\D/g, ''), np = Number(raw);
        if (!i || i.status === 'Cancelled' || i.type === 'Donation') throw err('That item\'s price can\'t be changed.');
        if (!raw || np > 10000000) throw err('Check the new price.');
        i.price = np;
      });
      o.paid = 'Yes'; o.pay = PAYTEXT[pay] + ' (at pick-up)';
      const sale = o.items.filter(i => i.status !== 'Cancelled').map(i => ({ product: 'Shop order ' + id + ': ' + nm(i), item: '', qty: i.qty, amount: i.price * i.qty, discount: 0, reason: '', brand: brand(i.product), kind: 'Shop order', cancelled: false }));
      if (don) { sale.push({ product: 'Donation', item: '', qty: 1, amount: don, discount: 0, reason: 'At pick-up', brand: '', kind: 'Donation', cancelled: false }); o.items.push({ product: 'Donation', colour: '', fit: '', size: '', qty: 1, price: don, type: 'Donation', status: 'Received' }); }
      o.total = o.items.filter(i => i.status !== 'Cancelled').reduce((a, i) => a + i.price * i.qty, 0);
      addSale(id, 'Shop order', PAY[pay], me(), PHOTO.includes(pay) ? 'Payment photo on ' + me() + '\'s phone' : 'Buyer: ' + o.name, sale);
    }
    if (hand) o.status = 'Collected';
    save();
    return { ok: true, order: id, took: take, handed: hand, day: take ? dayOut() : null, donation: don };
  }
  // practice: same preview, sending only marks them on this phone
  function domSend(b) {
    const d = get().days[b.day]; if (!d) throw err('That selling day isn\'t in practice mode.');
    const VIA = { CASH: 'Cash', QRIS: 'QRIS', 'CARD (XENDIT)': 'Card', TRANSFER: 'Transfer', FOC: 'FOC' };
    const out = dayOut(b.day), rows = [], skipped = [], use = [];
    let already = 0;
    d.sales.forEach(s => {
      const x = out.sales.find(y => y.sale === s.sale); if (!x || x.status === 'Cancelled') return;
      s.items.forEach(i => {
        if (i.cancelled) return;
        const label = i.product + (i.qty > 1 ? ' ×' + i.qty : '');
        if (s.dom) { already++; return; }
        if (s.pay === 'NOT YET PAID') { skipped.push({ label, why: 'Not paid yet' }); return; }
        if (!i.item) { skipped.push({ label, why: 'Extra item, not in Dom\'s list: add it by hand or ask Dom' }); return; }
        const t = new Date(s.at);
        rows.push({ date: t.getDate() + '/' + (t.getMonth() + 1) + '/' + String(t.getFullYear()).slice(2), by: s.by, item: i.item, qty: i.qty, discount: i.discount || 0, via: VIA[s.pay] || s.pay, note: [i.reason, s.kind === 'Sale' ? '' : s.kind].filter(Boolean).join(' · '), receipt: s.sale, amount: i.amount, kind: s.kind, dup: false });
        if (!use.includes(s)) use.push(s);
      });
    });
    const warn = [];
    if (!out.check.at) warn.push('The end-of-day check for ' + out.name + ' isn\'t saved yet.');
    ['CASH', 'QRIS', 'CARD (XENDIT)', 'TRANSFER'].forEach(m => { if (out.counted[m] != null && out.counted[m] !== (out.sum[m] || {}).amount) warn.push(m + ': counted Rp ' + out.counted[m].toLocaleString('id-ID') + ' but the sales say Rp ' + ((out.sum[m] || {}).amount || 0).toLocaleString('id-ID') + '.'); });
    const preview = { day: out.name, rows, skipped, already, warn, total: rows.reduce((a, r) => a + r.amount, 0), domUrl: '', locked: locked(out) };
    if (!b.confirm) return { preview, day: out };
    if (preview.locked) throw err('The end-of-day check for ' + out.name + ' doesn\'t add up yet (it\'s in To confirm). Recount and save the check, or an admin confirms the difference with a note. Then send.');
    if (!rows.length) throw err('Nothing to send for ' + out.name + '.');
    use.forEach(s => { s.dom = true; });
    d.sentDom = me() + ' · practice · ' + rows.length + ' rows';
    save();
    return { sent: rows.length, added: rows.length, preview, day: dayOut(b.day) };
  }
  // doesn't add up -> "To confirm", like the real POS
  const COUNTED = ['CASH', 'QRIS', 'CARD (XENDIT)', 'TRANSFER'];
  function diffOf(out) { const d = {}; COUNTED.forEach(m => { const sys = (out.sum[m] || {}).amount || 0; if (out.counted[m] != null && out.counted[m] !== sys) d[m] = out.counted[m] - sys; }); return d; }
  function locked(out) { const d = diffOf(out); if (!Object.keys(d).length) return false; const rv = out.revisit; return !(rv && rv.state === 'accepted' && JSON.stringify(rv.diff) === JSON.stringify(d)); }
  function revisitDays() { const all = get().revisit || {}; return Object.keys(all).filter(n => all[n].state === 'revisit' && get().days[n]).map(n => Object.assign({ name: n }, all[n])).sort((a, b) => b.at - a.at); }
  function check(b) {
    const s = get(), d = s.days[b.day]; if (!d) throw err('That selling day isn\'t in practice mode.');
    const c = b.counted || {}; d.counted = {}; Object.keys(c).forEach(m => { if (c[m] !== '' && c[m] != null) d.counted[m] = Math.round(Number(c[m]) || 0); });
    const note = String(b.note || ''); d.check = { note, by: me(), at: Date.now() };
    const rv = s.revisit = s.revisit || {}, diff = diffOf(dayOut(b.day));
    if (b.mode === 'accept') {
      if (!(typeof ME !== 'undefined' && ME && ME.role === 'full')) throw err('Only an admin can confirm a check that doesn\'t add up.');
      if (!Object.keys(diff).length) delete rv[b.day];
      else { if (note.trim().length < 3) throw err('Write a note saying why the difference is OK.'); rv[b.day] = { state: 'accepted', by: me(), at: Date.now(), note, diff }; }
    } else if (Object.keys(diff).length) rv[b.day] = { state: 'revisit', by: me(), at: Date.now(), note, diff };
    else delete rv[b.day];
    save();
    return { day: dayOut(b.day), revisitDays: revisitDays() };
  }
  function refresh(name, why) {
    const out = dayOut(name); if (!out || !Object.keys(out.counted).length) return;
    const diff = diffOf(out), rv = get().revisit = get().revisit || {};
    if (!Object.keys(diff).length) { delete rv[name]; return; }
    const cur = rv[name]; if (cur && cur.state === 'accepted' && JSON.stringify(cur.diff) === JSON.stringify(diff)) return;
    rv[name] = { state: 'revisit', by: me(), at: Date.now(), note: why, diff };
  }
  // edit after checkout: rebuild items via sale()
  function edit(b) {
    const x = findAny(b), s = get(), admin = typeof ME !== 'undefined' && ME && ME.role === 'full';
    if (x.kind !== 'Sale') return editOrder(b, x, admin);
    if (!admin && x.by.split(' + ')[0] !== me()) throw err('Only the person who sold it (or an admin) can edit this sale.');
    if (x.dom) throw err('This sale is already in Dom\'s sheet, so it can\'t be edited here. Fix it in Dom\'s sheet by hand.');
    if (x.items.every(i => i.cancelled)) throw err('This sale is cancelled. Bring it back first, then edit it.');
    const why = String(b.why || '').trim(); if (why.length < 3) throw err('Say why you\'re editing this sale.');
    const e = b.edit || {}; if ((e.lines || []).some(l => l.pre)) throw err('Pre-orders can\'t be added in an edit. Make a new sale for them.');
    const tmp = 'EDTMP' + Date.now();
    sale({ sale: Object.assign({}, e, { id: tmp }) });
    delete s.done[tmp];
    const d = s.days[today()], i = d ? d.sales.findIndex(q => q.sale === tmp) : -1;
    if (i < 0) throw err('Nothing left in this sale. Use Cancel sale instead.');
    const t = d.sales.splice(i, 1)[0];
    const was = x.items.filter(q => !q.cancelled).map(q => (q.qty > 1 ? q.qty + '× ' : '') + q.product + ' Rp ' + q.amount.toLocaleString('id-ID')).join(', ') + ' · ' + x.pay;
    const old = (String(x.note || '').match(/Edited by .*/) || [''])[0];
    x.items = t.items; x.pay = t.pay; x.by = String(e.seller || '').trim() || x.by;
    x.note = [t.note, 'Edited by ' + me() + ': ' + why + ' (was: ' + was + ')', old].filter(Boolean).join(' · ');
    refresh(b.day, 'A sale was edited after the check: recount.');
    save();
    return { day: dayOut(b.day), revisitDays: revisitDays() };
  }
  function findAny(req) {
    const d = get().days[req.day]; if (!d) throw err('That selling day isn\'t in practice mode.');
    const x = d.sales.find(s => s.sale === req.sale); if (!x) throw err('Sale not found. Refresh the page.');
    return x;
  }
  function find(req) {
    const x = findAny(req);
    if (x.kind !== 'Sale') throw err('Pre-orders and shop orders are changed in the Orders tab.');
    return x;
  }
  // pre-order / shop / website order sales: qty, price paid, how they paid
  function editOrder(b, x, admin) {
    if (!admin && x.by.split(' + ')[0] !== me()) throw err('Only the person who sold it (or an admin) can edit this sale.');
    if (x.dom && !admin) throw err('This sale is already in Dom\'s sheet. Ask an admin to edit it (their edit changes Dom\'s sheet too).');
    if (x.items.every(i => i.cancelled)) throw err('This sale is cancelled. Bring it back first, then edit it.');
    const why = String(b.why || '').trim(); if (why.length < 3) throw err('Say why you\'re editing this sale.');
    const e = b.edit || {}, LAB = { cash: 'CASH', qris: 'QRIS', xendit: 'CARD (XENDIT)', transfer: 'TRANSFER' }, pay = e.pay ? LAB[e.pay] : '';
    if (e.pay && !pay) throw err('Pick how they paid.');
    const payChanged = !!pay && pay !== x.pay;
    if (payChanged && ['qris', 'xendit', 'transfer'].includes(e.pay) && !e.photo) throw err('Take a photo of the payment with your phone first, then tick the box.');
    const was = x.items.filter(q => !q.cancelled).map(q => (q.qty > 1 ? q.qty + '× ' : '') + q.product + ' Rp ' + q.amount.toLocaleString('id-ID')).join(', ') + ' · ' + x.pay;
    let changed = payChanged;
    (e.lines || []).forEach(l => {
      const it = x.items[Number(l.i)]; if (!it || it.cancelled) throw err('Refresh the page and try again.');
      const q = it.kind === 'Donation' ? 1 : Math.round(Number(l.qty)), raw = String(l.amount == null ? '' : l.amount).replace(/\D/g, ''), a = Math.round(Number(raw));
      if (!(q >= 1 && q <= 500)) throw err('Check the quantity.');
      if (raw === '' || a > 10000000) throw err('Check the amount paid.');
      if (q !== it.qty || a !== it.amount) { it.qty = q; it.amount = a; it.discount = 0; changed = true; }
    });
    if (admin && String(e.seller || '').trim() && String(e.seller).trim() !== x.by) { x.by = String(e.seller).trim(); changed = true; }
    if (!changed) throw err('Nothing was changed.');
    if (payChanged) x.pay = pay;
    const old = (String(x.note || '').match(/Edited by .*/) || [''])[0], base = String(x.note || '').replace(/(^| · )Edited by .*/, '');
    x.note = [base, 'Edited by ' + me() + ': ' + why + ' (was: ' + was + ')', old].filter(Boolean).join(' · ');
    refresh(b.day, 'A sale was edited after the check: recount.');
    save();
    return { day: dayOut(b.day), revisitDays: revisitDays() };
  }
  function run(b) {
    try {
      const a = b.action;
      if (a === 'posSale') return wait(sale(b));
      if (a === 'posOrders') return wait({ orders: orders().filter(o => o.status !== 'Collected' && o.status !== 'Cancelled'), at: Date.now() });
      if (a === 'posCollect') return wait(collect(b));
      if (a === 'posDay') { const n = b.day || today(); return wait({ day: dayOut(n), days: Object.keys(get().days).reverse(), today: today(), revisitDays: revisitDays() }); }
      if (a === 'posVoid') { const x = find(b); x.items.forEach(i => { if (i.kind === 'Sale' || i.kind === 'Donation') i.cancelled = !b.undo; }); refresh(b.day, 'A sale was ' + (b.undo ? 'brought back' : 'cancelled') + ' after the check: recount.'); save(); return wait({ day: dayOut(b.day), revisitDays: revisitDays() }); }
      if (a === 'posEdit') return wait(edit(b));
      if (a === 'posDom') { const x = find(b); x.dom = !!b.on; save(); return wait({ day: dayOut(b.day) }); }
      if (a === 'posDomSend') return wait(domSend(b));
      if (a === 'posCheck') return wait(check(b));
      return wait(err('Not available in practice mode.'));
    } catch (e) { return wait(e); }
  }
  // stock used by practice sales (this phone only)
  function used(item) {
    let n = 0; Object.values(get().days).forEach(d => d.sales.forEach(s => { if (s.dom) return; s.items.forEach(i => { if (i.kind === 'Sale' && !i.cancelled && i.item === item) n += i.qty; }); }));
    return n;
  }
  return { run, dayOut, used, reset, revisitDays };
})();

if (PRACTICE) {
  const realCall = call;
  window.call = function (body, tries) {
    if (body && body.action === 'pos') return realCall(body, tries).then(d => { d.day = SIM.dayOut(d.today); d.revisitDays = SIM.revisitDays(); return d; });
    return SIM.run(body || {});
  };
}
function setPractice(on) {
  if (on && !confirm('Practice mode: real products and prices, but every sale, order and payment is pretend and stays on this phone. Start practising?')) return;
  try { localStorage.setItem('woahPosPractice', on ? '1' : '0'); } catch (e) {}
  location.reload();
}
function resetPractice() {
  if (!confirm('Clear all practice sales and orders on this phone and start fresh?')) return;
  SIM.reset(); location.reload();
}
