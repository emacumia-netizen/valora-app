// Main Controller for Valora Web App

import {
  loadState,
  saveState,
  createDemoState,
  formatMoney,
  getGreeting,
  formatItalianDate
} from './store.js';
import { updateDonutChart } from './chart.js';
import {
  classifyObjectName,
  detectObjectInMedia,
  drawBoundingBox,
  requestBrowserLocation,
  geocodeCity,
  findNearbyStores
} from './scanner.js';

let state = loadState();
let activeView = 'home';
let activeSlice = null; // null | 'card' | 'cash'
let completeTab = 'total'; // 'total' | 'card' | 'cash' | 'goals'
let txFilter = 'all';   // 'all' | 'card' | 'cash'
let txModalType = 'income';
let txModalMethod = 'card';

// Scanner runtime state
let cameraStream = null;
let userLocation = null; // { lat, lon, label }
let lastDetectedItem = null;
let deferredInstallPrompt = null;
let toastTimer = null;

// ==================== INIT ====================
function init() {
  applyTheme(state.settings.theme);
  applyUiMode(state.settings.uiMode);
  bindNavigation();
  bindHomeEvents();
  bindScannerEvents();
  bindSettingsEvents();
  bindModalEvents();
  setupPWA();
  renderAll();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// ==================== THEME, UI MODE & TOAST ====================
function updateThemeColorMeta() {
  const meta = document.getElementById('theme-color-meta');
  if (!meta) return;
  const isDark = state.settings.theme === 'dark';
  const isComplete = state.settings.uiMode === 'complete' && activeView === 'home';
  if (isComplete) {
    meta.setAttribute('content', isDark ? '#052315' : '#0A5C36');
  } else {
    meta.setAttribute('content', isDark ? '#000000' : '#FAFAFA');
  }
}

function applyTheme(theme) {
  const safeTheme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', safeTheme);
  updateThemeColorMeta();
  const darkToggle = document.getElementById('toggle-dark-mode');
  if (darkToggle) darkToggle.checked = safeTheme === 'dark';
}

function applyUiMode(uiMode) {
  const safeMode = uiMode === 'complete' ? 'complete' : 'smart';
  document.documentElement.setAttribute('data-ui', safeMode);
  updateThemeColorMeta();
  document.querySelectorAll('[data-ui-choice]').forEach((btn) => {
    const isSelected = btn.dataset.uiChoice === safeMode;
    btn.classList.toggle('ui-option--active', isSelected);
    btn.setAttribute('aria-pressed', String(isSelected));
  });
  const txTitle = document.getElementById('transactions-section-title');
  if (txTitle) {
    txTitle.textContent = safeMode === 'complete' ? 'Ultime operazioni' : 'Movimenti recenti';
  }
}

function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add('hidden');
  }, 2600);
}

// ==================== NAVIGATION (3 TASTI) ====================
function bindNavigation() {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchView(btn.dataset.view);
    });
  });
}

function switchView(viewName) {
  if (!['home', 'scanner', 'more'].includes(viewName)) return;
  if (activeView === 'scanner' && viewName !== 'scanner') {
    stopCamera();
  }
  activeView = viewName;

  document.querySelectorAll('.view').forEach((v) => v.classList.remove('view--active'));
  document.getElementById(`view-${viewName}`)?.classList.add('view--active');

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    const isActive = btn.dataset.view === viewName;
    btn.classList.toggle('nav-btn--active', isActive);
    if (isActive) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });

  if (viewName === 'more') syncSettingsInputs();
  if (viewName === 'home') renderHome();
  if (viewName === 'scanner') renderScanHistory();
  updateThemeColorMeta();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

// ==================== RENDER ALL ====================
function renderAll() {
  renderHome();
  syncSettingsInputs();
  renderScanHistory();
}

