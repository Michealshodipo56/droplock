const canvas = document.getElementById('bg-canvas');
let ctx, W, H;
if (canvas) {
  ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  W = canvas.width;
  H = canvas.height;
}

// --- THEME PERSISTENCE (saved across all pages via localStorage) ---
const THEME_KEY = 'droplock.theme';

// Restore saved theme on every page load
(function applyStoredTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'light') {
    document.body.classList.add('light-mode');
  }
})();

const themeToggle = document.getElementById('theme-toggle');
if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('light-mode');
    if (document.body.classList.contains('light-mode')) {
      localStorage.setItem(THEME_KEY, 'light');
    } else {
      localStorage.setItem(THEME_KEY, 'dark');
    }
    updateLogo();
  });
}

function updateLogo() {
  const logoImg = document.getElementById('site-logo');
  if (!logoImg) return;
  
  if (document.body.classList.contains('light-mode')) {
    logoImg.src = 'images/droplock-black-logo.webp'; // Black logo
  } else {
    logoImg.src = 'images/DropLock_logo-.webp'; // White logo
  }
}

// Apply logo when page loads (after DOM is ready)
document.addEventListener('DOMContentLoaded', updateLogo);

// --- PAGE TRANSITION: fade-out before navigating ---
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('a[href]').forEach(link => {
    const href = link.getAttribute('href');
    // Only intercept same-origin, non-hash, non-external links
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('//') || href.startsWith('mailto')) return;
    link.addEventListener('click', (e) => {
      e.preventDefault();
      document.body.classList.add('page-exit');
      setTimeout(() => { window.location.href = href; }, 200);
    });
  });
});


class Star {
  constructor(index) { 
    this.index = index;
    this.reset(); 
  }
  reset() {
    this.x = Math.random() * W;
    this.y = Math.random() * H;
    this.size = Math.random() * 1.5;
    this.opacity = Math.random();
    this.twinkleSpeed = 0.005 + Math.random() * 0.015;
    this.direction = Math.random() > 0.5 ? 1 : -1;
  }
  update() {
    const isLight = document.body.classList.contains('light-mode');
    // Lowered minOpacity to 0.1 for more "obvious" dimming contrast
    const minOpacity = isLight ? 0.1 : 0.2; 
    // Sped up twinkling slightly to make the pulse more visible
    const speedMult = isLight ? 1.5 : 1;
    
    this.opacity += this.twinkleSpeed * this.direction * speedMult;
    if (this.opacity > 1) {
      this.opacity = 1;
      this.direction = -1;
    } else if (this.opacity < minOpacity) {
      this.opacity = minOpacity;
      this.direction = 1;
    }
  }
  draw() {
    const isLight = document.body.classList.contains('light-mode');
    
    // In dark mode, we only show the first 150 stars to keep it "okay" as requested
    if (!isLight && this.index > 150) return;

    ctx.fillStyle = isLight ? `rgba(0,0,0,${this.opacity})` : `rgba(255,255,255,${this.opacity})`;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

let stars = [];
function initStars() {
  stars = [];
  // Increased to 350 for a dense light mode field
  for (let i = 0; i < 350; i++) stars.push(new Star(i));
}

if (canvas) {
  initStars();
  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    W = canvas.width;
    H = canvas.height;
    initStars();
  });
}

function loop() {
  if (!ctx) return;
  ctx.clearRect(0, 0, W, H);
  stars.forEach(star => {
    star.update();
    star.draw();
  });
  requestAnimationFrame(loop);
}
if (canvas) requestAnimationFrame(loop);

if (canvas) {
  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    W = canvas.width;
    H = canvas.height;
  });
}

// --- Recovery Modal Multi-Step Logic ---
function initRecoveryModal() {
  const recoveryToggle = document.getElementById('recovery-toggle');
  const recoveryModal = document.getElementById('recovery-modal');
  const closeModal = document.getElementById('close-modal');

  if (!recoveryToggle || !recoveryModal || !closeModal) return;

  recoveryToggle.style.cursor = 'pointer';

  let recoveryLockerName = '';
  let recoveryToken = '';

  const steps = [1, 2, 3, 4, 5];

  function showStep(num) {
    steps.forEach(n => {
      const el = document.getElementById(`recovery-step-${n}`);
      if (el) {
        el.classList.remove('active');
        el.style.display = 'none';
      }
    });
    const target = document.getElementById(`recovery-step-${num}`);
    if (target) {
      target.style.display = 'block';
      // Trigger reflow then add active for animation
      void target.offsetHeight;
      target.classList.add('active');
    }
  }

  function resetModal() {
    recoveryLockerName = '';
    recoveryToken = '';
    const nameInput = document.getElementById('recovery-locker-name');
    const emailInput = document.getElementById('recovery-email-input');
    const newPwInput = document.getElementById('recovery-new-password');
    const confirmPwInput = document.getElementById('recovery-confirm-password');
    if (nameInput) nameInput.value = '';
    if (emailInput) emailInput.value = '';
    if (newPwInput) newPwInput.value = '';
    if (confirmPwInput) confirmPwInput.value = '';
    // Clear code digits
    document.querySelectorAll('.code-digit').forEach(d => { d.value = ''; });
    // Clear errors
    [1, 2, 3, 4].forEach(n => {
      const err = document.getElementById(`recovery-step${n}-error`);
      if (err) err.innerText = '';
    });
    // Reset button states
    ['recovery-next-1', 'recovery-next-2', 'recovery-next-3', 'recovery-next-4'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) { btn.disabled = false; }
    });
    const n1 = document.getElementById('recovery-next-1');
    if (n1) n1.innerText = 'NEXT';
    const n2 = document.getElementById('recovery-next-2');
    if (n2) n2.innerText = 'SEND CODE';
    const n3 = document.getElementById('recovery-next-3');
    if (n3) n3.innerText = 'VERIFY CODE';
    const n4 = document.getElementById('recovery-next-4');
    if (n4) n4.innerText = 'RESET PASSWORD';
    showStep(1);
  }

  function openModal() {
    resetModal();
    recoveryModal.classList.add('active');
    setTimeout(() => {
      const nameInput = document.getElementById('recovery-locker-name');
      if (nameInput) nameInput.focus();
    }, 100);
  }

  let lockoutLockerName = null; // set when recovery modal is triggered by a lockout

  function closeRecoveryModal() {
	lockoutLockerName = null;
    recoveryModal.classList.remove('active');
  }

  recoveryToggle.addEventListener('click', (e) => {
    e.preventDefault();
    openModal();
  });

  closeModal.addEventListener('click', closeRecoveryModal);

  recoveryModal.addEventListener('click', (e) => {
    if (e.target === recoveryModal) closeRecoveryModal();
  });

  // --- Step 1: Check locker exists ---
  const next1 = document.getElementById('recovery-next-1');
  if (next1) {
    next1.addEventListener('click', async () => {
      const nameInput = document.getElementById('recovery-locker-name');
      const err = document.getElementById('recovery-step1-error');
      const name = (nameInput ? nameInput.value : '').trim();
      if (!name) {
        err.innerText = 'Enter a locker name to continue.';
        return;
      }
      err.innerText = '';
      next1.disabled = true;
      next1.innerText = 'CHECKING...';
      try {
        const res = await postJSON('/api/locker/check', { name });
        const body = await res.json();
        if (!body.exists) {
          err.innerText = 'No locker found with that name.';
          next1.disabled = false;
          next1.innerText = 'NEXT';
          return;
        }
        recoveryLockerName = name;
        next1.disabled = false;
        next1.innerText = 'NEXT';
        showStep(2);
        setTimeout(() => {
          const emailInput = document.getElementById('recovery-email-input');
          if (emailInput) emailInput.focus();
        }, 100);
      } catch (e) {
        err.innerText = friendlyError(e, 'Could not reach the server. Check your connection and try again.');
        next1.disabled = false;
        next1.innerText = 'NEXT';
      }
    });
  }

  // --- Step 2: Send code to email ---
  const next2 = document.getElementById('recovery-next-2');
  const back2 = document.getElementById('recovery-back-2');
  if (back2) {
    back2.addEventListener('click', () => showStep(1));
  }
  if (next2) {
    next2.addEventListener('click', async () => {
      const emailInput = document.getElementById('recovery-email-input');
      const err = document.getElementById('recovery-step2-error');
      const email = (emailInput ? emailInput.value : '').trim();
      if (!email) {
        err.innerText = 'Enter the recovery email for this locker.';
        return;
      }
      err.innerText = '';
      next2.disabled = true;
      next2.innerText = 'SENDING...';
      try {
        const res = await fetch(apiUrl('/api/locker/recover/send-code'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: recoveryLockerName, email })
        });
        if (!res.ok) {
          const txt = await res.text().catch(() => '');
          if (res.status === 401) {
            err.innerText = 'That email does not match this locker.';
          } else if (res.status === 404) {
            err.innerText = 'No locker found with that name.';
          } else {
            err.innerText = txt || 'Could not send the recovery code. Please try again.';
          }
          next2.disabled = false;
          next2.innerText = 'SEND CODE';
          return;
        }
        next2.disabled = false;
        next2.innerText = 'SEND CODE';
        showStep(3);
        setTimeout(() => {
          const firstDigit = document.querySelector('.code-digit[data-index="0"]');
          if (firstDigit) firstDigit.focus();
        }, 100);
      } catch (e) {
        err.innerText = friendlyError(e, 'Could not reach the server. Check your connection and try again.');
        next2.disabled = false;
        next2.innerText = 'SEND CODE';
      }
    });
  }

  // --- Step 3: Verify code ---
  // Auto-advance digit inputs
  const codeDigits = document.querySelectorAll('.code-digit');
  codeDigits.forEach((digit, idx) => {
    digit.addEventListener('input', (e) => {
      const val = e.target.value.replace(/[^0-9]/g, '');
      e.target.value = val;
      if (val && idx < codeDigits.length - 1) {
        codeDigits[idx + 1].focus();
      }
    });
    digit.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !digit.value && idx > 0) {
        codeDigits[idx - 1].focus();
      }
    });
    // Handle paste
    digit.addEventListener('paste', (e) => {
      e.preventDefault();
      const pasted = (e.clipboardData.getData('text') || '').replace(/[^0-9]/g, '');
      for (let i = 0; i < Math.min(pasted.length, codeDigits.length - idx); i++) {
        codeDigits[idx + i].value = pasted[i];
      }
      const lastIdx = Math.min(idx + pasted.length, codeDigits.length) - 1;
      codeDigits[lastIdx].focus();
    });
  });

  const next3 = document.getElementById('recovery-next-3');
  const back3 = document.getElementById('recovery-back-3');
  if (back3) {
    back3.addEventListener('click', () => showStep(2));
  }
  if (next3) {
    next3.addEventListener('click', async () => {
      const err = document.getElementById('recovery-step3-error');
      let code = '';
      codeDigits.forEach(d => { code += d.value; });
      if (code.length !== 6) {
        err.innerText = 'Enter all 6 digits of the recovery code.';
        return;
      }
      err.innerText = '';
      next3.disabled = true;
      next3.innerText = 'VERIFYING...';
      try {
        const res = await fetch(apiUrl('/api/locker/recover/verify-code'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: recoveryLockerName, code })
        });
        if (!res.ok) {
          err.innerText = 'That code is invalid or has expired. Request a new one.';
          next3.disabled = false;
          next3.innerText = 'VERIFY CODE';
          return;
        }
        const body = await res.json();
        recoveryToken = body.token || '';
        next3.disabled = false;
        next3.innerText = 'VERIFY CODE';
        showStep(4);
        setTimeout(() => {
          const newPwInput = document.getElementById('recovery-new-password');
          if (newPwInput) newPwInput.focus();
        }, 100);
      } catch (e) {
        err.innerText = friendlyError(e, 'Could not reach the server. Check your connection and try again.');
        next3.disabled = false;
        next3.innerText = 'VERIFY CODE';
      }
    });
  }

  // --- Step 4: Reset password ---
  const next4 = document.getElementById('recovery-next-4');
  if (next4) {
    next4.addEventListener('click', async () => {
      const newPwInput = document.getElementById('recovery-new-password');
      const confirmPwInput = document.getElementById('recovery-confirm-password');
      const err = document.getElementById('recovery-step4-error');
      const newPw = (newPwInput ? newPwInput.value : '').trim();
      const confirmPw = (confirmPwInput ? confirmPwInput.value : '').trim();
      if (!newPw || !confirmPw) {
        err.innerText = 'Fill in both password fields.';
        return;
      }
      if (newPw !== confirmPw) {
        err.innerText = 'Passwords do not match.';
        return;
      }
      if (newPw.length < 4) {
        err.innerText = 'Password must be at least 4 characters.';
        return;
      }
      err.innerText = '';
      next4.disabled = true;
      next4.innerText = 'RESETTING...';
      try {
        const res = await fetch(apiUrl('/api/locker/recover/reset-password'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: recoveryToken, newPassword: newPw })
        });
        if (!res.ok) {
          const txt = await res.text().catch(() => '');
          err.innerText = txt || 'Could not reset the password. Please try again.';
          next4.disabled = false;
          next4.innerText = 'RESET PASSWORD';
          return;
        }
        next4.disabled = false;
        next4.innerText = 'RESET PASSWORD';
        showStep(5);
      } catch (e) {
        err.innerText = friendlyError(e, 'Could not reach the server. Check your connection and try again.');
        next4.disabled = false;
        next4.innerText = 'RESET PASSWORD';
      }
    });
  }

  // --- Step 5: Done ---
  const doneBtn = document.getElementById('recovery-done');
  if (doneBtn) {
    doneBtn.addEventListener('click', closeRecoveryModal);
  }
}

