// ─── DATA ───────────────────────────────────────
const STORAGE_KEY = 'hubo_subs_v2';
let subs = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
let editId = null;
let activeFilter = 'all';
let calDate = new Date();

const EMOJIS = ['📦','🎬','🎵','🤖','💪','🧘','📚','📰','☁️','🎮','💼','🏃','💡','🌐','🔐','📧','🎯','💎'];
const COLORS = ['#7c6aff','#ff6b6b','#22d3a0','#ffb347','#60a5fa','#f472b6','#a78bfa','#fb923c','#34d399','#e879f9'];

let selectedEmoji = '📦';
let selectedColor = '#7c6aff';

// Default subscriptions
if (subs.length === 0) {
  subs = [
    { id: uid(), name: 'Netflix', emoji: '🎬', color: '#ff6b6b', category: 'Streaming', amount: 17.99, frequency: 'monthly', renewal: futureDate(8), status: 'active', notes: 'Plan Premium 4K' },
    { id: uid(), name: 'Claude Pro', emoji: '🤖', color: '#7c6aff', category: 'IA & Tech', amount: 20, frequency: 'monthly', renewal: futureDate(15), status: 'active', notes: '' },
    { id: uid(), name: 'Spotify', emoji: '🎵', color: '#22d3a0', category: 'Musique', amount: 10.99, frequency: 'monthly', renewal: futureDate(3), status: 'active', notes: 'Famille' },
    { id: uid(), name: 'Notion', emoji: '📝', color: '#60a5fa', category: 'Productivité', amount: 8, frequency: 'monthly', renewal: futureDate(22), status: 'active', notes: '' },
    { id: uid(), name: 'iCloud', emoji: '☁️', color: '#fb923c', category: 'Cloud & Stockage', amount: 2.99, frequency: 'monthly', renewal: futureDate(5), status: 'active', notes: '50 Go' },
    { id: uid(), name: 'PlayStation Plus', emoji: '🎮', color: '#e879f9', category: 'Jeux', amount: 59.99, frequency: 'annual', renewal: futureDate(180), status: 'active', notes: 'Extra' },
    { id: uid(), name: 'Salle de sport', emoji: '🏋️', color: '#34d399', category: 'Sport', amount: 39, frequency: 'monthly', renewal: futureDate(12), status: 'active', notes: 'Basic-Fit' },
    { id: uid(), name: 'Le Monde', emoji: '📰', color: '#ffd700', category: 'Presse & Livres', amount: 9.99, frequency: 'monthly', renewal: futureDate(20), status: 'paused', notes: '' },
  ];
  save();
}

function uid() { return '_' + Math.random().toString(36).slice(2,9); }
function futureDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0,10);
}
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(subs));
}
function toMonthly(sub) {
  if (sub.status !== 'active') return 0;
  const m = { monthly:1, weekly:4.33, annual:1/12, quarterly:1/3 };
  return sub.amount * (m[sub.frequency] || 1);
}
function daysUntil(dateStr) {
  const now = new Date(); now.setHours(0,0,0,0);
  const d = new Date(dateStr); d.setHours(0,0,0,0);
  return Math.ceil((d - now) / 86400000);
}
function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('fr-FR', { day:'numeric', month:'short', year:'numeric' });
}

// ─── VIEWS ──────────────────────────────────────
function showView(id) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById('view-' + id).classList.add('active');
  document.querySelectorAll('.nav-item').forEach((n,i) => {
    n.classList.remove('active');
    if (['dashboard','subscriptions','calendar','analytics'][i] === id) n.classList.add('active');
  });
  if (id === 'dashboard') renderDashboard();
  if (id === 'subscriptions') renderSubs();
  if (id === 'calendar') renderCalendar();
  if (id === 'analytics') renderAnalytics();
}

