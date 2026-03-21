let DATA = null;

const STATUS_COLORS = {
  'Published / In force': '#2e7d32',
  'Under development': '#f57f17',
  'Cancelled': '#c62828',
  'Not planned': '#757575',
  '': '#cccccc',
};

const STATUS_CLASSES = {
  'Published / In force': 'published',
  'Under development': 'development',
  'Cancelled': 'cancelled',
  'Not planned': 'not-planned',
  '': 'none',
};

function statusClass(status) {
  if (status.includes('Published')) return 'published';
  if (status.includes('development')) return 'development';
  if (status.includes('Cancelled')) return 'cancelled';
  if (status.includes('Not planned')) return 'not-planned';
  return 'none';
}

function statusLabel(status) {
  if (!status) return 'No data';
  if (status === 'EU Taxonomy') return 'EU Taxonomy';
  return status;
}

// ─── Navigation ───
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('view-' + btn.dataset.view).classList.add('active');
  });
});

// ─── Load Data ───
fetch('data.json')
  .then(r => r.json())
  .then(data => {
    DATA = data;
    renderDashboard();
    renderCountries();
    renderTaxonomies();
    renderCompare();
  });

// ─── Dashboard ───
function renderDashboard() {
  const countries = DATA.cover_countries;
  const published = countries.filter(c => c.status.includes('Published')).length;
  const euTaxonomyCount = countries.filter(c => c.scope1 === 'EU Taxonomy').length;
  const developing = countries.filter(c => c.status.includes('development')).length;
  const regions = [...new Set(countries.map(c => c.region))];
  const withData = DATA.taxonomies.filter(t => t.has_data).length;

  document.getElementById('stats-grid').innerHTML = `
    <div class="stat-card"><div class="stat-number">${countries.length}</div><div class="stat-label">Countries / Regions</div></div>
    <div class="stat-card"><div class="stat-number">${published}</div><div class="stat-label">Published Taxonomies</div></div>
    <div class="stat-card"><div class="stat-number">${developing}</div><div class="stat-label">Under Development</div></div>
    <div class="stat-card"><div class="stat-number">${regions.length}</div><div class="stat-label">Regions Covered</div></div>
    <div class="stat-card"><div class="stat-number">${withData}</div><div class="stat-label">Detailed Analyses</div></div>
  `;

  // Region chart
  const regionData = {};
  countries.forEach(c => {
    if (!regionData[c.region]) regionData[c.region] = { published: 0, development: 0, cancelled: 0, other: 0, total: 0 };
    const rd = regionData[c.region];
    rd.total++;
    if (c.status.includes('Published') || c.scope1 === 'EU Taxonomy') rd.published++;
    else if (c.status.includes('development')) rd.development++;
    else if (c.status.includes('Cancelled')) rd.cancelled++;
    else rd.other++;
  });

  const maxTotal = Math.max(...Object.values(regionData).map(r => r.total));
  let regionHtml = '';
  for (const [region, rd] of Object.entries(regionData)) {
    const pct = (n) => (n / maxTotal * 100).toFixed(1);
    regionHtml += `
      <div class="region-bar">
        <div class="region-bar-label">${region}</div>
        <div class="region-bar-track">
          ${rd.published ? `<div class="region-bar-segment" style="width:${pct(rd.published)}%;background:var(--published)" title="Published: ${rd.published}">${rd.published}</div>` : ''}
          ${rd.development ? `<div class="region-bar-segment" style="width:${pct(rd.development)}%;background:var(--development)" title="Under development: ${rd.development}">${rd.development}</div>` : ''}
          ${rd.cancelled ? `<div class="region-bar-segment" style="width:${pct(rd.cancelled)}%;background:var(--cancelled)" title="Cancelled: ${rd.cancelled}">${rd.cancelled}</div>` : ''}
          ${rd.other ? `<div class="region-bar-segment" style="width:${pct(rd.other)}%;background:#ccc" title="No data: ${rd.other}">${rd.other}</div>` : ''}
        </div>
        <div class="region-bar-count">${rd.total}</div>
      </div>`;
  }
  document.getElementById('region-chart').innerHTML = regionHtml;

  // Status donut
  const statusCounts = {};
  countries.forEach(c => {
    let s = c.status || 'No data';
    if (c.scope1 === 'EU Taxonomy' && !c.status.includes('Published')) s = 'EU Taxonomy';
    statusCounts[s] = (statusCounts[s] || 0) + 1;
  });

  const total = countries.length;
  let startAngle = 0;
  let paths = '';
  const donutColors = {
    'Published / In force': '#2e7d32',
    'Under development': '#f57f17',
    'Cancelled': '#c62828',
    'EU Taxonomy': '#1565c0',
    'No data': '#e0e0e0',
  };

  for (const [status, count] of Object.entries(statusCounts)) {
    const angle = (count / total) * 360;
    const endAngle = startAngle + angle;
    const largeArc = angle > 180 ? 1 : 0;
    const r = 70, cx = 90, cy = 90, ir = 45;

    const x1o = cx + r * Math.cos((startAngle - 90) * Math.PI / 180);
    const y1o = cy + r * Math.sin((startAngle - 90) * Math.PI / 180);
    const x2o = cx + r * Math.cos((endAngle - 90) * Math.PI / 180);
    const y2o = cy + r * Math.sin((endAngle - 90) * Math.PI / 180);
    const x1i = cx + ir * Math.cos((endAngle - 90) * Math.PI / 180);
    const y1i = cy + ir * Math.sin((endAngle - 90) * Math.PI / 180);
    const x2i = cx + ir * Math.cos((startAngle - 90) * Math.PI / 180);
    const y2i = cy + ir * Math.sin((startAngle - 90) * Math.PI / 180);

    const color = donutColors[status] || '#999';
    paths += `<path d="M ${x1o} ${y1o} A ${r} ${r} 0 ${largeArc} 1 ${x2o} ${y2o} L ${x1i} ${y1i} A ${ir} ${ir} 0 ${largeArc} 0 ${x2i} ${y2i} Z" fill="${color}"><title>${status}: ${count}</title></path>`;
    startAngle = endAngle;
  }

  let legendHtml = '';
  for (const [status, count] of Object.entries(statusCounts)) {
    const color = donutColors[status] || '#999';
    legendHtml += `<div class="legend-item"><span class="legend-dot" style="background:${color}"></span>${status} (${count})</div>`;
  }

  document.getElementById('status-chart').innerHTML = `
    <div class="status-donut-wrap">
      <svg class="donut" viewBox="0 0 180 180">${paths}<text x="90" y="86" text-anchor="middle" font-size="22" font-weight="700" fill="#333">${total}</text><text x="90" y="104" text-anchor="middle" font-size="10" fill="#777">countries</text></svg>
      <div class="status-legend">${legendHtml}</div>
    </div>`;

  // Country grid
  let chipHtml = '';
  countries.forEach(c => {
    let cls = statusClass(c.status);
    if (c.scope1 === 'EU Taxonomy') cls = 'published';
    chipHtml += `<div class="country-chip ${cls}" title="${c.status || 'No data'}">${c.name}</div>`;
  });
  document.getElementById('country-map-grid').innerHTML = chipHtml;
}