// Initialize on script load (now at end of body)
initRecoveryModal();

// --- Access Locker Flow ---
(function initLockerAccess() {
  const accessBtn = document.getElementById('access-locker-btn');
  const lockerNameInput = document.getElementById('locker-name-input');
  const accessModal = document.getElementById('access-locker-modal');
  const closeAccessModal = document.getElementById('close-access-modal');
  const accessModalTitle = document.getElementById('access-modal-title');
  const accessModalMessage = document.getElementById('access-modal-message');
  const accessModalIcon = document.getElementById('access-modal-icon');
  const accessPasswordInput = document.getElementById('access-password-input');
  const accessModalError = document.getElementById('access-modal-error');
  const submitAccessBtn = document.getElementById('submit-access-btn');
  const vaultStatusEl = document.getElementById('status-display');

  if (!accessBtn || !lockerNameInput || !accessModal) return;

  let pendingLockerName = '';
  let pendingLockerExists = false;

  function setVaultStatus(msg, isError) {
    if (!vaultStatusEl) return;
    vaultStatusEl.textContent = msg || '';
    vaultStatusEl.style.color = isError ? '#ff6b6b' : '';
    vaultStatusEl.style.display = msg ? 'block' : 'none';
  }

  function showAccessModal() {
    accessModal.classList.add('active');
    accessPasswordInput.value = '';
    accessModalError.style.display = 'none';
    setVaultStatus('');
    accessPasswordInput.focus();
  }

  function hideAccessModal() {
    accessModal.classList.remove('active');
    accessPasswordInput.value = '';
    accessModalError.style.display = 'none';
  }

  function showError(msg) {
    accessModalError.innerText = msg;
    accessModalError.style.display = 'block';
    if (!accessModal.classList.contains('active')) {
      showAccessModal();
    }
  }

  function saveToRecentVaults(name) {
    try {
      const key = 'droplock.recentVaults';
      let vaults = JSON.parse(localStorage.getItem(key) || '[]');
      vaults = vaults.filter(v => v !== name);
      vaults.unshift(name);
      if (vaults.length > 10) vaults = vaults.slice(0, 10);
      localStorage.setItem(key, JSON.stringify(vaults));
    } catch (e) {}
  }

  accessBtn.addEventListener('click', async () => {
    const name = lockerNameInput.value.trim();
    if (!name) {
      lockerNameInput.style.borderColor = '#ff4444';
      setTimeout(() => lockerNameInput.style.borderColor = '', 1500);
      return;
    }

    pendingLockerName = name;
    setVaultStatus('Checking locker…', false);
    accessBtn.disabled = true;

    try {
      const res = await postJSON('/api/locker/check', { name });
      const body = await res.json();
      pendingLockerExists = body.exists;
      setVaultStatus('');

      if (pendingLockerExists) {
        if (accessModalIcon) accessModalIcon.style.display = 'none';
        accessModalTitle.innerText = 'UNLOCK LOCKER';
        accessModalMessage.innerText = `Welcome back. Enter your password to access "${name}".`;
        accessPasswordInput.placeholder = 'Password';
        submitAccessBtn.innerText = 'UNLOCK';
      } else {
        if (accessModalIcon) accessModalIcon.style.display = 'flex';
        accessModalTitle.innerText = 'NEW LOCKER';
        accessModalMessage.innerText = `"${name}" hasn't been used yet. Enter a PIN or password to create your private locker.`;
        accessPasswordInput.placeholder = 'Create a PIN or password';
        submitAccessBtn.innerText = 'CREATE LOCKER';
      }
      showAccessModal();
    } catch (err) {
      setVaultStatus('Could not reach the server. Check your connection and try again.', true);
      showError('Server unreachable. You can still try your password below — use UNLOCK if this locker already exists.');
      pendingLockerExists = true;
      if (accessModalIcon) accessModalIcon.style.display = 'none';
      accessModalTitle.innerText = 'UNLOCK LOCKER';
      accessModalMessage.innerText = `Enter your password for "${name}".`;
      accessPasswordInput.placeholder = 'Password';
      submitAccessBtn.innerText = 'UNLOCK';
      showAccessModal();
    } finally {
      accessBtn.disabled = false;
    }
  });

  submitAccessBtn.addEventListener('click', async () => {
    const password = accessPasswordInput.value.trim();
    if (!password) {
      showError('Enter a password to continue.');
      return;
    }

    submitAccessBtn.disabled = true;
    submitAccessBtn.innerText = 'PROCESSING...';

    let res;
    try {
      const fetchFn = window.DropLockAPI?.fetchWithRetry || fetch;
      if (pendingLockerExists) {
        res = await fetchFn(apiUrl('/api/locker/open'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: pendingLockerName, password })
        });
        if (!res.ok) {
          if (res.status === 429) {
            let isLocked = false;
            try {
              const errBody = await res.json();
              isLocked = errBody.locked === true;
            } catch (_) {}

            if (isLocked) {
              // Close access modal and open recovery modal with name pre-filled
              lockoutLockerName = pendingLockerName; // remember for counter reset on close
              hideAccessModal();
              const recoveryModal = document.getElementById('recovery-modal');
              const nameInput = document.getElementById('recovery-locker-name');
              // Open recovery modal (resetModal runs inside openModal, clearing inputs)
              if (recoveryModal) {
                recoveryModal.classList.add('active');
              }
              // Set the locker name AFTER the modal is open
              if (nameInput) {
                nameInput.value = pendingLockerName;
                nameInput.focus();
              }
              return;
            } else {
              showError('Too many failed attempts. Use Recover Account to reset access.');
            }
          } else if (res.status >= 500) {
            showError('Server is waking up. Please wait a moment and try again.');
          } else {
            showError('Wrong password. Please try again.');
          }
          submitAccessBtn.disabled = false;
          submitAccessBtn.innerText = 'UNLOCK';
          return;
        }
      } else {
        res = await fetchFn(apiUrl('/api/locker/create'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: pendingLockerName, password })
        });
        if (!res.ok) {
          const errText = await res.text();
          if (res.status === 409) {
            showError('This locker already exists. Close this dialog and try again — it will show UNLOCK.');
          } else if (res.status >= 500) {
            showError('Server is waking up. Please wait a moment and try again.');
          } else {
            showError('Could not create this locker. Please try again.');
          }
          submitAccessBtn.disabled = false;
          submitAccessBtn.innerText = 'CREATE';
          return;
        }
      }

      const resBody = await res.json().catch(() => ({}));
      const lkToken = (resBody.lockerToken || '').trim();

      // Success — save to recent vaults and redirect
      try {
		if (lkToken) {
          sessionStorage.setItem(`droplock.lockerToken:${pendingLockerName}`, lkToken);
        }
      } catch (e) {}
      saveToRecentVaults(pendingLockerName);
      
      const returnPath = (() => {
        try { return (sessionStorage.getItem('droplock.authReturn') || '').trim(); }
        catch (_) { return ''; }
      })();
      if (returnPath) {
        try { sessionStorage.removeItem('droplock.authReturn'); } catch (_) {}
      }

      // Add page-exit class for smooth transition and avoid showing homepage
      document.body.classList.add('page-exit');
      setTimeout(() => {
		window.location.href = safeReturnPath(returnPath) || `locker.html?name=${encodeURIComponent(pendingLockerName)}`;
      }, 200);
    } catch (err) {
      showError(friendlyError(err, 'Could not reach the server. Check your connection and try again.'));
      submitAccessBtn.disabled = false;
      submitAccessBtn.innerText = pendingLockerExists ? 'UNLOCK' : 'CREATE LOCKER';
    }
  });

  // Allow Enter key in password field
  accessPasswordInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitAccessBtn.click();
    }
  });

  // Allow Enter key in locker name input
  lockerNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      accessBtn.click();
    }
  });

  closeAccessModal.addEventListener('click', hideAccessModal);
  accessModal.addEventListener('click', (e) => {
    if (e.target === accessModal) hideAccessModal();
  });

  const urlParams = new URLSearchParams(window.location.search);
  const prefillLocker = (urlParams.get('locker') || urlParams.get('name') || '').trim();
  const returnPath = (urlParams.get('return') || '').trim();
  if (prefillLocker) {
    lockerNameInput.value = prefillLocker;
	if (safeReturnPath(returnPath)) {
	  try { sessionStorage.setItem('droplock.authReturn', returnPath); } catch (_) {}
    }
    accessBtn.click();
  }
})();

