export function install(offline) {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    .then(registration => {
      const worker = registration.installing;
      if (worker) worker.addEventListener('statechange', () => {
        if (worker.state === 'redundant' && !registration.active)
          offline.status = 'offlineFailed';
      });
      return navigator.serviceWorker.ready;
    })
    .then(() => { offline.status = 'offlineReady'; })
    .catch(() => { offline.status = 'offlineUnavailable'; });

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
    offline.steps = appleMobile ? 'appleInstall' : /Android/.test(navigator.userAgent) ? 'androidInstall' : 'desktopInstall';
    document.querySelector('#install-guide').showModal();
  };
}
