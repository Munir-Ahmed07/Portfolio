/* ==========================================================================
   CONTACT FORM
   Posts to the form endpoint with fetch and reports the result inline.

   The <form> keeps a real `action` and `method="POST"`, so with JavaScript
   disabled it still submits natively. And if the endpoint key has not been
   filled in yet, the submit falls back to opening the visitor's mail client
   rather than silently failing.
   ========================================================================== */

window.PF = window.PF || {};

(function (PF) {
  'use strict';

  var u = PF.util;

  var PLACEHOLDER_KEY = 'REPLACE_WITH_YOUR_WEB3FORMS_KEY';

  PF.contact = {};

  /* A mailto: link does nothing on a computer with no mail app configured, so
     desktop visitors go to Gmail's compose window instead. Phones keep mailto:,
     which opens their mail app. An iPad reports itself as a Mac, hence the
     touch check. */
  var platform = navigator.platform || '';
  var isDesktop = /^(Win|Linux x86|Linux i)/.test(platform) ||
    (/^Mac/.test(platform) && !(navigator.maxTouchPoints > 1));

  function gmailUrl(to, subject, body) {
    return 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(to) +
      (subject ? '&su=' + encodeURIComponent(subject) : '') +
      (body ? '&body=' + encodeURIComponent(body) : '');
  }

  function upgradeEmailLinks() {
    if (!isDesktop) { return; }
    u.qsa('a[href^="mailto:"]').forEach(function (link) {
      link.href = gmailUrl(link.getAttribute('href').slice(7));
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    });
  }

  PF.contact.init = function () {
    upgradeEmailLinks();

    var form = document.getElementById('contactForm');
    if (!form) { return; }

    var button = document.getElementById('contactSubmit');
    var status = document.getElementById('contactStatus');
    var label  = form.querySelector('[data-submit-label]');
    var keyField = form.querySelector('input[name="access_key"]');

    var defaultLabel = label ? label.textContent : 'Send Message';

    function say(message, state) {
      if (!status) { return; }
      status.textContent = message;
      if (state) { status.setAttribute('data-state', state); }
      else { status.removeAttribute('data-state'); }
    }

    function setBusy(busy) {
      if (button) { button.disabled = busy; }
      if (label) { label.textContent = busy ? 'Sending…' : defaultLabel; }
    }

    /* No endpoint key configured yet — hand the message to Gmail (desktop) or
       the visitor's mail app (phones) so the form is never a dead end. */
    function mailtoFallback() {
      var to = form.getAttribute('data-fallback-email');
      if (!to) { return false; }

      var data = new FormData(form);
      var body =
        'Name: ' + (data.get('name') || '') + '\n' +
        'Email: ' + (data.get('email') || '') + '\n\n' +
        (data.get('message') || '');

      if (isDesktop) {
        window.open(gmailUrl(to, 'Portfolio enquiry', body), '_blank', 'noopener');
        say('Opening Gmail — press Send there to finish.', 'ok');
        return true;
      }

      window.location.href = 'mailto:' + to +
        '?subject=' + encodeURIComponent('Portfolio enquiry') +
        '&body=' + encodeURIComponent(body);

      say('Opening your email app…', 'ok');
      return true;
    }

    u.on(form, 'submit', function (e) {
      // No fetch (very old browser) — let the native POST happen.
      if (!window.fetch || !window.FormData) { return; }

      e.preventDefault();

      // Honeypot: a real person never sees this field, so anything in it is
      // a bot. Pretend it worked and drop the message on the floor.
      if (form.botcheck && form.botcheck.value) {
        say('Thanks — your message has been sent.', 'ok');
        form.reset();
        return;
      }

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      if (!keyField || !keyField.value || keyField.value === PLACEHOLDER_KEY) {
        if (mailtoFallback()) { return; }
      }

      setBusy(true);
      say('Sending…');

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      })
        .then(function (res) {
          return res.json()['catch'](function () { return { success: res.ok }; });
        })
        .then(function (data) {
          if (data && (data.success === true || data.ok === true)) {
            say('Thanks — your message has been sent. I\'ll reply within a day.', 'ok');
            form.reset();
          } else {
            say('That didn\'t go through. Email munirahmed.dev7@gmail.com directly.', 'error');
          }
        })
        ['catch'](function () {
          say('Network error. Email munirahmed.dev7@gmail.com directly.', 'error');
        })
        // `finally` in a chain, so the button is re-enabled on every path — 
        // success, rejection and thrown handler alike.
        .then(function () { setBusy(false); }, function () { setBusy(false); });
    });
  };

})(window.PF); 