function safeReturnPath(value) {
	if (!value) return '';
	try {
		const target = new URL(value, window.location.href);
		if (target.origin !== window.location.origin) return '';
		return target.pathname.replace(/^\//, '') + target.search + target.hash;
	} catch (_) { return ''; }
}

// --- Recent Vaults Logic ---
(function initRecentVaults() {
  const recentToggle = document.getElementById('recent-vaults-toggle');
  const recentModal = document.getElementById('recent-vaults-modal');
  const closeRecentModal = document.getElementById('close-recent-modal');
  const recentList = document.getElementById('recent-vaults-list');
  const recentEmpty = document.getElementById('recent-vaults-empty');

  if (!recentToggle || !recentModal) return;

  function getRecentVaults() {
    try {
      return JSON.parse(localStorage.getItem('droplock.recentVaults') || '[]');
    } catch (e) {
      return [];
    }
  }

  function removeFromRecentVaults(name) {
    try {
      const key = 'droplock.recentVaults';
      let vaults = JSON.parse(localStorage.getItem(key) || '[]');
      vaults = vaults.filter(v => v !== name);
      localStorage.setItem(key, JSON.stringify(vaults));
    } catch (e) {}
  }

  function renderRecentVaults() {
    const vaults = getRecentVaults();
    recentList.innerHTML = '';

    if (vaults.length === 0) {
      recentEmpty.style.display = 'block';
      return;
    }

    recentEmpty.style.display = 'none';
    vaults.forEach(name => {
      const row = document.createElement('div');
      row.className = 'recent-vault-row';

      const btn = document.createElement('button');
      btn.className = 'btn-outline recent-vault-btn';
      btn.innerText = name;
      btn.addEventListener('click', () => {
        recentModal.classList.remove('active');
        if (window.DropLockAPI?.clearLockerSession) {
          window.DropLockAPI.clearLockerSession(name);
        } else {
          try {
            sessionStorage.removeItem(`droplock.lockerToken:${name}`);
            sessionStorage.removeItem(`droplock.lockerPassword:${name}`);
          } catch (e) {}
        }
        const lockerNameInput = document.getElementById('locker-name-input');
        const accessBtn = document.getElementById('access-locker-btn');
        if (lockerNameInput && accessBtn) {
          lockerNameInput.value = name;
          accessBtn.click();
        }
      });

      const removeBtn = document.createElement('button');
      removeBtn.className = 'recent-vault-remove';
      removeBtn.title = 'Remove from list';
      removeBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
      removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        removeFromRecentVaults(name);
        renderRecentVaults();
      });

      row.appendChild(btn);
      row.appendChild(removeBtn);
      recentList.appendChild(row);
    });
  }

  recentToggle.addEventListener('click', (e) => {
    e.preventDefault();
    renderRecentVaults();
    recentModal.classList.add('active');
  });

  closeRecentModal.addEventListener('click', () => {
    recentModal.classList.remove('active');
  });

  recentModal.addEventListener('click', (e) => {
    if (e.target === recentModal) recentModal.classList.remove('active');
  });
})();




// --- Intro Tour Logic ---
const introBtn = document.getElementById('intro-btn');
const tourOverlay = document.getElementById('tour-overlay');
const tourTooltip = document.getElementById('tour-tooltip');
const tourTitle = document.getElementById('tour-title');
const tourText = document.getElementById('tour-text');
const tourNextBtn = document.getElementById('tour-next');
const tourSkipBtn = document.getElementById('tour-skip');

// --- Identity Logic ---
const myDeviceNameEls = document.querySelectorAll('[data-my-device-name]');
const identityPrefixes = ['NODE', 'TERMINAL', 'VAULT', 'LINK', 'GATEWAY', 'CORE'];
const DEVICE_NAME_STORAGE_KEY = 'droplock.deviceName';

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateDeviceName() {
  return `${pick(identityPrefixes)}_${randInt(100, 1000)}`;
}

function getOrCreateDeviceName() {
  try {
    const existingName = localStorage.getItem(DEVICE_NAME_STORAGE_KEY);
    if (existingName && existingName.trim()) {
      return existingName;
    }
    const generatedName = generateDeviceName();
    localStorage.setItem(DEVICE_NAME_STORAGE_KEY, generatedName);
    return generatedName;
  } catch (err) {
    // localStorage can fail in strict privacy modes; fallback keeps transfer usable.
    return generateDeviceName();
  }
}

const myDeviceName = getOrCreateDeviceName();

if (myDeviceNameEls.length) {
  myDeviceNameEls.forEach((el) => {
    el.innerText = myDeviceName;
  });
}

const API_BASE_URL = window.__DROPLOCK_API_BASE_URL || 'https://droplock-api.145-241-223-113.nip.io';
const SESSION_ID_STORAGE_KEY = 'droplock.sessionId';

function generateSessionId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 11)}`;
}

function getOrCreateSessionId() {
  try {
    const existingId = sessionStorage.getItem(SESSION_ID_STORAGE_KEY);
    if (existingId && existingId.trim()) {
      return existingId;
    }
    const sessionId = generateSessionId();
    sessionStorage.setItem(SESSION_ID_STORAGE_KEY, sessionId);
    return sessionId;
  } catch (err) {
    return generateSessionId();
  }
}

function apiUrl(path) {
  const base = window.DropLockAPI?.currentApiBase?.() || window.__DROPLOCK_API_BASE_URL || API_BASE_URL;
  return `${base}${path}`;
}

function friendlyError(err, fallback) {
  if (window.DropLockAPI?.describeError) {
    return window.DropLockAPI.describeError(err, fallback);
  }
  return (err && err.message) || fallback || 'Something went wrong. Please try again.';
}

function notifyError(err, fallback) {
  const msg = friendlyError(err, fallback);
  if (window.DropLockAPI?.showToast) window.DropLockAPI.showToast(msg, 'error');
  return msg;
}

async function postJSON(path, payload, options = {}) {
  const fetchFn = window.DropLockAPI?.fetchWithRetry || fetch;
  const res = await fetchFn(apiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: Boolean(options.keepalive)
  });
  if (!res.ok) {
    let detail = '';
    try {
      if (window.DropLockAPI?.messageFromResponse) {
        detail = await window.DropLockAPI.messageFromResponse(res);
      }
    } catch (_) {}
    const err = new Error(detail || `Request failed: ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res;
}

function postFormDataWithUploadProgress(path, formData, options = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.open('POST', apiUrl(path), true);

    if (typeof options.onUploadProgress === 'function') {
      xhr.upload.onprogress = (event) => {
        options.onUploadProgress(event);
      };
    }

    const abortRequest = () => {
      xhr.abort();
    };

    if (options.signal) {
      if (options.signal.aborted) {
        reject(new DOMException('Upload aborted', 'AbortError'));
        return;
      }
      options.signal.addEventListener('abort', abortRequest, { once: true });
    }

    const cleanup = () => {
      if (options.signal) {
        options.signal.removeEventListener('abort', abortRequest);
      }
    };

    xhr.onload = () => {
      cleanup();
      resolve({
        ok: xhr.status >= 200 && xhr.status < 300,
        status: xhr.status,
        text: () => Promise.resolve(xhr.responseText),
        json: () => Promise.resolve(JSON.parse(xhr.responseText))
      });
    };

    xhr.onerror = () => {
      cleanup();
      reject(new Error('Network request failed'));
    };

    xhr.onabort = () => {
      cleanup();
      const error = new DOMException('Upload aborted', 'AbortError');
      reject(error);
    };

    xhr.send(formData);
  });
}

const mySessionId = getOrCreateSessionId();

