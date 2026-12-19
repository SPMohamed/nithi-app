import {
  uid,
  esc,
  todayISO,
  currentMonthKey,
  shiftMonth,
  formatMonthLabel,
  formatDate,
  formatMoney,
  CATEGORIES,
  PAYMENT_MODES,
  toCSV,
  downloadTextFile
} from '../utils.js';
import { t } from '../i18n.js';
import { icon, openModal, closeModal, toast, playEmojiEffect } from '../ui.js';

export function openTransactionModal({ account, type = 'expense', existing = null, onSave }) {
  const isEdit = !!existing;
  const activeType = existing ? existing.type : type;
  const catsByType = CATEGORIES[account.accountType === 'company' ? 'company' : 'personal'];

  function renderForm(currentType) {
    const cats = catsByType[currentType] || [];
    openModal({
      title: isEdit ? `Edit ${currentType === 'income' ? 'Income' : 'Expense'}` : `Add ${currentType === 'income' ? 'Income' : 'Expense'}`,
      html: `
        <form id="tx-form" class="form-stack">
          <div class="segmented">
            <button type="button" class="seg-btn ${currentType === 'income' ? 'active' : ''}" data-txtype="income">Income (Varavu)</button>
            <button type="button" class="seg-btn ${currentType === 'expense' ? 'active' : ''}" data-txtype="expense">Expense (Selavu)</button>
          </div>
          <div class="form-row-2">
            <div class="field">
              <label>Amount (${account.currency})</label>
              <input class="input num" name="amount" type="number" step="0.01" min="0.01" required placeholder="0" value="${existing ? esc(existing.amount) : ''}" />
            </div>
            <div class="field">
              <label>Date</label>
              <input class="input" name="date" type="date" required value="${existing ? esc(existing.date) : todayISO()}" />
            </div>
          </div>
          <div class="field">
            <label>Title / Description</label>
            <input class="input" name="title" required placeholder="${currentType === 'income' ? 'e.g. Salary, Shop Sales' : 'e.g. Groceries, Rent, EB'}" value="${existing ? esc(existing.title) : ''}" />
          </div>
          <div class="form-row-2">
            <div class="field">
              <label>Category</label>
              <select class="select" name="category">
                ${cats.map((c) => `<option value="${esc(c)}" ${existing && existing.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>Payment Mode</label>
              <select class="select" name="mode">
                ${PAYMENT_MODES.map((m) => `<option value="${esc(m)}" ${existing && existing.mode === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="field">
            <label>Notes (optional)</label>
            <textarea class="textarea" name="note" placeholder="Bill no, party name, GST note...">${existing ? esc(existing.note || '') : ''}</textarea>
          </div>
          <button type="submit" class="btn btn-primary btn-block">${isEdit ? 'Update Entry' : 'Save Entry'}</button>
        </form>
      `,
      onMount(body) {
        body.querySelectorAll('[data-txtype]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (isEdit) return; // keep type stable while editing
            renderForm(btn.dataset.txtype);
          });
        });
        body.querySelector('#tx-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const item = {
            id: existing ? existing.id : uid('tx'),
            type: isEdit ? existing.type : currentType,
            amount: Math.max(0.01, Number(fd.get('amount')) || 0),
            date: String(fd.get('date') || todayISO()),
            title: String(fd.get('title') || '').trim(),
            category: String(fd.get('category') || 'Other'),
            mode: String(fd.get('mode') || 'Cash'),
            note: String(fd.get('note') || '').trim()
          };
          onSave(item, isEdit);
          closeModal();
          if (isEdit) toast('Updated!', 'success');
          else playEmojiEffect(item.type === 'income' ? 'income' : 'expense', item.type === 'income' ? 'Income Added!' : 'Expense Noted');
        });
      }
    });
  }

  renderForm(activeType);
}

