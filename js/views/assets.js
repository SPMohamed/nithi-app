import {
  uid,
  esc,
  todayISO,
  addPeriod,
  daysUntil,
  formatDate,
  formatMoney,
  calcSavingStats,
  annualizePremium,
  toCSV,
  downloadTextFile
} from '../utils.js';
import { t } from '../i18n.js';
import { icon, openModal, closeModal, toast, dueBadgeHtml, playEmojiEffect } from '../ui.js';

const SUGGESTED_SAVING_TYPES = [
  'Bank Savings',
  'RD',
  'FD',
  'Chit Fund',
  'SIP / Mutual Fund',
  'PPF / EPF',
  'Gold',
  'Emergency Fund',
  'Cash Box',
  'Travel Fund'
];

const SAVING_FREQS = ['Daily', 'Weekly', 'Monthly', 'Quarterly', 'Yearly', 'One-time'];

const POLICY_TYPES = ['Life / LIC', 'Health / Medical', 'Term Plan', 'Vehicle (Bike/Car)', 'Home Insurance', 'Business / Shop', 'Other'];
const POLICY_FREQS = ['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly', 'One-time'];

function mergeSavingTypeSuggestions(customTypes = [], existingSavings = []) {
  const seen = new Set();
  const out = [];
  const add = (val) => {
    const clean = String(val || '').trim();
    if (!clean) return;
    const k = clean.toLowerCase();
    if (seen.has(k)) return;
    seen.add(k);
    out.push(clean);
  };
  customTypes.forEach(add);
  existingSavings.forEach((s) => add(s.schemeType));
  SUGGESTED_SAVING_TYPES.forEach(add);
  return out;
}