const tourSteps = [
  { 
    selector: '.vault-card', 
    title: 'ACCESS VAULT', 
    text: 'This is the core functional unit. Enter your locker identifier here to establish an ephemeral, encrypted tunnel. Your data never persists between sessions.', 
    position: 'right' 
  },

  { 
    selector: '#recovery-toggle', 
    title: 'RECOVERY PROTOCOL', 
    text: 'Lost access? Trigger the recovery sequence here to regain control of your vault using your security identifiers.', 
    position: 'right' 
  },
  { 
    selector: '#theme-toggle', 
    title: 'THEME SHIFT', 
    text: 'Toggle between various visual modes: Dark, Light, and Stealth themes tailored for your environment.', 
    position: 'right' 
  },
  { 
    selector: '.nav-links', 
    title: 'SYSTEM NAVIGATION', 
    text: 'Quickly jump between the Terminal, File Transfer protocols, and system documentation.', 
    position: 'bottom' 
  }
];

let currentTourStep = 0;

function positionTooltip(targetEl, pos) {
  const rect = targetEl.getBoundingClientRect();
  const tooltipRect = tourTooltip.getBoundingClientRect();
  
  let top = 0;
  let left = 0;
  const padding = 20;

  if (pos === 'right') {
    left = rect.right + padding;
    top = rect.top + (rect.height / 2) - (tooltipRect.height / 2);
    // Boundary check for right
    if (left + tooltipRect.width > window.innerWidth) {
      left = rect.left + (rect.width / 2) - (tooltipRect.width / 2);
      top = rect.bottom + padding;
    }
  } else if (pos === 'bottom') {
    left = rect.left + (rect.width / 2) - (tooltipRect.width / 2);
    top = rect.bottom + padding;
  }
  
  // Outer screen boundaries fallback
  if (left < 10) left = 10;
  if (top < 10) top = 10;
  if (left + tooltipRect.width > window.innerWidth - 10) {
    left = window.innerWidth - tooltipRect.width - 10;
  }
  if (top + tooltipRect.height > window.innerHeight - 10) {
    top = window.innerHeight - tooltipRect.height - 10;
  }

  tourTooltip.style.left = left + 'px';
  tourTooltip.style.top = top + 'px';
}

function showTourStep(index) {
  // Clear previous
  document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
  
  if (index >= tourSteps.length) {
    endTour();
    return;
  }

  const step = tourSteps[index];
  const target = document.querySelector(step.selector);
  
  if (target) {
    // Add highlight
    target.classList.add('tour-highlight');
    
    // Update texts
    tourTitle.innerText = step.title;
    tourText.innerText = step.text;
    tourNextBtn.innerText = index === tourSteps.length - 1 ? 'FINISH' : 'NEXT';
    
    // Show and position
    tourTooltip.classList.add('active');
    
    // Small timeout to allow layout calc if needed
    setTimeout(() => {
      positionTooltip(target, step.position);
    }, 10);
    
  } else {
    // Element not found, skip
    showTourStep(index + 1);
  }
}

function startTour() {
  currentTourStep = 0;
  tourOverlay.classList.add('active');
  showTourStep(currentTourStep);
}

function endTour() {
  document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
  tourOverlay.classList.remove('active');
  tourTooltip.classList.remove('active');
}

if (introBtn) {
  introBtn.addEventListener('click', startTour);
}
if (tourNextBtn) {
  tourNextBtn.addEventListener('click', () => {
    currentTourStep++;
    showTourStep(currentTourStep);
  });
}
if (tourSkipBtn) {
  tourSkipBtn.addEventListener('click', endTour);
}

// Disallow clicking overlay to pass through
if (tourOverlay) {
  tourOverlay.addEventListener('click', (e) => {
    // Optional: Click overlay to skip/close
    // endTour();
  });
}

// --- Transfer Page Logic ---
const uploadBtn = document.getElementById('upload-btn');
const fileInput = document.getElementById('file-input');
const dropZone = document.getElementById('drop-zone');
const stagedContainer = document.getElementById('staged-files-container');
const uploadProgressWrap = document.getElementById('upload-progress-wrap');
const uploadProgressBar = document.getElementById('upload-progress-bar');
const uploadProgressText = document.getElementById('upload-progress-text');
const transferTargetPanel = document.getElementById('transfer-target-panel');
const selectedDeviceNameEl = document.getElementById('selected-device-name');
const transferStartBtn = document.getElementById('transfer-start-btn');
const transferProgressWrap = document.getElementById('transfer-progress-wrap');
const transferProgressBar = document.getElementById('transfer-progress-bar');
const transferProgressText = document.getElementById('transfer-progress-text');
const transferCancelBtn = document.getElementById('transfer-cancel-btn');
const transferResult = document.getElementById('transfer-result');
const transferResultText = document.getElementById('transfer-result-text');
const unselectDeviceBtn = document.getElementById('unselect-device-btn');
const scanBtnWrapper = document.getElementById('scan-btn-wrapper');
const foundDevicesList = document.getElementById('found-devices-list');
const incomingTransfersEl = document.getElementById('incoming-transfers');
const incomingTransfersEmptyEl = document.getElementById('incoming-transfers-empty');
const scanStatusTextEl = document.getElementById('scan-status-text');

// --- Encrypted Transfer Elements ---
const protoDirect = document.getElementById('proto-direct');
const protoEncrypted = document.getElementById('proto-encrypted');
const directTransferView = document.getElementById('direct-transfer-view');
const encryptedTransferView = document.getElementById('encrypted-transfer-view');

const encUploadBtn = document.getElementById('enc-upload-btn');
const encFileInput = document.getElementById('enc-file-input');
const encDropZone = document.getElementById('enc-drop-zone');
const encStagedContainer = document.getElementById('enc-staged-container');

const encGenerateBtn = document.getElementById('enc-generate-btn');
const encGenerateError = document.getElementById('enc-generate-error');
const encCodeDisplayWrap = document.getElementById('enc-code-display-wrap');
const encGeneratedCode = document.getElementById('enc-generated-code');
const encCopyBtn = document.getElementById('enc-copy-btn');
const encLoading = document.getElementById('enc-loading');

const encReceiveInput = document.getElementById('enc-receive-input');
const encReceiveBtn = document.getElementById('enc-receive-btn');
const encReceiveError = document.getElementById('enc-receive-error');
const encIncomingContainer = document.getElementById('enc-incoming-container');
const encIncomingList = document.getElementById('enc-incoming-list');
const encRecvLoading = document.getElementById('enc-recv-loading');

let stagedFiles = [];
let encStagedFiles = [];
let selectedDevice = null;
let transferTimer = null;
let transferPercent = 0;
let transferComplete = false;
let transferAbortController = null;
let presenceHeartbeatTimer = null;
let inboxPollTimer = null;
let inboxFingerprint = '';
let redemptionFailures = 0;
let redemptionBlockedUntil = 0;

function formatBytes(bytes, decimals = 2) {
	bytes = Number(bytes);
	if (!Number.isFinite(bytes) || bytes < 0) return 'Unknown size';
	if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

function escapeMarkup(value) {
	return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function clearTransferProgress() {
    if (transferTimer) {
      clearInterval(transferTimer);
      transferTimer = null;
    }
    transferPercent = 0;
    if (transferProgressBar) transferProgressBar.style.width = '0%';
    if (transferProgressText) transferProgressText.innerText = 'TRANSFER_PENDING';
    if (transferStartBtn) {
      transferStartBtn.disabled = false;
      transferStartBtn.innerText = stagedFiles.length > 1 ? 'TRANSFER_ALL' : 'TRANSFER';
    }
    if (transferProgressWrap) transferProgressWrap.classList.add('is-hidden');
    if (transferCancelBtn) {
        if (stagedFiles.length === 0) transferCancelBtn.classList.add('is-hidden');
        else transferCancelBtn.classList.remove('is-hidden');
    }
    if (transferResult) transferResult.classList.add('is-hidden');
    transferComplete = false;
    updateStepIndicator();
}

async function registerPresence() {
  try {
    await postJSON('/api/presence/register', {
      sessionId: mySessionId,
      deviceName: myDeviceName
    });
  } catch (err) {
    // Keep UI usable even when backend is unavailable.
  }
}

async function heartbeatPresence() {
  try {
    await postJSON('/api/presence/heartbeat', { sessionId: mySessionId });
  } catch (err) {
    await registerPresence();
  }
}

function startPresenceLoop() {
  registerPresence();
  if (presenceHeartbeatTimer) {
    clearInterval(presenceHeartbeatTimer);
  }
	presenceHeartbeatTimer = setInterval(() => { if (!document.hidden) heartbeatPresence(); }, 8000);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      registerPresence();
    }
  });

  window.addEventListener('droplock:api-switched', () => {
    registerPresence();
  });
}

