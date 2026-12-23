/* ============================================================
       1. Interactive Water Ripple & Bubble Canvas
       ============================================================ */
    const canvas = document.getElementById('waterCanvas');
    const ctx = canvas.getContext('2d');
    let width, height;
    const ripples = [];
    const particles = [];

    function resize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resize);
    resize();

    for (let i = 0; i < 42; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2 + 0.6,
        vy: -(Math.random() * 0.45 + 0.14),
        vx: (Math.random() - 0.5) * 0.25,
        alpha: Math.random() * 0.4 + 0.1
      });
    }

    function addRipple(x, y, maxRadius = 115) {
      ripples.push({ x, y, r: 4, maxR: maxRadius, alpha: 0.4 });
    }

    let lastMove = 0;
    window.addEventListener('mousemove', (e) => {
      const now = Date.now();
      if (now - lastMove > 85) {
        addRipple(e.clientX, e.clientY, 75);
        lastMove = now;
      }
    });

    window.addEventListener('click', (e) => {
      addRipple(e.clientX, e.clientY, 145);
    });

    function animate() {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 229, 255, ${p.alpha})`;
        ctx.fill();
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 1.65;
        rp.alpha *= 0.962;

        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0, 229, 255, ${rp.alpha})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        if (rp.alpha < 0.015 || rp.r > rp.maxR) {
          ripples.splice(i, 1);
        }
      }

      requestAnimationFrame(animate);
    }
    animate();

    /* ============================================================
       2. Editable Targets, Hydration & Health Logs
       ============================================================ */
    const TARGETS_KEY = 'milan_health_targets_v1';
    const WATER_KEY = 'milan_health_water_today_v1';
    const LOGS_KEY = 'milan_health_logs_v1';

    const goalProtein = document.getElementById('goalProtein');
    const goalCarbs = document.getElementById('goalCarbs');
    const goalWater = document.getElementById('goalWater');
    const logProtein = document.getElementById('logProtein');
    const logCarbs = document.getElementById('logCarbs');
    const healthDate = document.getElementById('healthDate');
    const sleepHours = document.getElementById('sleepHours');
    const foodNotes = document.getElementById('foodNotes');
    const healthNotes = document.getElementById('healthNotes');
    const recoverySlider = document.getElementById('recoverySlider');
    const recoveryValue = document.getElementById('recoveryValue');
    const recoveryLabel = document.getElementById('recoveryLabel');
    const healthLogsList = document.getElementById('healthLogsList');
    const searchHealth = document.getElementById('searchHealth');
    const toast = document.getElementById('toast');

    const todayStr = new Date().toISOString().split('T')[0];
    healthDate.value = todayStr;

    let toastTimer;
    function showToast(msg) {
      toast.textContent = msg;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
    }

    // Load & Save Daily Targets
    function loadTargets() {
      try {
        const saved = JSON.parse(localStorage.getItem(TARGETS_KEY));
        if (saved) {
          goalProtein.value = saved.protein ?? 130;
          goalCarbs.value = saved.carbs ?? 320;
          goalWater.value = saved.water ?? 3500;
        }
      } catch {}
    }

    function saveTargets() {
      const targets = {
        protein: Math.max(0, Number(goalProtein.value) || 0),
        carbs: Math.max(0, Number(goalCarbs.value) || 0),
        water: Math.max(0, Number(goalWater.value) || 0)
      };
      localStorage.setItem(TARGETS_KEY, JSON.stringify(targets));
      updateProgressBars();
    }

    [goalProtein, goalCarbs, goalWater].forEach((el) => {
      el.addEventListener('input', saveTargets);
    });

    // Hydration state keyed by today's date
    function getWaterToday() {
      try {
        const data = JSON.parse(localStorage.getItem(WATER_KEY));
        if (data && data.date === todayStr) return Number(data.ml) || 0;
      } catch {}
      return 0;
    }

    function setWaterToday(ml) {
      const clamped = Math.max(0, ml);
      localStorage.setItem(WATER_KEY, JSON.stringify({ date: todayStr, ml: clamped }));
      updateProgressBars();
    }

    function updateProgressBars() {
      const gp = Number(goalProtein.value) || 1;
      const gc = Number(goalCarbs.value) || 1;
      const gw = Number(goalWater.value) || 1;

      const curP = Number(logProtein.value) || 0;
      const curC = Number(logCarbs.value) || 0;
      const curW = getWaterToday();

      document.getElementById('proteinStatus').innerHTML = `${curP} <span>/ ${goalProtein.value || 0} g</span>`;
      document.getElementById('carbsStatus').innerHTML = `${curC} <span>/ ${goalCarbs.value || 0} g</span>`;
      document.getElementById('waterStatus').innerHTML = `${curW} <span>/ ${goalWater.value || 0} ml</span>`;

      document.getElementById('proteinBar').style.width = `${Math.min(100, (curP / gp) * 100)}%`;
      document.getElementById('carbsBar').style.width = `${Math.min(100, (curC / gc) * 100)}%`;
      document.getElementById('waterBar').style.width = `${Math.min(100, (curW / gw) * 100)}%`;
    }

    logProtein.addEventListener('input', updateProgressBars);
    logCarbs.addEventListener('input', updateProgressBars);

    document.getElementById('add250Btn').addEventListener('click', () => {
      setWaterToday(getWaterToday() + 250);
      showToast('+250ml water added');
    });

    document.getElementById('add500Btn').addEventListener('click', () => {
      setWaterToday(getWaterToday() + 500);
      showToast('+500ml water added');
    });

    document.getElementById('sub250Btn').addEventListener('click', () => {
      setWaterToday(getWaterToday() - 250);
    });

    document.getElementById('resetWaterBtn').addEventListener('click', () => {
      setWaterToday(0);
      showToast('Hydration reset for today');
    });

    // Quick Ingredient Insertion
    document.querySelectorAll('.ing-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const food = btn.getAttribute('data-food');
        const cur = foodNotes.value.trim();
        if (!cur) {
          foodNotes.value = food;
        } else if (foodNotes.value.endsWith('\n') || foodNotes.value.endsWith(',')) {
          foodNotes.value += (foodNotes.value.endsWith(',') ? ' ' : '') + food;
        } else {
          foodNotes.value += `, ${food}`;
        }
        foodNotes.focus();
      });
    });

    // Recovery Slider
    const recoveryMap = {
      1: ['Drained', '#ff5c77'],
      2: ['Very Low', '#ff5c77'],
      3: ['Low', '#ffb800'],
      4: ['Slightly Tired', '#ffb800'],
      5: ['Okay', '#ffb800'],
      6: ['Decent', '#00e5ff'],
      7: ['Good Recovery', '#00f5a0'],
      8: ['Strong & Fresh', '#00f5a0'],
      9: ['Peak Energy', '#00f5a0'],
      10: ['Fully Charged', '#00f5a0']
    };

    function updateRecoveryUI(val) {
      const [label, color] = recoveryMap[Number(val)] || ['Good', '#00f5a0'];
      recoveryValue.textContent = val;
      recoveryValue.style.color = color;
      recoveryLabel.textContent = label;
      recoveryLabel.style.color = color;
      recoveryLabel.style.background = `${color}22`;
    }

    recoverySlider.addEventListener('input', (e) => updateRecoveryUI(e.target.value));
    updateRecoveryUI(recoverySlider.value);

    // Storage for Logs
    function getHealthLogs() {
      try {
        return JSON.parse(localStorage.getItem(LOGS_KEY)) || [];
      } catch {
        return [];
      }
    }

    function saveHealthLogs(logs) {
      localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
    }

    function escapeHTML(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function renderHealthLogs() {
      const logs = getHealthLogs();
      const q = searchHealth.value.trim().toLowerCase();
      const filtered = logs.filter((entry) => {
        if (!q) return true;
        return [entry.date, entry.foods, entry.notes, entry.couldntLog ? 'missed couldnt log' : '']
          .join(' ')
          .toLowerCase()
          .includes(q);
      });

      if (filtered.length === 0) {
        healthLogsList.innerHTML = `<div class="empty-state">${
          logs.length === 0 ? 'No health logs yet. Start logging your meals and hydration above.' : 'No logs match your search.'
        }</div>`;
        return;
      }

      healthLogsList.innerHTML = filtered.map((entry) => {
        if (entry.couldntLog) {
          return `
            <article class="log-card is-missed">
              <div class="log-head">
                <div class="log-date-group">
                  <span class="log-date">${escapeHTML(entry.date)}</span>
                  <span class="pill pill-missed">Couldn't Log</span>
                  <span class="pill pill-water">${entry.water || 0} ml water</span>
                </div>
                <button type="button" class="delete-btn" onclick="deleteHealthLog('${entry.id}')">Delete</button>
              </div>
              <div class="log-foods">${escapeHTML(entry.foods || "Couldn't log meals today.")}</div>
              ${entry.notes ? `<div class="log-notes"><strong>Note:</strong> ${escapeHTML(entry.notes)}</div>` : ''}
            </article>
          `;
        }

        return `
          <article class="log-card">
            <div class="log-head">
              <div class="log-date-group">
                <span class="log-date">${escapeHTML(entry.date)}</span>
                ${entry.protein !== '' ? `<span class="pill pill-protein">${entry.protein}g Protein</span>` : ''}
                ${entry.carbs !== '' ? `<span class="pill pill-carbs">${entry.carbs}g Carbs</span>` : ''}
                <span class="pill pill-water">${entry.water || 0} ml</span>
                ${entry.sleep !== '' ? `<span class="pill pill-sleep">${entry.sleep}h Sleep</span>` : ''}
              </div>
              <button type="button" class="delete-btn" onclick="deleteHealthLog('${entry.id}')">Delete</button>
            </div>
            <div class="log-foods">${escapeHTML(entry.foods || 'No food notes entered.')}</div>
            <div class="log-notes">
              <strong>Energy/Recovery:</strong> ${entry.recovery}/10
              ${entry.notes ? ` &nbsp;&bull;&nbsp; <strong>Notes:</strong> ${escapeHTML(entry.notes)}` : ''}
            </div>
          </article>
        `;
      }).join('');
    }

    window.deleteHealthLog = function(id) {
      const updated = getHealthLogs().filter((item) => item.id !== id);
      saveHealthLogs(updated);
      renderHealthLogs();
      showToast('Log removed');
    };

    // Couldn't Log Today Button
    document.getElementById('couldntLogBtn').addEventListener('click', () => {
      const d = healthDate.value || todayStr;
      const entry = {
        id: String(Date.now()),
        date: d,
        couldntLog: true,
        water: getWaterToday(),
        foods: "Couldn't log meals today.",
        notes: healthNotes.value.trim()
      };
      const logs = getHealthLogs();
      logs.unshift(entry);
      saveHealthLogs(logs);
      renderHealthLogs();
      healthNotes.value = '';
      showToast(`Logged "Couldn't Log" for ${d}`);
    });

    // Save Health Log
    document.getElementById('healthForm').addEventListener('submit', (e) => {
      e.preventDefault();

      const fText = foodNotes.value.trim();
      const nText = healthNotes.value.trim();
      if (!fText && !nText && !logProtein.value && !logCarbs.value && !sleepHours.value) {
        showToast('Enter some foods, macros, or sleep before saving');
        return;
      }

      const entry = {
        id: String(Date.now()),
        date: healthDate.value || todayStr,
        couldntLog: false,
        protein: logProtein.value === '' ? '' : Number(logProtein.value),
        carbs: logCarbs.value === '' ? '' : Number(logCarbs.value),
        water: getWaterToday(),
        sleep: sleepHours.value === '' ? '' : Number(sleepHours.value),
        recovery: Number(recoverySlider.value),
        foods: fText,
        notes: nText
      };

      const logs = getHealthLogs();
      logs.unshift(entry);
      saveHealthLogs(logs);
      renderHealthLogs();

      foodNotes.value = '';
      healthNotes.value = '';
      logProtein.value = '';
      logCarbs.value = '';
      sleepHours.value = '';
      recoverySlider.value = 7;
      updateRecoveryUI(7);
      updateProgressBars();
      showToast('Health & nutrition log saved');
    });

    document.getElementById('clearHealthBtn').addEventListener('click', () => {
      setTimeout(() => {
        healthDate.value = todayStr;
        recoverySlider.value = 7;
        updateRecoveryUI(7);
        updateProgressBars();
      }, 0);
    });

    searchHealth.addEventListener('input', renderHealthLogs);

    loadTargets();
    updateProgressBars();
    renderHealthLogs();