// Clean Feather-style inline SVG icons + modal sheet & toast helpers

const ICONS = {
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5"/></svg>`,
  cash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="12" cy="12" r="2.8"/><path d="M6 12h.01M18 12h.01"/></svg>`,
  loan: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M4 18h16M5 10v8M9 10v8M15 10v8M19 10v8M12 3l9 5H3l9-5z"/></svg>`,
  assets: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L4 7v5c0 5 3.4 9.5 8 10 4.6-.5 8-5 8-10V7l-8-5z"/><path d="M9 12l2 2 4-4"/></svg>`,
  more: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
  arrowUp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>`,
  arrowDown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  gold: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M6 17l2-6h8l2 6H6z"/><path d="M3 20l2-3h14l2 3H3z"/><path d="M12 3v3M7 5l1.5 2M17 5l-1.5 2"/></svg>`,
  savings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/><path d="M16 14h2"/></svg>`,
  chevronLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`,
  chevronRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>`,
  upload: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
  user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>`,
  building: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"/></svg>`,
  key: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="14" r="4"/><path d="M11.5 11.5L20 3M17 6l3 3M15 8l2 2"/></svg>`,
  chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 14l4-4 4 3 5-6"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
  globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg>`,
  logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/></svg>`,
  printer: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
  target: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>`
};

export function icon(name) {
  return ICONS[name] || '';
}

export function toast(message, kind = 'info') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 2600);
}

let activeModalClose = null;

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
  if (activeModalClose) {
    const fn = activeModalClose;
    activeModalClose = null;
    fn();
  }
}

export function openModal({ title, html, onMount, onClose }) {
  closeModal();
  const root = document.getElementById('modal-root');
  if (!root) return;
  activeModalClose = onClose || null;

  root.innerHTML = `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="${title}">
        <div class="modal-handle"></div>
        <div class="modal-head">
          <h2 class="modal-title">${title}</h2>
          <button class="icon-btn" type="button" id="modal-close-btn" aria-label="Close">${icon('close')}</button>
        </div>
        <div class="modal-body" id="modal-body">${html}</div>
      </div>
    </div>
  `;

  const backdrop = document.getElementById('modal-backdrop');
  const closeBtn = document.getElementById('modal-close-btn');
  closeBtn.addEventListener('click', closeModal);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });

  if (onMount) onMount(document.getElementById('modal-body'));
}

export function dueBadgeHtml(days, lang = 'en') {
  if (days === null || days === undefined) return '';
  if (days < 0) return `<span class="badge badge-bad">${lang === 'ta' ? `${Math.abs(days)}d late` : `${Math.abs(days)}d overdue`}</span>`;
  if (days === 0) return `<span class="badge badge-bad">${lang === 'ta' ? 'Innaiku' : 'Due today'}</span>`;
  if (days <= 7) return `<span class="badge badge-warn">${days}d left</span>`;
  return `<span class="badge badge-muted">In ${days}d</span>`;
}

const EMOJI_PRESETS = {
  income: { hero: '😄', burst: ['💰', '🎉', '✨', '🪙', '😊'], dir: 'up', caption: 'Income Added!' },
  expense: { hero: '😢', burst: ['💸', '😔', '💧', '💸'], dir: 'down', caption: 'Expense Noted' },
  loan_add: { hero: '🏦', burst: ['📋', '🗓️', '🤔'], dir: 'up', caption: 'Loan Added' },
  loan_pay: { hero: '💪', burst: ['✅', '😌', '👏', '✨'], dir: 'up', caption: 'EMI Paid!' },
  loan_closed: { hero: '🥳', burst: ['🎊', '🎉', '🏆', '✨', '😄'], dir: 'up', caption: 'Loan Closed!' },
  saving_add: { hero: '🌱', burst: ['🎯', '✨', '💰'], dir: 'up', caption: 'Saving Plan Started!' },
  saving_pay: { hero: '👏', burst: ['🪙', '✨', '😊', '💰'], dir: 'up', caption: 'Savings Added!' },
  saving_matured: { hero: '🏆', burst: ['🎉', '🎊', '✨', '😄', '🌟'], dir: 'up', caption: 'Goal Completed!' },
  insurance_add: { hero: '🛡️', burst: ['✅', '😊', '✨'], dir: 'up', caption: 'Protected!' },
  insurance_pay: { hero: '😌', burst: ['🛡️', '✅', '👍', '✨'], dir: 'up', caption: 'Premium Paid!' },
  budget: { hero: '🎯', burst: ['👍', '✨'], dir: 'up', caption: 'Budget Set!' }
};

export function playEmojiEffect(kind, customCaption = '') {
  if (typeof document === 'undefined') return;
  const preset = EMOJI_PRESETS[kind];
  if (!preset) return;

  // Remove any previous overlapping effect
  document.querySelectorAll('.emoji-stage').forEach((el) => el.remove());

  const stage = document.createElement('div');
  stage.className = 'emoji-stage';
  stage.setAttribute('aria-hidden', 'true');

  const particlesHtml = preset.burst
    .map((em, i) => {
      const spread = preset.burst.length > 1 ? (i / (preset.burst.length - 1)) * 56 - 28 : 0;
      const x = 50 + spread + (Math.random() * 8 - 4);
      const y = preset.dir === 'down' ? 46 + Math.random() * 10 : 54 + Math.random() * 10;
      const dx = Math.round((Math.random() - 0.5) * 90);
      const rot = Math.round((Math.random() - 0.5) * 44);
      const size = 24 + Math.round(Math.random() * 10);
      const delay = (i * 0.055).toFixed(2);
      const dur = (1.15 + Math.random() * 0.35).toFixed(2);
      return `<span class="emoji-particle ${preset.dir === 'down' ? 'down' : ''}" style="--x:${x}%;--y:${y}%;--dx:${dx}px;--rot:${rot}deg;--size:${size}px;--delay:${delay}s;--dur:${dur}s;">${em}</span>`;
    })
    .join('');

  const captionText = customCaption || preset.caption;
  stage.innerHTML = `
    ${particlesHtml}
    <div class="emoji-hero-wrap">
      <div class="emoji-hero">${preset.hero}</div>
      ${captionText ? `<div class="emoji-caption">${captionText}</div>` : ''}
    </div>
  `;

  document.body.appendChild(stage);
  setTimeout(() => stage.remove(), 1700);
}
