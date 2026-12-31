// State & LocalStorage management for Valora

const STORAGE_KEY = 'valora_state_v1';

const CURRENCY_MAP = {
  EUR: { symbol: '€', locale: 'it-IT' },
  USD: { symbol: '$', locale: 'en-US' },
  GBP: { symbol: '£', locale: 'en-GB' },
  CHF: { symbol: 'CHF', locale: 'de-CH' }
};

export function createDemoState() {
  const now = Date.now();
  const day = 86400000;
  return {
    settings: {
      username: 'Utente',
      theme: window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
      uiMode: 'smart',
      currency: 'EUR',
      monthlySavingsGoal: 300,
      hideBalances: false
    },
    balances: {
      card: 1240.5,
      cash: 315.0
    },
    goals: [
      { id: 'g-1', name: 'Fondo emergenza', target: 1000, current: 450 },
      { id: 'g-2', name: 'Viaggio estivo', target: 600, current: 220 }
    ],
    transactions: [
      {
        id: 't-1',
        type: 'income',
        method: 'card',
        amount: 450,
        category: 'Stipendio / Paghetta',
        note: 'Accredito mensile',
        date: new Date(now - day * 1).toISOString()
      },
      {
        id: 't-2',
        type: 'expense',
        method: 'cash',
        amount: 18.5,
        category: 'Spesa alimentare',
        note: 'Supermercato',
        date: new Date(now - day * 2).toISOString()
      },
      {
        id: 't-3',
        type: 'expense',
        method: 'card',
        amount: 39.9,
        category: 'Shopping',
        note: 'Accessori',
        date: new Date(now - day * 4).toISOString()
      }
    ],
    scanHistory: []
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const demo = createDemoState();
      saveState(demo);
      return demo;
    }
    const parsed = JSON.parse(raw);
    const fallback = createDemoState();
    return {
      settings: { ...fallback.settings, ...(parsed.settings || {}) },
      balances: {
        card: Math.max(0, Number(parsed.balances?.card ?? 0)),
        cash: Math.max(0, Number(parsed.balances?.cash ?? 0))
      },
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      scanHistory: Array.isArray(parsed.scanHistory) ? parsed.scanHistory : []
    };
  } catch {
    return createDemoState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Impossibile salvare lo stato in localStorage:', err);
  }
}

export function formatMoney(amount, currencyCode = 'EUR', hidden = false) {
  if (hidden) return '••••••';
  const cfg = CURRENCY_MAP[currencyCode] || CURRENCY_MAP.EUR;
  const num = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  try {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num);
  } catch {
    return `${cfg.symbol} ${num.toFixed(2)}`;
  }
}

export function getGreeting(username) {
  const hour = new Date().getHours();
  let prefix = 'Buonasera';
  if (hour >= 5 && hour < 12) prefix = 'Buongiorno';
  else if (hour >= 12 && hour < 18) prefix = 'Buon pomeriggio';
  const cleanName = (username || 'Utente').trim() || 'Utente';
  return `${prefix}, ${cleanName}`;
}

export function formatItalianDate(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('it-IT', {
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    }).format(date);
  } catch {
    return date.toLocaleDateString('it-IT');
  }
}
