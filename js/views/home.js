import {
  formatMoney,
  formatDateShort,
  currentMonthKey,
  shiftMonth,
  calcLoanStats,
  calcSavingStats,
  annualizePremium,
  collectUpcomingDues,
  esc
} from '../utils.js';
import { t } from '../i18n.js';
import { icon, dueBadgeHtml } from '../ui.js';

function buildMonthlyBarsSvg(transactions, cur) {
  const months = [];
  const base = currentMonthKey();
  for (let i = 5; i >= 0; i--) {
    const mk = shiftMonth(base, -i);
    const [y, m] = mk.split('-').map(Number);
    const label = new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short' });
    let inc = 0;
    let exp = 0;
    for (const tx of transactions) {
      if ((tx.date || '').slice(0, 7) === mk) {
        if (tx.type === 'income') inc += Number(tx.amount) || 0;
        else exp += Number(tx.amount) || 0;
      }
    }
    months.push({ mk, label, inc, exp });
  }

  const maxVal = Math.max(1000, ...months.flatMap((m) => [m.inc, m.exp]));
  const W = 380;
  const H = 132;
  const padB = 22;
  const padT = 8;
  const plotH = H - padB - padT;
  const groupW = W / months.length;

  const bars = months
    .map((m, idx) => {
      const gx = idx * groupW + groupW / 2;
      const bw = 13;
      const ih = Math.max(m.inc > 0 ? 3 : 0, (m.inc / maxVal) * plotH);
      const eh = Math.max(m.exp > 0 ? 3 : 0, (m.exp / maxVal) * plotH);
      return `
        <g>
          <rect x="${gx - bw - 2}" y="${padT + plotH - ih}" width="${bw}" height="${ih}" rx="3.5" fill="#0E6245"/>
          <rect x="${gx + 2}" y="${padT + plotH - eh}" width="${bw}" height="${eh}" rx="3.5" fill="#E06C5D"/>
          <text x="${gx}" y="${H - 5}" text-anchor="middle" font-size="10.5" fill="#6F7D76" font-weight="600">${esc(m.label)}</text>
        </g>
      `;
    })
    .join('');

  return `
    <div class="chart-box">
      <svg viewBox="0 0 ${W} ${H}" width="100%" height="132" role="img" aria-label="6-month income vs expense chart">
        <line x1="0" y1="${padT + plotH}" x2="${W}" y2="${padT + plotH}" stroke="#E2E7E3" stroke-width="1"/>
        <line x1="0" y1="${padT + plotH / 2}" x2="${W}" y2="${padT + plotH / 2}" stroke="#EDF1EE" stroke-dasharray="3 3" stroke-width="1"/>
        ${bars}
      </svg>
      <div class="chart-legend">
        <span><span class="legend-dot" style="background:#0E6245"></span>Income</span>
        <span><span class="legend-dot" style="background:#E06C5D"></span>Expense</span>
        <span style="margin-left:auto;color:#7B8881;">Peak: ${formatMoney(maxVal, cur, true)}</span>
      </div>
    </div>
  `;
}