// ==================== HOME VIEW ====================
function renderHome() {
  const { username, currency, hideBalances, monthlySavingsGoal } = state.settings;

  // Dynamic greeting + date
  const greetingText = getGreeting(username);
  const dateText = formatItalianDate(new Date());
  const initialChar = ((username || 'U').trim()[0] || 'U').toUpperCase();

  document.getElementById('home-greeting').textContent = greetingText;
  document.getElementById('home-date').textContent = dateText;
  document.getElementById('avatar-initial').textContent = initialChar;

  // Sync Complete UI hero header & balance
  const completeGreetEl = document.getElementById('complete-greeting');
  if (completeGreetEl) completeGreetEl.textContent = greetingText;
  const completeDateEl = document.getElementById('complete-date');
  if (completeDateEl) completeDateEl.textContent = dateText;
  const completeAvatarEl = document.getElementById('complete-avatar-initial');
  if (completeAvatarEl) completeAvatarEl.textContent = initialChar;

  // Privacy eye icons (Smart + Complete)
  document.querySelector('.icon-eye-open')?.classList.toggle('hidden', hideBalances);
  document.querySelector('.icon-eye-closed')?.classList.toggle('hidden', !hideBalances);
  document.querySelector('.icon-eye-open-c')?.classList.toggle('hidden', hideBalances);
  document.querySelector('.icon-eye-closed-c')?.classList.toggle('hidden', !hideBalances);

  renderCompleteHero();

  // Donut Chart
  updateDonutChart({
    card: state.balances.card,
    cash: state.balances.cash,
    currency,
    hideBalances,
    activeSlice
  });

  // Monthly Savings calculation
  const now = new Date();
  const curMonth = now.getMonth();
  const curYear = now.getFullYear();

  let monthIn = 0;
  let monthOut = 0;
  for (const tx of state.transactions) {
    const d = new Date(tx.date);
    if (d.getMonth() === curMonth && d.getFullYear() === curYear) {
      if (tx.type === 'income') monthIn += Number(tx.amount) || 0;
      else monthOut += Number(tx.amount) || 0;
    }
  }
  const monthNet = monthIn - monthOut;
  const goal = Math.max(0, Number(monthlySavingsGoal) || 0);
  const pct = goal > 0 ? Math.max(0, Math.min(100, Math.round((Math.max(0, monthNet) / goal) * 100))) : 0;

  document.getElementById('monthly-savings-sub').textContent = `Obiettivo mensile: ${formatMoney(goal, currency, hideBalances)}`;
  document.getElementById('monthly-savings-pct').textContent = `${pct}%`;
  document.getElementById('monthly-savings-bar').style.width = `${pct}%`;

  document.getElementById('stat-month-in').textContent = `+${formatMoney(monthIn, currency, hideBalances)}`;
  document.getElementById('stat-month-out').textContent = `-${formatMoney(monthOut, currency, hideBalances)}`;
  const netEl = document.getElementById('stat-month-net');
  netEl.textContent = `${monthNet >= 0 ? '+' : ''}${formatMoney(monthNet, currency, hideBalances)}`;
  netEl.classList.toggle('text-income', monthNet >= 0);
  netEl.classList.toggle('text-expense', monthNet < 0);

  renderGoals();
  renderTransactions();
}

function renderCompleteHero() {
  const amountEl = document.getElementById('complete-balance-amount');
  const captionEl = document.getElementById('complete-balance-caption');
  if (!amountEl || !captionEl) return;

  const { currency, hideBalances } = state.settings;
  const card = Math.max(0, Number(state.balances.card) || 0);
  const cash = Math.max(0, Number(state.balances.cash) || 0);
  const total = card + cash;
  const goalsSaved = state.goals.reduce((sum, g) => sum + Math.max(0, Number(g.current) || 0), 0);

  let displayVal = total;
  let caption = 'Saldo disponibile · Carte + Contanti';
  if (completeTab === 'card') {
    displayVal = card;
    const pct = total > 0 ? Math.round((card / total) * 1000) / 10 : 0;
    caption = `Disponibile su Carte · ${pct.toLocaleString('it-IT')}% del totale`;
  } else if (completeTab === 'cash') {
    displayVal = cash;
    const pct = total > 0 ? Math.round((cash / total) * 1000) / 10 : 0;
    caption = `Disponibile in Contanti · ${pct.toLocaleString('it-IT')}% del totale`;
  } else if (completeTab === 'goals') {
    displayVal = goalsSaved;
    caption = `Accantonato in ${state.goals.length} ${state.goals.length === 1 ? 'obiettivo' : 'obiettivi'}`;
  }

  amountEl.textContent = formatMoney(displayVal, currency, hideBalances);
  captionEl.textContent = caption;

  // Split bar
  const cardPct = total > 0 ? (card / total) * 100 : 50;
  const cashPct = total > 0 ? 100 - cardPct : 50;
  const barCard = document.getElementById('complete-bar-card');
  const barCash = document.getElementById('complete-bar-cash');
  if (barCard) barCard.style.width = `${total > 0 ? cardPct : 0}%`;
  if (barCash) barCash.style.width = `${total > 0 ? cashPct : 0}%`;

  const legCard = document.getElementById('complete-legend-card');
  const legCash = document.getElementById('complete-legend-cash');
  if (legCard) legCard.textContent = formatMoney(card, currency, hideBalances);
  if (legCash) legCash.textContent = formatMoney(cash, currency, hideBalances);

  document.querySelectorAll('[data-complete-tab]').forEach((btn) => {
    btn.classList.toggle('complete-pill--active', btn.dataset.completeTab === completeTab);
  });
}

