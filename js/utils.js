import { CURRENCIES } from './i18n.js';

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function currentMonthKey() {
  return todayISO().slice(0, 7);
}

export function shiftMonth(monthKey, delta) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

export function formatDate(iso) {
  if (!iso) return '—';
  const [y, m, day] = iso.split('-').map(Number);
  if (!y || !m || !day) return iso;
  const d = new Date(y, m - 1, day);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateShort(iso) {
  if (!iso) return '—';
  const [y, m, day] = iso.split('-').map(Number);
  if (!y || !m || !day) return iso;
  const d = new Date(y, m - 1, day);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export function daysUntil(iso) {
  if (!iso) return null;
  const [y, m, day] = iso.split('-').map(Number);
  const target = new Date(y, m - 1, day);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86400000);
}

export function addPeriod(iso, frequency = 'Monthly', count = 1) {
  const [y, m, day] = (iso || todayISO()).split('-').map(Number);
  const d = new Date(y, m - 1, day);
  if (frequency === 'Daily') d.setDate(d.getDate() + count);
  else if (frequency === 'Weekly') d.setDate(d.getDate() + 7 * count);
  else if (frequency === 'Quarterly') d.setMonth(d.getMonth() + 3 * count);
  else if (frequency === 'Half-Yearly') d.setMonth(d.getMonth() + 6 * count);
  else if (frequency === 'Yearly') d.setFullYear(d.getFullYear() + count);
  else if (frequency === 'One-time') return iso;
  else {
    // Monthly with end-of-month clamp
    const targetMonth = d.getMonth() + count;
    const origDay = day;
    d.setDate(1);
    d.setMonth(targetMonth);
    const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(origDay, maxDay));
  }
  const ny = d.getFullYear();
  const nm = String(d.getMonth() + 1).padStart(2, '0');
  const nd = String(d.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function formatMoney(amount, currencyCode = 'INR', compact = false) {
  const num = Number(amount) || 0;
  const meta = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  try {
    if (compact && Math.abs(num) >= 100000) {
      if (currencyCode === 'INR') {
        if (Math.abs(num) >= 10000000) return `${meta.symbol}${(num / 10000000).toFixed(2)}Cr`;
        return `${meta.symbol}${(num / 100000).toFixed(2)}L`;
      }
      return new Intl.NumberFormat(meta.locale, {
        style: 'currency',
        currency: meta.code,
        notation: 'compact',
        maximumFractionDigits: 1
      }).format(num);
    }
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency: meta.code,
      maximumFractionDigits: Math.abs(num % 1) > 0.009 ? 2 : 0
    }).format(num);
  } catch {
    return `${meta.symbol}${num.toFixed(0)}`;
  }
}

export function calcLoanStats(loan) {
  const totalEmis = Math.max(1, Number(loan.totalEmis) || 1);
  const emiAmount = Math.max(0, Number(loan.emiAmount) || 0);
  const payments = Array.isArray(loan.payments) ? loan.payments : [];
  const basePaidEmis = Math.max(0, Number(loan.initialPaidEmis) || 0);
  const loggedEmis = payments.filter((p) => p.type !== 'extra').length;
  const paidEmis = Math.min(totalEmis, basePaidEmis + loggedEmis);
  const balanceEmis = Math.max(0, totalEmis - paidEmis);

  const extraPaid = payments.filter((p) => p.type === 'extra').reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const loggedEmiTotal = payments.filter((p) => p.type !== 'extra').reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const totalScheduled = totalEmis * emiAmount;
  const totalPaid = basePaidEmis * emiAmount + loggedEmiTotal + extraPaid;

  // Remaining balance based on scheduled total minus paid (never negative)
  const remainingAmount = Math.max(0, totalScheduled - totalPaid);
  const progressPct = totalEmis > 0 ? Math.min(100, Math.round((paidEmis / totalEmis) * 100)) : 0;
  const isClosed = balanceEmis === 0 || remainingAmount <= 0.5 || loan.status === 'closed';

  return {
    totalEmis,
    paidEmis,
    balanceEmis,
    totalPaid,
    extraPaid,
    totalScheduled,
    remainingAmount: isClosed ? 0 : remainingAmount,
    progressPct: isClosed ? 100 : progressPct,
    isClosed
  };
}

