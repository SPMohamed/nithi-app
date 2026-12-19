import {
  esc,
  formatDate,
  formatMoney,
  currentMonthKey,
  calcLoanStats,
  calcSavingStats,
  annualizePremium,
  collectUpcomingDues,
  downloadTextFile
} from '../utils.js';
import {
  updateAccountProfile,
  changePassword,
  regenerateRecoveryKey,
  updateSecurityQuestion,
  buildBackupJson,
  parseBackupJson,
  deleteAccount,
  setSessionUserId
} from '../store.js';
import { CURRENCIES, SECURITY_QUESTIONS, t } from '../i18n.js';
import { icon, openModal, closeModal, toast, dueBadgeHtml } from '../ui.js';

export function renderMoreView(container, ctx) {
  const { account, data, updateData, onAccountChange, onLogout, navigate } = ctx;
  const cur = account.currency || 'INR';
  const lang = account.lang || 'en';
  const state = ctx.moreState || (ctx.moreState = { sub: 'menu' }); // 'menu' | 'reminders' | 'reports' | 'settings'

  function draw() {
    const dues = collectUpcomingDues(data, 60);

    if (state.sub === 'reminders') {
      container.innerHTML = `
        <div class="flex-between">
          <button class="btn btn-sm btn-outline" id="back-more">${icon('chevronLeft')} Back</button>
          <strong style="font-size:15px;">${t('upcoming_dues', lang)} (60 days)</strong>
          <span></span>
        </div>
        ${dues.length === 0 ? `
          <div class="empty-state">
            <strong>All clear!</strong>
            <p>No loan EMIs, insurance renewals, or savings payments due in the next 60 days.</p>
          </div>
        ` : `
          <div class="list">
            ${dues.map((d) => {
              const tone = d.kind === 'loan' ? 'tone-loan' : d.kind === 'insurance' ? 'tone-insurance' : 'tone-gold';
              const ic = d.kind === 'loan' ? 'loan' : d.kind === 'insurance' ? 'shield' : 'savings';
              const navTarget = d.kind === 'loan' ? 'loans' : d.kind === 'insurance' ? 'assets:insurance' : 'assets:savings';
              return `
                <button class="list-item" style="width:100%;text-align:left;" data-nav="${navTarget}">
                  <span class="card-icon ${tone}">${icon(ic)}</span>
                  <div class="item-body">
                    <div class="item-title">${esc(d.title)}</div>
                    <div class="item-sub">${esc(d.subtitle)} • ${formatDate(d.date)}</div>
                  </div>
                  <div class="item-right">
                    <div class="item-amt num">${formatMoney(d.amount, cur)}</div>
                    <div style="margin-top:3px;">${dueBadgeHtml(d.days, lang)}</div>
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        `}
      `;
      container.querySelector('#back-more').addEventListener('click', () => { state.sub = 'menu'; draw(); });
      container.querySelectorAll('[data-nav]').forEach((b) => {
        b.addEventListener('click', () => {
          const [tab, sub] = b.dataset.nav.split(':');
          navigate(tab, sub);
        });
      });
      return;
    }

    if (state.sub === 'reports') {
      const thisMonth = currentMonthKey();
      let allInc = 0;
      let allExp = 0;
      let mInc = 0;
      let mExp = 0;
      const catTotals = {};

      for (const tx of data.transactions) {
        const a = Number(tx.amount) || 0;
        if (tx.type === 'income') {
          allInc += a;
          if ((tx.date || '').slice(0, 7) === thisMonth) mInc += a;
        } else {
          allExp += a;
          if ((tx.date || '').slice(0, 7) === thisMonth) {
            mExp += a;
            catTotals[tx.category] = (catTotals[tx.category] || 0) + a;
          }
        }
      }
      const totalLoanBal = (data.loans || []).reduce((s, l) => s + calcLoanStats(l).remainingAmount, 0);
      const totalSaved = (data.savings || []).reduce((s, sv) => s + calcSavingStats(sv).totalSaved, 0);
      const totalSchemes = (data.savings || []).length;
      const annualIns = (data.insurances || []).reduce((s, ins) => s + (ins.status === 'closed' ? 0 : annualizePremium(ins.premiumAmount, ins.frequency)), 0);
      const cashBal = allInc - allExp;
      const netWorth = cashBal + totalSaved - totalLoanBal;

      const sortedCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);

      container.innerHTML = `
        <div class="flex-between no-print">
          <button class="btn btn-sm btn-outline" id="back-more">${icon('chevronLeft')} Back</button>
          <strong style="font-size:15px;">${t('reports', lang)}</strong>
          <button class="btn btn-sm btn-primary" id="print-btn">${icon('printer')} PDF</button>
        </div>

        <div class="card">
          <div class="fw-700" style="font-size:15px;">${esc(account.displayName)} — Financial Summary</div>
          <div class="small text-muted">${account.accountType === 'company' ? 'Company / Business' : 'Personal'} • Generated ${formatDate(new Date().toISOString().slice(0, 10))}</div>
          <div class="hr mt-10"></div>
          <div class="tracker-meta-grid cols-2 mt-10">
            <div><div class="meta-k">Net Worth</div><div class="meta-v num ${netWorth >= 0 ? 'text-income' : 'text-expense'}">${formatMoney(netWorth, cur)}</div></div>
            <div><div class="meta-k">Cash Balance</div><div class="meta-v num">${formatMoney(cashBal, cur)}</div></div>
            <div><div class="meta-k">Total Savings</div><div class="meta-v num text-gold">${formatMoney(totalSaved, cur)}</div></div>
            <div><div class="meta-k">Savings Schemes</div><div class="meta-v num text-gold">${totalSchemes}</div></div>
            <div><div class="meta-k">Loan Balance</div><div class="meta-v num text-loan">${formatMoney(totalLoanBal, cur)}</div></div>
            <div><div class="meta-k">Yearly Insurance</div><div class="meta-v num text-ins">${formatMoney(annualIns, cur)}</div></div>
          </div>
        </div>

        <div class="card">
          <div class="section-title" style="margin-bottom:8px;">This Month Expense Breakdown (${thisMonth})</div>
          <div class="small text-muted" style="margin-bottom:10px;">Income: <strong class="text-income">${formatMoney(mInc, cur)}</strong> • Expense: <strong class="text-expense">${formatMoney(mExp, cur)}</strong></div>
          ${sortedCats.length === 0 ? `<div class="small text-muted">No expenses recorded this month.</div>` : `
            <div class="form-stack" style="gap:9px;">
              ${sortedCats.map(([cat, amt]) => {
                const pct = mExp > 0 ? Math.round((amt / mExp) * 100) : 0;
                return `
                  <div>
                    <div class="flex-between small">
                      <span class="fw-700">${esc(cat)}</span>
                      <span class="num">${formatMoney(amt, cur)} (${pct}%)</span>
                    </div>
                    <div class="progress-track mt-6">
                      <div class="progress-fill" style="width:${pct}%;"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>

        <div class="card no-print form-stack">
          <div class="section-title">Backup &amp; Restore</div>
          <button class="btn btn-primary btn-block" id="rep-backup-btn">${icon('download')} Download Full Backup (JSON)</button>
          <label class="btn btn-outline btn-block" style="cursor:pointer;">
            ${icon('upload')} Restore from Backup JSON
            <input type="file" id="rep-restore-file" accept=".json,application/json" style="display:none;" />
          </label>
        </div>
      `;

      container.querySelector('#back-more').addEventListener('click', () => { state.sub = 'menu'; draw(); });
      container.querySelector('#print-btn').addEventListener('click', () => window.print());
      container.querySelector('#rep-backup-btn').addEventListener('click', () => {
        const json = buildBackupJson(account, data);
        downloadTextFile(`nithi-backup-${account.username}-${new Date().toISOString().slice(0, 10)}.json`, json, 'application/json');
        toast('Backup downloaded!', 'success');
      });
      container.querySelector('#rep-restore-file').addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const restored = parseBackupJson(String(reader.result));
            updateData((d) => Object.assign(d, restored));
            toast('Backup restored successfully!', 'success');
            draw();
          } catch (err) {
            toast(err.message, 'error');
          }
        };
        reader.readAsText(file);
      });
      return;
    }

    if (state.sub === 'settings') {
      container.innerHTML = `
        <div class="flex-between">
          <button class="btn btn-sm btn-outline" id="back-more">${icon('chevronLeft')} Back</button>
          <strong style="font-size:15px;">${t('settings', lang)}</strong>
          <span></span>
        </div>

        <div class="card">
          <form id="profile-form" class="form-stack">
            <div class="section-title">Profile Details</div>
            <div class="field">
              <label>Name / Company Name</label>
              <input class="input" name="displayName" required value="${esc(account.displayName)}" />
            </div>
            <div class="form-row-2">
              <div class="field">
                <label>Profile Type</label>
                <select class="select" name="accountType">
                  <option value="personal" ${account.accountType === 'personal' ? 'selected' : ''}>Personal</option>
                  <option value="company" ${account.accountType === 'company' ? 'selected' : ''}>Company / Shop</option>
                </select>
              </div>
              <div class="field">
                <label>Currency</label>
                <select class="select" name="currency">
                  ${CURRENCIES.map((c) => `<option value="${c.code}" ${account.currency === c.code ? 'selected' : ''}>${c.label}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="form-row-2">
              <div class="field">
                <label>Phone</label>
                <input class="input" name="phone" value="${esc(account.phone || '')}" />
              </div>
              <div class="field">
                <label>GST / City / Note</label>
                <input class="input" name="gstOrNote" value="${esc(account.gstOrNote || '')}" />
              </div>
            </div>
            <div class="field">
              <label>App Language</label>
              <select class="select" name="lang">
                <option value="en" ${lang === 'en' ? 'selected' : ''}>English</option>
                <option value="ta" ${lang === 'ta' ? 'selected' : ''}>Tanglish (Tamil style)</option>
              </select>
            </div>
            <button type="submit" class="btn btn-primary btn-block">Save Profile</button>
          </form>
        </div>

        <div class="settings-group">
          <button class="settings-row" id="chg-pass-btn">
            <div class="settings-row-left">
              <span class="card-icon tone-loan">${icon('key')}</span>
              <div>
                <div class="settings-row-title">Change Password</div>
                <div class="settings-row-sub">Update login password for @${esc(account.username)}</div>
              </div>
            </div>
            ${icon('chevronRight')}
          </button>
          <button class="settings-row" id="regen-key-btn">
            <div class="settings-row-left">
              <span class="card-icon tone-gold">${icon('shield')}</span>
              <div>
                <div class="settings-row-title">Generate New Recovery Key</div>
                <div class="settings-row-sub">Use if you lost your old reset key</div>
              </div>
            </div>
            ${icon('chevronRight')}
          </button>
          <button class="settings-row" id="upd-sq-btn">
            <div class="settings-row-left">
              <span class="card-icon tone-primary">${icon('user')}</span>
              <div>
                <div class="settings-row-title">Update Security Question</div>
                <div class="settings-row-sub">For offline password reset</div>
              </div>
            </div>
            ${icon('chevronRight')}
          </button>
        </div>

        <button class="btn btn-danger-soft btn-block" id="del-acc-btn">${icon('trash')} Delete This Account</button>
      `;

      container.querySelector('#back-more').addEventListener('click', () => { state.sub = 'menu'; draw(); });
      container.querySelector('#profile-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        try {
          const updated = updateAccountProfile(account.id, {
            displayName: String(fd.get('displayName') || '').trim(),
            accountType: fd.get('accountType'),
            currency: fd.get('currency'),
            phone: String(fd.get('phone') || '').trim(),
            gstOrNote: String(fd.get('gstOrNote') || '').trim(),
            lang: fd.get('lang')
          });
          onAccountChange(updated);
          toast('Profile updated!', 'success');
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      container.querySelector('#chg-pass-btn').addEventListener('click', () => {
        openModal({
          title: 'Change Password',
          html: `
            <form id="cp-form" class="form-stack">
              <div class="field"><label>Current Password</label><input class="input" name="oldPass" type="password" required /></div>
              <div class="field"><label>New Password</label><input class="input" name="newPass" type="password" minlength="4" required /></div>
              <div class="field"><label>Confirm New Password</label><input class="input" name="confPass" type="password" minlength="4" required /></div>
              <button type="submit" class="btn btn-primary btn-block">Update Password</button>
            </form>
          `,
          onMount(body) {
            body.querySelector('#cp-form').addEventListener('submit', async (e) => {
              e.preventDefault();
              const fd = new FormData(e.target);
              if (fd.get('newPass') !== fd.get('confPass')) return toast('Passwords do not match', 'error');
              try {
                const updated = await changePassword(account.id, fd.get('oldPass'), fd.get('newPass'));
                onAccountChange(updated);
                closeModal();
                toast('Password updated!', 'success');
              } catch (err) {
                toast(err.message, 'error');
              }
            });
          }
        });
      });

      container.querySelector('#regen-key-btn').addEventListener('click', async () => {
        try {
          const newKey = await regenerateRecoveryKey(account.id);
          openModal({
            title: 'New Recovery Key',
            html: `
              <div class="form-stack">
                <div class="recovery-box">
                  <div class="small text-muted fw-700">SAVE THIS NEW KEY</div>
                  <div class="recovery-code">${esc(newKey)}</div>
                  <button class="btn btn-sm btn-outline" id="copy-nk">Copy Key</button>
                </div>
                <div class="small text-muted">Your old recovery key will no longer work.</div>
                <button class="btn btn-primary btn-block" id="done-nk">Done</button>
              </div>
            `,
            onMount(body) {
              body.querySelector('#copy-nk').addEventListener('click', () => {
                navigator.clipboard?.writeText(newKey).catch(() => {});
                toast('Copied!', 'success');
              });
              body.querySelector('#done-nk').addEventListener('click', closeModal);
            }
          });
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      container.querySelector('#upd-sq-btn').addEventListener('click', () => {
        openModal({
          title: 'Security Question',
          html: `
            <form id="sq-form" class="form-stack">
              <div class="field">
                <label>Choose Question</label>
                <select class="select" name="q">
                  ${SECURITY_QUESTIONS.map((q) => `<option value="${esc(q)}" ${account.securityQuestion === q ? 'selected' : ''}>${esc(q)}</option>`).join('')}
                </select>
              </div>
              <div class="field"><label>Your Secret Answer</label><input class="input" name="a" required /></div>
              <button type="submit" class="btn btn-primary btn-block">Save Question</button>
            </form>
          `,
          onMount(body) {
            body.querySelector('#sq-form').addEventListener('submit', async (e) => {
              e.preventDefault();
              const fd = new FormData(e.target);
              try {
                const updated = await updateSecurityQuestion(account.id, fd.get('q'), fd.get('a'));
                onAccountChange(updated);
                closeModal();
                toast('Security question updated!', 'success');
              } catch (err) {
                toast(err.message, 'error');
              }
            });
          }
        });
      });

      container.querySelector('#del-acc-btn').addEventListener('click', () => {
        if (!confirm(`Delete "${account.displayName}" and ALL its data from this device?`)) return;
        deleteAccount(account.id);
        toast('Account deleted', 'info');
        onLogout();
      });
      return;
    }

    // Default Menu
    container.innerHTML = `
      <div class="card" style="display:flex;align-items:center;gap:12px;">
        <div class="brand-mark">${esc((account.displayName || 'N').charAt(0).toUpperCase())}</div>
        <div style="min-width:0;flex:1;">
          <div class="fw-700" style="font-size:16px;">${esc(account.displayName)}</div>
          <div class="small text-muted">@${esc(account.username)} • ${account.accountType === 'company' ? 'Company / Shop' : 'Personal'} • ${cur}</div>
        </div>
        <button class="btn btn-sm btn-outline" id="open-settings-quick">Edit</button>
      </div>

      <div class="settings-group">
        <button class="settings-row" data-sub="reminders">
          <div class="settings-row-left">
            <span class="card-icon tone-warn">${icon('calendar')}</span>
            <div>
              <div class="settings-row-title">${t('upcoming_dues', lang)}</div>
              <div class="settings-row-sub">${dues.length} items due in next 60 days</div>
            </div>
          </div>
          ${icon('chevronRight')}
        </button>
        <button class="settings-row" data-sub="reports">
          <div class="settings-row-left">
            <span class="card-icon tone-primary">${icon('chart')}</span>
            <div>
              <div class="settings-row-title">${t('reports', lang)}</div>
              <div class="settings-row-sub">Net worth, category spend, PDF &amp; backup</div>
            </div>
          </div>
          ${icon('chevronRight')}
        </button>
        <button class="settings-row" data-sub="settings">
          <div class="settings-row-left">
            <span class="card-icon tone-loan">${icon('key')}</span>
            <div>
              <div class="settings-row-title">${t('settings', lang)}</div>
              <div class="settings-row-sub">Password, recovery key, currency &amp; language</div>
            </div>
          </div>
          ${icon('chevronRight')}
        </button>
        <button class="settings-row" id="toggle-lang-btn">
          <div class="settings-row-left">
            <span class="card-icon tone-gold">${icon('globe')}</span>
            <div>
              <div class="settings-row-title">Language: ${lang === 'ta' ? 'Tanglish' : 'English'}</div>
              <div class="settings-row-sub">Tap to switch between English &amp; Tanglish</div>
            </div>
          </div>
          <span class="badge badge-muted">${lang === 'ta' ? 'TA' : 'EN'}</span>
        </button>
      </div>

      <div class="settings-group">
        <button class="settings-row" id="quick-backup-btn">
          <div class="settings-row-left">
            <span class="card-icon tone-income">${icon('download')}</span>
            <div>
              <div class="settings-row-title">Backup Data (JSON)</div>
              <div class="settings-row-sub">Save copy to your phone / Google Drive</div>
            </div>
          </div>
          ${icon('chevronRight')}
        </button>
        <button class="settings-row" id="switch-acc-btn">
          <div class="settings-row-left">
            <span class="card-icon tone-insurance">${icon('user')}</span>
            <div>
              <div class="settings-row-title">${t('switch_account', lang)}</div>
              <div class="settings-row-sub">Login as another person or company</div>
            </div>
          </div>
          ${icon('chevronRight')}
        </button>
        <a class="settings-row" href="./privacy.html" target="_blank" rel="noopener" style="text-decoration:none;color:inherit;">
          <div class="settings-row-left">
            <span class="card-icon tone-primary">${icon('shield')}</span>
            <div>
              <div class="settings-row-title">Privacy Policy</div>
              <div class="settings-row-sub">How Nithi protects your local data</div>
            </div>
          </div>
          ${icon('chevronRight')}
        </a>
        <button class="settings-row" id="logout-btn">
          <div class="settings-row-left">
            <span class="card-icon tone-expense">${icon('logout')}</span>
            <div>
              <div class="settings-row-title text-expense">${t('logout', lang)}</div>
              <div class="settings-row-sub">Lock account safely</div>
            </div>
          </div>
        </button>
      </div>

      <div class="info-box small">
        <strong>Tip — Install as Mobile App:</strong> Open this link on Chrome (Android) or Safari (iPhone) and tap <em>"Add to Home Screen"</em>. It works offline like a native app!
      </div>
    `;

    container.querySelector('#open-settings-quick').addEventListener('click', () => { state.sub = 'settings'; draw(); });
    container.querySelectorAll('[data-sub]').forEach((b) => {
      b.addEventListener('click', () => { state.sub = b.dataset.sub; draw(); });
    });
    container.querySelector('#toggle-lang-btn').addEventListener('click', () => {
      const updated = updateAccountProfile(account.id, { lang: lang === 'ta' ? 'en' : 'ta' });
      onAccountChange(updated);
      toast(`Switched to ${updated.lang === 'ta' ? 'Tanglish' : 'English'}`, 'success');
    });
    container.querySelector('#quick-backup-btn').addEventListener('click', () => {
      const json = buildBackupJson(account, data);
      downloadTextFile(`nithi-backup-${account.username}-${new Date().toISOString().slice(0, 10)}.json`, json, 'application/json');
      toast('Backup JSON downloaded!', 'success');
    });
    container.querySelector('#switch-acc-btn').addEventListener('click', () => {
      setSessionUserId(null);
      onLogout();
    });
    container.querySelector('#logout-btn').addEventListener('click', () => {
      setSessionUserId(null);
      toast('Logged out', 'info');
      onLogout();
    });
  }

  draw();
}