function renderGoals() {
  const container = document.getElementById('goals-list');
  const { currency, hideBalances } = state.settings;

  if (!state.goals.length) {
    container.innerHTML = `<div class="card empty-state">Nessun obiettivo di risparmio attivo. Tocca <strong>+ Nuovo</strong> per iniziarne uno!</div>`;
    return;
  }

  container.innerHTML = state.goals
    .map((g) => {
      const target = Math.max(1, Number(g.target) || 1);
      const current = Math.max(0, Number(g.current) || 0);
      const pct = Math.min(100, Math.round((current / target) * 100));
      return `
        <article class="goal-card">
          <div class="goal-top">
            <div>
              <div class="goal-name">${escapeHtml(g.name)}</div>
              <div class="goal-amounts money-value">${formatMoney(current, currency, hideBalances)} / ${formatMoney(target, currency, hideBalances)} · ${pct}%</div>
            </div>
            <div class="goal-actions">
              <button class="btn btn--income btn--sm" data-fund-goal="${escapeHtml(g.id)}" type="button">+ Risparmia</button>
              <button class="icon-btn icon-btn--xs" data-delete-goal="${escapeHtml(g.id)}" type="button" aria-label="Elimina obiettivo" title="Elimina obiettivo">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>
          <div class="progress-track goal-progress">
            <div class="progress-fill" style="width: ${pct}%"></div>
          </div>
        </article>
      `;
    })
    .join('');

  container.querySelectorAll('[data-fund-goal]').forEach((btn) => {
    btn.addEventListener('click', () => openFundGoalModal(btn.dataset.fundGoal));
  });
  container.querySelectorAll('[data-delete-goal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.goals = state.goals.filter((g) => g.id !== btn.dataset.deleteGoal);
      saveState(state);
      renderGoals();
      showToast('Obiettivo eliminato');
    });
  });
}

function renderTransactions() {
  const container = document.getElementById('transactions-list');
  const { currency, hideBalances } = state.settings;

  const filtered = state.transactions.filter((t) => txFilter === 'all' || t.method === txFilter);

  if (!filtered.length) {
    container.innerHTML = `<div class="empty-state">Nessun movimento registrato in questa categoria.</div>`;
    return;
  }

  container.innerHTML = filtered
    .slice(0, 25)
    .map((tx) => {
      const isIncome = tx.type === 'income';
      const methodLabel = tx.method === 'card' ? 'Carta' : 'Contanti';
      const dateStr = new Date(tx.date).toLocaleDateString('it-IT', { day: '2-digit', month: 'short' });
      const title = tx.note ? tx.note : tx.category;
      return `
        <div class="tx-item">
          <div class="tx-icon ${isIncome ? 'tx-icon--income' : 'tx-icon--expense'}">${isIncome ? '+' : '−'}</div>
          <div class="tx-info">
            <div class="tx-title">${escapeHtml(title)}</div>
            <div class="tx-meta">
              <span class="method-tag method-tag--${tx.method}">${methodLabel}</span>
              <span>${escapeHtml(tx.category)}</span>
              <span>· ${dateStr}</span>
            </div>
          </div>
          <div class="tx-right">
            <span class="tx-amount money-value ${isIncome ? 'text-income' : 'text-expense'}">
              ${isIncome ? '+' : '-'}${formatMoney(tx.amount, currency, hideBalances)}
            </span>
            <button class="tx-delete" data-delete-tx="${escapeHtml(tx.id)}" type="button" aria-label="Elimina movimento" title="Elimina movimento">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
            </button>
          </div>
        </div>
      `;
    })
    .join('');

  container.querySelectorAll('[data-delete-tx]').forEach((btn) => {
    btn.addEventListener('click', () => deleteTransaction(btn.dataset.deleteTx));
  });
}

function deleteTransaction(txId) {
  const tx = state.transactions.find((t) => t.id === txId);
  if (!tx) return;
  // Revert its effect on balance
  const delta = tx.type === 'income' ? -Number(tx.amount) : Number(tx.amount);
  state.balances[tx.method] = Math.max(0, round2(state.balances[tx.method] + delta));
  state.transactions = state.transactions.filter((t) => t.id !== txId);
  saveState(state);
  renderHome();
  showToast('Movimento eliminato e saldo aggiornato');
}

function bindHomeEvents() {
  // Privacy toggle (Smart + Complete)
  const togglePrivacy = () => {
    state.settings.hideBalances = !state.settings.hideBalances;
    saveState(state);
    renderHome();
    syncSettingsInputs();
  };
  document.getElementById('btn-toggle-privacy')?.addEventListener('click', togglePrivacy);
  document.getElementById('btn-complete-privacy')?.addEventListener('click', togglePrivacy);

  // Complete UI topbar & hero actions
  document.getElementById('btn-complete-scanner')?.addEventListener('click', () => switchView('scanner'));
  document.getElementById('btn-complete-settings')?.addEventListener('click', () => switchView('more'));
  document.getElementById('btn-complete-income')?.addEventListener('click', () => openTransactionModal('income'));
  document.getElementById('btn-complete-expense')?.addEventListener('click', () => openTransactionModal('expense'));
  document.getElementById('btn-complete-balances')?.addEventListener('click', openBalancesModal);
  document.getElementById('btn-complete-goal')?.addEventListener('click', () => openGoalModal());

  document.querySelectorAll('[data-complete-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      completeTab = btn.dataset.completeTab;
      renderCompleteHero();
      if (completeTab === 'card' || completeTab === 'cash') {
        txFilter = completeTab;
      } else {
        txFilter = 'all';
      }
      document.querySelectorAll('.filter-pills .pill').forEach((p) => p.classList.toggle('pill--active', p.dataset.filter === txFilter));
      renderTransactions();
    });
  });

  // Avatar -> Altro
  document.getElementById('btn-avatar-settings')?.addEventListener('click', () => {
    switchView('more');
    setTimeout(() => document.getElementById('setting-username')?.focus(), 150);
  });

  // Donut slice interactivity
  const toggleSlice = (slice) => {
    activeSlice = activeSlice === slice ? null : slice;
    updateDonutChart({
      card: state.balances.card,
      cash: state.balances.cash,
      currency: state.settings.currency,
      hideBalances: state.settings.hideBalances,
      activeSlice
    });
  };
  document.getElementById('split-btn-card')?.addEventListener('click', () => toggleSlice('card'));
  document.getElementById('split-btn-cash')?.addEventListener('click', () => toggleSlice('cash'));
  document.getElementById('donut-arc-card')?.addEventListener('click', () => toggleSlice('card'));
  document.getElementById('donut-arc-cash')?.addEventListener('click', () => toggleSlice('cash'));

  // Quick action buttons
  document.getElementById('btn-open-income')?.addEventListener('click', () => openTransactionModal('income'));
  document.getElementById('btn-open-expense')?.addEventListener('click', () => openTransactionModal('expense'));
  document.getElementById('btn-open-balances')?.addEventListener('click', openBalancesModal);
  document.getElementById('btn-open-new-goal')?.addEventListener('click', () => openGoalModal());

  // Transaction filters
  document.querySelectorAll('.filter-pills .pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      txFilter = pill.dataset.filter;
      document.querySelectorAll('.filter-pills .pill').forEach((p) => p.classList.toggle('pill--active', p === pill));
      renderTransactions();
    });
  });
}

