document.querySelector('form').addEventListener('submit', async e => {
  e.preventDefault(); const m = document.querySelector('.err'), pw = document.querySelector('#pw'); m.hidden = true;
  try {
    const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: pw.value }) });
    if (r.ok) return void location.assign('/dashboard' + location.hash);
    throw new Error((await r.json()).error);
  } catch (x) { m.textContent = x instanceof TypeError ? 'The server is not reachable. Please try again.' : x.message; m.hidden = false; pw.select(); }
});
