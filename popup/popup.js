const LIBRARY_URL_PREFIX = 'https://www.humblebundle.com/home/library/';

const state = {
  tabId: null,
  items: [],
  formatCounts: {},
  selectedFormats: new Set(),
  selectedItemIndices: new Set(),
  missedItems: [],
  pollTimer: null,
};

const els = {
  itemCount: document.getElementById('item-count'),
  emptyState: document.getElementById('empty-state'),
  emptyMessage: document.getElementById('empty-message'),
  mainUi: document.getElementById('main-ui'),
  bundleTitle: document.getElementById('bundle-title'),
  formatList: document.getElementById('format-list'),
  delaySelect: document.getElementById('delay-select'),
  selectedItemCount: document.getElementById('selected-item-count'),
  selectAllBtn: document.getElementById('select-all-btn'),
  selectNoneBtn: document.getElementById('select-none-btn'),
  itemsList: document.getElementById('items-list'),
  progressBox: document.getElementById('progress-box'),
  progressStatus: document.getElementById('progress-status'),
  progressCounter: document.getElementById('progress-counter'),
  progressDetail: document.getElementById('progress-detail'),
  progressBar: document.getElementById('progress-bar'),
  pauseBtn: document.getElementById('pause-btn'),
  stopBtn: document.getElementById('stop-btn'),
  retryMissedBtn: document.getElementById('retry-missed-btn'),
  missedBox: document.getElementById('missed-box'),
  missedList: document.getElementById('missed-list'),
  startBtn: document.getElementById('start-btn'),
  errorText: document.getElementById('error-text'),
};

function showError(msg) {
  els.errorText.textContent = msg || '';
  els.errorText.hidden = !msg;
}

function showEmpty(msg) {
  els.mainUi.hidden = true;
  els.itemCount.hidden = true;
  els.emptyState.hidden = false;
  if (msg) els.emptyMessage.textContent = msg;
}

function buildTargets() {
  const targets = [];
  for (const item of state.items) {
    if (!state.selectedItemIndices.has(item.index)) continue;
    for (const fmt of item.formats) {
      if (state.selectedFormats.has(fmt.format)) {
        targets.push({
          index: item.index,
          title: item.title,
          format: fmt.format,
        });
      }
    }
  }
  return targets;
}

function updateCounts() {
  const targets = buildTargets();
  els.selectedItemCount.textContent = String(state.selectedItemIndices.size);
  els.startBtn.textContent = `Queue ${targets.length} Download${targets.length === 1 ? '' : 's'
    }`;
  els.startBtn.disabled = targets.length === 0;
}

function renderFormats() {
  els.formatList.textContent = '';
  const entries = Object.entries(state.formatCounts).sort((a, b) => b[1] - a[1]);

  for (const [format, count] of entries) {
    const label = document.createElement('label');
    label.className = 'format-chip';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = state.selectedFormats.has(format);
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) {
        state.selectedFormats.add(format);
      } else {
        state.selectedFormats.delete(format);
      }
      updateCounts();
    });

    const text = document.createElement('span');
    text.textContent = `${format} (${count})`;

    label.appendChild(checkbox);
    label.appendChild(text);
    els.formatList.appendChild(label);
  }
}

function renderItems() {
  els.itemsList.textContent = '';
  for (const item of state.items) {
    const label = document.createElement('label');
    label.className = 'item-row';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = state.selectedItemIndices.has(item.index);
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) {
        state.selectedItemIndices.add(item.index);
      } else {
        state.selectedItemIndices.delete(item.index);
      }
      updateCounts();
    });

    const name = document.createElement('span');
    name.className = 'item-name';
    name.textContent = item.title;
    name.title = item.title;

    const formats = document.createElement('span');
    formats.className = 'item-formats';
    formats.textContent = item.formats.map((f) => f.format).join(', ');

    label.appendChild(checkbox);
    label.appendChild(name);
    label.appendChild(formats);
    els.itemsList.appendChild(label);
  }
}

function renderQueueState(queueState) {
  if (!queueState || queueState.status === 'idle') {
    els.progressBox.hidden = true;
    els.startBtn.hidden = false;
    stopPolling();
    return;
  }

  const isActive =
    queueState.status === 'running' || queueState.status === 'paused';

  els.progressBox.hidden = false;
  els.startBtn.hidden = isActive;

  const pct =
    queueState.total > 0
      ? Math.round((queueState.completed / queueState.total) * 100)
      : 0;
  els.progressBar.style.width = `${pct}%`;
  els.progressCounter.textContent = `${queueState.completed} / ${queueState.total}`;
  els.pauseBtn.hidden = !isActive;
  els.stopBtn.hidden = !isActive;

  const missedItems = Array.isArray(queueState.missedItems)
    ? queueState.missedItems
    : [];
  state.missedItems = missedItems;

  els.retryMissedBtn.hidden = isActive || missedItems.length === 0;
  if (!els.retryMissedBtn.hidden) {
    els.retryMissedBtn.textContent = `Retry Missed (${missedItems.length})`;
  }

  els.missedList.textContent = '';
  if (!isActive && missedItems.length > 0) {
    els.missedBox.hidden = false;
    for (const item of missedItems) {
      const li = document.createElement('li');
      li.textContent = `${item.title} (${item.format}) - ${item.reason}`;
      els.missedList.appendChild(li);
    }
  } else {
    els.missedBox.hidden = true;
  }

  if (queueState.status === 'running') {
    els.progressStatus.textContent = 'Queueing...';
    els.pauseBtn.textContent = 'Pause';
    els.progressDetail.textContent = queueState.currentTitle
      ? `${queueState.currentTitle} (${queueState.currentFormat})`
      : 'Starting...';
    startPolling();
  } else if (queueState.status === 'paused') {
    els.progressStatus.textContent = 'Paused';
    els.pauseBtn.textContent = 'Resume';
    els.progressDetail.textContent = `${queueState.currentTitle} (${queueState.currentFormat})`;
    startPolling();
  } else if (queueState.status === 'completed') {
    els.progressStatus.textContent = 'Completed';
    const queued = queueState.queued ?? queueState.completed;
    els.progressDetail.textContent = queueState.missed
      ? `Queued ${queued} of ${queueState.total} (${queueState.missed} missed).`
      : `Queued ${queued} file(s).`;
    stopPolling();
  } else if (queueState.status === 'stopped') {
    els.progressStatus.textContent = 'Stopped';
    const queued = queueState.queued ?? queueState.completed;
    els.progressDetail.textContent = `Queued ${queued} of ${queueState.total} file(s).`;
    stopPolling();
  }
}