// ─── DASHBOARD ──────────────────────────────────
function renderDashboard() {
  const now = new Date();
  document.getElementById('dashboard-date').textContent = now.toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long', year:'numeric' });

  const active = subs.filter(s => s.status === 'active');
  const monthly = active.reduce((a,s) => a + toMonthly(s), 0);
  const annual = monthly * 12;

  document.getElementById('stat-monthly').textContent = monthly.toFixed(2);
  document.getElementById('stat-annual').textContent = annual.toFixed(2);
  document.getElementById('stat-count').textContent = active.length;
  document.getElementById('stat-monthly-sub').textContent = active.length + ' abonnement' + (active.length > 1 ? 's' : '') + ' actif' + (active.length > 1 ? 's' : '');
  document.getElementById('stat-count-sub').textContent = 'Sur ' + subs.length + ' au total';
  document.getElementById('nav-count').textContent = subs.length;

  // Next renewal
  const upcoming = subs.filter(s => s.renewal && s.status === 'active')
    .sort((a,b) => new Date(a.renewal) - new Date(b.renewal));
  if (upcoming.length > 0) {
    const next = upcoming[0];
    const d = daysUntil(next.renewal);
    document.getElementById('stat-next').textContent = next.name;
    document.getElementById('stat-next-sub').textContent = d <= 0 ? "Aujourd'hui !" : `Dans ${d} jour${d > 1 ? 's' : ''}`;
  }

  // Alerts
  const soon = subs.filter(s => s.status === 'active' && s.renewal && daysUntil(s.renewal) <= 7 && daysUntil(s.renewal) >= 0);
  const alertBar = document.getElementById('alert-bar');
  if (soon.length > 0) {
    alertBar.style.display = 'flex';
    document.getElementById('alert-text').textContent = `${soon.length} renouvellement${soon.length > 1 ? 's' : ''} dans les 7 prochains jours : ${soon.map(s => s.name).join(', ')}`;
  } else {
    alertBar.style.display = 'none';
  }

  // Savings
  const annualSubs = subs.filter(s => s.status === 'active' && s.frequency === 'annual');
  const savings = annualSubs.reduce((a,s) => a + (s.amount / 12 * 12 * 0.15), 0);
  const savSec = document.getElementById('savings-section');
  if (savings > 0) {
    savSec.innerHTML = `<div class="savings-card">
      <div class="savings-icon">💡</div>
      <div class="savings-text">
        <div class="savings-label">Économies via abonnements annuels</div>
        <div class="savings-value">~${savings.toFixed(0)} € / an</div>
        <div class="savings-sub">vs mensuel sur ${annualSubs.length} abonnement${annualSubs.length > 1 ? 's' : ''} annuels</div>
      </div>
    </div>`;
  } else { savSec.innerHTML = ''; }

  // Charts
  renderPieChart();
  renderBarChart();

  // Upcoming
  const upList = document.getElementById('upcoming-list');
  const upcomingAll = subs.filter(s => s.status === 'active' && s.renewal && daysUntil(s.renewal) <= 30).sort((a,b) => new Date(a.renewal) - new Date(b.renewal)).slice(0,4);
  if (upcomingAll.length === 0) {
    upList.innerHTML = '<div style="color:var(--text3);font-size:14px;padding:20px 0;">Aucun renouvellement dans les 30 prochains jours.</div>';
  } else {
    upList.innerHTML = upcomingAll.map(s => subCard(s, true)).join('');
  }
}

function renderPieChart() {
  const ctx = document.getElementById('chart-pie').getContext('2d');
  if (window._pieChart) window._pieChart.destroy();
  const cats = {};
  subs.filter(s => s.status === 'active').forEach(s => {
    cats[s.category] = (cats[s.category] || 0) + toMonthly(s);
  });
  const labels = Object.keys(cats);
  const vals = Object.values(cats);
  const colors = ['#7c6aff','#ff6b6b','#22d3a0','#ffb347','#60a5fa','#f472b6','#a78bfa','#fb923c','#34d399','#e879f9'];
  window._pieChart = new Chart(ctx, {
    type: 'doughnut',
    data: { labels, datasets: [{ data: vals, backgroundColor: colors, borderWidth: 0, hoverOffset: 8 }] },
    options: {
      cutout: '65%', plugins: { legend: { position: 'bottom', labels: { color: getComputedStyle(document.documentElement).getPropertyValue('--text2').trim(), font: { family: 'DM Sans', size: 12 }, padding: 16 } } },
      responsive: true, maintainAspectRatio: true,
    }
  });
}

