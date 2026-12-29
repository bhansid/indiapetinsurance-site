/* Analytics: Google Tag Manager + GA4-style events in window.dataLayer.
   Set GTM_ID to the container ID from tagmanager.google.com (it looks like GTM-ABC1234). Until then nothing is loaded
   and events only collect in dataLayer. Events (GA4 recommended names where one exists):
   id_start, sign_up, add_to_cart, begin_checkout, purchase (kit, insurance, 12-month renewal),
   select_item (plan cards), qr_profile_view, finder_contact, ins_details_submitted, menu_open. */
(function () {
  'use strict';
  var GTM_ID = 'GTM-KS226CF5';
  window.dataLayer = window.dataLayer || [];
  function seen(tx) {
    var s = []; try { s = JSON.parse(localStorage.getItem('ipi-tx') || '[]'); } catch (e) {}
    if (s.indexOf(tx) !== -1) return true;
    s.push(tx); try { localStorage.setItem('ipi-tx', JSON.stringify(s.slice(-50))); } catch (e) {}
    return false;
  }
  /** ipiTrack('purchase', {transaction_id, value, currency:'INR', items:[{item_id, item_name, item_category, price, quantity}]}) */
  window.ipiTrack = function (event, params) {
    params = params || {};
    if (event === 'purchase' && params.transaction_id && seen(String(params.transaction_id))) return;   // never count a payment twice
    var ecommerce = !!(params.items || params.transaction_id);
    if (ecommerce) { window.dataLayer.push({ ecommerce: null }); window.dataLayer.push({ event: event, ecommerce: params }); }
    else { var o = { event: event }; for (var k in params) o[k] = params[k]; window.dataLayer.push(o); }
  };
  if (GTM_ID) {
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(GTM_ID);
    document.head.appendChild(s);
  }
  // Clicks on anything marked data-track="event_name" (optional data-track-label)
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-track]');
    if (a) window.ipiTrack(a.getAttribute('data-track'), { label: a.getAttribute('data-track-label') || (a.textContent || '').trim().slice(0, 60) });
  }, true);
  // Events written by the server into the page (payments that returned from Razorpay's own page, QR scans)
  function serverEvents() {
    var els = document.querySelectorAll('[data-trk-event]');
    for (var i = 0; i < els.length; i++) { try { window.ipiTrack(els[i].getAttribute('data-trk-event'), JSON.parse(els[i].getAttribute('data-trk-params') || '{}')); } catch (e) {} }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', serverEvents); else serverEvents();
})();