// ==================== MODALS ====================
function openModal(id) {
  document.getElementById('modal-backdrop')?.classList.remove('hidden');
  document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
  document.getElementById(id)?.classList.remove('hidden');
}

function closeModals() {
  document.getElementById('modal-backdrop')?.classList.add('hidden');
  document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
}

function openTransactionModal(type = 'income') {
  txModalType = type;
  txModalMethod = 'card';
  syncTxModalSegments();
  document.getElementById('form-transaction')?.reset();
  openModal('modal-transaction');
  setTimeout(() => document.getElementById('tx-amount')?.focus(), 80);
}

function syncTxModalSegments() {
  document.querySelectorAll('[data-tx-type]').forEach((b) => {
    b.classList.toggle('seg-btn--active', b.dataset.txType === txModalType);
  });
  document.querySelectorAll('[data-tx-method]').forEach((b) => {
    b.classList.toggle('seg-btn--active', b.dataset.txMethod === txModalMethod);
  });
  document.getElementById('modal-tx-title').textContent = txModalType === 'income' ? 'Nuova entrata' : 'Nuova spesa';
}

function openBalancesModal() {
  document.getElementById('quick-card-balance').value = state.balances.card.toFixed(2);
  document.getElementById('quick-cash-balance').value = state.balances.cash.toFixed(2);
  openModal('modal-balances');
}

function openGoalModal(prefillName = '') {
  document.getElementById('form-goal')?.reset();
  if (prefillName) {
    document.getElementById('goal-name').value = prefillName;
  }
  openModal('modal-goal');
  setTimeout(() => document.getElementById(prefillName ? 'goal-target' : 'goal-name')?.focus(), 80);
}

function openFundGoalModal(goalId) {
  const goal = state.goals.find((g) => g.id === goalId);
  if (!goal) return;
  document.getElementById('fund-goal-id').value = goal.id;
  document.getElementById('fund-goal-subtitle').textContent = `Obiettivo: ${goal.name} (${formatMoney(goal.current, state.settings.currency)} / ${formatMoney(goal.target, state.settings.currency)})`;
  document.getElementById('fund-amount').value = '';
  openModal('modal-goal-fund');
  setTimeout(() => document.getElementById('fund-amount')?.focus(), 80);
}