export function openSavingModal({ account, existing = null, customTypes = [], existingSavings = [], onSave }) {
  const isEdit = !!existing;
  const suggestions = mergeSavingTypeSuggestions(customTypes, existingSavings);
  const initialTrackUnit = existing ? Boolean(existing.trackUnit || Number(existing.initialGrams) > 0 || (existing.payments || []).some((p) => Number(p.grams) > 0)) : false;
  const initialUnitLabel = existing?.unitLabel || (initialTrackUnit ? 'g' : 'units');

  openModal({
    title: isEdit ? 'Edit Savings Scheme' : 'Add Savings Scheme',
    html: `
      <form id="sav-form" class="form-stack">
        <div class="field">
          <label>Saving Type (choose or type your own)</label>
          <input class="input" name="schemeType" list="saving-type-list" required placeholder="e.g. RD, Chit Fund, Gold, Travel Fund, Land..." value="${existing ? esc(existing.schemeType) : ''}" />
          <datalist id="saving-type-list">
            ${suggestions.map((st) => `<option value="${esc(st)}"></option>`).join('')}
          </datalist>
          <div class="chip-row" style="margin-top:6px;">
            ${suggestions.slice(0, 12).map((st) => `<button type="button" class="chip" data-pick-stype="${esc(st)}">${esc(st)}</button>`).join('')}
          </div>
        </div>
        <div class="field">
          <label>Scheme Name</label>
          <input class="input" name="name" required placeholder="e.g. Monthly Deposit, Family Fund, Shop Card" value="${existing ? esc(existing.name) : ''}" />
        </div>
        <div class="form-row-2">
          <div class="field">
            <label>Bank / Shop / Place</label>
            <input class="input" name="provider" placeholder="e.g. SBI, Post Office, Local" value="${existing ? esc(existing.provider || '') : ''}" />
          </div>
          <div class="field">
            <label>Payment Frequency</label>
            <select class="select" name="frequency">
              ${SAVING_FREQS.map((f) => `<option value="${f}" ${existing && existing.frequency === f ? 'selected' : ''}>${f}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row-2">
          <div class="field">
            <label>Installment Amount (${account.currency})</label>
            <input class="input num" name="amount" type="number" min="1" step="0.01" required placeholder="1000 or 200" value="${existing ? esc(existing.amount) : ''}" />
          </div>
          <div class="field">
            <label>Total Payments / Tenure</label>
            <input class="input num" name="totalInstallments" type="number" min="0" placeholder="e.g. 12 or 180" value="${existing ? esc(existing.totalInstallments || '') : '12'}" />
            <div class="field-hint">0 for open-ended</div>
          </div>
        </div>
        <div class="form-row-2">
          <div class="field">
            <label>Already Paid Count</label>
            <input class="input num" name="initialPaidCount" type="number" min="0" value="${existing ? esc(existing.initialPaidCount || 0) : '0'}" />
          </div>
          <div class="field">
            <label>Already Saved Amt (${account.currency})</label>
            <input class="input num" name="initialAmount" type="number" min="0" step="0.01" value="${existing ? esc(existing.initialAmount || 0) : '0'}" />
          </div>
        </div>
        <div class="form-row-2">
          <div class="field">
            <label>Next Payment Date</label>
            <input class="input" name="nextDueDate" type="date" value="${existing ? esc(existing.nextDueDate || todayISO()) : todayISO()}" />
          </div>
          <div class="field">
            <label>Maturity Date (optional)</label>
            <input class="input" name="maturityDate" type="date" value="${existing ? esc(existing.maturityDate || '') : ''}" />
          </div>
        </div>
        <label class="checkbox-row">
          <input type="checkbox" name="trackUnit" id="sav-track-unit" ${initialTrackUnit ? 'checked' : ''} />
          <span>Track quantity / weight (optional, e.g. g, units, shares)</span>
        </label>
        <div class="form-row-2" id="sav-unit-fields" style="display:${initialTrackUnit ? 'grid' : 'none'};">
          <div class="field">
            <label>Unit Label</label>
            <input class="input" name="unitLabel" placeholder="e.g. g, units, sq.ft" value="${esc(initialUnitLabel)}" />
          </div>
          <div class="field">
            <label>Starting Qty (optional)</label>
            <input class="input num" name="initialGrams" type="number" min="0" step="0.001" value="${existing ? esc(existing.initialGrams || 0) : '0'}" placeholder="0.000" />
          </div>
        </div>
        <div class="field">
          <label>Benefit / Goal Note (optional)</label>
          <input class="input" name="benefitNote" placeholder="e.g. 6.8% interest, target goal, bonus note" value="${existing ? esc(existing.benefitNote || '') : ''}" />
        </div>
        <button type="submit" class="btn btn-gold btn-block">${isEdit ? 'Update Scheme' : 'Save Scheme'}</button>
      </form>
    `,
    onMount(body) {
      const typeInput = body.querySelector('input[name="schemeType"]');
      const syncActiveChip = () => {
        const curVal = typeInput.value.trim().toLowerCase();
        body.querySelectorAll('[data-pick-stype]').forEach((chip) => {
          chip.classList.toggle('active', chip.dataset.pickStype.toLowerCase() === curVal);
        });
      };
      syncActiveChip();
      typeInput.addEventListener('input', syncActiveChip);
      body.querySelectorAll('[data-pick-stype]').forEach((chip) => {
        chip.addEventListener('click', () => {
          typeInput.value = chip.dataset.pickStype;
          syncActiveChip();
        });
      });

      const unitToggle = body.querySelector('#sav-track-unit');
      const unitFields = body.querySelector('#sav-unit-fields');
      unitToggle.addEventListener('change', () => {
        unitFields.style.display = unitToggle.checked ? 'grid' : 'none';
      });

      body.querySelector('#sav-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const schemeType = String(fd.get('schemeType') || '').trim() || 'Savings';
        const trackUnit = fd.get('trackUnit') === 'on';
        const unitLabel = trackUnit ? (String(fd.get('unitLabel') || '').trim() || 'units') : '';
        const item = {
          ...(existing || {}),
          id: existing ? existing.id : uid('sav'),
          name: String(fd.get('name') || '').trim(),
          provider: String(fd.get('provider') || '').trim(),
          schemeType,
          amount: Math.max(1, Number(fd.get('amount')) || 0),
          frequency: String(fd.get('frequency') || 'Monthly'),
          totalInstallments: Math.max(0, Number(fd.get('totalInstallments')) || 0),
          initialPaidCount: Math.max(0, Number(fd.get('initialPaidCount')) || 0),
          initialAmount: Math.max(0, Number(fd.get('initialAmount')) || 0),
          trackUnit,
          unitLabel,
          initialGrams: trackUnit ? Math.max(0, Number(fd.get('initialGrams')) || 0) : 0,
          nextDueDate: String(fd.get('nextDueDate') || ''),
          maturityDate: String(fd.get('maturityDate') || ''),
          benefitNote: String(fd.get('benefitNote') || '').trim(),
          startDate: existing?.startDate || todayISO(),
          status: existing?.status || 'active',
          payments: existing?.payments || []
        };
        onSave(item, isEdit);
        closeModal();
        if (isEdit) toast('Scheme updated!', 'success');
        else playEmojiEffect('saving_add', 'Saving Plan Started!');
      });
    }
  });
}

function openAddSavingPaymentModal({ saving, account, onPay }) {
  const st = calcSavingStats(saving);
  openModal({
    title: `Pay — ${esc(saving.name)}`,
    html: `
      <form id="sp-form" class="form-stack">
        <div class="info-box">
          Paid: <strong>${st.paidCount}${st.totalInstallments > 0 ? ` / ${st.totalInstallments}` : ''}</strong> • Saved: <strong>${formatMoney(st.totalSaved, account.currency)}</strong>${st.trackUnit && st.totalQty > 0 ? ` • Qty: <strong>${st.totalQty} ${esc(st.unitLabel)}</strong>` : ''}
        </div>
        <div class="form-row-2">
          <div class="field">
            <label>Amount (${account.currency})</label>
            <input class="input num" name="amount" type="number" step="0.01" min="1" required value="${esc(saving.amount)}" />
          </div>
          <div class="field">
            <label>Payment Date</label>
            <input class="input" name="date" type="date" required value="${todayISO()}" />
          </div>
        </div>
        ${st.trackUnit ? `
          <div class="field">
            <label>Quantity Added (${esc(st.unitLabel)}, optional)</label>
            <input class="input num" name="grams" type="number" step="0.001" min="0" placeholder="e.g. 0.650" />
            <div class="field-hint">Enter ${esc(st.unitLabel)} recorded on your receipt or passbook</div>
          </div>
        ` : ''}
        <div class="field">
          <label>Receipt / Note</label>
          <input class="input" name="note" placeholder="e.g. Receipt #22 / UPI ref" value="Payment #${st.paidCount + 1}" />
        </div>
        <label class="checkbox-row">
          <input type="checkbox" name="syncExpense" checked />
          <span>Also log in Cash ledger (as Savings outflow)</span>
        </label>
        <button type="submit" class="btn btn-gold btn-block">Save Payment</button>
      </form>
    `,
    onMount(body) {
      body.querySelector('#sp-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        onPay({
          id: uid('sp'),
          amount: Math.max(1, Number(fd.get('amount')) || 0),
          grams: st.trackUnit ? Math.max(0, Number(fd.get('grams')) || 0) : 0,
          date: String(fd.get('date') || todayISO()),
          note: String(fd.get('note') || '').trim()
        }, fd.get('syncExpense') === 'on');
        closeModal();
      });
    }
  });
}

export function openInsuranceModal({ account, existing = null, onSave }) {
  const isEdit = !!existing;
  openModal({
    title: isEdit ? 'Edit Insurance Policy' : 'Add Insurance Policy',
    html: `
      <form id="ins-form" class="form-stack">
        <div class="field">
          <label>Policy Name</label>
          <input class="input" name="name" required placeholder="e.g. LIC Jeevan Labh, Family Health" value="${existing ? esc(existing.name) : ''}" />
        </div>
        <div class="form-row-2">
          <div class="field">
            <label>Provider / Company</label>
            <input class="input" name="provider" placeholder="e.g. LIC, Star Health" value="${existing ? esc(existing.provider || '') : ''}" />
          </div>
          <div class="field">
            <label>Policy Type</label>
            <select class="select" name="policyType">
              ${POLICY_TYPES.map((pt) => `<option value="${esc(pt)}" ${existing && existing.policyType === pt ? 'selected' : ''}>${esc(pt)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row-2">
          <div class="field">
            <label>Policy Number</label>
            <input class="input" name="policyNumber" placeholder="Optional" value="${existing ? esc(existing.policyNumber || '') : ''}" />
          </div>
          <div class="field">
            <label>Sum Assured / Cover (${account.currency})</label>
            <input class="input num" name="sumAssured" type="number" min="0" placeholder="500000" value="${existing ? esc(existing.sumAssured || '') : ''}" />
          </div>
        </div>
        <div class="form-row-2">
          <div class="field">
            <label>Premium Amount (${account.currency})</label>
            <input class="input num" name="premiumAmount" type="number" min="1" step="0.01" required placeholder="12000" value="${existing ? esc(existing.premiumAmount) : ''}" />
          </div>
          <div class="field">
            <label>Payment Frequency</label>
            <select class="select" name="frequency">
              ${POLICY_FREQS.map((f) => `<option value="${f}" ${existing && existing.frequency === f ? 'selected' : ''}>${f}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row-2">
          <div class="field">
            <label>Next Renewal / Due Date</label>
            <input class="input" name="nextDueDate" type="date" required value="${existing ? esc(existing.nextDueDate || todayISO()) : addPeriod(todayISO(), 'Yearly', 1)}" />
          </div>
          <div class="field">
            <label>Nominee Name (optional)</label>
            <input class="input" name="nominee" placeholder="Family member" value="${existing ? esc(existing.nominee || '') : ''}" />
          </div>
        </div>
        <div class="field">
          <label>Notes / Agent Contact</label>
          <textarea class="textarea" name="notes" placeholder="Agent phone, tax section 80C/80D, claim helpline...">${existing ? esc(existing.notes || '') : ''}</textarea>
        </div>
        <button type="submit" class="btn btn-ins btn-block">${isEdit ? 'Update Policy' : 'Save Policy'}</button>
      </form>
    `,
    onMount(body) {
      body.querySelector('#ins-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const item = {
          ...(existing || {}),
          id: existing ? existing.id : uid('ins'),
          name: String(fd.get('name') || '').trim(),
          provider: String(fd.get('provider') || '').trim(),
          policyType: String(fd.get('policyType') || 'Life / LIC'),
          policyNumber: String(fd.get('policyNumber') || '').trim(),
          sumAssured: Math.max(0, Number(fd.get('sumAssured')) || 0),
          premiumAmount: Math.max(1, Number(fd.get('premiumAmount')) || 0),
          frequency: String(fd.get('frequency') || 'Yearly'),
          nextDueDate: String(fd.get('nextDueDate') || todayISO()),
          nominee: String(fd.get('nominee') || '').trim(),
          notes: String(fd.get('notes') || '').trim(),
          startDate: existing?.startDate || todayISO(),
          status: existing?.status || 'active',
          payments: existing?.payments || []
        };
        onSave(item, isEdit);
        closeModal();
        if (isEdit) toast('Policy updated!', 'success');
        else playEmojiEffect('insurance_add', 'Protected!');
      });
    }
  });
}

function openPayPremiumModal({ ins, account, onPay }) {
  openModal({
    title: `Pay Premium — ${esc(ins.name)}`,
    html: `
      <form id="ip-form" class="form-stack">
        <div class="info-box">
          Provider: <strong>${esc(ins.provider || '—')}</strong> • Policy: <strong>${esc(ins.policyNumber || '—')}</strong>
        </div>
        <div class="form-row-2">
          <div class="field">
            <label>Amount (${account.currency})</label>
            <input class="input num" name="amount" type="number" step="0.01" min="1" required value="${esc(ins.premiumAmount)}" />
          </div>
          <div class="field">
            <label>Payment Date</label>
            <input class="input" name="date" type="date" required value="${todayISO()}" />
          </div>
        </div>
        <div class="field">
          <label>Receipt / Transaction Ref</label>
          <input class="input" name="ref" placeholder="e.g. LIC-UPI-1234" />
        </div>
        <label class="checkbox-row">
          <input type="checkbox" name="syncExpense" checked />
          <span>Also record as Expense in Income/Expense ledger</span>
        </label>
        <button type="submit" class="btn btn-ins btn-block">Record Premium Payment</button>
      </form>
    `,
    onMount(body) {
      body.querySelector('#ip-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        onPay({
          id: uid('ip'),
          amount: Math.max(1, Number(fd.get('amount')) || 0),
          date: String(fd.get('date') || todayISO()),
          ref: String(fd.get('ref') || '').trim()
        }, fd.get('syncExpense') === 'on');
        closeModal();
        playEmojiEffect('insurance_pay', 'Premium Paid!');
      });
    }
  });
}

export function renderAssetsView(container, ctx) {
  const { account, data, updateData } = ctx;
  const cur = account.currency || 'INR';
  const lang = account.lang || 'en';
  const state = ctx.assetsState || (ctx.assetsState = { sub: 'savings', typeFilter: 'all' });
  if (!state.typeFilter) state.typeFilter = 'all';

  function draw() {
    let totalSaved = 0;
    let activeSchemes = 0;
    const typeCounts = new Map();

    for (const s of data.savings || []) {
      const st = calcSavingStats(s);
      totalSaved += st.totalSaved;
      if (!st.isMatured) activeSchemes++;
      const tName = String(s.schemeType || 'Savings').trim();
      typeCounts.set(tName, (typeCounts.get(tName) || 0) + 1);
    }

    const usedTypes = Array.from(typeCounts.keys());
    if (state.typeFilter !== 'all' && !typeCounts.has(state.typeFilter)) {
      state.typeFilter = 'all';
    }
    const visibleSavings = state.typeFilter === 'all'
      ? data.savings
      : data.savings.filter((s) => String(s.schemeType || 'Savings').trim() === state.typeFilter);

    let totalCover = 0;
    let annualPrem = 0;
    for (const ins of data.insurances || []) {
      if (ins.status !== 'closed') {
        totalCover += Number(ins.sumAssured) || 0;
        annualPrem += annualizePremium(ins.premiumAmount, ins.frequency);
      }
    }

    container.innerHTML = `
      <div class="segmented">
        <button class="seg-btn ${state.sub === 'savings' ? 'active' : ''}" data-asub="savings">${t('savings', lang)} (${data.savings.length})</button>
        <button class="seg-btn ${state.sub === 'insurance' ? 'active' : ''}" data-asub="insurance">${t('insurance', lang)} (${data.insurances.length})</button>
      </div>

      ${state.sub === 'savings' ? `
        <div class="stat-grid-2">
          <div class="mini-stat">
            <span class="mini-stat-label">${t('total_saved', lang)}</span>
            <span class="mini-stat-value num text-gold">${formatMoney(totalSaved, cur, true)}</span>
            <span class="mini-stat-meta">${usedTypes.length} ${usedTypes.length === 1 ? 'type' : 'types'}</span>
          </div>
          <div class="mini-stat">
            <span class="mini-stat-label">${t('active_schemes', lang)}</span>
            <span class="mini-stat-value num text-gold">${activeSchemes}</span>
            <span class="mini-stat-meta">${data.savings.length} total schemes</span>
          </div>
        </div>

        <div class="flex-between">
          <button class="btn btn-gold flex-1" id="add-sav-btn">+ Add Savings Scheme</button>
          <button class="icon-btn" id="export-sav-csv" title="Export CSV">${icon('download')}</button>
        </div>

        ${usedTypes.length > 1 ? `
          <div class="chip-row">
            <button type="button" class="chip ${state.typeFilter === 'all' ? 'active' : ''}" data-stype-filter="all">${t('all', lang)} (${data.savings.length})</button>
            ${usedTypes.map((tp) => `
              <button type="button" class="chip ${state.typeFilter === tp ? 'active' : ''}" data-stype-filter="${esc(tp)}">${esc(tp)} (${typeCounts.get(tp)})</button>
            `).join('')}
          </div>
        ` : ''}

        ${visibleSavings.length === 0 ? `
          <div class="empty-state">
            <strong>No savings schemes yet</strong>
            <p>Add any type of saving you want — RD, FD, chit fund, gold, travel fund, daily deposit or custom goal.</p>
          </div>
        ` : `
          <div class="list" style="gap:10px;">
            ${visibleSavings.map((s) => {
              const st = calcSavingStats(s);
              const days = st.isMatured || s.frequency === 'One-time' ? null : daysUntil(s.nextDueDate);
              return `
                <div class="tracker-card">
                  <div class="tracker-head">
                    <div>
                      <div class="fw-700" style="font-size:15px;">${esc(s.name)}</div>
                      <div class="small text-muted">${esc(s.schemeType)}${s.provider ? ` • ${esc(s.provider)}` : ''} • ${esc(s.frequency)}</div>
                    </div>
                    ${st.isMatured ? `<span class="badge badge-ok">${t('matured', lang)}</span>` : dueBadgeHtml(days, lang)}
                  </div>

                  ${st.totalInstallments > 0 ? `
                    <div>
                      <div class="flex-between small">
                        <span class="fw-700 text-gold">${t('paid_emis', lang)}: ${st.paidCount} / ${st.totalInstallments}</span>
                        <span class="fw-700">${t('balance_emis', lang)}: ${st.balanceCount}</span>
                      </div>
                      <div class="progress-track mt-6">
                        <div class="progress-fill gold" style="width:${st.progressPct}%"></div>
                      </div>
                    </div>
                  ` : ''}

                  <div class="tracker-meta-grid ${st.trackUnit ? '' : 'cols-2'}">
                    <div>
                      <div class="meta-k">Per Pay</div>
                      <div class="meta-v num">${formatMoney(s.amount, cur)}</div>
                    </div>
                    <div>
                      <div class="meta-k">Total Saved</div>
                      <div class="meta-v num text-gold">${formatMoney(st.totalSaved, cur)}</div>
                    </div>
                    ${st.trackUnit ? `
                      <div>
                        <div class="meta-k">Total Qty</div>
                        <div class="meta-v num">${st.totalQty.toFixed(3)} ${esc(st.unitLabel)}</div>
                      </div>
                    ` : ''}
                  </div>

                  ${s.benefitNote ? `<div class="small text-muted">Note: ${esc(s.benefitNote)}</div>` : ''}
                  ${s.maturityDate ? `<div class="small text-muted">Maturity: <strong>${formatDate(s.maturityDate)}</strong></div>` : ''}

                  <div class="tracker-actions">
                    ${!st.isMatured ? `<button class="btn btn-sm btn-gold flex-1" data-pay-sav="${s.id}">${t('add_deposit', lang)}</button>` : ''}
                    <button class="btn btn-sm btn-outline" data-hist-sav="${s.id}">History</button>
                    <button class="btn btn-sm btn-outline" data-edit-sav="${s.id}">Edit</button>
                    <button class="btn btn-sm btn-danger-soft" data-del-sav="${s.id}" aria-label="Delete">${icon('trash')}</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      ` : `
        <div class="stat-grid-2">
          <div class="mini-stat">
            <span class="mini-stat-label">${t('total_cover', lang)}</span>
            <span class="mini-stat-value num text-ins">${formatMoney(totalCover, cur, true)}</span>
            <span class="mini-stat-meta">${data.insurances.length} policies</span>
          </div>
          <div class="mini-stat">
            <span class="mini-stat-label">${t('annual_premium', lang)}</span>
            <span class="mini-stat-value num">${formatMoney(annualPrem, cur, true)}</span>
            <span class="mini-stat-meta">Est. per year</span>
          </div>
        </div>

        <div class="flex-between">
          <button class="btn btn-ins flex-1" id="add-ins-btn">+ Add Insurance Policy</button>
          <button class="icon-btn" id="export-ins-csv" title="Export CSV">${icon('download')}</button>
        </div>

        ${data.insurances.length === 0 ? `
          <div class="empty-state">
            <strong>No insurance policies added</strong>
            <p>Keep track of LIC, health, bike/car, term and shop insurance with renewal dates &amp; payment history.</p>
          </div>
        ` : `
          <div class="list" style="gap:10px;">
            ${data.insurances.map((ins) => {
              const days = daysUntil(ins.nextDueDate);
              const totalPaid = (ins.payments || []).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
              return `
                <div class="tracker-card">
                  <div class="tracker-head">
                    <div>
                      <div class="fw-700" style="font-size:15px;">${esc(ins.name)}</div>
                      <div class="small text-muted">${esc(ins.provider || 'Provider')} • ${esc(ins.policyType)}</div>
                    </div>
                    ${dueBadgeHtml(days, lang)}
                  </div>

                  <div class="tracker-meta-grid">
                    <div>
                      <div class="meta-k">Premium</div>
                      <div class="meta-v num text-ins">${formatMoney(ins.premiumAmount, cur)}</div>
                    </div>
                    <div>
                      <div class="meta-k">Cycle</div>
                      <div class="meta-v">${esc(ins.frequency)}</div>
                    </div>
                    <div>
                      <div class="meta-k">Cover</div>
                      <div class="meta-v num">${ins.sumAssured ? formatMoney(ins.sumAssured, cur, true) : '—'}</div>
                    </div>
                  </div>

                  <div class="small text-muted">
                    ${ins.policyNumber ? `Policy #: <strong>${esc(ins.policyNumber)}</strong> • ` : ''}
                    ${t('next_due', lang)}: <strong>${formatDate(ins.nextDueDate)}</strong>
                    ${ins.nominee ? ` • Nominee: ${esc(ins.nominee)}` : ''}
                  </div>
                  ${totalPaid > 0 ? `<div class="small text-income">Logged payments: <strong>${formatMoney(totalPaid, cur)}</strong> (${ins.payments.length} receipts)</div>` : ''}

                  <div class="tracker-actions">
                    <button class="btn btn-sm btn-ins flex-1" data-pay-ins="${ins.id}">${t('pay_premium', lang)}</button>
                    <button class="btn btn-sm btn-outline" data-hist-ins="${ins.id}">History</button>
                    <button class="btn btn-sm btn-outline" data-edit-ins="${ins.id}">Edit</button>
                    <button class="btn btn-sm btn-danger-soft" data-del-ins="${ins.id}" aria-label="Delete">${icon('trash')}</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      `}
    `;

    container.querySelectorAll('[data-asub]').forEach((btn) => {
      btn.addEventListener('click', () => { state.sub = btn.dataset.asub; draw(); });
    });

    container.querySelectorAll('[data-stype-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { state.typeFilter = btn.dataset.stypeFilter; draw(); });
    });

    const saveSaving = (item, isEdit) => {
      updateData((d) => {
        if (isEdit) d.savings = d.savings.map((x) => (x.id === item.id ? item : x));
        else d.savings.push(item);

        // Remember user-defined custom saving types
        d.customSavingTypes = Array.isArray(d.customSavingTypes) ? d.customSavingTypes : [];
        const cleanType = String(item.schemeType || '').trim();
        if (cleanType && !d.customSavingTypes.some((x) => x.toLowerCase() === cleanType.toLowerCase())) {
          d.customSavingTypes.unshift(cleanType);
        }
      });
      draw();
    };
    const saveIns = (item, isEdit) => {
      updateData((d) => {
        if (isEdit) d.insurances = d.insurances.map((x) => (x.id === item.id ? item : x));
        else d.insurances.push(item);
      });
      draw();
    };

    // Savings events
    container.querySelector('#add-sav-btn')?.addEventListener('click', () => openSavingModal({
      account,
      customTypes: data.customSavingTypes || [],
      existingSavings: data.savings || [],
      onSave: saveSaving
    }));
    container.querySelectorAll('[data-edit-sav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = data.savings.find((x) => x.id === btn.dataset.editSav);
        if (s) openSavingModal({
          account,
          existing: s,
          customTypes: data.customSavingTypes || [],
          existingSavings: data.savings || [],
          onSave: saveSaving
        });
      });
    });
    container.querySelectorAll('[data-pay-sav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = data.savings.find((x) => x.id === btn.dataset.paySav);
        if (!s) return;
        openAddSavingPaymentModal({
          saving: s,
          account,
          onPay(payment, syncExpense) {
            updateData((d) => {
              const target = d.savings.find((x) => x.id === s.id);
              if (!target) return;
              target.payments = target.payments || [];
              target.payments.push(payment);
              if (target.frequency !== 'One-time') {
                target.nextDueDate = addPeriod(target.nextDueDate || payment.date, target.frequency, 1);
              }
              const updated = calcSavingStats(target);
              if (updated.isMatured) {
                target.status = 'matured';
                playEmojiEffect('saving_matured', 'Goal Completed!');
              } else {
                playEmojiEffect('saving_pay', 'Savings Added!');
              }
              if (syncExpense) {
                const qtyNote = updated.trackUnit && payment.grams > 0 ? ` (${payment.grams} ${updated.unitLabel})` : '';
                d.transactions.push({
                  id: uid('tx'),
                  type: 'expense',
                  title: `${target.name}${qtyNote}`,
                  category: account.accountType === 'company' ? 'Savings / Reserve' : 'Savings',
                  amount: payment.amount,
                  date: payment.date,
                  mode: 'UPI / GPay',
                  note: payment.note || ''
                });
              }
            });
            draw();
          }
        });
      });
    });
    container.querySelectorAll('[data-hist-sav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = data.savings.find((x) => x.id === btn.dataset.histSav);
        if (!s) return;
        const st = calcSavingStats(s);
        const list = [...(s.payments || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        openModal({
          title: `${esc(s.name)} — Payments`,
          html: `
            <div class="form-stack">
              <div class="tracker-meta-grid ${st.trackUnit ? '' : 'cols-2'}">
                <div><div class="meta-k">Paid Count</div><div class="meta-v num">${st.paidCount}${st.totalInstallments ? ` / ${st.totalInstallments}` : ''}</div></div>
                <div><div class="meta-k">Total Saved</div><div class="meta-v num text-gold">${formatMoney(st.totalSaved, cur)}</div></div>
                ${st.trackUnit ? `<div><div class="meta-k">Total Qty</div><div class="meta-v num">${st.totalQty.toFixed(3)} ${esc(st.unitLabel)}</div></div>` : ''}
              </div>
              <div class="history-list">
                ${list.length === 0 ? `<div class="small text-muted">No individual payments logged yet.</div>` : list.map((p) => `
                  <div class="history-row">
                    <div>
                      <div class="fw-700">${formatDate(p.date)}${st.trackUnit && p.grams > 0 ? ` • ${p.grams} ${esc(st.unitLabel)}` : ''}</div>
                      <div class="small text-muted">${esc(p.note || '')}</div>
                    </div>
                    <div style="text-align:right;">
                      <div class="fw-700 num">${formatMoney(p.amount, cur)}</div>
                      <button class="small text-expense" data-del-sp="${p.id}">Undo</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          `,
          onMount(body) {
            body.querySelectorAll('[data-del-sp]').forEach((b) => {
              b.addEventListener('click', () => {
                updateData((d) => {
                  const target = d.savings.find((x) => x.id === s.id);
                  if (!target) return;
                  target.payments = (target.payments || []).filter((p) => p.id !== b.dataset.delSp);
                  if (target.frequency !== 'One-time') {
                    target.nextDueDate = addPeriod(target.nextDueDate || todayISO(), target.frequency, -1);
                  }
                  target.status = 'active';
                });
                closeModal();
                toast('Payment removed', 'info');
                draw();
              });
            });
          }
        });
      });
    });
    container.querySelectorAll('[data-del-sav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!confirm(t('delete_confirm', lang))) return;
        updateData((d) => { d.savings = d.savings.filter((x) => x.id !== btn.dataset.delSav); });
        toast('Scheme deleted', 'info');
        draw();
      });
    });
    container.querySelector('#export-sav-csv')?.addEventListener('click', () => {
      const csv = toCSV(
        ['Name', 'Bank/Shop/Place', 'Type', 'Frequency', 'Amount', 'Paid Count', 'Total Count', 'Total Saved', 'Unit', 'Total Qty', 'Next Due', 'Maturity'],
        data.savings.map((s) => {
          const st = calcSavingStats(s);
          return [s.name, s.provider, s.schemeType, s.frequency, s.amount, st.paidCount, st.totalInstallments || '', st.totalSaved, st.trackUnit ? st.unitLabel : '', st.trackUnit ? st.totalQty : '', s.nextDueDate, s.maturityDate];
        })
      );
      downloadTextFile('nithi-savings.csv', csv, 'text/csv;charset=utf-8');
      toast('Savings CSV exported!', 'success');
    });

    // Insurance events
    container.querySelector('#add-ins-btn')?.addEventListener('click', () => openInsuranceModal({ account, onSave: saveIns }));
    container.querySelectorAll('[data-edit-ins]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ins = data.insurances.find((x) => x.id === btn.dataset.editIns);
        if (ins) openInsuranceModal({ account, existing: ins, onSave: saveIns });
      });
    });
    container.querySelectorAll('[data-pay-ins]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ins = data.insurances.find((x) => x.id === btn.dataset.payIns);
        if (!ins) return;
        openPayPremiumModal({
          ins,
          account,
          onPay(payment, syncExpense) {
            updateData((d) => {
              const target = d.insurances.find((x) => x.id === ins.id);
              if (!target) return;
              target.payments = target.payments || [];
              target.payments.push(payment);
              if (target.frequency !== 'One-time') {
                target.nextDueDate = addPeriod(target.nextDueDate || payment.date, target.frequency, 1);
              }
              if (syncExpense) {
                d.transactions.push({
                  id: uid('tx'),
                  type: 'expense',
                  title: `${target.name} Insurance`,
                  category: 'Insurance',
                  amount: payment.amount,
                  date: payment.date,
                  mode: 'UPI / GPay',
                  note: payment.ref || ''
                });
              }
            });
            draw();
          }
        });
      });
    });
    container.querySelectorAll('[data-hist-ins]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ins = data.insurances.find((x) => x.id === btn.dataset.histIns);
        if (!ins) return;
        const list = [...(ins.payments || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        openModal({
          title: `${esc(ins.name)} — Payments`,
          html: `
            <div class="form-stack">
              ${ins.notes ? `<div class="info-box">${esc(ins.notes)}</div>` : ''}
              <div class="history-list">
                ${list.length === 0 ? `<div class="small text-muted">No premium payments logged yet.</div>` : list.map((p) => `
                  <div class="history-row">
                    <div>
                      <div class="fw-700">${formatDate(p.date)}</div>
                      <div class="small text-muted">Ref: ${esc(p.ref || '—')}</div>
                    </div>
                    <div style="text-align:right;">
                      <div class="fw-700 num">${formatMoney(p.amount, cur)}</div>
                      <button class="small text-expense" data-del-ip="${p.id}">Undo</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          `,
          onMount(body) {
            body.querySelectorAll('[data-del-ip]').forEach((b) => {
              b.addEventListener('click', () => {
                updateData((d) => {
                  const target = d.insurances.find((x) => x.id === ins.id);
                  if (!target) return;
                  target.payments = (target.payments || []).filter((p) => p.id !== b.dataset.delIp);
                });
                closeModal();
                toast('Payment removed', 'info');
                draw();
              });
            });
          }
        });
      });
    });
    container.querySelectorAll('[data-del-ins]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!confirm(t('delete_confirm', lang))) return;
        updateData((d) => { d.insurances = d.insurances.filter((x) => x.id !== btn.dataset.delIns); });
        toast('Policy deleted', 'info');
        draw();
      });
    });
    container.querySelector('#export-ins-csv')?.addEventListener('click', () => {
      const csv = toCSV(
        ['Policy Name', 'Provider', 'Type', 'Policy Number', 'Sum Assured', 'Premium', 'Frequency', 'Next Due', 'Nominee', 'Payments Logged'],
        data.insurances.map((ins) => [
          ins.name, ins.provider, ins.policyType, ins.policyNumber, ins.sumAssured,
          ins.premiumAmount, ins.frequency, ins.nextDueDate, ins.nominee, (ins.payments || []).length
        ])
      );
      downloadTextFile('nithi-insurance.csv', csv, 'text/csv;charset=utf-8');
      toast('Insurance CSV exported!', 'success');
    });
  }

  draw();
}
