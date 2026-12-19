import assert from 'node:assert/strict';
import {
  createAccount,
  loginAccount,
  resetPasswordWithRecoveryKey,
  resetPasswordWithSecurityAnswer,
  changePassword,
  regenerateRecoveryKey,
  loadUserData,
  saveUserData,
  buildBackupJson,
  parseBackupJson,
  getPublicAccounts
} from '../js/store.js';
import {
  calcLoanStats,
  calcSavingStats,
  annualizePremium,
  addPeriod,
  collectUpcomingDues,
  toCSV,
  formatMoney
} from '../js/utils.js';
import { createDemoData } from '../js/demo-data.js';

async function run() {
  // 1. Personal & Company account creation + isolation
  const p = await createAccount({
    displayName: 'Karthik Raja',
    username: 'karthik',
    password: 'secret',
    accountType: 'personal',
    currency: 'INR',
    securityQuestion: 'Hometown?',
    securityAnswer: 'Madurai'
  });
  assert.equal(p.account.accountType, 'personal');
  assert.match(p.recoveryKey, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);

  const c = await createAccount({
    displayName: 'Sri Murugan Traders',
    username: 'murugantraders',
    password: 'bizpass',
    accountType: 'company',
    gstOrNote: '33ABCDE1234F1Z5',
    currency: 'INR',
    securityQuestion: 'First shop?',
    securityAnswer: 'Coimbatore'
  });
  assert.equal(c.account.accountType, 'company');

  // Duplicate username rejected
  await assert.rejects(
    () => createAccount({ displayName: 'Dup', username: 'karthik', password: 'abcd' }),
    /already taken/
  );

  assert.equal(getPublicAccounts().length, 2);

  // Isolation check
  const pData = loadUserData(p.account.id);
  pData.transactions.push({ id: 't1', type: 'income', title: 'Salary', amount: 50000, date: '2026-12-01' });
  saveUserData(p.account.id, pData);
  assert.equal(loadUserData(c.account.id).transactions.length, 0);
  assert.equal(loadUserData(p.account.id).transactions.length, 1);

  // 2. Login + wrong password rejection
  await assert.rejects(() => loginAccount('karthik', 'wrong'), /Incorrect password/);
  const logged = await loginAccount('karthik', 'secret');
  assert.equal(logged.username, 'karthik');

  // 3. Reset via security answer
  await assert.rejects(() => resetPasswordWithSecurityAnswer('karthik', 'wrongans', 'newp1'), /does not match/);
  await resetPasswordWithSecurityAnswer('karthik', 'madurai', 'newp1');
  await assert.rejects(() => loginAccount('karthik', 'secret'), /Incorrect password/);
  await loginAccount('karthik', 'newp1');

  // 4. Reset via recovery key + regenerate key
  await assert.rejects(() => resetPasswordWithRecoveryKey('karthik', 'AAAA-BBBB-CCCC', 'newp2'), /does not match/);
  await resetPasswordWithRecoveryKey('karthik', p.recoveryKey.toLowerCase(), 'newp2');
  await loginAccount('karthik', 'newp2');

  const newKey = await regenerateRecoveryKey(p.account.id);
  assert.notEqual(newKey, p.recoveryKey);
  await assert.rejects(() => resetPasswordWithRecoveryKey('karthik', p.recoveryKey, 'newp3'), /does not match/);
  await resetPasswordWithRecoveryKey('karthik', newKey, 'newp3');
  await loginAccount('karthik', 'newp3');

  // 5. Change password
  await changePassword(p.account.id, 'newp3', 'finalpass');
  await loginAccount('karthik', 'finalpass');

  // 6. Loan stats calculation
  const loan = {
    name: 'Bike Loan',
    emiAmount: 4000,
    totalEmis: 10,
    initialPaidEmis: 3,
    payments: [
      { id: '1', type: 'emi', amount: 4000, date: '2026-11-05' },
      { id: '2', type: 'extra', amount: 2000, date: '2026-11-20' }
    ]
  };
  const lst = calcLoanStats(loan);
  assert.equal(lst.paidEmis, 4);
  assert.equal(lst.balanceEmis, 6);
  assert.equal(lst.totalPaid, 18000);
  assert.equal(lst.remainingAmount, 22000);
  assert.equal(lst.progressPct, 40);
  assert.equal(lst.isClosed, false);

  // Loan closure when all EMIs paid
  const closedLoan = calcLoanStats({ emiAmount: 5000, totalEmis: 2, initialPaidEmis: 1, payments: [{ type: 'emi', amount: 5000 }] });
  assert.equal(closedLoan.isClosed, true);
  assert.equal(closedLoan.balanceEmis, 0);
  assert.equal(closedLoan.remainingAmount, 0);

  // 7. Custom Savings & optional unit tracking calculation
  const goldScheme = {
    schemeType: 'Gold',
    amount: 5000,
    totalInstallments: 11,
    initialPaidCount: 6,
    initialAmount: 30000,
    trackUnit: true,
    unitLabel: 'g',
    initialGrams: 4.0,
    payments: [{ amount: 5000, grams: 0.65 }]
  };
  const sst = calcSavingStats(goldScheme);
  assert.equal(sst.paidCount, 7);
  assert.equal(sst.balanceCount, 4);
  assert.equal(sst.totalSaved, 35000);
  assert.equal(sst.totalQty, 4.65);
  assert.equal(sst.trackUnit, true);
  assert.equal(sst.unitLabel, 'g');

  const customScheme = {
    schemeType: 'Daughter Education Fund',
    amount: 2500,
    totalInstallments: 24,
    initialPaidCount: 2,
    initialAmount: 5000,
    trackUnit: false,
    payments: [{ amount: 2500, grams: 0 }]
  };
  const cst = calcSavingStats(customScheme);
  assert.equal(cst.paidCount, 3);
  assert.equal(cst.balanceCount, 21);
  assert.equal(cst.totalSaved, 7500);
  assert.equal(cst.trackUnit, false);

  // 8. Date clamping & annualize premium
  assert.equal(addPeriod('2026-01-31', 'Monthly', 1), '2026-02-28');
  assert.equal(addPeriod('2026-12-19', 'Daily', 1), '2026-12-20');
  assert.equal(annualizePremium(2500, 'Quarterly'), 10000);
  assert.equal(annualizePremium(6000, 'Half-Yearly'), 12000);

  // 9. Demo data, upcoming dues, backup roundtrip & CSV
  const demo = createDemoData();
  const dues = collectUpcomingDues(demo, 30);
  assert.ok(dues.length >= 4, 'Expected at least 4 upcoming dues in demo data');
  const backupStr = buildBackupJson(p.account, demo);
  const parsed = parseBackupJson(backupStr);
  assert.equal(parsed.loans.length, demo.loans.length);
  assert.equal(parsed.savings.length, demo.savings.length);
  assert.equal(parsed.insurances.length, demo.insurances.length);

  const csv = toCSV(['Name', 'Note'], [['GRT, Gold', 'Line "1"']]);
  assert.ok(csv.includes('"GRT, Gold"'));
  assert.ok(formatMoney(50000, 'INR').includes('50,000'));

  console.log('ALL KANAKKU VERIFICATION CHECKS PASSED!');
}

run().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