function bindModalEvents() {
  document.getElementById('modal-backdrop')?.addEventListener('click', closeModals);
  document.querySelectorAll('[data-close-modal]').forEach((btn) => btn.addEventListener('click', closeModals));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModals();
  });

  document.querySelectorAll('[data-tx-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      txModalType = btn.dataset.txType;
      syncTxModalSegments();
    });
  });

  document.querySelectorAll('[data-tx-method]').forEach((btn) => {
    btn.addEventListener('click', () => {
      txModalMethod = btn.dataset.txMethod;
      syncTxModalSegments();
    });
  });

  // Submit Transaction
  document.getElementById('form-transaction')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = parseFloat(document.getElementById('tx-amount').value);
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('Inserisci un importo valido');
      return;
    }
    const category = document.getElementById('tx-category').value;
    const note = document.getElementById('tx-note').value.trim();

    const delta = txModalType === 'income' ? amount : -amount;
    state.balances[txModalMethod] = Math.max(0, round2(state.balances[txModalMethod] + delta));

    state.transactions.unshift({
      id: `tx-${Date.now()}`,
      type: txModalType,
      method: txModalMethod,
      amount: round2(amount),
      category,
      note,
      date: new Date().toISOString()
    });

    saveState(state);
    closeModals();
    renderHome();
    showToast(txModalType === 'income' ? 'Entrata aggiunta!' : 'Spesa registrata!');
  });

  // Submit Quick Balances
  document.getElementById('form-quick-balances')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const cardVal = parseFloat(document.getElementById('quick-card-balance').value);
    const cashVal = parseFloat(document.getElementById('quick-cash-balance').value);
    state.balances.card = Math.max(0, round2(Number.isFinite(cardVal) ? cardVal : 0));
    state.balances.cash = Math.max(0, round2(Number.isFinite(cashVal) ? cashVal : 0));
    saveState(state);
    closeModals();
    renderHome();
    syncSettingsInputs();
    showToast('Saldi aggiornati!');
  });

  // Submit New Goal
  document.getElementById('form-goal')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('goal-name').value.trim();
    const target = parseFloat(document.getElementById('goal-target').value);
    const current = parseFloat(document.getElementById('goal-current').value) || 0;
    if (!name || !Number.isFinite(target) || target <= 0) return;

    state.goals.push({
      id: `g-${Date.now()}`,
      name,
      target: round2(target),
      current: Math.max(0, round2(current))
    });
    saveState(state);
    closeModals();
    renderGoals();
    showToast('Obiettivo di risparmio creato!');
  });

  // Fund Goal presets & submit
  document.querySelectorAll('[data-fund-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('fund-amount').value = btn.dataset.fundPreset;
    });
  });

  document.getElementById('form-goal-fund')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('fund-goal-id').value;
    const amount = parseFloat(document.getElementById('fund-amount').value);
    const goal = state.goals.find((g) => g.id === id);
    if (!goal || !Number.isFinite(amount) || amount <= 0) return;

    goal.current = round2(goal.current + amount);
    saveState(state);
    closeModals();
    renderGoals();
    showToast(`+${formatMoney(amount, state.settings.currency)} aggiunti a "${goal.name}"`);
  });
}

// ==================== SCANNER VIEW ====================
function bindScannerEvents() {
  document.getElementById('btn-request-gps')?.addEventListener('click', handleRequestLocation);
  document.getElementById('btn-toggle-city-bar')?.addEventListener('click', () => {
    document.getElementById('city-bar')?.classList.toggle('hidden');
    document.getElementById('input-city')?.focus();
  });

  document.getElementById('city-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = document.getElementById('input-city').value.trim();
    if (!q) return;
    try {
      setScannerStatus('Ricerca città...');
      const loc = await geocodeCity(q);
      setLocation(loc);
      document.getElementById('city-bar')?.classList.add('hidden');
      showToast(`Zona impostata: ${loc.label}`);
      if (lastDetectedItem) {
        await loadNearbyStoresForItem(lastDetectedItem);
      }
    } catch (err) {
      showToast(err.message || 'Città non trovata');
    } finally {
      hideScannerStatus();
    }
  });

  // Start / Stop Camera
  document.getElementById('btn-start-camera')?.addEventListener('click', async () => {
    if (cameraStream) {
      stopCamera();
      return;
    }
    await startCamera();
  });

  // Capture & Scan live frame
  document.getElementById('btn-capture-scan')?.addEventListener('click', async () => {
    const video = document.getElementById('camera-video');
    if (!video || !cameraStream) return;
    await runAIDetectionOnElement(video);
  });

  // Upload photo file
  document.getElementById('input-photo-file')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    const reader = new FileReader();
    reader.onload = () => {
      const img = document.getElementById('preview-image');
      img.onload = async () => {
        document.getElementById('viewfinder-placeholder')?.classList.add('hidden');
        document.getElementById('camera-video')?.classList.add('hidden');
        img.classList.remove('hidden');
        await runAIDetectionOnElement(img);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });

  // Manual search form
  document.getElementById('manual-scan-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = document.getElementById('input-manual-item').value.trim();
    if (!query) return;
    await handleManualOrChipSearch(query);
  });

  // Quick chips
  document.querySelectorAll('[data-quick-item]').forEach((chip) => {
    chip.addEventListener('click', async () => {
      const item = chip.dataset.quickItem;
      document.getElementById('input-manual-item').value = item;
      await handleManualOrChipSearch(item);
    });
  });

  // Save scanned item as Savings Goal
  document.getElementById('btn-save-as-goal')?.addEventListener('click', () => {
    if (!lastDetectedItem) return;
    openGoalModal(lastDetectedItem.itemName);
  });

  // Clear scan history
  document.getElementById('btn-clear-scans')?.addEventListener('click', () => {
    state.scanHistory = [];
    saveState(state);
    renderScanHistory();
    showToast('Cronologia scansioni svuotata');
  });
}

async function handleRequestLocation() {
  const pill = document.getElementById('btn-request-gps');
  const labelEl = document.getElementById('location-label');
  labelEl.textContent = 'Ricerca GPS...';
  try {
    const loc = await requestBrowserLocation();
    setLocation(loc);
    showToast(`Posizione trovata: ${loc.label}`);
    if (lastDetectedItem) {
      await loadNearbyStoresForItem(lastDetectedItem);
    }
  } catch (err) {
    labelEl.textContent = 'Imposta città';
    pill?.classList.remove('location-pill--active');
    document.getElementById('city-bar')?.classList.remove('hidden');
    showToast(`${err.message}. Puoi inserire la città manualmente.`);
  }
}

