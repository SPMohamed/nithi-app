// Multi-account isolated localStorage store + authentication + password reset

import {
  randomHex,
  generateRecoveryKey,
  hashSecret,
  verifySecret,
  normalizeRecoveryKey,
  normalizeAnswer
} from './crypto.js';
import { uid, todayISO } from './utils.js';

const ACCOUNTS_KEY = 'kanakku_accounts_v1';
const SESSION_KEY = 'kanakku_session_v1';
const DATA_PREFIX = 'kanakku_data_v1_';

// Safe storage wrapper (works in browser localStorage and Node test harness via fallback map)
const memoryStorage = new Map();
function getStore() {
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return {
    getItem: (k) => (memoryStorage.has(k) ? memoryStorage.get(k) : null),
    setItem: (k, v) => memoryStorage.set(k, String(v)),
    removeItem: (k) => memoryStorage.delete(k)
  };
}

export function emptyUserData() {
  return {
    transactions: [],
    loans: [],
    insurances: [],
    savings: [],
    customSavingTypes: [],
    budgets: { monthlyTotal: 0, byCategory: {} }
  };
}

export function listAccounts() {
  try {
    const raw = getStore().getItem(ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAccounts(accounts) {
  getStore().setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function getPublicAccounts() {
  return listAccounts().map((a) => ({
    id: a.id,
    username: a.username,
    displayName: a.displayName,
    accountType: a.accountType,
    currency: a.currency,
    lang: a.lang || 'en'
  }));
}

export function getSessionUserId() {
  return getStore().getItem(SESSION_KEY) || null;
}

export function setSessionUserId(userId) {
  if (userId) getStore().setItem(SESSION_KEY, userId);
  else getStore().removeItem(SESSION_KEY);
}

export function getCurrentAccount() {
  const id = getSessionUserId();
  if (!id) return null;
  return listAccounts().find((a) => a.id === id) || null;
}

export function findAccountByUsername(username) {
  const u = String(username || '').trim().toLowerCase();
  if (!u) return null;
  return listAccounts().find((a) => a.username.toLowerCase() === u) || null;
}

export async function createAccount({
  displayName,
  username,
  password,
  accountType = 'personal',
  phone = '',
  gstOrNote = '',
  currency = 'INR',
  lang = 'en',
  securityQuestion = '',
  securityAnswer = '',
  initialData = null
}) {
  const cleanName = String(displayName || '').trim();
  const cleanUser = String(username || '').trim().toLowerCase().replace(/\s+/g, '');
  const cleanPass = String(password || '');

  if (!cleanName) throw new Error('Please enter your name or company name.');
  if (!cleanUser || cleanUser.length < 3) throw new Error('Username must be at least 3 characters (no spaces).');
  if (cleanPass.length < 4) throw new Error('Password must be at least 4 characters.');
  if (findAccountByUsername(cleanUser)) throw new Error('This username is already taken. Try another.');

  const salt = randomHex(16);
  const passwordHash = await hashSecret(cleanPass, salt);

  const recoveryKey = generateRecoveryKey();
  const recoverySalt = randomHex(16);
  const recoveryHash = await hashSecret(normalizeRecoveryKey(recoveryKey), recoverySalt);

  let answerSalt = '';
  let answerHash = '';
  if (securityQuestion && String(securityAnswer || '').trim()) {
    answerSalt = randomHex(16);
    answerHash = await hashSecret(normalizeAnswer(securityAnswer), answerSalt);
  }

  const account = {
    id: uid('acc'),
    displayName: cleanName,
    username: cleanUser,
    accountType: accountType === 'company' ? 'company' : 'personal',
    phone: String(phone || '').trim(),
    gstOrNote: String(gstOrNote || '').trim(),
    currency,
    lang,
    salt,
    passwordHash,
    recoverySalt,
    recoveryHash,
    securityQuestion: securityQuestion || '',
    answerSalt,
    answerHash,
    createdAt: todayISO()
  };

  const accounts = listAccounts();
  accounts.push(account);
  saveAccounts(accounts);
  saveUserData(account.id, initialData || emptyUserData());
  setSessionUserId(account.id);

  return { account, recoveryKey };
}

export async function loginAccount(username, password) {
  const acc = findAccountByUsername(username);
  if (!acc) throw new Error('Account not found. Check your username or create a new account.');
  const ok = await verifySecret(String(password || ''), acc.salt, acc.passwordHash);
  if (!ok) throw new Error('Incorrect password. You can use "Forgot password?" to reset.');
  setSessionUserId(acc.id);
  return acc;
}

export async function resetPasswordWithRecoveryKey(username, recoveryKey, newPassword) {
  const acc = findAccountByUsername(username);
  if (!acc) throw new Error('Username not found.');
  if (String(newPassword || '').length < 4) throw new Error('New password must be at least 4 characters.');
  const normalized = normalizeRecoveryKey(recoveryKey);
  if (!normalized) throw new Error('Please enter your recovery key.');
  const ok = await verifySecret(normalized, acc.recoverySalt, acc.recoveryHash);
  if (!ok) throw new Error('Recovery key does not match.');

  const newSalt = randomHex(16);
  const newHash = await hashSecret(newPassword, newSalt);
  const accounts = listAccounts().map((a) =>
    a.id === acc.id ? { ...a, salt: newSalt, passwordHash: newHash } : a
  );
  saveAccounts(accounts);
  setSessionUserId(acc.id);
  return accounts.find((a) => a.id === acc.id);
}

export async function resetPasswordWithSecurityAnswer(username, answer, newPassword) {
  const acc = findAccountByUsername(username);
  if (!acc) throw new Error('Username not found.');
  if (!acc.answerHash) throw new Error('No security question set for this account. Use Recovery Key instead.');
  if (String(newPassword || '').length < 4) throw new Error('New password must be at least 4 characters.');
  const ok = await verifySecret(normalizeAnswer(answer), acc.answerSalt, acc.answerHash);
  if (!ok) throw new Error('Security answer does not match.');

  const newSalt = randomHex(16);
  const newHash = await hashSecret(newPassword, newSalt);
  const accounts = listAccounts().map((a) =>
    a.id === acc.id ? { ...a, salt: newSalt, passwordHash: newHash } : a
  );
  saveAccounts(accounts);
  setSessionUserId(acc.id);
  return accounts.find((a) => a.id === acc.id);
}

export async function changePassword(userId, oldPassword, newPassword) {
  const accounts = listAccounts();
  const acc = accounts.find((a) => a.id === userId);
  if (!acc) throw new Error('Account not found.');
  const ok = await verifySecret(String(oldPassword || ''), acc.salt, acc.passwordHash);
  if (!ok) throw new Error('Current password is incorrect.');
  if (String(newPassword || '').length < 4) throw new Error('New password must be at least 4 characters.');

  const newSalt = randomHex(16);
  const newHash = await hashSecret(newPassword, newSalt);
  acc.salt = newSalt;
  acc.passwordHash = newHash;
  saveAccounts(accounts);
  return acc;
}

export async function regenerateRecoveryKey(userId) {
  const accounts = listAccounts();
  const acc = accounts.find((a) => a.id === userId);
  if (!acc) throw new Error('Account not found.');
  const recoveryKey = generateRecoveryKey();
  const recoverySalt = randomHex(16);
  const recoveryHash = await hashSecret(normalizeRecoveryKey(recoveryKey), recoverySalt);
  acc.recoverySalt = recoverySalt;
  acc.recoveryHash = recoveryHash;
  saveAccounts(accounts);
  return recoveryKey;
}

export async function updateSecurityQuestion(userId, question, answer) {
  const accounts = listAccounts();
  const acc = accounts.find((a) => a.id === userId);
  if (!acc) throw new Error('Account not found.');
  if (!question || !String(answer || '').trim()) throw new Error('Please choose a question and enter an answer.');
  acc.securityQuestion = question;
  acc.answerSalt = randomHex(16);
  acc.answerHash = await hashSecret(normalizeAnswer(answer), acc.answerSalt);
  saveAccounts(accounts);
  return acc;
}

export function updateAccountProfile(userId, patch) {
  const accounts = listAccounts();
  const idx = accounts.findIndex((a) => a.id === userId);
  if (idx === -1) throw new Error('Account not found.');
  const allowed = ['displayName', 'accountType', 'phone', 'gstOrNote', 'currency', 'lang'];
  for (const k of allowed) {
    if (patch[k] !== undefined) accounts[idx][k] = patch[k];
  }
  saveAccounts(accounts);
  return accounts[idx];
}

export function deleteAccount(userId) {
  const accounts = listAccounts().filter((a) => a.id !== userId);
  saveAccounts(accounts);
  getStore().removeItem(DATA_PREFIX + userId);
  if (getSessionUserId() === userId) setSessionUserId(null);
}

export function loadUserData(userId) {
  if (!userId) return emptyUserData();
  try {
    const raw = getStore().getItem(DATA_PREFIX + userId);
    if (!raw) return emptyUserData();
    const parsed = JSON.parse(raw);
    return {
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      loans: Array.isArray(parsed.loans) ? parsed.loans : [],
      insurances: Array.isArray(parsed.insurances) ? parsed.insurances : [],
      savings: Array.isArray(parsed.savings) ? parsed.savings : [],
      customSavingTypes: Array.isArray(parsed.customSavingTypes) ? parsed.customSavingTypes : [],
      budgets: parsed.budgets && typeof parsed.budgets === 'object'
        ? { monthlyTotal: Number(parsed.budgets.monthlyTotal) || 0, byCategory: parsed.budgets.byCategory || {} }
        : { monthlyTotal: 0, byCategory: {} }
    };
  } catch {
    return emptyUserData();
  }
}

export function saveUserData(userId, data) {
  if (!userId) return;
  getStore().setItem(DATA_PREFIX + userId, JSON.stringify(data));
}

export function buildBackupJson(account, data) {
  return JSON.stringify({
    app: 'Nithi',
    version: 1,
    exportedAt: new Date().toISOString(),
    profile: {
      displayName: account.displayName,
      username: account.username,
      accountType: account.accountType,
      currency: account.currency,
      phone: account.phone,
      gstOrNote: account.gstOrNote
    },
    data
  }, null, 2);
}

export function parseBackupJson(rawText) {
  const parsed = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object' || !parsed.data) {
    throw new Error('Invalid backup file format.');
  }
  const d = parsed.data;
  return {
    transactions: Array.isArray(d.transactions) ? d.transactions : [],
    loans: Array.isArray(d.loans) ? d.loans : [],
    insurances: Array.isArray(d.insurances) ? d.insurances : [],
    savings: Array.isArray(d.savings) ? d.savings : [],
    customSavingTypes: Array.isArray(d.customSavingTypes) ? d.customSavingTypes : [],
    budgets: d.budgets && typeof d.budgets === 'object'
      ? { monthlyTotal: Number(d.budgets.monthlyTotal) || 0, byCategory: d.budgets.byCategory || {} }
      : { monthlyTotal: 0, byCategory: {} }
  };
}
