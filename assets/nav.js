/* Site menu: a "Menu" button on every page (and inside the ID / quote form) that opens a panel with every section,
   the owner's account, help and legal pages. Works without the rest of the site's scripts. */
(function () {
  'use strict';
  if (window.__ipiNav) return; window.__ipiNav = true;
  const home = location.pathname === '/' || location.pathname === '/index.html';
  const H = p => (home ? '' : '/') + p;   // same-page anchors on the homepage
  const ICON = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  const X = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  let me = null;

  const panel = document.createElement('div');
  panel.id = 'siteMenu'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', 'Site menu');
  function links() {
    const acct = me ? (me.role === 'owner' ? [['/account/', 'My account', 'Your pets, records, orders and plan']] : [['/admin/', 'Admin panel', ''], ['/account/', 'My account', '']])
      : [['/account/', 'Log in', 'See your pets\' records anytime']];
    const sec = [
      [H('#top'), 'Home', ''],
      ['#start', 'Make an ID', 'Dogs, cats and other pets · free for 3 months', 'start'],
      ['/?start=other', 'ID for other pets', 'Birds, rabbits, turtles, horses and more'],
      ['/insurance/', 'Insurance plans', 'From ₹1,999 a year · 100% claim support'],
      ['/insurance/#build', 'Build your own plan', 'Pick covers, see the price'],
      ['/safety-kit/', 'Safety kit · ₹1,000', 'QR tags, collar, wallet card, bottle'],
      ['/gps-tracker/', 'GPS tracker kit · ₹4,500', 'Live location, safe-zone alerts, SIM for 1 year'],
      ['/lost-pet-qr-tag/', 'Lost & found', 'How the QR tag brings pets home'],
      [H('#faq'), 'Help & questions', ''],
      ['/about/', 'About us', 'Scram Technologies Pvt. Ltd., Jammu'],
      ['/contact/', 'Contact', 'support@indiapetinsurance.com']
    ];
    const item = ([href, t, s, act]) => `<a class="sm-link" href="${href}"${act ? ` data-act="${act}"` : ''}><b>${t}</b>${s ? `<span>${s}</span>` : ''}</a>`;
    return `<div class="sm-in">
      <div class="sm-top"><b>Menu</b><button class="xbtn sm-x" type="button" aria-label="Close menu">${X}</button></div>
      <nav class="sm-acct" aria-label="Account">${acct.map(item).join('')}${me ? '<a class="sm-link sm-out" href="/account/?logout=1"><b>Log out</b></a>' : ''}</nav>
      <nav class="sm-main" aria-label="Site">${sec.map(item).join('')}</nav>
      <div class="sm-foot"><a href="mailto:support@indiapetinsurance.com">support@indiapetinsurance.com</a><span><a href="/privacy-policy/">Privacy</a> · <a href="/terms/">Terms</a> · <a href="/refund-policy/">Returns &amp; refunds</a></span></div>
    </div>`;
  }
  let lastFocus = null;
  function openMenu(btn) {
    lastFocus = btn || document.activeElement;
    if (window.ipiTrack) window.ipiTrack('menu_open', { in_form: !!(window.IPI && window.IPI.wizardOpen && window.IPI.wizardOpen()) });
    panel.innerHTML = links(); panel.hidden = false;
    document.documentElement.classList.add('sm-open');
    document.querySelectorAll('[data-menu-btn]').forEach(b => b.setAttribute('aria-expanded', 'true'));
    requestAnimationFrame(() => panel.classList.add('on'));
    try { history.pushState({ ipiMenu: 1 }, ''); } catch (e) {}   // phone back button closes the menu
    const first = panel.querySelector('.sm-x'); first && first.focus();
  }
  function closeMenu(restore = true, popped = false) {
    if (panel.hidden) return;
    window.__ipiMenuBusy = Date.now();   // the form's back-button handler ignores the history step this causes
    if (!popped && restore) { try { if (history.state && history.state.ipiMenu) history.back(); } catch (e) {} }
    panel.classList.remove('on'); document.documentElement.classList.remove('sm-open');
    document.querySelectorAll('[data-menu-btn]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    setTimeout(() => { panel.hidden = true; }, 200);
    if (restore && lastFocus && lastFocus.focus) lastFocus.focus();
  }
  panel.addEventListener('click', e => {
    if (e.target === panel || e.target.closest('.sm-x')) { closeMenu(); return; }
    const a = e.target.closest('a'); if (!a) return;
    const wizOpen = window.IPI && window.IPI.wizardOpen && window.IPI.wizardOpen();
    if (a.dataset.act === 'start') {
      e.preventDefault(); closeMenu(false);
      if (window.IPI && window.IPI.openWizard) { if (!wizOpen) window.IPI.openWizard('dog'); } else location.href = '/?start=dog';
      return;
    }
    // Leaving the form for another part of the page: the draft is saved, then the form closes
    if (wizOpen && window.IPI.closeWizard) window.IPI.closeWizard();
    closeMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (panel.hidden) return;
    if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); return; }
    if (e.key === 'Tab') {   // keep focus inside the menu
      const f = [...panel.querySelectorAll('a,button')]; if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  }, true);
  addEventListener('popstate', () => { if (!panel.hidden) closeMenu(true, true); });
  document.body.appendChild(panel);

  function makeBtn(cls) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.dataset.menuBtn = '1';
    b.setAttribute('aria-label', 'Open menu'); b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'siteMenu');
    b.innerHTML = ICON + '<span>Menu</span>';
    b.addEventListener('click', () => openMenu(b));
    return b;
  }
  // Page header
  const navWrap = document.querySelector('nav.top .wrap');
  if (navWrap) navWrap.appendChild(makeBtn('menubtn'));
  // Inside the ID / insurance form
  const wzTop = document.querySelector('.wz-top'), wzClose = document.getElementById('wzClose');
  if (wzTop && wzClose) wzTop.insertBefore(makeBtn('menubtn wz-menu'), wzClose);

  // Logged-in state, for "My account" / "Log in" (quietly ignored where the backend isn't set up)
  fetch('/api/auth.php?action=me', { credentials: 'same-origin', headers: { 'X-Requested-With': 'XMLHttpRequest' } })
    .then(r => r.ok ? r.json() : null).then(j => { if (j && j.user) me = j.user; }).catch(() => {});
})();
