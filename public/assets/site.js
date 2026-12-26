(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (t, txt, cls) => { const e = document.createElement(t); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
  const params = new URLSearchParams(location.search);
  const PHONE = '(+91-22) 4355 0900';

  const menu = $('.menu'), nav = $('#nav');
  menu.addEventListener('click', () => menu.setAttribute('aria-expanded', nav.classList.toggle('open')));

  // Services and Company menus: click or keyboard, one open at a time
  const drops = $$('.drop'), shut = keep => drops.forEach(d => { if (d !== keep) { d.classList.remove('open'); $('button', d).setAttribute('aria-expanded', false); } });
  drops.forEach(d => $('button', d).addEventListener('click', () => { shut(d); $('button', d).setAttribute('aria-expanded', d.classList.toggle('open')); }));
  document.addEventListener('click', e => { if (!e.target.closest('.drop')) shut(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { const o = $('.drop.open'); shut(); if (o) $('button', o).focus(); } });

  const tabs = $$('.tabs [role=tab]'), pick = t => tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
  tabs.forEach((t, i) => { t.addEventListener('click', () => pick(t)); t.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { const n = tabs[(i + k + tabs.length) % tabs.length]; pick(n); n.focus(); } }); });

  $$('.picks button').forEach(b => b.addEventListener('click', () => {
    $$('.picks button').forEach(x => x.setAttribute('aria-pressed', x === b));
    $$('[data-a]').forEach(x => { x.hidden = x.dataset.a !== b.dataset.i; });
  }));

  // Remember which advert brought the visitor, for this tab only, so the enquiry can be credited to it
  const advert = () => { try { return sessionStorage.getItem('advert') || ''; } catch { return ''; } };
  if (params.get('utm_source')) try { sessionStorage.setItem('advert', params.get('utm_source').slice(0, 40)); } catch { /* private mode */ }

  // Demo mode only (npm run demo): the server adds a notice, and the quote form can fill itself in
  const notice = $('.demobar');
  if (notice && self !== top) notice.remove();
  if (notice && $('form.steps')) {
    const b = el('button', 'Fill in a sample customer', 'btn line'), form = $('form.steps'); b.type = 'button'; form.before(b); b.style.marginBottom = '1.5rem';
    b.addEventListener('click', () => {
      const v = { origin: 'Pune, India', destination: 'Hamburg, Germany', commodity: 'Machined valve parts', ready_date: new Date(Date.now() + 5 * 864e5).toLocaleDateString('en-CA'), weight: 4200, volume: 11.5, packages: '12 pallets', incoterm: 'CIF', name: 'Riya Sample', company: 'Demo Valves Manufacturing (fictional)', email: 'riya@example.com', phone: '00000 00000', message: 'Please include door pick-up in Pune.' };
      for (const k in v) form.elements[k].value = v[k];
      if (!form.elements.service.value) form.querySelector('[value=sea-freight]').checked = true;
      form.dispatchEvent(new Event('change')); b.textContent = 'Sample customer filled in';
    });
  }

  // ---- Forms
  const check = scope => {
    let first;
    $$('input,select,textarea', scope).forEach(i => {
      if (i.closest('[hidden]')) return;
      const ok = i.checkValidity(); i.classList.toggle('bad', !ok); i.setAttribute('aria-invalid', !ok);
      if (!ok && !first) first = i;
    });
    return first;
  };
  const say = (i, form) => {
    const name = i.type === 'radio' ? 'a service' : (form.querySelector(`label[for="${i.id}"]`)?.firstChild.textContent.trim().toLowerCase() || 'this field');
    if (i.id === "origin" || i.id === "destination") return `Please say where the cargo is ${i.id === "origin" ? "coming from" : "going to"}.`;
    return i.validity.valueMissing ? `Please ${i.type === 'radio' ? 'choose' : 'fill in'} ${name}.` : i.type === 'email' ? 'That email address looks incomplete.' : `Please check ${name}.`;
  };
  $$('form[data-api]').forEach(form => {
    const err = $('.err', form), fail = m => { err.textContent = m; err.hidden = !m; };
    const steps = $$('[data-step]', form); let at = 0;
    const show = (n, focus) => {
      at = n; steps.forEach((s, i) => { s.hidden = i !== n; }); $$('.prog li', form).forEach((l, i) => l.classList.toggle('on', i <= n));
      $('[data-back]', form).hidden = !n; $('[data-next]', form).hidden = n === steps.length - 1; $('[data-send]', form).hidden = n !== steps.length - 1; fail('');
      if (focus) { const i = $('input:not([type=radio])', steps[n]) || $('input', steps[n]); i.focus({ preventScroll: true }); form.scrollIntoView({ block: 'start' }); }
    };
    const branch = () => { const v = form.elements.service?.value; $$('[data-for]', form).forEach(d => { d.hidden = !d.dataset.for.split(' ').includes(v); }); };
    const next = () => { const bad = check(steps[at]); if (bad) { fail(say(bad, form)); bad.focus(); return false; } show(at + 1, true); return true; };
    if (steps.length) {
      const s = $$('[name=service]', form).find(r => r.value === params.get('service')); if (s) s.checked = true;
      for (const k of ['origin', 'destination', 'weight', 'volume', 'packages']) if (params.get(k)) form.elements[k].value = params.get(k);
      form.addEventListener('change', branch); branch(); show(s ? 1 : 0);
      $('[data-next]', form).addEventListener('click', next); $('[data-back]', form).addEventListener('click', () => show(at - 1, true));
    }
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (steps.length && at < steps.length - 1) return void next();
      const bad = check(steps.length ? steps[at] : form); if (bad) { fail(say(bad, form)); return bad.focus(); }
      fail(''); const btn = $('[data-send]', form) || $('button.btn', form); btn.disabled = true;
      $$('[data-for][hidden] input', form).forEach(i => { i.value = ''; });
      try {
        const r = await fetch('/api/enquiry', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), source: advert() }) });
        const j = await r.json(); if (!r.ok) throw Object.assign(new Error(j.error), { known: true });
        const d = el('div', null, 'done'); d.tabIndex = -1; d.append(el('h2', form.elements.type.value === 'quote' ? 'Quote request received' : 'Enquiry received'));
        const p = el('p', 'Your reference is '); p.append(el('b', j.ref), '. Please quote it if you call ' + PHONE + '.'); d.append(p); if ($('.demobar')) { if (form.previousElementSibling?.matches('button')) form.previousElementSibling.remove(); const a = el('a', 'See it in the dashboard', 'btn'); a.href = '/dashboard#enquiry'; d.append(a); }
        form.replaceChildren(d); d.focus(); d.scrollIntoView({ block: 'center' });
      } catch (x) { fail(x.known ? x.message : `We could not send this. Your details are still here: try again, or call ${PHONE}.`); btn.disabled = false; }
    });
  });

  // ---- Tracking
  const out = $('#track-out'), ref = params.get('ref');
  if (out && ref) (async () => {
    $('#t2').value = ref; out.replaceChildren(el('p', 'Looking up ' + ref + '…'));
    const day = d => new Date(d + (d.length === 10 ? 'T00:00' : '')).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    try {
      const r = await fetch('/api/track?ref=' + encodeURIComponent(ref)); const s = await r.json();
      if (!r.ok) { out.replaceChildren(el('h2', r.status === 404 ? 'No shipment with that reference' : 'Tracking is busy'), el('p', r.status === 404 ? `Check the reference for typing errors, or call ${PHONE} with your bill of lading number.` : s.error)); return; }
      const wrap = el('div', null, 'ship'), as = el('aside'), dl = el('dl');
      [['Reference', s.ref], ['From', s.origin], ['To', s.destination], ['Mode', s.mode], ['Expected arrival', s.eta ? day(s.eta) : 'To be confirmed']].forEach(([a, b]) => dl.append(el('dt', a), el('dd', b))); as.append(dl);
      const right = el('div'); right.append(el('h2', s.events[0]?.status || 'Booked'));
      const ol = el('ol', null, 'log'); s.events.forEach(v => { const l = el('li'); l.append(el('b', v.status), el('span', [v.location, day(v.date)].filter(Boolean).join(', '))); if (v.note) l.append(el('p', v.note)); ol.append(l); });
      right.append(s.events.length ? ol : el('p', 'The first update will appear here once the cargo is collected.')); wrap.append(as, right); out.replaceChildren(wrap);
    } catch { out.replaceChildren(el('h2', 'Tracking is not reachable right now'), el('p', `Please try again shortly, or call ${PHONE}.`)); }
  })();

  // ---- Calculator
  const tb = $('#rows tbody');
  if (tb) {
    let unit = 'cm'; const n = (x, d = 0) => x.toLocaleString('en-IN', { maximumFractionDigits: d });
    const add = v => { const tr = el('tr'); ['Length', 'Width', 'Height', 'Pieces', 'Kg each'].forEach((l, i) => { const td = el('td'), inp = el('input'); inp.type = 'number'; inp.min = 0; inp.step = i === 3 ? 1 : 'any'; inp.inputMode = 'decimal'; inp.value = v[i]; inp.setAttribute('aria-label', l); td.append(inp); tr.append(td); }); const td = el('td'), b = el('button', 'Remove'); b.type = 'button'; b.addEventListener('click', () => { if (tb.rows.length > 1) tr.remove(); else $$('input', tr).forEach(i => { i.value = ''; }); calc(); }); td.append(b); tr.append(td); tb.append(tr); };
    const calc = () => {
      let cbm = 0, kg = 0, pcs = 0; const f = unit === 'cm' ? 1 : 2.54;
      for (const tr of tb.rows) { const [l, w, h, q, k] = $$('input', tr).map(i => Math.max(0, +i.value || 0)); cbm += l * w * h * f ** 3 * q / 1e6; kg += k * q; pcs += q; }
      const air = Math.max(kg, cbm * 1e6 / 6000), wm = Math.max(cbm, kg / 1000);
      $('#r-cbm').textContent = n(cbm, 2) + ' CBM'; $('#r-kg').textContent = n(kg) + ' kg'; $('#r-air').textContent = n(Math.ceil(air * 2) / 2, 1) + ' kg'; $('#r-wm').textContent = n(wm, 2);
      const box = [['20 ft container', 28, 28000], ['40 ft container', 58, 26500], ['40 ft high cube', 68, 26500]].find(b => cbm <= b[1] && kg <= b[2]);
      const full = box ? cbm / box[1] : 1; $('#fill').style.width = Math.min(100, full * 100) + '%'; $('#fit').textContent = box ? `${box[0]}, ${Math.round(full * 100)}% of volume` : 'More than one container';
      $('#advice').textContent = !cbm ? 'Enter your cargo size to see what fits.' : !box ? 'This needs more than one container. Ask us for a loading plan.' : cbm < 15 && kg < 15000 ? 'LCL is likely to be cheaper than a full container at this size.' : 'A full container is likely to be worth it at this size.';
      const q = new URLSearchParams(); if (cbm) q.set('volume', cbm.toFixed(2)); if (kg) q.set('weight', Math.round(kg)); if (pcs) q.set('packages', pcs + ' pieces'); $('#toquote').href = 'quote.html?' + q;
    };
    add([120, 80, 110, 6, 240]); calc(); tb.addEventListener('input', calc); $('#add').addEventListener('click', () => { add(['', '', '', 1, '']); $('input', tb.lastChild).focus(); calc(); });
    $$('[data-unit]').forEach(b => b.addEventListener('click', () => { if (b.dataset.unit === unit) return; const k = b.dataset.unit === 'in' ? 1 / 2.54 : 2.54; unit = b.dataset.unit; $$('[data-unit]').forEach(x => x.setAttribute('aria-pressed', x === b)); for (const tr of tb.rows) $$('input', tr).slice(0, 3).forEach(i => { if (i.value) i.value = +(i.value * k).toFixed(1); }); calc(); }));
  }
})();