function downloadIncomingFile(transferId, fileId) {
  const href = apiUrl(`/api/transfers/${encodeURIComponent(transferId)}/files/${encodeURIComponent(fileId)}/download?sessionId=${encodeURIComponent(mySessionId)}`);
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.target = '_blank';
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

async function deleteIncomingFile(transferId, fileId) {
  try {
    const params = new URLSearchParams({
      sessionId: mySessionId,
      transferId,
      fileId
    });
    const res = await fetch(apiUrl(`/api/transfers/inbox?${params.toString()}`), { method: 'DELETE' });
    if (!res.ok) {
      throw new Error(`delete failed (${res.status})`);
    }
    inboxFingerprint = '';
    await refreshInbox();
  } catch (err) {
    console.error('Failed to delete incoming file', err);
  }
}

function renderIncomingTransfers(transfers) {
  if (!incomingTransfersEl || !incomingTransfersEmptyEl) return;

  incomingTransfersEl.innerHTML = '';
  if (!transfers || transfers.length === 0) {
    incomingTransfersEmptyEl.classList.remove('is-hidden');
    return;
  }

  incomingTransfersEmptyEl.classList.add('is-hidden');

  transfers.forEach(transfer => {
    const item = document.createElement('div');
    item.className = 'incoming-item';

    const meta = document.createElement('div');
    meta.className = 'incoming-meta';
    meta.innerHTML = `
      <div class="incoming-from">FROM_${escapeMarkup(transfer.senderName)}</div>
      <div class="incoming-size">${transfer.fileCount} FILE${transfer.fileCount > 1 ? 'S' : ''} // ${formatBytes(transfer.totalBytes)}</div>
    `;
    item.appendChild(meta);

    const fileList = document.createElement('div');
    fileList.className = 'incoming-file-list';
    transfer.files.forEach(file => {
      const row = document.createElement('div');
      row.className = 'incoming-file';
	  const fileName = document.createElement('div');
	  fileName.className = 'incoming-file-name';
	  fileName.textContent = file.name || 'Unnamed file';
	  row.appendChild(fileName);

      const actions = document.createElement('div');
      actions.className = 'incoming-file-actions';

      const downloadBtn = document.createElement('button');
      downloadBtn.className = 'incoming-file-download';
      downloadBtn.type = 'button';
      downloadBtn.innerText = 'DOWNLOAD';
      downloadBtn.addEventListener('click', () => downloadIncomingFile(transfer.transferId, file.id));

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'incoming-file-delete';
      deleteBtn.type = 'button';
      deleteBtn.innerText = 'DELETE';
      deleteBtn.addEventListener('click', () => deleteIncomingFile(transfer.transferId, file.id));

      actions.appendChild(downloadBtn);
      actions.appendChild(deleteBtn);
      row.appendChild(actions);
      fileList.appendChild(row);
    });

    item.appendChild(fileList);
    incomingTransfersEl.appendChild(item);
  });
}

async function refreshInbox() {
  if (!incomingTransfersEl) return;
  try {
    const res = await fetch(apiUrl(`/api/transfers/inbox?sessionId=${encodeURIComponent(mySessionId)}`));
    if (!res.ok) return;
    const body = await res.json();
    const transfers = Array.isArray(body.transfers) ? body.transfers : [];
    const nextFingerprint = transfers.map(x => `${x.transferId}:${x.fileCount}`).join('|');
    if (nextFingerprint !== inboxFingerprint) {
      inboxFingerprint = nextFingerprint;
      renderIncomingTransfers(transfers);
    }
  } catch (err) {
    // Keep sender flow running even if inbox polling fails.
  }
}

function startInboxLoop() {
  if (!incomingTransfersEl) return;

  const cancelIncomingBtn = document.getElementById('cancel-incoming-btn');
  if (cancelIncomingBtn) {
    cancelIncomingBtn.addEventListener('click', () => {
      // Opt out of incoming transfers for UX (doesn't delete from server)
      incomingTransfersEmptyEl.classList.remove('is-hidden');
      incomingTransfersEl.innerHTML = '';
    });
  }

  // --- Initialize Protocol Switching ---
  setupProtocolSwitching();

  // --- Initialize Encrypted Transfer Upload ---
  setupEncryptedUpload();

  // --- Initialize Encrypted Transfer Generate Code ---
  if (encGenerateBtn) {
    encGenerateBtn.addEventListener('click', generateEncryptedCode);
  }
  if (encCopyBtn) {
    encCopyBtn.addEventListener('click', () => {
      const code = encGeneratedCode ? encGeneratedCode.innerText : '';
      navigator.clipboard.writeText(code).then(() => {
        encCopyBtn.classList.add('copied');
        encCopyBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
        setTimeout(() => {
          encCopyBtn.classList.remove('copied');
          encCopyBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
        }, 2000);
      }).catch(() => {});
    });
  }

  // Reset send panel
  const ctSendReset = document.getElementById('ct-send-reset-btn');
  if (ctSendReset) {
    ctSendReset.addEventListener('click', resetSendPanel);
  }

  // Reset receive panel
  const ctRecvReset = document.getElementById('ct-recv-reset-btn');
  if (ctRecvReset) {
    ctRecvReset.addEventListener('click', resetReceivePanel);
  }

  // Auto-uppercase code input
  if (encReceiveInput) {
    encReceiveInput.addEventListener('input', () => {
      encReceiveInput.value = encReceiveInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    });
  }

  // --- Initialize Encrypted Transfer Retrieve ---
  if (encReceiveBtn) {
    encReceiveBtn.addEventListener('click', retrieveEncryptedFiles);
  }
  if (encReceiveInput) {
    encReceiveInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') retrieveEncryptedFiles();
    });
  }

  refreshInbox();
  if (inboxPollTimer) clearInterval(inboxPollTimer);
	inboxPollTimer = setInterval(() => { if (!document.hidden) refreshInbox(); }, 6000);
}

// ============================================
// ENCRYPTED TRANSFER LOGIC
// ============================================

function setupProtocolSwitching() {
  if (!protoDirect || !protoEncrypted) return;

  protoDirect.addEventListener('click', (e) => {
    e.preventDefault();
    protoDirect.classList.add('active');
    protoEncrypted.classList.remove('active');
    directTransferView.style.display = 'block';
    directTransferView.classList.remove('is-hidden');
    encryptedTransferView.style.display = 'none';
    encryptedTransferView.classList.add('is-hidden');
  });

  protoEncrypted.addEventListener('click', (e) => {
    e.preventDefault();
    protoEncrypted.classList.add('active');
    protoDirect.classList.remove('active');
    encryptedTransferView.style.display = 'block';
    encryptedTransferView.classList.remove('is-hidden');
    directTransferView.style.display = 'none';
    directTransferView.classList.add('is-hidden');
  });
}

function setupEncryptedUpload() {
  if (!encDropZone || !encFileInput || !encUploadBtn) return;

  encUploadBtn.addEventListener('click', () => encFileInput.click());
  // Clicking the dropzone background also opens picker
  encDropZone.addEventListener('click', (e) => {
    if (e.target === encUploadBtn || encUploadBtn.contains(e.target)) return;
    encFileInput.click();
  });

  encFileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) handleEncryptedFiles(Array.from(e.target.files));
  });

  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(ev => {
    encDropZone.addEventListener(ev, (e) => { e.preventDefault(); e.stopPropagation(); }, false);
  });

  ['dragenter', 'dragover'].forEach(ev => {
    encDropZone.addEventListener(ev, () => encDropZone.classList.add('drag-over'), false);
  });

  ['dragleave', 'drop'].forEach(ev => {
    encDropZone.addEventListener(ev, () => encDropZone.classList.remove('drag-over'), false);
  });

  encDropZone.addEventListener('drop', (e) => {
    if (e.dataTransfer.files.length > 0) handleEncryptedFiles(Array.from(e.dataTransfer.files));
  });
}

function handleEncryptedFiles(files) {
  let validFiles = Array.from(files).slice(0, 10 - encStagedFiles.length); // Max 10
  if (validFiles.length === 0) return;
	const oversized = validFiles.find(file => file.size > 2 * 1024 * 1024 * 1024);
	if (oversized) { window.DropLockAPI?.showToast?.(`"${oversized.name}" exceeds the 2 GB transfer limit.`, 'error'); return; }

	let duplicateCount = 0;
  validFiles.forEach(file => {
    const isDup = encStagedFiles.some(f => f.name === file.name && f.size === file.size);
    if (!isDup) encStagedFiles.push(file);
	else duplicateCount++;
  });
	if (duplicateCount) window.DropLockAPI?.showToast?.(`${duplicateCount} duplicate file${duplicateCount === 1 ? '' : 's'} skipped.`, 'info');

  renderEncryptedStagedFiles();
  
  if (encStagedFiles.length > 0) {
    if (encGenerateBtn) {
      encCodeDisplayWrap && encCodeDisplayWrap.classList.add('is-hidden');
    }
  }
}

function renderEncryptedStagedFiles() {
  if (!encStagedContainer) return;
  if (encGenerateError) encGenerateError.innerText = '';
  encStagedContainer.innerHTML = '';
  
  encStagedFiles.forEach((file, index) => {
    const item = document.createElement('div');
    item.className = 'ct-staged-item';
    item.innerHTML = `
      <div class="ct-staged-info">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        <span class="ct-staged-name" title="${escapeMarkup(file.name)}">${escapeMarkup(file.name)}</span>
        <span class="ct-staged-size">${formatBytes(file.size)}</span>
      </div>
      <button class="ct-staged-remove" data-index="${index}" title="Remove">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    `;

    item.querySelector('.ct-staged-remove').addEventListener('click', (event) => {
      const idx = parseInt(event.currentTarget.getAttribute('data-index'));
      encStagedFiles.splice(idx, 1);
      renderEncryptedStagedFiles();
      if (encStagedFiles.length === 0 && encGenerateBtn) {
        encGenerateBtn.classList.remove('is-hidden');
        encCodeDisplayWrap && encCodeDisplayWrap.classList.add('is-hidden');
      }
    });

    encStagedContainer.appendChild(item);
  });
}

async function generateEncryptedCode() {
  if (encGenerateError) encGenerateError.innerText = '';

  if (encStagedFiles.length === 0) {
    if (encGenerateError) {
      encGenerateError.innerText = 'Please add at least one file before generating a code.';
    }
    return;
  }
  
  if (!mySessionId) return;

  // Show loading state
  if (encGenerateBtn) { encGenerateBtn.classList.add('is-hidden'); }
  if (encLoading) { encLoading.classList.remove('is-hidden'); }

  const formData = new FormData();
  formData.append('senderSession', mySessionId);
  encStagedFiles.forEach(file => formData.append('files', file));

  try {
    const res = await fetch(apiUrl(`/api/transfers/encrypted/upload?sessionId=${encodeURIComponent(mySessionId)}`), {
      method: 'POST',
      body: formData
    });

    if (!res.ok) throw new Error(`Upload failed: ${await res.text()}`);

    const result = await res.json();

    // Hide loading, show code
    if (encLoading) encLoading.classList.add('is-hidden');
    if (encGeneratedCode) encGeneratedCode.innerText = result.code;
    if (encCodeDisplayWrap) encCodeDisplayWrap.classList.remove('is-hidden');

    // Lock the dropzone
    if (encDropZone) encDropZone.style.pointerEvents = 'none';
    if (encUploadBtn) encUploadBtn.disabled = true;
    encStagedFiles = [];
    if (encStagedContainer) encStagedContainer.innerHTML = '';

    // Restart expiry bar animation
    const bar = document.getElementById('ct-expiry-bar');
    if (bar) {
      bar.style.animation = 'none';
      bar.offsetHeight; // reflow
      bar.style.animation = '';
    }
    
  } catch (error) {
    console.error('Error generating transfer code:', error);
    if (encLoading) encLoading.classList.add('is-hidden');
    if (encGenerateBtn) {
      encGenerateBtn.classList.remove('is-hidden');
      encGenerateBtn.disabled = false;
    }
	if (encGenerateError) encGenerateError.innerText = error.message || 'Upload failed. Please try again.';
  }
}

