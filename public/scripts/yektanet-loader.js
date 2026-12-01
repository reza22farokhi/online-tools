(function () {
  'use strict';

  var SCRIPT_ID = 'yektanet-provider-script';
  var SCRIPT_SRC = 'https://cdn.yektanet.ir/superscript-v2/Cg1anVr4/native-49280/yn_pub.js';
  var loaded = false;
  var attempts = 0;
  var MAX_ATTEMPTS = 2;
  var isLocalLighthouse = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && /(?:\?|&)lhci=1(?:&|$)/.test(window.location.search);

  // Keep synthetic local Lighthouse runs focused on first-party performance;
  // real visitors and the production ad smoke test still load ads by default.
  if (isLocalLighthouse) return;

  function loadProvider() {
    if (loaded || document.getElementById(SCRIPT_ID)) return;
    loaded = true;
    attempts += 1;
    var script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = SCRIPT_SRC;
    script.async = true;
    script.referrerPolicy = 'strict-origin-when-cross-origin';
    script.onerror = function () {
      loaded = false;
      script.remove();
      // Retry once after a transient CDN/network failure; never block page content.
      if (attempts < MAX_ATTEMPTS) {
        window.setTimeout(loadProvider, 1500);
      }
    };
    document.head.appendChild(script);
  }

  // Ads load by default on each page; browser or network blocking may still prevent display.
  loadProvider();
})();
