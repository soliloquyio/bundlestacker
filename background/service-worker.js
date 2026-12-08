chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === 'install') {
    await chrome.storage.local.set({ delayMs: 1000 });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'UPDATE_BADGE') {
    (async () => {
      const tabId = sender.tab?.id;
      const text = message.text ?? '';
      await chrome.action.setBadgeText({ text, tabId });
      if (text) {
        await chrome.action.setBadgeBackgroundColor({ color: '#c82333', tabId });
      }
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (message?.type === 'QUEUE_DOWNLOAD') {
    (async () => {
      try {
        const downloadId = await chrome.downloads.download({
          url: message.url,
          conflictAction: 'uniquify',
          saveAs: false,
        });
        sendResponse({ ok: true, downloadId });
      } catch (err) {
        sendResponse({
          ok: false,
          error: err?.message || 'chrome.downloads.download failed',
        });
      }
    })();
    return true;
  }

  return false;
});
