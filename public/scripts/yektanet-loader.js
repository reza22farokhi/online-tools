(function () {
  'use strict';

  var SCRIPT_ID = 'yektanet-provider-script';
  var SCRIPT_SRC = 'https://cdn.yektanet.ir/superscript-v2/Cg1anVr4/native-49280/yn_pub.js';
  var loaded = false;

  function loadProvider() {
    if (loaded || document.getElementById(SCRIPT_ID)) return;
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

  // Ads load by default on each page; browser or network blocking may still prevent display.
  loadProvider();
})();
