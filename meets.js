(function () {
      const canvas = document.getElementById('waterCanvas');
      const ctx = canvas.getContext('2d');
      let width = 0;
      let height = 0;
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
          vy: -(Math.random() * 0.42 + 0.14),
          vx: (Math.random() - 0.5) * 0.25,
          alpha: Math.random() * 0.4 + 0.1
        });
      }

      function addRipple(x, y, maxRadius) {
        ripples.push({ x: x, y: y, r: 4, maxR: maxRadius || 110, alpha: 0.4 });
      }

      let lastMove = 0;
      window.addEventListener('mousemove', function (e) {
        const now = Date.now();
        if (now - lastMove > 85) {
          addRipple(e.clientX, e.clientY, 75);
          lastMove = now;
        }
      });

      window.addEventListener('click', function (e) {
        addRipple(e.clientX, e.clientY, 145);
      });

      function animate() {
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -10) { p.y = height + 10; p.x = Math.random() * width; }
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0, 229, 255, ' + p.alpha + ')';
          ctx.fill();
        }
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += 1.65;
          rp.alpha *= 0.962;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(168, 85, 247, ' + (rp.alpha * 0.65) + ')';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          if (rp.alpha < 0.015 || rp.r > rp.maxR) ripples.splice(i, 1);
        }
        requestAnimationFrame(animate);
      }
      animate();

      const EVENT_OPTIONS = [
        'Choose Event / Custom',
        '50m Freestyle',
        '100m Freestyle',
        '200m Freestyle',
        '400m Freestyle',
        '800m Freestyle',
        '1500m Freestyle',
        '50m Backstroke',
        '100m Backstroke',
        '200m Backstroke',
        '50m Breaststroke',
        '100m Breaststroke',
        '200m Breaststroke',
        '50m Butterfly',
        '100m Butterfly',
        '200m Butterfly',
        '100m IM',
        '200m IM',
        '400m IM'
      ];

      function parseSwimTime(str) {
        if (!str) return null;
        const clean = String(str).trim();
        if (!clean) return null;
        if (clean.indexOf(':') !== -1) {
          const parts = clean.split(':');
          if (parts.length !== 2) return null;
          const mins = parseFloat(parts[0]);
          const secs = parseFloat(parts[1]);
          if (isNaN(mins) || isNaN(secs)) return null;
          return mins * 60 + secs;
        }
        const val = parseFloat(clean);
        return isNaN(val) ? null : val;
      }

      function formatDiff(swamSec, targetSec) {
        if (swamSec === null || targetSec === null) return null;
        const diff = swamSec - targetSec;
        const absDiff = Math.abs(diff).toFixed(2);
        if (Math.abs(diff) < 0.005) return { text: 'On Goal (0.00s)', cls: 'diff-exact' };
        if (diff < 0) return { text: '-' + absDiff + 's faster', cls: 'diff-faster' };
        return { text: '+' + absDiff + 's off', cls: 'diff-slower' };
      }

      function escapeHTML(str) {
        return String(str || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      const MEETS_KEY = 'milan_swimming_meets_v1';
      const meetForm = document.getElementById('meetForm');
      const meetName = document.getElementById('meetName');
      const meetLocation = document.getElementById('meetLocation');
      const meetDate = document.getElementById('meetDate');
      const meetCourse = document.getElementById('meetCourse');
      const meetStatus = document.getElementById('meetStatus');
      const meetNotes = document.getElementById('meetNotes');
      const addEventRowBtn = document.getElementById('addEventRowBtn');
      const eventRows = document.getElementById('eventRows');
      const upcomingList = document.getElementById('upcomingList');
      const completedList = document.getElementById('completedList');
      const pbGrid = document.getElementById('pbGrid');
      const formHeading = document.getElementById('formHeading');
      const saveMeetBtn = document.getElementById('saveMeetBtn');
      const cancelEditBtn = document.getElementById('cancelEditBtn');
      const resetFormBtn = document.getElementById('resetFormBtn');
      const toast = document.getElementById('toast');

      let editingId = null;
      let activePbCourse = 'all';
      meetDate.value = new Date().toISOString().split('T')[0];

      let toastTimer;
      function showToast(msg) {
        toast.textContent = msg;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
          toast.classList.remove('show');
        }, 2300);
      }

      function getMeets() {
        try {
          const raw = localStorage.getItem(MEETS_KEY);
          return raw ? JSON.parse(raw) : [];
        } catch (err) {
          return [];
        }
      }

      function saveMeets(meets) {
        localStorage.setItem(MEETS_KEY, JSON.stringify(meets));
      }

      function createEventRow(data) {
        const item = data || {};
        const isUpcoming = meetStatus.value === 'upcoming';
        const row = document.createElement('div');
        row.className = 'event-row' + (isUpcoming ? ' is-upcoming' : '');

        const currentEventVal = (item.event || '').trim();
        const presetMatch = EVENT_OPTIONS.slice(1).find(function (opt) {
          return opt.toLowerCase() === currentEventVal.toLowerCase();
        });

        const optionsHTML = EVENT_OPTIONS.map(function (opt, idx) {
          const val = idx === 0 ? '' : opt;
          const sel = presetMatch === opt ? ' selected' : '';
          return '<option value="' + escapeHTML(val) + '"' + sel + '>' + escapeHTML(opt) + '</option>';
        }).join('');

        row.innerHTML =
          '<div class="ev-event-wrap">' +
            '<select class="ev-preset" aria-label="Choose Event">' + optionsHTML + '</select>' +
            '<input type="text" class="ev-name" placeholder="Event (e.g. 100m Backstroke)" value="' + escapeHTML(item.event || '') + '" required />' +
          '</div>' +
          '<input type="text" class="ev-seed" placeholder="Seed Time (e.g. 1:09.10)" value="' + escapeHTML(item.seed || '') + '" />' +
          '<input type="text" class="ev-target" placeholder="Aim / Goal Time (e.g. 1:04.00)" value="' + escapeHTML(item.target || '') + '" />' +
          (isUpcoming ? '' : '<input type="text" class="ev-swam" placeholder="Swam Time (e.g. 1:07.80)" value="' + escapeHTML(item.swam || '') + '" />') +
          '<button type="button" class="icon-btn-remove" title="Remove event">&times;</button>';

        const selectEl = row.querySelector('.ev-preset');
        const inputEl = row.querySelector('.ev-name');
        const removeBtn = row.querySelector('.icon-btn-remove');

        selectEl.addEventListener('change', function () {
          if (selectEl.value) {
            inputEl.value = selectEl.value;
          } else {
            inputEl.value = '';
            inputEl.focus();
          }
        });

        removeBtn.addEventListener('click', function () {
          if (eventRows.children.length > 1) {
            row.remove();
          } else {
            showToast('Keep at least one event row');
          }
        });

        eventRows.appendChild(row);
      }

      addEventRowBtn.addEventListener('click', function () {
        createEventRow({});
        showToast('New event added to championship');
      });

      function syncEventRowsWithStatus() {
        const snapshot = [];
        eventRows.querySelectorAll('.event-row').forEach(function (r) {
          snapshot.push({
            event: r.querySelector('.ev-name') ? r.querySelector('.ev-name').value : '',
            seed: r.querySelector('.ev-seed') ? r.querySelector('.ev-seed').value : '',
            target: r.querySelector('.ev-target') ? r.querySelector('.ev-target').value : '',
            swam: r.querySelector('.ev-swam') ? r.querySelector('.ev-swam').value : ''
          });
        });
        eventRows.innerHTML = '';
        if (snapshot.length === 0) {
          createEventRow({});
        } else {
          snapshot.forEach(function (d) { createEventRow(d); });
        }
      }

      meetStatus.addEventListener('change', syncEventRowsWithStatus);

      function resetForm() {
        editingId = null;
        meetForm.reset();
        meetDate.value = new Date().toISOString().split('T')[0];
        meetCourse.value = '50m';
        meetStatus.value = 'upcoming';
        formHeading.textContent = 'Add New Championship / Meet';
        saveMeetBtn.textContent = 'Save Meet';
        cancelEditBtn.style.display = 'none';
        eventRows.innerHTML = '';
        createEventRow({});
      }

      resetFormBtn.addEventListener('click', resetForm);
      cancelEditBtn.addEventListener('click', resetForm);

      function computePBs(meets) {
        const pbMap = new Map();
        const completed = meets
          .filter(function (m) { return m.status === 'completed'; })
          .sort(function (a, b) { return (a.date || '').localeCompare(b.date || ''); });

        for (let i = 0; i < completed.length; i++) {
          const m = completed[i];
          const evs = m.events || [];
          for (let j = 0; j < evs.length; j++) {
            const ev = evs[j];
            const name = (ev.event || '').trim();
            const sec = parseSwimTime(ev.swam);
            if (!name || sec === null) continue;
            const key = name.toLowerCase() + '__' + m.course;
            const existing = pbMap.get(key);
            if (!existing || sec < existing.seconds) {
              pbMap.set(key, {
                event: name,
                course: m.course,
                timeStr: ev.swam.trim(),
                seconds: sec,
                meetName: m.name,
                date: m.date,
                meetId: m.id
              });
            }
          }
        }
        return pbMap;
      }

      function renderPBs(pbMap) {
        let list = Array.from(pbMap.values());
        if (activePbCourse !== 'all') {
          list = list.filter(function (item) { return item.course === activePbCourse; });
        }
        list.sort(function (a, b) { return a.event.localeCompare(b.event); });
        document.getElementById('statPbs').textContent = pbMap.size;

        if (list.length === 0) {
          pbGrid.innerHTML = '<div class="empty-state" style="grid-column: 1 / -1; padding: 1.2rem;">No all-time PBs recorded yet for this filter.</div>';
          return;
        }

        pbGrid.innerHTML = list.map(function (pb) {
          return (
            '<div class="pb-card">' +
              '<div class="pb-card-top">' +
                '<span class="pb-event-name">' + escapeHTML(pb.event) + '</span>' +
                '<span class="course-badge">' + escapeHTML(pb.course) + '</span>' +
              '</div>' +
              '<div class="pb-time-big">' + escapeHTML(pb.timeStr) + '</div>' +
              '<div class="pb-meta">' + escapeHTML(pb.meetName) + ' &bull; ' + escapeHTML(pb.date) + '</div>' +
            '</div>'
          );
        }).join('');
      }

      document.querySelectorAll('#pbCourseFilter .tab-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          document.querySelectorAll('#pbCourseFilter .tab-btn').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          activePbCourse = btn.getAttribute('data-course');
          renderAll();
        });
      });

      function renderAll() {
        const meets = getMeets();
        const pbMap = computePBs(meets);

        const upcoming = meets
          .filter(function (m) { return m.status === 'upcoming'; })
          .sort(function (a, b) { return (a.date || '').localeCompare(b.date || ''); });
        const completed = meets
          .filter(function (m) { return m.status === 'completed'; })
          .sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });

        const totalRaces = meets.reduce(function (sum, m) { return sum + ((m.events || []).length); }, 0);
        document.getElementById('statUpcoming').textContent = upcoming.length;
        document.getElementById('statCompleted').textContent = completed.length;
        document.getElementById('statRaces').textContent = totalRaces;

        renderPBs(pbMap);

        if (upcoming.length === 0) {
          upcomingList.innerHTML = '<div class="empty-state">No upcoming meets added yet.</div>';
        } else {
          upcomingList.innerHTML = upcoming.map(function (m) {
            const rowsHTML = (m.events || []).map(function (ev) {
              return (
                '<tr>' +
                  '<td><strong>' + escapeHTML(ev.event) + '</strong></td>' +
                  '<td class="mono-time" style="color: var(--text-muted);">' + escapeHTML(ev.seed || '—') + '</td>' +
                  '<td class="mono-time" style="color: var(--cyan);">' + escapeHTML(ev.target || '—') + '</td>' +
                '</tr>'
              );
            }).join('');

            return (
              '<article class="meet-card">' +
                '<div class="meet-head">' +
                  '<div>' +
                    '<h3 class="meet-title">' + escapeHTML(m.name) + '</h3>' +
                    '<div class="meet-meta-row">' +
                      '<span class="status-chip status-upcoming">Upcoming</span>' +
                      '<span class="course-badge">' + escapeHTML(m.course) + '</span>' +
                      '<span>' + escapeHTML(m.date) + '</span>' +
                      (m.location ? '<span>&bull; ' + escapeHTML(m.location) + '</span>' : '') +
                    '</div>' +
                    (m.notes ? '<div style="margin-top:0.5rem; font-size:0.84rem; color:var(--text-muted);">' + escapeHTML(m.notes) + '</div>' : '') +
                  '</div>' +
                  '<div class="meet-actions">' +
                    '<button type="button" class="btn-small" onclick="window.__startCompleteMeet(\'' + m.id + '\')">Mark Completed</button>' +
                    '<button type="button" class="btn-secondary" style="padding:0.38rem 0.78rem; font-size:0.78rem;" onclick="window.__editMeet(\'' + m.id + '\')">Edit</button>' +
                    '<button type="button" class="btn-delete" onclick="window.__deleteMeet(\'' + m.id + '\')">Delete</button>' +
                  '</div>' +
                '</div>' +
                '<div class="events-table-wrap">' +
                  '<table>' +
                    '<thead><tr><th>Event</th><th>Seed Time</th><th>Aim / Goal Time</th></tr></thead>' +
                    '<tbody>' + rowsHTML + '</tbody>' +
                  '</table>' +
                '</div>' +
              '</article>'
            );
          }).join('');
        }

        if (completed.length === 0) {
          completedList.innerHTML = '<div class="empty-state">No completed meets logged yet.</div>';
        } else {
          completedList.innerHTML = completed.map(function (m) {
            const rowsHTML = (m.events || []).map(function (ev) {
              const swamSec = parseSwimTime(ev.swam);
              const targetSec = parseSwimTime(ev.target);
              const diffObj = formatDiff(swamSec, targetSec);
              const pbKey = (ev.event || '').trim().toLowerCase() + '__' + m.course;
              const pbEntry = pbMap.get(pbKey);
              const isPB = pbEntry && swamSec !== null && Math.abs(swamSec - pbEntry.seconds) < 0.001 && pbEntry.meetId === m.id;

              return (
                '<tr>' +
                  '<td><strong>' + escapeHTML(ev.event) + '</strong></td>' +
                  '<td class="mono-time" style="color: var(--text-muted);">' + escapeHTML(ev.seed || '—') + '</td>' +
                  '<td class="mono-time" style="color: var(--cyan);">' + escapeHTML(ev.target || '—') + '</td>' +
                  '<td class="mono-time">' +
                    escapeHTML(ev.swam || '—') +
                    (isPB ? '<span class="pb-flag">PB</span>' : '') +
                  '</td>' +
                  '<td>' +
                    (diffObj
                      ? '<span class="diff-pill ' + diffObj.cls + '">' + diffObj.text + '</span>'
                      : '<span style="color:var(--text-muted); font-size:0.82rem;">—</span>') +
                  '</td>' +
                '</tr>'
              );
            }).join('');

            return (
              '<article class="meet-card completed-card">' +
                '<div class="meet-head">' +
                  '<div>' +
                    '<h3 class="meet-title">' + escapeHTML(m.name) + '</h3>' +
                    '<div class="meet-meta-row">' +
                      '<span class="status-chip status-completed">Completed</span>' +
                      '<span class="course-badge">' + escapeHTML(m.course) + '</span>' +
                      '<span>' + escapeHTML(m.date) + '</span>' +
                      (m.location ? '<span>&bull; ' + escapeHTML(m.location) + '</span>' : '') +
                    '</div>' +
                    (m.notes ? '<div style="margin-top:0.5rem; font-size:0.84rem; color:var(--text-muted);">' + escapeHTML(m.notes) + '</div>' : '') +
                  '</div>' +
                  '<div class="meet-actions">' +
                    '<button type="button" class="btn-secondary" style="padding:0.38rem 0.78rem; font-size:0.78rem;" onclick="window.__editMeet(\'' + m.id + '\')">Edit</button>' +
                    '<button type="button" class="btn-delete" onclick="window.__deleteMeet(\'' + m.id + '\')">Delete</button>' +
                  '</div>' +
                '</div>' +
                '<div class="events-table-wrap">' +
                  '<table>' +
                    '<thead><tr><th>Event</th><th>Seed</th><th>Aim / Goal</th><th>Swam Time</th><th>vs. Goal</th></tr></thead>' +
                    '<tbody>' + rowsHTML + '</tbody>' +
                  '</table>' +
                '</div>' +
              '</article>'
            );
          }).join('');
        }
      }

      window.__deleteMeet = function (id) {
        saveMeets(getMeets().filter(function (m) { return m.id !== id; }));
        renderAll();
        showToast('Meet removed');
      };

      window.__editMeet = function (id) {
        const m = getMeets().find(function (item) { return item.id === id; });
        if (!m) return;
        editingId = m.id;
        meetName.value = m.name || '';
        meetLocation.value = m.location || '';
        meetDate.value = m.date || '';
        meetCourse.value = m.course || '50m';
        meetStatus.value = m.status || 'upcoming';
        meetNotes.value = m.notes || '';
        eventRows.innerHTML = '';
        (m.events || []).forEach(function (ev) { createEventRow(ev); });
        if (eventRows.children.length === 0) createEventRow({});
        formHeading.textContent = 'Editing: ' + m.name;
        saveMeetBtn.textContent = 'Update Meet';
        cancelEditBtn.style.display = 'inline-block';
        meetForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };

      window.__startCompleteMeet = function (id) {
        window.__editMeet(id);
        meetStatus.value = 'completed';
        syncEventRowsWithStatus();
        formHeading.textContent = 'Complete Meet & Enter Swam Times';
        showToast('Enter your swam times and click Update Meet');
      };

      meetForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const events = [];
        eventRows.querySelectorAll('.event-row').forEach(function (r) {
          const nameEl = r.querySelector('.ev-name');
          const name = nameEl ? nameEl.value.trim() : '';
          if (!name) return;
          events.push({
            event: name,
            seed: r.querySelector('.ev-seed') ? r.querySelector('.ev-seed').value.trim() : '',
            target: r.querySelector('.ev-target') ? r.querySelector('.ev-target').value.trim() : '',
            swam: r.querySelector('.ev-swam') ? r.querySelector('.ev-swam').value.trim() : ''
          });
        });

        if (events.length === 0) {
          showToast('Add at least one event');
          return;
        }

        const payload = {
          id: editingId || String(Date.now()),
          name: meetName.value.trim(),
          location: meetLocation.value.trim(),
          date: meetDate.value,
          course: meetCourse.value,
          status: meetStatus.value,
          notes: meetNotes.value.trim(),
          events: events
        };

        const meets = getMeets();
        if (editingId) {
          const idx = meets.findIndex(function (m) { return m.id === editingId; });
          if (idx !== -1) meets[idx] = payload;
          showToast('Meet updated');
        } else {
          meets.push(payload);
          showToast('Meet saved');
        }

        saveMeets(meets);
        resetForm();
        renderAll();
      });

      createEventRow({});
      renderAll();
    })();