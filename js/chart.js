// Interactive SVG Donut Chart (Carte vs Contanti)

import { formatMoney } from './store.js';

const RADIUS = 84;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function updateDonutChart({ card, cash, currency, hideBalances, activeSlice = null }) {
  const arcCard = document.getElementById('donut-arc-card');
  const arcCash = document.getElementById('donut-arc-cash');
  const totalEl = document.getElementById('donut-total');
  const labelEl = document.getElementById('donut-center-label');
  const subEl = document.getElementById('donut-sub');

  const amountCardEl = document.getElementById('amount-card');
  const amountCashEl = document.getElementById('amount-cash');
  const pctCardEl = document.getElementById('pct-card');
  const pctCashEl = document.getElementById('pct-cash');

  const splitCardBtn = document.getElementById('split-btn-card');
  const splitCashBtn = document.getElementById('split-btn-cash');

  const safeCard = Math.max(0, Number(card) || 0);
  const safeCash = Math.max(0, Number(cash) || 0);
  const total = safeCard + safeCash;

  const cardRatio = total > 0 ? safeCard / total : 0;
  const cashRatio = total > 0 ? safeCash / total : 0;

  const cardPct = total > 0 ? Math.round(cardRatio * 1000) / 10 : 0;
  const cashPct = total > 0 ? Math.round((100 - cardPct) * 10) / 10 : 0;

  // Symmetrical gap between rounded linecaps (stroke-width 18 -> 9px per cap -> 26px center-to-center gives crisp 8px gap)
  const hasBoth = safeCard > 0 && safeCash > 0;
  const gap = hasBoth ? 26 : 0;

  const cardLen = safeCard > 0 ? Math.max(4, cardRatio * CIRCUMFERENCE - gap) : 0;
  const cashLen = safeCash > 0 ? Math.max(4, cashRatio * CIRCUMFERENCE - gap) : 0;

  if (arcCard) {
    arcCard.style.strokeDasharray = `${cardLen} ${CIRCUMFERENCE}`;
    arcCard.style.strokeDashoffset = hasBoth ? `${-(gap / 2)}` : '0';
    arcCard.style.opacity = safeCard > 0 ? '' : '0';
  }

  if (arcCash) {
    const offset = hasBoth ? -(cardRatio * CIRCUMFERENCE + gap / 2) : 0;
    arcCash.style.strokeDasharray = `${cashLen} ${CIRCUMFERENCE}`;
    arcCash.style.strokeDashoffset = `${offset}`;
    arcCash.style.opacity = safeCash > 0 ? '' : '0';
  }

  // Highlight state when user taps a slice or card
  arcCard?.classList.toggle('donut-arc--highlighted', activeSlice === 'card');
  arcCard?.classList.toggle('donut-arc--dimmed', activeSlice === 'cash');
  arcCash?.classList.toggle('donut-arc--highlighted', activeSlice === 'cash');
  arcCash?.classList.toggle('donut-arc--dimmed', activeSlice === 'card');

  splitCardBtn?.classList.toggle('split-item--active', activeSlice === 'card');
  splitCashBtn?.classList.toggle('split-item--active', activeSlice === 'cash');

  // Center readout
  if (activeSlice === 'card') {
    labelEl.textContent = 'SOLDI NELLE CARTE';
    totalEl.textContent = formatMoney(safeCard, currency, hideBalances);
    subEl.textContent = `${cardPct.toLocaleString('it-IT')}% del patrimonio`;
  } else if (activeSlice === 'cash') {
    labelEl.textContent = 'SOLDI CONTANTI';
    totalEl.textContent = formatMoney(safeCash, currency, hideBalances);
    subEl.textContent = `${cashPct.toLocaleString('it-IT')}% del patrimonio`;
  } else {
    labelEl.textContent = 'PATRIMONIO TOTALE';
    totalEl.textContent = formatMoney(total, currency, hideBalances);
    subEl.textContent = total > 0 ? 'Carte + Contanti' : 'Tocca "Saldi" per iniziare';
  }

  amountCardEl.textContent = formatMoney(safeCard, currency, hideBalances);
  amountCashEl.textContent = formatMoney(safeCash, currency, hideBalances);
  pctCardEl.textContent = `${cardPct.toLocaleString('it-IT')}%`;
  pctCashEl.textContent = `${cashPct.toLocaleString('it-IT')}%`;
}