function setLocation(loc) {
  userLocation = loc;
  const pill = document.getElementById('btn-request-gps');
  const labelEl = document.getElementById('location-label');
  labelEl.textContent = loc.label;
  pill?.classList.add('location-pill--active');
}

async function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showToast('Fotocamera non disponibile: usa "Carica foto" o la ricerca manuale.');
    return;
  }
  try {
    setScannerStatus('Avvio fotocamera...');
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
      audio: false
    });
    cameraStream = stream;
    const video = document.getElementById('camera-video');
    video.srcObject = stream;
    await video.play();

    document.getElementById('viewfinder-placeholder')?.classList.add('hidden');
    document.getElementById('preview-image')?.classList.add('hidden');
    document.getElementById('overlay-canvas')?.classList.add('hidden');
    video.classList.remove('hidden');
    document.getElementById('scan-laser')?.classList.remove('hidden');

    document.getElementById('btn-start-camera-label').textContent = 'Ferma camera';
    document.getElementById('btn-capture-scan')?.classList.remove('hidden');
    hideScannerStatus();
  } catch (err) {
    hideScannerStatus();
    showToast('Permesso fotocamera negato o non disponibile. Usa "Carica foto".');
  }
}

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach((t) => t.stop());
    cameraStream = null;
  }
  const video = document.getElementById('camera-video');
  if (video) {
    video.srcObject = null;
    video.classList.add('hidden');
  }
  document.getElementById('scan-laser')?.classList.add('hidden');
  document.getElementById('btn-start-camera-label').textContent = 'Avvia fotocamera';
  document.getElementById('btn-capture-scan')?.classList.add('hidden');

  const previewImg = document.getElementById('preview-image');
  if (previewImg && previewImg.classList.contains('hidden')) {
    document.getElementById('viewfinder-placeholder')?.classList.remove('hidden');
  }
}

function setScannerStatus(msg) {
  document.getElementById('scanner-status-text').textContent = msg;
  document.getElementById('scanner-status-pill')?.classList.remove('hidden');
}

function hideScannerStatus() {
  document.getElementById('scanner-status-pill')?.classList.add('hidden');
}

async function runAIDetectionOnElement(mediaEl) {
  try {
    document.getElementById('scan-laser')?.classList.remove('hidden');
    const detected = await detectObjectInMedia(mediaEl, setScannerStatus);
    document.getElementById('scan-laser')?.classList.add('hidden');
    hideScannerStatus();

    if (!detected) {
      showToast('Oggetto non riconosciuto chiaramente. Prova ad avvicinarti o cercalo manualmente.');
      return;
    }

    const canvas = document.getElementById('overlay-canvas');
    drawBoundingBox(canvas, mediaEl, detected.bbox, `${detected.itemName} (${detected.confidence}%)`);
    await presentScanResult(detected, `AI · ${detected.confidence}% sicuro`);
  } catch (err) {
    document.getElementById('scan-laser')?.classList.add('hidden');
    hideScannerStatus();
    showToast('Errore nel caricamento AI. Controlla la connessione o usa la ricerca manuale.');
  }
}

async function handleManualOrChipSearch(query) {
  const mapped = classifyObjectName(query, false);
  await presentScanResult(mapped, 'Ricerca manuale');
}