function resetSendPanel() {
  encStagedFiles = [];
  if (encStagedContainer) encStagedContainer.innerHTML = '';
  if (encCodeDisplayWrap) encCodeDisplayWrap.classList.add('is-hidden');
  if (encGenerateBtn) encGenerateBtn.classList.remove('is-hidden');
  if (encGenerateBtn) encGenerateBtn.disabled = false;
  if (encGenerateError) encGenerateError.innerText = '';
  if (encLoading) encLoading.classList.add('is-hidden');
  if (encDropZone) encDropZone.style.pointerEvents = '';
  if (encUploadBtn) encUploadBtn.disabled = false;
  if (encFileInput) encFileInput.value = '';
}

async function retrieveEncryptedFiles() {
  if (!encReceiveInput) return;
  const code = encReceiveInput.value.trim().toUpperCase();
	const remainingWait = redemptionBlockedUntil - Date.now();
	if (remainingWait > 0) { if (encReceiveError) encReceiveError.innerText = `Please wait ${Math.ceil(remainingWait / 1000)} seconds before trying again.`; return; }

  if (code.length !== 8) {
    if (encReceiveError) encReceiveError.innerText = 'Please enter a valid 8-character code.';
    return;
  }
  
  if (encReceiveError) encReceiveError.innerText = '';
  if (encReceiveBtn) encReceiveBtn.disabled = true;
  if (encRecvLoading) encRecvLoading.classList.remove('is-hidden');

  try {
    const res = await fetch(apiUrl(`/api/transfers/encrypted/check?code=${encodeURIComponent(code)}`));
    if (encRecvLoading) encRecvLoading.classList.add('is-hidden');

    if (!res.ok) {
	  redemptionFailures++;
	  redemptionBlockedUntil = Date.now() + Math.min(30000, 1000 * (2 ** Math.min(redemptionFailures, 5)));
      if (res.status === 404) {
        if (encReceiveError) encReceiveError.innerText = 'Code not found or has expired.';
      } else {
        if (encReceiveError) encReceiveError.innerText = `Error ${res.status}. Please try again.`;
      }
      if (encReceiveBtn) encReceiveBtn.disabled = false;
      return;
    }

    const data = await res.json();
	redemptionFailures = 0;
	redemptionBlockedUntil = 0;

    if (data.senderId === mySessionId) {
      if (encReceiveError) encReceiveError.innerText = 'This is your own transfer code.';
      if (encReceiveBtn) encReceiveBtn.disabled = false;
      return;
    }

    if (encReceiveInput) encReceiveInput.disabled = true;
    if (encReceiveBtn) encReceiveBtn.disabled = true;
    renderEncryptedIncomingList(code, data.files);

  } catch (err) {
    console.error('Error retrieving transfer:', err);
    if (encRecvLoading) encRecvLoading.classList.add('is-hidden');
    if (encReceiveError) encReceiveError.innerText = 'Connection error. Please try again.';
    if (encReceiveBtn) encReceiveBtn.disabled = false;
  }
}

function resetReceivePanel() {
  if (encReceiveInput) { encReceiveInput.value = ''; encReceiveInput.disabled = false; }
  if (encReceiveBtn) encReceiveBtn.disabled = false;
  if (encReceiveError) encReceiveError.innerText = '';
  if (encRecvLoading) encRecvLoading.classList.add('is-hidden');
  if (encIncomingContainer) encIncomingContainer.classList.add('is-hidden');
  if (encIncomingList) encIncomingList.innerHTML = '';
}

function renderEncryptedIncomingList(code, files) {
  if (!encIncomingContainer || !encIncomingList) return;
  encIncomingContainer.classList.remove('is-hidden');
  encIncomingList.innerHTML = '';
  
  files.forEach(file => {
    const fileEl = document.createElement('div');
    fileEl.className = 'ct-incoming-file';
    fileEl.innerHTML = `
      <div class="ct-incoming-name">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        <span class="ct-incoming-name-text" title="${escapeMarkup(file.name)}">${escapeMarkup(file.name)}</span>
        <span class="ct-incoming-size">${formatBytes(file.size)}</span>
      </div>
	  <button class="ct-dl-btn">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        Download
      </button>
    `;
    encIncomingList.appendChild(fileEl);
  });
  
	encIncomingList.querySelectorAll('.ct-dl-btn').forEach((btn, index) => {
    btn.addEventListener('click', async (e) => {
	  const selectedFile = files[index] || {};
	  const fetchCode = code;
	  const fetchFileId = selectedFile.id;
	  const fileName = selectedFile.name || 'download';
      const dlUrl = apiUrl(`/api/transfers/encrypted/download?code=${encodeURIComponent(fetchCode)}&fileId=${encodeURIComponent(fetchFileId)}`);

      btn.disabled = true;
      const origHTML = btn.innerHTML;
      btn.innerHTML = '<div class="ct-spinner" style="width:13px;height:13px;margin:0;"></div> Downloading…';

      try {
        const res = await (window.DropLockAPI?.fetchWithRetry || fetch)(dlUrl);
        if (window.DropLockAPI?.saveResponseAsDownload) {
          await window.DropLockAPI.saveResponseAsDownload(res, fileName, (_r, _t, label) => {
            btn.innerHTML = `<div class="ct-spinner" style="width:13px;height:13px;margin:0;"></div> ${label}`;
          });
        } else {
          if (!res.ok) throw new Error(`Server error ${res.status}`);
          const blob = await res.blob();
          const blobUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
        }
        btn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg> Downloaded';
        btn.style.color = 'var(--teal)';
        btn.style.borderColor = 'var(--teal)';
      } catch (err) {
        notifyError(err, 'Download failed. The server may be unavailable — please try again.');
        btn.disabled = false;
        btn.innerHTML = origHTML;
      }
    });
  });
}

function showScanButtonIfReady() {
    if (!scanBtnWrapper) return;
    if (!selectedDevice) {
      scanBtnWrapper.classList.remove('is-hidden');
    } else {
      scanBtnWrapper.classList.add('is-hidden');
    }
}

function updateStepIndicator() {
  const s1 = document.getElementById('step-1');
  const s2 = document.getElementById('step-2');
  const s3 = document.getElementById('step-3');
  const connectors = document.querySelectorAll('.step-connector');

  if (!s1 || !s2 || !s3) return;

  // Reset all
  [s1, s2, s3].forEach(s => s.classList.remove('step-active'));
  connectors.forEach(c => c.classList.remove('active'));

  // Step 1: Upload Complete
  if (stagedFiles.length > 0) {
    s1.classList.add('step-active');
  }

  // Step 2: Scan/Select Complete
  if (selectedDevice) {
    s2.classList.add('step-active');
    if (connectors[0]) connectors[0].classList.add('active');
  }

  // Step 3: Transfer Complete
  if (transferComplete) {
    s3.classList.add('step-active');
    if (connectors[1]) connectors[1].classList.add('active');
  }
}

function applySelectedDevice(device) {
    selectedDevice = device;
    if (selectedDeviceNameEl) selectedDeviceNameEl.innerText = device.deviceName;
    if (transferTargetPanel) transferTargetPanel.classList.remove('is-hidden');
    // Transfer only enabled if files are staged
    if (transferStartBtn) transferStartBtn.disabled = stagedFiles.length === 0;
    showScanButtonIfReady();
    updateStepIndicator();
    clearTransferProgress();
}

function resetSelectedDevice() {
    selectedDevice = null;
    if (transferTargetPanel) transferTargetPanel.classList.add('is-hidden');
    clearTransferProgress();
    showScanButtonIfReady();
    updateStepIndicator();
}

function showFilesStaged(files) {
    if (!uploadProgressWrap || !uploadProgressBar || !uploadProgressText) {
      return Promise.resolve();
    }

    uploadProgressWrap.classList.remove('is-hidden');
    uploadProgressBar.style.width = '0%';
    uploadProgressText.innerText = `PREPARING ${files.length} FILE${files.length > 1 ? 'S' : ''}...`;

    return new Promise(resolve => {
      let progress = 0;
      // Calculate a dynamic duration based on file count and size (fake but feels accurate)
      const totalSize = files.reduce((acc, f) => acc + (f.size || 0), 0);
      const duration = Math.min(1200, Math.max(600, (totalSize / 50000) + (files.length * 50))); 
      
      const intervalTime = 30;
      const increment = 100 / (duration / intervalTime);

      const timer = setInterval(() => {
        progress += increment;
        if (progress >= 100) {
          progress = 100;
          uploadProgressBar.style.width = '100%';
          uploadProgressText.innerText = `${files.length} FILE${files.length > 1 ? 'S' : ''} LOADED INTO VAULT`;
          clearInterval(timer);
          setTimeout(() => {
            uploadProgressWrap.classList.add('is-hidden');
            resolve();
          }, 600);
        } else {
          uploadProgressBar.style.width = progress + '%';
          uploadProgressText.innerText = `STAGING: ${Math.round(progress)}%`;
        }
      }, intervalTime);
    });
}

async function processFiles(files) {
    if (!files || files.length === 0) return;

	const incomingFiles = Array.from(files).filter(file => !stagedFiles.some(existing => existing.name === file.name && existing.size === file.size));
	if (!incomingFiles.length) { window.DropLockAPI?.showToast?.('Those files are already staged.', 'info'); return; }
	const oversized = incomingFiles.find(file => file.size > 2 * 1024 * 1024 * 1024);
	if (oversized) { window.DropLockAPI?.showToast?.(`"${oversized.name}" exceeds the 2 GB transfer limit.`, 'error'); return; }
    await showFilesStaged(incomingFiles);

    // Add to state safely converting FileList to Array
    stagedFiles = [...stagedFiles, ...incomingFiles];

    // Update button visual
    uploadBtn.innerText = 'ADD_MORE_FILES';
    uploadBtn.style.color = 'var(--bg-dark)';
    uploadBtn.style.background = 'var(--cyan)';
    uploadBtn.style.borderColor = 'var(--cyan)';

    renderStagedFiles();
    showScanButtonIfReady();
    updateStepIndicator();
}

