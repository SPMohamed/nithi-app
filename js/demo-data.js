import { uid, addPeriod, todayISO } from './utils.js';

function daysFromToday(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDemoData() {
  const today = todayISO();
  return {
    transactions: [
      { id: uid('tx'), type: 'income', title: 'Monthly Salary', category: 'Salary', amount: 58000, date: daysFromToday(-18), mode: 'Bank Transfer', note: 'Main salary credit' },
      { id: uid('tx'), type: 'income', title: 'Freelance Website', category: 'Freelance', amount: 12000, date: daysFromToday(-9), mode: 'UPI / GPay', note: 'Small shop billing page' },
      { id: uid('tx'), type: 'expense', title: 'House Rent', category: 'House Rent', amount: 11500, date: daysFromToday(-16), mode: 'Bank Transfer', note: 'Monthly rent' },
      { id: uid('tx'), type: 'expense', title: 'Supermarket Groceries', category: 'Groceries', amount: 4650, date: daysFromToday(-12), mode: 'UPI / GPay', note: 'Rice, oil, vegetables' },
      { id: uid('tx'), type: 'expense', title: 'EB Electricity Bill', category: 'EB / Electricity', amount: 1420, date: daysFromToday(-10), mode: 'UPI / GPay', note: 'Bi-monthly bill' },
      { id: uid('tx'), type: 'expense', title: 'Bike Loan EMI #9', category: 'Loan EMI', amount: 4200, date: daysFromToday(-8), mode: 'Bank Transfer', note: 'Auto-debit' },
      { id: uid('tx'), type: 'expense', title: 'Monthly Savings Scheme #7', category: 'Savings', amount: 5000, date: daysFromToday(-6), mode: 'UPI / GPay', note: 'GRT Jewellers Plan' },
      { id: uid('tx'), type: 'expense', title: 'Petrol & Local Travel', category: 'Fuel & Travel', amount: 1850, date: daysFromToday(-4), mode: 'Cash', note: '' },
      { id: uid('tx'), type: 'expense', title: 'Mobile & Broadband', category: 'Mobile & Wi-Fi', amount: 999, date: daysFromToday(-2), mode: 'UPI / GPay', note: 'Fiber + Jio' },
      { id: uid('tx'), type: 'income', title: 'FD Interest', category: 'Interest / Dividend', amount: 2400, date: addPeriod(today, 'Monthly', -1), mode: 'Bank Transfer', note: 'Last month' },
      { id: uid('tx'), type: 'income', title: 'Monthly Salary', category: 'Salary', amount: 58000, date: addPeriod(today, 'Monthly', -1), mode: 'Bank Transfer', note: '' },
      { id: uid('tx'), type: 'expense', title: 'House Rent', category: 'House Rent', amount: 11500, date: addPeriod(today, 'Monthly', -1), mode: 'Bank Transfer', note: '' },
      { id: uid('tx'), type: 'expense', title: 'Groceries & Provisions', category: 'Groceries', amount: 5200, date: addPeriod(today, 'Monthly', -1), mode: 'UPI / GPay', note: '' },
      { id: uid('tx'), type: 'expense', title: 'Bike Loan EMI #8', category: 'Loan EMI', amount: 4200, date: addPeriod(today, 'Monthly', -1), mode: 'Bank Transfer', note: '' },
      { id: uid('tx'), type: 'expense', title: 'Medical & Checkup', category: 'Medical', amount: 2300, date: addPeriod(today, 'Monthly', -1), mode: 'Card', note: '' },
      { id: uid('tx'), type: 'income', title: 'Monthly Salary', category: 'Salary', amount: 55000, date: addPeriod(today, 'Monthly', -2), mode: 'Bank Transfer', note: '' },
      { id: uid('tx'), type: 'expense', title: 'House Rent + Travel', category: 'House Rent', amount: 15800, date: addPeriod(today, 'Monthly', -2), mode: 'Bank Transfer', note: '' },
      { id: uid('tx'), type: 'expense', title: 'Festival Shopping', category: 'Shopping', amount: 8500, date: addPeriod(today, 'Monthly', -2), mode: 'Card', note: '' }
    ],
    loans: [
      {
        id: uid('loan'),
        name: 'Two-Wheeler Bike Loan',
        lender: 'HDFC Bank',
        loanType: 'Vehicle Loan',
        principal: 88000,
        interestRate: 9.5,
        emiAmount: 4200,
        totalEmis: 24,
        initialPaidEmis: 8,
        startDate: addPeriod(today, 'Monthly', -9),
        nextDueDate: daysFromToday(6),
        status: 'active',
        notes: 'EMI auto-debit on 5th every month',
        payments: [
          { id: uid('lp'), date: daysFromToday(-8), amount: 4200, type: 'emi', note: 'EMI #9 paid' }
        ]
      },
      {
        id: uid('loan'),
        name: 'Personal Emergency Loan',
        lender: 'ICICI Bank',
        loanType: 'Personal Loan',
        principal: 200000,
        interestRate: 12.2,
        emiAmount: 6650,
        totalEmis: 36,
        initialPaidEmis: 14,
        startDate: addPeriod(today, 'Monthly', -14),
        nextDueDate: daysFromToday(18),
        status: 'active',
        notes: 'Can close early after 18 EMIs',
        payments: []
      }
    ],
    insurances: [
      {
        id: uid('ins'),
        name: 'LIC Jeevan Labh',
        provider: 'LIC India',
        policyType: 'Life / LIC',
        policyNumber: '718945612',
        sumAssured: 1000000,
        premiumAmount: 11200,
        frequency: 'Quarterly',
        startDate: addPeriod(today, 'Yearly', -2),
        nextDueDate: daysFromToday(11),
        nominee: 'Priya K.',
        status: 'active',
        notes: 'Tax saving 80C',
        payments: [
          { id: uid('ip'), date: addPeriod(today, 'Quarterly', -1), amount: 11200, ref: 'LIC-UPI-8821' }
        ]
      },
      {
        id: uid('ins'),
        name: 'Family Health Floater',
        provider: 'Star Health',
        policyType: 'Health / Medical',
        policyNumber: 'SH-2025-44109',
        sumAssured: 500000,
        premiumAmount: 14800,
        frequency: 'Yearly',
        startDate: addPeriod(today, 'Yearly', -1),
        nextDueDate: daysFromToday(26),
        nominee: 'Karthik R.',
        status: 'active',
        notes: 'Covers self, spouse & parents',
        payments: [
          { id: uid('ip'), date: addPeriod(today, 'Yearly', -1), amount: 14800, ref: 'STAR-RNW-01' }
        ]
      }
    ],
    savings: [
      {
        id: uid('sav'),
        name: 'GRT Flexi Scheme',
        provider: 'GRT Jewellers',
        schemeType: 'Gold',
        amount: 5000,
        frequency: 'Monthly',
        totalInstallments: 11,
        initialPaidCount: 6,
        initialAmount: 30000,
        trackUnit: true,
        unitLabel: 'g',
        initialGrams: 4.12,
        startDate: addPeriod(today, 'Monthly', -7),
        nextDueDate: daysFromToday(4),
        maturityDate: addPeriod(today, 'Monthly', 4),
        benefitNote: 'Zero making charge up to 18% on 11th month',
        status: 'active',
        payments: [
          { id: uid('sp'), date: daysFromToday(-6), amount: 5000, grams: 0.67, note: 'Month #7 paid via GPay' }
        ]
      },
      {
        id: uid('sav'),
        name: 'Daily Shop Savings Card',
        provider: 'Sri Murugan Jewellers',
        schemeType: 'Daily Deposit',
        amount: 200,
        frequency: 'Daily',
        totalInstallments: 180,
        initialPaidCount: 44,
        initialAmount: 8800,
        trackUnit: false,
        unitLabel: '',
        initialGrams: 0,
        startDate: daysFromToday(-46),
        nextDueDate: today,
        maturityDate: daysFromToday(134),
        benefitNote: 'Daily ₹200 card collection',
        status: 'active',
        payments: [
          { id: uid('sp'), date: daysFromToday(-1), amount: 200, grams: 0, note: 'Card stamped' }
        ]
      },
      {
        id: uid('sav'),
        name: 'Emergency Bank RD',
        provider: 'SBI',
        schemeType: 'RD',
        amount: 3000,
        frequency: 'Monthly',
        totalInstallments: 24,
        initialPaidCount: 10,
        initialAmount: 30000,
        trackUnit: false,
        unitLabel: '',
        initialGrams: 0,
        startDate: addPeriod(today, 'Monthly', -10),
        nextDueDate: daysFromToday(14),
        maturityDate: addPeriod(today, 'Monthly', 14),
        benefitNote: '6.8% p.a. interest',
        status: 'active',
        payments: []
      }
    ],
    customSavingTypes: ['Daily Deposit'],
    budgets: {
      monthlyTotal: 42000,
      byCategory: {
        Groceries: 7000,
        'Fuel & Travel': 3500,
        Shopping: 5000
      }
    }
  };
}