function startPolling() {
  if (state.pollTimer) return;
  state.pollTimer = setInterval(async () => {
    if (!state.tabId) return;
    try {
      const res = await chrome.tabs.sendMessage(state.tabId, {
        type: 'GET_STATUS',
      });
      if (res?.ok) renderQueueState(res.queueState);
    } catch {
      stopPolling();
    }
  }, 250);
}

function stopPolling() {
  if (state.pollTimer) {
    clearInterval(state.pollTimer);
    state.pollTimer = null;
  }
}

async function init() {
  const { delayMs } = await chrome.storage.local.get('delayMs');
  if (delayMs) {
    els.delaySelect.value = String(delayMs);
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url?.startsWith(LIBRARY_URL_PREFIX)) {
    showEmpty();
    return;
  }

  state.tabId = tab.id;

  let res;
  try {
    res = await chrome.tabs.sendMessage(tab.id, { type: 'SCAN_LIBRARY' });
  } catch {
    showEmpty(
      'Could not connect to the page. Reload the Humble Bundle library tab and try again.'
    );
    return;
  }

  if (!res?.ok || !res.items?.length) {
    showEmpty(
      'No downloadable items found on this page yet. Wait for the library to finish loading and reopen.'
    );
    return;
  }

  state.items = res.items;
  state.formatCounts = res.formatCounts;
  state.selectedFormats = new Set(Object.keys(res.formatCounts));
  state.selectedItemIndices = new Set(res.items.map((item) => item.index));

  els.emptyState.hidden = true;
  els.mainUi.hidden = false;
  els.itemCount.hidden = false;
  els.itemCount.textContent = `${res.items.length} items`;
  els.bundleTitle.textContent = res.bundleTitle;

  renderFormats();
  renderItems();
  updateCounts();
  renderQueueState(res.queueState);
}

els.delaySelect.addEventListener('change', async () => {
  await chrome.storage.local.set({ delayMs: Number(els.delaySelect.value) });
});

els.selectAllBtn.addEventListener('click', (e) => {
  e.preventDefault();
  state.selectedItemIndices = new Set(state.items.map((item) => item.index));
  renderItems();
  updateCounts();
});

els.selectNoneBtn.addEventListener('click', (e) => {
  e.preventDefault();
  state.selectedItemIndices.clear();
  renderItems();
  updateCounts();
});

els.startBtn.addEventListener('click', async () => {
  showError('');
  const targets = buildTargets();
  const delayMs = Number(els.delaySelect.value) || 1000;

  try {
    const res = await chrome.tabs.sendMessage(state.tabId, {
      type: 'START_QUEUE',
      targets,
      delayMs,
    });
    if (!res?.ok) {
      showError(res?.error || 'Failed to start queue.');
      return;
    }
    renderQueueState(res.queueState);
  } catch {
    showError('Lost connection to the page. Reload the tab and try again.');
  }
});

els.pauseBtn.addEventListener('click', async () => {
  const isPaused = els.pauseBtn.textContent === 'Resume';
  const type = isPaused ? 'RESUME_QUEUE' : 'PAUSE_QUEUE';
  const res = await chrome.tabs.sendMessage(state.tabId, { type });
  if (res?.ok) renderQueueState(res.queueState);
});

els.stopBtn.addEventListener('click', async () => {
  const res = await chrome.tabs.sendMessage(state.tabId, {
    type: 'STOP_QUEUE',
  });
  if (res?.ok) renderQueueState(res.queueState);
});

els.retryMissedBtn.addEventListener('click', async () => {
  if (!state.missedItems.length) return;
  showError('');
  const targets = state.missedItems.map(({ index, title, format }) => ({
    index,
    title,
    format,
  }));
  const delayMs = Number(els.delaySelect.value) || 1000;

  try {
    const res = await chrome.tabs.sendMessage(state.tabId, {
      type: 'START_QUEUE',
      targets,
      delayMs,
    });
    if (!res?.ok) {
      showError(res?.error || 'Failed to retry missed items.');
      return;
    }
    renderQueueState(res.queueState);
  } catch {
    showError('Lost connection to the page. Reload the tab and try again.');
  }
});

window.addEventListener('pagehide', stopPolling);

init();