function renderStagedFiles() {
    stagedContainer.innerHTML = '';
    
    stagedFiles.forEach((file, index) => {
        const item = document.createElement('div');
        item.className = 'file-item';
        
        item.innerHTML = `
              <div class="file-icon-box">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--blue)" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              </div>
              <div class="file-info">
				<span class="file-name">${escapeMarkup(file.name)}</span>
                <span class="file-meta">${formatBytes(file.size)}</span>
              </div>
              <div class="file-actions">
                <button class="file-action-btn download-staged" data-index="${index}" title="Download"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></button>
                <button class="file-action-btn delete staged-file-remove" data-index="${index}" title="Delete"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg></button>
              </div>
        `;
        stagedContainer.appendChild(item);
    });
    
    // Update main transfer button text
    if (transferStartBtn) {
        if (!selectedDevice) {
            transferStartBtn.innerText = 'TRANSFER';
        } else {
            transferStartBtn.innerText = stagedFiles.length > 1 ? 'TRANSFER_ALL' : 'TRANSFER';
        }
    }

    // Handle downloads
    const downloadBtns = stagedContainer.querySelectorAll('.download-staged');
    downloadBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const idx = parseInt(e.currentTarget.getAttribute('data-index'));
            const file = stagedFiles[idx];
            const url = URL.createObjectURL(file);
            const a = document.createElement('a');
            a.href = url;
            a.download = file.name;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        });
    });

    // Handle removes
    const removeBtns = stagedContainer.querySelectorAll('.staged-file-remove');
    removeBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const idx = parseInt(e.currentTarget.getAttribute('data-index'));
            stagedFiles.splice(idx, 1);
            if (stagedFiles.length === 0) {
               uploadBtn.innerText = 'UPLOAD_FILES';
               uploadBtn.style.color = 'var(--cyan)';
               uploadBtn.style.background = 'transparent';
               uploadBtn.style.borderColor = 'var(--cyan)';
               resetSelectedDevice();
            }
            renderStagedFiles();
            if (transferStartBtn) transferStartBtn.disabled = stagedFiles.length === 0;
            if (transferCancelBtn) {
                if (stagedFiles.length > 0) transferCancelBtn.classList.remove('is-hidden');
                else transferCancelBtn.classList.add('is-hidden');
            }
            showScanButtonIfReady();
            updateStepIndicator();
        });
    });

    // Handle cancel button visibility
    if (transferCancelBtn) {
        if (stagedFiles.length > 0) transferCancelBtn.classList.remove('is-hidden');
        else transferCancelBtn.classList.add('is-hidden');
    }
}

if (uploadBtn && fileInput && dropZone) {
    uploadBtn.addEventListener('click', () => {
        fileInput.click();
    });
    
    fileInput.addEventListener('change', (e) => {
        processFiles(e.target.files);
        fileInput.value = ''; 
    });
    
    // Prevent default browser drop anywhere
    window.addEventListener('dragover', e => e.preventDefault(), false);
    window.addEventListener('drop', e => e.preventDefault(), false);
    
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });
    
    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.add('drag-over'), false);
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.remove('drag-over'), false);
    });
    
    dropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        processFiles(files);
    });
}

async function startTransfer(filesToTransfer = null) {
  const targetFiles = filesToTransfer || stagedFiles;
  if (!selectedDevice || targetFiles.length === 0 || !transferProgressBar || !transferProgressText) return;

  clearTransferProgress();
  transferProgressWrap.classList.remove('is-hidden');
  if (transferCancelBtn) {
    transferCancelBtn.classList.remove('is-hidden');
    transferCancelBtn.innerText = 'STOP_TRANSFER';
  }
  transferStartBtn.disabled = true;
  transferStartBtn.innerText = targetFiles.length > 1 ? 'TRANSFERRING_ALL' : 'TRANSFERRING';
  transferAbortController = new AbortController();

  const totalBytes = targetFiles.reduce((sum, file) => sum + file.size, 0);
  const totalLabel = formatBytes(totalBytes);
  transferProgressText.innerText = `TRANSFER_TO_${selectedDevice.deviceName}... 0% // ${totalLabel}`;
  transferPercent = 0;
  transferProgressBar.style.width = `${transferPercent}%`;

  try {
    const formData = new FormData();
    formData.append('senderSessionId', mySessionId);
    formData.append('senderName', myDeviceName);
    formData.append('targetSessionId', selectedDevice.sessionId);
    formData.append('targetName', selectedDevice.deviceName);
    targetFiles.forEach(file => formData.append('files', file));

    const res = await postFormDataWithUploadProgress('/api/transfers', formData, {
      signal: transferAbortController.signal,
      onUploadProgress: (event) => {
        if (event.lengthComputable) {
          transferPercent = Math.min(100, Math.round((event.loaded / event.total) * 100));
          transferProgressBar.style.width = `${transferPercent}%`;
          const status = transferPercent >= 100 ? 'FINALIZING_TRANSFER' : `TRANSFER_TO_${selectedDevice.deviceName}`;
          transferProgressText.innerText = `${status}... ${transferPercent}% // ${totalLabel}`;
          return;
        }

        transferProgressText.innerText = `TRANSFER_TO_${selectedDevice.deviceName}... ${formatBytes(event.loaded)} SENT // ${totalLabel}`;
      }
    });

    if (!res.ok) {
      if (res.status === 410) {
        resetSelectedDevice();
        throw new Error('Target device is now offline. Scan again.');
      }
      throw new Error(`Transfer failed (${res.status})`);
    }

    transferPercent = 100;
    transferProgressBar.style.width = '100%';
    transferProgressText.innerText = `TRANSFER_TO_${selectedDevice.deviceName}... 100% // ${totalLabel}`;
    transferStartBtn.innerText = 'TRANSFER_COMPLETE';

    if (transferResult && transferResultText) {
      transferResultText.innerText = `TRANSFER_COMPLETE // ${targetFiles.length} FILE${targetFiles.length > 1 ? 'S' : ''} SENT TO ${selectedDevice.deviceName}`;
      transferResult.classList.remove('is-hidden');
    }

    transferComplete = true;
    updateStepIndicator();
  } catch (err) {
    transferProgressText.innerText = err.name === 'AbortError' ? 'TRANSFER_STOPPED' : `TRANSFER_FAILED // ${err.message}`;
    transferStartBtn.disabled = false;
    transferStartBtn.innerText = targetFiles.length > 1 ? 'TRANSFER_ALL' : 'TRANSFER';
  } finally {
    transferAbortController = null;
    if (transferCancelBtn) transferCancelBtn.innerText = 'CANCEL_SESSION';
  }
}

function cancelTransfer() {
  if (transferAbortController || transferTimer) {
    if (transferAbortController) {
      transferAbortController.abort();
    }
    if (transferTimer) {
      clearInterval(transferTimer);
      transferTimer = null;
    }
    if (transferProgressText) {
      transferProgressText.innerText = 'TRANSFER_STOPPED';
      setTimeout(() => {
        if (!transferTimer && transferProgressWrap) transferProgressWrap.classList.add('is-hidden');
        if (transferStartBtn) {
          transferStartBtn.disabled = false;
          transferStartBtn.innerText = stagedFiles.length > 1 ? 'TRANSFER_ALL' : 'TRANSFER';
        }
      }, 1000);
    }
    transferAbortController = null;
    if (transferCancelBtn) transferCancelBtn.innerText = 'CANCEL_SESSION';
    return;
  }

  // Otherwise, reset the whole session
  stagedFiles = [];
  resetSelectedDevice();
  renderStagedFiles();
  
  uploadBtn.innerText = 'UPLOAD_FILES';
  uploadBtn.style.color = 'var(--cyan)';
  uploadBtn.style.background = 'transparent';
  uploadBtn.style.borderColor = 'var(--cyan)';

  clearTransferProgress();
  if (transferProgressText) {
    transferProgressText.innerText = 'SESSION_RESET';
    transferProgressWrap.classList.remove('is-hidden');
    setTimeout(() => {
      if (transferProgressWrap) transferProgressWrap.classList.add('is-hidden');
    }, 1000);
  }
}

if (transferStartBtn) {
  transferStartBtn.addEventListener('click', () => startTransfer());
}

if (transferCancelBtn) {
  transferCancelBtn.addEventListener('click', cancelTransfer);
}

if (unselectDeviceBtn) {
  unselectDeviceBtn.addEventListener('click', resetSelectedDevice);
}

// --- New Scan Button + Radar Overlay Logic ---
const scanBtn = document.getElementById('scan-btn');
const scanOverlay = document.getElementById('scan-overlay');
const scanCancelBtn = document.getElementById('scan-cancel-btn');
const radarUsersGroup = document.getElementById('radar-users');
const radarSearchInput = document.getElementById('radar-search-input');
const radarSearchBtn = document.getElementById('radar-search-btn');
const radarSearchResults = document.getElementById('radar-search-results');
const radarListWrap = document.getElementById('radar-list-fallback');
const radarListItems = document.getElementById('radar-list-items');
const MAX_RADAR_USERS = 5;
let discoverablePeers = [];

function setScanStatus(text) {
  if (scanStatusTextEl) {
    scanStatusTextEl.innerText = text;
  }
}

function selectRadarDevice(device) {
  applySelectedDevice(device);
  setScanStatus(`SELECTED_DEVICE: ${device.deviceName}`);
}

function renderRadarDeviceList(devices, emptyText = 'NO_ONLINE_DEVICES_FOUND') {
  if (!radarListWrap || !radarListItems) return;

  radarListItems.innerHTML = '';

  if (devices.length === 0) {
    radarListItems.innerHTML = '';
    radarListWrap.classList.add('is-hidden');
    return;
  }

  devices.forEach(device => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'radar-list-item';
    item.innerText = device.deviceName;
    item.addEventListener('click', () => selectRadarDevice(device));
    radarListItems.appendChild(item);
  });

  radarListWrap.classList.remove('is-hidden');
}

