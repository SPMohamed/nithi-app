import { getCurrentAccount, loadUserData, saveUserData } from './store.js';
import { t } from './i18n.js';
import { collectUpcomingDues, esc } from './utils.js';
import { icon, openModal, closeModal } from './ui.js';
import { renderAuthView } from './views/auth.js';
import { renderHomeView } from './views/home.js';
import { renderCashView, openTransactionModal } from './views/cash.js';
import { renderLoansView, openLoanModal } from './views/loans.js';
import { renderAssetsView, openSavingModal, openInsuranceModal } from './views/assets.js';
import { renderMoreView } from './views/more.js';

const appRoot = document.getElementById('app');

let state = {
  account: getCurrentAccount(),
  data: null,
  tab: 'home', // 'home' | 'cash' | 'loans' | 'assets' | 'more'
  cashState: null,
  loanState: null,
  assetsState: null,
  moreState: null
};

if (state.account) {
  state.data = loadUserData(state.account.id);
}

function updateData(mutator) {
  if (!state.account || !state.data) return;
  mutator(state.data);
  saveUserData(state.account.id, state.data);
  renderChromeBadges();
}

function navigate(tab, sub = null) {
  state.tab = tab;
  if (tab === 'assets' && sub) state.assetsState = { sub };
  if (tab === 'more') state.moreState = { sub: sub || 'menu' };
  render();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function openQuickModal(kind = 'menu') {
  if (!state.account) return;
  if (kind === 'income' || kind === 'expense') {
    openTransactionModal({
      account: state.account,
      type: kind,
      onSave(item) {
        updateData((d) => d.transactions.push(item));
        render();
      }
    });
    return;
  }
  if (kind === 'loan') {
    openLoanModal({
      account: state.account,
      onSave(item) {
        updateData((d) => d.loans.push(item));
        navigate('loans');
      }
    });
    return;
  }
  if (kind === 'saving') {
    openSavingModal({
      account: state.account,
      customTypes: state.data?.customSavingTypes || [],
      existingSavings: state.data?.savings || [],
      onSave(item) {
        updateData((d) => {
          d.savings.push(item);
          d.customSavingTypes = Array.isArray(d.customSavingTypes) ? d.customSavingTypes : [];
          const cleanType = String(item.schemeType || '').trim();
          if (cleanType && !d.customSavingTypes.some((x) => x.toLowerCase() === cleanType.toLowerCase())) {
            d.customSavingTypes.unshift(cleanType);
          }
        });
        navigate('assets', 'savings');
      }
    });
    return;
  }
  if (kind === 'insurance') {
    openInsuranceModal({
      account: state.account,
      onSave(item) {
        updateData((d) => d.insurances.push(item));
        navigate('assets', 'insurance');
      }
    });
    return;
  }

  openModal({
    title: t('quick_add', state.account.lang || 'en'),
    html: `
      <div class="add-menu-grid">
        <button class="add-menu-btn" data-qm="income">
          <span class="card-icon tone-income">${icon('arrowUp')}</span>
          <div><strong>Income</strong><span>Varavu / Sales</span></div>
        </button>
        <button class="add-menu-btn" data-qm="expense">
          <span class="card-icon tone-expense">${icon('arrowDown')}</span>
          <div><strong>Expense</strong><span>Selavu / Bills</span></div>
        </button>
        <button class="add-menu-btn" data-qm="loan">
          <span class="card-icon tone-loan">${icon('loan')}</span>
          <div><strong>Loan / EMI</strong><span>Kadan tracker</span></div>
        </button>
        <button class="add-menu-btn" data-qm="saving">
          <span class="card-icon tone-gold">${icon('savings')}</span>
          <div><strong>Savings</strong><span>Any saving type</span></div>
        </button>
        <button class="add-menu-btn" data-qm="insurance" style="grid-column:span 2;">
          <span class="card-icon tone-insurance">${icon('shield')}</span>
          <div><strong>Insurance Policy</strong><span>LIC, Health, Vehicle, Term renewals</span></div>
        </button>
      </div>
    `,
    onMount(body) {
      body.querySelectorAll('[data-qm]').forEach((b) => {
        b.addEventListener('click', () => {
          closeModal();
          openQuickModal(b.dataset.qm);
        });
      });
    }
  });
}

function renderChromeBadges() {
  const dot = document.getElementById('bell-dot');
  if (!dot || !state.data) return;
  const dues = collectUpcomingDues(state.data, 7);
  dot.style.display = dues.length > 0 ? 'block' : 'none';
}

function render() {
  if (!state.account) {
    appRoot.innerHTML = `<div class="phone-shell" id="auth-shell"></div>`;
    renderAuthView(document.getElementById('auth-shell'), {
      onSuccess(acc) {
        state.account = acc;
        state.data = loadUserData(acc.id);
        state.tab = 'home';
        state.cashState = null;
        state.loanState = null;
        state.assetsState = null;
        state.moreState = null;
        render();
      }
    });
    return;
  }

  const acc = state.account;
  const lang = acc.lang || 'en';
  const hasUrgentDue = collectUpcomingDues(state.data, 7).length > 0;

  appRoot.innerHTML = `
    <div class="phone-shell">
      <header class="topbar">
        <div class="topbar-brand">
          <div class="brand-mark">நி</div>
          <div class="topbar-title-wrap">
            <div class="topbar-name">${esc(acc.displayName)}</div>
            <div class="topbar-sub">
              <span>${acc.accountType === 'company' ? 'Company' : 'Personal'}</span>
              <span>•</span>
              <span>@${esc(acc.username)}</span>
            </div>
          </div>
        </div>
        <div class="topbar-actions">
          <button class="icon-btn" id="bell-btn" aria-label="Upcoming dues">
            ${icon('bell')}
            <span class="icon-dot" id="bell-dot" style="display:${hasUrgentDue ? 'block' : 'none'};"></span>
          </button>
        </div>
      </header>

      <main class="content" id="view-content"></main>
      <footer class="app-footer in-shell">Developed by <strong>Jaz</strong></footer>

      <button class="fab" id="fab-btn" aria-label="Quick Add">${icon('plus')}</button>

      <nav class="bottom-nav" aria-label="Primary navigation">
        <button class="nav-btn ${state.tab === 'home' ? 'active' : ''}" data-tab="home">
          ${icon('home')}<span>${t('nav_home', lang)}</span>
        </button>
        <button class="nav-btn ${state.tab === 'cash' ? 'active' : ''}" data-tab="cash">
          ${icon('cash')}<span>${t('nav_cash', lang)}</span>
        </button>
        <button class="nav-btn ${state.tab === 'loans' ? 'active' : ''}" data-tab="loans">
          ${icon('loan')}<span>${t('nav_loans', lang)}</span>
        </button>
        <button class="nav-btn ${state.tab === 'assets' ? 'active' : ''}" data-tab="assets">
          ${icon('assets')}<span>${t('nav_assets', lang)}</span>
        </button>
        <button class="nav-btn ${state.tab === 'more' ? 'active' : ''}" data-tab="more">
          ${icon('more')}<span>${t('nav_more', lang)}</span>
        </button>
      </nav>
    </div>
  `;

  document.getElementById('fab-btn').addEventListener('click', () => openQuickModal('menu'));
  document.getElementById('bell-btn').addEventListener('click', () => navigate('more', 'reminders'));
  appRoot.querySelectorAll('[data-tab]').forEach((b) => {
    b.addEventListener('click', () => navigate(b.dataset.tab));
  });

  const content = document.getElementById('view-content');
  const ctx = {
    account: state.account,
    data: state.data,
    cashState: state.cashState,
    loanState: state.loanState,
    assetsState: state.assetsState,
    moreState: state.moreState,
    updateData,
    navigate,
    openQuickModal,
    onAccountChange(updated) {
      state.account = updated;
      render();
    },
    onLogout() {
      state.account = null;
      state.data = null;
      render();
    }
  };

  if (state.tab === 'home') renderHomeView(content, ctx);
  else if (state.tab === 'cash') renderCashView(content, ctx);
  else if (state.tab === 'loans') renderLoansView(content, ctx);
  else if (state.tab === 'assets') renderAssetsView(content, ctx);
  else renderMoreView(content, ctx);
}

render();

// Register service worker for offline mobile install (PWA)
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