export function renderHomeView(container, ctx) {
  const { account, data, navigate, openQuickModal } = ctx;
  const cur = account.currency || 'INR';
  const lang = account.lang || 'en';
  const thisMonth = currentMonthKey();

  let monthInc = 0;
  let monthExp = 0;
  let totalCashIn = 0;
  let totalCashOut = 0;
  for (const tx of data.transactions) {
    const a = Number(tx.amount) || 0;
    if (tx.type === 'income') {
      totalCashIn += a;
      if ((tx.date || '').slice(0, 7) === thisMonth) monthInc += a;
    } else {
      totalCashOut += a;
      if ((tx.date || '').slice(0, 7) === thisMonth) monthExp += a;
    }
  }
  const monthNet = monthInc - monthExp;
  const cashBalance = totalCashIn - totalCashOut;

  let loanBal = 0;
  let activeLoans = 0;
  let balanceEmisTotal = 0;
  for (const l of data.loans) {
    const st = calcLoanStats(l);
    if (!st.isClosed) {
      activeLoans++;
      loanBal += st.remainingAmount;
      balanceEmisTotal += st.balanceEmis;
    }
  }

  let totalSaved = 0;
  let activeSchemes = 0;
  for (const s of data.savings) {
    const st = calcSavingStats(s);
    totalSaved += st.totalSaved;
    if (!st.isMatured) activeSchemes++;
  }

  let activeIns = 0;
  let annualPrem = 0;
  let totalCover = 0;
  for (const ins of data.insurances) {
    if (ins.status !== 'closed') {
      activeIns++;
      annualPrem += annualizePremium(ins.premiumAmount, ins.frequency);
      totalCover += Number(ins.sumAssured) || 0;
    }
  }

  const netWorth = totalSaved + cashBalance - loanBal;
  const dues = collectUpcomingDues(data, 30);
  const recentTx = [...data.transactions]
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, 5);

  const budgetLimit = Number(data.budgets?.monthlyTotal) || 0;
  const budgetPct = budgetLimit > 0 ? Math.min(100, Math.round((monthExp / budgetLimit) * 100)) : 0;

  container.innerHTML = `
    <div class="hero-card">
      <div class="hero-label">
        <span>${t('net_worth', lang)}</span>
        <span class="hero-pill">${account.accountType === 'company' ? t('company', lang) : t('personal', lang)}</span>
      </div>
      <div class="hero-value num">${formatMoney(netWorth, cur)}</div>
      <div class="hero-grid">
        <div>
          <div class="hero-stat-label">${t('income', lang)} (${thisMonth.slice(5)}/${thisMonth.slice(2, 4)})</div>
          <div class="hero-stat-val num">+ ${formatMoney(monthInc, cur, true)}</div>
        </div>
        <div>
          <div class="hero-stat-label">${t('expense', lang)} (${thisMonth.slice(5)}/${thisMonth.slice(2, 4)})</div>
          <div class="hero-stat-val num">− ${formatMoney(monthExp, cur, true)}</div>
        </div>
      </div>
      <div class="mt-10 flex-between" style="font-size:12px;opacity:0.9;">
        <span>${t('this_month_net', lang)}</span>
        <strong class="num">${monthNet >= 0 ? '+' : '−'} ${formatMoney(Math.abs(monthNet), cur)}</strong>
      </div>
    </div>

    <div class="quick-grid">
      <button class="quick-tile" data-qa="income">
        <span class="quick-icon tone-income">${icon('arrowUp')}</span>
        <span>${lang === 'ta' ? 'Varavu' : 'Income'}</span>
      </button>
      <button class="quick-tile" data-qa="expense">
        <span class="quick-icon tone-expense">${icon('arrowDown')}</span>
        <span>${lang === 'ta' ? 'Selavu' : 'Expense'}</span>
      </button>
      <button class="quick-tile" data-qa="loan">
        <span class="quick-icon tone-loan">${icon('loan')}</span>
        <span>${lang === 'ta' ? 'Kadan' : 'Loan'}</span>
      </button>
      <button class="quick-tile" data-qa="saving">
        <span class="quick-icon tone-gold">${icon('savings')}</span>
        <span>${t('savings', lang)}</span>
      </button>
    </div>

    <div class="stat-grid-2">
      <button class="mini-stat" data-nav="loans">
        <span class="mini-stat-label">${t('total_loan_bal', lang)}</span>
        <span class="mini-stat-value num text-loan">${formatMoney(loanBal, cur, true)}</span>
        <span class="mini-stat-meta">${activeLoans} active • ${balanceEmisTotal} EMIs left</span>
      </button>
      <button class="mini-stat" data-nav="assets:savings">
        <span class="mini-stat-label">${t('total_saved', lang)}</span>
        <span class="mini-stat-value num text-gold">${formatMoney(totalSaved, cur, true)}</span>
        <span class="mini-stat-meta">${activeSchemes} active • ${data.savings.length} total</span>
      </button>
      <button class="mini-stat" data-nav="assets:insurance">
        <span class="mini-stat-label">${t('insurance', lang)}</span>
        <span class="mini-stat-value num text-ins">${activeIns} active</span>
        <span class="mini-stat-meta">Cover ${formatMoney(totalCover, cur, true)} • ${formatMoney(annualPrem, cur, true)}/yr</span>
      </button>
      <button class="mini-stat" data-nav="more:reminders">
        <span class="mini-stat-label">${t('upcoming_dues', lang)}</span>
        <span class="mini-stat-value num ${dues.some((d) => d.days <= 0) ? 'text-expense' : ''}">${dues.length} due</span>
        <span class="mini-stat-meta">${dues[0] ? `Next: ${formatDateShort(dues[0].date)}` : 'Next 30 days clear'}</span>
      </button>
    </div>

    ${budgetLimit > 0 ? `
      <div class="card card-tight">
        <div class="flex-between">
          <strong style="font-size:13px;">${t('budgets', lang)}</strong>
          <span class="small num ${budgetPct >= 100 ? 'text-expense fw-700' : budgetPct >= 80 ? 'text-gold fw-700' : 'text-muted'}">
            ${formatMoney(monthExp, cur)} / ${formatMoney(budgetLimit, cur)} (${budgetPct}%)
          </span>
        </div>
        <div class="progress-track mt-6">
          <div class="progress-fill ${budgetPct >= 100 ? 'bad' : budgetPct >= 80 ? 'warn' : ''}" style="width:${budgetPct}%"></div>
        </div>
      </div>
    ` : ''}

    <div class="card">
      <div class="section-head">
        <h3 class="section-title">6-Month Cash Flow</h3>
        <button class="section-link" data-nav="more:reports">Reports</button>
      </div>
      ${buildMonthlyBarsSvg(data.transactions, cur)}
    </div>

    <div class="card">
      <div class="section-head">
        <h3 class="section-title">${t('upcoming_dues', lang)}</h3>
        <button class="section-link" data-nav="more:reminders">${t('view_all', lang)}</button>
      </div>
      ${dues.length === 0 ? `<div class="small text-muted">${t('no_dues', lang)}</div>` : `
        <div class="list">
          ${dues.slice(0, 4).map((d) => {
            const tone = d.kind === 'loan' ? 'tone-loan' : d.kind === 'insurance' ? 'tone-insurance' : 'tone-gold';
            const ic = d.kind === 'loan' ? 'loan' : d.kind === 'insurance' ? 'shield' : 'savings';
            const target = d.kind === 'loan' ? 'loans' : d.kind === 'insurance' ? 'assets:insurance' : 'assets:savings';
            return `
              <button class="list-item" style="width:100%;text-align:left;" data-nav="${target}">
                <span class="card-icon ${tone}">${icon(ic)}</span>
                <div class="item-body">
                  <div class="item-title">${esc(d.title)}</div>
                  <div class="item-sub">${esc(d.subtitle)} • ${formatDateShort(d.date)}</div>
                </div>
                <div class="item-right">
                  <div class="item-amt num">${formatMoney(d.amount, cur)}</div>
                  <div class="mt-6" style="margin-top:3px;">${dueBadgeHtml(d.days, lang)}</div>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      `}
    </div>

    <div class="card">
      <div class="section-head">
        <h3 class="section-title">${t('recent_tx', lang)}</h3>
        <button class="section-link" data-nav="cash">${t('view_all', lang)}</button>
      </div>
      ${recentTx.length === 0 ? `
        <div class="small text-muted">No entries yet. Tap + to add your first income or expense.</div>
      ` : `
        <div class="list">
          ${recentTx.map((tx) => `
            <div class="list-item">
              <span class="card-icon ${tx.type === 'income' ? 'tone-income' : 'tone-expense'}">${icon(tx.type === 'income' ? 'arrowUp' : 'arrowDown')}</span>
              <div class="item-body">
                <div class="item-title">${esc(tx.title)}</div>
                <div class="item-sub">${esc(tx.category)} • ${formatDateShort(tx.date)}${tx.mode ? ` • ${esc(tx.mode)}` : ''}</div>
              </div>
              <div class="item-right">
                <div class="item-amt num ${tx.type}">${tx.type === 'income' ? '+' : '−'} ${formatMoney(tx.amount, cur)}</div>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;

  container.querySelectorAll('[data-qa]').forEach((btn) => {
    btn.addEventListener('click', () => openQuickModal(btn.dataset.qa));
  });
  container.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [tab, sub] = btn.dataset.nav.split(':');
      navigate(tab, sub);
    });
  });
}
