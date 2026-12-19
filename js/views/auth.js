import {
  getPublicAccounts,
  createAccount,
  loginAccount,
  findAccountByUsername,
  updateAccountProfile,
  resetPasswordWithRecoveryKey,
  resetPasswordWithSecurityAnswer
} from '../store.js';
import { createDemoData } from '../demo-data.js';
import { SECURITY_QUESTIONS, CURRENCIES } from '../i18n.js';
import { esc } from '../utils.js';
import { icon, toast } from '../ui.js';

export function renderAuthView(container, { onSuccess }) {
  let mode = 'login'; // 'login' | 'signup' | 'reset' | 'recovery_show'
  let accountType = 'personal';
  let errorMsg = '';
  let resetStep = 1; // 1 = enter username, 2 = verify & new pass
  let resetMethod = 'question'; // 'question' | 'key'
  let resetTargetAccount = null;
  let pendingRecovery = null;
  let prefillUsername = '';

  function draw() {
    const saved = getPublicAccounts();

    if (mode === 'recovery_show' && pendingRecovery) {
      container.innerHTML = `
        <div class="auth-wrap">
          <div class="auth-header">
            <div class="brand-mark lg">நி</div>
            <h1 class="auth-title">Account Created!</h1>
            <p class="auth-sub">Save this Recovery Key safely. If you forget your password, this key can reset it offline.</p>
          </div>
          <div class="card form-stack">
            <div class="recovery-box">
              <div class="small text-muted fw-700">RECOVERY KEY FOR @${esc(pendingRecovery.account.username)}</div>
              <div class="recovery-code" id="rec-key-val">${esc(pendingRecovery.recoveryKey)}</div>
              <button type="button" class="btn btn-sm btn-outline" id="copy-rec-btn">Copy Key</button>
            </div>
            <div class="info-box">
              Profile: <strong>${esc(pendingRecovery.account.displayName)}</strong> (${pendingRecovery.account.accountType === 'company' ? 'Company' : 'Personal'})<br/>
              All your data is stored privately on this device. Use <strong>Backup JSON</strong> in Settings anytime.
            </div>
            <button type="button" class="btn btn-primary btn-block" id="enter-app-btn">Start Using Nithi</button>
          </div>
          <div class="app-footer">Developed by <strong>Jaz</strong></div>
        </div>
      `;
      container.querySelector('#copy-rec-btn')?.addEventListener('click', () => {
        navigator.clipboard?.writeText(pendingRecovery.recoveryKey).catch(() => {});
        toast('Recovery key copied!', 'success');
      });
      container.querySelector('#enter-app-btn')?.addEventListener('click', () => {
        const acc = pendingRecovery.account;
        pendingRecovery = null;
        onSuccess(acc);
      });
      return;
    }

    container.innerHTML = `
      <div class="auth-wrap">
        <div class="auth-header">
          <div class="brand-mark lg">நி</div>
          <h1 class="auth-title">Nithi</h1>
          <p class="auth-sub">Simple personal &amp; company finance app — Income, Expense, Loans/EMI, Insurance &amp; Savings.</p>
        </div>

        <div class="card form-stack">
          <div class="segmented" role="tablist">
            <button type="button" class="seg-btn ${mode === 'login' ? 'active' : ''}" data-mode="login">Login</button>
            <button type="button" class="seg-btn ${mode === 'signup' ? 'active' : ''}" data-mode="signup">Create Account</button>
          </div>

          ${errorMsg ? `<div class="error-box">${esc(errorMsg)}</div>` : ''}

          ${mode === 'login' ? `
            <form id="login-form" class="form-stack">
              <div class="field">
                <label>Username</label>
                <input class="input" name="username" autocomplete="username" placeholder="e.g. karthik or srimurugantraders" value="${esc(prefillUsername)}" required />
              </div>
              <div class="field">
                <label>Password</label>
                <input class="input" name="password" type="password" autocomplete="current-password" placeholder="Enter password" required />
              </div>
              <button type="submit" class="btn btn-primary btn-block">Login</button>
              <div class="flex-between">
                <button type="button" class="btn-link" id="go-reset">Forgot password?</button>
                <button type="button" class="btn-link" id="go-signup">New user?</button>
              </div>
            </form>
          ` : ''}

          ${mode === 'signup' ? `
            <form id="signup-form" class="form-stack">
              <div class="field">
                <label>Account Type</label>
                <div class="type-picker">
                  <button type="button" class="type-option ${accountType === 'personal' ? 'active' : ''}" data-type="personal">
                    ${icon('user')} Personal Name
                  </button>
                  <button type="button" class="type-option ${accountType === 'company' ? 'active' : ''}" data-type="company">
                    ${icon('building')} Company / Shop
                  </button>
                </div>
              </div>
              <div class="field">
                <label>${accountType === 'company' ? 'Company / Shop Name' : 'Your Full Name'}</label>
                <input class="input" name="displayName" placeholder="${accountType === 'company' ? 'e.g. Sri Murugan Traders' : 'e.g. Karthik Raja'}" required />
              </div>
              <div class="form-row-2">
                <div class="field">
                  <label>Username</label>
                  <input class="input" name="username" placeholder="no spaces" required />
                </div>
                <div class="field">
                  <label>Currency</label>
                  <select class="select" name="currency">
                    ${CURRENCIES.map((c) => `<option value="${c.code}">${c.label}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="form-row-2">
                <div class="field">
                  <label>Password</label>
                  <input class="input" name="password" type="password" minlength="4" placeholder="Min 4 chars" required />
                </div>
                <div class="field">
                  <label>Confirm Password</label>
                  <input class="input" name="confirmPassword" type="password" minlength="4" placeholder="Re-enter" required />
                </div>
              </div>
              <div class="field">
                <label>Security Question (for Password Reset)</label>
                <select class="select" name="securityQuestion">
                  ${SECURITY_QUESTIONS.map((q) => `<option value="${esc(q)}">${esc(q)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label>Security Answer</label>
                <input class="input" name="securityAnswer" placeholder="Remember this to reset password" required />
              </div>
              <div class="form-row-2">
                <div class="field">
                  <label>Phone (optional)</label>
                  <input class="input" name="phone" inputmode="tel" placeholder="9876543210" />
                </div>
                <div class="field">
                  <label>${accountType === 'company' ? 'GST / Reg No (optional)' : 'City / Note (optional)'}</label>
                  <input class="input" name="gstOrNote" placeholder="${accountType === 'company' ? 'Optional' : 'e.g. Chennai'}" />
                </div>
              </div>
              <button type="submit" class="btn btn-primary btn-block">Create Account &amp; Start</button>
            </form>
          ` : ''}

          ${mode === 'reset' ? `
            <div class="form-stack">
              <div class="fw-700" style="font-size:15px;">Reset Forgotten Password</div>
              ${resetStep === 1 ? `
                <form id="reset-step1" class="form-stack">
                  <div class="field">
                    <label>Enter your Username</label>
                    <input class="input" name="username" placeholder="e.g. karthik" value="${esc(prefillUsername)}" required />
                  </div>
                  <button type="submit" class="btn btn-primary btn-block">Find Account</button>
                  <button type="button" class="btn btn-outline btn-block" id="back-login">Back to Login</button>
                </form>
              ` : `
                <div class="info-box">
                  Account: <strong>${esc(resetTargetAccount.displayName)}</strong> (@${esc(resetTargetAccount.username)})
                </div>
                <div class="segmented">
                  <button type="button" class="seg-btn ${resetMethod === 'question' ? 'active' : ''}" data-rm="question">Security Question</button>
                  <button type="button" class="seg-btn ${resetMethod === 'key' ? 'active' : ''}" data-rm="key">Recovery Key</button>
                </div>
                <form id="reset-step2" class="form-stack">
                  ${resetMethod === 'question' ? `
                    <div class="field">
                      <label>${esc(resetTargetAccount.securityQuestion || 'No security question set — use Recovery Key')}</label>
                      <input class="input" name="answer" placeholder="Your answer" ${resetTargetAccount.answerHash ? 'required' : 'disabled'} />
                    </div>
                  ` : `
                    <div class="field">
                      <label>12-Character Recovery Key</label>
                      <input class="input" name="recoveryKey" placeholder="XXXX-XXXX-XXXX" required style="text-transform:uppercase;letter-spacing:0.08em;" />
                    </div>
                  `}
                  <div class="field">
                    <label>New Password</label>
                    <input class="input" name="newPassword" type="password" minlength="4" placeholder="Enter new password" required />
                  </div>
                  <div class="field">
                    <label>Confirm New Password</label>
                    <input class="input" name="confirmPassword" type="password" minlength="4" placeholder="Re-enter new password" required />
                  </div>
                  <button type="submit" class="btn btn-primary btn-block">Reset Password &amp; Login</button>
                  <button type="button" class="btn btn-outline btn-block" id="reset-back-1">Use Another Username</button>
                </form>
              `}
            </div>
          ` : ''}
        </div>

        ${saved.length > 0 && mode === 'login' ? `
          <div class="card card-tight form-stack" style="gap:8px;">
            <div class="small fw-700 text-muted">SAVED ACCOUNTS ON THIS DEVICE</div>
            <div class="saved-accounts">
              ${saved.map((acc) => `
                <button type="button" class="saved-acc-btn" data-pick-user="${esc(acc.username)}">
                  <div>
                    <div class="fw-700" style="font-size:13.5px;">${esc(acc.displayName)}</div>
                    <div class="small text-muted">@${esc(acc.username)} • ${acc.accountType === 'company' ? 'Company' : 'Personal'}</div>
                  </div>
                  <span class="badge badge-muted">Tap to fill</span>
                </button>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <button type="button" class="btn btn-soft btn-block" id="demo-btn">
          Try Demo Account (Jaz — Personal Sample Data)
        </button>

        <div class="small text-muted" style="text-align:center;">
          Note: Accounts &amp; data stay privately in this phone/browser with salted password hashing. You can export Backup JSON anytime.
        </div>
        <div class="app-footer">Developed by <strong>Jaz</strong></div>
      </div>
    `;

    // Mode tabs
    container.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mode = btn.dataset.mode;
        errorMsg = '';
        resetStep = 1;
        draw();
      });
    });

    container.querySelectorAll('[data-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        accountType = btn.dataset.type;
        draw();
      });
    });

    container.querySelectorAll('[data-pick-user]').forEach((btn) => {
      btn.addEventListener('click', () => {
        prefillUsername = btn.dataset.pickUser;
        draw();
        container.querySelector('input[name="password"]')?.focus();
      });
    });

    container.querySelector('#go-reset')?.addEventListener('click', () => {
      mode = 'reset';
      resetStep = 1;
      errorMsg = '';
      draw();
    });
    container.querySelector('#go-signup')?.addEventListener('click', () => {
      mode = 'signup';
      errorMsg = '';
      draw();
    });
    container.querySelector('#back-login')?.addEventListener('click', () => {
      mode = 'login';
      errorMsg = '';
      draw();
    });
    container.querySelector('#reset-back-1')?.addEventListener('click', () => {
      resetStep = 1;
      errorMsg = '';
      draw();
    });

    container.querySelectorAll('[data-rm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        resetMethod = btn.dataset.rm;
        errorMsg = '';
        draw();
      });
    });

    // Login form
    container.querySelector('#login-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        errorMsg = '';
        const acc = await loginAccount(fd.get('username'), fd.get('password'));
        toast(`Welcome back, ${acc.displayName}!`, 'success');
        onSuccess(acc);
      } catch (err) {
        errorMsg = err.message;
        draw();
      }
    });

    // Signup form
    container.querySelector('#signup-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      if (fd.get('password') !== fd.get('confirmPassword')) {
        errorMsg = 'Passwords do not match.';
        draw();
        return;
      }
      try {
        errorMsg = '';
        const res = await createAccount({
          displayName: fd.get('displayName'),
          username: fd.get('username'),
          password: fd.get('password'),
          accountType,
          currency: fd.get('currency'),
          phone: fd.get('phone'),
          gstOrNote: fd.get('gstOrNote'),
          securityQuestion: fd.get('securityQuestion'),
          securityAnswer: fd.get('securityAnswer')
        });
        pendingRecovery = res;
        mode = 'recovery_show';
        draw();
      } catch (err) {
        errorMsg = err.message;
        draw();
      }
    });

    // Reset step 1
    container.querySelector('#reset-step1')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const u = String(fd.get('username') || '').trim();
      const found = findAccountByUsername(u);
      if (!found) {
        errorMsg = 'No account found with that username.';
        prefillUsername = u;
        draw();
        return;
      }
      resetTargetAccount = found;
      resetMethod = found.answerHash ? 'question' : 'key';
      resetStep = 2;
      errorMsg = '';
      draw();
    });

    // Reset step 2
    container.querySelector('#reset-step2')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const np = String(fd.get('newPassword') || '');
      const cp = String(fd.get('confirmPassword') || '');
      if (np !== cp) {
        errorMsg = 'New passwords do not match.';
        draw();
        return;
      }
      try {
        let acc;
        if (resetMethod === 'question') {
          acc = await resetPasswordWithSecurityAnswer(resetTargetAccount.username, fd.get('answer'), np);
        } else {
          acc = await resetPasswordWithRecoveryKey(resetTargetAccount.username, fd.get('recoveryKey'), np);
        }
        toast('Password reset successfully!', 'success');
        onSuccess(acc);
      } catch (err) {
        errorMsg = err.message;
        draw();
      }
    });

    // Demo account button
    container.querySelector('#demo-btn')?.addEventListener('click', async () => {
      try {
        const existing = findAccountByUsername('demo');
        if (existing) {
          let acc = await loginAccount('demo', 'demo123');
          if (acc.displayName === 'Karthik Demo') {
            acc = updateAccountProfile(acc.id, { displayName: 'Jaz Demo' });
          }
          toast('Opened Demo Account (demo / demo123)', 'success');
          onSuccess(acc);
          return;
        }
        const { account } = await createAccount({
          displayName: 'Jaz Demo',
          username: 'demo',
          password: 'demo123',
          accountType: 'personal',
          currency: 'INR',
          phone: '9876543210',
          gstOrNote: 'Sample Account',
          securityQuestion: SECURITY_QUESTIONS[0],
          securityAnswer: 'chennai',
          initialData: createDemoData()
        });
        toast('Demo loaded! Login later: demo / demo123', 'success');
        onSuccess(account);
      } catch (err) {
        errorMsg = err.message;
        draw();
      }
    });
  }

  draw();
}
