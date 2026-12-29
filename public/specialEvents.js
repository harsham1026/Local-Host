// Special Occasion / Bandobast Multi-Rank Allocation Module
(function () {
  let _cachedCandidates = [];

  function isShoRole() {
    return ['CSI', 'CPI'].includes(String(state?.user?.role || '').toUpperCase());
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function statusBadge(status) {
    if (status === 'PUBLISHED') return '<span class="pill pill-green">PUBLISHED</span>';
    if (status === 'PLANNED') return '<span class="pill pill-amber">PLANNED</span>';
    if (status === 'UNFILLED') return '<span class="pill pill-rose">UNFILLED</span>';
    if (status === 'CANCELLED') return '<span class="pill pill-grey">CANCELLED</span>';
    return `<span class="pill pill-slate">${escapeHtml(status || 'ASSIGNED')}</span>`;
  }

  function renderEventListHtml(events, scope) {
    if (!events || events.length === 0) {
      return '<div class="empty-state">No special occasion deployments found.</div>';
    }

    const canManage = isShoRole();
    return events
      .map((ev) => {
        const rows = ev.assignments || [];
        const assignedCount = rows.filter((a) => a.status === 'ASSIGNED').length;
        const unfilledCount = rows.filter((a) => a.status === 'UNFILLED').length;
        const reqSummary =
          scope === 'ALL' && (ev.rank_requirements || []).length
            ? (ev.rank_requirements || []).map((r) => `${r.rank}: ${r.required}`).join(' · ')
            : '';

        return `
          <div style="border:1px solid var(--hairline); border-left:3px solid #0b2545; border-radius:2px; padding:12px 14px; margin-bottom:12px; background:#ffffff;">
            <div class="card-header-row" style="margin-bottom:8px;">
              <div>
                <div style="font-size:14px; font-weight:700; color:#0b2545;">
                  ${escapeHtml(ev.event_name)}
                  <span style="margin-left:8px;">${statusBadge(ev.status)}</span>
                </div>
                <div style="font-size:12px; color:#475569; margin-top:2px;">
                  <strong>Place:</strong> ${escapeHtml(ev.location_name)} &middot;
                  <strong>Date:</strong> ${escapeHtml(ev.date_key)} &middot;
                  <strong>Shift:</strong> ${escapeHtml(ev.shift)} (${escapeHtml(ev.start_time || '08:00')}–${escapeHtml(ev.end_time || '20:00')})
                  ${reqSummary ? ` &middot; <strong>Required:</strong> ${escapeHtml(reqSummary)}` : ''}
                </div>
              </div>
              <div class="toolbar">
                ${scope === 'ALL' ? `<span class="pill pill-green">${assignedCount} Assigned</span>` : ''}
                ${scope === 'ALL' && unfilledCount > 0 ? `<span class="pill pill-rose">${unfilledCount} Unfilled</span>` : ''}
                ${
                  canManage && ev.status === 'PLANNED'
                    ? `<button type="button" class="btn btn-primary btn-xs" onclick="window.updateSpecialEventStatus('${ev._id}', 'PUBLISHED')">Publish</button>`
                    : ''
                }
                ${
                  canManage
                    ? `<button type="button" class="btn btn-secondary btn-xs" onclick="window.updateSpecialEventStatus('${ev._id}', 'CANCELLED')">Cancel</button>`
                    : ''
                }
              </div>
            </div>
            <div class="table-wrap">
              <table class="tabular">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Officer</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Allocation Reason</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows
                    .map(
                      (a) => `
                      <tr>
                        <td><strong>${escapeHtml(a.rank)}</strong></td>
                        <td>${
                          a.status === 'UNFILLED'
                            ? '<span style="color:#991b1b; font-weight:600;">UNFILLED</span>'
                            : `<strong>${escapeHtml(a.service_number)}</strong> — ${escapeHtml(a.officer_name)}`
                        }</td>
                        <td>${escapeHtml(a.assigned_role)}</td>
                        <td>${statusBadge(a.status)}</td>
                        <td style="font-size:12px; color:#334155;">${escapeHtml(a.allocation_reason)}</td>
                      </tr>
                    `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
      })
      .join('');
  }

  window.loadSpecialEvents = async function loadSpecialEvents() {
    const shoContainer = document.getElementById('specialEventsList');
    const myContainer = document.getElementById('mySpecialEventsList');
    if (!shoContainer && !myContainer) return;

    try {
      const data = await apiFetch('/api/special-events');
      const html = renderEventListHtml(data.events || [], data.scope);
      if (shoContainer) shoContainer.innerHTML = html;
      if (myContainer) myContainer.innerHTML = html;
    } catch (err) {
      const errHtml = `<div class="error-msg">${escapeHtml(err.message)}</div>`;
      if (shoContainer) shoContainer.innerHTML = errHtml;
      if (myContainer) myContainer.innerHTML = errHtml;
    }
  };

  window.updateSpecialEventStatus = async function updateSpecialEventStatus(id, status) {
    try {
      await apiFetch(`/api/special-events/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(`Special event marked ${status}.`);
      await window.loadSpecialEvents();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  function toggleModeUI() {
    const mode = document.getElementById('seModeSelect')?.value || 'AUTO';
    document.getElementById('seAutoSection')?.classList.toggle('hidden', mode !== 'AUTO');
    document.getElementById('seManualSection')?.classList.toggle('hidden', mode !== 'MANUAL');
  }

  async function loadLocationCandidates() {
    const errEl = document.getElementById('seFormError');
    if (errEl) errEl.textContent = '';
    const location = document.getElementById('seLocationInput')?.value.trim() || '';
    const date = document.getElementById('seDateInput')?.value || formatDate(new Date());
    const shift = document.getElementById('seShiftSelect')?.value || 'DAY';
    const box = document.getElementById('seCandidatesList');
    if (!box) return;

    box.innerHTML = '<div style="font-size:12px; color:#64748b;">Loading officers &amp; location history...</div>';
    try {
      const params = new URLSearchParams({ location, date, shift });
      const data = await apiFetch(`/api/special-events/location-candidates?${params.toString()}`);
      _cachedCandidates = data.candidates || [];

      const datalist = document.getElementById('seKnownLocationsList');
      if (datalist && data.knownLocations) {
        datalist.innerHTML = data.knownLocations
          .map((loc) => `<option value="${escapeHtml(loc)}"></option>`)
          .join('');
      }

      const ranks = ['SI', 'ASI', 'HC', 'PC', 'WPC'];
      box.innerHTML = ranks
        .map((rk) => {
          const group = _cachedCandidates.filter((c) => c.rank === rk);
          if (!group.length) return '';
          return `
            <div style="margin-bottom:10px;">
              <div style="font-size:11.5px; font-weight:700; color:#0b2545; margin-bottom:4px; text-transform:uppercase;">
                ${rk} (${group.length})
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(210px, 1fr)); gap:6px;">
                ${group
                  .map((c) => {
                    const disabled = !c.available;
                    const tag = !c.available
                      ? `<span class="pill pill-rose" style="font-size:10px;">${escapeHtml(c.unavailable_reason)}</span>`
                      : c.previously_at_location
                        ? `<span class="pill pill-amber" style="font-size:10px;">Already here (${c.times_at_location}x)</span>`
                        : '<span class="pill pill-green" style="font-size:10px;">Fresh</span>';
                    return `
                      <label style="display:flex; align-items:flex-start; gap:6px; border:1px solid #cbd5e1; padding:6px 8px; border-radius:2px; background:${disabled ? '#f8fafc' : '#ffffff'}; cursor:${disabled ? 'not-allowed' : 'pointer'}; font-size:12px; text-transform:none; letter-spacing:0; font-weight:500;">
                        <input type="checkbox" class="se-manual-cb" value="${c._id}" ${disabled ? 'disabled' : ''} style="width:auto; margin-top:2px;" />
                        <span>
                          <strong>${escapeHtml(c.service_number)}</strong> ${escapeHtml(c.name)}<br/>
                          ${tag}
                        </span>
                      </label>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          `;
        })
        .join('');
    } catch (err) {
      box.innerHTML = `<div class="error-msg">${escapeHtml(err.message)}</div>`;
    }
  }

  function wireEvents() {
    document.getElementById('openSpecialEventBtn')?.addEventListener('click', () => {
      const dateInput = document.getElementById('seDateInput');
      if (dateInput && !dateInput.value) dateInput.value = formatDate(new Date());
      document.getElementById('seFormError').textContent = '';
      toggleModeUI();
      document.getElementById('specialEventModal')?.classList.remove('hidden');
      loadLocationCandidates();
    });

    document.getElementById('seModeSelect')?.addEventListener('change', () => {
      toggleModeUI();
      if (document.getElementById('seModeSelect').value === 'MANUAL') {
        loadLocationCandidates();
      }
    });

    document.getElementById('seLoadCandidatesBtn')?.addEventListener('click', loadLocationCandidates);

    document.getElementById('specialEventForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('seFormError');
      errEl.textContent = '';

      const mode = document.getElementById('seModeSelect').value;
      const payload = {
        event_name: document.getElementById('seEventNameInput').value.trim(),
        location_name: document.getElementById('seLocationInput').value.trim(),
        event_date: document.getElementById('seDateInput').value,
        shift: document.getElementById('seShiftSelect').value,
        start_time: document.getElementById('seStartTimeInput').value || '08:00',
        end_time: document.getElementById('seEndTimeInput').value || '20:00',
        remarks: document.getElementById('seRemarksInput').value.trim(),
        mode,
        status: 'PUBLISHED',
      };

      if (mode === 'AUTO') {
        payload.rank_requirements = [
          { rank: 'SI', required: Number(document.getElementById('seReqSI').value) || 0 },
          { rank: 'ASI', required: Number(document.getElementById('seReqASI').value) || 0 },
          { rank: 'HC', required: Number(document.getElementById('seReqHC').value) || 0 },
          { rank: 'PC', required: Number(document.getElementById('seReqPC').value) || 0 },
          { rank: 'WPC', required: Number(document.getElementById('seReqWPC').value) || 0 },
        ];
        payload.allow_cycle_reset = Boolean(document.getElementById('seCycleResetCb')?.checked);
      } else {
        payload.manual_personnel_ids = [...document.querySelectorAll('.se-manual-cb:checked')].map((cb) => cb.value);
        payload.allow_repeat_override = Boolean(document.getElementById('seRepeatOverrideCb')?.checked);
        payload.override_reason = document.getElementById('seOverrideReasonInput')?.value.trim() || '';
      }

      try {
        const res = await apiFetch('/api/special-events', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        document.getElementById('specialEventModal').classList.add('hidden');
        document.getElementById('specialEventForm').reset();
        const assigned = (res.event?.assignments || []).filter((a) => a.status === 'ASSIGNED').length;
        const unfilled = (res.event?.assignments || []).filter((a) => a.status === 'UNFILLED').length;
        showToast(`Special event saved: ${assigned} assigned${unfilled ? `, ${unfilled} unfilled` : ''}.`);
        await window.loadSpecialEvents();
      } catch (err) {
        errEl.textContent = err.message;
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireEvents);
  } else {
    wireEvents();
  }
})();
