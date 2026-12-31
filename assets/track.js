/* Analytics: Google Tag Manager + events in window.dataLayer.
   GTM container GTM-KS226CF5 sends these to GA4 (and to Meta / Google Ads once their IDs are added in GTM).

   Funnel events (names from the optimisation brief):
     id_creation_started     ID form opened                         {species, entry}
     id_step_completed       a step of the ID form finished          {step, step_number}
     id_creation_completed   ID saved                                {species, method}
     pet_id_downloaded       ID card image saved                     {}
     safety_kit_viewed       kit page or the kit picker was shown    {item_id}
     add_to_cart / begin_checkout / purchase   GA4 ecommerce, INR, transaction_id = our order number
     insurance_quote_started    insurance form opened               {}
     insurance_quote_completed  quote made, about to pay            {value}
     insurance_application_submitted  questionnaire sent after payment
     membership_renewed      12-month renewal paid                   {value}
     whatsapp_click          any WhatsApp link                       {label}
     finder_contact, qr_profile_view, select_item, menu_open
   Every event carries event_id (for de-duplicating browser and server conversions) and hero_variant on the homepage.
   No names, phone numbers, emails, documents or health details are ever pushed. */
(function () {
  'use strict';
  var GTM_ID = 'GTM-KS226CF5';
  window.dataLayer = window.dataLayer || [];

  /* ---- Ad attribution: first and last touch, kept 90 days in a first-party cookie the server saves with each order ---- */
  var ATTR_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'];
  function readAttr() { try { return JSON.parse(localStorage.getItem('ipi-attr') || '{}') || {}; } catch (e) { return {}; } }
  (function captureAttr() {
    var q; try { q = new URLSearchParams(location.search); } catch (e) { return; }
    var touch = {}, any = false;
    ATTR_KEYS.forEach(function (k) { var v = q.get(k); if (v) { touch[k] = v.slice(0, 80); any = true; } });
    var a = readAttr();
    if (any) {
      touch.at = new Date().toISOString().slice(0, 10); touch.page = location.pathname.slice(0, 40);
      if (!a.first) a.first = touch;
      a.last = touch;
      try { localStorage.setItem('ipi-attr', JSON.stringify(a)); } catch (e) {}
    }
    if (a.first || a.last) {
      var short = function (t) { return t ? [t.utm_source, t.utm_medium, t.utm_campaign, t.utm_content, t.gclid ? 'gclid' : '', t.fbclid ? 'fbclid' : '', t.at].join('|') : ''; };
      var val = 'first=' + short(a.first) + ';last=' + short(a.last);
      document.cookie = 'ipi_attr=' + encodeURIComponent(val.slice(0, 450)) + ';path=/;max-age=' + 90 * 86400 + ';SameSite=Lax' + (location.protocol === 'https:' ? ';Secure' : '');
    }
  })();

  function seen(tx) {
    var s = []; try { s = JSON.parse(localStorage.getItem('ipi-tx') || '[]'); } catch (e) {}
    if (s.indexOf(tx) !== -1) return true;
    s.push(tx); try { localStorage.setItem('ipi-tx', JSON.stringify(s.slice(-50))); } catch (e) {}
    return false;
  }
  function eid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }

  /** ipiTrack('purchase', {transaction_id, value, currency:'INR', items:[{item_id, item_name, item_category, price, quantity}]}) */
  window.ipiTrack = function (event, params) {
    params = params || {};
    if (event === 'purchase' && params.transaction_id && seen(String(params.transaction_id))) return;   // never count a payment twice
    if (params.once) { if (seen(event + ':' + params.once)) return; delete params.once; }                // one-off events, e.g. membership_renewed
    var base = { event: event, event_id: params.transaction_id ? String(params.transaction_id) : eid() };
    if (window.ipiHero) base.hero_variant = window.ipiHero;
    var ecommerce = !!(params.items || params.transaction_id);
    if (ecommerce) { window.dataLayer.push({ ecommerce: null }); base.ecommerce = params; window.dataLayer.push(base); }
    else { for (var k in params) base[k] = params[k]; window.dataLayer.push(base); }
  };

  if (GTM_ID) {
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(GTM_ID);
    document.head.appendChild(s);
  }
  // Clicks on anything marked data-track="event_name" (optional data-track-label), and on every WhatsApp link
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-track]');
    if (a) { window.ipiTrack(a.getAttribute('data-track'), { label: a.getAttribute('data-track-label') || (a.textContent || '').trim().slice(0, 60) }); return; }
    var w = e.target.closest && e.target.closest('a[href*="wa.me/"],a[href*="api.whatsapp.com"]');
    if (w) window.ipiTrack('whatsapp_click', { label: (w.textContent || '').trim().slice(0, 40) });
  }, true);
  // Events written by the server into the page (payments that returned from Razorpay's own page, QR scans), and page-level views
  function serverEvents() {
    var els = document.querySelectorAll('[data-trk-event]');
    for (var i = 0; i < els.length; i++) { try { window.ipiTrack(els[i].getAttribute('data-trk-event'), JSON.parse(els[i].getAttribute('data-trk-params') || '{}')); } catch (e) {} }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', serverEvents); else serverEvents();
})();