function renderBarChart() {
  const ctx = document.getElementById('chart-bar').getContext('2d');
  if (window._barChart) window._barChart.destroy();
  const months = [];
  const vals = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(d.toLocaleDateString('fr-FR', { month: 'short' }));
    const base = subs.filter(s => s.status === 'active').reduce((a,s) => a + toMonthly(s), 0);
    vals.push(+(base * (0.85 + Math.random() * 0.3)).toFixed(2));
  }
  vals[5] = subs.filter(s => s.status === 'active').reduce((a,s) => a + toMonthly(s), 0);
  window._barChart = new Chart(ctx, {
    type: 'bar',
    data: { labels: months, datasets: [{ data: vals, backgroundColor: 'rgba(124,106,255,0.6)', borderRadius: 8, borderSkipped: false, hoverBackgroundColor: '#7c6aff' }] },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false }, ticks: { color: 'var(--text3)', font: { family: 'DM Sans' } } },
        y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: 'var(--text3)', font: { family: 'DM Sans' }, callback: v => '€' + v } }
      },
      responsive: true, maintainAspectRatio: true,
    }
  });
}

// ─── SUB CARD ───────────────────────────────────
function subCard(s, compact = false) {
  const d = s.renewal ? daysUntil(s.renewal) : null;
  const soon = d !== null && d <= 7 && d >= 0;
  const freqLabel = { monthly: '/mois', annual: '/an', weekly: '/sem', quarterly: '/trim' }[s.frequency] || '';
  const statusLabel = { active: 'Actif', paused: 'En pause', cancelled: 'Annulé' }[s.status];
  const statusCls = { active: 'status-active', paused: 'status-paused', cancelled: 'status-cancelled' }[s.status];
  const renewalText = d !== null ? (d < 0 ? 'Expiré' : d === 0 ? "Aujourd'hui !" : `Dans ${d} jour${d > 1 ? 's' : ''}`) : '—';
  return `<div class="sub-card ${soon ? 'renewal-soon' : ''}" onclick="editSub('${s.id}')">
    <div class="sub-card-accent" style="background:${s.color}"></div>
    <div class="sub-card-top">
      <div class="sub-logo" style="border-color:${s.color}20;background:${s.color}15;font-size:22px;">${s.emoji || '📦'}</div>
      <div class="sub-info">
        <div class="sub-name">${s.name}</div>
        <div class="sub-category">${catEmoji(s.category)} ${s.category}</div>
      </div>
      <div class="sub-price">
        <div class="sub-amount" style="color:${s.color}">€${s.amount.toFixed(2)}</div>
        <div class="sub-period">${freqLabel}</div>
      </div>
    </div>
    <div class="sub-footer">
      <div class="sub-renewal">🔄 <span>${renewalText}</span>${s.renewal ? ' · ' + formatDate(s.renewal) : ''}</div>
      <span class="sub-status ${statusCls}">${statusLabel}</span>
    </div>
    ${s.notes ? `<div style="font-size:11px;color:var(--text3);margin-top:10px;padding-top:10px;border-top:1px solid var(--border);">${s.notes}</div>` : ''}
    <div class="sub-actions" onclick="event.stopPropagation()">
      <button class="btn btn-ghost btn-sm" onclick="editSub('${s.id}')">✏️ Modifier</button>
      <button class="btn btn-danger btn-sm" onclick="deleteSub('${s.id}')">🗑 Supprimer</button>
    </div>
  </div>`;
}

function catEmoji(c) {
  const m = { 'Streaming':'🎬','IA & Tech':'🤖','Productivité':'💼','Bien-être':'🧘','Sport':'🏋️','Presse & Livres':'📰','Cloud & Stockage':'☁️','Jeux':'🎮','Musique':'🎵','Autre':'📦' };
  return m[c] || '📦';
}