function renderRadarSearchResults(matches, emptyText = 'NO_MATCHING_DEVICES') {
  renderRadarDeviceList(matches, emptyText);
}

function searchRadarDevices() {
  const query = radarSearchInput ? radarSearchInput.value.trim().toLowerCase() : '';
  const radarVisualWrapper = document.querySelector('.radar-visual-wrapper');

  if (!query) {
    if (radarVisualWrapper) radarVisualWrapper.classList.remove('is-hidden');
    renderRadarDeviceList(discoverablePeers, discoverablePeers.length ? 'TYPE_A_DEVICE_NAME' : 'NO_ONLINE_DEVICES_FOUND');
    if (radarListWrap && discoverablePeers.length === 0) radarListWrap.classList.add('is-hidden');
    return;
  }

  if (radarVisualWrapper) radarVisualWrapper.classList.add('is-hidden');
  const matches = discoverablePeers.filter(device => (
    (device.deviceName || '').toLowerCase().includes(query)
  ));
  renderRadarSearchResults(matches);
}

function resetRadarSearch() {
  if (radarSearchInput) radarSearchInput.value = '';
  if (radarSearchResults) {
    radarSearchResults.innerHTML = '';
    radarSearchResults.classList.add('is-hidden');
  }
  if (radarListItems) radarListItems.innerHTML = '';
  if (radarListWrap) radarListWrap.classList.add('is-hidden');
  const radarVisualWrapper = document.querySelector('.radar-visual-wrapper');
  if (radarVisualWrapper) radarVisualWrapper.classList.remove('is-hidden');
}

async function getDiscoverablePeers() {
  const fetchFn = window.DropLockAPI?.fetchWithRetry || fetch;
  const res = await fetchFn(apiUrl(`/api/devices/online?excludeSessionId=${encodeURIComponent(mySessionId)}`));
  if (!res.ok) {
    const err = new Error(`scan failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  const body = await res.json();
  const devices = Array.isArray(body.devices) ? body.devices : [];
  return devices.map(device => ({
    sessionId: device.sessionId,
    deviceName: device.deviceName,
    ring: Math.floor(Math.random() * 4) + 1
  }));
}

const ringRadii = [82, 64, 46, 28];
let scanAnimFrame = null;
let scanActive = false;
let userNodes = [];
let userTimers = [];

async function startScan() {
  if (!radarUsersGroup) return;

  if (scanAnimFrame) {
    cancelAnimationFrame(scanAnimFrame);
    scanAnimFrame = null;
  }
  userTimers.forEach(t => clearTimeout(t));
  userTimers = [];

  scanActive = true;
  if (scanOverlay) scanOverlay.classList.add('active');
  setScanStatus('Looking for online devices…');
  resetRadarSearch();
  await registerPresence();
  await new Promise((resolve) => setTimeout(resolve, 600));
  
  // Clear previous users
  radarUsersGroup.innerHTML = '';
  userNodes = [];
  
  try {
    const onlineUsers = await getDiscoverablePeers();
    if (!scanActive) return;
    discoverablePeers = onlineUsers;

    if (onlineUsers.length === 0) {
      setScanStatus('No other devices are online right now. Keep this page open and scan again.');
      renderRadarDeviceList([], 'NO_ONLINE_DEVICES_FOUND');
      return;
    }

    const shuffled = [...onlineUsers].sort(() => Math.random() - 0.5);
    const radarUsers = shuffled.slice(0, MAX_RADAR_USERS);
    
    // Create a pool of available slots per ring to prevent overlap.
    const ringSlots = [
      { radius: 82, count: 14, current: 0 },
      { radius: 64, count: 12, current: 0 },
      { radius: 46, count: 8, current: 0 },
      { radius: 28, count: 6, current: 0 }
    ];

    radarUsers.forEach((user, i) => {
      // Pick a ring with available slots, or fallback to busiest if full
      let ringIndex = user.ring - 1;
      if (ringSlots[ringIndex].current >= ringSlots[ringIndex].count) {
        ringIndex = ringSlots.findIndex(r => r.current < r.count);
        if (ringIndex === -1) ringIndex = i % 4; // all full, just distribute
      }
      
      const slotIndex = ringSlots[ringIndex].current++;
      const angle = (slotIndex / ringSlots[ringIndex].count) * Math.PI * 2 + (Math.random() * 0.2); // grid + slight jitter

      const timer = setTimeout(() => {
        if (!scanActive) return;
        addUserToRadar(user, ringRadii[ringIndex], angle);
      }, 700 + i * 400);
      userTimers.push(timer);
    });

    setScanStatus(`${onlineUsers.length} device${onlineUsers.length === 1 ? '' : 's'} online`);
    renderRadarDeviceList(shuffled);

    if (onlineUsers.length > MAX_RADAR_USERS && scanStatusTextEl) {
      scanStatusTextEl.innerHTML += `<br><span style="font-size: 0.6rem; color: var(--text-muted);">DISPLAYING_${MAX_RADAR_USERS}_OF_${onlineUsers.length}_ON_RADAR</span>`;
    }
    animateUsers();
  } catch (err) {
    const msg = friendlyError(err, 'Could not scan for devices. Check your connection and try again.');
    setScanStatus(msg);
    renderRadarDeviceList([], msg);
    notifyError(err, msg);
  }
}

function addUserToRadar(user, radius, startAngle) {
  const cx = 100;
  const cy = 100;
  const speed = (0.2 + Math.random() * 0.3) * (Math.random() > 0.5 ? 1 : -1); 
  
  // Calculate initial position
  const x = cx + radius * Math.cos(startAngle);
  const y = cy + radius * Math.sin(startAngle);
  
  // Create SVG group
  const ns = 'http://www.w3.org/2000/svg';
  const g = document.createElementNS(ns, 'g');
  g.setAttribute('class', 'radar-user-group appearing');

  // Outer pulse ring
  const pulseRing = document.createElementNS(ns, 'circle');
  pulseRing.setAttribute('cx', x);
  pulseRing.setAttribute('cy', y);
  pulseRing.setAttribute('r', '18');
  pulseRing.setAttribute('class', 'radar-user-ring');
  // randomize pulse timing
  pulseRing.style.animationDelay = (Math.random() * 2).toFixed(1) + 's';
  g.appendChild(pulseRing);

  // Main dot
  const circle = document.createElementNS(ns, 'circle');
  circle.setAttribute('cx', x);
  circle.setAttribute('cy', y);
  circle.setAttribute('r', '6');
  circle.setAttribute('class', 'radar-user-circle');
  g.appendChild(circle);

  radarUsersGroup.appendChild(g);

  // Name Label
  const text = document.createElementNS(ns, 'text');
  text.setAttribute('x', x);
  text.setAttribute('y', y + 30); // Position below the circle
  text.setAttribute('class', 'radar-user-name');
  text.textContent = user.deviceName;
  g.appendChild(text);

  // Click interaction
  g.style.cursor = 'pointer';
  g.style.pointerEvents = 'all';
  g.addEventListener('click', () => {
    selectRadarDevice(user);
  });

  // Store node data for orbit animation
  userNodes.push({
    group: g,
    circle: circle,
    pulseRing: pulseRing,
    text: text,
    cx: cx,
    cy: cy,
    radius: radius,
    angle: startAngle,
    speed: speed * 0.002, // radians per frame (reduced from 0.004)
  });
}

function animateUsers() {
  if (!scanActive) return;
  
  userNodes.forEach(node => {
    node.angle += node.speed;
    
    const x = node.cx + node.radius * Math.cos(node.angle);
    const y = node.cy + node.radius * Math.sin(node.angle);
    
    node.circle.setAttribute('cx', x);
    node.circle.setAttribute('cy', y);
    node.pulseRing.setAttribute('cx', x);
    node.pulseRing.setAttribute('cy', y);
    node.text.setAttribute('x', x);
    node.text.setAttribute('y', y + 30);
  });
  
  scanAnimFrame = requestAnimationFrame(animateUsers);
}

function stopScan() {
  scanActive = false;
  if (scanOverlay) scanOverlay.classList.remove('active');
  discoverablePeers = [];
  resetRadarSearch();
  if (radarListWrap) radarListWrap.classList.add('is-hidden');
  
  if (scanAnimFrame) {
    cancelAnimationFrame(scanAnimFrame);
    scanAnimFrame = null;
  }
  userTimers.forEach(t => clearTimeout(t));
  userTimers = [];
  
  if (radarUsersGroup) {
    radarUsersGroup.innerHTML = '';
  }
  userNodes = [];
}

if (scanBtn) {
  scanBtn.addEventListener('click', startScan);
}

if (scanCancelBtn) {
  scanCancelBtn.addEventListener('click', stopScan);
}

if (radarSearchBtn) {
  radarSearchBtn.addEventListener('click', searchRadarDevices);
}

if (radarSearchInput) {
  radarSearchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      searchRadarDevices();
    }
  });
  radarSearchInput.addEventListener('input', searchRadarDevices);
}

// ESC key to close scan overlay
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && scanActive) {
    stopScan();
  }
});
startPresenceLoop();
startInboxLoop();
showScanButtonIfReady();
updateStepIndicator();
if (radarUsersGroup) startScan();

let devicePollTimer = null;
async function refreshOnlineDevicesQuietly() {
  if (!foundDevicesList && !radarUsersGroup && !scanStatusTextEl) return;
  try {
    await registerPresence();
    const devices = await getDiscoverablePeers();
    discoverablePeers = devices;
    if (devices.length) {
      renderRadarDeviceList(devices);
      if (!scanActive) setScanStatus(`${devices.length} device${devices.length === 1 ? '' : 's'} online`);
    }
  } catch (_) {}
}
if (radarUsersGroup || foundDevicesList) {
	devicePollTimer = setInterval(() => { if (!document.hidden) refreshOnlineDevicesQuietly(); }, 8000);
}
