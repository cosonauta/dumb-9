if ('serviceWorker' in navigator) {
  const status = document.querySelector('#offline-status');
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    .then(registration => {
      const worker = registration.installing;
      if (worker) worker.addEventListener('statechange', () => {
        if (worker.state === 'redundant' && !registration.active)
          status.textContent = 'Offline download failed. Reconnect and reload to try again.';
      });
      return navigator.serviceWorker.ready;
    })
    .then(() => { status.textContent = 'Bundled catalogs are ready offline in this browser.'; })
    .catch(() => { status.textContent = 'Offline play is unavailable in this browser.'; });

  const install = document.querySelector('#install');
  const standalone = matchMedia('(display-mode: standalone)');
  let prompt;
  let installed = false;
  function update() {
    install.hidden = installed || standalone.matches || navigator.standalone === true;
  }
  update();
  standalone.addEventListener('change', update);
  window.addEventListener('appinstalled', () => {
    installed = true;
    update();
  });
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    prompt = event;
  });
  install.onclick = async () => {
    if (prompt) {
      const request = prompt;
      prompt = null;
      try {
        await request.prompt();
        return;
      } catch { /* Fall back to the browser menu. */ }
    }
    const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    document.querySelector('#install-steps').textContent = appleMobile
      ? 'Open in Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add.'
      : /Android/.test(navigator.userAgent)
        ? 'In Chrome, open the ⋮ menu, choose Add to Home screen, then Install.'
        : 'Look for Install in the address bar or browser menu. In Safari on Mac, choose File → Add to Dock. If installation is unavailable, try Chrome or Edge.';
    document.querySelector('#install-guide').showModal();
  };
}