export function calcSavingStats(saving) {
  const payments = Array.isArray(saving.payments) ? saving.payments : [];
  const baseCount = Math.max(0, Number(saving.initialPaidCount) || 0);
  const baseAmount = Math.max(0, Number(saving.initialAmount) || 0);
  const baseGrams = Math.max(0, Number(saving.initialGrams) || 0);

  const loggedAmount = payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const loggedGrams = payments.reduce((s, p) => s + (Number(p.grams) || 0), 0);
  const paidCount = baseCount + payments.length;
  const totalInstallments = Math.max(0, Number(saving.totalInstallments) || 0);
  const balanceCount = totalInstallments > 0 ? Math.max(0, totalInstallments - paidCount) : null;
  const totalSaved = baseAmount + loggedAmount;
  const totalGrams = +(baseGrams + loggedGrams).toFixed(3);
  const targetAmount = Number(saving.targetAmount) || (totalInstallments > 0 ? totalInstallments * (Number(saving.amount) || 0) : 0);
  const progressPct = totalInstallments > 0
    ? Math.min(100, Math.round((paidCount / totalInstallments) * 100))
    : targetAmount > 0
      ? Math.min(100, Math.round((totalSaved / targetAmount) * 100))
      : 0;
  const trackUnit = Boolean(saving.trackUnit || baseGrams > 0 || loggedGrams > 0);
  const unitLabel = String(saving.unitLabel || '').trim() || (trackUnit ? 'g' : '');
  const isMatured = (totalInstallments > 0 && paidCount >= totalInstallments) || saving.status === 'matured';

  return {
    paidCount,
    totalInstallments,
    balanceCount,
    totalSaved,
    totalGrams,
    totalQty: totalGrams,
    trackUnit,
    unitLabel,
    targetAmount,
    progressPct: isMatured ? 100 : progressPct,
    isGold: trackUnit,
    isMatured
  };
}

export function annualizePremium(amount, frequency) {
  const a = Number(amount) || 0;
  switch (frequency) {
    case 'Monthly': return a * 12;
    case 'Quarterly': return a * 4;
    case 'Half-Yearly': return a * 2;
    case 'One-time': return 0;
    default: return a;
  }
}

export function downloadTextFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toCSV(headers, rows) {
  const escapeCell = (v) => {
    const s = String(v ?? '');
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  return [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(','))
  ].join('\r\n');
}

export function collectUpcomingDues(data, horizonDays = 30) {
  const dues = [];

  for (const loan of data.loans || []) {
    const st = calcLoanStats(loan);
    if (st.isClosed || !loan.nextDueDate) continue;
    const d = daysUntil(loan.nextDueDate);
    if (d !== null && d <= horizonDays) {
      dues.push({
        id: `loan_${loan.id}`,
        itemId: loan.id,
        kind: 'loan',
        title: loan.name,
        subtitle: `${loan.lender || 'Loan'} • EMI #${st.paidEmis + 1}/${st.totalEmis}`,
        amount: Number(loan.emiAmount) || 0,
        date: loan.nextDueDate,
        days: d
      });
    }
  }

  for (const ins of data.insurances || []) {
    if (ins.status === 'closed' || !ins.nextDueDate) continue;
    const d = daysUntil(ins.nextDueDate);
    if (d !== null && d <= horizonDays) {
      dues.push({
        id: `ins_${ins.id}`,
        itemId: ins.id,
        kind: 'insurance',
        title: ins.name,
        subtitle: `${ins.provider || 'Insurance'} • ${ins.frequency || 'Yearly'}`,
        amount: Number(ins.premiumAmount) || 0,
        date: ins.nextDueDate,
        days: d
      });
    }
  }

  for (const sav of data.savings || []) {
    const st = calcSavingStats(sav);
    if (st.isMatured || !sav.nextDueDate || sav.frequency === 'One-time') continue;
    const d = daysUntil(sav.nextDueDate);
    if (d !== null && d <= horizonDays) {
      dues.push({
        id: `sav_${sav.id}`,
        itemId: sav.id,
        kind: 'saving',
        title: sav.name,
        subtitle: `${sav.provider || sav.schemeType} • ${sav.frequency}`,
        amount: Number(sav.amount) || 0,
        date: sav.nextDueDate,
        days: d
      });
    }
  }

  return dues.sort((a, b) => a.days - b.days);
}

export const CATEGORIES = {
  personal: {
    income: ['Salary', 'Business Profit', 'Freelance', 'Rent Received', 'Interest / Dividend', 'Gift / Cash', 'Other Income'],
    expense: ['Groceries', 'Food & Dining', 'House Rent', 'EB / Electricity', 'Fuel & Travel', 'Mobile & Wi-Fi', 'Medical', 'School / Fees', 'Shopping', 'Loan EMI', 'Insurance', 'Savings', 'Family / Gift', 'Other Expense']
  },
  company: {
    income: ['Sales', 'Service Revenue', 'Client Payment', 'Commission', 'Interest', 'Other Income'],
    expense: ['Raw Materials / Stock', 'Staff Salary', 'Shop / Office Rent', 'Electricity / EB', 'Transport & Fuel', 'GST / Tax', 'Marketing / Ads', 'Maintenance', 'Loan EMI', 'Insurance', 'Savings / Reserve', 'Office Supplies', 'Other Expense']
  }
};

export const PAYMENT_MODES = ['UPI / GPay', 'Cash', 'Bank Transfer', 'Card', 'Cheque'];
