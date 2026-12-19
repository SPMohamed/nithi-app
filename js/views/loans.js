import {
  uid,
  esc,
  todayISO,
  addPeriod,
  daysUntil,
  formatDate,
  formatMoney,
  calcLoanStats,
  toCSV,
  downloadTextFile
} from '../utils.js';
import { t } from '../i18n.js';
import { icon, openModal, closeModal, toast, dueBadgeHtml, playEmojiEffect } from '../ui.js';

const LOAN_TYPES = ['Personal Loan', 'Home Loan', 'Vehicle Loan', 'Gold Loan', 'Business Loan', 'Hand Loan (Kai Kadan)', 'Education Loan', 'Other'];

export function openLoanModal({ account, existing = null, onSave }) {
  const isEdit = !!existing;
  openModal({
    title: isEdit ? 'Edit Loan' : 'Add Loan / EMI',
    html: `
      <form id="loan-form" class="form-stack">
        <div class="field">
          <label>Loan Name</label>
          <input class="input" name="name" required placeholder="e.g. Bike Loan, Home Loan" value="${existing ? esc(existing.name) : ''}" />
        </div>
        <div class="form-row-2">
          <div class="field">
            <label>Lender / Bank / Person</label>
            <input class="input" name="lender" placeholder="e.g. HDFC Bank" value="${existing ? esc(existing.lender || '') : ''}" />
          </div>
          <div class="field">
            <label>Loan Type</label>
            <select class="select" name="loanType">
              ${LOAN_TYPES.map((lt) => `<option value="${esc(lt)}" ${existing && existing.loanType === lt ? 'selected' : ''}>${esc(lt)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row-2">
          <div class="field">
            <label>Loan Principal (${account.currency})</label>
            <input class="input num" name="principal" type="number" min="0" step="1" required placeholder="100000" value="${existing ? esc(existing.principal) : ''}" />
          </div>
          <div class="field">
            <label>Interest Rate (% / yr)</label>
            <input class="input num" name="interestRate" type="number" min="0" step="0.01" placeholder="9.5" value="${existing ? esc(existing.interestRate || '') : ''}" />
          </div>
        </div>
        <div class="form-row-2">
          <div class="field">
            <label>EMI Amount (${account.currency})</label>
            <input class="input num" name="emiAmount" type="number" min="1" step="0.01" required placeholder="4500" value="${existing ? esc(existing.emiAmount) : ''}" />
          </div>
          <div class="field">
            <label>Total EMIs (Months)</label>
            <input class="input num" name="totalEmis" type="number" min="1" max="480" required placeholder="24" value="${existing ? esc(existing.totalEmis) : ''}" />
          </div>
        </div>
        <div class="form-row-2">
          <div class="field">
            <label>Already Paid EMIs</label>
            <input class="input num" name="initialPaidEmis" type="number" min="0" max="480" value="${existing ? esc(existing.initialPaidEmis || 0) : '0'}" />
            <div class="field-hint">EMIs paid before using app</div>
          </div>
          <div class="field">
            <label>Next EMI Due Date</label>
            <input class="input" name="nextDueDate" type="date" required value="${existing ? esc(existing.nextDueDate || todayISO()) : addPeriod(todayISO(), 'Monthly', 1)}" />
          </div>
        </div>
        <div class="field">
          <label>Notes (optional)</label>
          <textarea class="textarea" name="notes" placeholder="Auto-debit bank, loan acc no, prepayment rules...">${existing ? esc(existing.notes || '') : ''}</textarea>
        </div>
        <button type="submit" class="btn btn-loan btn-block">${isEdit ? 'Update Loan' : 'Save Loan'}</button>
      </form>
    `,
    onMount(body) {
      body.querySelector('#loan-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const totalEmis = Math.max(1, Number(fd.get('totalEmis')) || 1);
        const item = {
          ...(existing || {}),
          id: existing ? existing.id : uid('loan'),
          name: String(fd.get('name') || '').trim(),
          lender: String(fd.get('lender') || '').trim(),
          loanType: String(fd.get('loanType') || 'Personal Loan'),
          principal: Math.max(0, Number(fd.get('principal')) || 0),
          interestRate: Math.max(0, Number(fd.get('interestRate')) || 0),
          emiAmount: Math.max(1, Number(fd.get('emiAmount')) || 1),
          totalEmis,
          initialPaidEmis: Math.min(totalEmis, Math.max(0, Number(fd.get('initialPaidEmis')) || 0)),
          nextDueDate: String(fd.get('nextDueDate') || todayISO()),
          startDate: existing?.startDate || todayISO(),
          status: existing?.status || 'active',
          notes: String(fd.get('notes') || '').trim(),
          payments: existing?.payments || []
        };
        onSave(item, isEdit);
        closeModal();
        if (isEdit) toast('Loan updated!', 'success');
        else playEmojiEffect('loan_add');
      });
    }
  });
}

function openPayEmiModal({ loan, account, onPay }) {
  const st = calcLoanStats(loan);
  openModal({
    title: `Pay — ${esc(loan.name)}`,
    html: `
      <form id="pay-emi-form" class="form-stack">
        <div class="info-box">
          Paid: <strong>${st.paidEmis} / ${st.totalEmis} EMIs</strong> • Balance: <strong>${st.balanceEmis} EMIs</strong> (${formatMoney(st.remainingAmount, account.currency)})
        </div>
        <div class="field">
          <label>Payment Type</label>
          <select class="select" name="type">
            <option value="emi">Regular EMI (#${st.paidEmis + 1})</option>
            <option value="extra">Extra / Part Prepayment</option>
          </select>
        </div>
        <div class="form-row-2">
          <div class="field">
            <label>Amount (${account.currency})</label>
            <input class="input num" name="amount" type="number" step="0.01" min="1" required value="${esc(loan.emiAmount)}" />
          </div>
          <div class="field">
            <label>Payment Date</label>
            <input class="input" name="date" type="date" required value="${todayISO()}" />
          </div>
        </div>
        <div class="field">
          <label>Note / Receipt Ref</label>
          <input class="input" name="note" placeholder="e.g. GPay / Auto-debit ref" value="EMI #${st.paidEmis + 1} paid" />
        </div>
        <label class="checkbox-row">
          <input type="checkbox" name="syncExpense" checked />
          <span>Also record as Expense in Income/Expense ledger</span>
        </label>
        <button type="submit" class="btn btn-loan btn-block">Confirm Payment</button>
      </form>
    `,
    onMount(body) {
      const sel = body.querySelector('select[name="type"]');
      const noteInp = body.querySelector('input[name="note"]');
      sel.addEventListener('change', () => {
        noteInp.value = sel.value === 'extra' ? 'Part prepayment' : `EMI #${st.paidEmis + 1} paid`;
      });
      body.querySelector('#pay-emi-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        onPay({
          id: uid('lp'),
          type: fd.get('type') === 'extra' ? 'extra' : 'emi',
          amount: Math.max(1, Number(fd.get('amount')) || 0),
          date: String(fd.get('date') || todayISO()),
          note: String(fd.get('note') || '').trim()
        }, fd.get('syncExpense') === 'on');
        closeModal();
      });
    }
  });
}

