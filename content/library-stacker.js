(() => {
  const OVERLAY_ID = 'hb-stacker-overlay';

  const queueState = {
    status: 'idle', // 'idle' | 'running' | 'paused' | 'completed' | 'stopped'
    total: 0,
    completed: 0,
    queued: 0,
    missed: 0,
    missedItems: [],
    currentTitle: '',
    currentFormat: '',
    delayMs: 1000,
    error: null,
  };

  let stopRequested = false;
  let pauseRequested = false;
  let overlayRoot = null;

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function getItemCards() {
    const primary = Array.from(
      document.querySelectorAll('main div.flex.flex-col.gap-4 > div.bg-card')
    );
    const candidates = primary.length
      ? primary
      : Array.from(document.querySelectorAll('main div.bg-card'));

    return candidates.filter((card) =>
      Boolean(card.querySelector('div.grid button[type="button"]'))
    );
  }

  function parseCard(card, index) {
    const titleEl =
      card.querySelector('div.text-accent.truncate') ||
      card.querySelector('div.truncate');
    const title = titleEl?.textContent?.trim() || `Item ${index + 1}`;

    const buttons = Array.from(
      card.querySelectorAll('div.grid button[type="button"]')
    );

    const formats = buttons
      .map((btn) => {
        const spans = btn.querySelectorAll('span');
        const format = (
          spans[0]?.textContent ||
          btn.textContent?.split('(')[0] ||
          ''
        )
          .trim()
          .toUpperCase();
        const size = spans[1]?.textContent?.trim() || '';
        return { format, size, disabled: btn.disabled };
      })
      .filter((entry) => entry.format.length > 0 && !entry.disabled);

    return { index, title, formats };
  }

  function scanLibrary() {
    const cards = getItemCards();
    const items = [];
    const formatCounts = {};

    cards.forEach((card, index) => {
      const parsed = parseCard(card, index);
      if (parsed.formats.length === 0) return;
      items.push(parsed);
      for (const fmt of parsed.formats) {
        formatCounts[fmt.format] = (formatCounts[fmt.format] || 0) + 1;
      }
    });

    const bundleTitle =
      document.title?.replace(/\s*[-|]\s*Humble Bundle.*$/i, '').trim() ||
      'Humble Bundle Library';

    return {
      bundleTitle,
      items,
      formatCounts,
    };
  }

  function findButtonForItem(target) {
    const cards = getItemCards();
    let card = cards[target.index];

    if (card) {
      const parsed = parseCard(card, target.index);
      if (parsed.title !== target.title) {
        card = null;
      }
    }

    if (!card) {
      card = cards.find((c, idx) => parseCard(c, idx).title === target.title);
    }

    if (!card) return null;

    const buttons = Array.from(
      card.querySelectorAll('div.grid button[type="button"]')
    );

    return (
      buttons.find((btn) => {
        const fmt = (
          btn.querySelector('span')?.textContent ||
          btn.textContent?.split('(')[0] ||
          ''
        )
          .trim()
          .toUpperCase();
        return fmt === target.format && !btn.disabled;
      }) || null
    );
  }

  async function clickAndCaptureUrl(btn, timeoutMs = 4000) {
    return new Promise((resolve) => {
      let settled = false;
      let timerId = null;

      function cleanup() {
        window.removeEventListener('hb-stacker:captured-url', onCaptured);
        window.dispatchEvent(new CustomEvent('hb-stacker:capture-stop'));
        if (timerId !== null) clearTimeout(timerId);
      }

      function onCaptured(event) {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(event.detail?.url || null);
      }

      window.addEventListener('hb-stacker:captured-url', onCaptured);
      window.dispatchEvent(new CustomEvent('hb-stacker:capture-start'));

      timerId = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(null);
      }, timeoutMs);

      btn.click();
    });
  }

  async function updateBadge(text) {
    try {
      await chrome.runtime.sendMessage({ type: 'UPDATE_BADGE', text });
    } catch {
      // Ignore if service worker is waking or unavailable
    }
  }

  function ensureOverlay() {
    if (overlayRoot && document.contains(overlayRoot.host)) {
      return overlayRoot;
    }

    const host = document.createElement('div');
    host.id = OVERLAY_ID;
    host.style.cssText =
      'position:fixed;right:16px;bottom:16px;z-index:2147483647;';
    const shadow = host.attachShadow({ mode: 'open' });

    shadow.innerHTML = `
      <style>
        .pill {
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          background: #18181b;
          color: #f4f4f5;
          border: 1px solid #3f3f46;
          border-radius: 10px;
          padding: 12px 14px;
          min-width: 260px;
          max-width: 340px;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35);
          font-size: 13px;
          line-height: 1.4;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          font-weight: 600;
          margin-bottom: 4px;
        }
        .detail {
          color: #a1a1aa;
          font-size: 12px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          margin-bottom: 8px;
        }
        .bar-wrap {
          height: 5px;
          background: #27272a;
          border-radius: 999px;
          overflow: hidden;
          margin-bottom: 10px;
        }
        .bar {
          height: 100%;
          width: 0%;
          background: #e11d48;
          transition: width 150ms ease;
        }
        .missed-list {
          margin: 0 0 10px 0;
          padding: 6px 8px;
          max-height: 100px;
          overflow-y: auto;
          background: #27272a;
          border-radius: 6px;
          font-size: 11px;
          color: #fca5a5;
          list-style: none;
        }
        .missed-list li + li {
          margin-top: 4px;
        }
        .actions {
          display: flex;
          gap: 6px;
          justify-content: flex-end;
        }
        button {
          font: inherit;
          font-size: 12px;
          font-weight: 500;
          padding: 4px 10px;
          border-radius: 6px;
          border: 1px solid #3f3f46;
          background: #27272a;
          color: #f4f4f5;
          cursor: pointer;
        }
        button:hover {
          background: #3f3f46;
        }
        button.danger {
          border-color: #9f1239;
          background: #be123c;
          color: #fff;
        }
        button.danger:hover {
          background: #e11d48;
        }
      </style>
      <div class="pill">
        <div class="header">
          <span id="hb-status-title">Queueing downloads...</span>
          <span id="hb-counter">0 / 0</span>
        </div>
        <div class="detail" id="hb-detail">Preparing...</div>
        <div class="bar-wrap"><div class="bar" id="hb-bar"></div></div>
        <ul class="missed-list" id="hb-missed-list" hidden></ul>
        <div class="actions">
          <button type="button" id="hb-pause">Pause</button>
          <button type="button" id="hb-stop" class="danger">Stop</button>
          <button type="button" id="hb-retry" class="danger" hidden>Retry Missed</button>
          <button type="button" id="hb-dismiss" hidden>Dismiss</button>
        </div>
      </div>
    `;

    shadow.getElementById('hb-pause').addEventListener('click', () => {
      if (queueState.status === 'running') {
        pauseRequested = true;
        queueState.status = 'paused';
      } else if (queueState.status === 'paused') {
        pauseRequested = false;
        queueState.status = 'running';
      }
      renderOverlay();
    });

    shadow.getElementById('hb-stop').addEventListener('click', () => {
      stopRequested = true;
      pauseRequested = false;
    });

    shadow.getElementById('hb-retry').addEventListener('click', () => {
      if (queueState.missedItems.length === 0) return;
      const retryTargets = queueState.missedItems.map(
        ({ index, title, format }) => ({ index, title, format })
      );
      runQueue(retryTargets, queueState.delayMs);
    });

    shadow.getElementById('hb-dismiss').addEventListener('click', () => {
      removeOverlay();
    });

    document.body.appendChild(host);
    overlayRoot = shadow;
    return overlayRoot;
  }

  function removeOverlay() {
    if (overlayRoot?.host && document.contains(overlayRoot.host)) {
      overlayRoot.host.remove();
    }
    overlayRoot = null;
  }

  function renderOverlay() {
    if (queueState.status === 'idle') {
      removeOverlay();
      return;
    }

    const shadow = ensureOverlay();
    const titleEl = shadow.getElementById('hb-status-title');
    const counterEl = shadow.getElementById('hb-counter');
    const detailEl = shadow.getElementById('hb-detail');
    const barEl = shadow.getElementById('hb-bar');
    const missedListEl = shadow.getElementById('hb-missed-list');
    const pauseBtn = shadow.getElementById('hb-pause');
    const stopBtn = shadow.getElementById('hb-stop');
    const retryBtn = shadow.getElementById('hb-retry');
    const dismissBtn = shadow.getElementById('hb-dismiss');

    const pct =
      queueState.total > 0
        ? Math.round((queueState.completed / queueState.total) * 100)
        : 0;
    barEl.style.width = `${pct}%`;
    counterEl.textContent = `${queueState.completed} / ${queueState.total}`;

    const isActive =
      queueState.status === 'running' || queueState.status === 'paused';

    pauseBtn.hidden = !isActive;
    stopBtn.hidden = !isActive;
    dismissBtn.hidden = isActive;
    retryBtn.hidden = isActive || queueState.missedItems.length === 0;
    if (!retryBtn.hidden) {
      retryBtn.textContent = `Retry Missed (${queueState.missedItems.length})`;
    }

    missedListEl.textContent = '';
    if (!isActive && queueState.missedItems.length > 0) {
      missedListEl.hidden = false;
      for (const item of queueState.missedItems) {
        const li = document.createElement('li');
        li.textContent = `${item.title} (${item.format}) - ${item.reason}`;
        missedListEl.appendChild(li);
      }
    } else {
      missedListEl.hidden = true;
    }

    if (queueState.status === 'running') {
      titleEl.textContent = 'Queueing downloads...';
      pauseBtn.textContent = 'Pause';
      detailEl.textContent = queueState.currentTitle
        ? `${queueState.currentTitle} (${queueState.currentFormat})`
        : 'Starting...';
    } else if (queueState.status === 'paused') {
      titleEl.textContent = 'Paused';
      pauseBtn.textContent = 'Resume';
      detailEl.textContent = `${queueState.currentTitle} (${queueState.currentFormat})`;
    } else if (queueState.status === 'completed') {
      titleEl.textContent = 'All downloads queued';
      detailEl.textContent = queueState.missed
        ? `Queued ${queueState.queued} of ${queueState.total} (${queueState.missed} missed).`
        : `Queued ${queueState.queued} file(s).`;
    } else if (queueState.status === 'stopped') {
      titleEl.textContent = 'Queue stopped';
      detailEl.textContent = `Queued ${queueState.queued} of ${queueState.total} file(s).`;
    }
  }

  async function runQueue(targets, delayMs) {
    stopRequested = false;
    pauseRequested = false;

    queueState.status = 'running';
    queueState.total = targets.length;
    queueState.completed = 0;
    queueState.queued = 0;
    queueState.missed = 0;
    queueState.missedItems = [];
    queueState.currentTitle = '';
    queueState.currentFormat = '';
    queueState.delayMs = delayMs;
    queueState.error = null;

    renderOverlay();

    for (let i = 0; i < targets.length; i++) {
      if (stopRequested) {
        queueState.status = 'stopped';
        renderOverlay();
        await updateBadge('');
        return;
      }

      while (pauseRequested && !stopRequested) {
        await sleep(150);
      }

      if (stopRequested) {
        queueState.status = 'stopped';
        renderOverlay();
        await updateBadge('');
        return;
      }

      const target = targets[i];
      queueState.currentTitle = target.title;
      queueState.currentFormat = target.format;
      renderOverlay();

      const btn = findButtonForItem(target);
      if (!btn) {
        queueState.missedItems.push({
          ...target,
          reason: 'Button not found or disabled',
        });
        queueState.missed = queueState.missedItems.length;
      } else {
        const url = await clickAndCaptureUrl(btn);
        if (!url) {
          queueState.missedItems.push({
            ...target,
            reason: 'Timed out waiting for download URL',
          });
          queueState.missed = queueState.missedItems.length;
        } else {
          const dlRes = await chrome.runtime.sendMessage({
            type: 'QUEUE_DOWNLOAD',
            url,
          });
          if (dlRes?.ok) {
            queueState.queued += 1;
          } else {
            queueState.missedItems.push({
              ...target,
              reason: dlRes?.error || 'Download failed',
            });
            queueState.missed = queueState.missedItems.length;
          }
        }
      }

      queueState.completed = i + 1;
      renderOverlay();
      await updateBadge(`${queueState.completed}/${queueState.total}`);

      if (i < targets.length - 1 && !stopRequested) {
        await sleep(delayMs);
      }
    }

    queueState.status = 'completed';
    renderOverlay();
    await updateBadge(queueState.missed ? `${queueState.missed}!` : 'Done');
    setTimeout(() => {
      if (queueState.status === 'completed' && !queueState.missed) {
        updateBadge('');
      }
    }, 4000);
  }

  function snapshotState() {
    return {
      ...queueState,
      missedItems: queueState.missedItems.map((item) => ({ ...item })),
    };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    switch (message?.type) {
      case 'SCAN_LIBRARY': {
        const scan = scanLibrary();
        sendResponse({ ok: true, ...scan, queueState: snapshotState() });
        return false;
      }
      case 'GET_STATUS': {
        sendResponse({ ok: true, queueState: snapshotState() });
        return false;
      }
      case 'START_QUEUE': {
        if (queueState.status === 'running' || queueState.status === 'paused') {
          sendResponse({
            ok: false,
            error: 'A download queue is already active.',
          });
          return false;
        }
        const targets = Array.isArray(message.targets) ? message.targets : [];
        const delayMs = Number(message.delayMs) || 1000;
        if (targets.length === 0) {
          sendResponse({ ok: false, error: 'No items selected to queue.' });
          return false;
        }
        runQueue(targets, delayMs);
        sendResponse({ ok: true, queueState: snapshotState() });
        return false;
      }
      case 'PAUSE_QUEUE': {
        if (queueState.status === 'running') {
          pauseRequested = true;
          queueState.status = 'paused';
          renderOverlay();
        }
        sendResponse({ ok: true, queueState: snapshotState() });
        return false;
      }
      case 'RESUME_QUEUE': {
        if (queueState.status === 'paused') {
          pauseRequested = false;
          queueState.status = 'running';
          renderOverlay();
        }
        sendResponse({ ok: true, queueState: snapshotState() });
        return false;
      }
      case 'STOP_QUEUE': {
        stopRequested = true;
        pauseRequested = false;
        sendResponse({ ok: true, queueState: snapshotState() });
        return false;
      }
      default:
        return false;
    }
  });
})();
