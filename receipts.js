/* receipts for shop orders: used by the POS Collect tab (the Shop page has its own copy) */
(function () {
  if (!document.getElementById('rcCss')) { const st = document.createElement('style'); st.id = 'rcCss'; st.textContent = '  #rcOv { position: fixed; inset: 0; z-index: 1000; background: rgba(0,0,0,.55); display: none; align-items: center; justify-content: center; padding: 16px; }\n  #rcOv .rc-box { background: var(--card); border-radius: 14px; width: min(760px, 100%); height: min(92vh, 1000px); display: flex; flex-direction: column; overflow: hidden; }\n  #rcOv .rc-bar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; padding: 10px 12px; border-bottom: 1px solid var(--line); }\n  #rcOv .rc-bar .btn { padding: 7px 12px; border: 1px solid var(--line); border-radius: 8px; text-decoration: none; color: var(--ink); font-size: 14px; }\n  #rcOv iframe { flex: 1; border: 0; width: 100%; background: #eef2f4; }\n  #rcPrint { display: none; }\n  @media print { html.rc-printing body > *:not(#rcPrint) { display: none !important; } html.rc-printing #rcPrint { display: block; } html.rc-printing, html.rc-printing body { background: #fff !important; } }\n'; document.head.appendChild(st); }
})();
let RCDATA = null, RCLOGO = null;
function rcOpt(i) { return [i.colour, i.fit, i.size].filter(Boolean).join(' · '); }
function rcLogo() {
  if (RCLOGO) return Promise.resolve(RCLOGO);
  return fetch('img/logo-light.webp').then(r => r.blob()).then(b => new Promise(ok => { const f = new FileReader(); f.onload = () => ok(RCLOGO = f.result); f.readAsDataURL(b); })).catch(() => '');
}
function rcParts(os, logo) {
  const day = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const paid = o => o.paid === 'Yes' ? 'Paid' : o.paid === 'Proof sent' ? 'Payment being checked' : 'Not paid yet';
  const one = o => {
    const pre = o.items.some(i => i.type === 'Pre-order');
    return `<section class="r">
      <div class="hd">${logo ? `<img src="${logo}" alt="WOAH Festival">` : '<b>WOAH Festival</b>'}<div><div class="h1">Receipt</div><div class="no">${esc(o.order)}</div><div class="mu">${esc(day(o.placed))}</div></div></div>
      <div class="who"><b>${esc(o.name)}</b>${o.role ? ' · ' + esc(o.role) : ''}${o.phone ? '<br>+' + esc(o.phone) : ''}${o.email ? '<br>' + esc(o.email) : ''}</div>
      <table><tr><th>Item</th><th class="n">Qty</th><th class="n">Price</th><th class="n">Amount</th></tr>
      ${o.items.map(i => `<tr><td>${esc(i.product)}${rcOpt(i) ? ' <span class="mu">' + esc(rcOpt(i)) + '</span>' : ''}${i.type === 'Pre-order' ? ' <span class="tag">pre-order</span>' : ''}</td><td class="n">${i.qty}</td><td class="n">${rp(i.price)}</td><td class="n">${rp(i.price * i.qty)}</td></tr>`).join('')}
      <tr class="tot"><td colspan="3">Total</td><td class="n">${rp(o.total)}</td></tr></table>
      <div class="kv"><div><span>Payment</span>${esc(paid(o))}${o.pay ? ' · ' + esc(o.pay) : ''}</div><div><span>Collect at</span>${esc(o.collect || '–')}</div><div><span>Status</span>${esc(o.status)}</div></div>
      ${pre && o.status !== 'Collected' ? '<p class="mu">Pre-order: we will message you when it arrives. Show this receipt or your order number when you collect it.</p>' : ''}
      <div class="ft">WOAH Festival · World Ocean Ambassadors Hangout · Thank you for supporting WOAH</div></section>`;
  };
  const css = `.rcp{font-family:-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#14262e;padding:1px 12px}
    .rcp *{font-family:inherit !important;letter-spacing:normal;text-transform:none} .rcp b{color:#14262e !important}
    .rcp .r{background:#fff;max-width:640px;margin:20px auto;padding:28px 30px;border-radius:12px;page-break-after:always;break-after:page;box-sizing:border-box}
    .rcp .r:last-child{page-break-after:auto;break-after:auto}
    .rcp .hd{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;border-bottom:2px solid #14262e;padding-bottom:14px;margin-bottom:16px}
    .rcp .hd img{height:60px} .rcp .h1{font-size:22px;font-weight:700;text-align:right} .rcp .no{font-size:18px;font-weight:700;text-align:right;letter-spacing:.02em}
    .rcp .mu{color:#5d7079;font-size:13px} .rcp .hd .mu{text-align:right}
    .rcp .who{margin-bottom:16px;line-height:1.5} .rcp table{width:100%;border-collapse:collapse;font-size:14px}
    .rcp th{text-align:left;font-size:12px;font-weight:600;border-top:0;text-transform:uppercase !important;letter-spacing:.04em !important;color:#5d7079;border-bottom:1px solid #d5dee2;padding:6px 4px}
    .rcp td{padding:8px 4px;border-bottom:1px solid #eef2f4;vertical-align:top;color:#14262e} .rcp .n{text-align:right;white-space:nowrap}
    .rcp .tot td{font-weight:700;font-size:16px;border-bottom:0;border-top:2px solid #14262e}
    .rcp .tag{font-size:11px !important;border:1px solid #c9a227 !important;color:#8a6d00 !important;background:none !important;border-radius:4px !important;padding:0 4px !important;margin-left:4px}
    .rcp .kv{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:18px 0 10px;font-size:14px} .rcp .kv span{display:block;font-size:11px;text-transform:uppercase !important;letter-spacing:.04em !important;color:#5d7079}
    .rcp .ft{margin-top:22px;padding-top:10px;border-top:1px solid #d5dee2;font-size:12px;color:#5d7079;text-align:center}
    @media (max-width:520px){.rcp .r{padding:20px 16px}.rcp .kv{grid-template-columns:1fr 1fr}.rcp .hd img{height:44px}}
    @media print{.rcp{padding:0}.rcp .r{margin:0 auto;border-radius:0;padding:8mm 4mm;max-width:none}}`;
  return { css, body: `<div class="rcp">${os.map(one).join('')}</div>` };
}
function rcShow(os) {
  os = (os || []).filter(Boolean);
  if (!os.length) { alert('No orders in this list.'); return; }
  let ov = document.getElementById('rcOv');
  if (!ov) { ov = document.createElement('div'); ov.id = 'rcOv'; document.body.appendChild(ov); }
  ov.innerHTML = '<div class="rc-box"><div class="rc-bar"><b>Making the receipt…</b></div></div>';
  ov.style.display = 'flex';
  rcLogo().then(logo => {
    RCDATA = rcParts(os, logo);
    const name = os.length === 1 ? 'WOAH receipt ' + os[0].order : 'WOAH receipts';
    const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(name)}</title><style>body{margin:0;background:#eef2f4}${RCDATA.css}</style></head><body>${RCDATA.body}</body></html>`;
    ov.innerHTML = `<div class="rc-box"><div class="rc-bar"><b>${os.length} receipt${os.length > 1 ? 's' : ''}</b><span style="flex:1"></span>
      <button target="_self" class="main" onclick="rcPrint()">Print / Save as PDF</button>
      <a class="btn" id="rcDl" download="${esc(name)}.html">Download</a><button target="_self" onclick="document.getElementById('rcOv').style.display='none'">Close</button></div>
      <iframe id="rcFrame" title="Receipt"></iframe></div>`;
    document.getElementById('rcFrame').srcdoc = page;
    document.getElementById('rcDl').href = URL.createObjectURL(new Blob([page], { type: 'text/html' }));
  });
}
function rcPrint() {
  if (!RCDATA) return;
  let p = document.getElementById('rcPrint');
  if (!p) { p = document.createElement('div'); p.id = 'rcPrint'; document.body.appendChild(p); }
  p.innerHTML = `<style>${RCDATA.css}</style>${RCDATA.body}`;
  document.documentElement.classList.add('rc-printing');
  const done = () => { document.documentElement.classList.remove('rc-printing'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => { window.print(); setTimeout(done, 1500); }, 50);
}
