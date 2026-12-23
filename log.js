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

    for (let i = 0; i < 38; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2 + 0.6,
        vy: -(Math.random() * 0.4 + 0.14),
        vx: (Math.random() - 0.5) * 0.22,
        alpha: Math.random() * 0.4 + 0.1
      });
    }

    function addRipple(x, y, maxRadius = 110) {
      ripples.push({ x, y, r: 4, maxR: maxRadius, alpha: 0.4 });
    }

    let lastMove = 0;
    window.addEventListener('mousemove', (e) => {
      const now = Date.now();
      if (now - lastMove > 95) {
        addRipple(e.clientX, e.clientY, 70);
        lastMove = now;
      }
    });

    window.addEventListener('click', (e) => {
      addRipple(e.clientX, e.clientY, 140);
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
        rp.r += 1.6;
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
       2. Form Controls, Slider Feedback & LocalStorage Logs
       ============================================================ */
    const STORAGE_KEY = 'milan_swim_logs_v1';
    const swimForm = document.getElementById('swimForm');
    const swimDate = document.getElementById('swimDate');
    const sessionWindow = document.getElementById('sessionWindow');
    const poolCourse = document.getElementById('poolCourse');
    const totalMeters = document.getElementById('totalMeters');
    const setsNotes = document.getElementById('setsNotes');
    const hardnessSlider = document.getElementById('hardnessSlider');
    const rpeValue = document.getElementById('rpeValue');
    const rpeLabel = document.getElementById('rpeLabel');
    const feelingNotes = document.getElementById('feelingNotes');
    const logsList = document.getElementById('logsList');
    const searchLogs = document.getElementById('searchLogs');
    const toast = document.getElementById('toast');

    let toastTimer;
    function showToast(msg) {
      toast.textContent = msg;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
    }

    // Set default date to today
    const today = new Date();
    swimDate.value = today.toISOString().split('T')[0];

    // Hardness 1-10 label & color update
    const rpeDescriptions = {
      1: ['Very Light', '#00f5a0'],
      2: ['Easy', '#00f5a0'],
      3: ['Light / Smooth', '#00e5ff'],
      4: ['Comfortable Aerobic', '#00e5ff'],
      5: ['Moderate', '#00e5ff'],
      6: ['Brisk / Working', '#7ceeff'],
      7: ['Hard', '#ffb800'],
      8: ['Very Hard', '#ffb800'],
      9: ['Near Max / Brutal', '#ff5c77'],
      10: ['Max Effort / Wiped Out', '#ff5c77']
    };

    function updateRpeUI(val) {
      const num = Number(val);
      const [label, color] = rpeDescriptions[num] || ['Moderate', '#00e5ff'];
      rpeValue.textContent = num;
      rpeValue.style.color = color;
      rpeLabel.textContent = label;
      rpeLabel.style.color = color;
      rpeLabel.style.background = `${color}22`;
    }

    hardnessSlider.addEventListener('input', (e) => updateRpeUI(e.target.value));
    updateRpeUI(hardnessSlider.value);

    // Quick set tag insertion
    document.querySelectorAll('.chip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const snippet = btn.getAttribute('data-insert');
        const current = setsNotes.value;
        if (!current) {
          setsNotes.value = snippet;
        } else if (current.endsWith('\n')) {
          setsNotes.value = current + snippet;
        } else {
          setsNotes.value = current + '\n' + snippet;
        }
        setsNotes.focus();
      });
    });

    // Quick feel tags toggle
    const selectedFeels = new Set();
    document.querySelectorAll('.feel-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        const feel = pill.getAttribute('data-feel');
        if (selectedFeels.has(feel)) {
          selectedFeels.delete(feel);
          pill.classList.remove('active');
        } else {
          selectedFeels.add(feel);
          pill.classList.add('active');
        }
      });
    });

    document.getElementById('clearBtn').addEventListener('click', () => {
      setTimeout(() => {
        swimDate.value = new Date().toISOString().split('T')[0];
        hardnessSlider.value = 6;
        updateRpeUI(6);
        selectedFeels.clear();
        document.querySelectorAll('.feel-pill').forEach((p) => p.classList.remove('active'));
      }, 0);
    });

    function getLogs() {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
      } catch {
        return [];
      }
    }

    function saveLogs(logs) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
    }

    function updateSummary(logs) {
      document.getElementById('totalSessionsCount').textContent = logs.length;

      const sumMeters = logs.reduce((acc, item) => acc + (Number(item.meters) || 0), 0);
      document.getElementById('totalMetersCount').innerHTML = `${sumMeters.toLocaleString()} <span>m</span>`;

      if (logs.length > 0) {
        const avg = logs.reduce((acc, item) => acc + (Number(item.hardness) || 0), 0) / logs.length;
        document.getElementById('avgRpeCount').textContent = avg.toFixed(1);
      } else {
        document.getElementById('avgRpeCount').textContent = '—';
      }
    }

    function escapeHTML(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function renderLogs() {
      const logs = getLogs();
      updateSummary(logs);

      const query = searchLogs.value.trim().toLowerCase();
      const filtered = logs.filter((entry) => {
        if (!query) return true;
        const hay = [
          entry.date,
          entry.window,
          entry.course,
          entry.meters,
          entry.sets,
          entry.feeling,
          ...(entry.feelTags || [])
        ].join(' ').toLowerCase();
        return hay.includes(query);
      });

      if (filtered.length === 0) {
        logsList.innerHTML = `<div class="empty-state">${
          logs.length === 0
            ? 'No swimming sessions logged yet. Fill out the form above to log your first session.'
            : 'No sessions match your search.'
        }</div>`;
        return;
      }

      logsList.innerHTML = filtered.map((entry) => {
        const metersText = entry.meters !== '' && entry.meters !== null && entry.meters !== undefined
          ? `${Number(entry.meters).toLocaleString()} m`
          : 'Meters not entered';

        const tagsHtml = (entry.feelTags && entry.feelTags.length > 0)
          ? `<div style="margin-bottom:0.4rem;">${entry.feelTags.map(t => `<span class="meta-pill" style="margin-right:0.35rem; margin-bottom:0.25rem; display:inline-block;">${escapeHTML(t)}</span>`).join('')}</div>`
          : '';

        return `
          <article class="log-card" data-id="${entry.id}">
            <div class="log-head">
              <div class="log-date-group">
                <span class="log-date">${escapeHTML(entry.date)}</span>
                ${entry.window ? `<span class="meta-pill">${escapeHTML(entry.window)}</span>` : ''}
                <span class="meta-pill">${escapeHTML(entry.course)}</span>
                <span class="meters-pill">${metersText}</span>
                <span class="rpe-pill">Hardness: ${entry.hardness}/10</span>
              </div>
              <button type="button" class="delete-btn" onclick="deleteLog('${entry.id}')">Delete</button>
            </div>
            <div class="log-sets">${escapeHTML(entry.sets || 'No set details written.')}</div>
            <div class="log-feeling">
              ${tagsHtml}
              ${entry.feeling ? `<strong>How I felt:</strong> ${escapeHTML(entry.feeling)}` : ''}
            </div>
          </article>
        `;
      }).join('');
    }

    window.deleteLog = function(id) {
      const updated = getLogs().filter((item) => item.id !== id);
      saveLogs(updated);
      renderLogs();
      showToast('Session removed');
    };

    swimForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const setsText = setsNotes.value.trim();
      const feelText = feelingNotes.value.trim();

      if (!setsText && !feelText && !totalMeters.value) {
        showToast('Write your sets, meters, or how you felt before saving');
        return;
      }

      const newEntry = {
        id: String(Date.now()),
        date: swimDate.value || new Date().toISOString().split('T')[0],
        window: sessionWindow.value.trim(),
        course: poolCourse.value,
        meters: totalMeters.value === '' ? '' : Number(totalMeters.value),
        sets: setsText,
        hardness: Number(hardnessSlider.value),
        feelTags: Array.from(selectedFeels),
        feeling: feelText
      };

      const logs = getLogs();
      logs.unshift(newEntry);
      saveLogs(logs);
      renderLogs();

      // Clear text areas while keeping date & pool course handy
      sessionWindow.value = '';
      totalMeters.value = '';
      setsNotes.value = '';
      feelingNotes.value = '';
      hardnessSlider.value = 6;
      updateRpeUI(6);
      selectedFeels.clear();
      document.querySelectorAll('.feel-pill').forEach((p) => p.classList.remove('active'));

      showToast('Swimming log saved');
    });

    searchLogs.addEventListener('input', renderLogs);

    renderLogs();