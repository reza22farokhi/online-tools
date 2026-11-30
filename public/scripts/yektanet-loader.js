(function () {
  'use strict';

  var CONSENT_KEY = 'pot.ad-consent';
  var CONSENT_VERSION = 1;
  var SCRIPT_ID = 'yektanet-provider-script';
  var SCRIPT_SRC = 'https://cdn.yektanet.ir/superscript-v2/Cg1anVr4/native-49280/yn_pub.js';
  var loaded = false;

  function hasConsent() {
    try {
      var raw = window.localStorage.getItem(CONSENT_KEY);
      if (!raw) return false;
      var consent = JSON.parse(raw);
      return !!consent && consent.version === CONSENT_VERSION && consent.choice === 'accepted';
    } catch (_) {
      return false;
    }
  }

  function loadProvider() {
    if (loaded || !hasConsent() || document.getElementById(SCRIPT_ID)) return;
    loaded = true;
    var script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = SCRIPT_SRC;
    script.async = true;
    script.referrerPolicy = 'strict-origin-when-cross-origin';
    script.onerror = function () {
      loaded = false;
      script.remove();
    };
    document.head.appendChild(script);
  }

  // Consent is checked on every page load and again after an explicit acceptance.
  // Rejection never triggers a provider request. A loaded third-party script cannot
  // be reliably unloaded, so withdrawal prevents future page loads instead.
  window.addEventListener('ad-consent-change', function (event) {
    if (event && event.detail && event.detail.choice === 'accepted') loadProvider();
  });
  loadProvider();
})();
