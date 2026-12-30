/* Shedify website → CRM connection.
   Sends quote requests, WhatsApp leads and newsletter sign-ups to Pete's CRM,
   and loads the public contact details Pete sets there. */
(function (global) {
  const CFG = global.SHEDIFY || {};
  const base = () => String(CFG.CRM_URL || '').replace(/\/$/, '');
  const CKEY = 'shedify_contact_2';
  let contact = Object.assign({}, CFG.contact || {});
  try { Object.assign(contact, JSON.parse(localStorage.getItem(CKEY) || '{}')); } catch (e) {}

  async function post(kind, data) {
    const res = await fetch(base() + '/api/submit.php', {
      method: 'POST', headers: { 'Content-Type': 'text/plain' }, // simple request: no CORS preflight
      body: JSON.stringify(Object.assign({ kind, page: location.pathname.split('/').pop() || 'index.html', hp: '' }, data))
    });
    let out = {}; try { out = await res.json(); } catch (e) {}
    if (!res.ok || !out.ok) throw new Error(out.error || 'Could not send');
    return out;
  }
  const ref = () => 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  const API = {
    contact: () => contact,
    ref,
    /* lead: { ref, name, email, phone, whatsapp, town, source, interest, design, note } */
    lead: l => post('lead', l),
    subscribe: (email, source) => post('subscribe', { email, source }),
    ready: fetch(base() + '/api/public.php', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => {
      if (j && j.contact) { Object.keys(j.contact).forEach(k => { if (j.contact[k]) contact[k] = j.contact[k]; }); try { localStorage.setItem(CKEY, JSON.stringify(contact)); } catch (e) {} }
      return contact;
    }).catch(() => contact)
  };
  global.Shedify = API;
})(window);
