const state = {
  token: localStorage.getItem('police360_token') || null,
  user: JSON.parse(localStorage.getItem('police360_user') || 'null'),
  personnel: [],
  currentRoster: null,
  assignments: [],
  rosterFilter: 'ALL',
  teamMembers: [],
  activeTabs: [],
};

const ICONS = {
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
  calendarCheck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="m9 16 2 2 4-4"/></svg>',
  calendarOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4.2 4.2A2 2 0 0 0 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 1.82-1.18"/><path d="M21 15.5V6a2 2 0 0 0-2-2H9.5"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="3" y1="10" x2="10" y2="10"/><line x1="2" y1="2" x2="22" y2="22"/></svg>',
  fileBar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 18v-2"/><path d="M12 18v-4"/><path d="M16 18v-6"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
};

const ROLE_NAV_CONFIG = {
  HRMS: {
    subtitle: 'Full Admin · SP Level',
    tabs: [
      { id: 'hrms-overview', label: 'Manpower Dashboard', icon: 'grid' },
      { id: 'hrms-roster', label: 'Smart Duty Roster', icon: 'calendarCheck' },
      { id: 'geo-map', label: 'Duty Map (GIS)', icon: 'pin' },
      { id: 'hrms-personnel', label: 'Personnel Register', icon: 'users' },
      { id: 'daily-attendance', label: 'Daily Attendance', icon: 'check' },
      { id: 'payroll-admin', label: 'Salary & Payroll', icon: 'fileBar' },
      { id: 'transfers-admin', label: 'Transfers & Postings', icon: 'pin' },
      { id: 'hrms-leave', label: 'Leave & Approvals', icon: 'calendarOff' },
      { id: 'hrms-audit', label: 'Reports & Audit Log', icon: 'fileBar' },
    ],
  },

  SHO: {
    subtitle: 'SHO Station Command',
    tabs: [
      { id: 'si-overview', label: 'Manpower Dashboard', icon: 'grid' },
      { id: 'sho-roster', label: 'Smart Duty Roster', icon: 'calendarCheck' },
      { id: 'geo-map', label: 'Duty Map (GIS)', icon: 'pin' },
      { id: 'sho-personnel', label: 'Personnel Register', icon: 'users' },
      { id: 'daily-attendance', label: 'Daily Attendance', icon: 'check' },
      { id: 'sho-leave', label: 'Leave & Approvals', icon: 'calendarOff' },
      { id: 'my-salary', label: 'My Salary', icon: 'fileBar' },
      { id: 'my-transfers', label: 'My Transfers', icon: 'pin' },
      { id: 'sho-audit', label: 'Reports & Audit Log', icon: 'file' },
      { id: 'my-profile', label: 'My Profile', icon: 'user' },
    ],
  },
  SI: {
    subtitle: 'SI Station Operations',
    tabs: [
      { id: 'si-overview', label: 'Manpower Dashboard', icon: 'grid' },
      { id: 'sho-roster', label: 'Smart Duty Roster', icon: 'calendarCheck' },
      { id: 'geo-map', label: 'Duty Map (GIS)', icon: 'pin' },
      { id: 'sho-personnel', label: 'Personnel Register', icon: 'users' },
      { id: 'daily-attendance', label: 'Daily Attendance', icon: 'check' },
      { id: 'sho-leave', label: 'Leave & Approvals', icon: 'calendarOff' },
      { id: 'my-salary', label: 'My Salary', icon: 'fileBar' },
      { id: 'my-transfers', label: 'My Transfers', icon: 'pin' },
      { id: 'sho-audit', label: 'Reports & Audit Log', icon: 'file' },
      { id: 'my-profile', label: 'My Profile', icon: 'user' },
    ],
  },
  TEAM: {
    subtitle: 'ASI Supervisory Portal',
    tabs: [
      { id: 'team-schedule', label: 'Manpower Dashboard', icon: 'grid' },
      { id: 'geo-map', label: 'Duty Map (GIS)', icon: 'pin' },
      { id: 'team-personnel', label: 'Personnel Register', icon: 'users' },
      { id: 'daily-attendance', label: 'Daily Attendance', icon: 'check' },
      { id: 'team-leaves', label: 'Leave & Approvals', icon: 'calendarOff' },
      { id: 'my-salary', label: 'My Salary', icon: 'fileBar' },
      { id: 'my-transfers', label: 'My Transfers', icon: 'pin' },
      { id: 'team-reports', label: 'Reports & Audit Log', icon: 'file' },
      { id: 'my-profile', label: 'My Profile', icon: 'user' },
    ],
  },
  HC: {
    subtitle: 'Head Constable Operations',
    tabs: [
      { id: 'hc-overview', label: 'Manpower Dashboard', icon: 'grid' },
      { id: 'hc-schedule', label: 'Smart Duty Roster', icon: 'calendarCheck' },
      { id: 'geo-map', label: 'Duty Map (GIS)', icon: 'pin' },
      { id: 'hc-squad', label: 'Personnel Register', icon: 'users' },
      { id: 'daily-attendance', label: 'Daily Attendance', icon: 'check' },
      { id: 'team-leaves', label: 'Leave & Approvals', icon: 'calendarOff' },
      { id: 'my-salary', label: 'My Salary', icon: 'fileBar' },
      { id: 'my-transfers', label: 'My Transfers', icon: 'pin' },
      { id: 'hc-reports', label: 'Reports & Audit Log', icon: 'file' },
      { id: 'my-profile', label: 'My Profile', icon: 'user' },
    ],
  },
  CONSTABLE: {
    subtitle: 'PC / WPC Personnel',
    tabs: [
      { id: 'my-overview', label: 'Manpower Dashboard', icon: 'grid' },
      { id: 'my-roster', label: 'Smart Duty Roster', icon: 'calendarCheck' },
      { id: 'my-location', label: 'My Duty & Location', icon: 'pin' },
      { id: 'my-leave', label: 'Leave & Attendance', icon: 'calendarOff' },
      { id: 'my-attendance', label: 'My Attendance History', icon: 'check' },
      { id: 'my-salary', label: 'My Salary', icon: 'fileBar' },
      { id: 'my-transfers', label: 'My Transfers', icon: 'pin' },
      { id: 'my-profile', label: 'My Profile', icon: 'user' },
    ],
  },
};

function getRoleGroup(role) {
  if (role === 'HRMS') return 'HRMS';
  if (role === 'SI') return 'SI';
  if (role === 'CSI' || role === 'CPI') return 'SHO';
  if (role === 'HC') return 'HC';
  if (role === 'ASI') return 'TEAM';
  return 'CONSTABLE';
}

function getPillClass(status) {
  const s = String(status || '').toUpperCase();
  if (['AVAILABLE', 'APPROVED', 'ASSIGNED', 'ACTIVE', 'PUBLISHED', 'PRESENT', 'ON_POST', 'COMPLETED'].includes(s)) {
    return 'pill-green';
  }
  if (['PENDING', 'W_OFF', 'TRAINING', 'OOD', 'PROPOSED', 'DRAFT', 'PENDING_REVIEW', 'UNDER_REVIEW', 'LATE', 'PARTIAL', 'MEDIUM'].includes(s)) {
    return 'pill-amber';
  }
  if (['DAY', 'NIGHT', 'GENERAL', 'ON_DUTY', 'SUBMITTED', 'RECEIVED', 'FORWARDED_TO_CPI'].includes(s)) {
    return 'pill-slate';
  }
  if (['ARCHIVED', 'STANDBY', 'NONE'].includes(s)) {
    return 'pill-grey';
  }
  return 'pill-rose';
}

function formatDate(d) {
  if (!d) return '-';
  return new Date(d).toISOString().slice(0, 10);
}

function showToast(message, isError = false) {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = `toast ${isError ? 'error' : ''}`;
  el.innerHTML = `<span class="toast-dot"></span><span>${message}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3200);
}

async function apiFetch(url, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) {
    headers['Authorization'] = `Bearer ${state.token}`;
  }
  let res;
  try {
    res = await fetch(url, { ...options, headers });
  } catch (networkErr) {
    throw new Error('Network unavailable or server waking up. Please retry in a few seconds.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !String(url).includes('/api/auth/login') && state.token) {
      state.token = null;
      state.user = null;
      localStorage.removeItem('police360_token');
      localStorage.removeItem('police360_user');
      document.getElementById('appPortalWrap')?.classList.add('hidden');
      document.getElementById('loginScreen')?.classList.remove('hidden');
      openLoginModal();
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

// ---------------- PWA REGISTRATION, MOBILE-ONLY ENFORCEMENT, INSTALL & ALERT SOUND ----------------
let deferredPwaPrompt = null;
let alertAudioCtx = null;
let alertPollTimer = null;

function isMobilePhoneDevice() {
  const ua = navigator.userAgent || '';
  const minScreen = Math.min(window.screen.width || 0, window.screen.height || 0);
  const isIPad = /iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isTablet = isIPad || /Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua));
  const isPhoneUA =
    /iPhone|iPod|Windows Phone|BlackBerry|Opera Mini|IEMobile/i.test(ua) ||
    (/Android/i.test(ua) && /Mobile/i.test(ua));
  return Boolean(isPhoneUA && !isTablet && minScreen > 0 && minScreen < 768);
}

function isPwaMode() {
  const params = new URLSearchParams(window.location.search);
  return (
    params.get('mode') === 'pwa' ||
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function unlockAlertAudio() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!alertAudioCtx) alertAudioCtx = new AudioCtx();
    if (alertAudioCtx.state === 'suspended') {
      alertAudioCtx.resume().catch(() => {});
    }
  } catch {}
}

window.addEventListener('pointerdown', unlockAlertAudio, { once: true });
window.addEventListener('keydown', unlockAlertAudio, { once: true });

let alertSoundLoopTimer = null;
let alertSoundEndAt = 0;

function stopPoliceAlertSound() {
  if (alertSoundLoopTimer) {
    clearInterval(alertSoundLoopTimer);
    alertSoundLoopTimer = null;
  }
  alertSoundEndAt = 0;
}

function playSingleAlertPulse() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!alertAudioCtx) alertAudioCtx = new AudioCtx();
    if (alertAudioCtx.state === 'suspended') {
      alertAudioCtx.resume().catch(() => {});
    }
    const now = alertAudioCtx.currentTime;
    [0, 0.28, 0.56].forEach((offset) => {
      const osc = alertAudioCtx.createOscillator();
      const gain = alertAudioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now + offset);
      osc.frequency.setValueAtTime(660, now + offset + 0.11);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.28, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.23);
      osc.connect(gain);
      gain.connect(alertAudioCtx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.24);
    });
  } catch {}
}

function playPoliceAlertSound(durationMs = 1200) {
  stopPoliceAlertSound();
  playSingleAlertPulse();
  if (durationMs > 1500) {
    alertSoundEndAt = Date.now() + durationMs;
    alertSoundLoopTimer = setInterval(() => {
      if (Date.now() >= alertSoundEndAt) {
        stopPoliceAlertSound();
        return;
      }
      playSingleAlertPulse();
    }, 1150);
  }
}

function showLiveAlertBanner(alertObj) {
  const banner = document.getElementById('liveAlertBanner');
  const textEl = document.getElementById('liveAlertText');
  const locEl = document.getElementById('liveAlertLocation');
  const recEl = document.getElementById('liveAlertRecommendations');
  const photoEl = document.getElementById('liveAlertPhoto');
  const timeEl = document.getElementById('liveAlertTime');
  const dispatchBtn = document.getElementById('dispatchBackupBtn');
  if (!banner || !textEl) return;
  banner.style.background = '#991b1b';
  banner.style.borderColor = '#fca5a5';
  textEl.textContent = alertObj.reason || 'Duty post / attendance alert triggered.';
  const c = alertObj.changes || {};
  if (locEl) {
    if (c.lat && c.lng) {
      const mapsUrl = `https://www.google.com/maps?q=${Number(c.lat)},${Number(c.lng)}`;
      locEl.innerHTML = `<strong>Live GPS:</strong> ${Number(c.lat).toFixed(5)}, ${Number(c.lng).toFixed(5)} &middot; <a href="${mapsUrl}" target="_blank" rel="noopener" style="color:#fde047;text-decoration:underline;font-weight:700;">Open Live Location Map &rarr;</a>`;
      locEl.classList.remove('hidden');
    } else {
      locEl.innerHTML = '';
      locEl.classList.add('hidden');
    }
  }
  if (recEl) {
    const recs = c.recommended_officers || [];
    const targetSvc = alertObj.target_id || c.service_number || alertObj.actor_id || '';
    if (recs.length > 0 && targetSvc) {
      recEl.innerHTML =
        `<div style="font-weight:700;color:#fef08a;margin-bottom:4px;">Recommended Nearby Officers to Assign:</div>` +
        recs
          .slice(0, 3)
          .map(
            (r) =>
              `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:4px;">
                <span><strong>${r.service_number}</strong> (${r.rank}) · ${r.distance_meters}m · ${r.location_label}</span>
                <button type="button" onclick="dispatchNearbyOfficer('${targetSvc}', '${r.service_number}', '${c.lat || ''}', '${c.lng || ''}')" style="background:#22c55e;color:#fff;border:none;border-radius:4px;padding:3px 7px;font-size:11px;font-weight:700;cursor:pointer;flex-shrink:0;">Assign</button>
              </div>`
          )
          .join('');
      recEl.classList.remove('hidden');
    } else {
      recEl.innerHTML = '';
      recEl.classList.add('hidden');
    }
  }
  if (dispatchBtn) {
    const targetSvc = alertObj.target_id || c.service_number || alertObj.actor_id || '';
    if (targetSvc) {
      dispatchBtn.dataset.targetSvc = targetSvc;
      dispatchBtn.dataset.lat = c.lat || '';
      dispatchBtn.dataset.lng = c.lng || '';
      dispatchBtn.classList.remove('hidden');
    } else {
      dispatchBtn.classList.add('hidden');
    }
  }
  if (photoEl) {
    const photoSrc = alertObj.changes?.photo_data;
    if (photoSrc) {
      photoEl.src = photoSrc;
      photoEl.classList.remove('hidden');
    } else {
      photoEl.src = '';
      photoEl.classList.add('hidden');
    }
  }
  if (timeEl) {
    timeEl.textContent = alertObj.createdAt
      ? `Logged at ${new Date(alertObj.createdAt).toLocaleTimeString()}`
      : 'Just now';
  }
  banner.dataset.alertId = String(alertObj._id || '');
  banner.classList.remove('hidden');
  const is20SecAlert = ['FIELD_PATROL_REPORT', 'SOS_EMERGENCY_ALERT'].includes(alertObj.action);
  playPoliceAlertSound(is20SecAlert ? 20000 : 1200);

  if ('Notification' in window && Notification.permission === 'granted') {
    const title = alertObj.action === 'SOS_EMERGENCY_ALERT' ? '🚨 POLICE360 SOS EMERGENCY' : 'POLICE360 Duty Alert';
    const opts = {
      body: alertObj.reason || 'Officer outside working area or absent.',
      icon: '/icons/icon-192.png',
      tag: String(alertObj._id || 'police360-alert'),
      renotify: true,
    };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => reg.showNotification(title, opts))
        .catch(() => {
          try { new Notification(title, opts); } catch {}
        });
    } else {
      try { new Notification(title, opts); } catch {}
    }
  }
}

let alertEventSource = null;
let officerEventSource = null;

function startOfficerNotificationStream() {
  if (officerEventSource) {
    officerEventSource.close();
    officerEventSource = null;
  }
  if (!state.token || !state.user || !('EventSource' in window)) return;
  try {
    officerEventSource = new EventSource(`/api/operations/notifications/stream?token=${encodeURIComponent(state.token)}`);
    officerEventSource.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        playSingleAlertPulse();
        const banner = document.getElementById('liveAlertBanner');
        const textEl = document.getElementById('liveAlertText');
        const timeEl = document.getElementById('liveAlertTime');
        const photoEl = document.getElementById('liveAlertPhoto');
        const locEl = document.getElementById('liveAlertLocation');
        const dispatchBtn = document.getElementById('dispatchBackupBtn');
        if (banner && textEl) {
          banner.style.background = '#002b5c';
          banner.style.borderColor = '#ffd54f';
          textEl.innerHTML = `<strong>${msg.title || 'New Duty Assigned'}</strong><br/>${msg.detail || ''}`;
          if (photoEl) photoEl.classList.add('hidden');
          if (locEl) locEl.classList.add('hidden');
          if (dispatchBtn) dispatchBtn.classList.add('hidden');
          if (timeEl) timeEl.textContent = `Received at ${new Date(msg.timestamp || Date.now()).toLocaleTimeString()}`;
          banner.classList.remove('hidden');
        }
        showToast(`${msg.title || 'Duty Assigned'}: ${msg.detail || ''}`);
        if ('Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(msg.title || 'POLICE360 Duty Assigned', {
              body: msg.detail || 'Check your duty roster.',
              icon: '/icons/icon-192.png',
            });
          } catch {}
        }
        if (typeof loadMyPortal === 'function' && state.myPortalData) {
          loadMyPortal();
        }
      } catch {}
    };
  } catch {}
}

function handleIncomingAlert(latest) {
  if (!latest || !latest._id || !state.user) return;
  const seenKey = `police360_last_alert_id_${state.user.service_number || state.user.role}`;
  const seenId = localStorage.getItem(seenKey);
  if (seenId !== String(latest._id)) {
    localStorage.setItem(seenKey, String(latest._id));
    const ageMs = Date.now() - new Date(latest.createdAt || Date.now()).getTime();
    if (seenId !== null || ageMs < 10 * 60 * 1000) {
      showLiveAlertBanner(latest);
    }
  }
}

async function pollSupervisorAlerts() {
  if (!state.token || !state.user) return;
  const SUPERVISOR_ROLES = ['HRMS', 'SP', 'CPI', 'CSI', 'SI', 'ASI', 'HC'];
  if (!SUPERVISOR_ROLES.includes(state.user.role)) return;
  try {
    const data = await apiFetch('/api/geo/alerts');
    const latest = (data.alerts || [])[0];
    if (latest) handleIncomingAlert(latest);
  } catch {}
}

function startAlertPolling() {
  if (alertPollTimer) clearInterval(alertPollTimer);
  if (alertEventSource) {
    alertEventSource.close();
    alertEventSource = null;
  }
  if (officerEventSource) {
    officerEventSource.close();
    officerEventSource = null;
  }
  const SUPERVISOR_ROLES = ['HRMS', 'SP', 'CPI', 'CSI', 'SI', 'ASI', 'HC'];
  if (!state.user || !SUPERVISOR_ROLES.includes(state.user.role)) return;
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {});
  }
  // Instant Server-Sent Events (SSE) push stream
  if ('EventSource' in window && state.token) {
    try {
      alertEventSource = new EventSource(`/api/geo/alerts/stream?token=${encodeURIComponent(state.token)}`);
      alertEventSource.onmessage = (ev) => {
        try {
          const alertObj = JSON.parse(ev.data);
          handleIncomingAlert(alertObj);
        } catch {}
      };
    } catch {}
  }
  pollSupervisorAlerts();
  alertPollTimer = setInterval(pollSupervisorAlerts, 15000);
}

document.getElementById('dismissLiveAlertBtn')?.addEventListener('click', () => {
  stopPoliceAlertSound();
  document.getElementById('liveAlertBanner')?.classList.add('hidden');
});
document.getElementById('ackLiveAlertBtn')?.addEventListener('click', () => {
  stopPoliceAlertSound();
  document.getElementById('liveAlertBanner')?.classList.add('hidden');
});
document.getElementById('testAlertSoundBtn')?.addEventListener('click', () => {
  playPoliceAlertSound(20000);
});
window.dispatchNearbyOfficer = async (targetServiceNumber, assignedOfficerServiceNumber, lat, lng) => {
  try {
    const res = await apiFetch('/api/operations/dispatch-backup', {
      method: 'POST',
      body: JSON.stringify({
        targetServiceNumber,
        assignedOfficerServiceNumber,
        lat: lat || null,
        lng: lng || null,
        note: `Nearby officer ${assignedOfficerServiceNumber} assigned by Roster/Command.`,
      }),
    });
    stopPoliceAlertSound();
    document.getElementById('liveAlertBanner')?.classList.add('hidden');
    showToast(res.message || `Assigned ${assignedOfficerServiceNumber} to assist ${targetServiceNumber}!`);
  } catch (err) {
    showToast(err.message, true);
  }
};

document.getElementById('dispatchBackupBtn')?.addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  const targetServiceNumber = btn.dataset.targetSvc;
  if (!targetServiceNumber) return;
  try {
    const res = await apiFetch('/api/operations/dispatch-backup', {
      method: 'POST',
      body: JSON.stringify({
        targetServiceNumber,
        lat: btn.dataset.lat || null,
        lng: btn.dataset.lng || null,
        note: 'Additional force & safety unit dispatched.',
      }),
    });
    stopPoliceAlertSound();
    document.getElementById('liveAlertBanner')?.classList.add('hidden');
    showToast(res.message || `Additional force dispatched to ${targetServiceNumber}!`);
  } catch (err) {
    showToast(err.message, true);
  }
});
document.getElementById('pwaSwitchToWebsiteBtn')?.addEventListener('click', () => {
  window.location.href = '/';
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPwaPrompt = e;
});

async function triggerPwaInstall() {
  if (!isMobilePhoneDevice()) {
    if (typeof showToast === 'function') {
      showToast('Mobile App (PWA) can only be installed on smartphones. Scan the QR code with your phone.', true);
    }
    return;
  }
  const noteEl = document.getElementById('pwaInstallStatusNote');
  if (deferredPwaPrompt) {
    deferredPwaPrompt.prompt();
    const { outcome } = await deferredPwaPrompt.userChoice;
    deferredPwaPrompt = null;
    if (outcome === 'accepted' && typeof showToast === 'function') {
      showToast('POLICE360 Field App is installing to your home screen!');
    }
    return;
  }
  const isIOS = /iPhone|iPod/.test(navigator.userAgent);
  const msg = isIOS
    ? 'On iPhone Safari: tap the Share icon (↑) at the bottom, then tap "Add to Home Screen".'
    : 'In your phone browser menu (⋮), tap "Install App" or "Add to Home Screen" to download POLICE360.';
  if (noteEl) noteEl.innerHTML = msg;
  if (typeof showToast === 'function') showToast(msg);
}

function openPwaDownloadModal() {
  const modal = document.getElementById('pwaDownloadModal');
  const qrImg = document.getElementById('pwaQrImage');
  const directBtn = document.getElementById('pwaDirectInstallBtn');
  const noteEl = document.getElementById('pwaInstallStatusNote');
  const pwaUrl = `${window.location.origin}/?mode=pwa`;
  if (qrImg) {
    qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(pwaUrl)}`;
  }
  if (!isMobilePhoneDevice()) {
    if (directBtn) directBtn.classList.add('hidden');
    if (noteEl) {
      noteEl.innerHTML =
        '<strong>Laptop / Tablet detected:</strong> Use the Web Portal on this device. Scan the QR code above with your <strong>smartphone</strong> to download the Mobile App.';
    }
  } else {
    if (directBtn) directBtn.classList.remove('hidden');
  }
  modal?.classList.remove('hidden');
}

document.getElementById('openPwaModalBtn')?.addEventListener('click', openPwaDownloadModal);
document.getElementById('pwaDirectInstallBtn')?.addEventListener('click', triggerPwaInstall);
document.getElementById('pwaBannerInstallBtn')?.addEventListener('click', triggerPwaInstall);
document.getElementById('pwaBannerLoginBtn')?.addEventListener('click', openLoginModal);
document.getElementById('pwaCopyLinkBtn')?.addEventListener('click', async () => {
  const pwaUrl = `${window.location.origin}/?mode=pwa`;
  try {
    await navigator.clipboard.writeText(pwaUrl);
    if (typeof showToast === 'function') showToast('Mobile App link copied!');
  } catch {
    if (typeof showToast === 'function') showToast(pwaUrl);
  }
});

window.addEventListener('DOMContentLoaded', () => {
  if (isPwaMode()) {
    if (!isMobilePhoneDevice()) {
      document.getElementById('pwaDeviceBlockModal')?.classList.remove('hidden');
      return;
    }
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    const banner = document.getElementById('pwaInstallBanner');
    if (banner && !isStandalone) {
      banner.classList.remove('hidden');
    }
    // In PWA mode, auto-open officer login if not already signed in
    if (!localStorage.getItem('police360_token')) {
      openLoginModal();
    }
  }
});

// ---------------- LOGIN MODAL & HERO CAROUSEL ----------------
function openLoginModal() {
  const pwa = isPwaMode();
  const heading = document.getElementById('govLoginHeading');
  const sub = document.getElementById('govLoginSub');
  const label = document.getElementById('govUserIdLabel');
  const userIdInput = document.getElementById('userId');
  if (pwa) {
    if (heading) heading.textContent = 'Field Officer Mobile Login';
    if (sub) sub.textContent = 'Mobile App (PWA) — CPI, SI, ASI, HC, PC & WPC only';
    if (label) label.textContent = 'Officer Service Number (e.g. PC-1, HC-1, SI-1)';
    if (userIdInput) userIdInput.placeholder = 'PC-1 / WPC-1 / HC-1 / ASI-1 / SI-1 / CPI-1';
  } else {
    if (heading) heading.textContent = 'Login';
    if (sub) sub.textContent = 'Shivamogga District Police — Station & Duty Roster';
    if (label) label.textContent = 'Assigned Station / CPI ID';
  }
  document.getElementById('loginModal').classList.remove('hidden');
  userIdInput?.focus();
}

['openHeaderLoginBtn', 'heroLoginBtn'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', openLoginModal);
});

const HERO_SLIDES_I18N = {
  en: [
    {
      title: 'SHIVAMOGGA<br/>DISTRICT POLICE',
      tagline: 'Service to the Public &ndash; Commitment to Safety',
    },
    {
      title: 'DISCIPLINE &amp;<br/>PUBLIC TRUST',
      tagline: 'Transparent Manpower &amp; Shift Management Portal',
    },
  ],
  kn: [
    {
      title: 'ಶಿವಮೊಗ್ಗ<br/>ಜಿಲ್ಲಾ ಪೊಲೀಸ್',
      tagline: 'ಜನಸೇವೆ &ndash; ಸುರಕ್ಷತೆಗೆ ಬದ್ಧತೆ',
    },
    {
      title: 'ಶಿಸ್ತು ಮತ್ತು<br/>ಸಾರ್ವಜನಿಕ ವಿಶ್ವಾಸ',
      tagline: 'ಪಾರದರ್ಶಕ ಮಾನವಶಕ್ತಿ ಮತ್ತು ಪಾಳಿ ನಿರ್ವಹಣಾ ಪೋರ್ಟಲ್',
    },
  ],
};
let currentHeroSlide = 0;
let currentLang = localStorage.getItem('police360_lang') || 'en';

function setHeroSlide(idx) {
  const slides = HERO_SLIDES_I18N[currentLang] || HERO_SLIDES_I18N.en;
  currentHeroSlide = (idx + slides.length) % slides.length;
  const s = slides[currentHeroSlide];
  document.getElementById('heroSlideTitle').innerHTML = s.title;
  document.getElementById('heroSlideTagline').innerHTML = s.tagline;
  document.querySelectorAll('#heroDots .hero-dot').forEach((d, i) => {
    d.classList.toggle('active', i === currentHeroSlide);
  });
}

// Public navbar navigation active state & smooth scroll
document.querySelectorAll('.gov-navbar .gov-nav-link').forEach((link) => {
  link.addEventListener('click', (e) => {
    const href = link.getAttribute('href');
    if (href && href.startsWith('#')) {
      e.preventDefault();
      document.querySelectorAll('.gov-navbar .gov-nav-link').forEach((l) => l.classList.remove('active'));
      link.classList.add('active');
      const target = document.querySelector(href);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  });
});

document.getElementById('heroPrevBtn').addEventListener('click', () => setHeroSlide(currentHeroSlide - 1));
document.getElementById('heroNextBtn').addEventListener('click', () => setHeroSlide(currentHeroSlide + 1));
document.querySelectorAll('#heroDots .hero-dot').forEach((dot) => {
  dot.addEventListener('click', () => setHeroSlide(Number(dot.getAttribute('data-slide'))));
});

// ---------------- LOGIN ----------------
const loginError = document.getElementById('loginError');
const loginInfoMsg = document.getElementById('loginInfoMsg');
const passwordInput = document.getElementById('password');
const userIdInput = document.getElementById('userId');
const securityCodeInput = document.getElementById('securityCodeInput');
const securityCodeBox = document.getElementById('securityCodeBox');

function generateSecurityCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

let activeSecurityCode = generateSecurityCode();
if (securityCodeBox) securityCodeBox.textContent = activeSecurityCode;

document.getElementById('refreshCodeBtn')?.addEventListener('click', () => {
  activeSecurityCode = generateSecurityCode();
  if (securityCodeBox) securityCodeBox.textContent = activeSecurityCode;
  if (securityCodeInput) securityCodeInput.value = '';
});

const savedRememberedId = localStorage.getItem('police360_remember_id');
if (savedRememberedId && userIdInput) {
  userIdInput.value = savedRememberedId;
}

document.getElementById('togglePasswordBtn')?.addEventListener('click', () => {
  passwordInput.type = passwordInput.type === 'password' ? 'text' : 'password';
});

// Accessibility font-size controls (A-, A, A+) synced across public portal & workspace
const FONT_SCALE_CONFIG = {
  dec: { zoom: '0.9', size: '12px' },
  reset: { zoom: '1', size: '13.5px' },
  inc: { zoom: '1.12', size: '15.5px' },
};
let currentFontScale = localStorage.getItem('police360_font_scale') || 'reset';

function applyFontScale(scale) {
  const key = FONT_SCALE_CONFIG[scale] ? scale : 'reset';
  currentFontScale = key;
  localStorage.setItem('police360_font_scale', key);
  const cfg = FONT_SCALE_CONFIG[key];
  document.documentElement.style.zoom = cfg.zoom;
  document.body.style.fontSize = cfg.size;

  ['fontDecBtn', 'appFontDecBtn'].forEach((id) => document.getElementById(id)?.classList.toggle('active', key === 'dec'));
  ['fontResetBtn', 'appFontResetBtn'].forEach((id) => document.getElementById(id)?.classList.toggle('active', key === 'reset'));
  ['fontIncBtn', 'appFontIncBtn'].forEach((id) => document.getElementById(id)?.classList.toggle('active', key === 'inc'));
}

[
  { id: 'fontDecBtn', scale: 'dec' },
  { id: 'fontResetBtn', scale: 'reset' },
  { id: 'fontIncBtn', scale: 'inc' },
  { id: 'appFontDecBtn', scale: 'dec' },
  { id: 'appFontResetBtn', scale: 'reset' },
  { id: 'appFontIncBtn', scale: 'inc' },
].forEach((cfg) => {
  document.getElementById(cfg.id)?.addEventListener('click', () => applyFontScale(cfg.scale));
});

applyFontScale(currentFontScale);

// Set initial header date on login screen
document.getElementById('govLoginDate').textContent = formatDate(new Date());

// Language toggle (English / Kannada) across public portal & workspace
const GOV_I18N = {
  en: {
    utilLeft: 'SHIVAMOGGA DISTRICT POLICE',
    kicker: 'KARNATAKA STATE POLICE',
    title: 'SHIVAMOGGA DISTRICT POLICE',
    sub: 'Service to the Public – Commitment to Safety',
    navHome: 'Home',
    navNotices: 'Announcements & Notices',
    navContact: 'Contact & Helplines',
    loginBtn: 'Login',
    heroNotices: 'Announcements & Notices',
    announcementsHeading: 'DEPARTMENT ANNOUNCEMENTS',
    noticesHeading: 'DEPARTMENT CIRCULARS',
    heading: 'Login',
    userId: 'Assigned Station / CPI ID',
    password: 'Password',
    remember: 'Remember Me',
    login: 'Sign in',
    reset: 'Reset',
    signOut: 'Sign Out',
  },
  kn: {
    utilLeft: 'ಶಿವಮೊಗ್ಗ ಜಿಲ್ಲಾ ಪೊಲೀಸ್',
    kicker: 'ಕರ್ನಾಟಕ ರಾಜ್ಯ ಪೊಲೀಸ್',
    title: 'ಶಿವಮೊಗ್ಗ ಜಿಲ್ಲಾ ಪೊಲೀಸ್',
    sub: 'ಜನಸೇವೆ – ಸುರಕ್ಷತೆಗೆ ಬದ್ಧತೆ',
    navHome: 'ಮುಖಪುಟ',
    navNotices: 'ಪ್ರಕಟಣೆಗಳು ಮತ್ತು ಸೂಚನೆಗಳು',
    navContact: 'ಸಂಪರ್ಕ ಮತ್ತು ಸಹಾಯವಾಣಿ',
    loginBtn: 'ಲಾಗಿನ್',
    heroNotices: 'ಪ್ರಕಟಣೆಗಳು ಮತ್ತು ಸೂಚನೆಗಳು',
    announcementsHeading: 'ಇಲಾಖಾ ಪ್ರಕಟಣೆಗಳು',
    noticesHeading: 'ಇಲಾಖಾ ಸುತ್ತೋಲೆಗಳು',
    heading: 'ಲಾಗಿನ್',
    userId: 'ನಿಯೋಜಿತ ಠಾಣೆ / CPI ಐಡಿ',
    password: 'ಪಾಸ್‌ವರ್ಡ್',
    remember: 'ನನ್ನನ್ನು ನೆನಪಿಡಿ',
    login: 'ಸೈನ್ ಇನ್',
    reset: 'ಮರುಹೊಂದಿಸಿ',
    signOut: 'ಲಾಗ್ ಔಟ್',
  },
};

function applyLanguage(lang) {
  currentLang = lang === 'kn' ? 'kn' : 'en';
  localStorage.setItem('police360_lang', currentLang);
  const t = GOV_I18N[currentLang];

  ['langEnBtn', 'appLangEnBtn'].forEach((id) => {
    document.getElementById(id)?.classList.toggle('active', currentLang === 'en');
  });
  ['langKnBtn', 'appLangKnBtn'].forEach((id) => {
    document.getElementById(id)?.classList.toggle('active', currentLang === 'kn');
  });

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setText('govUtilLeftText', t.utilLeft);
  setText('appUtilLeftText', t.utilLeft);
  setText('govDeptKicker', t.kicker);
  setText('govDeptTitle', t.title);
  setText('govDeptSub', t.sub);
  setText('navHomeLink', t.navHome);
  setText('navNoticesLink', t.navNotices);
  setText('navContactLink', t.navContact);
  setText('openHeaderLoginBtn', t.loginBtn);
  setText('heroLoginBtn', t.loginBtn);
  setText('heroNoticesBtn', t.heroNotices);
  setText('announcementsHeading', t.announcementsHeading);
  setText('noticesHeading', t.noticesHeading);
  setText('govLoginHeading', t.heading);
  setText('govUserIdLabel', t.userId);
  setText('govPasswordLabel', t.password);
  setText('govRememberText', t.remember);
  setText('loginSubmitBtn', t.login);
  setText('loginResetBtn', t.reset);
  setText('logoutBtn', t.signOut);

  setHeroSlide(currentHeroSlide);
  translateDOM(document.body, currentLang);
}

// Comprehensive English -> Kannada dictionary for full-page & workspace translation
const KN_PHRASES = {
  // Public Homepage: Quick Access Cards, Notices, Footer, Login Modal
  'POLICE ADMINISTRATION': 'ಪೊಲೀಸ್ ಆಡಳಿತ',
  'District Police Organisation and Key Officials.': 'ಜಿಲ್ಲಾ ಪೊಲೀಸ್ ಸಂಘಟನೆ ಮತ್ತು ಪ್ರಮುಖ ಅಧಿಕಾರಿಗಳು.',
  'POLICE STATIONS': 'ಪೊಲೀಸ್ ಠಾಣೆಗಳು',
  'List of Police Stations in Shivamogga District.': 'ಶಿವಮೊಗ್ಗ ಜಿಲ್ಲೆಯ ಪೊಲೀಸ್ ಠಾಣೆಗಳ ಪಟ್ಟಿ.',
  'DUTY ROSTER & SHIFTS': 'ಕರ್ತವ್ಯ ರೋಸ್ಟರ್ ಮತ್ತು ಪಾಳಿಗಳು',
  'Fair Shift Allocation, Night Rotation and Beat Duties.': 'ನ್ಯಾಯಯುತ ಪಾಳಿ ಹಂಚಿಕೆ, ರಾತ್ರಿ ಸರದಿ ಮತ್ತು ಬೀಟ್ ಕರ್ತವ್ಯಗಳು.',
  'ANNOUNCEMENTS': 'ಪ್ರಕಟಣೆಗಳು',
  'Latest Updates and Department Information.': 'ಇತ್ತೀಚಿನ ಮಾಹಿತಿ ಮತ್ತು ಇಲಾಖಾ ವಿವರಗಳು.',
  'IMPORTANT NOTICES': 'ಪ್ರಮುಖ ಸೂಚನೆಗಳು',
  'Circulars, Advisories and Public Alerts.': 'ಸುತ್ತೋಲೆಗಳು, ಸಲಹೆಗಳು ಮತ್ತು ಎಚ್ಚರಿಕೆಗಳು.',
  'DEPARTMENT ANNOUNCEMENTS': 'ಇಲಾಖಾ ಪ್ರಕಟಣೆಗಳು',
  'DEPARTMENT CIRCULARS': 'ಇಲಾಖಾ ಸುತ್ತೋಲೆಗಳು',
  'View All →': 'ಎಲ್ಲಾ ನೋಡಿ →',
  'NEW': 'ಹೊಸದು',
  'District Police – Training Programme Schedule': 'ಜಿಲ್ಲಾ ಪೊಲೀಸ್ – ತರಬೇತಿ ಕಾರ್ಯಕ್ರಮದ ವೇಳಾಪಟ್ಟಿ',
  'Internal Order · Shivamogga Police Training Cell': 'ಆಂತರಿಕ ಆದೇಶ · ಶಿವಮೊಗ್ಗ ಪೊಲೀಸ್ ತರಬೇತಿ ಘಟಕ',
  'Weekly Duty Roster & Fair Night-Shift Rotation': 'ವಾರದ ಕರ್ತವ್ಯ ರೋಸ್ಟರ್ ಮತ್ತು ನ್ಯಾಯಯುತ ರಾತ್ರಿ ಪಾಳಿ ಸರದಿ',
  'Station Command · Vinobhanagara Police Station': 'ಠಾಣಾ ಆದೇಶ · ವಿನೋಬನಗರ ಪೊಲೀಸ್ ಠಾಣೆ',
  'Leave, Weekly-Off & OOD Reporting Guidelines': 'ರಜೆ, ವಾರದ ರಜೆ ಮತ್ತು OOD ವರದಿ ಮಾರ್ಗಸೂಚಿಗಳು',
  'District HRMS Cell · Shivamogga': 'ಜಿಲ್ಲಾ HRMS ಘಟಕ · ಶಿವಮೊಗ್ಗ',
  'Station Roll-Call & Shift Handover Protocol': 'ಠಾಣಾ ಹಾಜರಾತಿ ಮತ್ತು ಪಾಳಿ ಹಸ್ತಾಂತರ ನಿಯಮಗಳು',
  'Department Circular · All Ranks': 'ಇಲಾಖಾ ಸುತ್ತೋಲೆ · ಎಲ್ಲಾ ಶ್ರೇಣಿಗಳು',
  'Bandobast & VIP Escort Deployment Instructions': 'ಬಂದೋಬಸ್ತ್ ಮತ್ತು ವಿಐಪಿ ಎಸ್ಕಾರ್ಟ್ ನಿಯೋಜನೆ ಸೂಚನೆಗಳು',
  'Department Circular · District Control Room': 'ಇಲಾಖಾ ಸುತ್ತೋಲೆ · ಜಿಲ್ಲಾ ನಿಯಂತ್ರಣ ಕೊಠಡಿ',
  'Beat Patrol & Night Check-In Compliance': 'ಬೀಟ್ ಗಸ್ತು ಮತ್ತು ರಾತ್ರಿ ಚೆಕ್-ಇನ್ ಪಾಲನೆ',
  'Department Circular · Vinobhanagara PS': 'ಇಲಾಖಾ ಸುತ್ತೋಲೆ · ವಿನೋಬನಗರ ಪೊಲೀಸ್ ಠಾಣೆ',
  'Monthly Manpower & Attendance Audit Guidelines': 'ಮಾಸಿಕ ಮಾನವಶಕ್ತಿ ಮತ್ತು ಹಾಜರಾತಿ ಆಡಿಟ್ ಮಾರ್ಗಸೂಚಿಗಳು',
  'Department Circular · SP Office HRMS': 'ಇಲಾಖಾ ಸುತ್ತೋಲೆ · ಎಸ್‌ಪಿ ಕಚೇರಿ HRMS',
  'PORTAL NAVIGATION': 'ಪೋರ್ಟಲ್ ನ್ಯಾವಿಗೇಷನ್',
  'Quick Access': 'ತ್ವರಿತ ಪ್ರವೇಶ',
  'Department Circulars': 'ಇಲಾಖಾ ಸುತ್ತೋಲೆಗಳು',
  'CONTROL ROOM & HELPLINES': 'ನಿಯಂತ್ರಣ ಕೊಠಡಿ ಮತ್ತು ಸಹಾಯವಾಣಿ',
  'ERSS Emergency: 112': 'ERSS ತುರ್ತು ಸೇವೆ: 112',
  'District Control: 08182-261413': 'ಜಿಲ್ಲಾ ನಿಯಂತ್ರಣ ಕೊಠಡಿ: 08182-261413',
  'Vinobhanagara PS HRMS': 'ವಿನೋಬನಗರ ಪೊಲೀಸ್ ಠಾಣೆ HRMS',
  'Office of the Superintendent of Police, Shivamogga': 'ಪೊಲೀಸ್ ಅಧೀಕ್ಷಕರ ಕಚೇರಿ, ಶಿವಮೊಗ್ಗ',
  'SHIVAMOGGA DISTRICT POLICE': 'ಶಿವಮೊಗ್ಗ ಜಿಲ್ಲಾ ಪೊಲೀಸ್',
  'Karnataka State Police': 'ಕರ್ನಾಟಕ ರಾಜ್ಯ ಪೊಲೀಸ್',
  'Government of Karnataka': 'ಕರ್ನಾಟಕ ಸರ್ಕಾರ',
  'QUICK LINKS': 'ತ್ವರಿತ ಲಿಂಕ್‌ಗಳು',
  'Home': 'ಮುಖಪುಟ',
  'About Police': 'ಪೊಲೀಸ್ ಕುರಿತು',
  'Police Administration': 'ಪೊಲೀಸ್ ಆಡಳಿತ',
  'Police Stations': 'ಪೊಲೀಸ್ ಠಾಣೆಗಳು',
  'IMPORTANT LINKS': 'ಪ್ರಮುಖ ಲಿಂಕ್‌ಗಳು',
  'Citizen Services': 'ನಾಗರಿಕ ಸೇವೆಗಳು',
  'Media & News': 'ಮಾಧ್ಯಮ ಮತ್ತು ಸುದ್ದಿ',
  'Notifications': 'ಅಧಿಸೂಚನೆಗಳು',
  'SUPPORT AND POLICY': 'ಬೆಂಬಲ ಮತ್ತು ನೀತಿ',
  'Contact Us': 'ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ',
  'Feedback': 'ಪ್ರತಿಕ್ರಿಯೆ',
  'Help & FAQs': 'ಸಹಾಯ ಮತ್ತು ಪ್ರಶ್ನೋತ್ತರ',
  'Privacy Policy': 'ಗೌಪ್ಯತಾ ನೀತಿ',
  'Terms & Conditions': 'ನಿಯಮಗಳು ಮತ್ತು ಷರತ್ತುಗಳು',
  'Terms and Conditions': 'ನಿಯಮಗಳು ಮತ್ತು ಷರತ್ತುಗಳು',
  'Accessibility Statement': 'ಪ್ರವೇಶಿಸುವಿಕೆ ಹೇಳಿಕೆ',
  'Accessibility': 'ಪ್ರವೇಶಿಸುವಿಕೆ',
  '© 2026 Shivamogga District Police, Government of Karnataka. All Rights Reserved.': '© 2026 ಶಿವಮೊಗ್ಗ ಜಿಲ್ಲಾ ಪೊಲೀಸ್, ಕರ್ನಾಟಕ ಸರ್ಕಾರ. ಎಲ್ಲಾ ಹಕ್ಕುಗಳನ್ನು ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ.',
  '© 2026 Shivamogga District Police – Karnataka State Police (Vinobhanagara Police Station). All Rights Reserved.': '© 2026 ಶಿವಮೊಗ್ಗ ಜಿಲ್ಲಾ ಪೊಲೀಸ್ – ಕರ್ನಾಟಕ ರಾಜ್ಯ ಪೊಲೀಸ್ (ವಿನೋಬನಗರ ಪೊಲೀಸ್ ಠಾಣೆ). ಎಲ್ಲಾ ಹಕ್ಕುಗಳನ್ನು ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ.',
  'Forgot Password?': 'ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿರುವಿರಾ?',
  'Demo / Training Account IDs:': 'ಖಾತೆ ಐಡಿಗಳು:',

  // Post-login User Bar, Breadcrumbs, Role Navigation Tabs
  'Welcome,': 'ಸ್ವಾಗತ,',
  'Vinobhanagara Police Station': 'ವಿನೋಬನಗರ ಪೊಲೀಸ್ ಠಾಣೆ',
  'Vinobhanagara PS': 'ವಿನೋಬನಗರ ಪೊ.ಠಾಣೆ',
  'Shivamogga District Police': 'ಶಿವಮೊಗ್ಗ ಜಿಲ್ಲಾ ಪೊಲೀಸ್',
  'Quick Jump': 'ತ್ವರಿತ ಹುಡುಕಾಟ',
  'Sign Out': 'ಲಾಗ್ ಔಟ್',
  'Manpower Dashboard': 'ಮಾನವಶಕ್ತಿ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
  'Smart Duty Roster': 'ಸ್ಮಾರ್ಟ್ ಕರ್ತವ್ಯ ರೋಸ್ಟರ್',
  'Personnel Register': 'ಸಿಬ್ಬಂದಿ ನೋಂದಣಿ',
  'Leave & Attendance': 'ರಜೆ ಮತ್ತು ಹಾಜರಾತಿ',
  'Reports & Audit Log': 'ವರದಿಗಳು ಮತ್ತು ಆಡಿಟ್ ಲಾಗ್',
  'Logout': 'ಲಾಗ್ ಔಟ್',
  'Personnel & Service Register': 'ಸಿಬ್ಬಂದಿ ಮತ್ತು ಸೇವಾ ನೋಂದಣಿ',
  'Org & Rank Management': 'ಸಂಘಟನೆ ಮತ್ತು ಶ್ರೇಣಿ ನಿರ್ವಹಣೆ',
  'Leave & Attendance Console': 'ರಜೆ ಮತ್ತು ಹಾಜರಾತಿ ವಿಭಾಗ',
  'Duty & Roster Oversight': 'ಕರ್ತವ್ಯ ಮತ್ತು ರೋಸ್ಟರ್ ಮೇಲ್ವಿಚಾರಣೆ',
  'Document & File Tracking': 'ದಾಖಲೆ ಮತ್ತು ಕಡತ ಟ್ರ್ಯಾಕಿಂಗ್',
  'Reports & Audit Trail': 'ವರದಿಗಳು ಮತ್ತು ಆಡಿಟ್ ದಾಖಲೆ',
  'Personnel Management': 'ಸಿಬ್ಬಂದಿ ನಿರ್ವಹಣೆ',
  'Leave & Availability': 'ರಜೆ ಮತ್ತು ಲಭ್ಯತೆ',
  'Duty Requirements': 'ಕರ್ತವ್ಯ ಅವಶ್ಯಕತೆಗಳು',
  'Smart Roster Generation': 'ಸ್ಮಾರ್ಟ್ ರೋಸ್ಟರ್ ರಚನೆ',
  'Approval & Audit': 'ಅನುಮೋದನೆ ಮತ್ತು ಆಡಿಟ್',
  'Station Overview': 'ಠಾಣಾ ಅವಲೋಕನ',
  'Smart Roster & Explainability': 'ಸ್ಮಾರ್ಟ್ ರೋಸ್ಟರ್ ಮತ್ತು ವಿವರಣೆ',
  'Approval, Print & Reports': 'ಅನುಮೋದನೆ, ಮುದ್ರಣ ಮತ್ತು ವರದಿಗಳು',
  'My Duties': 'ನನ್ನ ಕರ್ತವ್ಯಗಳು',
  'Assigned Personnel': 'ನಿಯೋಜಿತ ಸಿಬ್ಬಂದಿ',
  'Team Duty Schedules': 'ತಂಡದ ಕರ್ತವ್ಯ ವೇಳಾಪಟ್ಟಿ',
  'Attendance Monitoring': 'ಹಾಜರಾತಿ ಮೇಲ್ವಿಚಾರಣೆ',
  'Duty Completion Reports': 'ಕರ್ತವ್ಯ ಪೂರ್ಣಗೊಳಿಸುವಿಕೆ ವರದಿಗಳು',
  'Leave Approvals & My Leave': 'ರಜೆ ಅನುಮೋದನೆ ಮತ್ತು ನನ್ನ ರಜೆ',
  'My Shift Overview': 'ನನ್ನ ಪಾಳಿ ಅವಲೋಕನ',
  'Assigned Squad': 'ನಿಯೋಜಿತ ತಂಡ',
  'Attendance & Check-In': 'ಹಾಜರಾತಿ ಮತ್ತು ಚೆಕ್-ಇನ್',
  'Completion & Handover': 'ಪೂರ್ಣಗೊಳಿಸುವಿಕೆ ಮತ್ತು ಹಸ್ತಾಂತರ',
  'My Duties & Leave': 'ನನ್ನ ಕರ್ತವ್ಯಗಳು ಮತ್ತು ರಜೆ',
  'My Duty Roster': 'ನನ್ನ ಕರ್ತವ್ಯ ರೋಸ್ಟರ್',
  'Duty Location & Timings': 'ಕರ್ತವ್ಯ ಸ್ಥಳ ಮತ್ತು ಸಮಯ',
  'Leave Requests': 'ರಜೆ ಅರ್ಜಿಗಳು',
  'Attendance': 'ಹಾಜರಾತಿ',
  'Personnel Strength, Availability and Station Readiness Overview.': 'ಸಿಬ್ಬಂದಿ ಬಲ, ಲಭ್ಯತೆ ಮತ್ತು ಠಾಣಾ ಸನ್ನದ್ಧತೆ ಅವಲೋಕನ.',

  // KPI Cards, Table Headers, Common Buttons & Labels
  'Sanctioned Strength': 'ಮಂಜೂರಾದ ಬಲ',
  'Actual Strength': 'ಪ್ರಸ್ತುತ ಬಲ',
  'Available Today': 'ಇಂದು ಲಭ್ಯವಿರುವವರು',
  'Unavailable Today': 'ಇಂದು ಅಲಭ್ಯವಿರುವವರು',
  'Authorized': 'ಅಧಿಕೃತ',
  'Active Roll': 'ಸಕ್ರಿಯ ಪಟ್ಟಿ',
  'Deployable': 'ನಿಯೋಜನೆಗೆ ಲಭ್ಯ',
  'Shortage Alerts': 'ಕೊರತೆ ಎಚ್ಚರಿಕೆಗಳು',
  'Station Roster Status': 'ಠಾಣಾ ರೋಸ್ಟರ್ ಸ್ಥಿತಿ',
  'Roster': 'ರೋಸ್ಟರ್',
  'Week': 'ವಾರ',
  'Status': 'ಸ್ಥಿತಿ',
  'Action': 'ಕ್ರಿಯೆ',
  'Actions': 'ಕ್ರಿಯೆಗಳು',
  'Actor': 'ಕಾರ್ಯನಿರ್ವಾಹಕ',
  'Actual': 'ವಾಸ್ತವ',
  'Sanctioned': 'ಮಂಜೂರಾದ',
  'Available': 'ಲಭ್ಯ',
  'Unavailable': 'ಅಲಭ್ಯ',
  'Add Document / File': 'ದಾಖಲೆ / ಕಡತ ಸೇರಿಸಿ',
  'Add Personnel': 'ಸಿಬ್ಬಂದಿ ಸೇರಿಸಿ',
  'Alert': 'ಎಚ್ಚರಿಕೆ',
  'All': 'ಎಲ್ಲಾ',
  'Applicant': 'ಅರ್ಜಿದಾರರು',
  'Approve': 'ಅನುಮೋದಿಸಿ',
  'Approver': 'ಅನುಮೋದಕರು',
  'Approving Authority': 'ಅನುಮೋದನಾ ಪ್ರಾಧಿಕಾರ',
  'Assigned Beat / Post Location': 'ನಿಯೋಜಿತ ಬೀಟ್ / ಪೋಸ್ಟ್ ಸ್ಥಳ',
  'Assigned Duty': 'ನಿಯೋಜಿತ ಕರ್ತವ್ಯ',
  'Assigned Officer': 'ನಿಯೋಜಿತ ಅಧಿಕಾರಿ',
  'Availability': 'ಲಭ್ಯತೆ',
  'Avg. Night Duties': 'ಸರಾಸರಿ ರಾತ್ರಿ ಕರ್ತವ್ಯಗಳು',
  'Cancel': 'ರದ್ದುಮಾಡಿ',
  'Category': 'ವರ್ಗ',
  'Check In to Post': 'ಪೋಸ್ಟ್‌ಗೆ ಚೆಕ್-ಇನ್ ಮಾಡಿ',
  'Check-In Time': 'ಚೆಕ್-ಇನ್ ಸಮಯ',
  'Close': 'ಮುಚ್ಚಿ',
  'Completion Status': 'ಪೂರ್ಣಗೊಳಿಸುವಿಕೆ ಸ್ಥಿತಿ',
  'Confirm Override': 'ಬದಲಾವಣೆ ದೃಢೀಕರಿಸಿ',
  'Confirm Rejection': 'ತಿರಸ್ಕಾರ ದೃಢೀಕರಿಸಿ',
  'Create Account / Add Personnel': 'ಖಾತೆ ರಚಿಸಿ / ಸಿಬ್ಬಂದಿ ಸೇರಿಸಿ',
  'Date': 'ದಿನಾಂಕ',
  'Day': 'ಹಗಲು',
  'Days': 'ದಿನಗಳು',
  'Description': 'ವಿವರಣೆ',
  'Designation': 'ಹುದ್ದೆ',
  'Details': 'ವಿವರಗಳು',
  'Details / Reason': 'ವಿವರಗಳು / ಕಾರಣ',
  'Doc ID': 'ದಾಖಲೆ ಐಡಿ',
  'Document Type': 'ದಾಖಲೆ ಪ್ರಕಾರ',
  'Duty Allocation Justification': 'ಕರ್ತವ್ಯ ನಿಯೋಜನೆ ಸಮರ್ಥನೆ',
  'Duty Role': 'ಕರ್ತವ್ಯ ಪಾತ್ರ',
  'Employee Service Register': 'ಸಿಬ್ಬಂದಿ ಸೇವಾ ನೋಂದಣಿ',
  'Employment Status': 'ಸೇವಾ ಸ್ಥಿತಿ',
  'End Date': 'ಅಂತಿಮ ದಿನಾಂಕ',
  'Escalate to SI / CPI-1': 'SI / CPI-1 ಗೆ ವರದಿ ಮಾಡಿ',
  'File No.': 'ಕಡತ ಸಂಖ್ಯೆ',
  'File Number': 'ಕಡತ ಸಂಖ್ಯೆ',
  'Gender': 'ಲಿಂಗ',
  'Generate Smart Roster': 'ಸ್ಮಾರ್ಟ್ ರೋಸ್ಟರ್ ರಚಿಸಿ',
  'Handover Remarks': 'ಹಸ್ತಾಂತರ ಟಿಪ್ಪಣಿ',
  'Headcount': 'ಸಿಬ್ಬಂದಿ ಸಂಖ್ಯೆ',
  'ID': 'ಐಡಿ',
  'Info': 'ಮಾಹಿತಿ',
  'Label': 'ಲೇಬಲ್',
  'Leave Request Details': 'ರಜೆ ಅರ್ಜಿ ವಿವರಗಳು',
  'Leave Type': 'ರಜೆ ಪ್ರಕಾರ',
  'Level': 'ಮಟ್ಟ',
  'Location': 'ಸ್ಥಳ',
  'Location / Beat': 'ಸ್ಥಳ / ಬೀಟ್',
  'Mandatory Override Reason': 'ಬದಲಾವಣೆಗೆ ಕಡ್ಡಾಯ ಕಾರಣ',
  'Mandatory Rejection Reason': 'ತಿರಸ್ಕಾರಕ್ಕೆ ಕಡ್ಡಾಯ ಕಾರಣ',
  'Mark Attendance': 'ಹಾಜರಾತಿ ಗುರುತಿಸಿ',
  'Marked By': 'ಗುರುತಿಸಿದವರು',
  'Night': 'ರಾತ್ರಿ',
  'Night Duties': 'ರಾತ್ರಿ ಕರ್ತವ್ಯಗಳು',
  'Officer': 'ಅಧಿಕಾರಿ',
  'Officers': 'ಅಧಿಕಾರಿಗಳು',
  'Override Duty Assignment': 'ಕರ್ತವ್ಯ ನಿಯೋಜನೆ ಬದಲಾಯಿಸಿ',
  'Period': 'ಅವಧಿ',
  'Personnel': 'ಸಿಬ್ಬಂದಿ',
  'Post / Beat': 'ಪೋಸ್ಟ್ / ಬೀಟ್',
  'Print / Export A4': 'ಮುದ್ರಣ / A4 ರಫ್ತು',
  'Print A4': 'A4 ಮುದ್ರಣ',
  'Publish': 'ಪ್ರಕಟಿಸಿ',
  'Rank': 'ಶ್ರೇಣಿ',
  'Rank Group': 'ಶ್ರೇಣಿ ಗುಂಪು',
  'Reason': 'ಕಾರಣ',
  'Recorded On': 'ದಾಖಲಿಸಿದ ದಿನಾಂಕ',
  'Register Document / Inward File': 'ದಾಖಲೆ / ಒಳಬರುವ ಕಡತ ನೋಂದಣಿ',
  'Reject Leave Request': 'ರಜೆ ಅರ್ಜಿ ತಿರಸ್ಕರಿಸಿ',
  'Remarks': 'ಟಿಪ್ಪಣಿಗಳು',
  'Replacement Officer': 'ಬದಲಿ ಅಧಿಕಾರಿ',
  'Req. Rank': 'ಅಗತ್ಯ ಶ್ರೇಣಿ',
  'Request Type': 'ಅರ್ಜಿ ಪ್ರಕಾರ',
  'Required Rank': 'ಅಗತ್ಯವಿರುವ ಶ್ರೇಣಿ',
  'Review': 'ಪರಿಶೀಲಿಸಿ',
  'Role': 'ಪಾತ್ರ',
  'Roll-Call Status': 'ಹಾಜರಾತಿ ಸ್ಥಿತಿ',
  'Save Document': 'ದಾಖಲೆ ಉಳಿಸಿ',
  'Save Personnel': 'ಸಿಬ್ಬಂದಿ ಉಳಿಸಿ',
  'Scheduled Time': 'ನಿಗದಿತ ಸಮಯ',
  'Service No.': 'ಸೇವಾ ಸಂಖ್ಯೆ',
  'Shift': 'ಪಾಳಿ',
  'Shift Remarks': 'ಪಾಳಿ ಟಿಪ್ಪಣಿಗಳು',
  'Shortfall': 'ಕೊರತೆ',
  'Start / End Time': 'ಪ್ರಾರಂಭ / ಅಂತ್ಯ ಸಮಯ',
  'Start Date': 'ಪ್ರಾರಂಭ ದಿನಾಂಕ',
  'Submit Leave Request': 'ರಜೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ',
  'Submit Report': 'ವರದಿ ಸಲ್ಲಿಸಿ',
  'Submit Request': 'ಅರ್ಜಿ ಸಲ್ಲಿಸಿ',
  'Submit Shift Report': 'ಪಾಳಿ ವರದಿ ಸಲ್ಲಿಸಿ',
  'Submit to CPI': 'CPI ಗೆ ಸಲ್ಲಿಸಿ',
  'Submit to CPI-1': 'CPI-1 ಗೆ ಸಲ್ಲಿಸಿ',
  'Submit to SI': 'SI ಗೆ ಸಲ್ಲಿಸಿ',
  'Submitted By': 'ಸಲ್ಲಿಸಿದವರು',
  'Supervisor': 'ಮೇಲ್ವಿಚಾರಕರು',
  'Target': 'ಗುರಿ',
  'Temporary Password': 'ತಾತ್ಕಾಲಿಕ ಪಾಸ್‌ವರ್ಡ್',
  'Timestamp': 'ಸಮಯ ಮುದ್ರೆ',
  'Timing': 'ಸಮಯ',
  'Timings': 'ಸಮಯಗಳು',
  'Title': 'ಶೀರ್ಷಿಕೆ',
  'Title / Subject': 'ಶೀರ್ಷಿಕೆ / ವಿಷಯ',
  'Total Duties': 'ಒಟ್ಟು ಕರ್ತವ್ಯಗಳು',
  'Type': 'ಪ್ರಕಾರ',
  'Unfilled': 'ಭರ್ತಿಯಾಗದ',
  'Upcoming': 'ಮುಂಬರುವ',
  'Uploaded By': 'ಅಪ್‌ಲೋಡ್ ಮಾಡಿದವರು',
  'Verified By': 'ಪರಿಶೀಲಿಸಿದವರು',
  'Mobile App (PWA)': 'ಮೊಬೈಲ್ ಆ್ಯಪ್ (PWA)',
  'Download Field Officer App (PWA)': 'ಫೀಲ್ಡ್ ಆಫೀಸರ್ ಆ್ಯಪ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ (PWA)',
  'Download / Install App': 'ಆ್ಯಪ್ ಡೌನ್‌ಲೋಡ್ / ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ',
  'Install / Download App': 'ಆ್ಯಪ್ ಇನ್‌ಸ್ಟಾಲ್ / ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
  'Copy Mobile Link': 'ಮೊಬೈಲ್ ಲಿಂಕ್ ನಕಲಿಸಿ',
  'Officer Login': 'ಅಧಿಕಾರಿ ಲಾಗಿನ್',
  'Smartphones Only (PWA)': 'ಸ್ಮಾರ್ಟ್‌ಫೋನ್‌ಗಳಿಗೆ ಮಾತ್ರ (PWA)',
  'Open POLICE360 Web Portal': 'POLICE360 ವೆಬ್ ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ',
  'Field Officer Mobile Login': 'ಫೀಲ್ಡ್ ಆಫೀಸರ್ ಮೊಬೈಲ್ ಲಾಗಿನ್',
  'Acknowledge': 'ದೃಢೀಕರಿಸಿ',
  'Replay Alert Sound': 'ಎಚ್ಚರಿಕೆ ಶಬ್ದವನ್ನು ಮತ್ತೆ ಕೇಳಿ',
  'DUTY ALERT NOTIFICATION': 'ಕರ್ತವ್ಯ ಎಚ್ಚರಿಕೆ ಸೂಚನೆ',
  'Manpower Dashboard': 'ಮಾನವಶಕ್ತಿ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
  'Smart Duty Roster': 'ಸ್ಮಾರ್ಟ್ ಕರ್ತವ್ಯ ರೋಸ್ಟರ್',
  'Duty Map (GIS)': 'ಕರ್ತವ್ಯ ನಕ್ಷೆ (GIS)',
  'Personnel Register': 'ಸಿಬ್ಬಂದಿ ನೋಂದಣಿ',
  'Daily Attendance': 'ದೈನಂದಿನ ಹಾಜರಾತಿ',
  'Salary & Payroll': 'ವೇತನ ಮತ್ತು ಪೇರೋಲ್',
  'Transfers & Postings': 'ವರ್ಗಾವಣೆ ಮತ್ತು ನಿಯೋಜನೆ',
  'Leave & Approvals': 'ರಜೆ ಮತ್ತು ಅನುಮೋದನೆಗಳು',
  'Reports & Audit Log': 'ವರದಿಗಳು ಮತ್ತು ಆಡಿಟ್ ಲಾಗ್',
  'My Profile': 'ನನ್ನ ಪ್ರೊಫೈಲ್',
  'My Attendance History': 'ನನ್ನ ಹಾಜರಾತಿ ಇತಿಹಾಸ',
  'Leave & Attendance': 'ರಜೆ ಮತ್ತು ಹಾಜರಾತಿ',
  'Edit Profile': 'ಪ್ರೊಫೈಲ್ ತಿದ್ದುಪಡಿ',
  'Change Password': 'ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ',
  'Live Location': 'ಲೈವ್ ಸ್ಥಳ',
  'Live Police Worker Location Map': 'ಪೊಲೀಸ್ ಸಿಬ್ಬಂದಿ ಲೈವ್ ಸ್ಥಳ ನಕ್ಷೆ',
  'Refresh Locations': 'ಸ್ಥಳಗಳನ್ನು ರಿಫ್ರೆಶ್ ಮಾಡಿ',
  'AUTO-WATCH LIVE (10S)': 'ಸ್ವಯಂ ಲೈವ್ ವೀಕ್ಷಣೆ (10 ಸೆ)',
  'Generate Roster': 'ರೋಸ್ಟರ್ ರಚಿಸಿ',
  '+ Assign Duty': '+ ಕರ್ತವ್ಯ ನಿಯೋಜಿಸಿ',
  '+ Special Occasion': '+ ವಿಶೇಷ ಸಂದರ್ಭ',
  'Approve': 'ಅನುಮೋದಿಸಿ',
  'Export CSV': 'CSV ರಫ್ತು',
  'Export Excel (CSV)': 'Excel (CSV) ರಫ್ತು',
  'Print': 'ಮುದ್ರಿಸಿ',
  'Print / PDF': 'ಮುದ್ರಣ / PDF',
  'Refresh': 'ರಿಫ್ರೆಶ್',
  'Daily': 'ದೈನಂದಿನ',
  'Weekly (Sun–Sat)': 'ವಾರದ (ಭಾನು–ಶನಿ)',
  'Monthly': 'ಮಾಸಿಕ',
  'All': 'ಎಲ್ಲಾ',
  'Day': 'ಹಗಲು',
  'Night': 'ರಾತ್ರಿ',
  'Why?': 'ಏಕೆ?',
  'Edit': 'ತಿದ್ದುಪಡಿ',
  'Assign': 'ನಿಯೋಜಿಸಿ',
  'Fill Absentees': 'ಗೈರುಹಾಜರಾದವರನ್ನು ಭರ್ತಿ ಮಾಡಿ',
  'Check-In to Post': 'ಕರ್ತವ್ಯ ಸ್ಥಳದಲ್ಲಿ ಚೆಕ್-ಇನ್ ಮಾಡಿ',
  'Notify Roster Head & Superior': 'ರೋಸ್ಟರ್ ಮುಖ್ಯಸ್ಥರಿಗೆ ಮತ್ತು ಮೇಲಧಿಕಾರಿಗಳಿಗೆ ತಿಳಿಸಿ',
  'Create Beat': 'ಬೀಟ್ ರಚಿಸಿ',
  'Allocate Duty': 'ಕರ್ತವ್ಯ ಹಂಚಿಕೆ',
  'Publish All': 'ಎಲ್ಲವನ್ನು ಪ್ರಕಟಿಸಿ',
  'Generate Monthly Payroll': 'ಮಾಸಿಕ ವೇತನ ರಚಿಸಿ',
  'Submit for Review': 'ಪರಿಶೀಲನೆಗೆ ಸಲ್ಲಿಸಿ',
  'Create Transfer Order': 'ವರ್ಗಾವಣೆ ಆದೇಶ ರಚಿಸಿ',
  'Save Changes': 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ',
  'Cancel': 'ರದ್ದುಮಾಡಿ',
  'Close': 'ಮುಚ್ಚಿ',
  'Search beat / location...': 'ಬೀಟ್ / ಸ್ಥಳ ಹುಡುಕಿ...',
  'Officer / Service No.': 'ಅಧಿಕಾರಿ / ಸೇವಾ ಸಂಖ್ಯೆ',
  'Duty Type': 'ಕರ್ತವ್ಯ ಪ್ರಕಾರ',
  'All Beats': 'ಎಲ್ಲಾ ಬೀಟ್‌ಗಳು',
  'All Shifts': 'ಎಲ್ಲಾ ಪಾಳಿಗಳು',
  'History': 'ಇತಿಹಾಸ',
  'Scroll Zoom: OFF (Click to Zoom)': 'ಸ್ಕ್ರಾಲ್ ಜೂಮ್: ಆಫ್ (ಜೂಮ್ ಮಾಡಲು ಕ್ಲಿಕ್ ಮಾಡಿ)',
  'Scroll Zoom: ON (Scroll to Zoom)': 'ಸ್ಕ್ರಾಲ್ ಜೂಮ್: ಆನ್ (ಜೂಮ್ ಮಾಡಲು ಸ್ಕ್ರಾಲ್ ಮಾಡಿ)',
  'My Salary': 'ನನ್ನ ವೇತನ',
  'My Transfers': 'ನನ್ನ ವರ್ಗಾವಣೆಗಳು',
  'My Duty & Location': 'ನನ್ನ ಕರ್ತವ್ಯ ಮತ್ತು ಸ್ಥಳ',
  'About Department': 'ಇಲಾಖೆಯ ಬಗ್ಗೆ',
  'Important Links': 'ಪ್ರಮುಖ ಲಿಂಕ್‌ಗಳು',
  'Help and Support': 'ಸಹಾಯ ಮತ್ತು ಬೆಂಬಲ',
  'Privacy Policy': 'ಗೌಪ್ಯತಾ ನೀತಿ',
  'Terms and Conditions': 'ನಿಯಮಗಳು ಮತ್ತು ಷರತ್ತುಗಳು',
  'Accessibility': 'ಪ್ರವೇಶಿಸುವಿಕೆ',
  'Department Information': 'ಇಲಾಖೆಯ ಮಾಹಿತಿ',
};

const KN_PHRASES_LOWER = new Map(Object.entries(KN_PHRASES).map(([k, v]) => [k.toLowerCase(), v]));
const ORIGINAL_EN_TEXT = new WeakMap();
const ORIGINAL_EN_ATTRS = new WeakMap();
let isTranslatingDOM = false;
let domTranslateTimer = null;

function toKannadaDynamic(str) {
  if (!str) return null;
  if (KN_PHRASES[str]) return KN_PHRASES[str];
  const lowerMatch = KN_PHRASES_LOWER.get(str.toLowerCase());
  if (lowerMatch) return lowerMatch;
  if (str.startsWith('Service No: ')) return str.replace('Service No: ', 'ಸೇವಾ ಸಂಖ್ಯೆ: ');
  if (str.startsWith('Roster #')) return str.replace('Roster #', 'ರೋಸ್ಟರ್ #').replace('GENERATED', 'ರಚಿಸಲಾಗಿದೆ').replace('APPROVED', 'ಅನುಮೋದಿಸಲಾಗಿದೆ').replace('PUBLISHED', 'ಪ್ರಕಟಿಸಲಾಗಿದೆ');
  if (str.startsWith('Watching ')) return str.replace('Watching ', 'ವೀಕ್ಷಿಸಲಾಗುತ್ತಿದೆ: ').replace('Assigned Post Coordinates (Awaiting Officer GPS Check-In)', 'ನಿಯೋಜಿತ ಸ್ಥಳದ ನಿರ್ದೇಶಾಂಕಗಳು (ಅಧಿಕಾರಿ GPS ಚೆಕ್-ಇನ್ ನಿರೀಕ್ಷಿಸಲಾಗುತ್ತಿದೆ)');
  if (str.includes('slot(s) need replacement')) return str.replace('slot(s) need replacement due to absentee / leave / unfilled duty', 'ಸ್ಥಾನಗಳಿಗೆ ಗೈರು / ರಜೆ ಕಾರಣ ಬದಲಿ ಅಗತ್ಯವಿದೆ');
  return null;
}

function translateDOM(root, lang) {
  if (!root || isTranslatingDOM) return;
  isTranslatingDOM = true;
  try {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        const tag = parent.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CODE' || tag === 'TEXTAREA') {
          return NodeFilter.FILTER_REJECT;
        }
        const trimmed = node.nodeValue.trim();
        if (!trimmed) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    let node;
    while ((node = walker.nextNode())) {
      if (!ORIGINAL_EN_TEXT.has(node)) {
        ORIGINAL_EN_TEXT.set(node, node.nodeValue);
      }
      const orig = ORIGINAL_EN_TEXT.get(node);
      if (lang === 'en') {
        if (node.nodeValue !== orig) node.nodeValue = orig;
      } else {
        const trimmed = orig.trim();
        const translated = toKannadaDynamic(trimmed);
        if (translated) {
          node.nodeValue = orig.replace(trimmed, translated);
        }
      }
    }

    // Also translate placeholder and title attributes across inputs/buttons
    const attrEls = root.querySelectorAll('[placeholder], [title]');
    attrEls.forEach((el) => {
      if (!ORIGINAL_EN_ATTRS.has(el)) {
        ORIGINAL_EN_ATTRS.set(el, {
          placeholder: el.getAttribute('placeholder'),
          title: el.getAttribute('title'),
        });
      }
      const origAttrs = ORIGINAL_EN_ATTRS.get(el);
      ['placeholder', 'title'].forEach((attr) => {
        const val = origAttrs[attr];
        if (!val) return;
        if (lang === 'en') {
          if (el.getAttribute(attr) !== val) el.setAttribute(attr, val);
        } else {
          const translated = toKannadaDynamic(val.trim());
          if (translated) el.setAttribute(attr, translated);
        }
      });
    });
  } finally {
    isTranslatingDOM = false;
  }
}

const domTranslateObserver = new MutationObserver(() => {
  if (currentLang === 'kn' && !isTranslatingDOM) {
    if (domTranslateTimer) clearTimeout(domTranslateTimer);
    domTranslateTimer = setTimeout(() => {
      translateDOM(document.body, 'kn');
    }, 60);
  }
});
domTranslateObserver.observe(document.body, { childList: true, subtree: true });

['langEnBtn', 'langKnBtn', 'appLangEnBtn', 'appLangKnBtn'].forEach((btnId) => {
  const el = document.getElementById(btnId);
  if (el) {
    el.addEventListener('click', () => {
      const lang = el.getAttribute('data-lang') || (btnId.includes('Kn') ? 'kn' : 'en');
      applyLanguage(lang);
    });
  }
});

// Language initialization (runs after KN_PHRASES & translateDOM are defined)
applyLanguage(currentLang);

const FOOTER_MODAL_CONTENT = {
  about: {
    en: {
      title: 'About Department',
      body: '<p><strong>POLICE360 — Shivamogga District Police HRMS</strong> is the official manpower, smart duty roster, GIS beat monitoring, attendance, payroll, and transfer management portal for Vinobhanagara Police Station, Karnataka State Police.</p>',
    },
    kn: {
      title: 'ಇಲಾಖೆಯ ಬಗ್ಗೆ',
      body: '<p><strong>POLICE360 — ಶಿವಮೊಗ್ಗ ಜಿಲ್ಲಾ ಪೊಲೀಸ್ HRMS</strong> ಕರ್ನಾಟಕ ರಾಜ್ಯ ಪೊಲೀಸ್, ವಿನೋಬನಗರ ಪೊಲೀಸ್ ಠಾಣೆಯ ಅಧಿಕೃತ ಮಾನವಶಕ್ತಿ, ಸ್ಮಾರ್ಟ್ ಕರ್ತವ್ಯ ರೋಸ್ಟರ್, GIS ಬೀಟ್ ಮೇಲ್ವಿಚಾರಣೆ, ಹಾಜರಾತಿ, ವೇತನ ಮತ್ತು ವರ್ಗಾವಣೆ ನಿರ್ವಹಣಾ ಪೋರ್ಟಲ್ ಆಗಿದೆ.</p>',
    },
  },
  links: {
    en: {
      title: 'Important Links',
      body: '<ul><li>Karnataka State Police Official Portal: <strong>ksp.karnataka.gov.in</strong></li><li>ERSS Emergency Helpline: <strong>112</strong></li><li>District Control Room (Shivamogga): <strong>08182-261413</strong></li></ul>',
    },
    kn: {
      title: 'ಪ್ರಮುಖ ಲಿಂಕ್‌ಗಳು',
      body: '<ul><li>ಕರ್ನಾಟಕ ರಾಜ್ಯ ಪೊಲೀಸ್ ಅಧಿಕೃತ ಪೋರ್ಟಲ್: <strong>ksp.karnataka.gov.in</strong></li><li>ERSS ತುರ್ತು ಸಹಾಯವಾಣಿ: <strong>112</strong></li><li>ಜಿಲ್ಲಾ ನಿಯಂತ್ರಣ ಕೊಠಡಿ (ಶಿವಮೊಗ್ಗ): <strong>08182-261413</strong></li></ul>',
    },
  },
  support: {
    en: {
      title: 'Help and Support',
      body: '<p>For login, password reset, duty roster, or GPS check-in support, contact your Station House Officer (CSI/SI) or District HRMS Administrator at <strong>08182-261413</strong>.</p>',
    },
    kn: {
      title: 'ಸಹಾಯ ಮತ್ತು ಬೆಂಬಲ',
      body: '<p>ಲಾಗಿನ್, ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವಿಕೆ, ಕರ್ತವ್ಯ ರೋಸ್ಟರ್ ಅಥವಾ GPS ಚೆಕ್-ಇನ್ ಸಹಾಯಕ್ಕಾಗಿ ನಿಮ್ಮ ಠಾಣಾಧಿಕಾರಿ (CSI/SI) ಅಥವಾ ಜಿಲ್ಲಾ HRMS ನಿರ್ವಾಹಕರನ್ನು <strong>08182-261413</strong> ನಲ್ಲಿ ಸಂಪರ್ಕಿಸಿ.</p>',
    },
  },
  privacy: {
    en: {
      title: 'Privacy Policy',
      body: '<p>All personnel records, salary details, attendance logs, and duty GPS coordinates are strictly restricted to authorized Karnataka State Police personnel under role-based access control and audit logging.</p>',
    },
    kn: {
      title: 'ಗೌಪ್ಯತಾ ನೀತಿ',
      body: '<p>ಎಲ್ಲಾ ಸಿಬ್ಬಂದಿ ದಾಖಲೆಗಳು, ವೇತನ ವಿವರಗಳು, ಹಾಜರಾತಿ ಲಾಗ್‌ಗಳು ಮತ್ತು ಕರ್ತವ್ಯ GPS ನಿರ್ದೇಶಾಂಕಗಳು ಪಾತ್ರ-ಆಧಾರಿತ ಪ್ರವೇಶ ನಿಯಂತ್ರಣ ಮತ್ತು ಆಡಿಟ್ ಲಾಗಿಂಗ್ ಅಡಿಯಲ್ಲಿ ಅಧಿಕೃತ ಕರ್ನಾಟಕ ರಾಜ್ಯ ಪೊಲೀಸ್ ಸಿಬ್ಬಂದಿಗೆ ಮಾತ್ರ ಸೀಮಿತವಾಗಿವೆ.</p>',
    },
  },
  terms: {
    en: {
      title: 'Terms and Conditions',
      body: '<p>Authorized police personnel must use their individual Service Number credentials. Unauthorized access, sharing of credentials, or tampering with duty/attendance records is subject to departmental action.</p>',
    },
    kn: {
      title: 'ನಿಯಮಗಳು ಮತ್ತು ಷರತ್ತುಗಳು',
      body: '<p>ಅಧಿಕೃತ ಪೊಲೀಸ್ ಸಿಬ್ಬಂದಿ ತಮ್ಮ ವೈಯಕ್ತಿಕ ಸೇವಾ ಸಂಖ್ಯೆ ರುಜುವಾತುಗಳನ್ನು ಮಾತ್ರ ಬಳಸಬೇಕು. ಅನಧಿಕೃತ ಪ್ರವೇಶ ಅಥವಾ ಕರ್ತವ್ಯ/ಹಾಜರಾತಿ ದಾಖಲೆಗಳಲ್ಲಿ ಹಸ್ತಕ್ಷೇಪ ಇಲಾಖಾ ಕ್ರಮಕ್ಕೆ ಒಳಪಡುತ್ತದೆ.</p>',
    },
  },
  accessibility: {
    en: {
      title: 'Accessibility',
      body: '<p>Use the <strong>A- / A / A+</strong> font controls and <strong>English / ಕನ್ನಡ</strong> language toggle in the top bar for comfortable reading. Press <strong>Ctrl+K</strong> inside the portal for Quick Jump navigation.</p>',
    },
    kn: {
      title: 'ಪ್ರವೇಶಿಸುವಿಕೆ',
      body: '<p>ಸುಲಭ ಓದುವಿಕೆಗಾಗಿ ಮೇಲ್ಭಾಗದ ಪಟ್ಟಿಯಲ್ಲಿರುವ <strong>A- / A / A+</strong> ಅಕ್ಷರ ಗಾತ್ರ ನಿಯಂತ್ರಣಗಳು ಮತ್ತು <strong>English / ಕನ್ನಡ</strong> ಭಾಷಾ ಆಯ್ಕೆಯನ್ನು ಬಳಸಿ. ತ್ವರಿತ ನ್ಯಾವಿಗೇಷನ್‌ಗಾಗಿ ಪೋರ್ಟಲ್ ಒಳಗೆ <strong>Ctrl+K</strong> ಒತ್ತಿರಿ.</p>',
    },
  },
};

document.addEventListener('click', (e) => {
  const link = e.target.closest('.gov-footer-modal-link');
  if (!link) return;
  e.preventDefault();
  const key = link.getAttribute('data-footer-key');
  const lang = currentLang === 'kn' ? 'kn' : 'en';
  const entry = FOOTER_MODAL_CONTENT[key]?.[lang] || FOOTER_MODAL_CONTENT[key]?.en;
  if (!entry) return;
  const titleEl = document.getElementById('govFooterModalTitle');
  const bodyEl = document.getElementById('govFooterModalBody');
  if (titleEl) titleEl.textContent = entry.title;
  if (bodyEl) bodyEl.innerHTML = entry.body;
  document.getElementById('govFooterInfoModal')?.classList.remove('hidden');
});

const HOMEPAGE_NOTICE_DETAILS = {
  'ann-1': {
    title: 'District Police – Training Programme Schedule (29 DEC)',
    body: '<p><strong>Issued by:</strong> Shivamogga Police Training Cell</p><p>All nominated PC, WPC, HC, and ASI personnel must report to the District Training Centre at 08:30 hrs. Officers marked under <em>TRAINING</em> in HRMS are automatically excluded from conflicting beat duties.</p>',
  },
  'ann-2': {
    title: 'Weekly Duty Roster & Fair Night-Shift Rotation (27 DEC)',
    body: '<p><strong>Issued by:</strong> Station Command · Vinobhanagara Police Station</p><p>Weekly rosters now enforce automatic night-shift rotation and workload balancing via POLICE360 Smart Roster. Officers completing consecutive night shifts are prioritized for day-shift rotation in the next cycle.</p>',
  },
  'ann-3': {
    title: 'Leave, Weekly-Off & OOD Reporting Guidelines (24 DEC)',
    body: '<p><strong>Issued by:</strong> District HRMS Cell · Shivamogga</p><p>All leave and weekly-off requests must be submitted in POLICE360 for hierarchical approval (PC/WPC → HC → ASI → SI → CPI → HRMS). Approved leaves automatically sync with roster availability.</p>',
  },
  'cir-1': {
    title: 'Station Roll-Call & Shift Handover Protocol',
    body: '<p><strong>Circular:</strong> All Ranks</p><p>Outgoing shift personnel must submit a Shift Handover Note in the POLICE360 Field App / Web Portal before sign-off so the incoming shift receives live beat status updates.</p>',
  },
  'cir-2': {
    title: 'Bandobast & VIP Escort Deployment Instructions',
    body: '<p><strong>Circular:</strong> District Control Room</p><p>Special Occasion and Bandobast duties are allocated via Smart Duty Roster with conflict checks against approved leave and training. Officers must check in at their assigned reporting point.</p>',
  },
  'cir-3': {
    title: 'Beat Patrol & Night Check-In Compliance',
    body: '<p><strong>Circular:</strong> Vinobhanagara PS</p><p>Field officers must check in via GPS or Beat Checkpoint QR Scanner on the POLICE360 Mobile PWA. Outside-area check-ins trigger a 120-second return warning before escalating to supervisors.</p>',
  },
  'cir-4': {
    title: 'Monthly Manpower & Attendance Audit Guidelines',
    body: '<p><strong>Circular:</strong> SP Office HRMS</p><p>Supervisors must verify daily attendance under maker-checker rules. Monthly payroll and audit reports are generated directly from verified station attendance and roster records.</p>',
  },
  announcements: {
    title: 'All Department Announcements',
    body: '<ul><li><strong>29 DEC:</strong> District Police – Training Programme Schedule (Training Cell)</li><li><strong>27 DEC:</strong> Weekly Duty Roster &amp; Fair Night-Shift Rotation (Vinobhanagara PS)</li><li><strong>24 DEC:</strong> Leave, Weekly-Off &amp; OOD Reporting Guidelines (District HRMS Cell)</li></ul>',
  },
  circulars: {
    title: 'All Department Circulars',
    body: '<ul><li>Station Roll-Call &amp; Shift Handover Protocol (All Ranks)</li><li>Bandobast &amp; VIP Escort Deployment Instructions (District Control Room)</li><li>Beat Patrol &amp; Night Check-In Compliance (Vinobhanagara PS)</li><li>Monthly Manpower &amp; Attendance Audit Guidelines (SP Office HRMS)</li></ul>',
  },
};

document.addEventListener('click', (e) => {
  const viewAll = e.target.closest('.notices-view-all');
  const itemRow = e.target.closest('[data-notice-item]');
  const key = viewAll?.getAttribute('data-notice-view') || itemRow?.getAttribute('data-notice-item');
  if (!key || !HOMEPAGE_NOTICE_DETAILS[key]) return;
  if (viewAll) e.preventDefault();
  const titleEl = document.getElementById('govFooterModalTitle');
  const bodyEl = document.getElementById('govFooterModalBody');
  if (titleEl) titleEl.textContent = HOMEPAGE_NOTICE_DETAILS[key].title;
  if (bodyEl) bodyEl.innerHTML = HOMEPAGE_NOTICE_DETAILS[key].body;
  document.getElementById('govFooterInfoModal')?.classList.remove('hidden');
});

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.textContent = '';
  loginInfoMsg.classList.add('hidden');

  if (securityCodeInput && securityCodeInput.value.trim().toUpperCase() !== activeSecurityCode) {
    loginError.textContent = 'Invalid verification code.';
    activeSecurityCode = generateSecurityCode();
    if (securityCodeBox) securityCodeBox.textContent = activeSecurityCode;
    securityCodeInput.value = '';
    return;
  }

  const enteredId = userIdInput.value.trim();
  const pwaActive = isPwaMode();
  if (pwaActive && !/^(CPI|SI|ASI|HC|PC|WPC)(-\d+)?$/i.test(enteredId)) {
    loginError.textContent =
      'Mobile Field App allows only individual officer IDs (CPI, SI, ASI, HC, PC, WPC — e.g. PC-1). Station ID and HRMS logins are restricted to the web portal.';
    return;
  }
  const submitBtn = document.getElementById('loginSubmitBtn');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in...';
  }
  localStorage.setItem('police360_remember_id', enteredId);
  try {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        station: 'Shivamogga District Police',
        userId: enteredId,
        password: passwordInput.value,
        clientMode: pwaActive ? 'pwa' : 'web',
      }),
    });
    state.token = data.token;
    state.user = data.user;
    localStorage.setItem('police360_token', data.token);
    localStorage.setItem('police360_user', JSON.stringify(data.user));
    document.getElementById('loginModal').classList.add('hidden');
    if (securityCodeInput) securityCodeInput.value = '';
    enterWorkspace();
  } catch (err) {
    loginError.textContent = err.message || 'Sign in failed.';
    if (typeof showToast === 'function') showToast(loginError.textContent, true);
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign in';
    }
  }
});

document.getElementById('logoutBtn').addEventListener('click', () => {
  if (alertPollTimer) {
    clearInterval(alertPollTimer);
    alertPollTimer = null;
  }
  if (alertEventSource) {
    alertEventSource.close();
    alertEventSource = null;
  }
  if (officerEventSource) {
    officerEventSource.close();
    officerEventSource = null;
  }
  document.getElementById('liveAlertBanner')?.classList.add('hidden');
  state.token = null;
  state.user = null;
  state.personnel = [];
  localStorage.removeItem('police360_token');
  localStorage.removeItem('police360_user');
  document.getElementById('appPortalWrap').classList.add('hidden');
  document.getElementById('loginScreen').classList.remove('hidden');
});

// ---------------- WORKSPACE & NAVIGATION ----------------
function canCreateAccount(role) {
  return ['HRMS', 'SP', 'CPI', 'CSI'].includes(role);
}

const DESIGNATION_LABELS = {
  HRMS: 'Superintendent of Police / HRMS Admin',
  SP: 'Superintendent of Police (SP)',
  CPI: 'Circle Police Inspector (CPI)',
  CSI: 'Circle / Station Inspector (CSI)',
  SI: 'Sub-Inspector (SI)',
  ASI: 'Assistant Sub-Inspector (ASI)',
  HC: 'Head Constable (HC)',
  PC: 'Police Constable (PC)',
  WPC: 'Woman Police Constable (WPC)',
};

function enterWorkspace() {
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('appPortalWrap').classList.remove('hidden');

  const todayStrHeader = formatDate(new Date());
  const headerDateEl = document.getElementById('appHeaderDate');
  if (headerDateEl) headerDateEl.textContent = todayStrHeader;
  const welcomeEl = document.getElementById('appWelcomeName');
  if (welcomeEl) welcomeEl.textContent = state.user.service_number;
  const desigEl = document.getElementById('appDesignationTag');
  if (desigEl) desigEl.textContent = DESIGNATION_LABELS[state.user.role] || state.user.role;
  const stationLabel = state.user.station_name || 'Shivamogga District Police';
  const appStationEl = document.getElementById('appUserStationName');
  if (appStationEl) appStationEl.textContent = stationLabel;
  const bcStationEl = document.getElementById('breadcrumbStationName');
  if (bcStationEl) bcStationEl.textContent = stationLabel;
  const svcEl = document.getElementById('appServiceTag');
  if (svcEl) svcEl.textContent = `Service No: ${state.user.service_number}`;
  const pillEl = document.getElementById('topbarUserPill');
  if (pillEl) pillEl.textContent = `${state.user.service_number} (${state.user.role})`;

  const allowedCreate = canCreateAccount(state.user.role);
  document.getElementById('openAddPersonnelBtn').classList.toggle('hidden', !allowedCreate);
  document.getElementById('openShoAddPersonnelBtn').classList.toggle('hidden', !allowedCreate);

  const groupKey = getRoleGroup(state.user.role);
  const config = ROLE_NAV_CONFIG[groupKey];
  const isStationLogin = Boolean(
    state.user?.is_station_login ||
      /^(SMG|BDV|SGR|SKP|TTH|CPI-CITY|CPI-CIR|SHO-|HEAD-)/i.test(state.user?.service_number || '')
  );
  const hideProfile = isStationLogin || groupKey === 'HRMS';
  const tabsToShow = hideProfile ? config.tabs.filter((t) => t.id !== 'my-profile') : config.tabs;
  state.activeTabs = tabsToShow;

  document.getElementById('topbarUserAvatar')?.classList.toggle('hidden', hideProfile);
  document.getElementById('topbarProfileBtn')?.classList.toggle('hidden', hideProfile);

  const isShoOnly = ['CSI', 'CPI'].includes(String(state.user?.role || '').toUpperCase());
  document.getElementById('generateRosterBtn')?.classList.toggle('hidden', !isShoOnly);
  document.getElementById('openSpecialEventBtn')?.classList.toggle('hidden', !isShoOnly);
  document.getElementById('hrmsGenerateRosterBtn')?.classList.add('hidden');

  const todayStr = formatDate(new Date());
  const curDateEl = document.getElementById('currentDateBadge');
  if (curDateEl) curDateEl.textContent = todayStr;
  document.getElementById('rosterDateInput').value = todayStr;
  document.getElementById('hrmsRosterDateInput').value = todayStr;
  document.getElementById('shoLeaveStart').value = todayStr;
  document.getElementById('shoLeaveEnd').value = todayStr;
  document.getElementById('hrmsLeaveStart').value = todayStr;
  document.getElementById('hrmsLeaveEnd').value = todayStr;
  document.getElementById('myLeaveStart').value = todayStr;
  document.getElementById('myLeaveEnd').value = todayStr;
  document.getElementById('hcLeaveStart').value = todayStr;
  document.getElementById('hcLeaveEnd').value = todayStr;
  document.getElementById('asiLeaveStart').value = todayStr;
  document.getElementById('asiLeaveEnd').value = todayStr;
  document.getElementById('siLeaveStart').value = todayStr;
  document.getElementById('siLeaveEnd').value = todayStr;

  const nav = document.getElementById('sidebarNav');
  if (isPwaMode() || isMobilePhoneDevice()) {
    document.body.classList.add('pwa-mobile-nav');
  }

  nav.innerHTML = tabsToShow
    .map(
      (t, idx) =>
        `<button type="button" class="gov-role-tab ${idx === 0 ? 'active' : ''}" data-tab="${t.id}" data-label="${t.label}">
          ${ICONS[t.icon] || ''}
          <span>${t.label}</span>
        </button>`
    )
    .join('');

  const mobileDrop = document.getElementById('mobileMoreDropdown');
  if (mobileDrop) {
    mobileDrop.innerHTML = tabsToShow
      .map(
        (t, idx) =>
          `<button type="button" class="mobile-more-tab ${idx === 0 ? 'active' : ''}" data-tab="${t.id}" data-label="${t.label}" role="menuitem">
            ${ICONS[t.icon] || ''}
            <span>${t.label}</span>
          </button>`
      )
      .join('');
    mobileDrop.classList.add('hidden');
  }

  switchTab(tabsToShow[0].id, tabsToShow[0].label);
  if (!isStationLogin) {
    refreshTopbarProfileAvatar();
  }
  startAlertPolling();
  startOfficerNotificationStream();

  const quickBar = document.getElementById('fieldOpsQuickBar');
  const isFieldUser = !isStationLogin && ['PC', 'WPC', 'HC', 'ASI', 'SI'].includes(String(state.user?.role || '').toUpperCase());
  if (quickBar) {
    quickBar.classList.toggle('hidden', !isFieldUser);
    if (isFieldUser) {
      refreshQuickHandoverBanner();
    }
  }
}

function renderAvatarHtml(photo, name, cls = 'personnel-avatar-sm') {
  if (photo) {
    return `<img src="${photo}" alt="${name || 'Officer'}" class="${cls}" />`;
  }
  const initials = String(name || 'KP')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase() || 'KP';
  return `<span class="${cls}">${initials}</span>`;
}

async function refreshTopbarProfileAvatar() {
  try {
    const data = await apiFetch('/api/profile/me');
    state.myProfile = data.profile;
    const av = document.getElementById('topbarUserAvatar');
    if (av && data.profile) {
      if (data.profile.profile_photo) {
        av.innerHTML = `<img src="${data.profile.profile_photo}" alt="Profile" style="width:100%; height:100%; object-fit:cover;" />`;
      } else {
        const initials = String(data.profile.name || 'KP')
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0] || '')
          .join('')
          .toUpperCase() || 'KP';
        av.textContent = initials;
      }
    }
  } catch (err) {
    // non-fatal
  }
}

document.getElementById('topbarProfileBtn')?.addEventListener('click', () => {
  if (getRoleGroup(state.user?.role) === 'HRMS') return;
  switchTab('my-profile', 'My Profile');
});

// Event delegation on #sidebarNav and mobile 3-dots menu so role tab clicks always work
document.getElementById('sidebarNav')?.addEventListener('click', (e) => {
  const btn = e.target.closest('.gov-role-tab');
  if (!btn) return;
  const tabId = btn.getAttribute('data-tab');
  const label = btn.getAttribute('data-label') || btn.textContent.trim();
  if (tabId) switchTab(tabId, label);
});

document.getElementById('mobileMoreMenuBtn')?.addEventListener('click', (e) => {
  e.stopPropagation();
  const drop = document.getElementById('mobileMoreDropdown');
  const isOpen = drop && !drop.classList.contains('hidden');
  if (drop) drop.classList.toggle('hidden', isOpen);
  document.getElementById('mobileMoreMenuBtn')?.setAttribute('aria-expanded', String(!isOpen));
});

document.getElementById('mobileMoreDropdown')?.addEventListener('click', (e) => {
  const btn = e.target.closest('.mobile-more-tab');
  if (!btn) return;
  const tabId = btn.getAttribute('data-tab');
  const label = btn.getAttribute('data-label') || btn.textContent.trim();
  document.getElementById('mobileMoreDropdown')?.classList.add('hidden');
  document.getElementById('mobileMoreMenuBtn')?.setAttribute('aria-expanded', 'false');
  if (tabId) switchTab(tabId, label);
});

document.addEventListener('click', (e) => {
  const drop = document.getElementById('mobileMoreDropdown');
  if (drop && !drop.classList.contains('hidden')) {
    if (!e.target.closest('#mobileMoreDropdown') && !e.target.closest('#mobileMoreMenuBtn')) {
      drop.classList.add('hidden');
      document.getElementById('mobileMoreMenuBtn')?.setAttribute('aria-expanded', 'false');
    }
  }
});

function switchTab(tabId, labelText) {
  document.querySelectorAll('#sidebarNav .gov-role-tab').forEach((b) => {
    const isActive = b.getAttribute('data-tab') === tabId;
    b.classList.toggle('active', isActive);
    if (isActive && window.innerWidth <= 960) {
      b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  });
  document.querySelectorAll('#mobileMoreDropdown .mobile-more-tab').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-tab') === tabId);
  });
  if (labelText) {
    const mobLabel = document.getElementById('mobileActiveTabLabel');
    if (mobLabel) mobLabel.textContent = labelText;
  }
  document.querySelectorAll('.tab-panel').forEach((p) => {
    p.classList.toggle('hidden', p.id !== `tab-${tabId}`);
  });
  if (labelText) {
    document.getElementById('pageTitle').textContent = labelText;
    document.getElementById('breadcrumbCurrent').textContent = labelText;
    document.getElementById('pageSubtitle').textContent =
      tabId === 'hrms-overview'
        ? 'Personnel Strength, Availability and Station Readiness Overview.'
        : `${DESIGNATION_LABELS[state.user?.role] || state.user?.role || ''} · ${state.user?.station_name || 'Shivamogga District Police'}`;
  }
  if (currentLang === 'kn') {
    translateDOM(document.body, 'kn');
  }

  if (tabId === 'hrms-overview') loadHrmsOverview();
  if (tabId === 'hrms-personnel') loadHrmsPersonnel();
  if (tabId === 'hrms-org') loadHrmsOrg();
  if (tabId === 'hrms-leave') loadHrmsLeaves();
  if (tabId === 'hrms-roster') {
    loadHrmsRoster();
    window.loadSpecialEvents?.();
  }
  if (tabId === 'hrms-documents') loadHrmsDocuments();
  if (tabId === 'hrms-audit') loadHrmsAudit();
  if (tabId === 'geo-map') loadGeoPortal();

  if (tabId === 'si-overview') loadSiOverview();
  if (tabId === 'si-myduties') loadSiMyDuties();
  if (tabId === 'sho-personnel') loadPersonnel();
  if (tabId === 'sho-leave') loadShoLeaves();
  if (tabId === 'sho-requirements') loadDutyRequirements();
  if (tabId === 'sho-roster') {
    loadRoster();
    window.loadSpecialEvents?.();
  }
  if (tabId === 'sho-audit') loadShoAuditAndDocs();
  if (tabId === 'team-leaves') loadTeamLeaves();
  else if (tabId.startsWith('team-')) loadTeamPortal();
  if (tabId.startsWith('hc-')) loadHcPortal();
  if (tabId === 'daily-attendance') loadDailyAttendance();
  if (tabId === 'payroll-admin') loadPayrollAdmin();
  if (tabId === 'my-salary') loadMySalary();
  if (tabId === 'transfers-admin') loadTransfersAdmin();
  if (tabId === 'my-transfers') loadMyTransfers();
  if (tabId === 'my-profile') loadMyProfile();
  else if (tabId === 'my-attendance') {
    loadMyPortal();
    loadMyAttendanceSummary();
  }
  else if (tabId.startsWith('my-')) {
    loadMyPortal();
    if (tabId === 'my-roster') window.loadSpecialEvents?.();
  }
}

// Quick Jump (Ctrl+K)
function openQuickJump() {
  const modal = document.getElementById('quickJumpModal');
  const input = document.getElementById('quickJumpInput');
  input.value = '';
  renderQuickJump('');
  modal.classList.remove('hidden');
  input.focus();
}

function renderQuickJump(q) {
  const list = document.getElementById('quickJumpList');
  const matches = state.activeTabs.filter((t) =>
    t.label.toLowerCase().includes(q.trim().toLowerCase())
  );
  list.innerHTML = matches
    .map(
      (t) => `<button type="button" class="btn btn-ghost" style="justify-content:flex-start;" onclick="jumpToTab('${t.id}', '${t.label}')">${t.label}</button>`
    )
    .join('');
}

window.jumpToTab = (id, label) => {
  document.getElementById('quickJumpModal').classList.add('hidden');
  switchTab(id, label);
};

document.getElementById('quickSearchBtn')?.addEventListener('click', openQuickJump);
document.getElementById('quickJumpInput').addEventListener('input', (e) => renderQuickJump(e.target.value));
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (state.token) openQuickJump();
  }
});

document.getElementById('notifBellBtn').addEventListener('click', () => {
  const group = getRoleGroup(state.user?.role);
  if (group === 'CONSTABLE') switchTab('my-notifications', 'Notifications');
  else if (group === 'HC') switchTab('hc-notifications', 'Notifications');
  else if (group === 'HRMS') switchTab('hrms-overview', 'Executive Overview');
  else if (group === 'SI') switchTab('si-overview', 'Station Overview');
  else if (group === 'SHO') switchTab('sho-leave', 'Leave & Availability');
  else switchTab('team-reports', 'Duty Completion Reports');
});

// ---------------- HIERARCHICAL LEAVE APPROVAL HELPERS ----------------
state.leaveCache = new Map();
state.activeLeaveRefresh = null;

function formatLeaveStatus(status) {
  return status === 'PENDING' ? 'PENDING APPROVAL' : status;
}

function renderPendingApprovalRows(requests, refreshFnName) {
  if (!requests || requests.length === 0) {
    return '<tr><td colspan="8" class="empty-state">No pending leave approvals in your queue.</td></tr>';
  }
  return requests
    .map((r) => {
      state.leaveCache.set(r._id, r);
      const svc = r.applicant_service_number || r.personnel_id?.service_number || '-';
      const name = r.personnel_id?.name || svc;
      const rank = r.applicant_rank || r.personnel_id?.rank_id?.abbreviation || '-';
      const days = r.num_days || 1;
      const actorRank = state.user?.role === 'CSI' ? 'CPI' : state.user?.role === 'SP' ? 'HRMS' : state.user?.role;
      const expectedRank = r.approval_status === 'FORWARDED_TO_CPI' ? 'CPI' : r.assigned_approver_rank;
      const canAct =
        ['PENDING', 'FORWARDED_TO_CPI'].includes(r.approval_status) &&
        expectedRank === actorRank &&
        r.personnel_id?._id !== state.user?.id;
      return `
        <tr>
          <td>#${r.leave_id}</td>
          <td><strong>${svc}</strong> (${name})</td>
          <td>${rank}</td>
          <td>${r.leave_type}</td>
          <td>${formatDate(r.start_date)} to ${formatDate(r.end_date)}</td>
          <td>${days}d</td>
          <td><span class="pill ${getPillClass(r.approval_status)}">${formatLeaveStatus(r.approval_status)}</span> <span style="font-size:11px; color:var(--text-muted);">(${expectedRank || '-'})</span></td>
          <td>
            <div class="toolbar">
              <button type="button" class="btn btn-secondary btn-xs" onclick="openLeaveDetails('${r._id}')">Details</button>
              ${
                canAct
                  ? `<button type="button" class="btn btn-primary btn-xs" onclick="approveLeaveHierarchical('${r._id}', '${refreshFnName}')">Approve</button>
                     <button type="button" class="btn btn-secondary btn-xs" onclick="openLeaveReject('${r._id}', '${refreshFnName}')">Reject</button>`
                  : ''
              }
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

window.openLeaveDetails = (id) => {
  const r = state.leaveCache.get(id);
  if (!r) return;
  const svc = r.applicant_service_number || r.personnel_id?.service_number || '-';
  const name = r.personnel_id?.name || svc;
  const rank = r.applicant_rank || r.personnel_id?.rank_id?.abbreviation || '-';
  const approver = r.approved_by
    ? `${r.approved_by.service_number} (${r.approver_designation || ''})`
    : `${r.assigned_approver_service_number || '-'} (${r.assigned_approver_rank || '-'})`;

  document.getElementById('leaveDetailsBody').innerHTML = `
    <div class="drawer-meta-box">
      <strong>Leave #${r.leave_id} &mdash; ${r.leave_type}</strong>
      <div style="margin-top:4px;">Applicant: <strong>${svc} (${name})</strong> &middot; Rank: ${rank}</div>
      <div style="margin-top:4px;">Status: <span class="pill ${getPillClass(r.approval_status)}">${formatLeaveStatus(r.approval_status)}</span></div>
    </div>
    <p><strong>Period:</strong> ${formatDate(r.start_date)} to ${formatDate(r.end_date)} (${r.num_days || 1} day(s))</p>
    <p style="margin-top:6px;"><strong>Submitted On:</strong> ${formatDate(r.createdAt || r.start_date)}</p>
    <p style="margin-top:6px;"><strong>Reason:</strong> ${r.reason || '-'}</p>
    <p style="margin-top:6px;"><strong>Assigned / Processing Approver:</strong> ${approver}</p>
    ${r.decision_timestamp ? `<p style="margin-top:6px;"><strong>Decision Timestamp:</strong> ${new Date(r.decision_timestamp).toLocaleString()}</p>` : ''}
    ${r.rejection_reason ? `<p style="margin-top:6px; color:var(--rose-fg);"><strong>Rejection Reason:</strong> ${r.rejection_reason}</p>` : ''}
  `;
  document.getElementById('leaveDetailsModal').classList.remove('hidden');
};

window.approveLeaveHierarchical = async (id, refreshFnName) => {
  try {
    await apiFetch(`/api/leaves/${id}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision: 'APPROVED' }),
    });
    showToast('Leave approved and availability updated.');
    if (refreshFnName === 'loadHrmsLeaves') await loadHrmsLeaves();
    else if (refreshFnName === 'loadShoLeaves') await loadShoLeaves();
    else if (window[refreshFnName]) await window[refreshFnName]();
  } catch (err) {
    showToast(err.message, true);
  }
};

window.openLeaveReject = (id, refreshFnName) => {
  const r = state.leaveCache.get(id);
  if (!r) return;
  state.activeLeaveRefresh = refreshFnName;
  document.getElementById('rejectLeaveId').value = id;
  const svc = r.applicant_service_number || r.personnel_id?.service_number || '-';
  document.getElementById('rejectLeaveMeta').textContent = `Leave #${r.leave_id} (${r.leave_type}) — Applicant: ${svc}`;
  document.getElementById('leaveRejectReasonInput').value = '';
  document.getElementById('leaveRejectModal').classList.remove('hidden');
};

document.getElementById('leaveRejectForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('rejectLeaveId').value;
  const rejection_reason = document.getElementById('leaveRejectReasonInput').value.trim();
  try {
    await apiFetch(`/api/leaves/${id}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision: 'REJECTED', rejection_reason }),
    });
    document.getElementById('leaveRejectModal').classList.add('hidden');
    showToast('Leave request rejected.');
    if (state.activeLeaveRefresh === 'loadHrmsLeaves') await loadHrmsLeaves();
    else if (state.activeLeaveRefresh === 'loadShoLeaves') await loadShoLeaves();
    else if (state.activeLeaveRefresh && window[state.activeLeaveRefresh]) {
      await window[state.activeLeaveRefresh]();
    }
  } catch (err) {
    showToast(err.message, true);
  }
});

// ---------------- 1. FULL HRMS DASHBOARD (HRMS / SP) ----------------
function renderSvgBarChart(items, valueKey, colorHex, labelKey = 'rank') {
  const maxVal = Math.max(...items.map((i) => i[valueKey]), 1);
  return `
    <svg viewBox="0 0 420 175" style="width:100%; height:auto; display:block;">
      ${items
        .map((item, idx) => {
          const x = 18 + idx * 66;
          const barH = Math.round((item[valueKey] / maxVal) * 110);
          const y = 132 - barH;
          return `
            <rect x="${x}" y="${y}" width="36" height="${barH}" rx="4" fill="${colorHex}" opacity="0.88" />
            <text x="${x + 18}" y="${y - 6}" text-anchor="middle" font-size="11" font-weight="600" fill="#0A1120">${item[valueKey]}</text>
            <text x="${x + 18}" y="152" text-anchor="middle" font-size="11" font-weight="600" fill="#64748B">${item[labelKey]}</text>
          `;
        })
        .join('')}
    </svg>
  `;
}

async function loadHrmsOverview() {
  try {
    const data = await apiFetch('/api/sp/overview');
    document.getElementById('spSanctioned').textContent = data.districtKpis.sanctioned;
    document.getElementById('spActual').textContent = data.districtKpis.actual;
    document.getElementById('spAvailable').textContent = data.districtKpis.available;
    document.getElementById('spUnavailable').textContent = data.districtKpis.unavailable;

    document.getElementById('spRosterStatusBody').innerHTML = data.rosterStatuses
      .map(
        (r) => `
        <tr>
          <td>#${r.roster_id}</td>
          <td>${formatDate(r.week_start)} to ${formatDate(r.week_end)}</td>
          <td><span class="pill ${getPillClass(r.roster_status)}">${r.roster_status}</span></td>
        </tr>
      `
      )
      .join('');

    const alertsBox = document.getElementById('spAlertsContainer');
    alertsBox.innerHTML = data.shortageAlerts.length
      ? data.shortageAlerts
          .map(
            (a) => `
            <div class="alert-item ${a.severity === 'MEDIUM' ? 'medium' : ''}">
              <div>
                <strong>${a.rank} (${a.rank_name})</strong>
                <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                  Available: ${a.available} / Sanctioned: ${a.sanctioned} (Shortfall: ${a.shortfall})
                </div>
              </div>
              <span class="pill ${getPillClass(a.severity)}">${a.severity}</span>
            </div>
          `
          )
          .join('')
      : '<div class="empty-state">All ranks at full sanctioned strength.</div>';

    document.getElementById('spRankAvailableBody').innerHTML = data.rankBreakdown
      .map(
        (r) => `
        <tr>
          <td><strong>${r.abbreviation}</strong></td>
          <td>${r.sanctioned}</td>
          <td>${r.actual}</td>
          <td>${r.available}</td>
          <td><span class="pill ${r.vacancy > 0 ? 'pill-rose' : 'pill-green'}">${r.vacancy}</span></td>
        </tr>
      `
      )
      .join('');

    document.getElementById('spWorkloadTableBody').innerHTML = data.workloadByRank
      .map(
        (w) => `
        <tr>
          <td><strong>${w.rank}</strong></td>
          <td>${w.count}</td>
          <td>${w.total_duties}</td>
          <td>${w.avg_night} avg night</td>
        </tr>
      `
      )
      .join('');

    const distBody = document.getElementById('spDistrictStationsBody');
    if (distBody && data.districtStations) {
      distBody.innerHTML = data.districtStations
        .map(
          (s) => `
          <tr>
            <td><strong>${s.stationCode}</strong></td>
            <td>${s.name}</td>
            <td>${s.circleName}</td>
            <td>${s.inChargeRank}</td>
            <td>${s.sanctioned}</td>
            <td>${s.available}</td>
            <td><span class="pill ${s.status === 'LIVE DB' ? 'pill-green' : 'pill-slate'}">${s.status}</span></td>
          </tr>
        `
        )
        .join('');
    }
  } catch (err) {
    showToast(err.message, true);
  }
}

async function loadHrmsPersonnel() {
  try {
    const data = await apiFetch('/api/personnel');
    state.personnel = data.personnel;
    renderHrmsPersonnel();
  } catch (err) {
    showToast(err.message, true);
  }
}

function renderHrmsPersonnel() {
  const q = document.getElementById('hrmsPersonnelSearch').value.trim().toLowerCase();
  const rank = document.getElementById('hrmsPersonnelRankFilter').value;

  const filtered = state.personnel.filter((p) => {
    const matchesQ = !q || p.service_number.toLowerCase().includes(q) || p.name.toLowerCase().includes(q);
    const matchesRank = !rank || p.rank === rank;
    return matchesQ && matchesRank;
  });

  const isHrmsOrSp = ['HRMS', 'SP'].includes(state.user?.role);

  document.getElementById('hrmsPersonnelBody').innerHTML = filtered.length
    ? filtered
        .map(
          (p) => `
          <tr>
            <td>${renderAvatarHtml(p.profile_photo, p.name, 'personnel-avatar-sm')}</td>
            <td><strong>${p.service_number}</strong></td>
            <td>${p.name}</td>
            <td>${p.rank}</td>
            <td>${p.police_station || p.station_name || '-'}<div style="font-size:11px; color:#64748b;">${p.department || 'Law & Order'}</div></td>
            <td><span class="pill ${p.account_status === 'INACTIVE' ? 'pill-red' : 'pill-green'}">${p.account_status || 'ACTIVE'}</span></td>
            <td><span class="pill ${getPillClass(p.availability_status)}">${p.availability_status}</span></td>
            <td>${p.total_duties}</td>
            <td>
              <div class="toolbar">
                <button type="button" class="btn btn-secondary btn-xs" onclick="openOfficerProfileModal('${p._id}')">Profile</button>
                <button type="button" class="btn btn-secondary btn-xs" onclick="openServiceRegister('${p._id}')">Register</button>
                <button type="button" class="btn btn-secondary btn-xs" onclick="openEditPersonnel('${p._id}')">Edit</button>
                ${
                  isHrmsOrSp
                    ? `<button type="button" class="btn btn-secondary btn-xs" onclick="toggleAccountStatus('${p._id}', '${p.account_status === 'INACTIVE' ? 'ACTIVE' : 'INACTIVE'}')">${p.account_status === 'INACTIVE' ? 'Activate' : 'Deactivate'}</button>`
                    : ''
                }
              </div>
            </td>
          </tr>
        `
        )
        .join('')
    : '<tr><td colspan="9" class="empty-state">No matching personnel found.</td></tr>';
}

async function loadHrmsCorrectionRequests() {
  const tbody = document.getElementById('hrmsCorrectionReqBody');
  if (!tbody) return;
  try {
    const data = await apiFetch('/api/profile/correction-requests/list');
    const reqs = data.requests || [];
    tbody.innerHTML = reqs.length
      ? reqs
          .map(
            (r) => `
          <tr>
            <td>#${r.request_id}</td>
            <td><strong>${r.service_number}</strong><div style="font-size:11px; color:#64748b;">${r.officer_name}</div></td>
            <td>${r.field_name}</td>
            <td>${r.current_value || 'Information Not Provided'}</td>
            <td><strong>${r.requested_value}</strong></td>
            <td>${r.reason}</td>
            <td><span class="pill ${getPillClass(r.status)}">${r.status}</span></td>
            <td>
              ${
                r.status === 'PENDING'
                  ? `<div class="toolbar">
                      <button type="button" class="btn btn-primary btn-xs" onclick="reviewCorrectionRequest('${r._id}', 'APPROVED')">Approve</button>
                      <button type="button" class="btn btn-secondary btn-xs" onclick="reviewCorrectionRequest('${r._id}', 'REJECTED')">Reject</button>
                    </div>`
                  : `<span style="font-size:11px; color:#64748b;">By ${r.reviewed_by || '-'}</span>`
              }
            </td>
          </tr>
        `
          )
          .join('')
      : '<tr><td colspan="8" class="empty-state">No profile correction requests.</td></tr>';
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state">Unable to load correction requests.</td></tr>';
  }
}

document.getElementById('refreshCorrectionReqBtn')?.addEventListener('click', loadHrmsCorrectionRequests);

window.reviewCorrectionRequest = async (id, status) => {
  try {
    await apiFetch(`/api/profile/correction-requests/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    showToast(`Correction request ${status.toLowerCase()}.`);
    await loadHrmsPersonnel();
  } catch (err) {
    showToast(err.message, true);
  }
};

window.toggleAccountStatus = async (id, nextStatus) => {
  try {
    await apiFetch(`/api/profile/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ account_status: nextStatus }),
    });
    showToast(`Account status updated to ${nextStatus}.`);
    await loadHrmsPersonnel();
  } catch (err) {
    showToast(err.message, true);
  }
};

document.getElementById('hrmsPersonnelSearch').addEventListener('input', renderHrmsPersonnel);
document.getElementById('hrmsPersonnelRankFilter').addEventListener('change', renderHrmsPersonnel);

window.openServiceRegister = async (id) => {
  try {
    const data = await apiFetch(`/api/personnel/${id}/service-register`);
    const o = data.officer;
    const sr = o.service_register || {};
    const listHtml = (arr) =>
      arr && arr.length
        ? `<ul style="padding-left:18px; color:var(--text-secondary);">${arr.map((i) => `<li>${i}</li>`).join('')}</ul>`
        : '<div style="color:var(--text-muted);">None recorded</div>';

    document.getElementById('serviceRegisterBody').innerHTML = `
      <div class="drawer-meta-box tabular">
        <div style="font-size:15px; font-weight:600;">${o.service_number} (${o.name})</div>
        <div style="color:var(--text-secondary); margin-top:4px;">${o.rank_name} &middot; ${o.station_name}</div>
        <div style="color:var(--text-muted); margin-top:4px;">Joining Date: ${formatDate(o.joining_date)} &middot; Status: ${o.employment_status}</div>
      </div>
      <div class="form-group"><label>Availability History</label>${listHtml((data.availabilities || []).map((a) => `${a.availability_type}: ${formatDate(a.start_date)} to ${formatDate(a.end_date)} (${a.remarks || '-'})`))}</div>
      <div class="form-group"><label>Recent Duty Assignments</label>${listHtml((data.assignments || []).map((a) => `${formatDate(a.duty_date)} · ${a.duty_role_id?.duty_name || '-'} (${a.shift}) — ${a.assignment_status}`))}</div>
      <div class="form-group"><label>Posting History</label>${listHtml(sr.posting_history)}</div>
      <div class="form-group"><label>Promotions</label>${listHtml(sr.promotions)}</div>
      <div class="form-group"><label>Training Records</label>${listHtml(sr.training_records)}</div>
      <div class="form-group">
        <label>Linked Departmental Documents</label>
        ${listHtml(data.documents.map((d) => `${d.file_number || '#' + d.doc_id}: ${d.title} (${d.status})`))}
      </div>
    `;
    document.getElementById('serviceRegisterDrawer').classList.remove('hidden');
  } catch (err) {
    showToast(err.message, true);
  }
};

function setPhotoPreview(photoData, label) {
  const preview = document.getElementById('persPhotoPreview');
  document.getElementById('persPhotoData').value = photoData || '';
  if (photoData) {
    preview.innerHTML = `<img src="${photoData}" alt="Preview" style="width:100%; height:100%; object-fit:cover;" />`;
  } else {
    const initials = String(label || 'KSP')
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] || '')
      .join('')
      .toUpperCase() || 'KSP';
    preview.textContent = initials;
  }
}

document.getElementById('persPhotoFile')?.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 320;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const compressed = canvas.toDataURL('image/jpeg', 0.82);
      setPhotoPreview(compressed, document.getElementById('persLabel').value);
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

document.getElementById('clearPersPhotoBtn')?.addEventListener('click', () => {
  document.getElementById('persPhotoFile').value = '';
  setPhotoPreview('', document.getElementById('persLabel').value);
});

function openCreateAccountModal() {
  document.getElementById('personnelModalTitle').textContent = 'Create Personnel Account & Profile';
  document.getElementById('editPersonnelId').value = '';
  document.getElementById('persServiceNo').value = '';
  document.getElementById('persServiceNo').disabled = false;
  document.getElementById('persLabel').value = '';
  document.getElementById('persDob').value = '';
  document.getElementById('persRank').value = 'PC';
  document.getElementById('persGender').value = 'Male';
  document.getElementById('persDepartment').value = 'Law & Order';
  document.getElementById('persStation').value = 'Vinobhanagara Police Station';
  document.getElementById('persDistrict').value = 'Shivamogga';
  document.getElementById('persJoiningDate').value = formatDate(new Date());
  document.getElementById('persStatus').value = 'ACTIVE';
  document.getElementById('persMobile').value = '';
  document.getElementById('persEmail').value = '';
  document.getElementById('persAddress').value = '';
  document.getElementById('persEmergency').value = '';
  document.getElementById('persRepOfficerName').value = '';
  document.getElementById('persRepOfficerSvc').value = '';
  document.getElementById('persSupervisoryRank').value = '';
  document.getElementById('persAssignedStation').value = 'Vinobhanagara Police Station';
  document.getElementById('persAccountStatus').value = 'ACTIVE';
  document.getElementById('persTempPwdGroup').classList.remove('hidden');
  document.getElementById('persForceResetGroup').classList.remove('hidden');
  document.getElementById('persTempPassword').value = '';
  document.getElementById('persTempPassword').type = 'password';
  document.getElementById('persForceReset').checked = true;
  document.getElementById('persPhotoFile').value = '';
  setPhotoPreview('', 'KSP');
  document.getElementById('personnelFormError').textContent = '';
  document.getElementById('personnelModal').classList.remove('hidden');
}

document.getElementById('openAddPersonnelBtn').addEventListener('click', openCreateAccountModal);
document.getElementById('openShoAddPersonnelBtn').addEventListener('click', openCreateAccountModal);

document.getElementById('togglePersPwdBtn').addEventListener('click', () => {
  const inp = document.getElementById('persTempPassword');
  inp.type = inp.type === 'password' ? 'text' : 'password';
});

document.getElementById('persServiceNo').addEventListener('input', (e) => {
  if (document.getElementById('editPersonnelId').value) return;
  const raw = e.target.value.trim().toUpperCase();
  const match = raw.match(/^(CPI|SI|ASI|HC|PC|WPC)-(\d+)$/);
  if (match) {
    if (!document.getElementById('persLabel').value) {
      document.getElementById('persLabel').value = `${match[1]} ${match[2]}`;
    }
    document.getElementById('persRank').value = match[1];
    document.getElementById('persGender').value = match[1] === 'WPC' ? 'Female' : 'Male';
  }
});

window.openEditPersonnel = (id) => {
  const p = state.personnel.find((x) => x._id === id) || (state.myProfile && state.myProfile._id === id ? state.myProfile : null);
  if (!p) return;
  document.getElementById('personnelModalTitle').textContent = `Edit Profile — ${p.service_number}`;
  document.getElementById('editPersonnelId').value = p._id;
  document.getElementById('persServiceNo').value = p.service_number;
  document.getElementById('persServiceNo').disabled = true;
  document.getElementById('persLabel').value = p.name || '';
  document.getElementById('persDob').value = p.date_of_birth ? String(p.date_of_birth).slice(0, 10) : '';
  document.getElementById('persRank').value = p.rank || 'PC';
  document.getElementById('persGender').value = p.gender || 'Male';
  document.getElementById('persDepartment').value = p.department || 'Law & Order';
  document.getElementById('persStation').value = p.police_station || p.station_name || 'Vinobhanagara Police Station';
  document.getElementById('persDistrict').value = p.district || 'Shivamogga';
  document.getElementById('persJoiningDate').value = p.joining_date ? String(p.joining_date).slice(0, 10) : '';
  document.getElementById('persStatus').value = p.employment_status || 'ACTIVE';
  document.getElementById('persMobile').value = p.mobile_number || '';
  document.getElementById('persEmail').value = p.email || '';
  document.getElementById('persAddress').value = p.residential_address || '';
  document.getElementById('persEmergency').value = p.emergency_contact || '';
  document.getElementById('persRepOfficerName').value = p.reporting_officer_name || '';
  document.getElementById('persRepOfficerSvc').value = p.reporting_officer_service_number || '';
  document.getElementById('persSupervisoryRank').value = p.supervisory_rank || '';
  document.getElementById('persAssignedStation').value = p.assigned_police_station || p.police_station || p.station_name || '';
  document.getElementById('persAccountStatus').value = p.account_status || 'ACTIVE';
  document.getElementById('persTempPwdGroup').classList.add('hidden');
  document.getElementById('persForceResetGroup').classList.add('hidden');
  document.getElementById('persPhotoFile').value = '';
  setPhotoPreview(p.profile_photo || '', p.name);
  document.getElementById('personnelFormError').textContent = '';
  document.getElementById('personnelModal').classList.remove('hidden');
};

document.getElementById('personnelForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errEl = document.getElementById('personnelFormError');
  errEl.textContent = '';
  const editId = document.getElementById('editPersonnelId').value;
  const payload = {
    service_number: document.getElementById('persServiceNo').value.trim(),
    name: document.getElementById('persLabel').value.trim(),
    date_of_birth: document.getElementById('persDob').value || null,
    profile_photo: document.getElementById('persPhotoData').value || '',
    rank: document.getElementById('persRank').value,
    gender: document.getElementById('persGender').value,
    department: document.getElementById('persDepartment').value.trim(),
    police_station: document.getElementById('persStation').value.trim(),
    district: document.getElementById('persDistrict').value.trim(),
    joining_date: document.getElementById('persJoiningDate').value || null,
    employment_status: document.getElementById('persStatus').value,
    mobile_number: document.getElementById('persMobile').value.trim(),
    email: document.getElementById('persEmail').value.trim(),
    residential_address: document.getElementById('persAddress').value.trim(),
    emergency_contact: document.getElementById('persEmergency').value.trim(),
    reporting_officer_name: document.getElementById('persRepOfficerName').value.trim(),
    reporting_officer_service_number: document.getElementById('persRepOfficerSvc').value.trim(),
    supervisory_rank: document.getElementById('persSupervisoryRank').value.trim(),
    assigned_police_station: document.getElementById('persAssignedStation').value.trim(),
    account_status: document.getElementById('persAccountStatus').value,
    temporary_password: document.getElementById('persTempPassword').value,
    force_password_reset: document.getElementById('persForceReset').checked,
  };
  try {
    if (editId) {
      await apiFetch(`/api/personnel/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
      showToast('Personnel profile updated.');
    } else {
      await apiFetch('/api/personnel', { method: 'POST', body: JSON.stringify(payload) });
      showToast(`Account & profile ${payload.service_number.toUpperCase()} created.`);
    }
    document.getElementById('personnelModal').classList.add('hidden');
    if (getRoleGroup(state.user?.role) === 'HRMS') await loadHrmsPersonnel();
    else await loadPersonnel();
    if (!document.getElementById('tab-my-profile').classList.contains('hidden')) {
      await loadMyProfile();
    }
    refreshTopbarProfileAvatar();
  } catch (err) {
    errEl.textContent = err.message;
  }
});

async function loadHrmsOrg() {
  try {
    const data = await apiFetch('/api/sp/overview');
    document.getElementById('hrmsOrgStrengthBody').innerHTML = data.rankBreakdown
      .map(
        (r) => `
        <tr>
          <td>L${r.hierarchy_level}</td>
          <td><strong>${r.abbreviation}</strong></td>
          <td>${r.rank_name}</td>
          <td><input type="number" id="sanc-${r.strength_id}" value="${r.sanctioned}" min="0" max="100" style="width:74px;" /></td>
          <td>${r.actual}</td>
          <td>${r.available}</td>
          <td>${formatDate(r.recorded_on)}</td>
          <td><button type="button" class="btn btn-secondary btn-xs" onclick="saveSanctionedStrength('${r.strength_id}')">Update</button></td>
        </tr>
      `
      )
      .join('');
  } catch (err) {
    showToast(err.message, true);
  }
}

window.saveSanctionedStrength = async (strengthId) => {
  try {
    const sanctioned_strength = Number(document.getElementById(`sanc-${strengthId}`).value);
    await apiFetch(`/api/sp/strengths/${strengthId}`, {
      method: 'PUT',
      body: JSON.stringify({ sanctioned_strength }),
    });
    showToast('Sanctioned strength updated.');
    await loadHrmsOrg();
  } catch (err) {
    showToast(err.message, true);
  }
};

async function loadHrmsLeaves() {
  try {
    if (state.personnel.length === 0) {
      const pData = await apiFetch('/api/personnel');
      state.personnel = pData.personnel;
    }
    document.getElementById('hrmsLeavePersonnel').innerHTML = state.personnel
      .map((p) => `<option value="${p._id}">${p.service_number} (${p.name})</option>`)
      .join('');

    const [leaveData, spData] = await Promise.all([
      apiFetch('/api/leaves'),
      apiFetch('/api/sp/overview'),
    ]);

    const warnEl = document.getElementById('hrmsLeaveShortageWarn');
    if (spData.shortageAlerts.length > 0) {
      warnEl.classList.remove('hidden');
      warnEl.innerHTML = `
        <div>
          <strong>Manpower Threshold Warning</strong>
          <div style="font-size:12px; color:var(--text-secondary);">
            ${spData.shortageAlerts.map((a) => `${a.rank}: ${a.available}/${a.sanctioned}`).join(' · ')}
          </div>
        </div>
        <span class="pill pill-amber">${spData.shortageAlerts.length} Alert(s)</span>
      `;
    } else {
      warnEl.classList.add('hidden');
    }

    document.getElementById('hrmsLeaveTableBody').innerHTML = leaveData.requests.length
      ? leaveData.requests
          .map((r) => {
            state.leaveCache.set(r._id, r);
            const canAct = r.approval_status === 'PENDING' && r.assigned_approver_rank === 'HRMS';
            const actions = canAct
              ? `<div class="toolbar">
                   <button class="btn btn-secondary btn-xs" onclick="openLeaveDetails('${r._id}')">Details</button>
                   <button class="btn btn-primary btn-xs" onclick="approveLeaveHierarchical('${r._id}', 'loadHrmsLeaves')">Approve</button>
                   <button class="btn btn-secondary btn-xs" onclick="openLeaveReject('${r._id}', 'loadHrmsLeaves')">Reject</button>
                 </div>`
              : `<button class="btn btn-secondary btn-xs" onclick="openLeaveDetails('${r._id}')">Details</button>`;
            return `
              <tr>
                <td>#${r.leave_id}</td>
                <td><strong>${r.personnel_id ? r.personnel_id.service_number : '-'}</strong></td>
                <td>${r.leave_type}</td>
                <td>${formatDate(r.start_date)} to ${formatDate(r.end_date)}</td>
                <td><span class="pill ${getPillClass(r.approval_status)}">${formatLeaveStatus(r.approval_status)}</span></td>
                <td>${actions}</td>
              </tr>
            `;
          })
          .join('')
      : '<tr><td colspan="6" class="empty-state">No leave requests found.</td></tr>';
  } catch (err) {
    showToast(err.message, true);
  }
}

document.getElementById('hrmsLeaveForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiFetch('/api/leaves', {
      method: 'POST',
      body: JSON.stringify({
        personnelId: document.getElementById('hrmsLeavePersonnel').value,
        leave_type: document.getElementById('hrmsLeaveType').value,
        start_date: document.getElementById('hrmsLeaveStart').value,
        end_date: document.getElementById('hrmsLeaveEnd').value,
        reason: document.getElementById('hrmsLeaveReason').value.trim(),
      }),
    });
    document.getElementById('hrmsLeaveReason').value = '';
    showToast('Leave request recorded.');
    await loadHrmsLeaves();
  } catch (err) {
    showToast(err.message, true);
  }
});

window.decideHrmsLeave = async (id, decision) => {
  try {
    await apiFetch(`/api/leaves/${id}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    showToast(`Leave ${decision.toLowerCase()} & strength recalculated.`);
    await loadHrmsLeaves();
  } catch (err) {
    showToast(err.message, true);
  }
};

function syncRosterEndDate() {
  const type = document.getElementById('hrmsRosterType')?.value || 'WEEKLY';
  const startStr = document.getElementById('hrmsRosterDateInput')?.value;
  const endEl = document.getElementById('hrmsRosterEndDateInput');
  if (!startStr || !endEl) return;
  const d = new Date(startStr);
  if (type === 'DAILY') {
    endEl.value = startStr;
  } else if (type === 'WEEKLY') {
    d.setDate(d.getDate() + 6);
    endEl.value = d.toISOString().slice(0, 10);
  } else if (type === 'MONTHLY') {
    d.setDate(d.getDate() + 29);
    endEl.value = d.toISOString().slice(0, 10);
  }
}

document.getElementById('hrmsRosterType')?.addEventListener('change', syncRosterEndDate);
document.getElementById('hrmsRosterDateInput')?.addEventListener('change', syncRosterEndDate);

async function loadHrmsRoster() {
  try {
    syncRosterEndDate();
    if (state.personnel.length === 0) {
      const pData = await apiFetch('/api/personnel');
      state.personnel = pData.personnel;
    }
    const [reqData, rosterData] = await Promise.all([
      apiFetch('/api/duty-roles'),
      apiFetch('/api/roster'),
    ]);

    document.getElementById('hrmsDutyReqBody').innerHTML = reqData.dutyRoles
      .map(
        (r) => `
        <tr>
          <td><strong>${r.duty_name}</strong></td>
          <td>${r.duty_category}</td>
          <td>
            <select id="hreq-rank-${r._id}" style="width:90px;">
              ${['CPI', 'SI', 'ASI', 'HC', 'PC', 'WPC']
                .map((rk) => `<option value="${rk}" ${r.required_rank === rk ? 'selected' : ''}>${rk}</option>`)
                .join('')}
            </select>
          </td>
          <td>
            <select id="hreq-shift-${r._id}" style="width:104px;">
              ${['DAY', 'NIGHT', 'GENERAL']
                .map((sh) => `<option value="${sh}" ${r.default_shift === sh ? 'selected' : ''}>${sh}</option>`)
                .join('')}
            </select>
          </td>
          <td><input type="number" id="hreq-cnt-${r._id}" value="${r.required_personnel}" min="1" max="10" style="width:70px;" /></td>
          <td><button class="btn btn-secondary btn-xs" onclick="saveHrmsDutyReq('${r._id}')">Save</button></td>
        </tr>
      `
      )
      .join('');

    state.currentRoster = rosterData.roster;
    state.assignments = rosterData.assignments;

    const pill = document.getElementById('hrmsRosterStatusPill');
    const tbody = document.getElementById('hrmsRosterTableBody');
    const metaEl = document.getElementById('hrmsRosterMetaInfo');
    const confPanel = document.getElementById('hrmsRosterConflictsPanel');
    const confList = document.getElementById('hrmsRosterConflictsList');
    const confPill = document.getElementById('hrmsConflictCountPill');

    if (!state.currentRoster) {
      pill.textContent = 'NO ROSTER';
      tbody.innerHTML = '<tr><td colspan="10" class="empty-state">No roster generated yet.</td></tr>';
      if (confPanel) confPanel.classList.add('hidden');
      return;
    }
    pill.textContent = `Roster #${state.currentRoster.roster_id} · ${state.currentRoster.roster_type || 'DAILY'} · ${state.currentRoster.roster_status}`;
    pill.className = `pill ${getPillClass(state.currentRoster.roster_status)}`;

    if (metaEl) {
      const appr = state.currentRoster.approved_by
        ? ` | Approved by: ${state.currentRoster.approved_by.service_number} (${formatDate(state.currentRoster.approved_at)})`
        : '';
      metaEl.textContent = `${formatDate(state.currentRoster.week_start)} to ${formatDate(state.currentRoster.week_end)}${appr}`;
    }

    const conflicts = state.currentRoster.conflicts || [];
    if (confPanel && confList && confPill) {
      if (conflicts.length > 0) {
        confPanel.classList.remove('hidden');
        confPill.textContent = `${conflicts.length} Conflict(s)`;
        confList.innerHTML = conflicts
          .slice(0, 12)
          .map(
            (c) => `
            <div class="alert-item ${c.severity === 'HIGH' ? 'high' : 'medium'}">
              <div><strong>${c.type}</strong> &mdash; ${c.message}</div>
              <span class="pill ${c.severity === 'HIGH' ? 'pill-red' : 'pill-amber'}">${c.severity}</span>
            </div>
          `
          )
          .join('');
      } else {
        confPanel.classList.add('hidden');
      }
    }

    tbody.innerHTML = state.assignments
      .map((a) => {
        const officerName = a.personnel_id ? a.personnel_id.name : 'UNFILLED';
        const svcNo = a.personnel_id ? a.personnel_id.service_number : '-';
        const rankAbbr = a.personnel_id?.rank_id?.abbreviation || a.duty_role_id?.required_rank || '-';
        const locStr = a.duty_location || a.duty_role_id?.location || 'Vinobhanagara PS';
        const repStr = a.reporting_point || a.duty_role_id?.reporting_point || 'Station House Desk';
        return `
          <tr>
            <td>${formatDate(a.duty_date)}</td>
            <td><span class="pill pill-slate">${a.shift}</span></td>
            <td><strong>${a.duty_role_id ? a.duty_role_id.duty_name : '-'}</strong></td>
            <td>${a.duty_role_id ? a.duty_role_id.duty_category : '-'}</td>
            <td><strong>${officerName}</strong></td>
            <td>${svcNo}</td>
            <td>${rankAbbr}</td>
            <td>${locStr}<div style="font-size:11px; color:#64748b;">Report: ${repStr}</div></td>
            <td><span class="pill ${getPillClass(a.assignment_status)}">${a.assignment_status}</span></td>
            <td class="no-print">
              <div class="toolbar">
                <button class="btn btn-secondary btn-xs" onclick="openWhyDrawer('${a._id}')">View Reason</button>
                ${a.personnel_id ? `<button class="btn btn-gold btn-xs" onclick="watchOfficerLiveLocation('${a._id}')">Live Location</button>` : ''}
                <button class="btn btn-primary btn-xs" onclick="openEditDutyModal('${a._id}')">Edit</button>
                <button class="btn btn-secondary btn-xs" onclick="openOverrideModal('${a._id}')">Override</button>
                <button class="btn btn-secondary btn-xs" onclick="decideAssignment('${a._id}', 'APPROVED')">Approve</button>
                <button class="btn btn-secondary btn-xs" onclick="decideAssignment('${a._id}', 'REJECTED')">Reject</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    loadRosterReport('rank');
    renderHrmsRosterLiveMap();
  } catch (err) {
    showToast(err.message, true);
  }
}

const _liveMapInstances = new Map();
const KSP_JURISDICTION_BOUNDS = [
  [13.80, 75.42],
  [14.06, 75.72],
];

function createRestrictedMap(containerId, lat = 13.9299, lng = 75.5681, zoom = 14) {
  const map = window.L.map(containerId, {
    scrollWheelZoom: false,
    minZoom: 12,
    maxZoom: 19,
    maxBounds: KSP_JURISDICTION_BOUNDS,
    maxBoundsViscosity: 1.0,
  }).setView([lat, lng], zoom);

  window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap',
  }).addTo(map);

  const ZoomLockControl = window.L.Control.extend({
    options: { position: 'topright' },
    onAdd() {
      const btn = window.L.DomUtil.create('button', 'btn btn-secondary btn-xs');
      btn.type = 'button';
      btn.style.cssText = 'background:#ffffff; color:#0b2545; border:1px solid #94a3b8; padding:4px 8px; font-size:11px; font-weight:600; cursor:pointer; box-shadow:0 1px 4px rgba(0,0,0,0.2);';
      let unlocked = false;
      const syncLabel = () => {
        btn.textContent = unlocked ? 'Scroll Zoom: ON (Click to Lock)' : 'Scroll Zoom: OFF (Click to Zoom)';
      };
      syncLabel();
      window.L.DomEvent.disableClickPropagation(btn);
      btn.addEventListener('click', () => {
        unlocked = !unlocked;
        if (unlocked) map.scrollWheelZoom.enable();
        else map.scrollWheelZoom.disable();
        syncLabel();
      });
      map.on('mouseout', () => {
        if (unlocked) {
          unlocked = false;
          map.scrollWheelZoom.disable();
          syncLabel();
        }
      });
      return btn;
    },
  });
  map.addControl(new ZoomLockControl());
  return map;
}

async function renderSharedLiveMap(containerId, statusId, focusAssignmentId = null) {
  const container = document.getElementById(containerId);
  if (!container || typeof L === 'undefined') return;

  let inst = _liveMapInstances.get(containerId);
  if (!inst) {
    const map = createRestrictedMap(containerId, 13.9299, 75.5681, 14);
    const layerGroup = L.layerGroup().addTo(map);
    inst = { map, layerGroup, markers: new Map(), watchedId: null };
    _liveMapInstances.set(containerId, inst);
  }
  if (focusAssignmentId) inst.watchedId = focusAssignmentId;

  try {
    const data = await apiFetch('/api/geo/live-locations');
    inst.layerGroup.clearLayers();
    inst.markers.clear();

    L.circleMarker([data.station.latitude, data.station.longitude], {
      radius: 9,
      color: '#082c50',
      fillColor: '#082c50',
      fillOpacity: 0.9,
    })
      .bindPopup(`<strong>${data.station.station_name}</strong><br/>Station HQ`)
      .addTo(inst.layerGroup);

    (data.beats || []).forEach((b) => {
      if (b.latitude && b.longitude) {
        L.circle([b.latitude, b.longitude], {
          radius: 180,
          color: '#ea580c',
          fillColor: '#fb923c',
          fillOpacity: 0.15,
          weight: 1.5,
        })
          .bindPopup(`<strong>${b.beat_name}</strong> (${b.beat_code})`)
          .addTo(inst.layerGroup);
      }
    });

    const targetWorkers = inst.watchedId
      ? (data.workers || []).filter((w) => String(w.assignment_id) === String(inst.watchedId))
      : [];

    targetWorkers.forEach((w) => {
      const color = w.has_live_gps
        ? w.within_station_limit === false
          ? '#dc2626'
          : '#16a34a'
        : '#2563eb';
      const gpsLabel = w.has_live_gps
        ? `Live GPS Check-in (${w.within_station_limit === false ? 'Outside Limit' : 'Within Limit'}, ${w.distance_meters ?? 0}m)`
        : 'Assigned Post (Awaiting GPS Check-in)';
      const marker = L.circleMarker([w.lat, w.lng], {
        radius: 9,
        color,
        fillColor: color,
        fillOpacity: 0.9,
        weight: 2,
      })
        .bindTooltip(`${w.service_number} (${w.duty_name})`, { permanent: true, direction: 'top', offset: [0, -8] })
        .bindPopup(
          `<strong>${w.service_number} (${w.name})</strong> [${w.rank}]<br/>` +
            `Duty: ${w.duty_name} (${w.shift})<br/>` +
            `Post: ${w.assigned_location}<br/>` +
            `Status: ${gpsLabel}<br/>` +
            `Coords: ${Number(w.lat).toFixed(5)}, ${Number(w.lng).toFixed(5)}`
        )
        .addTo(inst.layerGroup);
      inst.markers.set(String(w.assignment_id), { marker, worker: w });
    });

    const statusBar = document.getElementById(statusId);
    if (inst.watchedId && inst.markers.has(String(inst.watchedId))) {
      const { marker, worker } = inst.markers.get(String(inst.watchedId));
      inst.map.setView([worker.lat, worker.lng], 16);
      marker.openPopup();
      if (statusBar) {
        statusBar.innerHTML =
          `Watching <strong>${worker.service_number} (${worker.name})</strong> &mdash; ` +
          `${worker.duty_name} (${worker.shift}) at <strong>${worker.assigned_location}</strong> | ` +
          `${worker.has_live_gps ? `Live GPS (${Number(worker.lat).toFixed(5)}, ${Number(worker.lng).toFixed(5)}, ${worker.distance_meters ?? 0}m)` : 'Assigned Post Coordinates (Awaiting Officer GPS Check-In)'}`;
      }
    } else if (statusBar) {
      statusBar.innerHTML = `Click <strong>Live Location</strong> on any assigned officer below to view that worker's location on the map.`;
    }

    setTimeout(() => inst.map.invalidateSize(), 150);
  } catch (err) {
    // non-fatal
  }
}

let _hrmsLiveTimer = null;
let _shoLiveTimer = null;

async function renderHrmsRosterLiveMap(focusAssignmentId = null) {
  return renderSharedLiveMap('hrmsRosterMapContainer', 'hrmsLiveWatchStatus', focusAssignmentId);
}

window.watchOfficerLiveLocation = async (assignmentId) => {
  document.getElementById('hrmsRosterLiveMapCard')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  await renderSharedLiveMap('hrmsRosterMapContainer', 'hrmsLiveWatchStatus', assignmentId);
};

window.watchShoOfficerLiveLocation = async (assignmentId) => {
  document.getElementById('shoRosterLiveMapCard')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  await renderSharedLiveMap('shoRosterMapContainer', 'shoLiveWatchStatus', assignmentId);
};

document.getElementById('hrmsRefreshLiveMapBtn')?.addEventListener('click', () => renderHrmsRosterLiveMap());
document.getElementById('hrmsLiveWatchToggle')?.addEventListener('change', (e) => {
  if (_hrmsLiveTimer) {
    clearInterval(_hrmsLiveTimer);
    _hrmsLiveTimer = null;
  }
  if (e.target.checked) {
    renderHrmsRosterLiveMap();
    _hrmsLiveTimer = setInterval(() => {
      if (!document.getElementById('tab-hrms-roster')?.classList.contains('hidden')) {
        renderHrmsRosterLiveMap();
      }
    }, 10000);
  }
});

document.getElementById('shoRefreshLiveMapBtn')?.addEventListener('click', () =>
  renderSharedLiveMap('shoRosterMapContainer', 'shoLiveWatchStatus')
);
document.getElementById('shoLiveWatchToggle')?.addEventListener('change', (e) => {
  if (_shoLiveTimer) {
    clearInterval(_shoLiveTimer);
    _shoLiveTimer = null;
  }
  if (e.target.checked) {
    renderSharedLiveMap('shoRosterMapContainer', 'shoLiveWatchStatus');
    _shoLiveTimer = setInterval(() => {
      if (!document.getElementById('tab-sho-roster')?.classList.contains('hidden')) {
        renderSharedLiveMap('shoRosterMapContainer', 'shoLiveWatchStatus');
      }
    }, 10000);
  }
});

window.decideAssignment = async (assignmentId, decision) => {
  try {
    await apiFetch(`/api/roster/assignments/${assignmentId}/decision`, {
      method: 'PATCH',
      body: JSON.stringify({ decision }),
    });
    showToast(`Assignment ${decision.toLowerCase()}.`);
    await loadHrmsRoster();
  } catch (err) {
    showToast(err.message, true);
  }
};

async function loadRosterReport(repType) {
  const container = document.getElementById('hrmsRosterReportBody');
  if (!container) return;
  try {
    const data = await apiFetch(`/api/roster/reports${state.currentRoster ? `?rosterId=${state.currentRoster._id}` : ''}`);
    if (repType === 'rank') {
      container.innerHTML = `
        <table class="tabular">
          <thead><tr><th>Rank</th><th>Total Slots</th><th>Filled</th><th>Unfilled</th></tr></thead>
          <tbody>${(data.rankAllocation || []).map((r) => `<tr><td><strong>${r.rank}</strong></td><td>${r.total}</td><td>${r.filled}</td><td>${r.unfilled}</td></tr>`).join('') || '<tr><td colspan="4" class="empty-state">No data</td></tr>'}</tbody>
        </table>`;
    } else if (repType === 'workload') {
      container.innerHTML = `
        <table class="tabular">
          <thead><tr><th>Service No.</th><th>Officer</th><th>Rank</th><th>Roster Duties</th><th>Night Duties</th><th>Total Historical</th></tr></thead>
          <tbody>${(data.personnelWorkload || []).map((w) => `<tr><td><strong>${w.service_number}</strong></td><td>${w.name}</td><td>${w.rank}</td><td>${w.roster_duties}</td><td>${w.roster_night_duties}</td><td>${w.total_historical}</td></tr>`).join('') || '<tr><td colspan="6" class="empty-state">No data</td></tr>'}</tbody>
        </table>`;
    } else if (repType === 'unfilled') {
      container.innerHTML = `
        <table class="tabular">
          <thead><tr><th>Date</th><th>Duty</th><th>Shift</th><th>Req. Rank</th><th>Explanation</th></tr></thead>
          <tbody>${(data.unfilledDuties || []).map((u) => `<tr><td>${formatDate(u.duty_date)}</td><td><strong>${u.duty_name}</strong></td><td>${u.shift}</td><td>${u.required_rank}</td><td>${u.reason}</td></tr>`).join('') || '<tr><td colspan="5" class="empty-state">All duty slots filled!</td></tr>'}</tbody>
        </table>`;
    } else if (repType === 'history') {
      container.innerHTML = `
        <table class="tabular">
          <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Details</th></tr></thead>
          <tbody>${(data.modificationHistory || []).map((h) => `<tr><td>${new Date(h.createdAt).toLocaleString()}</td><td><strong>${h.actor_id}</strong> (${h.actor_role})</td><td>${h.action}</td><td>${h.reason}</td></tr>`).join('') || '<tr><td colspan="4" class="empty-state">No history</td></tr>'}</tbody>
        </table>`;
    }
  } catch (err) {
    container.innerHTML = `<div class="error-msg">${err.message}</div>`;
  }
}

document.querySelectorAll('.roster-rep-btn').forEach((btn) => {
  btn.addEventListener('click', () => loadRosterReport(btn.getAttribute('data-rep')));
});

window.saveHrmsDutyReq = async (roleId) => {
  try {
    await apiFetch(`/api/duty-roles/${roleId}`, {
      method: 'PUT',
      body: JSON.stringify({
        required_rank: document.getElementById(`hreq-rank-${roleId}`).value,
        default_shift: document.getElementById(`hreq-shift-${roleId}`).value,
        required_personnel: Number(document.getElementById(`hreq-cnt-${roleId}`).value),
      }),
    });
    showToast('Duty requirement updated.');
    await loadHrmsRoster();
  } catch (err) {
    showToast(err.message, true);
  }
};

document.getElementById('hrmsGenerateRosterBtn')?.addEventListener('click', async () => {
  try {
    const startDate = document.getElementById('hrmsRosterDateInput').value;
    const endDate = document.getElementById('hrmsRosterEndDateInput').value;
    const rosterType = document.getElementById('hrmsRosterType').value;
    const stationName = document.getElementById('hrmsRosterStation').value;
    const shifts = [...document.querySelectorAll('.hrms-shift-cb:checked')].map((cb) => cb.value);
    const rules = {
      balanceWorkload: document.getElementById('ruleBalanceWorkload')?.checked !== false,
      avoidConsecutiveNight: document.getElementById('ruleAvoidConsecNight')?.checked !== false,
      respectLeaves: document.getElementById('ruleRespectLeaves')?.checked !== false,
      respectTraining: document.getElementById('ruleRespectTraining')?.checked !== false,
    };

    const data = await apiFetch('/api/roster/generate', {
      method: 'POST',
      body: JSON.stringify({
        dutyDate: startDate,
        startDate,
        endDate,
        rosterType,
        stationName,
        shifts,
        rules,
      }),
    });
    showToast(`Smart ${rosterType} Roster #${data.roster.roster_id} generated (${data.assignments.length} slots).`);
    await loadHrmsRoster();
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('hrmsProposeRosterBtn')?.addEventListener('click', async () => {
  if (!state.currentRoster) return;
  try {
    await apiFetch(`/api/roster/${state.currentRoster._id}/propose`, { method: 'POST' });
    showToast(`Roster #${state.currentRoster.roster_id} submitted as PROPOSED.`);
    await loadHrmsRoster();
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('hrmsApproveRosterBtn').addEventListener('click', async () => {
  if (!state.currentRoster) return;
  try {
    await apiFetch(`/api/roster/${state.currentRoster._id}/approve`, { method: 'POST' });
    showToast(`Roster #${state.currentRoster.roster_id} approved.`);
    await loadHrmsRoster();
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('hrmsPublishRosterBtn').addEventListener('click', async () => {
  if (!state.currentRoster) return;
  try {
    await apiFetch(`/api/roster/${state.currentRoster._id}/publish`, { method: 'POST' });
    showToast(`Roster #${state.currentRoster.roster_id} published.`);
    await loadHrmsRoster();
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('hrmsPrintRosterBtn').addEventListener('click', () => window.print());

async function loadHrmsDocuments() {
  try {
    const data = await apiFetch('/api/documents');
    document.getElementById('hrmsDocumentsBody').innerHTML = data.documents.length
      ? data.documents
          .map(
            (d) => `
            <tr>
              <td><strong>${d.file_number || '#' + d.doc_id}</strong></td>
              <td><span class="pill pill-slate">${d.doc_type}</span></td>
              <td>${d.title}</td>
              <td>${d.uploaded_by}</td>
              <td>${formatDate(d.createdAt)}</td>
              <td><span class="pill ${getPillClass(d.status)}">${d.status}</span></td>
            </tr>
          `
          )
          .join('')
      : '<tr><td colspan="6" class="empty-state">No documents registered.</td></tr>';
  } catch (err) {
    showToast(err.message, true);
  }
}

document.getElementById('openAddDocBtn').addEventListener('click', () => {
  document.getElementById('docFileNo').value = '';
  document.getElementById('docTitle').value = '';
  document.getElementById('documentModal').classList.remove('hidden');
});

document.getElementById('documentForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiFetch('/api/documents', {
      method: 'POST',
      body: JSON.stringify({
        file_number: document.getElementById('docFileNo').value.trim(),
        doc_type: document.getElementById('docType').value,
        title: document.getElementById('docTitle').value.trim(),
        status: document.getElementById('docStatus').value,
      }),
    });
    document.getElementById('documentModal').classList.add('hidden');
    showToast('Document registered.');
    await loadHrmsDocuments();
  } catch (err) {
    showToast(err.message, true);
  }
});

async function renderKannadaDutySheet(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  try {
    const [persRes, rosterRes] = await Promise.all([
      apiFetch('/api/personnel').catch(() => ({ personnel: [] })),
      apiFetch('/api/roster').catch(() => ({ assignments: [] })),
    ]);

    const people = persRes.personnel || [];
    const assignments = rosterRes.assignments || [];
    const stationName = state.user?.station_name || 'ವಿನೋಬನಗರ ಪೊಲೀಸ್ ಠಾಣೆ (Vinoba Nagara PS)';
    const stationCode = state.user?.station_code || 'SMG-VNB-01';
    const todayStr = formatDate(new Date()).split('-').reverse().join('-');

    const ranks = ['PI', 'PSI', 'ASI', 'HC', 'PC'];
    const rankMatch = (p, r) => {
      const abbr = String(p.rank_id?.abbreviation || p.rank || '').toUpperCase();
      if (r === 'PI') return ['PI', 'CPI', 'CSI'].includes(abbr);
      if (r === 'PSI') return ['PSI', 'SI'].includes(abbr);
      if (r === 'PC') return ['PC', 'WPC'].includes(abbr);
      return abbr === r;
    };

    const sanctionedMap = { PI: 1, PSI: 4, ASI: 6, HC: 13, PC: 25 };
    const presentByRank = {};
    const oodByRank = {};
    const availByRank = {};
    ranks.forEach((r) => {
      const list = people.filter((p) => rankMatch(p, r));
      presentByRank[r] = list.length;
      oodByRank[r] = list.filter((p) => p.availability_status === 'OOD').length;
      availByRank[r] = list.filter((p) => ['AVAILABLE', 'ON_DUTY'].includes(p.availability_status)).length;
    });

    const pad2 = (n) => (n ? String(n).padStart(2, '0') : '-');
    const joinList = (arr) => (arr.length ? arr.join(', ') : '—');

    const availASI = joinList(
      people.filter((p) => rankMatch(p, 'ASI') && ['AVAILABLE', 'ON_DUTY'].includes(p.availability_status)).map((p) => p.service_number)
    );
    const availHC = joinList(
      people.filter((p) => rankMatch(p, 'HC') && ['AVAILABLE', 'ON_DUTY'].includes(p.availability_status)).map((p) => p.service_number)
    );
    const availPC = joinList(
      people.filter((p) => rankMatch(p, 'PC') && ['AVAILABLE', 'ON_DUTY'].includes(p.availability_status)).map((p) => p.service_number)
    );

    const wOffList = joinList(people.filter((p) => p.availability_status === 'W_OFF').map((p) => p.service_number));
    const absentList = joinList(people.filter((p) => p.availability_status === 'ABSENT').map((p) => p.service_number));
    const clList = joinList(people.filter((p) => ['CL', 'EL', 'ML', 'ON_LEAVE'].includes(p.availability_status)).map((p) => p.service_number));
    const oodList = joinList(people.filter((p) => p.availability_status === 'OOD').map((p) => p.service_number));
    const trainList = joinList(people.filter((p) => p.availability_status === 'TRAINING').map((p) => p.service_number));

    const matchDuty = (keywords) => {
      const matched = assignments.filter((a) => {
        const dn = String(a.duty_role_id?.duty_name || a.duty_name || '').toLowerCase();
        return keywords.some((k) => dn.includes(k));
      });
      const names = matched.map((a) => a.personnel_id?.service_number).filter(Boolean);
      return names.length ? names.join(', ') : '—';
    };

    container.innerHTML = `
      <div class="ks-reg-action no-print">
        <div>
          <h3>Official Station Daily Duty Register (Kannada Format)</h3>
          <p>${stationName} (${stationCode}) &bull; Date: ${todayStr}</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" onclick="exportDutyCsv()" class="btn btn-secondary btn-sm">Download CSV</button>
          <button type="button" onclick="window.print()" class="btn btn-primary btn-sm">Print Official Duty Sheet</button>
        </div>
      </div>

      <div class="ks-reg-sheet tabular">
        <div class="ks-reg-banner">
          <div>${stationName}</div>
          <div>ದಿನಾಂಕ / Date: ${todayStr}</div>
        </div>

        <div class="ks-reg-split">
          <div class="ks-reg-cases">
            <div class="ks-reg-subhead">ದಾಖಲಾದ ಪ್ರಕರಣಗಳ ವಿವರ (Registered Cases)</div>
            <table class="ks-reg-table">
              <tbody>
                <tr><td class="ks-reg-label">FIR-</td><td><input type="text" class="ks-reg-input" placeholder="—" /></td></tr>
                <tr><td class="ks-reg-label">UDR-</td><td><input type="text" class="ks-reg-input" placeholder="—" /></td></tr>
                <tr><td class="ks-reg-label">KP ACT-</td><td><input type="text" class="ks-reg-input" placeholder="—" /></td></tr>
                <tr><td class="ks-reg-label">DP-</td><td><input type="text" class="ks-reg-input" placeholder="—" /></td></tr>
                <tr><td class="ks-reg-label">FA-</td><td><input type="text" class="ks-reg-input" placeholder="—" /></td></tr>
              </tbody>
            </table>
          </div>

          <div>
            <div class="ks-reg-subhead">ಅಧಿಕಾರಿ ಮತ್ತು ಸಿಬ್ಬಂದಿಯವರ ಬಲಾಬಲ (Officer &amp; Staff Strength)</div>
            <table class="ks-reg-table" style="text-align:center;">
              <thead>
                <tr>
                  <th style="width:48px;">ಕ್ರ.ಸಂ</th>
                  <th style="text-align:left;">ವಿವರ (Particulars)</th>
                  ${ranks.map((r) => `<th>${r}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>1.</td>
                  <td style="text-align:left;">ಮಂಜೂರಾತಿ ಸಿಬ್ಬಂದಿ (Sanctioned)</td>
                  ${ranks.map((r) => `<td>${pad2(sanctionedMap[r])}</td>`).join('')}
                </tr>
                <tr>
                  <td>2.</td>
                  <td style="text-align:left;">ಹಾಲಿ ಇರುವ ಅಧಿಕಾರಿ/ಸಿಬ್ಬಂದಿ (Present)</td>
                  ${ranks.map((r) => `<td>${pad2(presentByRank[r])}</td>`).join('')}
                </tr>
                <tr>
                  <td>3.</td>
                  <td style="text-align:left;">ಓಓಡಿ (OOD)</td>
                  ${ranks.map((r) => `<td>${pad2(oodByRank[r])}</td>`).join('')}
                </tr>
                <tr>
                  <td>4.</td>
                  <td style="text-align:left;">ಖಾಲಿ ಇರುವ ಅಧಿಕಾರಿ/ಸಿಬ್ಬಂದಿ (Vacant)</td>
                  ${ranks.map((r) => `<td>${pad2(Math.max(0, sanctionedMap[r] - presentByRank[r]))}</td>`).join('')}
                </tr>
                <tr style="font-weight:700; background:#f8fafc;">
                  <td>5.</td>
                  <td style="text-align:left;">ಪ್ರಸ್ತುತ ಅಧಿಕಾರಿ/ಸಿಬ್ಬಂದಿ (Current Available)</td>
                  ${ranks.map((r) => `<td>${pad2(availByRank[r])}</td>`).join('')}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="ks-reg-charge">
          ಠಾಣಾ ಮೇಲ್ವಿಚಾರಣೆ:- PI / Station Charge (${state.user?.service_number || 'SHO'}) &nbsp;&nbsp;|&nbsp;&nbsp; PSI-1-IO
        </div>

        <div class="ks-reg-band">ಹಾಜರಾತಿಗೆ ಹಾಜರಾಗಬೇಕಾದವರು (To Report for Attendance)</div>
        <table class="ks-reg-table outer">
          <tbody>
            <tr><td class="ks-reg-label">ASI</td><td>${availASI}</td></tr>
            <tr><td class="ks-reg-label">HC/WHC</td><td>${availHC}</td></tr>
            <tr><td class="ks-reg-label">PC/WPC</td><td>${availPC}</td></tr>
          </tbody>
        </table>

        <div class="ks-reg-band">ರಜೆಯ ಮೇಲಿರುವವರು (On Leave / Weekly Off / Absent)</div>
        <table class="ks-reg-table outer">
          <tbody>
            <tr>
              <td class="ks-reg-label">W/OFF</td><td>${wOffList}</td>
              <td class="ks-reg-label">ABSENT</td><td>${absentList}</td>
            </tr>
            <tr>
              <td class="ks-reg-label">CL</td><td>${clList}</td>
              <td class="ks-reg-label">COM/Leave</td><td>—</td>
            </tr>
          </tbody>
        </table>

        <div class="ks-reg-band">ಕರ್ತವ್ಯದ ಮೇಲಿರುವವರು (On Duty — Night, ERSS, Akka Pade, Beats &amp; SPL/OOD)</div>
        <table class="ks-reg-table outer">
          <tbody>
            <tr>
              <td class="ks-reg-label">AKKA PADE</td><td>${matchDuty(['akka'])}</td>
              <td class="ks-reg-label">SPL DUTY / OOD</td><td>${oodList}</td>
            </tr>
            <tr>
              <td class="ks-reg-label">Night SHO</td><td>${matchDuty(['night sho'])}</td>
              <td class="ks-reg-label">Night Sentry</td><td>${matchDuty(['night sentry'])}</td>
            </tr>
            <tr>
              <td class="ks-reg-label">ERSS Duty</td><td>${matchDuty(['erss'])}</td>
              <td class="ks-reg-label">G/M Beat</td><td>${matchDuty(['g/m', 'gm beat'])}</td>
            </tr>
            <tr>
              <td class="ks-reg-label">Night Beats</td>
              <td colspan="3">
                <strong>Beat 1&amp;2:</strong> ${matchDuty(['beat 1', 'night beat 1'])} &nbsp;|&nbsp;
                <strong>Beat 3&amp;4:</strong> ${matchDuty(['beat 3', 'night beat 3'])} &nbsp;|&nbsp;
                <strong>Beat 5:</strong> ${matchDuty(['beat 5'])}
              </td>
            </tr>
            <tr>
              <td class="ks-reg-label">ASI Night Sector</td><td>${matchDuty(['night sector'])}</td>
              <td class="ks-reg-label">Training / Due</td><td>${trainList}</td>
            </tr>
          </tbody>
        </table>

        <div class="ks-reg-band">ಕರ್ತವ್ಯಕ್ಕೆ ನೇಮಿಸಿದ ವಿವರ (Details Assigned to Duty — Day &amp; Station Duties)</div>
        <table class="ks-reg-table outer">
          <tbody>
            <tr>
              <td class="ks-reg-label">Day SHO</td><td>${matchDuty(['day sho'])}</td>
              <td class="ks-reg-label">Day Sentry</td><td>${matchDuty(['day sentry'])}</td>
            </tr>
            <tr>
              <td class="ks-reg-label">SW/ASW</td><td>${matchDuty(['sw', 'asw', 'writer'])}</td>
              <td class="ks-reg-label">DAY SECTOR</td><td>${matchDuty(['day sector'])}</td>
            </tr>
            <tr>
              <td class="ks-reg-label">SB</td><td>${matchDuty(['sb'])}</td>
              <td class="ks-reg-label">PETITION</td><td>${matchDuty(['petition'])}</td>
            </tr>
            <tr>
              <td class="ks-reg-label">LO Asst</td><td>${matchDuty(['lo '])}</td>
              <td class="ks-reg-label">COMPUTER</td><td>${matchDuty(['computer'])}</td>
            </tr>
            <tr>
              <td class="ks-reg-label">Process</td><td>${matchDuty(['process'])}</td>
              <td class="ks-reg-label">DAY DUTY / W/C</td><td>${matchDuty(['w/c', 'day duty'])}</td>
            </tr>
            <tr>
              <td class="ks-reg-label">COURT Duty</td><td>${matchDuty(['court'])}</td>
              <td class="ks-reg-label">Crime Duty / DAY</td><td>${matchDuty(['crime'])}</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="card"><p class="error-msg">${err.message}</p></div>`;
  }
}

async function loadHrmsAudit() {
  renderKannadaDutySheet('hrmsKannadaDutySheet');
  try {
    const [spData, auditData] = await Promise.all([
      apiFetch('/api/sp/overview'),
      apiFetch('/api/audit'),
    ]);

    document.getElementById('spRepeatedBody').innerHTML = spData.repeatedDuties
      .map(
        (p) => `
        <tr>
          <td><strong>${p.service_number}</strong></td>
          <td>${p.name}</td>
          <td>${p.rank}</td>
          <td>${p.total_duties}</td>
          <td>${p.night_duties}</td>
        </tr>
      `
      )
      .join('');

    document.getElementById('hrmsAuditBody').innerHTML = auditData.logs
      .map(
        (l) => `
        <tr>
          <td>${new Date(l.timestamp).toLocaleString()}</td>
          <td><strong>${l.actor_id}</strong></td>
          <td>${l.actor_role}</td>
          <td>${l.action}</td>
          <td>${l.target_collection} #${l.target_id}</td>
          <td>${l.reason || '-'}</td>
        </tr>
      `
      )
      .join('');
  } catch (err) {
    showToast(err.message, true);
  }
}

// ---------------- 2. SHO / SI DASHBOARD ----------------
async function loadSiOverview() {
  try {
    const data = await apiFetch('/api/dashboard');
    document.getElementById('siSanctioned').textContent = data.kpis.sanctioned;
    document.getElementById('siActual').textContent = data.kpis.actual;
    document.getElementById('siAvailable').textContent = data.kpis.available;
    document.getElementById('siUnavailable').textContent = data.kpis.unavailable;

    document.getElementById('siPendingLeavesPill').textContent = `${data.pendingLeavesCount} Pending Leaves`;
    const rStatus = data.latestRoster ? data.latestRoster.roster_status : 'NONE';
    const rPill = document.getElementById('siRosterStatusPill');
    rPill.textContent = `Roster: ${rStatus}`;
    rPill.className = `pill ${getPillClass(rStatus)}`;

    const rosterRes = await apiFetch('/api/roster');
    const unfilled = (rosterRes.assignments || []).filter((a) => a.assignment_status === 'UNFILLED').length;
    document.getElementById('siUnfilledSlotsPill').textContent = `${unfilled} Unfilled Slots`;

    document.getElementById('siRankStrengthBody').innerHTML = data.ranks
      .map((r) => {
        const pct = r.sanctioned_strength ? Math.round((r.available_strength / r.sanctioned_strength) * 100) : 0;
        return `
          <tr>
            <td><strong>${r.abbreviation}</strong></td>
            <td>${r.rank_name}</td>
            <td>${r.sanctioned_strength}</td>
            <td>${r.actual_strength}</td>
            <td>${r.available_strength}</td>
            <td>${r.unavailable_strength}</td>
            <td>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
              <span>${pct}%</span>
            </td>
          </tr>
        `;
      })
      .join('');
  } catch (err) {
    showToast(err.message, true);
  }
}

async function loadSiMyDuties() {
  try {
    const data = await apiFetch('/api/operations/my-portal');
    const el = document.getElementById('siMyDutiesTimeline');
    el.innerHTML = data.myDuties.length
      ? data.myDuties
          .map(
            (d) => `
            <div class="timeline-card">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <span class="pill pill-slate">${d.shift}</span>
                <span class="pill ${getPillClass(d.assignment_status)}">${d.assignment_status}</span>
              </div>
              <div style="font-size:15px; font-weight:600; margin-bottom:4px;">${d.duty_name || '-'}</div>
              <div style="font-size:12.5px; color:var(--text-secondary);">${d.location}</div>
              <div style="font-size:12px; color:var(--text-muted); margin-top:8px;">
                ${formatDate(d.duty_date)} &middot; ${d.timing}
              </div>
            </div>
          `
          )
          .join('')
      : '<div class="empty-state">No SI shifts currently assigned to you.</div>';

    document.getElementById('siMyLeaveHistoryBody').innerHTML = data.myLeaves.length
      ? data.myLeaves
          .map((l) => {
            state.leaveCache.set(l._id, l);
            const approver = l.approved_by
              ? `${l.approved_by.service_number} (${l.approver_designation || ''})`
              : `${l.assigned_approver_service_number || 'CPI-1'} (${l.assigned_approver_rank || 'CPI'})`;
            return `
              <tr>
                <td>#${l.leave_id}</td>
                <td>${l.leave_type}</td>
                <td>${formatDate(l.start_date)} to ${formatDate(l.end_date)}</td>
                <td>${approver}</td>
                <td><span class="pill ${getPillClass(l.approval_status)}">${formatLeaveStatus(l.approval_status)}</span></td>
                <td><button type="button" class="btn btn-secondary btn-xs" onclick="openLeaveDetails('${l._id}')">Details</button></td>
              </tr>
            `;
          })
          .join('')
      : '<tr><td colspan="6" class="empty-state">No SI leave requests submitted.</td></tr>';
  } catch (err) {
    showToast(err.message, true);
  }
}

document.getElementById('siLeaveForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiFetch('/api/leaves', {
      method: 'POST',
      body: JSON.stringify({
        personnelId: state.user.id,
        leave_type: document.getElementById('siLeaveType').value,
        start_date: document.getElementById('siLeaveStart').value,
        end_date: document.getElementById('siLeaveEnd').value,
        reason: document.getElementById('siLeaveReason').value.trim(),
      }),
    });
    document.getElementById('siLeaveReason').value = '';
    showToast('SI leave request submitted to CPI.');
    await loadSiMyDuties();
  } catch (err) {
    showToast(err.message, true);
  }
});

async function loadPersonnel() {
  try {
    const data = await apiFetch('/api/personnel');
    state.personnel = data.personnel;
    renderPersonnel();
  } catch (err) {
    showToast(err.message, true);
  }
}

function renderPersonnel() {
  const q = document.getElementById('personnelSearch').value.trim().toLowerCase();
  const rank = document.getElementById('personnelRankFilter').value;

  const filtered = state.personnel.filter((p) => {
    const matchesQ = !q || p.service_number.toLowerCase().includes(q) || p.name.toLowerCase().includes(q);
    const matchesRank = !rank || p.rank === rank;
    return matchesQ && matchesRank;
  });

  document.getElementById('personnelTableBody').innerHTML = filtered.length
    ? filtered
        .map(
          (p) => `
          <tr>
            <td><strong>${p.service_number}</strong></td>
            <td>
              <div style="display:flex; align-items:center; gap:8px;">
                ${renderAvatarHtml(p.profile_photo, p.name, 'personnel-avatar-sm')}
                <span>${p.name}</span>
              </div>
            </td>
            <td>${p.rank}</td>
            <td>${p.gender}</td>
            <td><span class="pill ${getPillClass(p.availability_status)}">${p.availability_status}</span></td>
            <td>${p.total_duties}</td>
            <td>
              <div class="toolbar">
                <button type="button" class="btn btn-secondary btn-xs" onclick="openOfficerProfileModal('${p._id}')">Profile</button>
                <button type="button" class="btn btn-secondary btn-xs" onclick="openServiceRegister('${p._id}')">Register</button>
                ${canCreateAccount(state.user?.role) ? `<button type="button" class="btn btn-secondary btn-xs" onclick="openEditPersonnel('${p._id}')">Edit</button>` : ''}
              </div>
            </td>
          </tr>
        `
        )
        .join('')
    : '<tr><td colspan="7" class="empty-state">No matching personnel records found.</td></tr>';
}

document.getElementById('personnelSearch').addEventListener('input', renderPersonnel);
document.getElementById('personnelRankFilter').addEventListener('change', renderPersonnel);

async function loadShoLeaves() {
  try {
    if (state.personnel.length === 0) {
      const pData = await apiFetch('/api/personnel');
      state.personnel = pData.personnel;
    }
    document.getElementById('shoLeavePersonnel').innerHTML = state.personnel
      .map((p) => `<option value="${p._id}">${p.service_number} (${p.name})</option>`)
      .join('');

    const [data, dashData] = await Promise.all([
      apiFetch('/api/leaves'),
      apiFetch('/api/dashboard'),
    ]);

    const shortRanks = (dashData.ranks || []).filter((r) => r.available_strength < r.sanctioned_strength);
    const warnEl = document.getElementById('shoLeaveShortageWarn');
    if (shortRanks.length > 0) {
      warnEl.classList.remove('hidden');
      warnEl.innerHTML = `
        <div>
          <strong>Shift Strength Alert</strong>
          <div style="font-size:12px; color:var(--text-secondary);">
            ${shortRanks.map((r) => `${r.abbreviation}: ${r.available_strength}/${r.sanctioned_strength}`).join(' · ')}
          </div>
        </div>
        <span class="pill pill-amber">${shortRanks.length} Rank(s) Below Sanctioned</span>
      `;
    } else {
      warnEl.classList.add('hidden');
    }

    const actorRank = state.user?.role === 'CSI' ? 'CPI' : state.user?.role;
    document.getElementById('shoLeaveTableBody').innerHTML = data.requests.length
      ? data.requests
          .map((r) => {
            state.leaveCache.set(r._id, r);
            const expectedRank = r.approval_status === 'FORWARDED_TO_CPI' ? 'CPI' : r.assigned_approver_rank;
            const canAct =
              ['PENDING', 'FORWARDED_TO_CPI'].includes(r.approval_status) &&
              expectedRank === actorRank &&
              r.personnel_id?._id !== state.user?.id;
            const actions = canAct
              ? `<div class="toolbar">
                   <button class="btn btn-secondary btn-xs" onclick="openLeaveDetails('${r._id}')">Details</button>
                   <button class="btn btn-primary btn-xs" onclick="approveLeaveHierarchical('${r._id}', 'loadShoLeaves')">Approve</button>
                   <button class="btn btn-secondary btn-xs" onclick="openLeaveReject('${r._id}', 'loadShoLeaves')">Reject</button>
                 </div>`
              : `<button class="btn btn-secondary btn-xs" onclick="openLeaveDetails('${r._id}')">Details</button>`;
            return `
              <tr>
                <td>#${r.leave_id}</td>
                <td><strong>${r.personnel_id ? r.personnel_id.service_number : '-'}</strong></td>
                <td>${r.leave_type}</td>
                <td>${formatDate(r.start_date)} to ${formatDate(r.end_date)}</td>
                <td><span class="pill ${getPillClass(r.approval_status)}">${formatLeaveStatus(r.approval_status)}</span></td>
                <td>${actions}</td>
              </tr>
            `;
          })
          .join('')
      : '<tr><td colspan="6" class="empty-state">No leave requests found.</td></tr>';
  } catch (err) {
    showToast(err.message, true);
  }
}

document.getElementById('shoLeaveForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiFetch('/api/leaves', {
      method: 'POST',
      body: JSON.stringify({
        personnelId: document.getElementById('shoLeavePersonnel').value,
        leave_type: document.getElementById('shoLeaveType').value,
        start_date: document.getElementById('shoLeaveStart').value,
        end_date: document.getElementById('shoLeaveEnd').value,
        reason: document.getElementById('shoLeaveReason').value.trim(),
      }),
    });
    document.getElementById('shoLeaveReason').value = '';
    showToast('Leave request submitted.');
    await loadShoLeaves();
  } catch (err) {
    showToast(err.message, true);
  }
});

window.decideLeave = async (id, decision) => {
  try {
    await apiFetch(`/api/leaves/${id}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    showToast(`Leave request ${decision.toLowerCase()}.`);
    await loadShoLeaves();
  } catch (err) {
    showToast(err.message, true);
  }
};

async function loadDutyRequirements() {
  try {
    const data = await apiFetch('/api/duty-roles');
    document.getElementById('dutyRequirementsBody').innerHTML = data.dutyRoles
      .map(
        (r) => `
        <tr>
          <td><strong>${r.duty_name}</strong></td>
          <td>${r.duty_category}</td>
          <td>
            <select id="req-rank-${r._id}" style="width:90px;">
              ${['CPI', 'SI', 'ASI', 'HC', 'PC', 'WPC']
                .map((rk) => `<option value="${rk}" ${r.required_rank === rk ? 'selected' : ''}>${rk}</option>`)
                .join('')}
            </select>
          </td>
          <td>
            <select id="req-shift-${r._id}" style="width:104px;">
              ${['DAY', 'NIGHT', 'GENERAL']
                .map((sh) => `<option value="${sh}" ${r.default_shift === sh ? 'selected' : ''}>${sh}</option>`)
                .join('')}
            </select>
          </td>
          <td>
            <input type="number" id="req-cnt-${r._id}" value="${r.required_personnel}" min="1" max="10" style="width:70px;" />
          </td>
          <td>
            <input type="text" id="req-loc-${r._id}" value="${r.location || ''}" style="width:180px;" />
          </td>
          <td>
            <button class="btn btn-secondary btn-xs" onclick="saveDutyRequirement('${r._id}')">Save</button>
          </td>
        </tr>
      `
      )
      .join('');
  } catch (err) {
    showToast(err.message, true);
  }
}

window.saveDutyRequirement = async (roleId) => {
  try {
    await apiFetch(`/api/duty-roles/${roleId}`, {
      method: 'PUT',
      body: JSON.stringify({
        required_rank: document.getElementById(`req-rank-${roleId}`).value,
        default_shift: document.getElementById(`req-shift-${roleId}`).value,
        required_personnel: Number(document.getElementById(`req-cnt-${roleId}`).value),
        location: document.getElementById(`req-loc-${roleId}`).value.trim(),
      }),
    });
    showToast('Duty requirement updated.');
    await loadDutyRequirements();
  } catch (err) {
    showToast(err.message, true);
  }
};

async function loadRoster() {
  try {
    if (state.personnel.length === 0) {
      const pData = await apiFetch('/api/personnel');
      state.personnel = pData.personnel;
    }
    const data = await apiFetch('/api/roster');
    state.currentRoster = data.roster;
    state.assignments = data.assignments;
    state.minimumThresholdCheck = data.minimumThresholdCheck || null;
    renderRoster();
  } catch (err) {
    showToast(err.message, true);
  }
}

window.exportDutyCsv = () => {
  const rows = [['Shift', 'Duty', 'Rank', 'Officer', 'Location', 'Status', 'Reason']];
  (state.assignments || []).forEach((a) => {
    rows.push([
      a.shift || '',
      a.duty_role_id?.duty_name || '',
      a.duty_role_id?.required_rank || '',
      a.personnel_id ? `${a.personnel_id.service_number} (${a.personnel_id.name})` : 'UNFILLED',
      a.assigned_location || '',
      a.assignment_status || '',
      (a.allocation_reason || '').replace(/"/g, '""'),
    ]);
  });
  const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `duty-roster-${formatDate(new Date())}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};

document.getElementById('exportRosterCsvBtn')?.addEventListener('click', window.exportDutyCsv);

document.querySelectorAll('#rosterFilterTabs .filter-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#rosterFilterTabs .filter-tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.rosterFilter = btn.getAttribute('data-filter');
    renderRoster();
  });
});

document.getElementById('rosterPeriodSelect')?.addEventListener('change', renderRoster);

function renderRoster() {
  const pill = document.getElementById('rosterStatusPill');
  const tbody = document.getElementById('rosterTableBody');

  if (!state.currentRoster) {
    pill.textContent = 'NO ROSTER';
    pill.className = 'pill pill-amber';
    tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No roster generated yet.</td></tr>';
    return;
  }

  pill.textContent = `Roster #${state.currentRoster.roster_id} · ${state.currentRoster.roster_status}`;
  pill.className = `pill ${getPillClass(state.currentRoster.roster_status)}`;

  const bannerEl = document.getElementById('rosterThresholdBanner');
  if (bannerEl && state.minimumThresholdCheck) {
    const t = state.minimumThresholdCheck;
    bannerEl.classList.remove('hidden');
    if (t.shortfalls && t.shortfalls.length > 0) {
      bannerEl.style.background = '#fef2f2';
      bannerEl.style.border = '1px solid #fecaca';
      bannerEl.style.color = '#991b1b';
      bannerEl.textContent = `Minimum Available ("Bunda Beku" 4 HC, 6 PC, 3 WPC) Alert: ${t.shortfalls.join(', ')} — Current: ${t.availHC} HC, ${t.availPC} PC, ${t.availWPC} WPC`;
    } else {
      bannerEl.style.background = '#f0fdf4';
      bannerEl.style.border = '1px solid #bbf7d0';
      bannerEl.style.color = '#166534';
      bannerEl.textContent = `Minimum Available ("Bunda Beku" 4 HC, 6 PC, 3 WPC) Satisfied: ${t.availHC} HC, ${t.availPC} PC, ${t.availWPC} WPC available.`;
    }
  }

  const periodLabel = document.getElementById('rosterPeriodSelect')?.value || 'WEEKLY';
  const sampleDate = state.assignments[0]?.duty_date ? formatDate(state.assignments[0].duty_date) : formatDate(new Date());
  document.getElementById('printRosterMeta').textContent =
    `Roster #${state.currentRoster.roster_id} (${periodLabel}) | Duty Date: ${sampleDate} | Status: ${state.currentRoster.roster_status}`;

  const absentSlots = state.assignments.filter((a) => a.needs_replacement || a.assignment_status === 'UNFILLED');
  const absentBanner = document.getElementById('rosterAbsentBanner');
  if (absentBanner) {
    if (absentSlots.length > 0) {
      absentBanner.classList.remove('hidden');
      absentBanner.textContent = `${absentSlots.length} slot(s) need replacement due to absentee / leave / unfilled duty — click "Fill / Replace" to assign an available officer (the replacement officer will be notified automatically).`;
    } else {
      absentBanner.classList.add('hidden');
    }
  }

  const filtered = state.assignments.filter((a) => {
    const dutyName = String(a.duty_role_id?.duty_name || '').toLowerCase();
    if (periodLabel === 'DAILY') {
      if (!['DAY', 'NIGHT'].includes(a.shift)) return false;
    } else if (periodLabel === 'MONTHLY') {
      if (state.currentRoster?.roster_type !== 'MONTHLY' && !dutyName.includes('akka')) {
        return false;
      }
    }
    if (state.rosterFilter === 'DAY') return a.shift === 'DAY';
    if (state.rosterFilter === 'NIGHT') return a.shift === 'NIGHT';
    if (state.rosterFilter === 'UNFILLED') return a.assignment_status === 'UNFILLED';
    if (state.rosterFilter === 'ABSENT') return a.needs_replacement || a.assignment_status === 'UNFILLED';
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const da = new Date(a.duty_date || 0).setHours(0, 0, 0, 0);
    const db = new Date(b.duty_date || 0).setHours(0, 0, 0, 0);
    if (da !== db) return da - db;
    const order = { DAY: 1, GENERAL: 2, NIGHT: 3 };
    return (order[a.shift] || 9) - (order[b.shift] || 9);
  });

  let lastDayKey = '';
  tbody.innerHTML = sorted.length
    ? sorted
        .map((a) => {
          const dObj = a.duty_date ? new Date(a.duty_date) : null;
          const dayKey = dObj ? dObj.toISOString().slice(0, 10) : '';
          let dayHeaderRow = '';
          if (dayKey && dayKey !== lastDayKey) {
            lastDayKey = dayKey;
            const dayCount = sorted.filter((x) => x.duty_date && new Date(x.duty_date).toISOString().slice(0, 10) === dayKey).length;
            const dayLabel = dObj.toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'short', year: 'numeric' });
            dayHeaderRow = `<tr><td colspan="5" style="background:#eff6ff;color:#002b5c;font-weight:700;padding:8px 12px;border-top:2px solid #bfdbfe;">${dayLabel} &mdash; ${dayCount} Duty Slot(s)</td></tr>`;
          }
          const locLine = a.assigned_location
            ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">Post: ${a.assigned_location}</div>`
            : '';
          let trackBadge = '';
          if (a.absent_reason) {
            trackBadge += `<div style="margin-top:3px;"><span class="pill pill-rose">ABSENT (${a.absent_reason}) &mdash; Needs Replacement</span></div>`;
          }
          if (a.personnel_id) {
            if (a.within_station_limit === true) {
              trackBadge += `<div style="margin-top:3px;"><span class="pill pill-green">On Post &middot; Within Limit (${a.distance_meters ?? 0}m)</span></div>`;
            } else if (a.within_station_limit === false) {
              trackBadge += `<div style="margin-top:3px;"><span class="pill pill-rose">Outside Station Limit (${a.distance_meters ?? 0}m)</span></div>`;
            } else if (a.check_in_time) {
              trackBadge += `<div style="margin-top:3px;"><span class="pill pill-green">Checked In</span></div>`;
            }
          }
          const officerCell = a.personnel_id
            ? `<strong>${a.personnel_id.service_number} (${a.personnel_id.name})</strong>${locLine}${trackBadge}`
            : `<span class="pill pill-rose">UNFILLED</span>`;
          const assignLabel = a.needs_replacement ? 'Fill / Replace' : 'Assign';
          const assignCls = a.needs_replacement ? 'btn-primary' : 'btn-secondary';
          return `${dayHeaderRow}
            <tr>
              <td><span class="pill pill-slate">${a.shift}</span></td>
              <td><strong>${a.duty_role_id ? a.duty_role_id.duty_name : '-'}</strong></td>
              <td>${a.duty_role_id ? a.duty_role_id.required_rank : '-'}</td>
              <td>${officerCell}</td>
              <td class="no-print">
                <div class="toolbar">
                  <button class="btn btn-secondary btn-xs" onclick="openWhyDrawer('${a._id}')">Why?</button>
                  ${a.personnel_id ? `<button class="btn btn-gold btn-xs" onclick="watchShoOfficerLiveLocation('${a._id}')">Live Location</button>` : ''}
                  <button class="btn btn-primary btn-xs" onclick="openEditDutyModal('${a._id}')">Edit</button>
                  <button class="btn ${assignCls} btn-xs" onclick="openOverrideModal('${a._id}')">${assignLabel}</button>
                </div>
              </td>
            </tr>
          `;
        })
        .join('')
    : '<tr><td colspan="5" class="empty-state">No duty slots match this filter.</td></tr>';
  renderSharedLiveMap('shoRosterMapContainer', 'shoLiveWatchStatus');
}

document.getElementById('generateRosterBtn').addEventListener('click', async () => {
  try {
    const dutyDate = document.getElementById('rosterDateInput').value;
    const rosterType = document.getElementById('rosterPeriodSelect')?.value || 'WEEKLY';
    const payload = { dutyDate, startDate: dutyDate, rosterType };
    if (rosterType === 'DAILY') {
      payload.shifts = ['DAY', 'NIGHT'];
    }
    const data = await apiFetch('/api/roster/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    state.currentRoster = data.roster;
    state.assignments = data.assignments;
    renderRoster();
    showToast(`Smart ${rosterType} Roster #${data.roster.roster_id} generated.`);
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('approveRosterBtn').addEventListener('click', async () => {
  if (!state.currentRoster) return;
  try {
    await apiFetch(`/api/roster/${state.currentRoster._id}/approve`, { method: 'POST' });
    showToast(`Roster #${state.currentRoster.roster_id} approved.`);
    await loadRoster();
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('publishRosterBtn').addEventListener('click', async () => {
  if (!state.currentRoster) return;
  try {
    await apiFetch(`/api/roster/${state.currentRoster._id}/publish`, { method: 'POST' });
    showToast(`Roster #${state.currentRoster.roster_id} published to station.`);
    await loadRoster();
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('submitCpiRosterBtn').addEventListener('click', async () => {
  if (!state.currentRoster) return;
  try {
    await apiFetch(`/api/roster/${state.currentRoster._id}/submit-cpi`, { method: 'POST' });
    showToast(`Roster #${state.currentRoster.roster_id} submitted to CPI-1.`);
    await loadRoster();
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('printRosterBtn').addEventListener('click', () => window.print());

window.openWhyDrawer = (assignmentId) => {
  const item = state.assignments.find((a) => a._id === assignmentId);
  if (!item) return;
  const officer = item.personnel_id ? `${item.personnel_id.service_number} (${item.personnel_id.name})` : 'UNFILLED';
  document.getElementById('whyDrawerMeta').innerHTML =
    `<strong>${item.duty_role_id?.duty_name || ''}</strong> (${item.shift}) &rarr; <strong>${officer}</strong>`;
  document.getElementById('whyDrawerText').textContent = item.allocation_reason;
  document.getElementById('whyDrawer').classList.remove('hidden');
};

window.openOverrideModal = (assignmentId) => {
  const item = state.assignments.find((a) => a._id === assignmentId);
  if (!item) return;
  document.getElementById('overrideAssignmentId').value = assignmentId;
  document.getElementById('overrideSlotMeta').textContent =
    `${item.duty_role_id?.duty_name || ''} (${item.shift}) — Required Rank: ${item.duty_role_id?.required_rank || ''}`;

  document.getElementById('overridePersonnelSelect').innerHTML = state.personnel
    .map((p) => `<option value="${p._id}">${p.service_number} (${p.name}) — ${p.availability_status}</option>`)
    .join('');

  document.getElementById('overrideReasonInput').value = '';
  document.getElementById('overrideModal').classList.remove('hidden');
};

document.getElementById('overrideForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiFetch(`/api/roster/assignments/${document.getElementById('overrideAssignmentId').value}/override`, {
      method: 'POST',
      body: JSON.stringify({
        newPersonnelId: document.getElementById('overridePersonnelSelect').value,
        reason: document.getElementById('overrideReasonInput').value.trim(),
      }),
    });
    document.getElementById('overrideModal').classList.add('hidden');
    showToast('Assignment saved.');
    if (getRoleGroup(state.user?.role) === 'HRMS') await loadHrmsRoster();
    else await loadRoster();
  } catch (err) {
    showToast(err.message, true);
  }
});

let activeStationGeo = null;

document.getElementById('openHeadAssignBtn')?.addEventListener('click', async () => {
  try {
    const [rolesRes, persRes, geoRes] = await Promise.all([
      apiFetch('/api/duty-roles'),
      state.personnel.length ? Promise.resolve({ personnel: state.personnel }) : apiFetch('/api/personnel'),
      apiFetch('/api/roster/station-limits').catch(() => null),
    ]);
    const roles = rolesRes.dutyRoles || [];
    const people = persRes.personnel || [];
    if (!state.personnel.length) state.personnel = people;

    activeStationGeo = geoRes;
    const badgeEl = document.getElementById('headAssignLimitBadge');
    if (badgeEl && geoRes) {
      badgeEl.textContent = `Station Limit: ${geoRes.stationName} (${geoRes.stationCode}) — ${geoRes.radiusMeters}m radius around (${geoRes.centerLat}, ${geoRes.centerLng})`;
    }

    document.getElementById('headAssignRoleSelect').innerHTML = roles
      .map((r) => `<option value="${r._id}" data-shift="${r.default_shift}">${r.duty_name} (${r.required_rank} · ${r.default_shift})</option>`)
      .join('');

    document.getElementById('headAssignPersonnelSelect').innerHTML = people
      .map((p) => `<option value="${p._id}">${p.service_number} (${p.name}) — ${p.availability_status}</option>`)
      .join('');

    document.getElementById('headAssignLocationInput').value = '';
    document.getElementById('headAssignLatInput').value = geoRes ? String(geoRes.centerLat) : '';
    document.getElementById('headAssignLngInput').value = geoRes ? String(geoRes.centerLng) : '';
    document.getElementById('headAssignNoteInput').value = '';
    document.getElementById('headAssignModal').classList.remove('hidden');
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('useStationCenterBtn')?.addEventListener('click', () => {
  if (activeStationGeo) {
    document.getElementById('headAssignLatInput').value = String(activeStationGeo.centerLat);
    document.getElementById('headAssignLngInput').value = String(activeStationGeo.centerLng);
  }
});

document.getElementById('headAssignRoleSelect')?.addEventListener('change', (e) => {
  const opt = e.target.selectedOptions?.[0];
  if (opt?.dataset?.shift) {
    document.getElementById('headAssignShiftSelect').value = opt.dataset.shift;
  }
});

document.getElementById('headAssignForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiFetch('/api/roster/assign', {
      method: 'POST',
      body: JSON.stringify({
        dutyRoleId: document.getElementById('headAssignRoleSelect').value,
        personnelId: document.getElementById('headAssignPersonnelSelect').value,
        shift: document.getElementById('headAssignShiftSelect').value,
        dutyDate: document.getElementById('rosterDateInput')?.value,
        locationName: document.getElementById('headAssignLocationInput').value.trim(),
        lat: document.getElementById('headAssignLatInput').value.trim(),
        lng: document.getElementById('headAssignLngInput').value.trim(),
        reason: document.getElementById('headAssignNoteInput').value.trim(),
      }),
    });
    document.getElementById('headAssignModal').classList.add('hidden');
    showToast('Duty assigned within station limit.');
    await loadRoster();
  } catch (err) {
    showToast(err.message, true);
  }
});

async function loadShoAuditAndDocs() {
  renderKannadaDutySheet('shoKannadaDutySheet');
  try {
    const [docsData, auditData, teamData] = await Promise.all([
      apiFetch('/api/documents'),
      apiFetch('/api/audit'),
      apiFetch('/api/operations/team'),
    ]);

    document.getElementById('shoReportsBody').innerHTML = teamData.reports.length
      ? teamData.reports
          .map(
            (r) => `
            <tr>
              <td>#${r.report_id}</td>
              <td>${formatDate(r.duty_date)}</td>
              <td>${r.shift}</td>
              <td><span class="pill ${getPillClass(r.completion_status)}">${r.completion_status}</span></td>
              <td>${r.submitted_by ? r.submitted_by.service_number : '-'}</td>
              <td>${r.remarks}</td>
            </tr>
          `
          )
          .join('')
      : '<tr><td colspan="6" class="empty-state">No duty completion reports submitted yet.</td></tr>';

    document.getElementById('shoDocumentsBody').innerHTML = docsData.documents
      .map(
        (d) => `
        <tr>
          <td>#${d.doc_id}</td>
          <td>${d.doc_type}</td>
          <td>${d.title}</td>
          <td>${d.uploaded_by}</td>
          <td><span class="pill ${getPillClass(d.status)}">${d.status}</span></td>
        </tr>
      `
      )
      .join('');

    document.getElementById('shoAuditBody').innerHTML = auditData.logs
      .map(
        (l) => `
        <tr>
          <td>${new Date(l.timestamp).toLocaleString()}</td>
          <td><strong>${l.actor_id}</strong></td>
          <td>${l.actor_role}</td>
          <td>${l.action}</td>
          <td>${l.target_collection} #${l.target_id}</td>
          <td>${l.reason || '-'}</td>
        </tr>
      `
      )
      .join('');
  } catch (err) {
    showToast(err.message, true);
  }
}

// ---------------- 3. ASI / HC TEAM DASHBOARD ----------------
async function loadTeamPortal() {
  try {
    const data = await apiFetch('/api/operations/team');
    state.teamMembers = data.teamMembers;

    const latestByPersonnel = new Map();
    for (const a of data.attendances) {
      if (a.personnel_id && !latestByPersonnel.has(a.personnel_id._id)) {
        latestByPersonnel.set(a.personnel_id._id, a.status);
      }
    }

    document.getElementById('asiMyDutiesTimeline').innerHTML = (data.myDuties || []).length
      ? data.myDuties
          .map(
            (d) => `
            <div class="timeline-card">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <span class="pill pill-slate">${d.shift}</span>
                <span class="pill ${getPillClass(d.assignment_status)}">${d.assignment_status}</span>
              </div>
              <div style="font-size:15px; font-weight:600; margin-bottom:4px;">${d.duty_name}</div>
              <div style="font-size:12.5px; color:var(--text-secondary);">${d.location}${d.latitude ? ` (${Number(d.latitude).toFixed(4)}, ${Number(d.longitude).toFixed(4)})` : ''}</div>
              <div style="font-size:12px; color:var(--text-muted); margin-top:6px;">
                ${formatDate(d.duty_date)} &middot; ${d.timing} &middot; Reporting: ${d.reporting_officer || '-'}
              </div>
              ${d.instructions ? `<div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">Note: ${d.instructions}</div>` : ''}
            </div>
          `
          )
          .join('')
      : '<div class="empty-state">No published duties currently assigned to you.</div>';

    document.getElementById('teamPersonnelBody').innerHTML = data.teamMembers.length
      ? data.teamMembers
          .map(
            (m) => `
            <tr>
              <td><strong>${m.service_number}</strong></td>
              <td>${m.name}</td>
              <td>${m.rank}</td>
              <td>${m.duty_name}</td>
              <td><span class="pill pill-slate">${m.shift}</span></td>
              <td><span class="pill ${getPillClass(m.assignment_status)}">${m.assignment_status}</span></td>
            </tr>
          `
          )
          .join('')
      : '<tr><td colspan="6" class="empty-state">No PC/WPC officers assigned in current roster.</td></tr>';

    document.getElementById('teamScheduleBody').innerHTML = data.teamMembers.length
      ? data.teamMembers
          .map(
            (m) => `
            <tr>
              <td><span class="pill pill-slate">${m.shift}</span></td>
              <td>${m.timing}</td>
              <td><strong>${m.duty_name}</strong></td>
              <td>${m.location}</td>
              <td><strong>${m.service_number} (${m.name})</strong></td>
            </tr>
          `
          )
          .join('')
      : '<tr><td colspan="5" class="empty-state">No team schedules available.</td></tr>';

    document.getElementById('teamQuickAttendanceBody').innerHTML = data.teamMembers.length
      ? data.teamMembers
          .map((m) => {
            const current = latestByPersonnel.get(m.personnel_id) || '';
            return `
              <tr>
                <td><strong>${m.service_number} (${m.name})</strong></td>
                <td>${m.duty_name}</td>
                <td><span class="pill pill-slate">${m.shift}</span></td>
                <td>
                  <div class="att-toggle-group">
                    <button type="button" class="att-toggle-btn ${current === 'PRESENT' ? 'active-present' : ''}" onclick="markTeamAttendance('${m.personnel_id}', '${m.shift}', 'PRESENT')">Present</button>
                    <button type="button" class="att-toggle-btn ${current === 'LATE' ? 'active-late' : ''}" onclick="markTeamAttendance('${m.personnel_id}', '${m.shift}', 'LATE')">Late</button>
                    <button type="button" class="att-toggle-btn ${current === 'ABSENT' ? 'active-absent' : ''}" onclick="markTeamAttendance('${m.personnel_id}', '${m.shift}', 'ABSENT')">Absent</button>
                  </div>
                </td>
              </tr>
            `;
          })
          .join('')
      : '<tr><td colspan="4" class="empty-state">No assigned officers to monitor.</td></tr>';

    document.getElementById('teamAttendanceBody').innerHTML = data.attendances.length
      ? data.attendances
          .map(
            (a) => `
            <tr>
              <td><strong>${a.personnel_id ? a.personnel_id.service_number : '-'}</strong></td>
              <td>${a.shift}</td>
              <td><span class="pill ${getPillClass(a.status)}">${a.status}</span></td>
              <td>${a.marked_by}</td>
              <td>${a.remarks || '-'}</td>
            </tr>
          `
          )
          .join('')
      : '<tr><td colspan="5" class="empty-state">No attendance marked today.</td></tr>';

    document.getElementById('dutyReportsBody').innerHTML = data.reports.length
      ? data.reports
          .map(
            (r) => `
            <tr>
              <td>#${r.report_id}</td>
              <td>${formatDate(r.duty_date)}</td>
              <td>${r.shift}</td>
              <td><span class="pill ${getPillClass(r.completion_status)}">${r.completion_status}</span></td>
              <td>${r.submitted_by ? r.submitted_by.service_number : '-'}</td>
              <td>${r.remarks}</td>
            </tr>
          `
          )
          .join('')
      : '<tr><td colspan="6" class="empty-state">No duty reports submitted yet.</td></tr>';
  } catch (err) {
    showToast(err.message, true);
  }
}

window.markTeamAttendance = async (personnelId, shift, status) => {
  try {
    await apiFetch('/api/operations/attendance', {
      method: 'POST',
      body: JSON.stringify({ personnelId, shift, status, remarks: 'Verified by shift supervisor' }),
    });
    showToast(`Attendance marked ${status}.`);
    await loadTeamPortal();
  } catch (err) {
    showToast(err.message, true);
  }
};

document.getElementById('dutyReportForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiFetch('/api/operations/duty-reports', {
      method: 'POST',
      body: JSON.stringify({
        shift: document.getElementById('reportShift').value,
        completion_status: document.getElementById('reportStatus').value,
        remarks: document.getElementById('reportRemarks').value.trim(),
      }),
    });
    document.getElementById('reportRemarks').value = '';
    showToast('Duty completion report submitted.');
    await loadTeamPortal();
  } catch (err) {
    showToast(err.message, true);
  }
});

window.loadTeamLeaves = async () => {
  try {
    const [pendingData, myPortal] = await Promise.all([
      apiFetch('/api/leaves/pending-approvals'),
      apiFetch('/api/operations/my-portal'),
    ]);
    document.getElementById('asiPendingApprovalsBody').innerHTML = renderPendingApprovalRows(
      pendingData.requests,
      'loadTeamLeaves'
    );
    document.getElementById('asiMyLeaveHistoryBody').innerHTML = myPortal.myLeaves.length
      ? myPortal.myLeaves
          .map((l) => {
            state.leaveCache.set(l._id, l);
            const approver = l.approved_by
              ? `${l.approved_by.service_number} (${l.approver_designation || ''})`
              : `${l.assigned_approver_service_number || 'SI-1'} (${l.assigned_approver_rank || 'SI'})`;
            return `
              <tr>
                <td>#${l.leave_id}</td>
                <td>${l.leave_type}</td>
                <td>${formatDate(l.start_date)} to ${formatDate(l.end_date)}</td>
                <td>${approver}</td>
                <td><span class="pill ${getPillClass(l.approval_status)}">${formatLeaveStatus(l.approval_status)}</span></td>
                <td><button type="button" class="btn btn-secondary btn-xs" onclick="openLeaveDetails('${l._id}')">Details</button></td>
              </tr>
            `;
          })
          .join('')
      : '<tr><td colspan="6" class="empty-state">No ASI leave requests submitted.</td></tr>';
  } catch (err) {
    showToast(err.message, true);
  }
};

document.getElementById('asiLeaveForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiFetch('/api/leaves', {
      method: 'POST',
      body: JSON.stringify({
        personnelId: state.user.id,
        leave_type: document.getElementById('asiLeaveType').value,
        start_date: document.getElementById('asiLeaveStart').value,
        end_date: document.getElementById('asiLeaveEnd').value,
        reason: document.getElementById('asiLeaveReason').value.trim(),
      }),
    });
    document.getElementById('asiLeaveReason').value = '';
    showToast('ASI leave request submitted to SI.');
    await loadTeamLeaves();
  } catch (err) {
    showToast(err.message, true);
  }
});

// ---------------- 3B. HC (HEAD CONSTABLE) DASHBOARD ----------------
state.hcScheduleFilter = 'ALL';
state.hcData = null;

document.querySelectorAll('#hcScheduleFilterTabs .filter-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#hcScheduleFilterTabs .filter-tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.hcScheduleFilter = btn.getAttribute('data-filter');
    if (state.hcData) renderHcSchedule(state.hcData.squad);
  });
});

function renderHcSchedule(squad) {
  const filtered = squad.filter((m) => state.hcScheduleFilter === 'ALL' || m.shift === state.hcScheduleFilter);
  document.getElementById('hcScheduleBody').innerHTML = filtered.length
    ? filtered
        .map(
          (m) => `
          <tr>
            <td><span class="pill pill-slate">${m.shift}</span></td>
            <td>${m.timing}</td>
            <td><strong>${m.duty_name}</strong></td>
            <td>${m.location}</td>
            <td><strong>${m.service_number} (${m.name})</strong></td>
          </tr>
        `
        )
        .join('')
    : '<tr><td colspan="5" class="empty-state">No squad schedules for this shift filter.</td></tr>';
}

window.loadHcPortal = async function loadHcPortal() {
  try {
    const [data, pendingData] = await Promise.all([
      apiFetch('/api/operations/hc-portal'),
      apiFetch('/api/leaves/pending-approvals'),
    ]);
    state.hcData = data;
    document.getElementById('hcPendingApprovalsBody').innerHTML = renderPendingApprovalRows(
      pendingData.requests,
      'loadHcPortal'
    );

    const latestAttByPersonnel = new Map();
    for (const a of data.attendances) {
      if (a.personnel_id && !latestAttByPersonnel.has(a.personnel_id._id)) {
        latestAttByPersonnel.set(a.personnel_id._id, a);
      }
    }

    const presentCount = data.squad.filter((m) => {
      const att = latestAttByPersonnel.get(m.personnel_id);
      return att && (att.status === 'PRESENT' || att.status === 'ON_POST');
    }).length;

    const pendingReportsCount = data.reports.filter((r) => r.completion_status === 'PENDING').length;

    document.getElementById('hcKpiShift').textContent = data.myActiveShift ? data.myActiveShift.duty_name : 'STANDBY';
    document.getElementById('hcKpiShiftPill').textContent = data.myActiveShift ? data.myActiveShift.shift : 'NO ACTIVE SHIFT';
    document.getElementById('hcKpiSquad').textContent = data.squad.length;
    document.getElementById('hcKpiPresent').textContent = presentCount;
    document.getElementById('hcKpiPendingReports').textContent = pendingReportsCount;

    const activeBadge = document.getElementById('hcActiveShiftBadge');
    const activeCard = document.getElementById('hcActiveShiftCard');
    if (data.myActiveShift) {
      activeBadge.textContent = data.myActiveShift.status;
      activeBadge.className = `pill ${getPillClass(data.myActiveShift.status)}`;
      activeCard.innerHTML = `
        <strong>${data.myActiveShift.duty_name}</strong> (${data.myActiveShift.shift} Shift) &middot;
        Post/Location: <strong>${data.myActiveShift.location}</strong> &middot;
        Timings: <strong>${data.myActiveShift.timing}</strong>
      `;
    } else {
      activeBadge.textContent = 'STANDBY';
      activeBadge.className = 'pill pill-amber';
      activeCard.textContent = 'No shift assigned to you in the current roster. Check My Duties or contact SI/CPI-1.';
    }

    document.getElementById('hcSquadBody').innerHTML = data.squad.length
      ? data.squad
          .map(
            (m) => `
            <tr style="cursor:pointer;" onclick="openServiceRegister('${m.personnel_id}')">
              <td><strong>${m.service_number}</strong></td>
              <td>${m.name}</td>
              <td>${m.rank}</td>
              <td>${m.duty_name}</td>
              <td>${m.location}</td>
              <td><span class="pill ${getPillClass(m.assignment_status)}">${m.assignment_status}</span></td>
            </tr>
          `
          )
          .join('')
      : '<tr><td colspan="6" class="empty-state">No PC / WPC squad assigned.</td></tr>';

    renderHcSchedule(data.squad);

    document.getElementById('hcAttendanceBody').innerHTML = data.squad.length
      ? data.squad
          .map((m) => {
            const att = latestAttByPersonnel.get(m.personnel_id);
            const cur = att ? att.status : '';
            const ts = att ? new Date(att.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '&mdash;';
            const flagHtml =
              cur === 'ABSENT'
                ? '<span class="pill pill-rose">Flag Replacement Needed</span>'
                : '&mdash;';
            return `
              <tr>
                <td><strong>${m.service_number} (${m.name})</strong></td>
                <td>${m.duty_name}</td>
                <td><span class="pill pill-slate">${m.shift}</span></td>
                <td>
                  <div class="att-toggle-group">
                    <button type="button" class="att-toggle-btn ${cur === 'PRESENT' ? 'active-present' : ''}" onclick="markHcAttendance('${m.personnel_id}', '${m.shift}', 'PRESENT')">Present</button>
                    <button type="button" class="att-toggle-btn ${cur === 'LATE' ? 'active-late' : ''}" onclick="markHcAttendance('${m.personnel_id}', '${m.shift}', 'LATE')">Late</button>
                    <button type="button" class="att-toggle-btn ${cur === 'ABSENT' ? 'active-absent' : ''}" onclick="markHcAttendance('${m.personnel_id}', '${m.shift}', 'ABSENT')">Absent</button>
                    <button type="button" class="att-toggle-btn ${cur === 'ON_POST' ? 'active-present' : ''}" onclick="markHcAttendance('${m.personnel_id}', '${m.shift}', 'ON_POST')">On Post</button>
                  </div>
                </td>
                <td>${ts}</td>
                <td>${flagHtml}</td>
              </tr>
            `;
          })
          .join('')
      : '<tr><td colspan="6" class="empty-state">No squad members in current roster.</td></tr>';

    document.getElementById('hcReportsBody').innerHTML = data.reports.length
      ? data.reports
          .map(
            (r) => `
            <tr>
              <td>#${r.report_id}</td>
              <td>${new Date(r.createdAt || r.duty_date).toLocaleString()}</td>
              <td>${r.shift}</td>
              <td><span class="pill ${getPillClass(r.completion_status)}">${r.completion_status}</span></td>
              <td><span class="pill ${r.escalate_to_command ? 'pill-amber' : 'pill-slate'}">${r.escalate_to_command ? 'ESCALATED' : r.review_status || 'SUBMITTED'}</span></td>
              <td>${r.remarks}</td>
            </tr>
          `
          )
          .join('')
      : '<tr><td colspan="6" class="empty-state">No shift reports submitted yet.</td></tr>';

    document.getElementById('hcMyDutiesTimeline').innerHTML = data.myDuties.length
      ? data.myDuties
          .map(
            (d) => `
            <div class="timeline-card">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <span class="pill pill-slate">${d.shift}</span>
                <span class="pill ${getPillClass(d.assignment_status)}">${d.assignment_status}</span>
              </div>
              <div style="font-size:15px; font-weight:600; margin-bottom:4px;">${d.duty_name}</div>
              <div style="font-size:12.5px; color:var(--text-secondary);">${d.location}</div>
              <div style="font-size:12px; color:var(--text-muted); margin-top:8px;">${formatDate(d.duty_date)} &middot; ${d.timing}</div>
            </div>
          `
          )
          .join('')
      : '<div class="empty-state">No shifts currently assigned to you.</div>';

    document.getElementById('hcLeaveTableBody').innerHTML = data.myLeaves.length
      ? data.myLeaves
          .map(
            (l) => `
            <tr>
              <td>#${l.leave_id}</td>
              <td>${l.leave_type}</td>
              <td>${formatDate(l.start_date)} to ${formatDate(l.end_date)}</td>
              <td>${l.reason || '-'}</td>
              <td><span class="pill ${getPillClass(l.approval_status)}">${l.approval_status}</span></td>
            </tr>
          `
          )
          .join('')
      : '<tr><td colspan="5" class="empty-state">No leave requests submitted.</td></tr>';

    document.getElementById('hcNotificationsList').innerHTML = data.notifications.length
      ? data.notifications
          .map(
            (n) => `
            <div class="notif-item">
              <div style="display:flex; justify-content:space-between; gap:8px;">
                <strong>${n.title}</strong>
                <span style="font-size:12px; color:var(--text-muted);">${formatDate(n.timestamp)}</span>
              </div>
              <div style="font-size:13px; color:var(--text-secondary); margin-top:4px;">${n.detail}</div>
            </div>
          `
          )
          .join('')
      : '<div class="empty-state">No new notifications.</div>';

    const handoverEl = document.getElementById('pcHandoverList');
    if (handoverEl) {
      const hoList = data.recentHandovers || [];
      handoverEl.innerHTML = hoList.length
        ? hoList
            .map(
              (h) => `<div style="padding:6px 8px;border-left:3px solid #002b5c;background:#f8fafc;margin-bottom:6px;border-radius:4px;">
                <strong>${h.actor_id}</strong> (${h.changes?.shift || 'DAY'} · ${h.changes?.location || 'Post'}): ${h.changes?.note || h.reason}
              </div>`
            )
            .join('')
        : '<div class="empty-state">No handover notes yet.</div>';
    }

    const patrolEl = document.getElementById('pcPatrolReportList');
    if (patrolEl) {
      const prList = data.myPatrolReports || [];
      patrolEl.innerHTML = prList.length
        ? prList
            .map(
              (r) => `<div style="padding:6px 8px;border-left:3px solid #d4a017;background:#fffbeb;margin-bottom:6px;border-radius:4px;">
                <strong>${r.changes?.title || 'Patrol Report'}</strong> — ${r.changes?.notes || r.reason}
              </div>`
            )
            .join('')
        : '<div class="empty-state">No patrol reports submitted yet.</div>';
    }
  } catch (err) {
    showToast(err.message, true);
  }
}

window.markHcAttendance = async (personnelId, shift, status) => {
  try {
    await apiFetch('/api/operations/attendance', {
      method: 'POST',
      body: JSON.stringify({
        personnelId,
        shift,
        status,
        remarks: status === 'ABSENT' ? 'Flagged for replacement by HC' : 'Verified by HC',
      }),
    });
    showToast(status === 'ABSENT' ? 'Marked ABSENT — Flagged for replacement.' : `Attendance marked ${status}.`);
    await loadHcPortal();
  } catch (err) {
    showToast(err.message, true);
  }
};

document.getElementById('hcReportForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiFetch('/api/operations/duty-reports', {
      method: 'POST',
      body: JSON.stringify({
        shift: document.getElementById('hcReportShift').value,
        completion_status: document.getElementById('hcReportStatus').value,
        remarks: document.getElementById('hcReportRemarks').value.trim(),
        escalate_to_command: document.getElementById('hcReportEscalate').checked,
      }),
    });
    document.getElementById('hcReportRemarks').value = '';
    document.getElementById('hcReportEscalate').checked = false;
    showToast('Shift completion report submitted.');
    await loadHcPortal();
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('hcLeaveForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiFetch('/api/leaves', {
      method: 'POST',
      body: JSON.stringify({
        personnelId: state.user.id,
        leave_type: document.getElementById('hcLeaveType').value,
        start_date: document.getElementById('hcLeaveStart').value,
        end_date: document.getElementById('hcLeaveEnd').value,
        reason: document.getElementById('hcLeaveReason').value.trim(),
      }),
    });
    document.getElementById('hcLeaveReason').value = '';
    showToast('Leave request submitted.');
    await loadHcPortal();
  } catch (err) {
    showToast(err.message, true);
  }
});

// ---------------- 4. PC / WPC PERSONAL PORTAL ----------------
state.pcRosterFilter = 'ALL';
state.myPortalData = null;

document.querySelectorAll('#pcRosterFilterTabs .filter-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#pcRosterFilterTabs .filter-tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.pcRosterFilter = btn.getAttribute('data-filter');
    if (state.myPortalData) renderPcRoster(state.myPortalData.myDuties);
  });
});

function renderPcRoster(duties) {
  const todayStr = formatDate(new Date());
  const filtered = duties.filter((d) => {
    if (state.pcRosterFilter === 'DAY') return d.shift === 'DAY';
    if (state.pcRosterFilter === 'NIGHT') return d.shift === 'NIGHT';
    if (state.pcRosterFilter === 'UPCOMING') return formatDate(d.duty_date) >= todayStr;
    return true;
  });

  document.getElementById('myRosterTableBody').innerHTML = filtered.length
    ? filtered
        .map(
          (d) => `
          <tr>
            <td>${formatDate(d.duty_date)}</td>
            <td><strong>${d.duty_name}</strong></td>
            <td>${d.duty_category}</td>
            <td><span class="pill pill-slate">${d.shift}</span></td>
            <td>${d.timing}</td>
            <td>${d.location}${d.latitude ? `<div style="font-size:11px; color:var(--text-muted);">${Number(d.latitude).toFixed(4)}, ${Number(d.longitude).toFixed(4)}</div>` : ''}${d.instructions ? `<div style="font-size:11px; color:var(--text-secondary);">Note: ${d.instructions}</div>` : ''}</td>
            <td>${d.reporting_officer || d.supervisor || '-'}</td>
            <td><span class="pill ${getPillClass(d.assignment_status)}">${d.assignment_status}</span></td>
            <td>
              <button type="button" class="btn btn-secondary btn-xs" onclick="openMyWhyDrawer('${d.assignment_id}')">Why Assigned?</button>
            </td>
          </tr>
        `
        )
        .join('')
    : '<tr><td colspan="9" class="empty-state">No shifts match this filter.</td></tr>';
}

window.openMyWhyDrawer = (assignmentId) => {
  if (!state.myPortalData) return;
  const item = state.myPortalData.myDuties.find((d) => String(d.assignment_id) === String(assignmentId));
  if (!item) return;
  document.getElementById('whyDrawerMeta').innerHTML =
    `<strong>${item.duty_name}</strong> (${item.shift}) &middot; ${formatDate(item.duty_date)}`;
  document.getElementById('whyDrawerText').textContent = item.allocation_reason || 'Assigned by Smart Roster Engine.';
  document.getElementById('whyDrawer').classList.remove('hidden');
};

async function loadMyPortal() {
  try {
    const data = await apiFetch('/api/operations/my-portal');
    state.myPortalData = data;

    const active = data.myDuties[0] || null;
    const latestAtt = data.myAttendances[0] || null;
    const pendingCount = data.myLeaves.filter((l) => l.approval_status === 'PENDING').length;

    document.getElementById('pcKpiDuty').textContent = active ? active.duty_name : 'STANDBY';
    document.getElementById('pcKpiShiftPill').textContent = active ? `${active.shift} SHIFT` : 'NO ACTIVE DUTY';
    document.getElementById('pcKpiTiming').textContent = active ? active.timing : '-';
    document.getElementById('pcKpiCheckin').textContent = latestAtt ? latestAtt.status : 'NOT CHECKED IN';
    const chkPill = document.getElementById('pcKpiCheckinPill');
    chkPill.textContent = latestAtt ? formatDate(latestAtt.duty_date) : 'PENDING';
    chkPill.className = `pill ${getPillClass(latestAtt ? latestAtt.status : 'PENDING')}`;
    document.getElementById('pcKpiPendingLeaves').textContent = pendingCount;

    const activeBadge = document.getElementById('pcActiveDutyBadge');
    const activeCard = document.getElementById('pcActiveDutyCard');
    const postDetails = document.getElementById('pcPostDetails');
    if (active) {
      activeBadge.textContent = active.assignment_status;
      activeBadge.className = `pill ${getPillClass(active.assignment_status)}`;
      const summaryHtml = `
        <strong>${active.duty_name}</strong> (${active.shift} Shift) &middot;
        Location: <strong>${active.location}</strong> &middot;
        Timings: <strong>${active.timing}</strong> &middot;
        Supervising Officer: <strong>${active.supervisor}</strong>
      `;
      activeCard.innerHTML = summaryHtml;
      postDetails.innerHTML = summaryHtml;
    } else {
      activeBadge.textContent = 'STANDBY';
      activeBadge.className = 'pill pill-amber';
      activeCard.textContent = 'No shift currently assigned in the active roster.';
      postDetails.textContent = 'No active beat/post assigned. Standby at Vinobhanagara PS.';
    }

    renderPcRoster(data.myDuties);

    document.getElementById('myLocationBody').innerHTML = data.myDuties.length
      ? data.myDuties
          .map(
            (d) => `
            <tr>
              <td>${formatDate(d.duty_date)}</td>
              <td><strong>${d.duty_name}</strong></td>
              <td>${d.location}</td>
              <td><span class="pill pill-slate">${d.shift}</span></td>
              <td>${d.timing}</td>
              <td>${d.supervisor}</td>
            </tr>
          `
          )
          .join('')
      : '<tr><td colspan="6" class="empty-state">No active beat or post locations assigned.</td></tr>';

    document.getElementById('myLeaveTableBody').innerHTML = data.myLeaves.length
      ? data.myLeaves
          .map(
            (l) => `
            <tr>
              <td>#${l.leave_id}</td>
              <td>${l.leave_type}</td>
              <td>${formatDate(l.start_date)} to ${formatDate(l.end_date)}</td>
              <td><span class="pill ${getPillClass(l.approval_status)}">${l.approval_status}</span></td>
              <td>${l.approved_by ? `${l.approved_by.service_number} (${l.approved_by.name})` : 'SI / CPI 1'}</td>
            </tr>
          `
          )
          .join('')
      : '<tr><td colspan="5" class="empty-state">No leave requests submitted.</td></tr>';

    if (data.monthlySummary) {
      document.getElementById('pcSumTotal').textContent = `${data.monthlySummary.total_duties} Total Shifts`;
      document.getElementById('pcSumDay').textContent = `${data.monthlySummary.day_duties} Day Duties`;
      document.getElementById('pcSumNight').textContent = `${data.monthlySummary.night_duties} Night Duties`;
    }

    const attPill = document.getElementById('myAttendanceStatusPill');
    attPill.textContent = latestAtt ? `LATEST: ${latestAtt.status}` : 'CHECK-IN PENDING';
    attPill.className = `pill ${getPillClass(latestAtt ? latestAtt.status : 'PENDING')}`;

    document.getElementById('myAttendanceBody').innerHTML = data.myAttendances.length
      ? data.myAttendances
          .map(
            (a) => `
            <tr>
              <td>${formatDate(a.duty_date)}</td>
              <td>${active && a.shift === active.shift ? active.duty_name : `${a.shift} Shift`}</td>
              <td>${active && a.shift === active.shift ? active.timing : '-'}</td>
              <td>${new Date(a.createdAt || a.duty_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
              <td><span class="pill ${getPillClass(a.status)}">${a.status}</span></td>
              <td>${a.marked_by}</td>
            </tr>
          `
          )
          .join('')
      : '<tr><td colspan="6" class="empty-state">No attendance records yet.</td></tr>';

    const notifEl = document.getElementById('myNotificationsList');
    notifEl.innerHTML = data.notifications.length
      ? data.notifications
          .map(
            (n) => `
            <div class="notif-item">
              <div style="display:flex; justify-content:space-between; gap:8px;">
                <strong>${n.title}</strong>
                <span style="font-size:12px; color:var(--text-muted);">${formatDate(n.timestamp)}</span>
              </div>
              <div style="font-size:13px; color:var(--text-secondary); margin-top:4px;">${n.detail}</div>
            </div>
          `
          )
          .join('')
      : '<div class="empty-state">No new notifications.</div>';

    const handoverEl = document.getElementById('pcHandoverList');
    if (handoverEl) {
      const hoList = data.recentHandovers || [];
      handoverEl.innerHTML = hoList.length
        ? hoList
            .map(
              (h) => `<div style="padding:6px 8px;border-left:3px solid #002b5c;background:#f8fafc;margin-bottom:6px;border-radius:4px;">
                <strong>${h.actor_id}</strong> (${h.changes?.shift || 'DAY'} · ${h.changes?.location || 'Post'}): ${h.changes?.note || h.reason}
              </div>`
            )
            .join('')
        : '<div class="empty-state">No handover notes yet.</div>';
    }

    const patrolEl = document.getElementById('pcPatrolReportList');
    if (patrolEl) {
      const prList = data.myPatrolReports || [];
      patrolEl.innerHTML = prList.length
        ? prList
            .map(
              (r) => `<div style="padding:6px 8px;border-left:3px solid #d4a017;background:#fffbeb;margin-bottom:6px;border-radius:4px;">
                <strong>${r.changes?.title || 'Patrol Report'}</strong> — ${r.changes?.notes || r.reason}
              </div>`
            )
            .join('')
        : '<div class="empty-state">No patrol reports submitted yet.</div>';
    }
  } catch (err) {
    showToast(err.message, true);
  }
}

let officerWarningTimer = null;

function clearOfficerWarningGrace() {
  if (officerWarningTimer) {
    clearInterval(officerWarningTimer);
    officerWarningTimer = null;
  }
}

function showOfficerWarningGrace(warningMessage, graceSeconds) {
  clearOfficerWarningGrace();
  let remaining = Number(graceSeconds) || 120;
  const banner = document.getElementById('liveAlertBanner');
  const textEl = document.getElementById('liveAlertText');
  const timeEl = document.getElementById('liveAlertTime');
  if (banner && textEl) {
    banner.style.background = '#b45309';
    banner.style.borderColor = '#fde68a';
    textEl.textContent = warningMessage;
    if (timeEl) timeEl.textContent = `Time remaining to return & re-check in: ${remaining}s`;
    banner.classList.remove('hidden');
  }
  playPoliceAlertSound();
  showToast(warningMessage, true);

  officerWarningTimer = setInterval(async () => {
    remaining -= 1;
    if (timeEl && remaining > 0) {
      timeEl.textContent = `Time remaining to return & re-check in: ${remaining}s`;
    }
    if (remaining <= 0) {
      clearOfficerWarningGrace();
      try {
        const escRes = await apiFetch('/api/operations/escalate-warning', { method: 'POST' });
        if (escRes.escalated) {
          if (banner && textEl) {
            banner.style.background = '#991b1b';
            banner.style.borderColor = '#fca5a5';
            textEl.textContent = 'Grace period expired — High authority has been alerted.';
            if (timeEl) timeEl.textContent = 'Escalated';
          }
          playPoliceAlertSound();
          showToast('Grace period expired — High authority alerted.', true);
        }
      } catch {}
    }
  }, 1000);
}

document.getElementById('pcCheckInBtn').addEventListener('click', async () => {
  const active = state.myPortalData?.myDuties[0];
  const doCheckIn = async (lat = null, lng = null) => {
    try {
      const res = await apiFetch('/api/operations/check-in', {
        method: 'POST',
        body: JSON.stringify({
          shift: active ? active.shift : 'DAY',
          location: active ? active.location : (state.user?.station_name || 'Station Post'),
          lat,
          lng,
        }),
      });
      if (res.warningIssued) {
        showOfficerWarningGrace(res.warningMessage, res.graceSeconds || 120);
      } else if (res.limitCheck) {
        clearOfficerWarningGrace();
        document.getElementById('liveAlertBanner')?.classList.add('hidden');
        showToast(`Checked in — Within Station Limit (${res.limitCheck.distanceMeters}m)`);
      } else {
        clearOfficerWarningGrace();
        showToast('Checked in to post.');
      }
      await loadMyPortal();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => doCheckIn(pos.coords.latitude, pos.coords.longitude),
      () => doCheckIn(null, null),
      { timeout: 5000 }
    );
  } else {
    await doCheckIn(null, null);
  }
});

// ---------------- FIELD QUICK ACTIONS BAR (ALL FIELD ROLES: PC, WPC, HC, ASI, SI, CPI) ----------------
async function refreshQuickHandoverBanner() {
  const el = document.getElementById('quickLatestHandover');
  if (!el || !state.token) return;
  try {
    const data = await apiFetch('/api/operations/my-portal');
    const latest = (data.recentHandovers || [])[0];
    if (latest) {
      el.innerHTML = `<strong>Latest Handover (${latest.actor_id} · ${latest.changes?.shift || 'DAY'}):</strong> ${latest.changes?.note || latest.reason}`;
    } else {
      el.textContent = 'No shift handover notes logged yet today.';
    }
    const histEl = document.getElementById('quickHandoverHistory');
    if (histEl) {
      const list = data.recentHandovers || [];
      histEl.innerHTML = list.length
        ? list.map((h) => `<div style="padding:5px 0;border-bottom:1px solid #e2e8f0;"><strong>${h.actor_id}:</strong> ${h.changes?.note || h.reason}</div>`).join('')
        : 'No handover notes yet.';
    }
  } catch {}
}

document.getElementById('quickSosBtn')?.addEventListener('click', () => {
  document.getElementById('pcSosBtn')?.click();
});
document.getElementById('quickCheckInBtn')?.addEventListener('click', () => {
  document.getElementById('pcCheckInBtn')?.click();
});
document.getElementById('quickQrBtn')?.addEventListener('click', () => {
  document.getElementById('pcQrCheckInBtn')?.click();
});
document.getElementById('quickHandoverBtn')?.addEventListener('click', () => {
  refreshQuickHandoverBanner();
  document.getElementById('handoverModal')?.classList.remove('hidden');
});
let patrolCamStream = null;
let capturedPatrolPhotoData = null;

function stopPatrolCamera() {
  if (patrolCamStream) {
    patrolCamStream.getTracks().forEach((t) => t.stop());
    patrolCamStream = null;
  }
  const vid = document.getElementById('patrolCamVideo');
  if (vid) {
    vid.srcObject = null;
    vid.classList.add('hidden');
  }
  document.getElementById('capturePatrolCamBtn')?.classList.add('hidden');
}

document.getElementById('quickPatrolBtn')?.addEventListener('click', () => {
  capturedPatrolPhotoData = null;
  const prev = document.getElementById('patrolPhotoPreview');
  if (prev) { prev.src = ''; prev.classList.add('hidden'); }
  document.getElementById('clearPatrolCamBtn')?.classList.add('hidden');
  stopPatrolCamera();
  document.getElementById('patrolReportModal')?.classList.remove('hidden');
});

document.getElementById('openPatrolCamBtn')?.addEventListener('click', async () => {
  const vid = document.getElementById('patrolCamVideo');
  const capBtn = document.getElementById('capturePatrolCamBtn');
  if (!vid || !navigator.mediaDevices?.getUserMedia) {
    showToast('Camera unavailable in this browser. Use file upload below.', true);
    return;
  }
  try {
    stopPatrolCamera();
    patrolCamStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    });
    vid.srcObject = patrolCamStream;
    vid.classList.remove('hidden');
    capBtn?.classList.remove('hidden');
    await vid.play();
  } catch {
    showToast('Camera permission denied. Use file upload below.', true);
  }
});

document.getElementById('capturePatrolCamBtn')?.addEventListener('click', () => {
  const vid = document.getElementById('patrolCamVideo');
  const canvas = document.getElementById('patrolCamCanvas');
  const prev = document.getElementById('patrolPhotoPreview');
  if (!vid || !canvas || vid.videoWidth === 0) return;
  canvas.width = vid.videoWidth;
  canvas.height = vid.videoHeight;
  canvas.getContext('2d').drawImage(vid, 0, 0, canvas.width, canvas.height);
  capturedPatrolPhotoData = canvas.toDataURL('image/jpeg', 0.8);
  if (prev) {
    prev.src = capturedPatrolPhotoData;
    prev.classList.remove('hidden');
  }
  document.getElementById('clearPatrolCamBtn')?.classList.remove('hidden');
  stopPatrolCamera();
});

document.getElementById('clearPatrolCamBtn')?.addEventListener('click', () => {
  capturedPatrolPhotoData = null;
  const prev = document.getElementById('patrolPhotoPreview');
  if (prev) { prev.src = ''; prev.classList.add('hidden'); }
  const fileEl = document.getElementById('quickPatrolPhoto');
  if (fileEl) fileEl.value = '';
  document.getElementById('clearPatrolCamBtn')?.classList.add('hidden');
});

document.querySelectorAll('[data-close="patrolReportModal"]').forEach((btn) => {
  btn.addEventListener('click', stopPatrolCamera);
});

document.getElementById('quickHandoverForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const noteEl = document.getElementById('quickHandoverNote');
  const note = noteEl?.value.trim();
  if (!note) return;
  try {
    await apiFetch('/api/operations/handover', {
      method: 'POST',
      body: JSON.stringify({ shift: 'DAY', location: state.user?.station_name || 'Station Post', note }),
    });
    if (noteEl) noteEl.value = '';
    document.getElementById('handoverModal')?.classList.add('hidden');
    showToast('Shift handover note saved.');
    refreshQuickHandoverBanner();
  } catch (err) {
    showToast(err.message, true);
  }
});

function compressPatrolImage(file) {
  return new Promise((resolve) => {
    if (!file) return resolve(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 800;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => resolve(reader.result);
      img.src = reader.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

document.getElementById('quickPatrolForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  stopPatrolCamera();
  const titleEl = document.getElementById('quickPatrolTitle');
  const notesEl = document.getElementById('quickPatrolNotes');
  const photoEl = document.getElementById('quickPatrolPhoto');
  const title = titleEl?.value.trim();
  const notes = notesEl?.value.trim();
  if (!title || !notes) return;

  const photo_data =
    capturedPatrolPhotoData || (await compressPatrolImage(photoEl?.files?.[0]));

  const submitQuickReport = async (lat = null, lng = null) => {
    try {
      await apiFetch('/api/operations/patrol-report', {
        method: 'POST',
        body: JSON.stringify({ title, notes, photo_data, lat, lng, location: state.user?.station_name || 'Patrol Beat' }),
      });
      if (titleEl) titleEl.value = '';
      if (notesEl) notesEl.value = '';
      if (photoEl) photoEl.value = '';
      capturedPatrolPhotoData = null;
      document.getElementById('patrolReportModal')?.classList.add('hidden');
      showToast('Patrol report sent — Head of Duty Roster & High Authorities alerted!');
    } catch (err) {
      showToast(err.message, true);
    }
  };
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => submitQuickReport(pos.coords.latitude, pos.coords.longitude),
      () => submitQuickReport(null, null),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 }
    );
  } else {
    submitQuickReport(null, null);
  }
});

// One-Tap SOS / Need Backup
document.getElementById('pcSosBtn')?.addEventListener('click', () => {
  const active = state.myPortalData?.myDuties[0];
  const sendSos = async (lat = null, lng = null) => {
    try {
      const res = await apiFetch('/api/operations/sos', {
        method: 'POST',
        body: JSON.stringify({
          lat,
          lng,
          location: active ? active.location : state.user?.station_name || 'Field Patrol',
          message: 'Immediate Backup Requested',
        }),
      });
      playPoliceAlertSound();
      showToast(res.message || 'SOS Emergency Alert sent!');
    } catch (err) {
      showToast(err.message, true);
    }
  };
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => sendSos(pos.coords.latitude, pos.coords.longitude),
      () => sendSos(null, null),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 }
    );
  } else {
    sendSos(null, null);
  }
});

// Check-In via Beat QR (Live Camera Scanner + Manual Fallback)
let beatQrStream = null;
let beatQrScanRaf = null;

function stopBeatQrScanner() {
  if (beatQrScanRaf) {
    cancelAnimationFrame(beatQrScanRaf);
    beatQrScanRaf = null;
  }
  if (beatQrStream) {
    beatQrStream.getTracks().forEach((t) => t.stop());
    beatQrStream = null;
  }
  const video = document.getElementById('beatQrVideo');
  if (video) video.srcObject = null;
}

async function startBeatQrScanner() {
  stopBeatQrScanner();
  const video = document.getElementById('beatQrVideo');
  const canvas = document.getElementById('beatQrCanvas');
  const statusEl = document.getElementById('beatQrScanStatus');
  const inputEl = document.getElementById('scanBeatQrInput');
  if (!video || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    if (statusEl) statusEl.textContent = 'Camera unavailable in this browser. Enter Beat QR Code manually below.';
    return;
  }
  try {
    if (statusEl) statusEl.textContent = 'Starting rear camera...';
    beatQrStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    });
    video.srcObject = beatQrStream;
    await video.play();
    if (statusEl) statusEl.textContent = 'Point camera at Beat Checkpoint QR...';

    const detector =
      'BarcodeDetector' in window ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null;
    const ctx = canvas ? canvas.getContext('2d', { willReadFrequently: true }) : null;
    let scanning = true;

    const handleDetected = (rawValue) => {
      if (!rawValue || !scanning) return;
      scanning = false;
      const cleaned = String(rawValue).trim();
      if (inputEl) inputEl.value = cleaned;
      if (statusEl) statusEl.textContent = `Scanned: ${cleaned} — Verifying...`;
      stopBeatQrScanner();
      document.getElementById('scanBeatQrForm')?.requestSubmit();
    };

    const tick = async () => {
      if (!beatQrStream || !scanning) return;
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        if (detector) {
          try {
            const codes = await detector.detect(video);
            if (codes && codes.length > 0 && codes[0].rawValue) {
              return handleDetected(codes[0].rawValue);
            }
          } catch {}
        }
        if (typeof window.jsQR === 'function' && canvas && ctx && video.videoWidth > 0) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = window.jsQR(imgData.data, imgData.width, imgData.height, {
            inversionAttempts: 'dontInvert',
          });
          if (code && code.data) {
            return handleDetected(code.data);
          }
        }
      }
      beatQrScanRaf = requestAnimationFrame(tick);
    };
    beatQrScanRaf = requestAnimationFrame(tick);
  } catch (err) {
    if (statusEl) {
      statusEl.textContent = 'Camera permission denied or unavailable. Enter Beat QR Code manually below.';
    }
  }
}

document.getElementById('pcQrCheckInBtn')?.addEventListener('click', () => {
  const input = document.getElementById('scanBeatQrInput');
  if (input) input.value = '';
  document.getElementById('scanBeatQrModal')?.classList.remove('hidden');
  startBeatQrScanner();
});

document.getElementById('beatQrToggleCamBtn')?.addEventListener('click', () => {
  startBeatQrScanner();
});

document.querySelectorAll('[data-close="scanBeatQrModal"]').forEach((btn) => {
  btn.addEventListener('click', stopBeatQrScanner);
});

document.getElementById('scanBeatQrForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  stopBeatQrScanner();
  const qrVal = document.getElementById('scanBeatQrInput')?.value.trim();
  if (!qrVal) return;
  const active = state.myPortalData?.myDuties[0];
  const submitQr = async (lat = null, lng = null) => {
    try {
      const res = await apiFetch('/api/operations/check-in', {
        method: 'POST',
        body: JSON.stringify({
          shift: active ? active.shift : 'DAY',
          location: active ? active.location : state.user?.station_name || 'Beat Checkpoint',
          lat,
          lng,
          beatQrCode: qrVal,
        }),
      });
      document.getElementById('scanBeatQrModal')?.classList.add('hidden');
      if (res.warningIssued) {
        showOfficerWarningGrace(res.warningMessage, res.graceSeconds || 120);
      } else {
        showToast('Beat QR Verified & Checked In!');
      }
      await loadMyPortal();
    } catch (err) {
      showToast(err.message, true);
    }
  };
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => submitQr(pos.coords.latitude, pos.coords.longitude),
      () => submitQr(null, null),
      { timeout: 4000 }
    );
  } else {
    submitQr(null, null);
  }
});

// Shift Handover & Beat Diary Form
document.getElementById('pcHandoverForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const noteEl = document.getElementById('pcHandoverNote');
  const note = noteEl?.value.trim();
  if (!note) return;
  const active = state.myPortalData?.myDuties[0];
  try {
    await apiFetch('/api/operations/handover', {
      method: 'POST',
      body: JSON.stringify({
        shift: active ? active.shift : 'DAY',
        location: active ? active.location : state.user?.station_name || 'Station Post',
        note,
      }),
    });
    if (noteEl) noteEl.value = '';
    showToast('Shift handover note saved.');
    await loadMyPortal();
  } catch (err) {
    showToast(err.message, true);
  }
});

// Geotagged Field Patrol Report Form
document.getElementById('pcPatrolReportForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const titleEl = document.getElementById('pcPatrolTitle');
  const notesEl = document.getElementById('pcPatrolNotes');
  const photoEl = document.getElementById('pcPatrolPhoto');
  const title = titleEl?.value.trim();
  const notes = notesEl?.value.trim();
  if (!title || !notes) return;

  const readPhoto = () =>
    new Promise((resolve) => {
      const file = photoEl?.files?.[0];
      if (!file) return resolve(null);
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });

  const photo_data = await readPhoto();
  const active = state.myPortalData?.myDuties[0];
  const submitReport = async (lat = null, lng = null) => {
    try {
      await apiFetch('/api/operations/patrol-report', {
        method: 'POST',
        body: JSON.stringify({
          title,
          notes,
          photo_data,
          lat,
          lng,
          location: active ? active.location : 'Patrol Beat',
        }),
      });
      if (titleEl) titleEl.value = '';
      if (notesEl) notesEl.value = '';
      if (photoEl) photoEl.value = '';
      showToast('Geotagged field patrol report submitted!');
      await loadMyPortal();
    } catch (err) {
      showToast(err.message, true);
    }
  };
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => submitReport(pos.coords.latitude, pos.coords.longitude),
      () => submitReport(null, null),
      { timeout: 4000 }
    );
  } else {
    submitReport(null, null);
  }
});

document.getElementById('myLeaveForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiFetch('/api/leaves', {
      method: 'POST',
      body: JSON.stringify({
        personnelId: state.user.id,
        leave_type: document.getElementById('myLeaveType').value,
        start_date: document.getElementById('myLeaveStart').value,
        end_date: document.getElementById('myLeaveEnd').value,
        reason: document.getElementById('myLeaveReason').value.trim(),
      }),
    });
    document.getElementById('myLeaveReason').value = '';
    showToast('Leave request submitted.');
    await loadMyPortal();
  } catch (err) {
    showToast(err.message, true);
  }
});

// ---------------- 5. GEOGRAPHICAL BEAT ASSIGNMENT (GIS) ----------------
state.geoMap = null;
state.geoLayerGroup = null;
state.geoData = null;

function canManageGeo(role) {
  return ['HRMS', 'SP', 'CPI', 'CSI'].includes(role);
}

async function loadGeoPortal() {
  try {
    const dateVal = document.getElementById('geoFilterDate').value || formatDate(new Date());
    if (!document.getElementById('geoFilterDate').value) {
      document.getElementById('geoFilterDate').value = dateVal;
    }

    const showHist = document.getElementById('geoShowHistory')?.checked ? 'true' : 'false';
    const data = await apiFetch(`/api/geo/overview?date=${dateVal}&history=${showHist}`);
    state.geoData = data;

    const isAdmin = canManageGeo(state.user?.role);
    document.getElementById('openCreateBeatBtn').classList.toggle('hidden', !isAdmin);
    document.getElementById('openGeoAssignBtn').classList.toggle('hidden', !isAdmin);
    document.getElementById('publishGeoAllBtn').classList.toggle('hidden', !isAdmin);
    document.getElementById('geoBeatsTableCard').classList.toggle('hidden', ['PC', 'WPC'].includes(state.user?.role));

    // Coverage Overview
    document.getElementById('geoTotalBeats').textContent = data.coverage.total_beats;
    document.getElementById('geoAssignedBeats').textContent = data.coverage.assigned_beats;
    document.getElementById('geoUnassignedBeats').textContent = data.coverage.unassigned_beats;
    document.getElementById('geoPersonnelAssigned').textContent = data.coverage.personnel_assigned;
    document.getElementById('geoDayCoverage').textContent = data.coverage.day_coverage;
    document.getElementById('geoNightCoverage').textContent = data.coverage.night_coverage;

    // Populate Beat filter
    const beatSel = document.getElementById('geoFilterBeat');
    const prevBeat = beatSel.value;
    beatSel.innerHTML =
      '<option value="">All Beats</option>' +
      data.beats.map((b) => `<option value="${b._id}">${b.beat_code} — ${b.beat_name}</option>`).join('');
    beatSel.value = prevBeat;

    applyGeoFiltersAndRender();
    loadSupervisorPatrolFeed();
  } catch (err) {
    showToast(err.message, true);
  }
}

async function loadSupervisorPatrolFeed() {
  const feed = document.getElementById('supervisorPatrolFeed');
  if (!feed) return;
  try {
    const data = await apiFetch('/api/operations/patrol-reports');
    const list = data.reports || [];
    feed.innerHTML = list.length
      ? list
          .map((r) => {
            const c = r.changes || {};
            const gps = c.lat && c.lng ? `${Number(c.lat).toFixed(4)}, ${Number(c.lng).toFixed(4)}` : 'GPS N/A';
            const imgHtml = c.photo_data
              ? `<img src="${c.photo_data}" alt="Patrol photo" style="width:100%;max-height:150px;object-fit:cover;border-radius:6px;margin-top:8px;" />`
              : '';
            return `<div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc;">
              <div style="display:flex;justify-content:space-between;gap:6px;font-size:12px;color:#475569;">
                <strong>${r.actor_id} (${c.officer_name || ''})</strong>
                <span>${new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <div style="font-weight:700;color:#002b5c;margin-top:4px;">${c.title || 'Patrol Report'}</div>
              <div style="font-size:12.5px;color:#1e293b;margin-top:3px;">${c.notes || r.reason}</div>
              <div style="font-size:11px;color:#64748b;margin-top:4px;">Location: ${c.location || '-'} · ${gps}</div>
              ${imgHtml}
            </div>`;
          })
          .join('')
      : '<div class="empty-state">No field patrol reports submitted yet.</div>';
  } catch {}
}

document.getElementById('refreshPatrolFeedBtn')?.addEventListener('click', loadSupervisorPatrolFeed);

window.openBeatQrModal = (code, name) => {
  const titleEl = document.getElementById('beatQrTitle');
  const subEl = document.getElementById('beatQrSubtitle');
  const imgEl = document.getElementById('beatQrImg');
  const payload = `BEAT:${code}:${name}`;
  if (titleEl) titleEl.textContent = `Beat Checkpoint QR — ${code}`;
  if (subEl) subEl.textContent = `${name} · Scan with Field Officer App to verify check-in`;
  if (imgEl) {
    imgEl.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(payload)}`;
  }
  document.getElementById('beatQrModal')?.classList.remove('hidden');
};

function getFilteredGeoAssignments() {
  if (!state.geoData) return [];
  const searchLoc = document.getElementById('geoSearchLocationInput').value.trim().toLowerCase();
  const beatId = document.getElementById('geoFilterBeat').value;
  const officerQ = document.getElementById('geoFilterOfficer').value.trim().toLowerCase();
  const shift = document.getElementById('geoFilterShift').value;
  const dutyQ = document.getElementById('geoFilterDutyType').value.trim().toLowerCase();
  const filterDate = document.getElementById('geoFilterDate').value;

  return state.geoData.assignments.filter((a) => {
    if (
      searchLoc &&
      !a.specific_location.toLowerCase().includes(searchLoc) &&
      !(a.beat_id?.beat_name || '').toLowerCase().includes(searchLoc) &&
      !(a.beat_id?.beat_code || '').toLowerCase().includes(searchLoc)
    ) {
      return false;
    }
    if (beatId && a.beat_id?._id !== beatId) return false;
    if (
      officerQ &&
      !a.service_number.toLowerCase().includes(officerQ) &&
      !a.officer_label.toLowerCase().includes(officerQ)
    ) {
      return false;
    }
    if (shift && a.shift !== shift) return false;
    if (dutyQ && !a.duty_type.toLowerCase().includes(dutyQ)) return false;
    if (filterDate) {
      const s = formatDate(a.start_date);
      const e = formatDate(a.end_date);
      if (filterDate < s || filterDate > e) return false;
    }
    return true;
  });
}

function applyGeoFiltersAndRender() {
  if (!state.geoData) return;
  const filteredAssignments = getFilteredGeoAssignments();
  renderGeoMap(state.geoData, filteredAssignments);
  renderGeoTables(state.geoData, filteredAssignments);
}

function renderGeoMap(data, filteredAssignments) {
  if (typeof window.L === 'undefined') return;
  const container = document.getElementById('geoMapContainer');
  if (!container) return;

  if (!state.geoMap) {
    state.geoMap = createRestrictedMap('geoMapContainer', data.station.latitude, data.station.longitude, 14);
    state.geoLayerGroup = window.L.layerGroup().addTo(state.geoMap);

    // Click on map while Create Beat or Allocate Duty modal is open fills coordinates
    state.geoMap.on('click', (e) => {
      if (!document.getElementById('geoBeatModal').classList.contains('hidden')) {
        document.getElementById('beatLatInput').value = e.latlng.lat.toFixed(4);
        document.getElementById('beatLngInput').value = e.latlng.lng.toFixed(4);
      }
      if (!document.getElementById('geoAssignModal').classList.contains('hidden')) {
        document.getElementById('geoAssignLat').value = e.latlng.lat.toFixed(4);
        document.getElementById('geoAssignLng').value = e.latlng.lng.toFixed(4);
      }
    });
  }

  state.geoLayerGroup.clearLayers();

  // Police Station Marker
  const stMarker = window.L.circleMarker([data.station.latitude, data.station.longitude], {
    radius: 9,
    color: '#082C50',
    fillColor: '#082C50',
    fillOpacity: 1,
    weight: 2,
  }).bindPopup(`<strong>${data.station.station_name}</strong><br/>Code: ${data.station.station_code}`);
  state.geoLayerGroup.addLayer(stMarker);

  // Active SOS Emergency Markers (Last 2 Hours)
  (data.activeSosAlerts || []).forEach((sos) => {
    const c = sos.changes || {};
    if (c.lat && c.lng) {
      const sosMarker = window.L.circleMarker([Number(c.lat), Number(c.lng)], {
        radius: 11,
        color: '#991b1b',
        fillColor: '#ef4444',
        fillOpacity: 0.9,
        weight: 3,
      }).bindPopup(
        `<strong style="color:#dc2626;">SOS EMERGENCY: ${sos.actor_id}</strong><br/>${c.location || 'Field Location'}<br/>${c.message || 'Immediate Backup Needed'}<br/><small>${new Date(sos.createdAt).toLocaleTimeString()}</small>`
      );
      state.geoLayerGroup.addLayer(sosMarker);
    }
  });

  // Active Geotagged Patrol Report Markers (Last 2 Hours)
  (data.activePatrolReports || []).forEach((rep) => {
    const c = rep.changes || {};
    if (c.lat && c.lng) {
      const imgHtml = c.photo_data
        ? `<br/><img src="${c.photo_data}" alt="Patrol" style="width:140px;max-height:90px;object-fit:cover;border-radius:4px;margin-top:4px;" />`
        : '';
      const patMarker = window.L.circleMarker([Number(c.lat), Number(c.lng)], {
        radius: 9,
        color: '#b45309',
        fillColor: '#f59e0b',
        fillOpacity: 0.9,
        weight: 2,
      }).bindPopup(
        `<strong style="color:#b45309;">PATROL ALERT: ${rep.actor_id}</strong><br/><strong>${c.title || ''}</strong><br/>${c.notes || ''}<br/><small>${new Date(rep.createdAt).toLocaleTimeString()}</small>${imgHtml}`
      );
      state.geoLayerGroup.addLayer(patMarker);
    }
  });

  // Beat Polygons & Markers
  data.beats.forEach((b) => {
    const beatAssigns = filteredAssignments.filter((a) => a.beat_id?._id === b._id);
    const isAssigned = beatAssigns.length > 0;
    const color = b.status === 'INACTIVE' ? '#64748B' : isAssigned ? '#16A34A' : '#EA580C';

    const assignHtml = beatAssigns.length
      ? beatAssigns
          .map(
            (a) =>
              `<div style="margin-top:4px;"><strong>${a.service_number} (${a.officer_label})</strong> &middot; ${a.shift} &middot; ${a.duty_type}<br/><span style="color:#475569;">${a.specific_location}</span></div>`
          )
          .join('')
      : '<div style="margin-top:4px; color:#9A3412;">No personnel currently assigned</div>';

    const popupHtml = `
      <div style="font-size:12.5px; min-width:200px;">
        <strong>${b.beat_code}: ${b.beat_name}</strong><br/>
        <span style="color:#475569;">${b.duty_category} &middot; ${b.status}</span>
        ${assignHtml}
      </div>
    `;

    if (Array.isArray(b.boundary_coords) && b.boundary_coords.length >= 3) {
      const poly = window.L.polygon(b.boundary_coords, {
        color,
        fillColor: color,
        fillOpacity: 0.18,
        weight: 2,
      }).bindPopup(popupHtml);
      poly.bindTooltip(`${b.beat_code}`, { permanent: false, direction: 'center' });
      state.geoLayerGroup.addLayer(poly);
    }

    const marker = window.L.circleMarker([b.latitude, b.longitude], {
      radius: 6,
      color,
      fillColor: color,
      fillOpacity: 0.9,
      weight: 2,
    }).bindPopup(popupHtml);
    state.geoLayerGroup.addLayer(marker);
  });

  // Also plot custom-location assignments that aren't tied to a beat polygon
  filteredAssignments
    .filter((a) => !a.beat_id && a.latitude && a.longitude)
    .forEach((a) => {
      const m = window.L.circleMarker([a.latitude, a.longitude], {
        radius: 7,
        color: '#123F73',
        fillColor: '#E5B43C',
        fillOpacity: 0.95,
        weight: 2,
      }).bindPopup(
        `<strong>${a.service_number} (${a.designation})</strong><br/>${a.duty_type} (${a.shift})<br/>${a.specific_location}<br/>${a.start_time} - ${a.end_time}`
      );
      state.geoLayerGroup.addLayer(m);
    });

  setTimeout(() => {
    state.geoMap.invalidateSize();
  }, 150);
}

function renderGeoTables(data, filteredAssignments) {
  const isAdmin = canManageGeo(state.user?.role);

  const presenceBody = document.getElementById('geoRosterPresenceBody');
  const missingPill = document.getElementById('geoMissingCountPill');
  if (presenceBody) {
    const pres = data.rosterPresence || [];
    const missingCount = pres.filter((p) => p.presence_status !== 'AT_ASSIGNED_POST').length;
    if (missingPill) {
      missingPill.textContent = `${missingCount} Not At Assigned Place`;
      missingPill.className = `pill ${missingCount > 0 ? 'pill-red' : 'pill-green'}`;
    }
    presenceBody.innerHTML = pres.length
      ? pres
          .map((p) => {
            const stPill =
              p.presence_status === 'AT_ASSIGNED_POST'
                ? 'pill-green'
                : p.presence_status === 'OUTSIDE_ASSIGNED_PLACE'
                  ? 'pill-red'
                  : 'pill-amber';
            const stLabel =
              p.presence_status === 'AT_ASSIGNED_POST'
                ? 'At Assigned Place'
                : p.presence_status === 'OUTSIDE_ASSIGNED_PLACE'
                  ? `Outside Assigned Place (${p.distance_meters ?? '?'}m)`
                  : 'Not Checked In at Post';
            const escBtn =
              isAdmin && p.presence_status !== 'AT_ASSIGNED_POST'
                ? `<button type="button" class="btn btn-primary btn-xs" onclick="notifyMissingAtPost('${p.service_number}', '${(p.name || '').replace(/'/g, '')}', '${p.rank}', '${(p.duty_name || '').replace(/'/g, '')}', '${(p.assigned_place || '').replace(/'/g, '')}', '${p.presence_status}')">Notify Roster Head &amp; Superior</button>`
                : '<span style="font-size:11px; color:#16a34a;">Verified</span>';
            return `
              <tr>
                <td><strong>${p.service_number}</strong> (${p.name})</td>
                <td>${p.rank}</td>
                <td>${p.duty_name} (${p.shift})</td>
                <td>${p.assigned_place}</td>
                <td><span class="pill ${stPill}">${stLabel}</span></td>
                <td style="font-size:11.5px;">${p.escalation_chain}</td>
                <td>${escBtn}</td>
              </tr>
            `;
          })
          .join('')
      : '<tr><td colspan="7" class="empty-state">No duty assignments found for this date.</td></tr>';
  }

  document.getElementById('geoAssignmentsBody').innerHTML = filteredAssignments.length
    ? filteredAssignments
        .map((a) => {
          const actionBtn =
            isAdmin && a.status !== 'CANCELLED'
              ? `<div class="toolbar">
                   <button type="button" class="btn btn-secondary btn-xs" onclick="openEditGeoAssign('${a._id}')">Edit</button>
                   <button type="button" class="btn btn-secondary btn-xs" onclick="cancelGeoAssignment('${a._id}')">Cancel</button>
                 </div>`
              : '&mdash;';
          const beatText = a.beat_id ? `${a.beat_id.beat_code}: ` : '';
          return `
            <tr>
              <td>#${a.geo_assignment_id}</td>
              <td><strong>${a.service_number}</strong> (${a.officer_label})<br/><span class="pill pill-slate">${a.designation}</span></td>
              <td><strong>${a.duty_type}</strong>${a.instructions ? `<div style="font-size:11px; color:var(--text-muted);">${a.instructions}</div>` : ''}</td>
              <td>${beatText}${a.specific_location}</td>
              <td><span class="pill pill-slate">${a.shift}</span> ${a.start_time || '08:00'}&ndash;${a.end_time || '20:00'}</td>
              <td>${formatDate(a.start_date)} to ${formatDate(a.end_date)}</td>
              <td>${a.reporting_officer || '-'}</td>
              <td><span class="pill ${getPillClass(a.status)}">${a.status}</span></td>
              <td>${actionBtn}</td>
            </tr>
          `;
        })
        .join('')
    : '<tr><td colspan="9" class="empty-state">No geographical assignments match the current filters.</td></tr>';

  document.getElementById('geoBeatsBody').innerHTML = data.beats.length
    ? data.beats
        .map((b) => {
          const editBtn = isAdmin
            ? `<button type="button" class="btn btn-secondary btn-xs" onclick="openEditBeatModal('${b._id}')">Edit</button>`
            : '';
          const qrBtn = `<button type="button" class="btn btn-gold btn-xs" onclick="openBeatQrModal('${b.beat_code}', '${String(b.beat_name || '').replace(/'/g, '')}')">Beat QR</button>`;
          return `
            <tr>
              <td><strong>${b.beat_code}</strong></td>
              <td>${b.beat_name}</td>
              <td>${b.duty_category}</td>
              <td>${b.latitude.toFixed(4)}, ${b.longitude.toFixed(4)}</td>
              <td><span class="pill ${getPillClass(b.status)}">${b.status}</span></td>
              <td><div style="display:flex;gap:4px;flex-wrap:wrap;">${qrBtn}${editBtn}</div></td>
            </tr>
          `;
        })
        .join('')
    : '<tr><td colspan="6" class="empty-state">No geographical beats configured.</td></tr>';
}

['geoFilterBeat', 'geoFilterShift', 'geoFilterDate'].forEach((id) => {
  document.getElementById(id).addEventListener('change', applyGeoFiltersAndRender);
});
['geoSearchLocationInput', 'geoFilterOfficer', 'geoFilterDutyType'].forEach((id) => {
  document.getElementById(id).addEventListener('input', applyGeoFiltersAndRender);
});
document.getElementById('geoShowHistory').addEventListener('change', loadGeoPortal);

document.getElementById('publishGeoAllBtn').addEventListener('click', async () => {
  try {
    const res = await apiFetch('/api/geo/assignments/publish-all', { method: 'POST' });
    showToast(res.message);
    await loadGeoPortal();
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('openCreateBeatBtn').addEventListener('click', () => {
  document.getElementById('geoBeatModalTitle').textContent = 'Create Geographical Beat';
  document.getElementById('editBeatId').value = '';
  document.getElementById('beatCodeInput').value = '';
  document.getElementById('beatCodeInput').disabled = false;
  document.getElementById('beatNameInput').value = '';
  document.getElementById('beatDescInput').value = '';
  document.getElementById('beatCategoryInput').value = 'BEAT_PATROL';
  document.getElementById('beatLatInput').value = '13.9300';
  document.getElementById('beatLngInput').value = '75.5680';
  document.getElementById('beatStatusInput').value = 'ACTIVE';
  document.getElementById('geoBeatError').textContent = '';
  document.getElementById('geoBeatModal').classList.remove('hidden');
});

window.openEditBeatModal = (beatId) => {
  const b = state.geoData?.beats.find((x) => x._id === beatId);
  if (!b) return;
  document.getElementById('geoBeatModalTitle').textContent = `Edit ${b.beat_code}`;
  document.getElementById('editBeatId').value = b._id;
  document.getElementById('beatCodeInput').value = b.beat_code;
  document.getElementById('beatCodeInput').disabled = true;
  document.getElementById('beatNameInput').value = b.beat_name;
  document.getElementById('beatDescInput').value = b.area_description || '';
  document.getElementById('beatCategoryInput').value = b.duty_category;
  document.getElementById('beatLatInput').value = b.latitude;
  document.getElementById('beatLngInput').value = b.longitude;
  document.getElementById('beatStatusInput').value = b.status;
  document.getElementById('geoBeatError').textContent = '';
  document.getElementById('geoBeatModal').classList.remove('hidden');
};

document.getElementById('geoBeatForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errEl = document.getElementById('geoBeatError');
  errEl.textContent = '';
  const editId = document.getElementById('editBeatId').value;
  const payload = {
    beat_code: document.getElementById('beatCodeInput').value.trim(),
    beat_name: document.getElementById('beatNameInput').value.trim(),
    area_description: document.getElementById('beatDescInput').value.trim(),
    duty_category: document.getElementById('beatCategoryInput').value,
    latitude: Number(document.getElementById('beatLatInput').value),
    longitude: Number(document.getElementById('beatLngInput').value),
    status: document.getElementById('beatStatusInput').value,
  };
  try {
    if (editId) {
      await apiFetch(`/api/geo/beats/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
      showToast('Geographical beat updated.');
    } else {
      await apiFetch('/api/geo/beats', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Geographical beat created.');
    }
    document.getElementById('geoBeatModal').classList.add('hidden');
    await loadGeoPortal();
  } catch (err) {
    errEl.textContent = err.message;
  }
});

function populateGeoAssignDropdowns(selectedRank = '', selectedOfficerId = '') {
  if (!state.geoData) return;
  const filteredOfficers = state.geoData.eligiblePersonnel.filter(
    (p) => !selectedRank || p.designation === selectedRank
  );
  const officerSel = document.getElementById('geoAssignOfficer');
  officerSel.innerHTML = filteredOfficers.length
    ? filteredOfficers
        .map((p) => `<option value="${p._id}">${p.service_number} (${p.name}) — ${p.designation}</option>`)
        .join('')
    : '<option value="">No eligible available officers for this rank</option>';
  if (selectedOfficerId) officerSel.value = selectedOfficerId;
}

function initGeoAssignModalBase() {
  document.getElementById('geoAssignStation').innerHTML =
    `<option value="${state.geoData.station._id || ''}">${state.geoData.station.station_name} (${state.geoData.station.station_code})</option>`;

  document.getElementById('geoAssignBeat').innerHTML =
    '<option value="">Station / Custom Location</option>' +
    state.geoData.beats
      .filter((b) => b.status === 'ACTIVE')
      .map((b) => `<option value="${b._id}">${b.beat_code} — ${b.beat_name}</option>`)
      .join('');

  const extraDuties = [
    'Station Supervision',
    'Administrative Supervision',
    'Investigation Supervision',
    'Supervisory Duty',
    'Station Operations',
    'Traffic Duty',
    'Public Assistance',
  ];
  const roleNames = Array.from(
    new Set([...(state.geoData.dutyRoles || []).map((r) => r.duty_name), ...extraDuties])
  );
  document.getElementById('geoAssignDutyTypeSelect').innerHTML = roleNames
    .map((n) => `<option value="${n}">${n}</option>`)
    .join('');

  document.getElementById('geoAssignReporting').innerHTML = (state.geoData.reportingOfficers || [])
    .map((o) => `<option value="${o.service_number} (${o.name})">${o.service_number} (${o.name}) — ${o.rank}</option>`)
    .join('');
}

document.getElementById('geoAssignRank').addEventListener('change', (e) => {
  populateGeoAssignDropdowns(e.target.value);
});

document.getElementById('geoAssignBeat').addEventListener('change', (e) => {
  const b = state.geoData?.beats.find((x) => x._id === e.target.value);
  if (b) {
    document.getElementById('geoAssignLocation').value = b.beat_name;
    document.getElementById('geoAssignLat').value = b.latitude;
    document.getElementById('geoAssignLng').value = b.longitude;
  } else if (state.geoData?.station) {
    document.getElementById('geoAssignLocation').value = state.geoData.station.station_name;
    document.getElementById('geoAssignLat').value = state.geoData.station.latitude;
    document.getElementById('geoAssignLng').value = state.geoData.station.longitude;
  }
});

document.getElementById('openGeoAssignBtn').addEventListener('click', () => {
  if (!state.geoData) return;
  initGeoAssignModalBase();
  document.getElementById('geoAssignModalTitle').textContent = 'Allocate Geographical Duty';
  document.getElementById('editGeoAssignId').value = '';
  document.getElementById('geoAssignRank').value = '';
  populateGeoAssignDropdowns('');
  const todayStr = formatDate(new Date());
  document.getElementById('geoAssignStart').value = todayStr;
  document.getElementById('geoAssignEnd').value = todayStr;
  document.getElementById('geoAssignStartTime').value = '08:00';
  document.getElementById('geoAssignEndTime').value = '20:00';
  document.getElementById('geoAssignLocation').value = state.geoData.station.station_name;
  document.getElementById('geoAssignLat').value = state.geoData.station.latitude;
  document.getElementById('geoAssignLng').value = state.geoData.station.longitude;
  document.getElementById('geoAssignInstructions').value = '';
  document.getElementById('geoAssignPublish').checked = true;
  document.getElementById('geoAssignError').textContent = '';
  document.getElementById('geoAssignModal').classList.remove('hidden');
});

window.openEditGeoAssign = (id) => {
  const a = state.geoData?.assignments.find((x) => x._id === id);
  if (!a) return;
  initGeoAssignModalBase();
  document.getElementById('geoAssignModalTitle').textContent = `Edit Assignment #${a.geo_assignment_id}`;
  document.getElementById('editGeoAssignId').value = a._id;
  document.getElementById('geoAssignRank').value = a.designation;
  populateGeoAssignDropdowns(a.designation, a.personnel_id?._id || a.personnel_id);
  document.getElementById('geoAssignBeat').value = a.beat_id?._id || '';
  document.getElementById('geoAssignLocation').value = a.specific_location;
  document.getElementById('geoAssignLat').value = a.latitude || state.geoData.station.latitude;
  document.getElementById('geoAssignLng').value = a.longitude || state.geoData.station.longitude;
  document.getElementById('geoAssignShift').value = a.shift;
  document.getElementById('geoAssignDutyTypeSelect').value = a.duty_type;
  document.getElementById('geoAssignStart').value = formatDate(a.start_date);
  document.getElementById('geoAssignEnd').value = formatDate(a.end_date);
  document.getElementById('geoAssignStartTime').value = a.start_time || '08:00';
  document.getElementById('geoAssignEndTime').value = a.end_time || '20:00';
  document.getElementById('geoAssignReporting').value = a.reporting_officer || '';
  document.getElementById('geoAssignInstructions').value = a.instructions || '';
  document.getElementById('geoAssignPublish').checked = Boolean(a.published);
  document.getElementById('geoAssignError').textContent = '';
  document.getElementById('geoAssignModal').classList.remove('hidden');
};

document.getElementById('geoAssignForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errEl = document.getElementById('geoAssignError');
  errEl.textContent = '';
  const editId = document.getElementById('editGeoAssignId').value;
  const payload = {
    stationId: document.getElementById('geoAssignStation').value || null,
    beatId: document.getElementById('geoAssignBeat').value || null,
    personnelId: document.getElementById('geoAssignOfficer').value,
    specific_location: document.getElementById('geoAssignLocation').value.trim(),
    latitude: Number(document.getElementById('geoAssignLat').value),
    longitude: Number(document.getElementById('geoAssignLng').value),
    shift: document.getElementById('geoAssignShift').value,
    duty_type: document.getElementById('geoAssignDutyTypeSelect').value,
    start_date: document.getElementById('geoAssignStart').value,
    end_date: document.getElementById('geoAssignEnd').value,
    start_time: document.getElementById('geoAssignStartTime').value,
    end_time: document.getElementById('geoAssignEndTime').value,
    reporting_officer: document.getElementById('geoAssignReporting').value,
    instructions: document.getElementById('geoAssignInstructions').value.trim(),
    published: document.getElementById('geoAssignPublish').checked,
  };
  try {
    if (editId) {
      await apiFetch(`/api/geo/assignments/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
      showToast('Geographical duty assignment updated.');
    } else {
      await apiFetch('/api/geo/assignments', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Geographical duty allocated.');
    }
    document.getElementById('geoAssignModal').classList.add('hidden');
    await loadGeoPortal();
  } catch (err) {
    errEl.textContent = err.message;
  }
});

window.notifyMissingAtPost = async (service_number, name, rank, duty_name, assigned_place, presence_status) => {
  try {
    const res = await apiFetch('/api/geo/notify-absent', {
      method: 'POST',
      body: JSON.stringify({ service_number, name, rank, duty_name, assigned_place, presence_status }),
    });
    showToast(res.message || 'Escalation alert sent.');
  } catch (err) {
    showToast(err.message, true);
  }
};

window.cancelGeoAssignment = async (id) => {
  try {
    await apiFetch(`/api/geo/assignments/${id}`, { method: 'DELETE' });
    showToast('Geographical assignment cancelled.');
    await loadGeoPortal();
  } catch (err) {
    showToast(err.message, true);
  }
};

// ---------------- PERSONNEL PROFILE MANAGEMENT ----------------
function profileVal(v, isDate = false) {
  if (v === null || v === undefined || String(v).trim() === '') {
    return '<span class="profile-not-provided">Information Not Provided</span>';
  }
  if (isDate) {
    const d = new Date(v);
    return Number.isNaN(d.getTime())
      ? '<span class="profile-not-provided">Information Not Provided</span>'
      : d.toISOString().slice(0, 10);
  }
  return String(v);
}

function renderProfileTags(arr, cls = 'profile-tag') {
  if (!Array.isArray(arr) || arr.length === 0) {
    return '<span class="profile-not-provided">Information Not Provided</span>';
  }
  return `<div class="profile-tag-list">${arr.map((t) => `<span class="${cls}">${t}</span>`).join('')}</div>`;
}

function renderProfileHtml(p, options = {}) {
  const { isOwn = false, canEdit = false } = options;
  const reportingStr = p.reporting_officer_name
    ? `${p.reporting_officer_name}${p.reporting_officer_service_number ? ` (${p.reporting_officer_service_number})` : ''}`
    : '';
  const intr = p.interests || {};
  const interestedIn =
    (intr.areas_of_interest && intr.areas_of_interest.length > 0)
      ? intr.areas_of_interest
      : (intr.hobbies || []);
  const dobText = p.date_of_birth
    ? `${formatDate(p.date_of_birth)}${p.age !== null && p.age !== undefined ? ` (${p.age} yrs)` : ''}`
    : '';
  const emText = p.emergency_contact || (
    p.emergency_contact_name && p.emergency_contact_number
      ? `${p.emergency_contact_name} (${p.emergency_contact_number})`
      : p.emergency_contact_number || p.emergency_contact_name || ''
  );

  return `
    <div class="profile-banner-card">
      <div class="profile-banner-left">
        ${renderAvatarHtml(p.profile_photo, p.name, 'profile-photo-lg')}
        <div class="profile-banner-meta">
          <h3>${p.name || 'Information Not Provided'}</h3>
          <div class="profile-banner-sub">
            <strong>${p.service_number}</strong> &middot;
            ${p.rank_name || p.rank || 'Information Not Provided'}
          </div>
          <div class="profile-banner-badges">
            <span class="pill ${getPillClass(p.employment_status)}">${p.employment_status || 'ACTIVE'}</span>
            <span class="pill pill-slate">${p.police_station || 'Information Not Provided'}</span>
          </div>
        </div>
      </div>
      <div class="toolbar">
        ${
          isOwn
            ? `<button type="button" class="btn btn-primary btn-sm" onclick="openEditMyProfileModal()">Edit Profile</button>
               <button type="button" class="btn btn-gold btn-sm" onclick="openChangePasswordModal()">Change Password</button>`
            : canEdit
              ? `<button type="button" class="btn btn-primary btn-sm" onclick="openEditPersonnel('${p._id}')">Edit Profile</button>`
              : ''
        }
      </div>
    </div>

    <div class="profile-sections-grid">
      <div class="profile-section-card">
        <div class="profile-section-title">Personal &amp; Contact Details</div>
        <div class="profile-kv-list">
          <div class="profile-kv-row"><span class="profile-kv-label">Name</span><span class="profile-kv-value">${profileVal(p.name)}</span></div>
          <div class="profile-kv-row"><span class="profile-kv-label">Date of Birth</span><span class="profile-kv-value">${dobText ? dobText : profileVal(null)}</span></div>
          <div class="profile-kv-row"><span class="profile-kv-label">Gender</span><span class="profile-kv-value">${profileVal(p.gender)}</span></div>
          <div class="profile-kv-row"><span class="profile-kv-label">Mobile</span><span class="profile-kv-value">${profileVal(p.mobile_number)}</span></div>
          <div class="profile-kv-row"><span class="profile-kv-label">Email</span><span class="profile-kv-value">${profileVal(p.email)}</span></div>
          <div class="profile-kv-row"><span class="profile-kv-label">Address</span><span class="profile-kv-value">${profileVal(p.residential_address)}</span></div>
          <div class="profile-kv-row"><span class="profile-kv-label">Emergency Contact</span><span class="profile-kv-value">${profileVal(emText)}</span></div>
        </div>
      </div>

      <div class="profile-section-card">
        <div class="profile-section-title">Position &amp; Interests</div>
        <div class="profile-kv-list">
          <div class="profile-kv-row"><span class="profile-kv-label">Service No.</span><span class="profile-kv-value">${profileVal(p.service_number)}</span></div>
          <div class="profile-kv-row"><span class="profile-kv-label">Position / Rank</span><span class="profile-kv-value">${profileVal(p.rank_name ? `${p.rank_name} (${p.rank})` : p.rank)}</span></div>
          <div class="profile-kv-row"><span class="profile-kv-label">Police Station</span><span class="profile-kv-value">${profileVal(p.police_station)}</span></div>
          <div class="profile-kv-row"><span class="profile-kv-label">Department</span><span class="profile-kv-value">${profileVal(p.department)}</span></div>
          <div class="profile-kv-row"><span class="profile-kv-label">Joining Date</span><span class="profile-kv-value">${profileVal(p.joining_date, true)}</span></div>
          <div class="profile-kv-row"><span class="profile-kv-label">Reporting Officer</span><span class="profile-kv-value">${profileVal(reportingStr)}</span></div>
          <div class="profile-kv-row"><span class="profile-kv-label">Interested In</span><span class="profile-kv-value">${renderProfileTags(interestedIn)}</span></div>
        </div>
      </div>
    </div>
  `;
}

async function loadMyProfile() {
  const container = document.getElementById('myProfileContent');
  try {
    const data = await apiFetch('/api/profile/me');
    const p = data.profile;
    state.myProfile = p;
    const canEdit = canCreateAccount(state.user?.role);
    container.innerHTML = renderProfileHtml(p, { isOwn: true, canEdit });
  } catch (err) {
    container.innerHTML = `<div class="card"><div class="error-msg">${err.message}</div></div>`;
  }
}

window.openOfficerProfileModal = async (id) => {
  try {
    const data = await apiFetch(`/api/profile/${id}`);
    const p = data.profile;
    document.getElementById('officerProfileModalTitle').textContent = `Personnel Profile — ${p.service_number} (${p.name})`;
    const canEdit = canCreateAccount(state.user?.role);
    document.getElementById('officerProfileModalBody').innerHTML = renderProfileHtml(p, { isOwn: false, canEdit });
    document.getElementById('officerProfileModal').classList.remove('hidden');
  } catch (err) {
    showToast(err.message, true);
  }
};

function setMyProfilePhotoPreview(photoData, label) {
  const preview = document.getElementById('myProfilePhotoPreview');
  document.getElementById('myProfilePhotoData').value = photoData || '';
  if (photoData) {
    preview.innerHTML = `<img src="${photoData}" alt="Preview" style="width:100%; height:100%; object-fit:cover;" />`;
  } else {
    const initials = String(label || 'KSP')
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] || '')
      .join('')
      .toUpperCase() || 'KSP';
    preview.textContent = initials;
  }
}

document.getElementById('myProfilePhotoFile')?.addEventListener('change', (e) => {
  const errEl = document.getElementById('editMyProfileError');
  errEl.textContent = '';
  const file = e.target.files?.[0];
  if (!file) return;
  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    errEl.textContent = 'Invalid file format. Please upload a JPG, JPEG, or PNG image.';
    e.target.value = '';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    errEl.textContent = 'File size exceeds 5 MB limit.';
    e.target.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 320;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const compressed = canvas.toDataURL(outMime, 0.85);
      setMyProfilePhotoPreview(compressed, document.getElementById('myProfName').value);
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

document.getElementById('clearMyProfilePhotoBtn')?.addEventListener('click', () => {
  document.getElementById('myProfilePhotoFile').value = '';
  setMyProfilePhotoPreview('', document.getElementById('myProfName').value);
});

window.openEditMyProfileModal = () => {
  const p = state.myProfile;
  if (!p) return;
  const intr = p.interests || {};
  document.getElementById('myProfName').value = p.name || '';
  document.getElementById('myProfDob').value = p.date_of_birth ? String(p.date_of_birth).slice(0, 10) : '';
  document.getElementById('myProfGender').value = p.gender || 'Male';
  document.getElementById('myProfMobile').value = p.mobile_number || '';
  document.getElementById('myProfEmail').value = p.email || '';
  document.getElementById('myProfAddress').value = p.residential_address || '';
  document.getElementById('myProfEmName').value = p.emergency_contact_name || '';
  document.getElementById('myProfEmNumber').value = p.emergency_contact_number || p.emergency_contact || '';
  document.getElementById('myProfInterests').value = (intr.areas_of_interest || []).join(', ');
  document.getElementById('myProfilePhotoFile').value = '';
  setMyProfilePhotoPreview(p.profile_photo || '', p.name);
  document.getElementById('editMyProfileError').textContent = '';
  document.getElementById('editMyProfileModal').classList.remove('hidden');
};

function splitCsvField(id) {
  return String(document.getElementById(id)?.value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

document.getElementById('editMyProfileForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const errEl = document.getElementById('editMyProfileError');
  errEl.textContent = '';

  const name = document.getElementById('myProfName').value.trim();
  const mobile = document.getElementById('myProfMobile').value.trim();
  const email = document.getElementById('myProfEmail').value.trim();

  if (!name) {
    errEl.textContent = 'Full Name is required.';
    return;
  }
  if (mobile && !/^[+\d\s()-]{7,20}$/.test(mobile)) {
    errEl.textContent = 'Please enter a valid mobile number.';
    return;
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errEl.textContent = 'Please enter a valid email address.';
    return;
  }

  const emName = document.getElementById('myProfEmName').value.trim();
  const emNum = document.getElementById('myProfEmNumber').value.trim();

  const payload = {
    name,
    date_of_birth: document.getElementById('myProfDob').value || null,
    gender: document.getElementById('myProfGender').value,
    profile_photo: document.getElementById('myProfilePhotoData').value || '',
    mobile_number: mobile,
    email,
    residential_address: document.getElementById('myProfAddress').value.trim(),
    emergency_contact_name: emName,
    emergency_contact_number: emNum,
    emergency_contact: emName && emNum ? `${emName} (${emNum})` : emNum || emName,
    interests: {
      areas_of_interest: splitCsvField('myProfInterests'),
    },
  };

  try {
    const data = await apiFetch('/api/profile/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    state.myProfile = data.profile;
    document.getElementById('editMyProfileModal').classList.add('hidden');
    showToast('Your profile changes have been saved.');
    await loadMyProfile();
    await refreshTopbarProfileAvatar();
  } catch (err) {
    errEl.textContent = err.message;
  }
});

// ---------------- TRANSFER & POSTING MANAGEMENT ----------------
let _transferStationsCache = [];

function getTransferStatusPill(status) {
  if (['COMPLETED', 'APPROVED', 'JOINED'].includes(status)) return 'pill-green';
  if (['REJECTED'].includes(status)) return 'pill-red';
  if (['SUBMITTED', 'UNDER_REVIEW', 'RELIEVED', 'AWAITING_JOINING'].includes(status)) return 'pill-amber';
  return 'pill-slate';
}

async function loadTransfersAdmin() {
  const params = new URLSearchParams();
  const d = document.getElementById('trfDistrictFilter')?.value.trim();
  const sd = document.getElementById('trfSubdivFilter')?.value.trim();
  const c = document.getElementById('trfCircleFilter')?.value.trim();
  const st = document.getElementById('trfStationFilter')?.value.trim();
  const rk = document.getElementById('trfRankFilter')?.value;
  const status = document.getElementById('trfStatusFilter')?.value;
  if (d) params.set('district', d);
  if (sd) params.set('subdivision', sd);
  if (c) params.set('circle', c);
  if (st) params.set('station', st);
  if (rk) params.set('rank', rk);
  if (status) params.set('status', status);

  const isHrmsOrSp = ['HRMS', 'SP'].includes(state.user?.role);
  document.getElementById('openCreateTransferBtn')?.classList.toggle('hidden', !isHrmsOrSp);

  try {
    if (state.personnel.length === 0) {
      const pData = await apiFetch('/api/personnel');
      state.personnel = pData.personnel;
    }
    const data = await apiFetch(`/api/transfers/dashboard?${params.toString()}`);
    _transferStationsCache = data.stations || [];

    const s = data.summary || {};
    document.getElementById('trfTotalPersonnel').textContent = s.totalPersonnel ?? 0;
    document.getElementById('trfPending').textContent = s.pendingTransferRequests ?? 0;
    document.getElementById('trfApproved').textContent = s.approvedTransfers ?? 0;
    document.getElementById('trfCompleted').textContent = s.recentlyTransferred ?? 0;
    document.getElementById('trfPendingJoining').textContent = s.pendingJoiningReports ?? 0;

    const canApprove = ['HRMS', 'SP', 'CPI'].includes(state.user?.role);
    const transfers = data.transfers || [];
    document.getElementById('transferOrdersBody').innerHTML = transfers.length
      ? transfers
          .map((t) => {
            const btns = [];
            if (t.status === 'DRAFT') btns.push(`<button class="btn btn-secondary btn-xs" onclick="trfAction('${t._id}', 'submit')">Submit</button>`);
            if (t.status === 'SUBMITTED') btns.push(`<button class="btn btn-secondary btn-xs" onclick="trfAction('${t._id}', 'review')">Review</button>`);
            if (['SUBMITTED', 'UNDER_REVIEW', 'DRAFT'].includes(t.status) && canApprove) {
              btns.push(`<button class="btn btn-primary btn-xs" onclick="trfAction('${t._id}', 'approve')">Approve</button>`);
              btns.push(`<button class="btn btn-secondary btn-xs" onclick="trfAction('${t._id}', 'reject')">Reject</button>`);
            }
            if (t.status === 'APPROVED') btns.push(`<button class="btn btn-gold btn-xs" onclick="trfAction('${t._id}', 'relieve')">Relieve</button>`);
            if (['RELIEVED', 'AWAITING_JOINING'].includes(t.status)) btns.push(`<button class="btn btn-secondary btn-xs" onclick="trfAction('${t._id}', 'joining-report')">Submit Joining</button>`);
            if (t.status === 'JOINED' && isHrmsOrSp) btns.push(`<button class="btn btn-primary btn-xs" onclick="trfAction('${t._id}', 'confirm-joining')">Confirm Joining</button>`);
            btns.push(`<button class="btn btn-secondary btn-xs" onclick="openTransferDocModal('${t._id}')">Order Doc</button>`);

            return `
              <tr>
                <td><strong>${t.transfer_order_number}</strong></td>
                <td><strong>${t.service_number}</strong> (${t.officer_name})</td>
                <td>${t.rank}</td>
                <td>${t.transfer_type}</td>
                <td>${t.current_station}</td>
                <td>${t.new_station}</td>
                <td>${formatDate(t.effective_date)}</td>
                <td><span class="pill ${getTransferStatusPill(t.status)}">${t.status}</span></td>
                <td class="no-print"><div class="toolbar">${btns.join('')}</div></td>
              </tr>
            `;
          })
          .join('')
      : '<tr><td colspan="9" class="empty-state">No transfer orders found.</td></tr>';

    const hist = data.postingHistories || [];
    document.getElementById('postingHistoryLedgerBody').innerHTML = hist.length
      ? hist
          .map(
            (h) => `
          <tr>
            <td><strong>${h.transfer_order_reference}</strong></td>
            <td>${h.service_number}</td>
            <td>${h.officer_name} (${h.rank})</td>
            <td>${h.previous_station}</td>
            <td>${h.new_station}</td>
            <td>${h.relieving_date ? formatDate(h.relieving_date) : '-'}</td>
            <td>${formatDate(h.joining_date)}</td>
          </tr>
        `
          )
          .join('')
      : '<tr><td colspan="7" class="empty-state">No permanent posting history entries yet.</td></tr>';
  } catch (err) {
    showToast(err.message, true);
  }
}

['trfDistrictFilter', 'trfSubdivFilter', 'trfCircleFilter', 'trfStationFilter'].forEach((id) => {
  document.getElementById(id)?.addEventListener('input', loadTransfersAdmin);
});
['trfRankFilter', 'trfStatusFilter'].forEach((id) => {
  document.getElementById(id)?.addEventListener('change', loadTransfersAdmin);
});

document.getElementById('openCreateTransferBtn')?.addEventListener('click', () => {
  const pSel = document.getElementById('trfPersonnelSelect');
  pSel.innerHTML = state.personnel
    .map((p) => `<option value="${p._id}">${p.service_number} (${p.name}) &mdash; ${p.rank}</option>`)
    .join('');

  const sSel = document.getElementById('trfNewStation');
  sSel.innerHTML = _transferStationsCache
    .map((s) => `<option value="${s.name}">${s.name} (${s.stationCode})</option>`)
    .join('');

  const updateCur = () => {
    const p = state.personnel.find((x) => x._id === pSel.value);
    document.getElementById('trfCurrentInfo').value = p
      ? `${p.police_station || p.station_name} | ${p.rank}`
      : '';
  };
  pSel.onchange = updateCur;
  updateCur();

  document.getElementById('trfOrderDate').value = formatDate(new Date());
  document.getElementById('trfEffectiveDate').value = formatDate(new Date());
  document.getElementById('trfOrderNo').value = '';
  document.getElementById('trfRemarks').value = '';
  document.getElementById('createTransferError').textContent = '';
  document.getElementById('createTransferModal').classList.remove('hidden');
});

document.getElementById('createTransferForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const errEl = document.getElementById('createTransferError');
  errEl.textContent = '';
  try {
    const res = await apiFetch('/api/transfers', {
      method: 'POST',
      body: JSON.stringify({
        personnelId: document.getElementById('trfPersonnelSelect').value,
        new_district: document.getElementById('trfNewDistrict').value.trim(),
        new_subdivision: document.getElementById('trfNewSubdivision').value.trim(),
        new_circle: document.getElementById('trfNewCircle').value.trim(),
        new_station: document.getElementById('trfNewStation').value,
        new_special_unit: document.getElementById('trfNewSpecialUnit').value.trim(),
        new_reporting_officer: document.getElementById('trfNewRepOfficer').value.trim(),
        new_reporting_officer_svc: document.getElementById('trfNewRepSvc').value.trim(),
        transfer_type: document.getElementById('trfType').value,
        transfer_order_number: document.getElementById('trfOrderNo').value.trim(),
        order_date: document.getElementById('trfOrderDate').value,
        effective_date: document.getElementById('trfEffectiveDate').value,
        relieving_date: document.getElementById('trfRelievingDate').value || null,
        reporting_date: document.getElementById('trfReportingDate').value || null,
        remarks: document.getElementById('trfRemarks').value.trim(),
        submitImmediately: document.getElementById('trfSubmitNow').checked,
      }),
    });
    document.getElementById('createTransferModal').classList.add('hidden');
    showToast(res.message);
    await loadTransfersAdmin();
  } catch (err) {
    errEl.textContent = err.message;
  }
});

window.trfAction = async (id, action) => {
  try {
    const res = await apiFetch(`/api/transfers/${id}/${action}`, { method: 'POST', body: JSON.stringify({}) });
    showToast(res.message || 'Transfer updated.');
    if (!document.getElementById('tab-transfers-admin').classList.contains('hidden')) await loadTransfersAdmin();
    if (!document.getElementById('tab-my-transfers').classList.contains('hidden')) await loadMyTransfers();
  } catch (err) {
    showToast(err.message, true);
  }
};

async function loadMyTransfers() {
  try {
    const data = await apiFetch('/api/transfers/my');
    const cp = data.currentPosting;
    document.getElementById('myCurrentPostingCard').innerHTML = cp
      ? `
        <div class="card-header-row"><div class="card-title">Current Official Posting</div></div>
        <div class="form-grid-2" style="font-size:13px;">
          <div><strong>Officer:</strong> ${cp.service_number} (${cp.name})</div>
          <div><strong>Rank:</strong> ${cp.rank}</div>
          <div><strong>Police Station:</strong> ${cp.station}</div>
          <div><strong>District:</strong> ${cp.district}</div>
          <div><strong>Reporting Officer:</strong> ${cp.reporting_officer}</div>
          <div><strong>Joining Date:</strong> ${formatDate(cp.joining_date)}</div>
        </div>
      `
      : '<div class="empty-state">Posting details unavailable.</div>';

    const trfs = data.transfers || [];
    document.getElementById('myTransfersBody').innerHTML = trfs.length
      ? trfs
          .map(
            (t) => `
          <tr>
            <td><strong>${t.transfer_order_number}</strong></td>
            <td>${t.transfer_type}</td>
            <td>${t.current_station}</td>
            <td>${t.new_station}</td>
            <td>${t.relieving_date ? formatDate(t.relieving_date) : '-'}</td>
            <td>${t.reporting_date ? formatDate(t.reporting_date) : '-'}</td>
            <td><span class="pill ${getTransferStatusPill(t.status)}">${t.status}</span></td>
            <td>
              <div class="toolbar">
                ${['RELIEVED', 'AWAITING_JOINING'].includes(t.status) ? `<button type="button" class="btn btn-primary btn-xs" onclick="trfAction('${t._id}', 'joining-report')">Submit Joining Report</button>` : ''}
                <button type="button" class="btn btn-secondary btn-xs" onclick="openTransferDocModal('${t._id}')">Order Doc</button>
              </div>
            </td>
          </tr>
        `
          )
          .join('')
      : '<tr><td colspan="8" class="empty-state">No transfer orders on record.</td></tr>';

    const hist = data.postingHistory || [];
    document.getElementById('myPostingHistoryBody').innerHTML = hist.length
      ? hist
          .map(
            (h) => `
          <tr>
            <td><strong>${h.transfer_order_reference}</strong></td>
            <td>${h.previous_station}</td>
            <td>${h.previous_district}</td>
            <td>${h.new_station}</td>
            <td>${h.relieving_date ? formatDate(h.relieving_date) : '-'}</td>
            <td>${formatDate(h.joining_date)}</td>
            <td>${h.reporting_officer || '-'}</td>
          </tr>
        `
          )
          .join('')
      : '<tr><td colspan="7" class="empty-state">No previous transfer postings recorded.</td></tr>';
  } catch (err) {
    showToast(err.message, true);
  }
}

window.openTransferDocModal = async (id) => {
  try {
    const data = await apiFetch(`/api/transfers/${id}/document`);
    const t = data.transfer;
    document.getElementById('transferDocBody').innerHTML = `
      <div style="border:2px solid #0b2545; border-radius:6px; padding:20px; background:#fff;">
        <div style="text-align:center; border-bottom:2px solid #d4af37; padding-bottom:10px; margin-bottom:14px;">
          <div style="font-size:12px; font-weight:700; color:#475569;">GOVERNMENT OF KARNATAKA &middot; KARNATAKA STATE POLICE</div>
          <div style="font-size:17px; font-weight:700; color:#0b2545;">OFFICIAL TRANSFER &amp; POSTING ORDER</div>
          <div style="font-size:13px; color:#1e3a5f;">Order No: <strong>${t.transfer_order_number}</strong> &middot; Date: ${formatDate(t.order_date)}</div>
        </div>
        <div class="form-grid-2" style="font-size:13px; gap:10px;">
          <div><strong>Personnel:</strong> ${t.service_number} (${t.officer_name})</div>
          <div><strong>Rank:</strong> ${t.rank}</div>
          <div><strong>Transfer Type:</strong> ${t.transfer_type}</div>
          <div><strong>Status:</strong> ${t.status}</div>
          <div><strong>Current Station:</strong> ${t.current_station} (${t.current_district})</div>
          <div><strong>New Station:</strong> ${t.new_station} (${t.new_district})</div>
          <div><strong>Effective Date:</strong> ${formatDate(t.effective_date)}</div>
          <div><strong>New Reporting Officer:</strong> ${t.new_reporting_officer || '-'}</div>
          <div><strong>Relieving Date:</strong> ${t.relieving_date ? formatDate(t.relieving_date) : 'Pending'}</div>
          <div><strong>Reporting Date:</strong> ${t.reporting_date ? formatDate(t.reporting_date) : 'Pending'}</div>
        </div>
        <div style="margin-top:12px; font-size:12px; color:#475569;"><strong>Remarks:</strong> ${t.remarks || '-'}</div>
      </div>
    `;
    document.getElementById('transferDocModal').classList.remove('hidden');
  } catch (err) {
    showToast(err.message, true);
  }
};

// ---------------- SALARY & PAYROLL MANAGEMENT ----------------
let _salaryProfilesCache = [];

function fmtInr(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN');
}

function getPayStatusPill(status) {
  if (['PAID', 'APPROVED'].includes(status)) return 'pill-green';
  if (['REJECTED'].includes(status)) return 'pill-red';
  if (['UNDER_REVIEW', 'PENDING_APPROVAL'].includes(status)) return 'pill-amber';
  return 'pill-slate';
}

function canReviewPayrollRow(userRole, expectedRank) {
  const role = String(userRole || '').toUpperCase();
  if (expectedRank === 'HC') return role === 'HC';
  if (expectedRank === 'ASI') return role === 'ASI';
  if (expectedRank === 'SI') return role === 'SI';
  if (expectedRank === 'CPI') return ['CPI', 'CSI'].includes(role);
  if (expectedRank === 'HRMS') return ['HRMS', 'SP'].includes(role);
  return false;
}

async function loadPayrollAdmin() {
  const mSel = document.getElementById('payMonthSelect');
  const yInp = document.getElementById('payYearInput');
  const now = new Date();
  if (mSel && !mSel.dataset.init) {
    mSel.value = String(now.getMonth() + 1);
    mSel.dataset.init = '1';
  }
  if (yInp && !yInp.value) yInp.value = String(now.getFullYear());

  const month = mSel?.value || now.getMonth() + 1;
  const year = yInp?.value || now.getFullYear();
  const rank = document.getElementById('payRankFilter')?.value || '';
  const station = document.getElementById('payStationFilter')?.value.trim() || '';
  const isHrmsOrSp = ['HRMS', 'SP'].includes(state.user?.role);

  document.getElementById('payGenerateBtn')?.classList.toggle('hidden', !isHrmsOrSp);
  document.getElementById('paySubmitReviewBtn')?.classList.toggle('hidden', !isHrmsOrSp);

  const params = new URLSearchParams({ month, year });
  if (rank) params.set('rank', rank);
  if (station) params.set('station', station);

  try {
    const data = await apiFetch(`/api/payroll/dashboard?${params.toString()}`);
    const s = data.summary || {};
    document.getElementById('payTotalPersonnel').textContent = s.totalPersonnel ?? 0;
    document.getElementById('payTotalMonthly').textContent = fmtInr(s.totalMonthlyPayroll);
    document.getElementById('payProcessed').textContent = s.salaryProcessed ?? 0;
    document.getElementById('payPending').textContent = s.salaryPending ?? 0;
    document.getElementById('payTotalAllowances').textContent = fmtInr(s.totalAllowances);
    document.getElementById('payTotalDeductions').textContent = fmtInr(s.totalDeductions);

    _salaryProfilesCache = data.profiles || [];
    const payrolls = data.payrolls || [];

    document.getElementById('payrollRecordsBody').innerHTML = payrolls.length
      ? payrolls
          .map((r) => {
            const canRev = ['DRAFT', 'UNDER_REVIEW'].includes(r.status) && canReviewPayrollRow(state.user?.role, r.expected_reviewer_rank);
            const canAppr = isHrmsOrSp && ['DRAFT', 'UNDER_REVIEW', 'PENDING_APPROVAL'].includes(r.status);
            const canPay = isHrmsOrSp && r.status === 'APPROVED';
            return `
              <tr>
                <td><strong>${r.reference_number}</strong></td>
                <td>${r.service_number}</td>
                <td>${r.officer_name}</td>
                <td>${r.rank}</td>
                <td>${fmtInr(r.gross_salary)}</td>
                <td>${fmtInr(r.total_deductions)}</td>
                <td><strong>${fmtInr(r.net_salary)}</strong></td>
                <td>P:${r.present_days} / A:${r.absent_days} / L:${r.leave_days}</td>
                <td><span class="pill ${getPayStatusPill(r.status)}">${r.status}</span></td>
                <td class="no-print">
                  <div class="toolbar">
                    ${canRev ? `<button type="button" class="btn btn-secondary btn-xs" onclick="reviewPayrollItem('${r._id}')">Review</button>` : ''}
                    ${canAppr ? `<button type="button" class="btn btn-primary btn-xs" onclick="approvePayrollItem('${r._id}')">Approve</button>` : ''}
                    ${canPay ? `<button type="button" class="btn btn-gold btn-xs" onclick="markPayrollPaid('${r._id}')">Mark Paid</button>` : ''}
                    ${(isHrmsOrSp || canRev) && r.status !== 'PAID' && r.status !== 'REJECTED' ? `<button type="button" class="btn btn-secondary btn-xs" onclick="rejectPayrollItem('${r._id}')">Reject</button>` : ''}
                    <button type="button" class="btn btn-secondary btn-xs" onclick="openSalarySlipModal('${r._id}')">Slip</button>
                  </div>
                </td>
              </tr>
            `;
          })
          .join('')
      : '<tr><td colspan="10" class="empty-state">No payroll generated for this month yet. Click "Generate Monthly Payroll".</td></tr>';

    document.getElementById('salaryProfilesBody').innerHTML = _salaryProfilesCache.length
      ? _salaryProfilesCache
          .map(
            (p) => `
            <tr>
              <td><strong>${p.service_number}</strong></td>
              <td>${p.name}</td>
              <td>${p.rank}</td>
              <td>${p.account_number}</td>
              <td>${fmtInr(p.basic_pay)}</td>
              <td>${fmtInr(p.total_allowances)}</td>
              <td>${fmtInr(p.gross_salary)}</td>
              <td>${fmtInr(p.total_deductions)}</td>
              <td><strong>${fmtInr(p.net_salary)}</strong></td>
              <td class="no-print">
                ${isHrmsOrSp ? `<button type="button" class="btn btn-secondary btn-xs" onclick="openEditSalaryModal('${p.personnel_id}')">Edit / Increment</button>` : '<span style="font-size:11px; color:#64748b;">View Only</span>'}
              </td>
            </tr>
          `
          )
          .join('')
      : '<tr><td colspan="10" class="empty-state">No salary profiles found.</td></tr>';

    loadPayrollReport('monthly');
  } catch (err) {
    showToast(err.message, true);
  }
}

document.getElementById('payMonthSelect')?.addEventListener('change', loadPayrollAdmin);
document.getElementById('payYearInput')?.addEventListener('change', loadPayrollAdmin);
document.getElementById('payRankFilter')?.addEventListener('change', loadPayrollAdmin);
document.getElementById('payStationFilter')?.addEventListener('input', loadPayrollAdmin);

document.getElementById('payGenerateBtn')?.addEventListener('click', async () => {
  const month = Number(document.getElementById('payMonthSelect').value);
  const year = Number(document.getElementById('payYearInput').value);
  try {
    const res = await apiFetch('/api/payroll/generate', { method: 'POST', body: JSON.stringify({ month, year }) });
    showToast(res.message);
    await loadPayrollAdmin();
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('paySubmitReviewBtn')?.addEventListener('click', async () => {
  const month = Number(document.getElementById('payMonthSelect').value);
  const year = Number(document.getElementById('payYearInput').value);
  const periodKey = `${year}-${String(month).padStart(2, '0')}`;
  try {
    const res = await apiFetch('/api/payroll/submit-period', { method: 'POST', body: JSON.stringify({ periodKey }) });
    showToast(res.message);
    await loadPayrollAdmin();
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('payPrintBtn')?.addEventListener('click', () => window.print());
document.getElementById('payExportCsvBtn')?.addEventListener('click', async () => {
  const month = document.getElementById('payMonthSelect').value;
  const year = document.getElementById('payYearInput').value;
  const res = await fetch(`/api/payroll/reports?type=monthly&month=${month}&year=${year}&format=csv`, {
    headers: { Authorization: `Bearer ${state.token}` },
  });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `police360-payroll-${year}-${month}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

window.reviewPayrollItem = async (id) => {
  try {
    await apiFetch(`/api/payroll/${id}/review`, { method: 'POST', body: JSON.stringify({}) });
    showToast('Payroll reviewed and forwarded.');
    await loadPayrollAdmin();
  } catch (err) {
    showToast(err.message, true);
  }
};

window.approvePayrollItem = async (id) => {
  try {
    await apiFetch(`/api/payroll/${id}/approve`, { method: 'POST', body: JSON.stringify({}) });
    showToast('Payroll approved.');
    await loadPayrollAdmin();
  } catch (err) {
    showToast(err.message, true);
  }
};

window.rejectPayrollItem = async (id) => {
  const reason = prompt('Enter reason for returning/rejecting this payroll:') || 'Returned for correction';
  try {
    await apiFetch(`/api/payroll/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) });
    showToast('Payroll rejected.');
    await loadPayrollAdmin();
  } catch (err) {
    showToast(err.message, true);
  }
};

window.markPayrollPaid = async (id) => {
  const ref = prompt('Enter Bank / Treasury Payment Reference (optional):') || '';
  try {
    await apiFetch(`/api/payroll/${id}/pay`, { method: 'POST', body: JSON.stringify({ payment_reference: ref }) });
    showToast('Payroll marked as PAID.');
    await loadPayrollAdmin();
  } catch (err) {
    showToast(err.message, true);
  }
};

function recalcSalaryModalTotals() {
  const val = (id) => Number(document.getElementById(id)?.value || 0);
  const basic = val('salBasic');
  const allow = val('salDa') + val('salHra') + val('salTa') + val('salMed') + val('salNight') + val('salSpecial') + val('salOtherAllow');
  const ded = val('salPf') + val('salPt') + val('salIt') + val('salOtherDed');
  const gross = basic + allow;
  const net = Math.max(0, gross - ded);
  document.getElementById('salCalcGross').textContent = fmtInr(gross);
  document.getElementById('salCalcDed').textContent = fmtInr(ded);
  document.getElementById('salCalcNet').textContent = fmtInr(net);
}

document.querySelectorAll('.sal-calc').forEach((el) => el.addEventListener('input', recalcSalaryModalTotals));

window.openEditSalaryModal = (personnelId) => {
  const p = _salaryProfilesCache.find((x) => x.personnel_id === personnelId);
  if (!p) return;
  document.getElementById('editSalPersonnelId').value = p.personnel_id;
  document.getElementById('editSalaryModalTitle').textContent = `Edit Salary Structure — ${p.service_number} (${p.name})`;
  document.getElementById('salEffectiveDate').value = formatDate(new Date());
  document.getElementById('salBankName').value = p.bank_name || '';
  document.getElementById('salAccountNo').value = p.account_number || '';
  document.getElementById('salIfsc').value = p.ifsc_code || '';
  document.getElementById('salBranch').value = p.branch_name || '';
  document.getElementById('salBasic').value = p.basic_pay || 0;
  document.getElementById('salDa').value = p.da || 0;
  document.getElementById('salHra').value = p.hra || 0;
  document.getElementById('salTa').value = p.travel_allowance || 0;
  document.getElementById('salMed').value = p.medical_allowance || 0;
  document.getElementById('salNight').value = p.night_duty_allowance || 0;
  document.getElementById('salSpecial').value = p.special_duty_allowance || 0;
  document.getElementById('salOtherAllow').value = p.other_allowances || 0;
  document.getElementById('salPf').value = p.pf_nps || 0;
  document.getElementById('salPt').value = p.professional_tax || 0;
  document.getElementById('salIt').value = p.income_tax || 0;
  document.getElementById('salOtherDed').value = p.other_deductions || 0;
  document.getElementById('salRemarks').value = '';
  document.getElementById('editSalaryError').textContent = '';
  recalcSalaryModalTotals();
  document.getElementById('editSalaryModal').classList.remove('hidden');
};

document.getElementById('editSalaryForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const errEl = document.getElementById('editSalaryError');
  errEl.textContent = '';
  const pid = document.getElementById('editSalPersonnelId').value;
  try {
    await apiFetch(`/api/payroll/profiles/${pid}`, {
      method: 'PUT',
      body: JSON.stringify({
        revision_type: document.getElementById('salRevisionType').value,
        effective_date: document.getElementById('salEffectiveDate').value,
        bank_name: document.getElementById('salBankName').value,
        account_number: document.getElementById('salAccountNo').value,
        ifsc_code: document.getElementById('salIfsc').value,
        branch_name: document.getElementById('salBranch').value,
        basic_pay: Number(document.getElementById('salBasic').value),
        da: Number(document.getElementById('salDa').value),
        hra: Number(document.getElementById('salHra').value),
        travel_allowance: Number(document.getElementById('salTa').value),
        medical_allowance: Number(document.getElementById('salMed').value),
        night_duty_allowance: Number(document.getElementById('salNight').value),
        special_duty_allowance: Number(document.getElementById('salSpecial').value),
        other_allowances: Number(document.getElementById('salOtherAllow').value),
        pf_nps: Number(document.getElementById('salPf').value),
        professional_tax: Number(document.getElementById('salPt').value),
        income_tax: Number(document.getElementById('salIt').value),
        other_deductions: Number(document.getElementById('salOtherDed').value),
        remarks: document.getElementById('salRemarks').value.trim(),
      }),
    });
    document.getElementById('editSalaryModal').classList.add('hidden');
    showToast('Salary profile updated & recalculated.');
    await loadPayrollAdmin();
  } catch (err) {
    errEl.textContent = err.message;
  }
});

async function loadPayrollReport(type) {
  const container = document.getElementById('payrollReportBody');
  if (!container) return;
  const month = document.getElementById('payMonthSelect')?.value || new Date().getMonth() + 1;
  const year = document.getElementById('payYearInput')?.value || new Date().getFullYear();
  try {
    const data = await apiFetch(`/api/payroll/reports?type=${type}&month=${month}&year=${year}`);
    if (type === 'rank') {
      container.innerHTML = `
        <table class="tabular">
          <thead><tr><th>Rank</th><th>Officers</th><th>Gross Salary</th><th>Allowances</th><th>Deductions</th><th>Net Salary</th></tr></thead>
          <tbody>${(data.rankSummary || []).map((r) => `<tr><td><strong>${r.rank}</strong></td><td>${r.count}</td><td>${fmtInr(r.gross)}</td><td>${fmtInr(r.allowances)}</td><td>${fmtInr(r.deductions)}</td><td><strong>${fmtInr(r.net)}</strong></td></tr>`).join('') || '<tr><td colspan="6" class="empty-state">No data</td></tr>'}</tbody>
        </table>`;
    } else {
      container.innerHTML = `
        <table class="tabular">
          <thead><tr><th>Ref No.</th><th>Period</th><th>Service No.</th><th>Name</th><th>Rank</th><th>Gross</th><th>Allowances</th><th>Deductions</th><th>Net</th><th>Status</th></tr></thead>
          <tbody>${(data.records || []).map((r) => `<tr><td>${r.reference_number}</td><td>${r.period_key}</td><td><strong>${r.service_number}</strong></td><td>${r.officer_name}</td><td>${r.rank}</td><td>${fmtInr(r.gross_salary)}</td><td>${fmtInr(r.total_allowances)}</td><td>${fmtInr(r.total_deductions)}</td><td><strong>${fmtInr(r.net_salary)}</strong></td><td><span class="pill ${getPayStatusPill(r.status)}">${r.status}</span></td></tr>`).join('') || '<tr><td colspan="10" class="empty-state">No records for this report</td></tr>'}</tbody>
        </table>`;
    }
  } catch (err) {
    container.innerHTML = `<div class="error-msg">${err.message}</div>`;
  }
}

document.querySelectorAll('.pay-rep-btn').forEach((btn) => {
  btn.addEventListener('click', () => loadPayrollReport(btn.getAttribute('data-rep')));
});

async function loadMySalary() {
  try {
    const data = await apiFetch('/api/payroll/my-salary');
    const p = data.profile;
    const latest = data.latestPayroll;
    document.getElementById('mySalNet').textContent = fmtInr(latest ? latest.net_salary : p?.net_salary);
    document.getElementById('mySalBasic').textContent = fmtInr(latest ? latest.basic_pay : p?.basic_pay);
    document.getElementById('mySalAllowances').textContent = fmtInr(latest ? latest.total_allowances : p?.total_allowances);
    document.getElementById('mySalDeductions').textContent = fmtInr(latest ? latest.total_deductions : p?.total_deductions);
    document.getElementById('mySalStatus').textContent = latest ? latest.status : 'PROFILE READY';
    document.getElementById('mySalLastPaid').textContent = data.lastPaymentDate ? formatDate(data.lastPaymentDate) : 'Not Paid Yet';
    document.getElementById('mySalBankInfo').textContent = p ? `Bank: ${p.bank_name} (${p.account_number})` : '';

    const hist = data.payrollHistory || [];
    document.getElementById('mySalaryHistoryBody').innerHTML = hist.length
      ? hist
          .map(
            (r) => `
          <tr>
            <td><strong>${r.reference_number}</strong></td>
            <td>${r.period_key}</td>
            <td>${fmtInr(r.basic_pay)}</td>
            <td>${fmtInr(r.total_allowances)}</td>
            <td>${fmtInr(r.gross_salary)}</td>
            <td>${fmtInr(r.total_deductions)}</td>
            <td><strong>${fmtInr(r.net_salary)}</strong></td>
            <td><span class="pill ${getPayStatusPill(r.status)}">${r.status}</span></td>
            <td><button type="button" class="btn btn-primary btn-xs" onclick="openSalarySlipModal('${r._id}')">Download Slip</button></td>
          </tr>
        `
          )
          .join('')
      : '<tr><td colspan="9" class="empty-state">No monthly payroll statements generated yet.</td></tr>';
  } catch (err) {
    showToast(err.message, true);
  }
}

window.openSalarySlipModal = async (payrollId) => {
  try {
    const data = await apiFetch(`/api/payroll/slip/${payrollId}`);
    const s = data.slip;
    document.getElementById('salarySlipBody').innerHTML = `
      <div style="border:2px solid #0b2545; border-radius:6px; padding:20px; background:#fff;">
        <div style="text-align:center; border-bottom:2px solid #d4af37; padding-bottom:12px; margin-bottom:14px;">
          <div style="font-size:12px; font-weight:700; color:#475569; letter-spacing:0.06em;">GOVERNMENT OF KARNATAKA</div>
          <div style="font-size:18px; font-weight:700; color:#0b2545;">KARNATAKA STATE POLICE</div>
          <div style="font-size:13px; font-weight:600; color:#1e3a5f;">SHIVAMOGGA DISTRICT POLICE &mdash; SALARY STATEMENT (${s.period_key})</div>
        </div>
        <div class="form-grid-2" style="font-size:13px; margin-bottom:14px;">
          <div><strong>Employee Name:</strong> ${s.officer_name}</div>
          <div><strong>Service Number:</strong> ${s.service_number}</div>
          <div><strong>Designation / Rank:</strong> ${s.rank}</div>
          <div><strong>Police Station:</strong> ${s.station_name}</div>
          <div><strong>Payroll Reference:</strong> ${s.reference_number}</div>
          <div><strong>Payment Date:</strong> ${s.paid_at ? formatDate(s.paid_at) : s.status}</div>
          <div><strong>Bank Account:</strong> ${s.bank_name} (${s.masked_account})</div>
          <div><strong>Status:</strong> ${s.status}</div>
        </div>
        <div class="form-grid-2" style="gap:16px;">
          <table class="tabular">
            <thead><tr><th colspan="2">EARNINGS</th></tr></thead>
            <tbody>
              <tr><td>Basic Pay</td><td style="text-align:right;">${fmtInr(s.basic_pay)}</td></tr>
              <tr><td>Dearness Allowance (DA)</td><td style="text-align:right;">${fmtInr(s.da)}</td></tr>
              <tr><td>House Rent Allowance (HRA)</td><td style="text-align:right;">${fmtInr(s.hra)}</td></tr>
              <tr><td>Travel Allowance</td><td style="text-align:right;">${fmtInr(s.travel_allowance)}</td></tr>
              <tr><td>Medical Allowance</td><td style="text-align:right;">${fmtInr(s.medical_allowance)}</td></tr>
              <tr><td>Night Duty Allowance</td><td style="text-align:right;">${fmtInr(s.night_duty_allowance)}</td></tr>
              <tr><td>Special Duty Allowance</td><td style="text-align:right;">${fmtInr(s.special_duty_allowance)}</td></tr>
              <tr><td>Other Allowances</td><td style="text-align:right;">${fmtInr(s.other_allowances)}</td></tr>
              <tr><td><strong>Gross Salary</strong></td><td style="text-align:right;"><strong>${fmtInr(s.gross_salary)}</strong></td></tr>
            </tbody>
          </table>
          <table class="tabular">
            <thead><tr><th colspan="2">DEDUCTIONS</th></tr></thead>
            <tbody>
              <tr><td>Provident Fund / NPS</td><td style="text-align:right;">${fmtInr(s.pf_nps)}</td></tr>
              <tr><td>Professional Tax</td><td style="text-align:right;">${fmtInr(s.professional_tax)}</td></tr>
              <tr><td>Income Tax</td><td style="text-align:right;">${fmtInr(s.income_tax)}</td></tr>
              <tr><td>Other Authorized Deductions</td><td style="text-align:right;">${fmtInr(s.other_deductions)}</td></tr>
              <tr><td><strong>Total Deductions</strong></td><td style="text-align:right;"><strong>${fmtInr(s.total_deductions)}</strong></td></tr>
              <tr style="background:#f0fdf4;"><td><strong>NET SALARY PAYABLE</strong></td><td style="text-align:right;"><strong>${fmtInr(s.net_salary)}</strong></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.getElementById('salarySlipModal').classList.remove('hidden');
  } catch (err) {
    showToast(err.message, true);
  }
};

// ---------------- DAILY ATTENDANCE MANAGEMENT ----------------
let _attRegisterCache = [];

function getAttStatusPill(status) {
  if (['PRESENT', 'ON_DUTY', 'ON_POST'].includes(status)) return 'pill-green';
  if (['ABSENT'].includes(status)) return 'pill-red';
  if (['ON_LEAVE', 'WEEKLY_OFF', 'TRAINING', 'LATE'].includes(status)) return 'pill-amber';
  return 'pill-slate';
}

function canVerifyAttendanceRow(userRole, expectedRank) {
  const role = String(userRole || '').toUpperCase();
  if (expectedRank === 'HC') return role === 'HC';
  if (expectedRank === 'ASI') return role === 'ASI';
  if (expectedRank === 'SI') return role === 'SI';
  if (expectedRank === 'CPI') return ['CPI', 'CSI'].includes(role);
  if (expectedRank === 'HRMS') return ['HRMS', 'SP'].includes(role);
  return false;
}

async function loadDailyAttendance() {
  const dateInput = document.getElementById('attDateInput');
  if (dateInput && !dateInput.value) dateInput.value = formatDate(new Date());
  const date = dateInput?.value || formatDate(new Date());
  const rank = document.getElementById('attRankFilter')?.value || '';
  const station = document.getElementById('attStationFilter')?.value.trim() || '';
  const status = document.getElementById('attStatusFilter')?.value || '';

  const params = new URLSearchParams({ date });
  if (rank) params.set('rank', rank);
  if (station) params.set('station', station);
  if (status) params.set('status', status);

  try {
    const data = await apiFetch(`/api/attendance/register?${params.toString()}`);
    const s = data.summary || {};
    document.getElementById('attTotalPersonnel').textContent = s.totalPersonnel ?? 0;
    document.getElementById('attPresentToday').textContent = s.presentToday ?? 0;
    document.getElementById('attAbsentToday').textContent = s.absentToday ?? 0;
    document.getElementById('attOnDuty').textContent = s.onDuty ?? 0;
    document.getElementById('attOnLeave').textContent = s.onApprovedLeave ?? 0;
    document.getElementById('attWeeklyOff').textContent = s.weeklyOff ?? 0;
    document.getElementById('attTraining').textContent = s.underTraining ?? 0;

    _attRegisterCache = data.records || [];
    const isSeniorAtt = ['HRMS', 'SP', 'CPI', 'CSI'].includes(String(state.user?.role || '').toUpperCase());
    const todayKey = formatDate(new Date());
    const tbody = document.getElementById('dailyAttendanceBody');
    tbody.innerHTML = _attRegisterCache.length
      ? _attRegisterCache
          .map((r) => {
            const isSelf = String(r.personnel_obj_id) === String(state.user?.id);
            const isMarkedBySelf =
              r.marked_by &&
              String(r.marked_by).toUpperCase() === String(state.user?.service_number || '').toUpperCase();
            const isVerified = r.verification_status === 'VERIFIED';
            const isPastDate = r.duty_date < todayKey;
            const isLocked = (isVerified || isPastDate) && !isSeniorAtt;
            const canVerify =
              r.is_persisted &&
              !isVerified &&
              !isSelf &&
              !isMarkedBySelf &&
              canVerifyAttendanceRow(state.user?.role, r.expected_verifier_rank);
            const verBadge = r.is_persisted
              ? isVerified
                ? `<div style="font-size:11px; color:#16a34a;">Verified &amp; Locked by ${r.verified_by}</div>`
                : `<div style="font-size:11px; color:#d97706;">Pending (${r.expected_verifier_rank})</div>`
              : '<div style="font-size:11px; color:#64748b;">Not Marked</div>';

            let actionButtons = '';
            if (isSelf) {
              actionButtons = '<span class="pill pill-grey">Self (No Self-Mark)</span>';
            } else if (isLocked) {
              actionButtons = `<span class="pill pill-grey">${isVerified ? 'Verified Lock' : 'Date Locked'}</span>`;
            } else {
              actionButtons = `
                ${!r.is_persisted ? `
                  <button type="button" class="btn btn-secondary btn-xs" onclick="quickMarkAtt('${r.personnel_obj_id}', 'PRESENT')">Present</button>
                  <button type="button" class="btn btn-secondary btn-xs" onclick="quickMarkAtt('${r.personnel_obj_id}', 'ABSENT')">Absent</button>
                  <button type="button" class="btn btn-secondary btn-xs" onclick="quickMarkAtt('${r.personnel_obj_id}', 'ON_DUTY')">On Duty</button>
                ` : ''}
                <button type="button" class="btn btn-primary btn-xs" onclick="openEditAttModal('${r.personnel_obj_id}')">Edit</button>
              `;
            }

            return `
              <tr>
                <td><strong>${r.service_number}</strong></td>
                <td>${r.name}</td>
                <td>${r.rank}</td>
                <td>${r.assigned_duty}</td>
                <td>${r.assigned_location}</td>
                <td><span class="pill ${getAttStatusPill(r.status)}">${r.status}</span></td>
                <td>${r.check_in_time || '-'}</td>
                <td>${r.check_out_time || '-'}</td>
                <td>${r.marked_by || '-'}${verBadge}</td>
                <td class="no-print">
                  <div class="toolbar">
                    ${actionButtons}
                    ${canVerify ? `<button type="button" class="btn btn-gold btn-xs" onclick="verifyAttendanceRecord('${r._id}')">Verify</button>` : ''}
                    <button type="button" class="btn btn-secondary btn-xs" onclick="openAttendanceHistoryModal('${r.personnel_obj_id}')">History</button>
                  </div>
                </td>
              </tr>
            `;
          })
          .join('')
      : '<tr><td colspan="10" class="empty-state">No personnel records match the selected filters.</td></tr>';

    loadAttendanceReport('daily');
    loadHierarchyTracker();
  } catch (err) {
    showToast(err.message, true);
  }
}

async function loadHierarchyTracker() {
  const tbody = document.getElementById('hierarchyTrackerBody');
  const badge = document.getElementById('hierarchyVisibleRanks');
  if (!tbody) return;
  try {
    const date = document.getElementById('attDateInput')?.value || formatDate(new Date());
    const data = await apiFetch(`/api/operations/hierarchy-tracker?date=${date}`);
    if (badge) badge.textContent = `Ranks: ${(data.visibleRanks || []).join(', ')}`;
    const rows = data.subordinates || [];
    tbody.innerHTML = rows.length
      ? rows
          .map(
            (r) => `
            <tr>
              <td><strong>${r.service_number}</strong> (${r.name})</td>
              <td>${r.rank}</td>
              <td><strong>${r.assigned_duty}</strong> <span style="font-size:11px; color:var(--text-muted);">(${r.shift})</span></td>
              <td>${r.assigned_location}</td>
              <td><span class="pill ${getAttStatusPill(r.presence)}">${r.presence}</span></td>
              <td>${r.replacement_info}</td>
            </tr>
          `
          )
          .join('')
      : '<tr><td colspan="6" class="empty-state">No subordinate records found.</td></tr>';
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state">${err.message}</td></tr>`;
  }
}

window.quickMarkAtt = async (personnelObjId, status) => {
  const row = _attRegisterCache.find((r) => r.personnel_obj_id === personnelObjId);
  const date = document.getElementById('attDateInput')?.value || formatDate(new Date());
  try {
    await apiFetch('/api/attendance/mark', {
      method: 'POST',
      body: JSON.stringify({
        personnelId: personnelObjId,
        date,
        status,
        shift: row?.shift || 'DAY',
        assigned_duty: row?.assigned_duty || '',
        assigned_location: row?.assigned_location || '',
      }),
    });
    showToast(`Marked ${row?.service_number || 'officer'} as ${status} (server timestamped).`);
    await loadDailyAttendance();
  } catch (err) {
    showToast(err.message, true);
  }
};

window.openEditAttModal = (personnelObjId) => {
  const row = _attRegisterCache.find((r) => r.personnel_obj_id === personnelObjId);
  if (!row) return;
  document.getElementById('editAttPersonnelId').value = row.personnel_obj_id;
  document.getElementById('editAttDate').value = row.duty_date;
  document.getElementById('editAttModalTitle').textContent = `Edit Attendance — ${row.service_number} (${row.name})`;
  document.getElementById('editAttMetaBox').innerHTML = `
    <div><strong>Date:</strong> ${row.duty_date} &middot; <strong>Rank:</strong> ${row.rank}</div>
    <div style="margin-top:4px;"><strong>Assigned Duty:</strong> ${row.assigned_duty} &middot; <strong>Location:</strong> ${row.assigned_location}</div>
  `;
  document.getElementById('editAttStatus').value = row.status === 'UNMARKED' ? 'PRESENT' : row.status;
  document.getElementById('editAttShift').value = row.shift || 'DAY';
  document.getElementById('editAttCheckIn').value = row.check_in_time || '';
  document.getElementById('editAttCheckOut').value = row.check_out_time || '';
  document.getElementById('editAttRemarks').value = '';
  document.getElementById('editAttRemarks').placeholder = row.is_persisted
    ? 'Required reason for editing attendance (min 5 characters)...'
    : 'Optional remarks...';
  document.getElementById('editAttError').textContent = '';
  document.getElementById('editAttendanceModal').classList.remove('hidden');
};

document.getElementById('editAttendanceForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const errEl = document.getElementById('editAttError');
  errEl.textContent = '';
  const personnelId = document.getElementById('editAttPersonnelId').value;
  const row = _attRegisterCache.find((r) => r.personnel_obj_id === personnelId);
  const remarks = document.getElementById('editAttRemarks').value.trim();
  if (row?.is_persisted && remarks.length < 5) {
    errEl.textContent = 'Please enter a clear reason (at least 5 characters) for editing existing attendance.';
    return;
  }
  try {
    await apiFetch('/api/attendance/mark', {
      method: 'POST',
      body: JSON.stringify({
        personnelId,
        date: document.getElementById('editAttDate').value,
        status: document.getElementById('editAttStatus').value,
        shift: document.getElementById('editAttShift').value,
        check_in_time: document.getElementById('editAttCheckIn').value,
        check_out_time: document.getElementById('editAttCheckOut').value,
        assigned_duty: row?.assigned_duty || '',
        assigned_location: row?.assigned_location || '',
        remarks,
      }),
    });
    document.getElementById('editAttendanceModal').classList.add('hidden');
    showToast('Attendance updated.');
    await loadDailyAttendance();
  } catch (err) {
    errEl.textContent = err.message;
  }
});

window.verifyAttendanceRecord = async (attId) => {
  try {
    await apiFetch(`/api/attendance/${attId}/verify`, { method: 'POST', body: JSON.stringify({}) });
    showToast('Attendance verified.');
    await loadDailyAttendance();
  } catch (err) {
    showToast(err.message, true);
  }
};

window.openAttendanceHistoryModal = async (personnelObjId) => {
  try {
    const data = await apiFetch(`/api/attendance/history/${personnelObjId}`);
    const s = data.stats;
    document.getElementById('attHistoryModalTitle').textContent =
      `Attendance History — ${data.officer.service_number} (${data.officer.name})`;
    document.getElementById('attHistoryModalBody').innerHTML = `
      <div class="kpi-grid tabular" style="grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); margin-bottom:14px;">
        <div class="card"><div class="kpi-label">Working Days</div><div class="kpi-value">${s.totalWorkingDays}</div></div>
        <div class="card"><div class="kpi-label">Present</div><div class="kpi-value" style="color:#16a34a;">${s.presentDays}</div></div>
        <div class="card"><div class="kpi-label">Absent</div><div class="kpi-value" style="color:#dc2626;">${s.absentDays}</div></div>
        <div class="card"><div class="kpi-label">Leave / Off</div><div class="kpi-value">${s.leaveDays}</div></div>
        <div class="card"><div class="kpi-label">Night Shifts</div><div class="kpi-value">${s.nightShifts}</div></div>
        <div class="card"><div class="kpi-label">Special Duty</div><div class="kpi-value">${s.specialDutyDays}</div></div>
        <div class="card"><div class="kpi-label">Attendance %</div><div class="kpi-value">${s.attendancePercentage}%</div></div>
      </div>
      <div class="table-wrap">
        <table class="tabular">
          <thead><tr><th>Date</th><th>Shift</th><th>Status</th><th>Duty</th><th>Check-In/Out</th><th>Marked By</th><th>Verified By</th><th>Remarks</th></tr></thead>
          <tbody>
            ${
              data.records.length
                ? data.records
                    .map(
                      (r) => `
                  <tr>
                    <td>${r.date_key || formatDate(r.duty_date)}</td>
                    <td>${r.shift}</td>
                    <td><span class="pill ${getAttStatusPill(r.status)}">${r.status}</span></td>
                    <td>${r.assigned_duty || '-'}</td>
                    <td>${r.check_in_time || '-'} / ${r.check_out_time || '-'}</td>
                    <td>${r.marked_by}</td>
                    <td>${r.verified_by || r.verification_status}</td>
                    <td>${r.remarks || '-'}</td>
                  </tr>
                `
                    )
                    .join('')
                : '<tr><td colspan="8" class="empty-state">No attendance records found.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    `;
    document.getElementById('attendanceHistoryModal').classList.remove('hidden');
  } catch (err) {
    showToast(err.message, true);
  }
};

async function loadAttendanceReport(type) {
  const container = document.getElementById('attReportBody');
  if (!container) return;
  const date = document.getElementById('attDateInput')?.value || formatDate(new Date());
  try {
    const data = await apiFetch(`/api/attendance/reports?type=${type}&date=${date}`);
    if (type === 'rank') {
      container.innerHTML = `
        <table class="tabular">
          <thead><tr><th>Rank</th><th>Total Records</th><th>Present</th><th>On Duty</th><th>Absent</th><th>Leave / Off / Training</th></tr></thead>
          <tbody>${(data.rankSummary || []).map((r) => `<tr><td><strong>${r.rank}</strong></td><td>${r.total}</td><td>${r.present}</td><td>${r.on_duty}</td><td>${r.absent}</td><td>${r.leave_off}</td></tr>`).join('') || '<tr><td colspan="6" class="empty-state">No records in range</td></tr>'}</tbody>
        </table>`;
    } else {
      container.innerHTML = `
        <div style="font-size:12px; color:#64748b; margin-bottom:6px;">Report Period: ${data.startDate} to ${data.endDate} (${data.records.length} record(s))</div>
        <table class="tabular">
          <thead><tr><th>Date</th><th>Service No.</th><th>Name</th><th>Rank</th><th>Status</th><th>Duty</th><th>Marked By</th><th>Verified By</th></tr></thead>
          <tbody>${(data.records || []).slice(0, 50).map((r) => `<tr><td>${r.date_key || formatDate(r.duty_date)}</td><td><strong>${r.personnel_id?.service_number || '-'}</strong></td><td>${r.personnel_id?.name || '-'}</td><td>${r.personnel_id?.rank_id?.abbreviation || '-'}</td><td><span class="pill ${getAttStatusPill(r.status)}">${r.status}</span></td><td>${r.assigned_duty || '-'}</td><td>${r.marked_by}</td><td>${r.verified_by || 'PENDING'}</td></tr>`).join('') || '<tr><td colspan="8" class="empty-state">No records in range</td></tr>'}</tbody>
        </table>`;
    }
  } catch (err) {
    container.innerHTML = `<div class="error-msg">${err.message}</div>`;
  }
}

async function loadMyAttendanceSummary() {
  const wrap = document.getElementById('tab-my-attendance');
  if (!wrap) return;
  let card = document.getElementById('myPersonalAttStatsCard');
  if (!card) {
    card = document.createElement('div');
    card.id = 'myPersonalAttStatsCard';
    card.className = 'card';
    card.style.marginBottom = '16px';
    wrap.prepend(card);
  }
  try {
    const data = await apiFetch('/api/attendance/history/me');
    const s = data.stats;
    card.innerHTML = `
      <div class="card-header-row"><div class="card-title">My Attendance Summary</div></div>
      <div class="kpi-grid tabular" style="grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));">
        <div class="card"><div class="kpi-label">Working Days</div><div class="kpi-value">${s.totalWorkingDays}</div></div>
        <div class="card"><div class="kpi-label">Present</div><div class="kpi-value" style="color:#16a34a;">${s.presentDays}</div></div>
        <div class="card"><div class="kpi-label">Absent</div><div class="kpi-value" style="color:#dc2626;">${s.absentDays}</div></div>
        <div class="card"><div class="kpi-label">Leave / Off</div><div class="kpi-value">${s.leaveDays}</div></div>
        <div class="card"><div class="kpi-label">Night Shifts</div><div class="kpi-value">${s.nightShifts}</div></div>
        <div class="card"><div class="kpi-label">Special Duty</div><div class="kpi-value">${s.specialDutyDays}</div></div>
        <div class="card"><div class="kpi-label">Attendance %</div><div class="kpi-value">${s.attendancePercentage}%</div></div>
      </div>
    `;
  } catch (err) {
    // non-fatal
  }
}

document.getElementById('attDateInput')?.addEventListener('change', loadDailyAttendance);
document.getElementById('attRankFilter')?.addEventListener('change', loadDailyAttendance);
document.getElementById('attStationFilter')?.addEventListener('input', loadDailyAttendance);
document.getElementById('attStatusFilter')?.addEventListener('change', loadDailyAttendance);
document.getElementById('attRefreshBtn')?.addEventListener('click', loadDailyAttendance);
document.getElementById('attPrintBtn')?.addEventListener('click', () => window.print());
document.getElementById('attExportCsvBtn')?.addEventListener('click', async () => {
  const date = document.getElementById('attDateInput')?.value || formatDate(new Date());
  const res = await fetch(`/api/attendance/reports?type=daily&date=${date}&format=csv`, {
    headers: { Authorization: `Bearer ${state.token}` },
  });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `police360-attendance-${date}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});
document.querySelectorAll('.att-rep-btn').forEach((btn) => {
  btn.addEventListener('click', () => loadAttendanceReport(btn.getAttribute('data-rep')));
});

// ---------------- EDIT DUTY ASSIGNMENT MODAL ----------------
let _editDutyEligibleList = [];

function renderEditDutyOptions(q = '') {
  const select = document.getElementById('editDutyPersonnelSelect');
  const query = q.trim().toLowerCase();
  const filtered = _editDutyEligibleList.filter(
    (c) => !query || c.service_number.toLowerCase().includes(query) || c.name.toLowerCase().includes(query)
  );
  select.innerHTML = filtered.length
    ? filtered
        .map(
          (c) =>
            `<option value="${c._id}">${c.service_number} (${c.name}) &mdash; ${c.rank} | Duties: ${c.total_duties} (Night: ${c.night_duties})${c.worked_extra ? ' [EXTRA WORKLOAD - EXCUSE]' : ''}${c.prev_week_night ? ' [PREV NIGHT]' : ''}</option>`
        )
        .join('')
    : '<option value="" disabled>No eligible available officers match your search</option>';
  updateEditDutyExcusalBanner();
}

function updateEditDutyExcusalBanner() {
  const sel = document.getElementById('editDutyPersonnelSelect');
  const banner = document.getElementById('editDutyExcusalNotice');
  if (!sel || !banner) return;
  const c = _editDutyEligibleList.find((x) => x._id === sel.value);
  if (c && c.excusal_notice) {
    banner.textContent = `Notice for ${c.service_number}: ${c.excusal_notice}`;
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
}

document.getElementById('editDutyPersonnelSelect')?.addEventListener('change', updateEditDutyExcusalBanner);

document.getElementById('editDutySearchInput')?.addEventListener('input', (e) => {
  renderEditDutyOptions(e.target.value);
});

window.openEditDutyModal = async (assignmentId) => {
  const a = state.assignments.find((x) => x._id === assignmentId);
  if (!a) return;
  document.getElementById('editDutyAssignmentId').value = a._id;
  document.getElementById('editDutySearchInput').value = '';
  document.getElementById('editDutyReason').value = '';
  document.getElementById('editDutyError').textContent = '';

  const curOfficer = a.personnel_id ? `${a.personnel_id.service_number} (${a.personnel_id.name})` : 'UNFILLED';
  document.getElementById('editDutyMetaBox').innerHTML = `
    <div><strong>Duty:</strong> ${a.duty_role_id?.duty_name || '-'} &middot; <strong>Date:</strong> ${formatDate(a.duty_date)} &middot; <strong>Shift:</strong> ${a.shift}</div>
    <div style="margin-top:4px;"><strong>Required Rank:</strong> ${a.duty_role_id?.required_rank || '-'} &middot; <strong>Currently Assigned:</strong> ${curOfficer}</div>
  `;

  try {
    const data = await apiFetch(`/api/roster/assignments/${assignmentId}/eligible-personnel`);
    _editDutyEligibleList = data.eligible || [];
    const warnEl = document.getElementById('editDutyPublishedWarn');
    if (warnEl) warnEl.classList.toggle('hidden', data.rosterStatus !== 'PUBLISHED');
    renderEditDutyOptions('');
    document.getElementById('editDutyAssignmentModal').classList.remove('hidden');
  } catch (err) {
    showToast(err.message, true);
  }
};

document.getElementById('editDutyAssignmentForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const errEl = document.getElementById('editDutyError');
  errEl.textContent = '';
  const assignmentId = document.getElementById('editDutyAssignmentId').value;
  const newPersonnelId = document.getElementById('editDutyPersonnelSelect').value;
  const reason = document.getElementById('editDutyReason').value.trim();

  if (!newPersonnelId) {
    errEl.textContent = 'Please select an eligible replacement officer.';
    return;
  }
  if (!reason) {
    errEl.textContent = 'Please provide a reason for changing the assignment.';
    return;
  }

  try {
    const data = await apiFetch(`/api/roster/assignments/${assignmentId}/edit`, {
      method: 'PUT',
      body: JSON.stringify({ newPersonnelId, reason }),
    });
    const idx = state.assignments.findIndex((x) => x._id === assignmentId);
    if (idx !== -1 && data.assignment) {
      state.assignments[idx] = data.assignment;
    }
    document.getElementById('editDutyAssignmentModal').classList.add('hidden');
    showToast(data.message || 'Duty assignment updated.');
    if (!document.getElementById('tab-hrms-roster').classList.contains('hidden')) {
      await loadHrmsRoster();
    } else if (!document.getElementById('tab-sho-roster').classList.contains('hidden')) {
      await loadRoster();
    }
  } catch (err) {
    errEl.textContent = err.message;
  }
});

// ---------------- CHANGE PASSWORD (ALL 7 DASHBOARDS) ----------------
function evaluatePasswordStrength(pwd) {
  if (!pwd) return { pct: 0, color: '#e2e8f0', label: 'Password strength: Enter at least 6 characters' };
  let score = 0;
  if (pwd.length >= 6) score++;
  if (pwd.length >= 10) score++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
  if (/\d/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;

  if (pwd.length < 6 || score <= 1) return { pct: 25, color: '#dc2626', label: 'Password strength: Weak' };
  if (score === 2) return { pct: 50, color: '#f59e0b', label: 'Password strength: Fair' };
  if (score === 3 || score === 4) return { pct: 75, color: '#2563eb', label: 'Password strength: Good' };
  return { pct: 100, color: '#16a34a', label: 'Password strength: Strong' };
}

window.openChangePasswordModal = () => {
  document.getElementById('cpCurrentPassword').value = '';
  document.getElementById('cpNewPassword').value = '';
  document.getElementById('cpConfirmPassword').value = '';
  ['cpCurrentPassword', 'cpNewPassword', 'cpConfirmPassword'].forEach((id) => {
    document.getElementById(id).type = 'password';
  });
  document.getElementById('changePasswordError').textContent = '';
  const st = evaluatePasswordStrength('');
  document.getElementById('cpStrengthFill').style.width = `${st.pct}%`;
  document.getElementById('cpStrengthLabel').textContent = st.label;
  document.getElementById('changePasswordModal').classList.remove('hidden');
};

document.querySelectorAll('.cp-eye-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const inp = document.getElementById(btn.getAttribute('data-target'));
    if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
  });
});

document.getElementById('cpNewPassword')?.addEventListener('input', (e) => {
  const st = evaluatePasswordStrength(e.target.value);
  const fill = document.getElementById('cpStrengthFill');
  fill.style.width = `${st.pct}%`;
  fill.style.backgroundColor = st.color;
  document.getElementById('cpStrengthLabel').textContent = st.label;
});

document.getElementById('changePasswordForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const errEl = document.getElementById('changePasswordError');
  errEl.textContent = '';

  const current_password = document.getElementById('cpCurrentPassword').value;
  const new_password = document.getElementById('cpNewPassword').value;
  const confirm_password = document.getElementById('cpConfirmPassword').value;

  if (new_password.length < 6) {
    errEl.textContent = 'New password must be at least 6 characters long.';
    return;
  }
  if (new_password !== confirm_password) {
    errEl.textContent = 'New password and confirm password do not match.';
    return;
  }
  if (current_password === new_password) {
    errEl.textContent = 'New password must not be identical to the current password.';
    return;
  }

  try {
    await apiFetch('/api/profile/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password, new_password, confirm_password }),
    });
    document.getElementById('changePasswordModal').classList.add('hidden');
    showToast('Password updated successfully. Please log in again with your new password.');
    localStorage.removeItem('police360_token');
    localStorage.removeItem('police360_user');
    state.token = null;
    state.user = null;
    state.myProfile = null;
    document.getElementById('appPortalWrap').classList.add('hidden');
    document.getElementById('loginScreen').classList.remove('hidden');
    openLoginModal();
  } catch (err) {
    errEl.textContent = err.message;
  }
});

// ---------------- MODAL & DRAWER CLOSE ----------------
document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.getAttribute('data-close')).classList.add('hidden');
  });
});

if (state.token && state.user) {
  enterWorkspace();
}
