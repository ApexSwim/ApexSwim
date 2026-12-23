/* ============================================================
       1. Interactive Water Ripple & Energy Particle Canvas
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

    for (let i = 0; i < 48; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.2 + 0.7,
        vy: -(Math.random() * 0.5 + 0.16),
        vx: (Math.random() - 0.5) * 0.35,
        alpha: Math.random() * 0.45 + 0.12
      });
    }

    function addRipple(x, y, maxRadius = 120) {
      ripples.push({ x, y, r: 4, maxR: maxRadius, alpha: 0.45 });
    }

    let lastMove = 0;
    window.addEventListener('mousemove', (e) => {
      const now = Date.now();
      if (now - lastMove > 75) {
        addRipple(e.clientX, e.clientY, 80);
        lastMove = now;
      }
    });

    window.addEventListener('click', (e) => {
      addRipple(e.clientX, e.clientY, 155);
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
        rp.r += 1.75;
        rp.alpha *= 0.962;

        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0, 229, 255, ${rp.alpha})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();

        if (rp.alpha < 0.015 || rp.r > rp.maxR) {
          ripples.splice(i, 1);
        }
      }

      requestAnimationFrame(animate);
    }
    animate();

    /* ============================================================
       2. Weekly Split Setup (Mon-Fri)
       ============================================================ */
    const weeklySplit = {
      1: 'Lower Body',
      2: 'Upper Body (Back & Biceps)',
      3: 'Core & Mobility',
      4: 'Lower Body',
      5: 'Upper Body (Chest & Triceps)'
    };

    const nowDate = new Date();
    const dayOfWeek = nowDate.getDay(); // 0=Sun, 1=Mon...6=Sat
    const todaySplitTitle = document.getElementById('todaySplitTitle');
    const todayDateLabel = document.getElementById('todayDateLabel');
    const splitSelect = document.getElementById('splitSelect');
    const gymDate = document.getElementById('gymDate');

    gymDate.value = nowDate.toISOString().split('T')[0];

    const dayNamesFull = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    todayDateLabel.textContent = `Today • ${dayNamesFull[dayOfWeek]}`;

    if (weeklySplit[dayOfWeek]) {
      todaySplitTitle.textContent = weeklySplit[dayOfWeek];
      splitSelect.value = weeklySplit[dayOfWeek];
      const activeChip = document.querySelector(`.day-chip[data-day="${dayOfWeek}"]`);
      if (activeChip) {
        activeChip.classList.add('is-today');
        activeChip.querySelector('.day-name').innerHTML = `<span>${dayNamesFull[dayOfWeek]}</span><span class="today-tag">TODAY</span>`;
      }
    } else if (dayOfWeek === 6) {
      todaySplitTitle.textContent = 'Saturday • Pool / Active Recovery';
      splitSelect.value = 'Custom / Extra Session';
    } else {
      todaySplitTitle.textContent = 'Sunday • Full Rest & Recovery';
      splitSelect.value = 'Custom / Extra Session';
    }

    /* ============================================================
       3. Storage, Auto-PR Engine & UI Rendering
       ============================================================ */
    const GYM_STORAGE_KEY = 'milan_gym_logs_v1';
    const gymForm = document.getElementById('gymForm');
    const sessionTime = document.getElementById('sessionTime');
    const workoutNotes = document.getElementById('workoutNotes');
    const effortSlider = document.getElementById('effortSlider');
    const effortValue = document.getElementById('effortValue');
    const effortLabel = document.getElementById('effortLabel');
    const gymFeelingNotes = document.getElementById('gymFeelingNotes');
    const gymLogsList = document.getElementById('gymLogsList');
    const prGrid = document.getElementById('prGrid');
    const searchGymLogs = document.getElementById('searchGymLogs');
    const filterType = document.getElementById('filterType');
    const toast = document.getElementById('toast');

    let toastTimer;
    function showToast(msg) {
      toast.textContent = msg;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
    }

    const effortMap = {
      1: ['Very Light', '#00f5a0'],
      2: ['Easy Warmup', '#00f5a0'],
      3: ['Light', '#00e5ff'],
      4: ['Steady', '#00e5ff'],
      5: ['Moderate', '#00e5ff'],
      6: ['Solid Working Set', '#7ceeff'],
      7: ['Hard', '#ffb800'],
      8: ['Very Hard', '#ffb800'],
      9: ['Near Max', '#ff5c77'],
      10: ['Max Effort / Crushed', '#ff5c77']
    };

    function updateEffortUI(val) {
      const n = Number(val);
      const [label, color] = effortMap[n] || ['Moderate', '#00e5ff'];
      effortValue.textContent = n;
      effortValue.style.color = color;
      effortLabel.textContent = label;
      effortLabel.style.color = color;
      effortLabel.style.background = `${color}22`;
    }

    effortSlider.addEventListener('input', (e) => {
      updateEffortUI(e.target.value);
      effortValue.style.transform = 'scale(1.15)';
      setTimeout(() => (effortValue.style.transform = 'scale(1)'), 140);
    });
    updateEffortUI(effortSlider.value);

    // Quick exercise chips
    document.querySelectorAll('.chip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const snippet = btn.getAttribute('data-insert');
        const cur = workoutNotes.value;
        if (!cur) workoutNotes.value = snippet;
        else workoutNotes.value = cur + (cur.endsWith('\n') ? '' : '\n') + snippet;
        workoutNotes.focus();
      });
    });

    // Feel tags
    const selectedFeels = new Set();
    document.querySelectorAll('#gymFeelTags .feel-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        const f = pill.getAttribute('data-feel');
        if (selectedFeels.has(f)) {
          selectedFeels.delete(f);
          pill.classList.remove('active');
        } else {
          selectedFeels.add(f);
          pill.classList.add('active');
        }
      });
    });

    document.getElementById('clearGymBtn').addEventListener('click', () => {
      setTimeout(() => {
        gymDate.value = new Date().toISOString().split('T')[0];
        effortSlider.value = 6;
        updateEffortUI(6);
        selectedFeels.clear();
        document.querySelectorAll('#gymFeelTags .feel-pill').forEach((p) => p.classList.remove('active'));
      }, 0);
    });

    function getGymLogs() {
      try {
        return JSON.parse(localStorage.getItem(GYM_STORAGE_KEY)) || [];
      } catch {
        return [];
      }
    }

    function saveGymLogs(logs) {
      localStorage.setItem(GYM_STORAGE_KEY, JSON.stringify(logs));
    }

    function normalizeLiftName(raw) {
      return raw
        .replace(/^[\-\*\d\.\)\s]+/, '')
        .replace(/\(.*?\)/g, '')
        .replace(/[:\-–—@]+$/g, '')
        .trim()
        .replace(/\s+/g, ' ');
    }

    // Scans completed workout notes for weights like "80kg", "80 kg", "185lbs", "185 lb"
    function extractPRs(logs) {
      const prs = new Map();
      const chronological = [...logs].filter((l) => !l.missed).reverse();

      for (const entry of chronological) {
        const lines = (entry.workout || '').split(/\r?\n/);
        for (const line of lines) {
          const matches = [...line.matchAll(/(\+?\d+(?:\.\d+)?)\s*(kg|kgs|lb|lbs)\b/gi)];
          if (matches.length === 0) continue;

          // Find highest weight mentioned on this line
          let bestVal = -1;
          let bestUnit = 'kg';
          for (const m of matches) {
            const num = parseFloat(m[1]);
            if (!isNaN(num) && num > bestVal) {
              bestVal = num;
              bestUnit = m[2].toLowerCase().startsWith('lb') ? 'lbs' : 'kg';
            }
          }

          if (bestVal <= 0) continue;

          const firstMatchIdx = line.indexOf(matches[0][0]);
          let liftLabel = normalizeLiftName(line.slice(0, firstMatchIdx));
          if (!liftLabel || liftLabel.length < 2) {
            liftLabel = entry.split || 'Lift';
          }
          if (liftLabel.length > 34) {
            liftLabel = liftLabel.slice(0, 34).trim() + '…';
          }

          const key = liftLabel.toLowerCase();
          const prev = prs.get(key);
          if (!prev || bestVal > prev.weight) {
            prs.set(key, {
              lift: liftLabel,
              weight: bestVal,
              unit: bestUnit,
              date: entry.date,
              context: line.trim()
            });
          }
        }
      }

      return Array.from(prs.values()).sort((a, b) => b.weight - a.weight);
    }

    function renderPRs(logs, newlyHitLifts = new Set()) {
      const prList = extractPRs(logs);
      document.getElementById('prCount').textContent = prList.length;

      if (prList.length === 0) {
        prGrid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1; padding: 1.2rem;">
          No PRs detected yet. Log a workout with weights (like <code>Squat 90kg</code> or <code>Bench Press 60kg</code>) to start tracking PRs automatically.
        </div>`;
        return;
      }

      prGrid.innerHTML = prList.map((pr) => {
        const isFresh = newlyHitLifts.has(pr.lift.toLowerCase());
        return `
          <div class="pr-card ${isFresh ? 'pr-updated' : ''}">
            <div class="pr-lift">${escapeHTML(pr.lift)}</div>
            <div class="pr-weight">${pr.weight} ${escapeHTML(pr.unit)}</div>
            <div class="pr-meta">Set on ${escapeHTML(pr.date)}</div>
          </div>
        `;
      }).join('');
    }

    function updateStats(logs) {
      const completed = logs.filter((l) => !l.missed);
      const missed = logs.filter((l) => l.missed);

      document.getElementById('completedCount').textContent = completed.length;
      document.getElementById('missedCount').textContent = missed.length;

      if (completed.length > 0) {
        const avg = completed.reduce((sum, item) => sum + (Number(item.effort) || 0), 0) / completed.length;
        document.getElementById('avgGymRpe').textContent = avg.toFixed(1);
      } else {
        document.getElementById('avgGymRpe').textContent = '—';
      }
    }

    function escapeHTML(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function renderLogs(logs, newlyHitLifts = new Set()) {
      updateStats(logs);
      renderPRs(logs, newlyHitLifts);

      const q = searchGymLogs.value.trim().toLowerCase();
      const mode = filterType.value;

      const filtered = logs.filter((entry) => {
        if (mode === 'completed' && entry.missed) return false;
        if (mode === 'missed' && !entry.missed) return false;
        if (!q) return true;
        const blob = [
          entry.date,
          entry.split,
          entry.time,
          entry.workout,
          entry.feeling,
          ...(entry.feelTags || []),
          entry.missed ? 'missed' : 'completed'
        ].join(' ').toLowerCase();
        return blob.includes(q);
      });

      if (filtered.length === 0) {
        gymLogsList.innerHTML = `<div class="empty-state">${
          logs.length === 0
            ? 'No gym sessions or missed days logged yet.'
            : 'No entries match your current filter.'
        }</div>`;
        return;
      }

      gymLogsList.innerHTML = filtered.map((entry) => {
        if (entry.missed) {
          return `
            <article class="log-card is-missed" data-id="${entry.id}">
              <div class="log-head">
                <div class="log-date-group">
                  <span class="log-date">${escapeHTML(entry.date)}</span>
                  <span class="missed-pill">Missed Session</span>
                  ${entry.split ? `<span class="meta-pill">${escapeHTML(entry.split)}</span>` : ''}
                </div>
                <button type="button" class="delete-btn" onclick="deleteGymLog('${entry.id}')">Delete</button>
              </div>
              <div class="log-sets">${escapeHTML(entry.workout || 'Did not make it to the gym.')}</div>
              ${entry.feeling ? `<div class="log-feeling"><strong>Note:</strong> ${escapeHTML(entry.feeling)}</div>` : ''}
            </article>
          `;
        }

        const tagsHtml = (entry.feelTags && entry.feelTags.length > 0)
          ? `<div style="margin-bottom:0.35rem;">${entry.feelTags.map((t) => `<span class="meta-pill" style="margin-right:0.35rem; margin-bottom:0.25rem; display:inline-block;">${escapeHTML(t)}</span>`).join('')}</div>`
          : '';

        const prBadges = (entry.newPRs && entry.newPRs.length > 0)
          ? `<span class="pr-badge-pill">NEW PR: ${entry.newPRs.map(escapeHTML).join(', ')}</span>`
          : '';

        return `
          <article class="log-card" data-id="${entry.id}">
            <div class="log-head">
              <div class="log-date-group">
                <span class="log-date">${escapeHTML(entry.date)}</span>
                ${entry.split ? `<span class="meta-pill">${escapeHTML(entry.split)}</span>` : ''}
                ${entry.time ? `<span class="meta-pill">${escapeHTML(entry.time)}</span>` : ''}
                <span class="rpe-pill">Effort: ${entry.effort}/10</span>
                ${prBadges}
              </div>
              <button type="button" class="delete-btn" onclick="deleteGymLog('${entry.id}')">Delete</button>
            </div>
            <div class="log-sets">${escapeHTML(entry.workout || 'No workout notes written.')}</div>
            <div class="log-feeling">
              ${tagsHtml}
              ${entry.feeling ? `<strong>How I felt:</strong> ${escapeHTML(entry.feeling)}` : ''}
            </div>
          </article>
        `;
      }).join('');
    }

    window.deleteGymLog = function(id) {
      const updated = getGymLogs().filter((item) => item.id !== id);
      saveGymLogs(updated);
      renderLogs(updated);
      showToast('Gym entry removed');
    };

    // Missed Gym Button
    document.getElementById('logMissedBtn').addEventListener('click', () => {
      const chosenDate = gymDate.value || new Date().toISOString().split('T')[0];
      const reason = gymFeelingNotes.value.trim() || 'Missed gym session.';
      const missedEntry = {
        id: String(Date.now()),
        date: chosenDate,
        split: splitSelect.value,
        missed: true,
        workout: `Missed ${splitSelect.value} session.`,
        feeling: reason
      };

      const logs = getGymLogs();
      logs.unshift(missedEntry);
      saveGymLogs(logs);
      renderLogs(logs);
      gymFeelingNotes.value = '';
      showToast(`Logged missed gym session for ${chosenDate}`);
    });

    // Save Completed Gym Workout
    gymForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const wText = workoutNotes.value.trim();
      const fText = gymFeelingNotes.value.trim();

      if (!wText && !fText) {
        showToast('Write your workout or how you felt before saving');
        return;
      }

      const existingLogs = getGymLogs();
      const prevPRMap = new Map();
      for (const pr of extractPRs(existingLogs)) {
        prevPRMap.set(pr.lift.toLowerCase(), pr.weight);
      }

      const entryDate = gymDate.value || new Date().toISOString().split('T')[0];
      const newEntry = {
        id: String(Date.now()),
        date: entryDate,
        split: splitSelect.value,
        time: sessionTime.value.trim(),
        missed: false,
        workout: wText,
        effort: Number(effortSlider.value),
        feelTags: Array.from(selectedFeels),
        feeling: fText,
        newPRs: []
      };

      const updatedLogs = [newEntry, ...existingLogs];
      const updatedPRs = extractPRs(updatedLogs);
      const hitNow = new Set();

      for (const pr of updatedPRs) {
        const key = pr.lift.toLowerCase();
        const oldW = prevPRMap.get(key);
        if (pr.date === entryDate && (oldW === undefined || pr.weight > oldW)) {
          hitNow.add(key);
          newEntry.newPRs.push(`${pr.lift} (${pr.weight}${pr.unit})`);
        }
      }

      saveGymLogs(updatedLogs);
      renderLogs(updatedLogs, hitNow);

      sessionTime.value = '';
      workoutNotes.value = '';
      gymFeelingNotes.value = '';
      effortSlider.value = 6;
      updateEffortUI(6);
      selectedFeels.clear();
      document.querySelectorAll('#gymFeelTags .feel-pill').forEach((p) => p.classList.remove('active'));

      if (newEntry.newPRs.length > 0) {
        showToast(`Gym log saved • New PR: ${newEntry.newPRs.join(', ')}!`);
      } else {
        showToast('Gym session saved');
      }
    });

    searchGymLogs.addEventListener('input', () => renderLogs(getGymLogs()));
    filterType.addEventListener('change', () => renderLogs(getGymLogs()));

    renderLogs(getGymLogs());