async function presentScanResult(item, badgeText) {
  lastDetectedItem = item;

  // Save in history
  state.scanHistory = [
    item.itemName,
    ...state.scanHistory.filter((x) => x.toLowerCase() !== item.itemName.toLowerCase())
  ].slice(0, 8);
  saveState(state);
  renderScanHistory();

  // Show result card
  document.getElementById('scan-result-card')?.classList.remove('hidden');
  document.getElementById('result-confidence').textContent = badgeText;
  document.getElementById('result-item-name').textContent = item.itemName;
  document.getElementById('result-category-label').textContent = `Categoria: ${item.category}`;

  const mapsQuery = userLocation
    ? `${item.mapsQuery} vicino a ${userLocation.label}`
    : item.mapsQuery;
  document.getElementById('link-google-maps-search').href =
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`;
  document.getElementById('link-google-shopping').href =
    `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(item.itemName)}`;

  // Ensure we have location (try browser GPS automatically once with a quick 4.5s timeout)
  if (!userLocation) {
    renderLocationNeededMessage(item, true);
    try {
      setScannerStatus('Rilevamento posizione...');
      const loc = await Promise.race([
        requestBrowserLocation(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout GPS')), 4500))
      ]);
      setLocation(loc);
    } catch {
      document.getElementById('city-bar')?.classList.remove('hidden');
      renderLocationNeededMessage(item, false);
      hideScannerStatus();
      return;
    } finally {
      hideScannerStatus();
    }
  }

  await loadNearbyStoresForItem(item);
}

function renderLocationNeededMessage(item, checking = false) {
  const section = document.getElementById('stores-section');
  const list = document.getElementById('stores-list');
  section?.classList.remove('hidden');
  document.getElementById('stores-section-title').textContent = 'Negozi vicini';
  list.innerHTML = `
    <div class="card empty-state">
      <p style="margin:0 0 12px;">${
        checking
          ? `Rilevamento posizione GPS in corso per trovare <strong>${escapeHtml(item.itemName)}</strong>...`
          : `Attiva il <strong>GPS</strong> o inserisci la tua <strong>città</strong> qui sopra per vedere i negozi reali vicini a te dove trovare <strong>${escapeHtml(item.itemName)}</strong>.`
      }</p>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
        <button type="button" class="btn btn--secondary btn--sm" id="btn-inline-set-city">Inserisci città</button>
        <a class="btn btn--primary btn--sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.mapsQuery)}" target="_blank" rel="noopener noreferrer">
          Cerca su Google Maps
        </a>
      </div>
    </div>
  `;
  document.getElementById('btn-inline-set-city')?.addEventListener('click', () => {
    document.getElementById('city-bar')?.classList.remove('hidden');
    document.getElementById('input-city')?.focus();
  });
}

async function loadNearbyStoresForItem(item) {
  if (!userLocation) {
    renderLocationNeededMessage(item);
    return;
  }

  const section = document.getElementById('stores-section');
  const list = document.getElementById('stores-list');
  section?.classList.remove('hidden');
  document.getElementById('stores-section-title').textContent = `Negozi vicino a ${userLocation.label}`;
  list.innerHTML = `<div class="card empty-state">Ricerca negozi reali nella tua zona...</div>`;

  // Update maps link with latest location
  document.getElementById('link-google-maps-search').href =
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${item.mapsQuery} vicino a ${userLocation.label}`)}`;

  try {
    const stores = await findNearbyStores(userLocation.lat, userLocation.lon, item.osmShops);
    if (!stores.length) {
      list.innerHTML = `
        <div class="card empty-state">
          <p style="margin:0 0 10px;">Nessun negozio specifico mappato su OpenStreetMap nei dintorni immediati per <strong>${escapeHtml(item.category)}</strong>.</p>
          <a class="btn btn--primary btn--sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${item.mapsQuery} vicino a ${userLocation.label}`)}" target="_blank" rel="noopener noreferrer">
            Cerca su Google Maps
          </a>
        </div>
      `;
      return;
    }

    list.innerHTML = stores
      .map((s) => {
        const gmapsDir = `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}`;
        const osmUrl = `https://www.openstreetmap.org/?mlat=${s.lat}&mlon=${s.lon}#map=17/${s.lat}/${s.lon}`;
        return `
          <article class="store-card">
            <div class="store-top">
              <div class="store-name">${escapeHtml(s.name)}</div>
              <span class="store-distance">${escapeHtml(s.distanceText)}</span>
            </div>
            <div class="store-meta">
              <strong>${escapeHtml(s.shopType)}</strong> · ${escapeHtml(s.address)}
              ${s.openingHours ? `<br/>Orari: ${escapeHtml(s.openingHours)}` : ''}
            </div>
            <div class="store-actions">
              <a class="btn btn--primary btn--sm" href="${gmapsDir}" target="_blank" rel="noopener noreferrer">Indicazioni</a>
              <a class="btn btn--secondary btn--sm" href="${osmUrl}" target="_blank" rel="noopener noreferrer">Mappa</a>
            </div>
          </article>
        `;
      })
      .join('');
  } catch (err) {
    list.innerHTML = `
      <div class="card empty-state">
        <p style="margin:0 0 10px;">Il servizio mappe OpenStreetMap è momentaneamente occupato. Puoi cercare subito i negozi su Google Maps:</p>
        <a class="btn btn--primary btn--sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${item.mapsQuery} vicino a ${userLocation.label}`)}" target="_blank" rel="noopener noreferrer">
          Apri su Google Maps
        </a>
      </div>
    `;
  }
}

function renderScanHistory() {
  const container = document.getElementById('scan-history-list');
  const clearBtn = document.getElementById('btn-clear-scans');
  if (!state.scanHistory.length) {
    container.innerHTML = `<div class="empty-state" style="padding: 8px 0;">Le tue scansioni recenti appariranno qui.</div>`;
    clearBtn?.classList.add('hidden');
    return;
  }
  clearBtn?.classList.remove('hidden');
  container.innerHTML = state.scanHistory
    .map((item) => `<button type="button" class="history-pill" data-history-item="${escapeHtml(item)}">${escapeHtml(item)}</button>`)
    .join('');

  container.querySelectorAll('[data-history-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('input-manual-item').value = btn.dataset.historyItem;
      handleManualOrChipSearch(btn.dataset.historyItem);
    });
  });
}

// ==================== ALTRO / SETTINGS VIEW ====================
function syncSettingsInputs() {
  document.getElementById('setting-username').value = state.settings.username || '';
  document.getElementById('toggle-dark-mode').checked = state.settings.theme === 'dark';
  document.getElementById('toggle-privacy-setting').checked = Boolean(state.settings.hideBalances);
  document.getElementById('setting-card-balance').value = state.balances.card.toFixed(2);
  document.getElementById('setting-cash-balance').value = state.balances.cash.toFixed(2);
  document.getElementById('setting-monthly-goal').value = state.settings.monthlySavingsGoal;
  document.getElementById('setting-currency').value = state.settings.currency || 'EUR';
}

function bindSettingsEvents() {
  // Username save
  const saveUsername = () => {
    const val = document.getElementById('setting-username').value.trim();
    state.settings.username = val || 'Utente';
    saveState(state);
    renderHome();
    showToast(`Nome aggiornato: ${state.settings.username}`);
  };
  document.getElementById('btn-save-username')?.addEventListener('click', saveUsername);
  document.getElementById('setting-username')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveUsername();
    }
  });

  // Dark Mode toggle
  document.getElementById('toggle-dark-mode')?.addEventListener('change', (e) => {
    state.settings.theme = e.target.checked ? 'dark' : 'light';
    applyTheme(state.settings.theme);
    saveState(state);
    showToast(e.target.checked ? 'Dark Mode attivata' : 'Modalità chiara attivata');
  });

  // UI Mode selector (Smart / Complete)
  document.querySelectorAll('[data-ui-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.uiChoice === 'complete' ? 'complete' : 'smart';
      state.settings.uiMode = nextMode;
      applyUiMode(nextMode);
      saveState(state);
      renderHome();
      showToast(nextMode === 'complete' ? 'Interfaccia Complete attivata' : 'Interfaccia Smart attivata');
    });
  });

  // Privacy toggle
  document.getElementById('toggle-privacy-setting')?.addEventListener('change', (e) => {
    state.settings.hideBalances = e.target.checked;
    saveState(state);
    renderHome();
  });

  // Wallet balances & preferences form
  document.getElementById('settings-wallet-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const card = parseFloat(document.getElementById('setting-card-balance').value);
    const cash = parseFloat(document.getElementById('setting-cash-balance').value);
    const goal = parseFloat(document.getElementById('setting-monthly-goal').value);
    const currency = document.getElementById('setting-currency').value;

    state.balances.card = Math.max(0, round2(Number.isFinite(card) ? card : 0));
    state.balances.cash = Math.max(0, round2(Number.isFinite(cash) ? cash : 0));
    state.settings.monthlySavingsGoal = Math.max(0, round2(Number.isFinite(goal) ? goal : 0));
    state.settings.currency = currency;

    saveState(state);
    renderHome();
    showToast('Portafoglio e preferenze salvati!');
  });

  // Export JSON
  document.getElementById('btn-export-data')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `valora-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup esportato!');
  });

  // Import JSON
  document.getElementById('input-import-json')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || typeof parsed !== 'object' || !parsed.balances) {
          throw new Error('File non valido');
        }
        state = {
          ...createDemoState(),
          ...parsed,
          settings: { ...createDemoState().settings, ...(parsed.settings || {}) }
        };
        saveState(state);
        applyTheme(state.settings.theme);
        applyUiMode(state.settings.uiMode);
        renderAll();
        showToast('Backup importato con successo!');
      } catch {
        showToast('File backup non valido.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  // Load demo data
  document.getElementById('btn-load-demo')?.addEventListener('click', () => {
    const currentTheme = state.settings.theme;
    const currentName = state.settings.username;
    const currentUi = state.settings.uiMode;
    state = createDemoState();
    state.settings.theme = currentTheme;
    state.settings.username = currentName;
    state.settings.uiMode = currentUi;
    saveState(state);
    renderAll();
    showToast('Dati di esempio caricati');
  });

  // Reset all data
  document.getElementById('btn-reset-data')?.addEventListener('click', () => {
    if (!confirm('Vuoi davvero azzerare tutti i saldi, obiettivi e movimenti?')) return;
    state.balances = { card: 0, cash: 0 };
    state.goals = [];
    state.transactions = [];
    state.scanHistory = [];
    saveState(state);
    renderAll();
    showToast('Tutti i dati sono stati azzerati');
  });
}

// ==================== PWA SUPPORT ====================
function setupPWA() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  const installBtn = document.getElementById('btn-install-pwa');
  const installDesc = document.getElementById('pwa-install-desc');

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (installBtn) installBtn.textContent = 'Installa subito Valora';
  });

  installBtn?.addEventListener('click', async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const res = await deferredInstallPrompt.userChoice;
      if (res.outcome === 'accepted') {
        showToast('Valora installata!');
      }
      deferredInstallPrompt = null;
      return;
    }
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isIOS) {
      if (installDesc) {
        installDesc.textContent = 'Su Safari tocca il tasto Condividi (quadrato con freccia in su) e poi "Aggiungi alla schermata Home".';
      }
      showToast('Su iPhone: Condividi → Aggiungi alla schermata Home');
    } else {
      if (installDesc) {
        installDesc.textContent = 'Apri il menu del browser (⋮) e scegli "Installa app" o "Aggiungi a schermata Home".';
      }
      showToast('Menu del browser → Installa app / Aggiungi a Home');
    }
  });
}

// ==================== UTILS ====================
function round2(n) {
  return Math.round(n * 100) / 100;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
