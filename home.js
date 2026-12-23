
/* 1. Interactive Water Ripple & Bubble Canvas */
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

    for (let i = 0; i < 50; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.2 + 0.5,
        vy: -(Math.random() * 0.45 + 0.14),
        vx: (Math.random() - 0.5) * 0.25,
        alpha: Math.random() * 0.42 + 0.1
      });
    }

    function addRipple(x, y, maxRadius = 120) {
      ripples.push({ x, y, r: 4, maxR: maxRadius, alpha: 0.42 });
    }

    let lastMove = 0;
    window.addEventListener('mousemove', (e) => {
      const now = Date.now();
      if (now - lastMove > 80) {
        addRipple(e.clientX, e.clientY, 82);
        lastMove = now;
      }
    });

    window.addEventListener('click', (e) => addRipple(e.clientX, e.clientY, 155));

    function animate() {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) { p.y = height + 10; p.x = Math.random() * width; }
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
        ctx.strokeStyle = `rgba(0, 229, 255, ${rp.alpha * 0.68})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        if (rp.alpha < 0.015 || rp.r > rp.maxR) ripples.splice(i, 1);
      }
      requestAnimationFrame(animate);
    }
    animate();

    /* 2. Interactive Swimmer Lane Toggle */
    const poolCard = document.getElementById('poolCard');
    const paceModeLabel = document.getElementById('paceModeLabel');
    poolCard.addEventListener('click', () => {
      const racing = poolCard.classList.toggle('race-mode');
      paceModeLabel.textContent = racing
        ? 'Mode: Race Sprint (Click Lane to Cruise)'
        : 'Mode: Cruise Pace (Click Lane to Sprint)';
    });

    /* 3. Live Stats Sync from localStorage */
    try {
      const swimLogs = JSON.parse(localStorage.getItem('milan_swim_logs_v1')) || [];
      const meets = JSON.parse(localStorage.getItem('milan_swimming_meets_v1')) || [];
      const totalMeters = swimLogs.reduce((sum, s) => sum + (Number(s.meters) || 0), 0);
      const completedMeets = meets.filter((m) => m.status === 'completed');

      const pbSet = new Set();
      completedMeets.forEach((m) => {
        (m.events || []).forEach((ev) => {
          if (ev.event && ev.swam) pbSet.add(`${ev.event.trim().toLowerCase()}_${m.course}`);
        });
      });

      document.getElementById('snapMeters').textContent = `${totalMeters.toLocaleString()} m`;
      document.getElementById('snapSessions').textContent = swimLogs.length;
      document.getElementById('snapMeets').textContent = completedMeets.length;
      document.getElementById('snapPbs').textContent = pbSet.size;
    } catch (e) {}

    /* 4. Interactive Split Pace Calculator */
    function parseTimeSec(str) {
      const s = String(str || '').trim();
      if (!s) return null;
      if (s.includes(':')) {
        const [m, sec] = s.split(':');
        const val = parseFloat(m) * 60 + parseFloat(sec);
        return isNaN(val) ? null : val;
      }
      const val = parseFloat(s);
      return isNaN(val) ? null : val;
    }

    function fmtSec(sec) {
      if (sec === null || isNaN(sec) || sec <= 0) return '—';
      if (sec >= 60) {
        const m = Math.floor(sec / 60);
        const r = (sec % 60).toFixed(2).padStart(5, '0');
        return `${m}:${r}`;
      }
      return `${sec.toFixed(2)}s`;
    }

    function updatePace() {
      const dist = Number(document.getElementById('calcDist').value);
      const total = parseTimeSec(document.getElementById('calcTime').value);
      if (!total || total <= 0) {
        document.getElementById('split25').textContent = '—';
        document.getElementById('split50').textContent = '—';
        document.getElementById('split100').textContent = '—';
        return;
      }
      document.getElementById('split25').textContent = fmtSec((total / dist) * 25);
      document.getElementById('split50').textContent = fmtSec((total / dist) * 50);
      document.getElementById('split100').textContent = fmtSec((total / dist) * 100);
    }

    document.getElementById('calcBtn').addEventListener('click', updatePace);
    document.getElementById('calcDist').addEventListener('change', updatePace);
    document.getElementById('calcTime').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') updatePace();
    });
    updatePace();