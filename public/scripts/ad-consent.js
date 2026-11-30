(function () {
  'use strict';

  var STORAGE_KEY = 'pot.ad-consent';
  var CONSENT_VERSION = 1;
  var banner = document.getElementById('ad-consent');
  var acceptButton = document.getElementById('ad-consent-accept');
  var rejectButton = document.getElementById('ad-consent-reject');
  var preferencesButton = document.getElementById('ad-preferences-open');
  if (!banner || !acceptButton || !rejectButton) return;

  function readConsent() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var value = JSON.parse(raw);
      if (!value || value.version !== CONSENT_VERSION ||
          (value.choice !== 'accepted' && value.choice !== 'rejected')) return null;
      return value;
    } catch (_) {
      return null;
    }
  }

  function showPreferences() {
    banner.hidden = false;
    acceptButton.focus();
  }

  function saveChoice(choice) {
    var record = { version: CONSENT_VERSION, choice: choice, updatedAt: new Date().toISOString() };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
    } catch (_) {
      // If storage is unavailable, the current page still honors the selected choice.
    }
    banner.hidden = true;
    window.dispatchEvent(new CustomEvent('ad-consent-change', { detail: { choice: choice } }));
  }

  var consent = readConsent();
  banner.hidden = !!consent;
  acceptButton.addEventListener('click', function () { saveChoice('accepted'); });
  rejectButton.addEventListener('click', function () { saveChoice('rejected'); });
  if (preferencesButton) preferencesButton.addEventListener('click', showPreferences);

  // The provider script is intentionally not loaded here. Ads are enabled only in a
  // separate, consent-gated integration after the consent flow has been validated.
})();