export function renderCashView(container, ctx) {
  const { account, data, updateData } = ctx;
  const cur = account.currency || 'INR';
  const lang = account.lang || 'en';

  const state = ctx.cashState || (ctx.cashState = {
    month: currentMonthKey(),
    filter: 'all',
    search: ''
  });

  function draw() {
    const monthTxs = data.transactions
      .filter((tx) => (tx.date || '').slice(0, 7) === state.month)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    let inc = 0;
    let exp = 0;
    for (const tx of monthTxs) {
      if (tx.type === 'income') inc += Number(tx.amount) || 0;
      else exp += Number(tx.amount) || 0;
    }

    const q = state.search.trim().toLowerCase();
    const visible = monthTxs.filter((tx) => {
      if (state.filter !== 'all' && tx.type !== state.filter) return false;
      if (!q) return true;
      return `${tx.title} ${tx.category} ${tx.mode} ${tx.note}`.toLowerCase().includes(q);
    });

    const budgetLimit = Number(data.budgets?.monthlyTotal) || 0;
    const budgetPct = budgetLimit > 0 ? Math.min(100, Math.round((exp / budgetLimit) * 100)) : 0;

    container.innerHTML = `
      <div class="month-bar">
        <button class="icon-btn" id="prev-m" aria-label="Previous month">${icon('chevronLeft')}</button>
        <div class="month-label">${formatMonthLabel(state.month)}</div>
        <button class="icon-btn" id="next-m" aria-label="Next month">${icon('chevronRight')}</button>
      </div>

      <div class="stat-grid-3">
        <div class="mini-stat" style="padding:10px;">
          <span class="mini-stat-label">${t('income', lang)}</span>
          <span class="mini-stat-value num text-income" style="font-size:14.5px;">+${formatMoney(inc, cur, true)}</span>
        </div>
        <div class="mini-stat" style="padding:10px;">
          <span class="mini-stat-label">${t('expense', lang)}</span>
          <span class="mini-stat-value num text-expense" style="font-size:14.5px;">−${formatMoney(exp, cur, true)}</span>
        </div>
        <div class="mini-stat" style="padding:10px;">
          <span class="mini-stat-label">Balance</span>
          <span class="mini-stat-value num ${inc - exp >= 0 ? 'text-income' : 'text-expense'}" style="font-size:14.5px;">${inc - exp >= 0 ? '+' : '−'}${formatMoney(Math.abs(inc - exp), cur, true)}</span>
        </div>
      </div>

      <div class="card card-tight">
        <div class="flex-between">
          <div>
            <div class="fw-700" style="font-size:13px;">${t('budgets', lang)}</div>
            <div class="small text-muted">${budgetLimit > 0 ? `${formatMoney(exp, cur)} spent of ${formatMoney(budgetLimit, cur)}` : 'Set a monthly spending limit to track alerts'}</div>
          </div>
          <button class="btn btn-sm btn-outline" id="set-budget-btn">${budgetLimit > 0 ? 'Edit' : 'Set'}</button>
        </div>
        ${budgetLimit > 0 ? `
          <div class="progress-track mt-6">
            <div class="progress-fill ${budgetPct >= 100 ? 'bad' : budgetPct >= 80 ? 'warn' : ''}" style="width:${budgetPct}%"></div>
          </div>
        ` : ''}
      </div>

      <div class="toolbar">
        <input class="input" id="cash-search" placeholder="${t('search', lang)}" value="${esc(state.search)}" />
        <button class="icon-btn" id="export-cash-csv" title="Export CSV">${icon('download')}</button>
      </div>

      <div class="flex-between">
        <div class="segmented" style="flex:1;">
          <button class="seg-btn ${state.filter === 'all' ? 'active' : ''}" data-cf="all">${t('all', lang)}</button>
          <button class="seg-btn ${state.filter === 'income' ? 'active' : ''}" data-cf="income">${t('income', lang)}</button>
          <button class="seg-btn ${state.filter === 'expense' ? 'active' : ''}" data-cf="expense">${t('expense', lang)}</button>
        </div>
      </div>

      ${visible.length === 0 ? `
        <div class="empty-state">
          <strong>No entries for ${formatMonthLabel(state.month)}</strong>
          <p>Tap below to log an income or expense entry.</p>
          <div style="display:flex;gap:8px;justify-content:center;">
            <button class="btn btn-sm btn-primary" id="empty-add-inc">+ Income</button>
            <button class="btn btn-sm btn-danger-soft" id="empty-add-exp">+ Expense</button>
          </div>
        </div>
      ` : `
        <div class="list">
          ${visible.map((tx) => `
            <div class="list-item">
              <span class="card-icon ${tx.type === 'income' ? 'tone-income' : 'tone-expense'}">${icon(tx.type === 'income' ? 'arrowUp' : 'arrowDown')}</span>
              <div class="item-body">
                <div class="item-title">${esc(tx.title)}</div>
                <div class="item-sub">${esc(tx.category)} • ${formatDate(tx.date)} • ${esc(tx.mode || 'Cash')}${tx.note ? ` • ${esc(tx.note)}` : ''}</div>
              </div>
              <div class="item-right" style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">
                <div class="item-amt num ${tx.type}">${tx.type === 'income' ? '+' : '−'} ${formatMoney(tx.amount, cur)}</div>
                <div style="display:flex;gap:4px;">
                  <button class="small text-muted" data-edit-tx="${tx.id}" aria-label="Edit">Edit</button>
                  <button class="small text-expense" data-del-tx="${tx.id}" aria-label="Delete">Del</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    `;

    container.querySelector('#prev-m').addEventListener('click', () => { state.month = shiftMonth(state.month, -1); draw(); });
    container.querySelector('#next-m').addEventListener('click', () => { state.month = shiftMonth(state.month, 1); draw(); });
    container.querySelector('#cash-search').addEventListener('input', (e) => {
      state.search = e.target.value;
      const pos = e.target.selectionStart;
      draw();
      const inp = container.querySelector('#cash-search');
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
    });
    container.querySelectorAll('[data-cf]').forEach((btn) => {
      btn.addEventListener('click', () => { state.filter = btn.dataset.cf; draw(); });
    });

    const saveTx = (item, isEdit) => {
      updateData((d) => {
        if (isEdit) d.transactions = d.transactions.map((x) => (x.id === item.id ? item : x));
        else d.transactions.push(item);
      });
      draw();
    };

    container.querySelector('#empty-add-inc')?.addEventListener('click', () => openTransactionModal({ account, type: 'income', onSave: saveTx }));
    container.querySelector('#empty-add-exp')?.addEventListener('click', () => openTransactionModal({ account, type: 'expense', onSave: saveTx }));

    container.querySelectorAll('[data-edit-tx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tx = data.transactions.find((x) => x.id === btn.dataset.editTx);
        if (tx) openTransactionModal({ account, existing: tx, onSave: saveTx });
      });
    });

    container.querySelectorAll('[data-del-tx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!confirm(t('delete_confirm', lang))) return;
        updateData((d) => { d.transactions = d.transactions.filter((x) => x.id !== btn.dataset.delTx); });
        toast('Deleted', 'info');
        draw();
      });
    });

    container.querySelector('#set-budget-btn').addEventListener('click', () => {
      openModal({
        title: 'Monthly Spending Budget',
        html: `
          <form id="budget-form" class="form-stack">
            <div class="field">
              <label>Overall Monthly Expense Limit (${cur})</label>
              <input class="input num" name="monthlyTotal" type="number" min="0" step="100" value="${budgetLimit || ''}" placeholder="e.g. 35000" />
              <div class="field-hint">Set 0 to hide budget alerts.</div>
            </div>
            <button type="submit" class="btn btn-primary btn-block">Save Budget</button>
          </form>
        `,
        onMount(body) {
          body.querySelector('#budget-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const val = Math.max(0, Number(new FormData(e.target).get('monthlyTotal')) || 0);
            updateData((d) => { d.budgets = { ...(d.budgets || {}), monthlyTotal: val }; });
            closeModal();
            if (val > 0) playEmojiEffect('budget');
            else toast('Budget updated!', 'success');
            draw();
          });
        }
      });
    });

    container.querySelector('#export-cash-csv').addEventListener('click', () => {
      const csv = toCSV(
        ['Date', 'Type', 'Title', 'Category', 'Amount', 'Payment Mode', 'Note'],
        visible.map((tx) => [tx.date, tx.type, tx.title, tx.category, tx.amount, tx.mode || '', tx.note || ''])
      );
      downloadTextFile(`nithi-ledger-${state.month}.csv`, csv, 'text/csv;charset=utf-8');
      toast('CSV exported!', 'success');
    });
  }

  draw();
}