// ─── Countries Table ───
let sortCol = 'name', sortAsc = true;

function renderCountries() {
  const countries = DATA.cover_countries;
  const regions = [...new Set(countries.map(c => c.region))].sort();
  const statuses = [...new Set(countries.map(c => c.status).filter(Boolean))].sort();

  const regionSelect = document.getElementById('region-filter');
  regions.forEach(r => {
    const opt = document.createElement('option');
    opt.value = r; opt.textContent = r;
    regionSelect.appendChild(opt);
  });

  const statusSelect = document.getElementById('status-filter');
  statuses.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s; opt.textContent = s;
    statusSelect.appendChild(opt);
  });

  document.getElementById('country-search').addEventListener('input', filterCountries);
  regionSelect.addEventListener('change', filterCountries);
  statusSelect.addEventListener('change', filterCountries);

  document.querySelectorAll('#countries-table th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
      const col = th.dataset.sort;
      if (sortCol === col) sortAsc = !sortAsc;
      else { sortCol = col; sortAsc = true; }
      filterCountries();
    });
  });

  filterCountries();
}

function filterCountries() {
  const search = document.getElementById('country-search').value.toLowerCase();
  const region = document.getElementById('region-filter').value;
  const status = document.getElementById('status-filter').value;

  let filtered = DATA.cover_countries.filter(c => {
    if (search && !c.name.toLowerCase().includes(search) && !c.wg_participant.toLowerCase().includes(search)) return false;
    if (region && c.region !== region) return false;
    if (status && c.status !== status) return false;
    return true;
  });

  filtered.sort((a, b) => {
    let va = a[sortCol] || '', vb = b[sortCol] || '';
    return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
  });

  const tbody = document.getElementById('countries-tbody');
  tbody.innerHTML = filtered.map(c => {
    const cls = statusClass(c.status);
    const analysis = [c.scope1 === 'Yes' ? 'Scope 1' : c.scope1, c.scope2 ? 'Scope 2' : ''].filter(Boolean).join(', ');
    return `<tr>
      <td><strong>${c.name}</strong></td>
      <td>${c.region}</td>
      <td><span class="status-badge ${cls}">${statusLabel(c.status)}</span></td>
      <td>${c.wg_participant || '—'}</td>
      <td>${c.gbc_in_wg ? 'Yes' : '—'}</td>
      <td>${analysis || '—'}</td>
    </tr>`;
  }).join('');
}

