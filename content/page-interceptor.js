(() => {
  let captureActive = false;

  const originalWindowOpen = window.open.bind(window);
  const originalAnchorClick = HTMLAnchorElement.prototype.click;

  function isDownloadUrl(url) {
    if (!url || typeof url !== 'string') return false;
    try {
      const parsed = new URL(url, window.location.href);
      return (
        (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
        parsed.href !== window.location.href
      );
    } catch {
      return false;
    }
  }

  function emitCapturedUrl(url) {
    window.dispatchEvent(
      new CustomEvent('hb-stacker:captured-url', {
        detail: { url: new URL(url, window.location.href).href },
      })
    );
  }

  window.addEventListener('hb-stacker:capture-start', () => {
    captureActive = true;
  });

  window.addEventListener('hb-stacker:capture-stop', () => {
    captureActive = false;
  });

  window.open = function interceptedOpen(url, target, features) {
    if (captureActive && isDownloadUrl(url)) {
      emitCapturedUrl(url);
      return null;
    }
    return originalWindowOpen(url, target, features);
  };

  HTMLAnchorElement.prototype.click = function interceptedAnchorClick(...args) {
    if (captureActive && isDownloadUrl(this.href)) {
      emitCapturedUrl(this.href);
      return;
    }
    return originalAnchorClick.apply(this, args);
  };
})();