function openLoanHistoryModal({ loan, account, onDeletePayment }) {
  const st = calcLoanStats(loan);
  const payments = [...(loan.payments || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  openModal({
    title: `${esc(loan.name)} — History`,
    html: `
      <div class="form-stack">
        <div class="tracker-meta-grid">
          <div><div class="meta-k">Paid EMIs</div><div class="meta-v num">${st.paidEmis} / ${st.totalEmis}</div></div>
          <div><div class="meta-k">Balance</div><div class="meta-v num">${st.balanceEmis} EMIs</div></div>
          <div><div class="meta-k">Remaining</div><div class="meta-v num text-loan">${formatMoney(st.remainingAmount, account.currency)}</div></div>
        </div>
        ${loan.notes ? `<div class="info-box">${esc(loan.notes)}</div>` : ''}
        ${loan.initialPaidEmis > 0 ? `<div class="small text-muted">Note: ${loan.initialPaidEmis} EMIs were marked as paid prior to logging individual dates.</div>` : ''}
        <div class="history-list">
          ${payments.length === 0 ? `<div class="small text-muted">No individual payments logged yet.</div>` : payments.map((p) => `
            <div class="history-row">
              <div>
                <div class="fw-700">${p.type === 'extra' ? 'Extra Prepayment' : 'EMI Payment'} • ${formatDate(p.date)}</div>
                <div class="small text-muted">${esc(p.note || '')}</div>
              </div>
              <div style="text-align:right;">
                <div class="fw-700 num">${formatMoney(p.amount, account.currency)}</div>
                <button class="small text-expense" data-del-lp="${p.id}">Undo</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `,
    onMount(body) {
      body.querySelectorAll('[data-del-lp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          onDeletePayment(btn.dataset.delLp);
          closeModal();
          toast('Payment removed', 'info');
        });
      });
    }
  });
}

export function renderLoansView(container, ctx) {
  const { account, data, updateData } = ctx;
  const cur = account.currency || 'INR';
  const lang = account.lang || 'en';
  const state = ctx.loanState || (ctx.loanState = { filter: 'active' });

  function draw() {
    let totalBal = 0;
    let totalMonthlyEmi = 0;
    let activeCount = 0;
    let closedCount = 0;

    const enriched = (data.loans || []).map((l) => {
      const st = calcLoanStats(l);
      if (st.isClosed) closedCount++;
      else {
        activeCount++;
        totalBal += st.remainingAmount;
        totalMonthlyEmi += Number(l.emiAmount) || 0;
      }
      return { loan: l, st };
    });

    const visible = enriched.filter(({ st }) => {
      if (state.filter === 'active') return !st.isClosed;
      if (state.filter === 'closed') return st.isClosed;
      return true;
    });

    container.innerHTML = `
      <div class="stat-grid-2">
        <div class="mini-stat">
          <span class="mini-stat-label">${t('total_loan_bal', lang)}</span>
          <span class="mini-stat-value num text-loan">${formatMoney(totalBal, cur, true)}</span>
          <span class="mini-stat-meta">${activeCount} active • ${closedCount} closed</span>
        </div>
        <div class="mini-stat">
          <span class="mini-stat-label">Monthly EMI Load</span>
          <span class="mini-stat-value num">${formatMoney(totalMonthlyEmi, cur, true)}</span>
          <span class="mini-stat-meta">Across active loans</span>
        </div>
      </div>

      <div class="flex-between">
        <div class="segmented" style="flex:1;">
          <button class="seg-btn ${state.filter === 'active' ? 'active' : ''}" data-lf="active">${t('active', lang)} (${activeCount})</button>
          <button class="seg-btn ${state.filter === 'closed' ? 'active' : ''}" data-lf="closed">${t('closed', lang)} (${closedCount})</button>
          <button class="seg-btn ${state.filter === 'all' ? 'active' : ''}" data-lf="all">${t('all', lang)}</button>
        </div>
        <button class="icon-btn" id="export-loans-csv" title="Export CSV">${icon('download')}</button>
      </div>

      <button class="btn btn-loan btn-block" id="add-loan-btn">+ Add New Loan</button>

      ${visible.length === 0 ? `
        <div class="empty-state">
          <strong>No ${state.filter === 'closed' ? 'closed' : 'active'} loans</strong>
          <p>Track home, bike, personal, gold or hand loans with paid &amp; balance EMI counts.</p>
        </div>
      ` : `
        <div class="list" style="gap:10px;">
          ${visible.map(({ loan, st }) => {
            const days = st.isClosed ? null : daysUntil(loan.nextDueDate);
            return `
              <div class="tracker-card">
                <div class="tracker-head">
                  <div>
                    <div class="fw-700" style="font-size:15px;">${esc(loan.name)}</div>
                    <div class="small text-muted">${esc(loan.lender || 'Lender')} • ${esc(loan.loanType)}${loan.interestRate ? ` • ${loan.interestRate}%` : ''}</div>
                  </div>
                  ${st.isClosed ? `<span class="badge badge-ok">${t('closed', lang)}</span>` : dueBadgeHtml(days, lang)}
                </div>

                <div>
                  <div class="flex-between small">
                    <span class="fw-700 text-loan">${t('paid_emis', lang)}: ${st.paidEmis} / ${st.totalEmis} EMIs</span>
                    <span class="fw-700">${t('balance_emis', lang)}: ${st.balanceEmis} EMIs</span>
                  </div>
                  <div class="progress-track mt-6">
                    <div class="progress-fill loan" style="width:${st.progressPct}%"></div>
                  </div>
                </div>

                <div class="tracker-meta-grid">
                  <div>
                    <div class="meta-k">EMI</div>
                    <div class="meta-v num">${formatMoney(loan.emiAmount, cur)}</div>
                  </div>
                  <div>
                    <div class="meta-k">Paid Amt</div>
                    <div class="meta-v num text-income">${formatMoney(st.totalPaid, cur, true)}</div>
                  </div>
                  <div>
                    <div class="meta-k">Balance Amt</div>
                    <div class="meta-v num text-loan">${formatMoney(st.remainingAmount, cur, true)}</div>
                  </div>
                </div>

                ${!st.isClosed ? `<div class="small text-muted">${t('next_due', lang)}: <strong>${formatDate(loan.nextDueDate)}</strong></div>` : ''}

                <div class="tracker-actions">
                  ${!st.isClosed ? `<button class="btn btn-sm btn-loan flex-1" data-pay-loan="${loan.id}">${t('pay_emi', lang)}</button>` : ''}
                  <button class="btn btn-sm btn-outline" data-hist-loan="${loan.id}">History</button>
                  <button class="btn btn-sm btn-outline" data-edit-loan="${loan.id}">Edit</button>
                  <button class="btn btn-sm btn-danger-soft" data-del-loan="${loan.id}" aria-label="Delete">${icon('trash')}</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;

    container.querySelectorAll('[data-lf]').forEach((btn) => {
      btn.addEventListener('click', () => { state.filter = btn.dataset.lf; draw(); });
    });

    const saveLoan = (item, isEdit) => {
      updateData((d) => {
        if (isEdit) d.loans = d.loans.map((x) => (x.id === item.id ? item : x));
        else d.loans.push(item);
      });
      draw();
    };

    container.querySelector('#add-loan-btn').addEventListener('click', () => openLoanModal({ account, onSave: saveLoan }));

    container.querySelectorAll('[data-edit-loan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const loan = data.loans.find((x) => x.id === btn.dataset.editLoan);
        if (loan) openLoanModal({ account, existing: loan, onSave: saveLoan });
      });
    });

    container.querySelectorAll('[data-pay-loan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const loan = data.loans.find((x) => x.id === btn.dataset.payLoan);
        if (!loan) return;
        openPayEmiModal({
          loan,
          account,
          onPay(payment, syncExpense) {
            updateData((d) => {
              const target = d.loans.find((x) => x.id === loan.id);
              if (!target) return;
              target.payments = target.payments || [];
              target.payments.push(payment);
              if (payment.type === 'emi') {
                target.nextDueDate = addPeriod(target.nextDueDate || payment.date, 'Monthly', 1);
              }
              const updatedSt = calcLoanStats(target);
              if (updatedSt.isClosed) {
                target.status = 'closed';
                playEmojiEffect('loan_closed', 'Loan Closed!');
              } else {
                playEmojiEffect('loan_pay', payment.type === 'extra' ? 'Prepayment Done!' : 'EMI Paid!');
              }
              if (syncExpense) {
                d.transactions.push({
                  id: uid('tx'),
                  type: 'expense',
                  title: `${target.name} (${payment.type === 'extra' ? 'Prepayment' : 'EMI'})`,
                  category: 'Loan EMI',
                  amount: payment.amount,
                  date: payment.date,
                  mode: 'Bank Transfer',
                  note: payment.note || ''
                });
              }
            });
            draw();
          }
        });
      });
    });

    container.querySelectorAll('[data-hist-loan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const loan = data.loans.find((x) => x.id === btn.dataset.histLoan);
        if (!loan) return;
        openLoanHistoryModal({
          loan,
          account,
          onDeletePayment(lpId) {
            updateData((d) => {
              const target = d.loans.find((x) => x.id === loan.id);
              if (!target) return;
              const removed = (target.payments || []).find((p) => p.id === lpId);
              target.payments = (target.payments || []).filter((p) => p.id !== lpId);
              if (removed && removed.type === 'emi') {
                target.nextDueDate = addPeriod(target.nextDueDate || todayISO(), 'Monthly', -1);
                target.status = 'active';
              }
            });
            draw();
          }
        });
      });
    });

    container.querySelectorAll('[data-del-loan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!confirm(t('delete_confirm', lang))) return;
        updateData((d) => { d.loans = d.loans.filter((x) => x.id !== btn.dataset.delLoan); });
        toast('Loan deleted', 'info');
        draw();
      });
    });

    container.querySelector('#export-loans-csv').addEventListener('click', () => {
      const csv = toCSV(
        ['Loan Name', 'Lender', 'Type', 'Principal', 'EMI', 'Paid EMIs', 'Total EMIs', 'Balance EMIs', 'Paid Amount', 'Balance Amount', 'Next Due', 'Status'],
        enriched.map(({ loan, st }) => [
          loan.name, loan.lender, loan.loanType, loan.principal, loan.emiAmount,
          st.paidEmis, st.totalEmis, st.balanceEmis, st.totalPaid, st.remainingAmount,
          loan.nextDueDate, st.isClosed ? 'Closed' : 'Active'
        ])
      );
      downloadTextFile('nithi-loans.csv', csv, 'text/csv;charset=utf-8');
      toast('Loans CSV exported!', 'success');
    });
  }

  draw();
}
