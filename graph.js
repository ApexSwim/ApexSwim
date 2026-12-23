/* ============================================================
       1. Interactive Water Ripple & Bubble Canvas
       ============================================================ */
    const canvas = document.getElementById('waterCanvas');
    const ctxBg = canvas.getContext('2d');
    let width, height;
    const ripples = [];
    const particles = [];

    function resize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resize);
    resize();

    for (let i = 0; i < 40; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2 + 0.6,
        vy: -(Math.random() * 0.42 + 0.14),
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

    window.addEventListener('click', (e) => addRipple(e.clientX, e.clientY, 145));

    function animate() {
      ctxBg.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) { p.y = height + 10; p.x = Math.random() * width; }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        ctxBg.beginPath();
        ctxBg.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctxBg.fillStyle = `rgba(0, 229, 255, ${p.alpha})`;
        ctxBg.fill();
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 1.65;
        rp.alpha *= 0.962;
        ctxBg.beginPath();
        ctxBg.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctxBg.strokeStyle = `rgba(0, 245, 160, ${rp.alpha * 0.65})`;
        ctxBg.lineWidth = 1.2;
        ctxBg.stroke();
        if (rp.alpha < 0.015 || rp.r > rp.maxR) ripples.splice(i, 1);
      }
      requestAnimationFrame(animate);
    }
    animate();

    /* ============================================================
       2. Data Loading (Swimming Logs + Meets & PBs)
       ============================================================ */
    const SWIM_KEY = 'milan_swim_logs_v1';
    const MEETS_KEY = 'milan_swimming_meets_v1';

    // Sample fallback data ONLY shown when localStorage is empty
    const SAMPLE_SWIM_LOGS = [
      { date: '2026-12-01', meters: 3200, hardness: 6, sets: 'Warm-up: 600 free\nMain Set: 8x100 backstroke\nSwim down: 400 easy free' },
      { date: '2026-12-03', meters: 4100, hardness: 8, sets: 'Warm-up: 600 IM\nMain Set: 10x200 freestyle\nKick: 400 backstroke' },
      { date: '2026-12-05', meters: 3600, hardness: 7, sets: '400 IM\n6x100 butterfly\n8x100 breaststroke\n600 free' },
      { date: '2026-12-08', meters: 4500, hardness: 9, sets: 'Warm-up: 800 free\nMain Set: 12x100 backstroke\n200 IM' },
      { date: '2026-12-10', meters: 3800, hardness: 6, sets: '600 free\n8x100 backstroke\n400 breaststroke\n200 fly' },
      { date: '2026-12-15', meters: 4800, hardness: 8, sets: '1000 free\n10x200 backstroke\n400 IM' },
      { date: '2026-12-19', meters: 4200, hardness: 7, sets: '800 free\n8x150 backstroke\n400 breaststroke' }
    ];

    const SAMPLE_MEETS = [
      {
        name: 'Winter Trials',
        date: '2026-08-15',
        course: '50m',
        status: 'completed',
        events: [
          { event: '50m Backstroke', swam: '32.56' },
          { event: '100m Backstroke', swam: '1:08.47' },
          { event: '400m Freestyle', swam: '4:48.20' }
        ]
      },
      {
        name: 'Spring Open',
        date: '2026-10-10',
        course: '50m',
        status: 'completed',
        events: [
          { event: '50m Backstroke', swam: '31.90' },
          { event: '100m Backstroke', swam: '1:07.15' },
          { event: '400m Freestyle', swam: '4:44.60' }
        ]
      },
      {
        name: 'Year-End Champs',
        date: '2026-12-06',
        course: '50m',
        status: 'completed',
        events: [
          { event: '50m Backstroke', swam: '31.42' },
          { event: '100m Backstroke', swam: '1:06.40' },
          { event: '200m Backstroke', swam: '2:24.85' },
          { event: '400m Freestyle', swam: '4:41.90' }
        ]
      }
    ];

    function parseSwimTime(str) {
      if (!str) return null;
      const clean = String(str).trim();
      if (!clean) return null;
      if (clean.includes(':')) {
        const [m, s] = clean.split(':');
        const val = parseFloat(m) * 60 + parseFloat(s);
        return isNaN(val) ? null : val;
      }
      const val = parseFloat(clean);
      return isNaN(val) ? null : val;
    }

    function formatTime(sec) {
      if (sec === null || isNaN(sec)) return '—';
      if (sec >= 60) {
        const m = Math.floor(sec / 60);
        const s = (sec % 60).toFixed(2).padStart(5, '0');
        return `${m}:${s}`;
      }
      return sec.toFixed(2);
    }

    // Standard World Aquatics / FINA reference base times (seconds, Men's LC 50m / SC 25m approx)
    const BASE_TIMES = {
      '50m': {
        '50m freestyle': 20.91, '100m freestyle': 46.80, '200m freestyle': 102.00, '400m freestyle': 220.07, '800m freestyle': 452.12, '1500m freestyle': 870.67,
        '50m backstroke': 23.55, '100m backstroke': 51.60, '200m backstroke': 111.92,
        '50m breaststroke': 25.95, '100m breaststroke': 56.88, '200m breaststroke': 125.48,
        '50m butterfly': 22.27, '100m butterfly': 49.45, '200m butterfly': 110.34,
        '200m im': 114.00, '200m individual medley': 114.00, '400m im': 242.50, '400m individual medley': 242.50
      },
      '25m': {
        '50m freestyle': 20.16, '100m freestyle': 44.84, '200m freestyle': 99.37, '400m freestyle': 212.25, '800m freestyle': 440.46, '1500m freestyle': 846.88,
        '50m backstroke': 22.11, '100m backstroke': 48.33, '200m backstroke': 105.63,
        '50m breaststroke': 24.95, '100m breaststroke': 55.28, '200m breaststroke': 120.16,
        '50m butterfly': 21.75, '100m butterfly': 47.78, '200m butterfly': 106.85,
        '100m im': 49.28, '200m im': 109.63, '200m individual medley': 109.63, '400m im': 234.81, '400m individual medley': 234.81
      }
    };

    function calcFinaPoints(eventName, course, timeSec) {
      if (!timeSec || timeSec <= 0) return null;
      const key = eventName.trim().toLowerCase().replace(/\s+/g, ' ');
      const table = BASE_TIMES[course] || BASE_TIMES['50m'];
      let base = table[key];

      // Fuzzy match short names like "100 back" or "400 free"
      if (!base) {
        for (const [k, v] of Object.entries(table)) {
          if (k.includes(key) || key.includes(k)) { base = v; break; }
        }
      }
      if (!base) return null;
      return Math.floor(1000 * Math.pow(base / timeSec, 3));
    }

    function getIsoWeekLabel(dateStr) {
      const d = new Date(dateStr + 'T00:00:00');
      if (isNaN(d)) return 'Unknown';
      const day = d.getDay() || 7;
      d.setDate(d.getDate() - day + 1);
      return `Wk ${d.toISOString().slice(5, 10)}`;
    }

    function detectStrokeMix(setsText, totalMeters) {
      const text = (setsText || '').toLowerCase();
      const hits = {
        Backstroke: (text.match(/\b(back|backstroke|bk)\b/g) || []).length,
        Freestyle: (text.match(/\b(free|freestyle|fr)\b/g) || []).length,
        Breaststroke: (text.match(/\b(breast|breaststroke|br)\b/g) || []).length,
        Butterfly: (text.match(/\b(fly|butterfly|fl)\b/g) || []).length,
        IM: (text.match(/\b(im|medley)\b/g) || []).length
      };
      const totalHits = Object.values(hits).reduce((a, b) => a + b, 0);
      const result = { Backstroke: 0, Freestyle: 0, Breaststroke: 0, Butterfly: 0, IM: 0 };
      if (totalHits === 0) {
        result.Freestyle = totalMeters;
        return result;
      }
      for (const [stroke, count] of Object.entries(hits)) {
        result[stroke] = Math.round((count / totalHits) * totalMeters);
      }
      return result;
    }

    Chart.defaults.color = '#8aa2c0';
    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.borderColor = 'rgba(255,255,255,0.07)';

    let weeklyChart, donutChart, comboChart, raceChart;

    function buildDashboard() {
      let swimLogs = [];
      let meets = [];
      try { swimLogs = JSON.parse(localStorage.getItem(SWIM_KEY)) || []; } catch {}
      try { meets = JSON.parse(localStorage.getItem(MEETS_KEY)) || []; } catch {}

      const usedDemoSwim = swimLogs.length === 0;
      const usedDemoMeets = meets.filter((m) => m.status === 'completed').length === 0;

      if (usedDemoSwim) swimLogs = SAMPLE_SWIM_LOGS;
      if (usedDemoMeets) meets = SAMPLE_MEETS;

      const banner = document.getElementById('demoBanner');
      if (usedDemoSwim || usedDemoMeets) {
        banner.style.display = 'flex';
        document.getElementById('demoBannerText').textContent =
          (usedDemoSwim && usedDemoMeets)
            ? 'Showing sample preview data because no Swim or Meet logs are saved yet in this browser.'
            : usedDemoSwim
              ? 'Showing sample preview data for Swimming charts (no Daily Swimming logs found yet).'
              : 'Showing sample preview data for Race & FINA charts (no completed Meets found yet).';
      } else {
        banner.style.display = 'none';
      }

      // Sort swim logs chronologically
      const sortedSwims = [...swimLogs].sort((a, b) => (a.date || '').localeCompare(b.date || ''));

      // 1. Weekly Meters Bar Chart
      const weekMap = new Map();
      let grandTotalMeters = 0;
      let fatigueSum = 0;
      let fatigueCount = 0;
      const strokeTotals = { Backstroke: 0, Freestyle: 0, Breaststroke: 0, Butterfly: 0, IM: 0 };

      for (const s of sortedSwims) {
        const m = Number(s.meters) || 0;
        grandTotalMeters += m;
        const wk = getIsoWeekLabel(s.date);
        weekMap.set(wk, (weekMap.get(wk) || 0) + m);

        if (s.hardness) {
          fatigueSum += Number(s.hardness);
          fatigueCount++;
        }

        const mix = detectStrokeMix(s.sets, m);
        for (const k of Object.keys(strokeTotals)) {
          strokeTotals[k] += mix[k];
        }
      }

      document.getElementById('kpiMeters').textContent = `${grandTotalMeters.toLocaleString()} m`;
      document.getElementById('kpiFatigue').textContent = fatigueCount ? `${(fatigueSum / fatigueCount).toFixed(1)} / 10` : '—';

      const topStrokeEntry = Object.entries(strokeTotals).sort((a, b) => b[1] - a[1])[0];
      const strokeSum = Object.values(strokeTotals).reduce((a, b) => a + b, 0);
      document.getElementById('kpiTopStroke').textContent =
        strokeSum > 0 ? `${topStrokeEntry[0].slice(0, 5)} ${Math.round((topStrokeEntry[1] / strokeSum) * 100)}%` : '—';

      if (weeklyChart) weeklyChart.destroy();
      weeklyChart = new Chart(document.getElementById('weeklyMetersChart'), {
        type: 'bar',
        data: {
          labels: Array.from(weekMap.keys()),
          datasets: [{
            label: 'Meters Swam',
            data: Array.from(weekMap.values()),
            backgroundColor: 'rgba(0, 229, 255, 0.55)',
            borderColor: '#00e5ff',
            borderWidth: 1.5,
            borderRadius: 10
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.06)' } },
            x: { grid: { display: false } }
          }
        }
      });

      // 2. Stroke Breakdown Donut Chart
      if (donutChart) donutChart.destroy();
      donutChart = new Chart(document.getElementById('strokeDonutChart'), {
        type: 'doughnut',
        data: {
          labels: Object.keys(strokeTotals),
          datasets: [{
            data: Object.values(strokeTotals),
            backgroundColor: ['#00e5ff', '#00f5a0', '#ffb800', '#a855f7', '#ff5c77'],
            borderColor: '#041326',
            borderWidth: 3,
            hoverOffset: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
          plugins: {
            legend: { position: 'bottom', labels: { padding: 14, boxWidth: 12 } },
            tooltip: {
              callbacks: {
                label: (ctx) => {
                  const val = ctx.parsed || 0;
                  const pct = strokeSum > 0 ? ((val / strokeSum) * 100).toFixed(1) : 0;
                  return ` ${ctx.label}: ${val.toLocaleString()} m (${pct}%)`;
                }
              }
            }
          }
        }
      });

      // 3. Dual-Axis Combo Chart (Meters Bar + Fatigue Line)
      if (comboChart) comboChart.destroy();
      comboChart = new Chart(document.getElementById('comboChart'), {
        data: {
          labels: sortedSwims.map((s) => s.date.slice(5)),
          datasets: [
            {
              type: 'bar',
              label: 'Meters',
              data: sortedSwims.map((s) => Number(s.meters) || 0),
              backgroundColor: 'rgba(0, 119, 255, 0.45)',
              borderColor: '#00a8ff',
              borderWidth: 1,
              borderRadius: 7,
              yAxisID: 'yMeters'
            },
            {
              type: 'line',
              label: 'Fatigue (1–10)',
              data: sortedSwims.map((s) => Number(s.hardness) || null),
              borderColor: '#ffb800',
              backgroundColor: 'rgba(255, 184, 0, 0.2)',
              pointBackgroundColor: '#ffb800',
              pointRadius: 5,
              tension: 0.35,
              borderWidth: 2.5,
              yAxisID: 'yFatigue'
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          scales: {
            yMeters: {
              type: 'linear',
              position: 'left',
              beginAtZero: true,
              title: { display: true, text: 'Meters', color: '#00a8ff' }
            },
            yFatigue: {
              type: 'linear',
              position: 'right',
              min: 0,
              max: 10,
              grid: { drawOnChartArea: false },
              title: { display: true, text: 'Fatigue (1–10)', color: '#ffb800' }
            }
          }
        }
      });

      // 4. Race Progression & FINA Points from Meets
      const eventHistory = new Map();
      const pbByEvent = new Map();

      const completedMeets = meets
        .filter((m) => m.status === 'completed')
        .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

      for (const m of completedMeets) {
        for (const ev of m.events || []) {
          const name = (ev.event || '').trim();
          const sec = parseSwimTime(ev.swam);
          if (!name || sec === null) continue;
          const label = `${name} (${m.course})`;
          if (!eventHistory.has(label)) eventHistory.set(label, []);
          eventHistory.get(label).push({ date: m.date, meet: m.name, sec, timeStr: ev.swam });

          const prev = pbByEvent.get(label);
          if (!prev || sec < prev.sec) {
            pbByEvent.set(label, { event: name, course: m.course, sec, timeStr: ev.swam, meet: m.name, date: m.date });
          }
        }
      }

      const dropdown = document.getElementById('eventDropdown');
      const labels = Array.from(eventHistory.keys()).sort();
      dropdown.innerHTML = labels.map((l) => `<option value="${l}">${l}</option>`).join('');

      function renderRaceChart(selectedLabel) {
        const points = eventHistory.get(selectedLabel) || [];
        if (raceChart) raceChart.destroy();
        raceChart = new Chart(document.getElementById('raceLineChart'), {
          type: 'line',
          data: {
            labels: points.map((p) => `${p.date} (${p.meet})`),
            datasets: [{
              label: selectedLabel,
              data: points.map((p) => p.sec),
              borderColor: '#00f5a0',
              backgroundColor: 'rgba(0, 245, 160, 0.14)',
              pointBackgroundColor: '#00f5a0',
              pointBorderColor: '#020813',
              pointBorderWidth: 2,
              pointRadius: 6,
              fill: true,
              tension: 0.25,
              borderWidth: 3
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: (ctx) => ` Time: ${formatTime(ctx.parsed.y)}`
                }
              }
            },
            scales: {
              y: {
                reverse: true, // Inverted Y-axis: fastest times at top!
                title: { display: true, text: 'Time (Faster at Top ↑)', color: '#00f5a0' },
                ticks: { callback: (v) => formatTime(v) }
              }
            }
          }
        });
      }

      if (labels.length > 0) {
        renderRaceChart(labels[0]);
        dropdown.onchange = () => renderRaceChart(dropdown.value);
      }

      // 5. FINA Points Table
      const finaRows = Array.from(pbByEvent.values()).map((pb) => ({
        ...pb,
        points: calcFinaPoints(pb.event, pb.course, pb.sec)
      })).sort((a, b) => (b.points || 0) - (a.points || 0));

      const topFina = finaRows.find((r) => r.points !== null);
      document.getElementById('kpiBestFina').textContent = topFina ? `${topFina.points} pts` : '—';

      const wrap = document.getElementById('finaTableWrap');
      if (finaRows.length === 0) {
        wrap.innerHTML = `<div class="empty-state">No completed race times found yet. Add swims in your Meets &amp; PBs page.</div>`;
      } else {
        wrap.innerHTML = `
          <table>
            <thead>
              <tr>
                <th>Event</th>
                <th>Course</th>
                <th>Best Time</th>
                <th>Meet</th>
                <th>FINA Points</th>
              </tr>
            </thead>
            <tbody>
              ${finaRows.map((r) => {
                const pct = r.points ? Math.min(100, (r.points / 1000) * 100) : 0;
                return `
                  <tr>
                    <td><strong>${r.event}</strong></td>
                    <td><span class="course-badge">${r.course}</span></td>
                    <td style="font-family:'Space Grotesk',sans-serif; font-weight:700;">${r.timeStr}</td>
                    <td style="color:var(--text-muted); font-size:0.86rem;">${r.meet} &bull; ${r.date}</td>
                    <td>
                      ${r.points !== null
                        ? `<span class="fina-score">${r.points}</span><span class="fina-bar-bg"><span class="fina-bar-fill" style="width:${pct}%"></span></span>`
                        : `<span style="color:var(--text-muted); font-size:0.82rem;">Base time N/A</span>`
                      }
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        `;
      }
    }

    document.getElementById('toggleDemoBtn').addEventListener('click', buildDashboard);
    buildDashboard();