// ─── Taxonomies ───
function renderTaxonomies() {
  const grid = document.getElementById('taxonomy-grid');
  grid.innerHTML = DATA.taxonomies.map(t => {
    const tags = t.has_data
      ? `<span class="tag">${t.activities.length} activities</span><span class="tag">${t.env_objectives.length} env. objectives</span>`
      : `<span class="tag empty">Template only</span>`;
    return `<div class="taxonomy-card ${t.has_data ? 'has-data' : ''}" data-id="${t.id}">
      <h3>${t.name}</h3>
      <div class="meta">${t.has_data ? t.taxonomy_name : 'No data entered yet'}</div>
      <div class="tag-row">${tags}</div>
    </div>`;
  }).join('');

  grid.querySelectorAll('.taxonomy-card').forEach(card => {
    card.addEventListener('click', () => showTaxonomyDetail(card.dataset.id));
  });
}

function showTaxonomyDetail(id) {
  const t = DATA.taxonomies.find(tx => tx.id === id);
  if (!t) return;

  document.getElementById('taxonomy-grid').style.display = 'none';
  const detail = document.getElementById('taxonomy-detail');
  detail.style.display = 'block';

  if (!t.has_data) {
    detail.innerHTML = `
      <button class="back-btn" onclick="closeTaxonomyDetail()">Back to all taxonomies</button>
      <h2>${t.name}</h2>
      <p style="color:var(--text-light);margin-top:1rem;">This taxonomy sheet has not been filled in yet. It currently exists as an empty template in the database.</p>`;
    return;
  }

  // Build matrix table
  let matrixHtml = '';
  if (t.activity_objective_matrix.length) {
    const objNames = t.env_objectives.map(o => o.name);
    matrixHtml = `<table class="matrix-table"><thead><tr><th>Activity</th>${objNames.map(o => `<th>${o}</th>`).join('')}</tr></thead><tbody>`;
    t.activity_objective_matrix.forEach(row => {
      matrixHtml += `<tr><td>${row.activity}</td>`;
      objNames.forEach(o => {
        matrixHtml += `<td>${row.objectives[o] ? '<span class="matrix-dot">&#x25CF;</span>' : ''}</td>`;
      });
      matrixHtml += '</tr>';
    });
    matrixHtml += '</tbody></table>';
  }

  // Build criteria sections
  function renderCriteria(items, title) {
    if (!items.length) return '';
    let html = `<div class="criteria-section"><h3>${title}</h3>`;
    items.forEach(item => {
      html += `<div class="criteria-activity"><div class="criteria-activity-name">${item.activity}</div>`;
      for (const [obj, text] of Object.entries(item.by_objective)) {
        html += `<div class="criteria-obj"><div class="criteria-obj-name">${obj}</div><div class="criteria-obj-text">${text}</div></div>`;
      }
      html += '</div>';
    });
    html += '</div>';
    return html;
  }

  detail.innerHTML = `
    <button class="back-btn" onclick="closeTaxonomyDetail()">Back to all taxonomies</button>
    <h2>${t.taxonomy_name || t.name}</h2>
    <div class="detail-grid">
      <div>
        <div class="detail-field"><div class="detail-label">Publication Date</div><div class="detail-value">${t.publication_date || '—'}</div></div>
        <div class="detail-field"><div class="detail-label">Languages</div><div class="detail-value">${t.languages || '—'}</div></div>
        <div class="detail-field"><div class="detail-label">Geographical Coverage</div><div class="detail-value">${t.geographical_coverage || '—'}</div></div>
      </div>
      <div>
        <div class="detail-field"><div class="detail-label">Alignment Levels</div><div class="detail-value">${t.alignment_levels || '—'}</div></div>
        <div class="detail-field"><div class="detail-label">Layers</div><div class="detail-value">${t.layers || '—'}</div></div>
        <div class="detail-field"><div class="detail-label">Social Criteria</div><div class="detail-value">${t.social_criteria || '—'} ${t.social_criteria_how ? '— ' + t.social_criteria_how : ''}</div></div>
      </div>
    </div>
    <div class="detail-field"><div class="detail-label">Reference Policy</div><div class="detail-value">${t.env_objectives_policy || '—'}</div></div>
    <div class="detail-field"><div class="detail-label">Activity Classification Reference</div><div class="detail-value">${t.activity_reference || '—'}</div></div>

    <h3 style="margin-top:1.5rem;">Economic Activities</h3>
    <ul style="margin:0.5rem 0 0 1.2rem;">${t.activities.map(a => `<li>${a.name}</li>`).join('')}</ul>

    <h3 style="margin-top:1.5rem;">Environmental Objectives</h3>
    <ul style="margin:0.5rem 0 0 1.2rem;">${t.env_objectives.map(o => `<li>${o.name}${o.ref ? ' <small style="color:var(--text-light)">(' + o.ref + ')</small>' : ''}</li>`).join('')}</ul>

    ${matrixHtml ? '<h3 style="margin-top:1.5rem;">Activity × Objective Coverage</h3>' + matrixHtml : ''}

    ${renderCriteria(t.green_criteria, 'Significant Contribution / Green Criteria')}
    ${renderCriteria(t.transition_criteria, 'Transition Criteria')}
    ${renderCriteria(t.dnsh_criteria, 'Do No Significant Harm (DNSH) Criteria')}
    ${renderCriteria(t.social_safeguards, 'Social Criteria / Minimum Safeguards')}
  `;
}