// ─── SUBSCRIPTIONS VIEW ─────────────────────────
function renderSubs() {
  const search = (document.getElementById('search-input')?.value || '').toLowerCase();
  const cats = ['all', ...new Set(subs.map(s => s.category))];
  const filtersEl = document.getElementById('category-filters');
  filtersEl.innerHTML = cats.map(c =>
    `<div class="filter-chip ${activeFilter === c ? 'active' : ''}" onclick="setFilter('${c}')">${c === 'all' ? '🔎 Tous' : catEmoji(c) + ' ' + c}</div>`
  ).join('');

  let filtered = subs;
  if (activeFilter !== 'all') filtered = filtered.filter(s => s.category === activeFilter);
  if (search) filtered = filtered.filter(s => s.name.toLowerCase().includes(search) || s.category.toLowerCase().includes(search));

  const list = document.getElementById('sub-list');
  const empty = document.getElementById('sub-empty');
  if (filtered.length === 0) {
    list.innerHTML = '';
    empty.style.display = 'flex';
  } else {
    empty.style.display = 'none';
    list.innerHTML = filtered.map(s => subCard(s)).join('');
  }
}

function setFilter(cat) {
  activeFilter = cat;
  renderSubs();
}
function filterByCategory(cat) {
  activeFilter = cat;
  showView('subscriptions');
}

