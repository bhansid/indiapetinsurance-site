/* Account pages: show/hide password, set a password for IDs made on this phone, and the ₹299 renewal. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  async function api(path, body, key) {
    const h = { 'X-Requested-With': 'XMLHttpRequest' };
    if (body) h['Content-Type'] = 'application/json';
    if (key) h['X-Pet-Key'] = key;
    let r; try { r = await fetch('/api/' + path, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: h, body: body ? JSON.stringify(body) : undefined }); }
    catch (e) { throw { error: 'You seem to be offline. Check your connection and try again.' }; }
    let j = null; try { j = await r.json(); } catch (e) {}
    if (!j) throw { error: 'Something went wrong. Please try again.' };
    if (!r.ok || !j.ok) throw j;
    return j;
  }

  // Show / hide password
  $$('.pwshow').forEach(b => b.addEventListener('click', () => {
    const i = document.getElementById(b.getAttribute('aria-controls')); if (!i) return;
    const show = i.type === 'password'; i.type = show ? 'text' : 'password';
    b.textContent = show ? 'Hide' : 'Show'; b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  }));

  // Owners who made an ID on this phone before accounts existed
  const claim = $('#claim');
  if (claim) {
    let draft = null, keys = [];
    try { draft = JSON.parse(localStorage.getItem('ipi-id-draft-v1') || 'null'); } catch (e) {}
    try { keys = Object.values(JSON.parse(localStorage.getItem('ipi-keys') || '{}')); } catch (e) {}
    if (draft && draft.petKey) keys.push(draft.petKey);
    keys = [...new Set(keys.filter(k => typeof k === 'string' && k))];
    if (keys.length) {
      claim.hidden = false;
      const m = $('#cl1'); if (draft && draft.oMobile) m.value = String(draft.oMobile).replace(/\D/g, '').slice(-10);
      m.addEventListener('input', () => { m.value = m.value.replace(/\D/g, '').slice(0, 10); });
      $('#claimForm').addEventListener('submit', async e => {
        e.preventDefault();
        const err = $('#clErr'), btn = e.target.querySelector('button.btn'); err.textContent = '';
        if (!/^[6-9]\d{9}$/.test(m.value)) { err.textContent = 'Enter the 10-digit mobile you used for the ID.'; m.focus(); return; }
        if ($('#cl2').value.length < 8) { err.textContent = 'Use at least 8 characters for the password.'; $('#cl2').focus(); return; }
        btn.disabled = true; btn.textContent = 'Setting up…';
        try { await api('auth.php', { action: 'claim', mobile: m.value, password: $('#cl2').value, keys }); location.href = '/account/'; }
        catch (x) { err.textContent = x.error || 'Could not set the password.'; btn.disabled = false; btn.textContent = 'Set password and log in'; }
      });
    }
  }

  // Renewal: ₹299 for 12 months, paid with Razorpay
  const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Snapchat|Line\/|LinkedInApp|; wv\)/i.test(navigator.userAgent || '');
  function loadCheckout() {
    return new Promise((res, rej) => {
      if (window.Razorpay) return res();
      const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.async = true;
      s.onload = () => window.Razorpay ? res() : rej(new Error('no Razorpay')); s.onerror = () => rej(new Error('blocked'));
      document.head.appendChild(s);
    });
  }
  $$('[data-renew]').forEach(btn => btn.addEventListener('click', async () => {
    const id = btn.dataset.renew, label = btn.textContent;
    const out = document.getElementById('rn-' + id);
    const say = (t, bad) => { if (out) { out.textContent = t; out.classList.toggle('bad', !!bad); } };
    const reset = () => { btn.disabled = false; btn.textContent = label; };
    btn.disabled = true; btn.textContent = 'Opening payment…'; say('');
    try {
      const r = await api('renew.php', { id_no: id });
      if (window.ipiTrack) window.ipiTrack('begin_checkout', { value: r.amount, currency: 'INR', items: [{ item_id: 'plan_12m', item_name: '12-month plan', item_category: 'Plan', price: r.amount, quantity: 1 }] });
      const o = await api('create-order', { order_no: r.order_no });
      await loadCheckout();
      const opts = {
        key: o.key_id, order_id: o.order_id, amount: o.amount, currency: o.currency, name: o.name, description: o.description,
        prefill: o.prefill, theme: { color: '#2457F5' },
        handler: async p => {
          btn.textContent = 'Confirming…';
          try { await api('verify-payment', p); location.href = '/account/?pay=success&order=' + encodeURIComponent(o.order_no) + '&pid=' + encodeURIComponent(p.razorpay_payment_id); }
          catch (x) { reset(); say((x.error || 'We could not confirm this payment.') + ' Order ' + o.order_no + '.', true); }
        },
        modal: { ondismiss: () => { reset(); say('Payment window closed. Nothing was charged.'); } }
      };
      if (IN_APP) { opts.callback_url = o.callback_url; opts.redirect = true; }
      const rzp = new window.Razorpay(opts);
      rzp.on('payment.failed', f => say('Payment failed' + (f && f.error && f.error.description ? ': ' + f.error.description : '.') + ' Try another method.', true));
      rzp.open();
    } catch (x) { reset(); say(x.error || (x.message === 'blocked' ? 'The payment window could not load. Check your connection or try another browser.' : 'Could not start the payment.'), true); }
  }));
})();