function closeTaxonomyDetail() {
  document.getElementById('taxonomy-grid').style.display = '';
  document.getElementById('taxonomy-detail').style.display = 'none';
}

// ─── Compare ───
let selectedCompare = new Set();

function renderCompare() {
  const selector = document.getElementById('compare-selector');
  selector.innerHTML = DATA.taxonomies.map(t => {
    const disabled = !t.has_data ? 'disabled' : '';
    return `<button class="compare-btn" data-id="${t.id}" ${disabled}>${t.name}${!t.has_data ? ' (no data)' : ''}</button>`;
  }).join('');

  selector.querySelectorAll('.compare-btn:not([disabled])').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      if (selectedCompare.has(id)) {
        selectedCompare.delete(id);
        btn.classList.remove('selected');
      } else {
        selectedCompare.add(id);
        btn.classList.add('selected');
      }
      renderCompareResult();
    });
  });
}

function renderCompareResult() {
  const result = document.getElementById('compare-result');
  if (selectedCompare.size < 2) {
    result.innerHTML = '<p style="color:var(--text-light);">Select at least 2 taxonomies above.</p>';
    return;
  }

  const selected = [...selectedCompare].map(id => DATA.taxonomies.find(t => t.id === id)).filter(Boolean);

  const fields = [
    { section: 'General Information' },
    { key: 'taxonomy_name', label: 'Taxonomy Name' },
    { key: 'publication_date', label: 'Publication Date' },
    { key: 'languages', label: 'Languages' },
    { key: 'geographical_coverage', label: 'Geographical Coverage' },
    { section: 'Green Investment Approach' },
    { key: 'alignment_levels', label: 'Alignment Levels' },
    { key: 'layers', label: 'Layers' },
    { key: 'activity_reference', label: 'Activity Classification' },
    { key: 'env_objectives_policy', label: 'Reference Policy' },
    { key: 'social_criteria', label: 'Social Criteria Included' },
    { key: 'social_criteria_how', label: 'Social Criteria Details' },
    { section: 'Scope' },
    { key: 'activities', label: 'Economic Activities', format: v => v.length ? v.map(a => a.name).join('<br>') : '—' },
    { key: 'env_objectives', label: 'Environmental Objectives', format: v => v.length ? v.map(o => o.name).join('<br>') : '—' },
  ];

  let html = `<table class="compare-table"><thead><tr><th></th>${selected.map(t => `<th>${t.name}</th>`).join('')}</tr></thead><tbody>`;

  fields.forEach(f => {
    if (f.section) {
      html += `<tr><td class="section-header" colspan="${selected.length + 1}">${f.section}</td></tr>`;
      return;
    }
    html += `<tr><td class="row-label">${f.label}</td>`;
    selected.forEach(t => {
      let val = t[f.key];
      if (f.format) val = f.format(val);
      else val = val || '';
      html += `<td class="${val ? '' : 'empty'}">${val || '—'}</td>`;
    });
    html += '</tr>';
  });

  // Activity coverage comparison
  html += `<tr><td class="section-header" colspan="${selected.length + 1}">Activity × Objective Coverage</td></tr>`;
  const allActivities = [...new Set(selected.flatMap(t => t.activity_objective_matrix.map(m => m.activity)))];
  const allObjectives = [...new Set(selected.flatMap(t => t.env_objectives.map(o => o.name)))];

  if (allActivities.length && allObjectives.length) {
    allActivities.forEach(activity => {
      html += `<tr><td class="row-label">${activity}</td>`;
      selected.forEach(t => {
        const row = t.activity_objective_matrix.find(m => m.activity === activity);
        if (row) {
          const covered = allObjectives.filter(o => row.objectives[o]);
          html += `<td>${covered.length ? covered.map(o => '<span class="matrix-dot">&#x25CF;</span> ' + o).join('<br>') : '—'}</td>`;
        } else {
          html += '<td class="empty">Not covered</td>';
        }
      });
      html += '</tr>';
    });
  }

  html += '</tbody></table>';
  result.innerHTML = html;
}