// ─── CALENDAR VIEW ──────────────────────────────
function renderCalendar() {
  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  document.getElementById('cal-month-label').textContent =
    new Date(year, month, 1).toLocaleDateString('fr-FR', { month:'long', year:'numeric' }).replace(/^./, c => c.toUpperCase());

  const headers = ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];
  document.getElementById('cal-headers').innerHTML = headers.map(h => `<div class="cal-header">${h}</div>`).join('');

  const firstDay = new Date(year, month, 1).getDay();
  const offset = firstDay === 0 ? 6 : firstDay - 1;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();

  const renewalsByDay = {};
  subs.forEach(s => {
    if (!s.renewal) return;
    const d = new Date(s.renewal);
    if (d.getFullYear() === year && d.getMonth() === month) {
      const day = d.getDate();
      if (!renewalsByDay[day]) renewalsByDay[day] = [];
      renewalsByDay[day].push(s);
    }
  });

  let html = '';
  for (let i = 0; i < offset; i++) html += `<div class="cal-day empty"></div>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const isToday = d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
    const has = renewalsByDay[d];
    html += `<div class="cal-day ${has ? 'has-renewal' : ''} ${isToday ? 'today' : ''}" onclick="showDayDetail(${d})">
      ${d}${has ? '<div class="cal-dot"></div>' : ''}
    </div>`;
  }
  document.getElementById('cal-grid').innerHTML = html;
  document.getElementById('cal-detail').innerHTML = '';
}

function showDayDetail(day) {
  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  const daySubs = subs.filter(s => {
    if (!s.renewal) return false;
    const d = new Date(s.renewal);
    return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day;
  });
  if (daySubs.length === 0) return;
  const label = new Date(year, month, day).toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long' });
  document.getElementById('cal-detail').innerHTML = `
    <div class="section-title" style="margin-bottom:12px;">🗓 ${label.replace(/^./, c => c.toUpperCase())}</div>
    <div class="sub-grid">${daySubs.map(s => subCard(s)).join('')}</div>
  `;
}

function prevMonth() { calDate.setMonth(calDate.getMonth() - 1); renderCalendar(); }
function nextMonth() { calDate.setMonth(calDate.getMonth() + 1); renderCalendar(); }

// ─── ANALYTICS ──────────────────────────────────
function renderAnalytics() {
  const active = subs.filter(s => s.status === 'active');
  const monthly = active.reduce((a,s) => a + toMonthly(s), 0);
  const byFreq = {};
  subs.forEach(s => { byFreq[s.frequency] = (byFreq[s.frequency] || 0) + 1; });
  const freqLabel = { monthly:'Mensuel', annual:'Annuel', weekly:'Hebdomadaire', quarterly:'Trimestriel' };

  const sorted = [...active].sort((a,b) => toMonthly(b) - toMonthly(a));

  document.getElementById('analytics-content').innerHTML = `
    <div class="charts-grid">
      <div class="chart-card">
        <div class="section-title" style="margin-bottom:16px;">Top abonnements (€/mois)</div>
        ${sorted.slice(0,6).map(s => {
          const pct = monthly > 0 ? (toMonthly(s) / monthly * 100).toFixed(0) : 0;
          return `<div style="margin-bottom:14px;">
            <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px;">
              <span>${s.emoji} ${s.name}</span>
              <span style="color:${s.color};font-weight:700;">€${toMonthly(s).toFixed(2)}<span style="color:var(--text3);font-weight:400;"> · ${pct}%</span></span>
            </div>
            <div style="height:6px;background:var(--bg4);border-radius:3px;overflow:hidden;">
              <div style="height:100%;width:${pct}%;background:${s.color};border-radius:3px;transition:width 0.5s;"></div>
            </div>
          </div>`;
        }).join('')}
      </div>
      <div class="chart-card">
        <div class="section-title" style="margin-bottom:16px;">Répartition par fréquence</div>
        ${Object.entries(byFreq).map(([freq, count]) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:var(--bg3);border-radius:var(--radius-sm);margin-bottom:8px;">
            <span style="font-size:14px;font-weight:500;">${freqLabel[freq] || freq}</span>
            <div style="display:flex;align-items:center;gap:10px;">
              <span style="color:var(--text3);font-size:12px;">${count} abonnement${count > 1 ? 's' : ''}</span>
              <span style="background:var(--accent);color:white;font-size:11px;font-weight:700;padding:2px 8px;border-radius:20px;">${(count / subs.length * 100).toFixed(0)}%</span>
            </div>
          </div>
        `).join('')}
        <div style="margin-top:20px;padding:16px;background:var(--accent-glow);border-radius:var(--radius-sm);border:1px solid rgba(124,106,255,0.2);">
          <div style="font-size:12px;color:var(--accent2);font-weight:600;margin-bottom:4px;">TOTAL MENSUEL ESTIMÉ</div>
          <div style="font-family:'Syne',sans-serif;font-size:28px;font-weight:800;">€${monthly.toFixed(2)}</div>
          <div style="font-size:12px;color:var(--text3);margin-top:4px;">soit €${(monthly * 12).toFixed(2)} / an</div>
        </div>
      </div>
    </div>
    <div class="section-title" style="margin-bottom:12px;">Comparaison mensuel vs annuel</div>
    <div style="background:var(--bg2);border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;">
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead><tr style="background:var(--bg3);">
          <th style="padding:12px 16px;text-align:left;font-weight:700;color:var(--text2);">Abonnement</th>
          <th style="padding:12px 16px;text-align:right;font-weight:700;color:var(--text2);">Prix réel</th>
          <th style="padding:12px 16px;text-align:right;font-weight:700;color:var(--text2);">€/mois</th>
          <th style="padding:12px 16px;text-align:right;font-weight:700;color:var(--text2);">€/an</th>
          <th style="padding:12px 16px;text-align:right;font-weight:700;color:var(--text2);">Statut</th>
        </tr></thead>
        <tbody>${subs.map((s,i) => `<tr style="border-top:1px solid var(--border);${i%2===0?'':'background:var(--bg3)'}">
          <td style="padding:12px 16px;display:flex;align-items:center;gap:10px;">${s.emoji} <strong>${s.name}</strong></td>
          <td style="padding:12px 16px;text-align:right;">€${s.amount.toFixed(2)} / ${freqLabel[s.frequency]||s.frequency}</td>
          <td style="padding:12px 16px;text-align:right;font-weight:700;color:${s.color};">€${toMonthly(s).toFixed(2)}</td>
          <td style="padding:12px 16px;text-align:right;">€${(toMonthly(s)*12).toFixed(2)}</td>
          <td style="padding:12px 16px;text-align:right;"><span class="sub-status ${{active:'status-active',paused:'status-paused',cancelled:'status-cancelled'}[s.status]}">${{active:'Actif',paused:'Pause',cancelled:'Annulé'}[s.status]}</span></td>
        </tr>`).join('')}</tbody>
      </table>
    </div>
  `;
}

// ─── MODAL ──────────────────────────────────────
function buildEmojiGrid() {
  document.getElementById('emoji-grid').innerHTML = EMOJIS.map(e =>
    `<div class="emoji-opt ${e === selectedEmoji ? 'selected' : ''}" onclick="selectEmoji('${e}')">${e}</div>`
  ).join('');
}
function buildColorRow() {
  document.getElementById('color-row').innerHTML = COLORS.map(c =>
    `<div class="color-swatch ${c === selectedColor ? 'selected' : ''}" style="background:${c}" onclick="selectColor('${c}')"></div>`
  ).join('');
}
function selectEmoji(e) {
  selectedEmoji = e;
  document.querySelectorAll('.emoji-opt').forEach(el => el.classList.toggle('selected', el.textContent === e));
}
function selectColor(c) {
  selectedColor = c;
  document.querySelectorAll('.color-swatch').forEach(el => el.classList.toggle('selected', el.style.background === c));
}

function openModal(id = null) {
  editId = id;
  selectedEmoji = '📦'; selectedColor = '#7c6aff';
  document.getElementById('modal-title').textContent = id ? 'Modifier l\'abonnement' : 'Nouvel abonnement';
  if (id) {
    const s = subs.find(x => x.id === id);
    if (s) {
      selectedEmoji = s.emoji || '📦'; selectedColor = s.color || '#7c6aff';
      document.getElementById('f-name').value = s.name;
      document.getElementById('f-category').value = s.category;
      document.getElementById('f-status').value = s.status;
      document.getElementById('f-amount').value = s.amount;
      document.getElementById('f-frequency').value = s.frequency;
      document.getElementById('f-renewal').value = s.renewal || '';
      document.getElementById('f-notes').value = s.notes || '';
    }
  } else {
    document.getElementById('f-name').value = '';
    document.getElementById('f-category').value = 'Streaming';
    document.getElementById('f-status').value = 'active';
    document.getElementById('f-amount').value = '';
    document.getElementById('f-frequency').value = 'monthly';
    document.getElementById('f-renewal').value = '';
    document.getElementById('f-notes').value = '';
  }
  buildEmojiGrid(); buildColorRow();
  document.getElementById('modal').classList.add('open');
}
function editSub(id) { openModal(id); }
function closeModal() { document.getElementById('modal').classList.remove('open'); editId = null; }
function closeModalIfOverlay(e) { if (e.target === document.getElementById('modal')) closeModal(); }

function saveSub() {
  const name = document.getElementById('f-name').value.trim();
  const amount = parseFloat(document.getElementById('f-amount').value);
  if (!name) { document.getElementById('f-name').focus(); return; }
  if (isNaN(amount) || amount < 0) { document.getElementById('f-amount').focus(); return; }
  const sub = {
    id: editId || uid(),
    name, emoji: selectedEmoji, color: selectedColor,
    category: document.getElementById('f-category').value,
    status: document.getElementById('f-status').value,
    amount,
    frequency: document.getElementById('f-frequency').value,
    renewal: document.getElementById('f-renewal').value,
    notes: document.getElementById('f-notes').value.trim(),
  };
  if (editId) {
    const idx = subs.findIndex(s => s.id === editId);
    if (idx !== -1) subs[idx] = sub;
  } else {
    subs.push(sub);
  }
  save(); closeModal(); refreshCurrentView();
}

function deleteSub(id) {
  if (!confirm('Supprimer cet abonnement ?')) return;
  subs = subs.filter(s => s.id !== id);
  save(); refreshCurrentView();
}

function refreshCurrentView() {
  const active = document.querySelector('.view.active');
  if (!active) return;
  const id = active.id.replace('view-', '');
  if (id === 'dashboard') renderDashboard();
  if (id === 'subscriptions') renderSubs();
  if (id === 'calendar') renderCalendar();
  if (id === 'analytics') renderAnalytics();
}

// ─── THEME ──────────────────────────────────────
function toggleTheme() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  document.documentElement.setAttribute('data-theme', isDark ? 'light' : 'dark');
  document.getElementById('theme-label').textContent = isDark ? '🌙 Mode sombre' : '☀️ Mode clair';
  setTimeout(() => { renderPieChart(); renderBarChart(); }, 100);
}

// ─── EXPORT ─────────────────────────────────────
function exportCSV() {
  const header = 'Nom,Catégorie,Montant,Devise,Fréquence,Statut,Renouvellement,Notes\n';
  const rows = subs.map(s => `"${s.name}","${s.category}",${s.amount},EUR,${s.frequency},${s.status},"${s.renewal}","${s.notes}"`).join('\n');
  const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'hubo_export.csv';
  a.click();
}

// ─── INIT ────────────────────────────────────────
document.getElementById('nav-count').textContent = subs.length;
document.getElementById('theme-label').textContent = '☀️ Mode clair';
renderDashboard();
