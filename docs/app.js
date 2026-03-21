let DATA = null;
let RT = null; // Rating tools data
let FG = null; // Finance guide data

function statusClass(status) {
  if (status.includes('Published')) return 'published';
  if (status.includes('development')) return 'development';
  if (status.includes('Cancelled')) return 'cancelled';
  if (status.includes('Not planned')) return 'not-planned';
  return 'none';
}

function statusLabel(status) {
  if (!status) return 'No data';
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
Promise.all([
  fetch('data.json').then(r => r.json()),
  fetch('rating_tools.json').then(r => r.json()),
  fetch('finance_guide.json').then(r => r.json()),
]).then(([data, rt, fg]) => {
  DATA = data;
  RT = rt;
  FG = fg;
  renderDashboard();
  renderCountries();
  renderTaxonomies();
  renderRatingTools();
  renderFinance();
  renderCompare();
});

// ─── Dashboard ───
function renderDashboard() {
  const countries = DATA.cover_countries;
  const published = countries.filter(c => c.status.includes('Published')).length;
  const developing = countries.filter(c => c.status.includes('development')).length;
  const regions = [...new Set(countries.map(c => c.region))];
  const withData = DATA.taxonomies.filter(t => t.has_data).length;

  document.getElementById('stats-grid').innerHTML = `
    <div class="stat-card"><div class="stat-number">${countries.length}</div><div class="stat-label">Countries / Regions</div></div>
    <div class="stat-card"><div class="stat-number">${published}</div><div class="stat-label">Published Taxonomies</div></div>
    <div class="stat-card"><div class="stat-number">${developing}</div><div class="stat-label">Under Development</div></div>
    <div class="stat-card"><div class="stat-number">${regions.length}</div><div class="stat-label">Regions Covered</div></div>
    <div class="stat-card"><div class="stat-number">${RT ? RT.metadata.tools_assessed : 0}</div><div class="stat-label">Rating Tools Assessed</div></div>
  `;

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
    regionHtml += `<div class="region-bar">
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
  let startAngle = 0, paths = '';
  const donutColors = { 'Published / In force': '#2e7d32', 'Under development': '#f57f17', 'Cancelled': '#c62828', 'EU Taxonomy': '#1565c0', 'No data': '#e0e0e0' };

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
    legendHtml += `<div class="legend-item"><span class="legend-dot" style="background:${donutColors[status] || '#999'}"></span>${status} (${count})</div>`;
  }
  document.getElementById('status-chart').innerHTML = `<div class="status-donut-wrap">
    <svg class="donut" viewBox="0 0 180 180">${paths}<text x="90" y="86" text-anchor="middle" font-size="22" font-weight="700" fill="#333">${total}</text><text x="90" y="104" text-anchor="middle" font-size="10" fill="#777">countries</text></svg>
    <div class="status-legend">${legendHtml}</div></div>`;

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
  regions.forEach(r => { const o = document.createElement('option'); o.value = r; o.textContent = r; regionSelect.appendChild(o); });
  const statusSelect = document.getElementById('status-filter');
  statuses.forEach(s => { const o = document.createElement('option'); o.value = s; o.textContent = s; statusSelect.appendChild(o); });

  document.getElementById('country-search').addEventListener('input', filterCountries);
  regionSelect.addEventListener('change', filterCountries);
  statusSelect.addEventListener('change', filterCountries);
  document.querySelectorAll('#countries-table th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
      if (sortCol === th.dataset.sort) sortAsc = !sortAsc;
      else { sortCol = th.dataset.sort; sortAsc = true; }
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
  filtered.sort((a, b) => { let va = a[sortCol] || '', vb = b[sortCol] || ''; return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va); });
  document.getElementById('countries-tbody').innerHTML = filtered.map(c => {
    const cls = statusClass(c.status);
    const analysis = [c.scope1 === 'Yes' ? 'Scope 1' : c.scope1, c.scope2 ? 'Scope 2' : ''].filter(Boolean).join(', ');
    return `<tr><td><strong>${c.name}</strong></td><td>${c.region}</td><td><span class="status-badge ${cls}">${statusLabel(c.status)}</span></td><td>${c.wg_participant || '—'}</td><td>${c.gbc_in_wg ? 'Yes' : '—'}</td><td>${analysis || '—'}</td></tr>`;
  }).join('');
}

// ─── Taxonomies ───
function renderTaxonomies() {
  const grid = document.getElementById('taxonomy-grid');
  grid.innerHTML = DATA.taxonomies.map(t => {
    const tags = t.has_data
      ? `<span class="tag">${t.activities.length} activities</span><span class="tag">${t.env_objectives.length} env. objectives</span>`
      : `<span class="tag empty">Template only</span>`;
    return `<div class="taxonomy-card ${t.has_data ? 'has-data' : ''}" data-id="${t.id}"><h3>${t.name}</h3><div class="meta">${t.has_data ? t.taxonomy_name : 'No data entered yet'}</div><div class="tag-row">${tags}</div></div>`;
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
    detail.innerHTML = `<button class="back-btn" onclick="closeTaxonomyDetail()">Back to all taxonomies</button><h2>${t.name}</h2><p style="color:var(--text-light);margin-top:1rem;">This taxonomy sheet has not been filled in yet.</p>`;
    return;
  }

  let matrixHtml = '';
  if (t.activity_objective_matrix.length) {
    const objNames = t.env_objectives.map(o => o.name);
    matrixHtml = `<table class="matrix-table"><thead><tr><th>Activity</th>${objNames.map(o => `<th>${o}</th>`).join('')}</tr></thead><tbody>`;
    t.activity_objective_matrix.forEach(row => {
      matrixHtml += `<tr><td>${row.activity}</td>`;
      objNames.forEach(o => { matrixHtml += `<td>${row.objectives[o] ? '<span class="matrix-dot">&#x25CF;</span>' : ''}</td>`; });
      matrixHtml += '</tr>';
    });
    matrixHtml += '</tbody></table>';
  }

  function renderCriteria(items, title) {
    if (!items || !items.length) return '';
    let html = `<div class="criteria-section"><h3>${title}</h3>`;
    items.forEach(item => {
      html += `<div class="criteria-activity"><div class="criteria-activity-name">${item.activity}</div>`;
      for (const [obj, text] of Object.entries(item.by_objective)) {
        html += `<div class="criteria-obj"><div class="criteria-obj-name">${obj}</div><div class="criteria-obj-text">${text}</div></div>`;
      }
      html += '</div>';
    });
    return html + '</div>';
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
    ${matrixHtml ? '<h3 style="margin-top:1.5rem;">Activity x Objective Coverage</h3>' + matrixHtml : ''}
    ${renderCriteria(t.green_criteria, 'Significant Contribution / Green Criteria')}
    ${renderCriteria(t.transition_criteria, 'Transition Criteria')}
    ${renderCriteria(t.dnsh_criteria, 'Do No Significant Harm (DNSH) Criteria')}
    ${renderCriteria(t.social_safeguards, 'Social Criteria / Minimum Safeguards')}`;
}

function closeTaxonomyDetail() {
  document.getElementById('taxonomy-grid').style.display = '';
  document.getElementById('taxonomy-detail').style.display = 'none';
}

// ─── Rating Tools ───
const SCORE_LABELS = { 4: 'Fully aligned (mandatory)', 3: 'Aligned (scored/optional)', 2: 'Partially aligned', 1: 'Not aligned', 0: 'Not assessed' };
const SCORE_COLORS = { 4: '#2e7d32', 3: '#66bb6a', 2: '#ffb74d', 1: '#ef5350', 0: '#e0e0e0' };
const OVERALL_COLORS = { strong: '#2e7d32', moderate: '#e65100', limited: '#c62828', not_aligned: '#757575' };

function renderRatingTools() {
  if (!RT) return;

  // Populate country filter
  const allCountries = [...new Set([...RT.construction, ...RT.acquisition, ...RT.renovation].map(t => t.country))].sort();
  const countryFilter = document.getElementById('rt-country-filter');
  allCountries.forEach(c => { const o = document.createElement('option'); o.value = c; o.textContent = c; countryFilter.appendChild(o); });

  // Legend
  document.getElementById('heatmap-legend').innerHTML = [
    { score: 4, label: 'Fully aligned (mandatory)' },
    { score: 3, label: 'Aligned (scored)' },
    { score: 2, label: 'Partially aligned' },
    { score: 1, label: 'Not aligned' },
    { score: 0, label: 'Not assessed' },
  ].map(l => `<div class="hm-legend-item"><span class="hm-legend-swatch hm-${l.score}"></span>${l.label}</div>`).join('');

  // Event listeners
  document.getElementById('rt-activity-filter').addEventListener('change', renderHeatmap);
  document.getElementById('rt-country-filter').addEventListener('change', renderHeatmap);
  document.getElementById('rt-alignment-filter').addEventListener('change', renderHeatmap);

  renderHeatmap();
  renderObjectiveAlignment();
  renderKeyGaps();
}

function renderHeatmap() {
  const activity = document.getElementById('rt-activity-filter').value;
  const countryFilter = document.getElementById('rt-country-filter').value;
  const alignmentFilter = document.getElementById('rt-alignment-filter').value;

  const tools = RT[activity];
  const cols = RT.criteria_columns[activity];

  let filtered = tools;
  if (countryFilter) filtered = filtered.filter(t => t.country === countryFilter);
  if (alignmentFilter) filtered = filtered.filter(t => t.overall === alignmentFilter);

  const table = document.getElementById('heatmap-table');
  let html = `<thead><tr><th>Country</th><th>Rating Tool</th><th>Overall</th>`;
  cols.forEach(c => { html += `<th class="rotated">${c}</th>`; });
  html += '</tr></thead><tbody>';

  filtered.forEach(t => {
    html += `<tr><td>${t.country}</td><td>${t.tool}</td>`;
    html += `<td><span class="overall-badge ${t.overall}">${t.overall.charAt(0).toUpperCase() + t.overall.slice(1)}</span></td>`;
    t.scores.forEach((s, i) => {
      html += `<td><span class="hm-cell hm-${s}" title="${cols[i]}: ${SCORE_LABELS[s]}"></span></td>`;
    });
    html += '</tr>';
  });

  if (!filtered.length) {
    html += `<tr><td colspan="${cols.length + 3}" style="text-align:center;color:#999;padding:2rem;">No tools match the current filters.</td></tr>`;
  }

  html += '</tbody>';
  table.innerHTML = html;
}

function renderObjectiveAlignment() {
  const oa = RT.objective_alignment;
  const barColors = { strong: '#2e7d32', moderate: '#ff9800', limited: '#ef5350', not_aligned: '#bdbdbd' };
  const barWidths = { strong: '90%', moderate: '60%', limited: '30%', not_aligned: '10%' };

  let html = '<div style="margin-bottom:1rem;"><strong>Technical Screening Criteria (TSC)</strong></div>';
  for (const [obj, level] of Object.entries(oa.tsc)) {
    html += `<div class="obj-alignment-row">
      <div class="obj-alignment-label">${obj}</div>
      <div class="obj-alignment-bar" style="background:${barColors[level]};width:${barWidths[level]};opacity:0.8;border-radius:4px;display:flex;align-items:center;padding-left:8px;">
        <span style="color:white;font-size:0.75rem;font-weight:600;">${level.charAt(0).toUpperCase() + level.slice(1)}</span>
      </div>
    </div>`;
  }

  html += '<div style="margin:1.5rem 0 1rem;"><strong>Do No Significant Harm (DNSH)</strong></div>';
  for (const [obj, level] of Object.entries(oa.dnsh)) {
    html += `<div class="obj-alignment-row">
      <div class="obj-alignment-label">${obj}</div>
      <div class="obj-alignment-bar" style="background:${barColors[level]};width:${barWidths[level]};opacity:0.8;border-radius:4px;display:flex;align-items:center;padding-left:8px;">
        <span style="color:white;font-size:0.75rem;font-weight:600;">${level.charAt(0).toUpperCase() + level.slice(1)}</span>
      </div>
    </div>`;
  }

  document.getElementById('obj-alignment-chart').innerHTML = html;
}

function renderKeyGaps() {
  document.getElementById('key-gaps-list').innerHTML = RT.key_gaps.map(g => `<li>${g}</li>`).join('');
}

// ─── Compare ───
let selectedCompare = new Set();
let selectedToolsCompare = new Set();

function renderCompare() {
  const selector = document.getElementById('compare-selector');

  // Taxonomy buttons
  let html = '<div style="margin-bottom:0.5rem;font-size:0.8rem;font-weight:600;color:var(--text-light);">TAXONOMIES</div>';
  html += DATA.taxonomies.map(t => {
    const disabled = !t.has_data ? 'disabled' : '';
    return `<button class="compare-btn" data-id="${t.id}" data-type="taxonomy" ${disabled}>${t.name}${!t.has_data ? ' (no data)' : ''}</button>`;
  }).join('');

  // Rating tool buttons (unique tool names from all activities)
  if (RT) {
    const uniqueTools = [];
    const seen = new Set();
    [...RT.construction, ...RT.acquisition, ...RT.renovation].forEach(t => {
      const key = t.country + '|' + t.tool;
      if (!seen.has(key)) { seen.add(key); uniqueTools.push(t); }
    });

    html += '<div style="margin:1rem 0 0.5rem;font-size:0.8rem;font-weight:600;color:var(--text-light);">RATING TOOLS (ASEAN Alignment)</div>';
    html += uniqueTools.map(t => {
      return `<button class="compare-btn" data-id="${t.country}|${t.tool}" data-type="tool">${t.tool}</button>`;
    }).join('');
  }

  selector.innerHTML = html;

  selector.querySelectorAll('.compare-btn:not([disabled])').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      const type = btn.dataset.type;
      const set = type === 'taxonomy' ? selectedCompare : selectedToolsCompare;
      if (set.has(id)) { set.delete(id); btn.classList.remove('selected'); }
      else { set.add(id); btn.classList.add('selected'); }
      renderCompareResult();
    });
  });
}

function renderCompareResult() {
  const result = document.getElementById('compare-result');
  const totalSelected = selectedCompare.size + selectedToolsCompare.size;

  if (totalSelected < 2) {
    result.innerHTML = '<p style="color:var(--text-light);">Select at least 2 items above to compare.</p>';
    return;
  }

  let html = '';

  // Taxonomy comparison
  if (selectedCompare.size >= 2) {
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

    html += `<h3 style="margin:1rem 0 0.75rem;">Taxonomy Comparison</h3>`;
    html += `<table class="compare-table"><thead><tr><th></th>${selected.map(t => `<th>${t.name}</th>`).join('')}</tr></thead><tbody>`;
    fields.forEach(f => {
      if (f.section) { html += `<tr><td class="section-header" colspan="${selected.length + 1}">${f.section}</td></tr>`; return; }
      html += `<tr><td class="row-label">${f.label}</td>`;
      selected.forEach(t => {
        let val = f.format ? f.format(t[f.key]) : (t[f.key] || '');
        html += `<td class="${val ? '' : 'empty'}">${val || '—'}</td>`;
      });
      html += '</tr>';
    });

    // Activity coverage
    html += `<tr><td class="section-header" colspan="${selected.length + 1}">Activity x Objective Coverage</td></tr>`;
    const allActivities = [...new Set(selected.flatMap(t => t.activity_objective_matrix.map(m => m.activity)))];
    const allObjectives = [...new Set(selected.flatMap(t => t.env_objectives.map(o => o.name)))];
    if (allActivities.length) {
      allActivities.forEach(activity => {
        html += `<tr><td class="row-label">${activity}</td>`;
        selected.forEach(t => {
          const row = t.activity_objective_matrix.find(m => m.activity === activity);
          if (row) {
            const covered = allObjectives.filter(o => row.objectives[o]);
            html += `<td>${covered.length ? covered.map(o => '<span class="matrix-dot">&#x25CF;</span> ' + o).join('<br>') : '—'}</td>`;
          } else { html += '<td class="empty">Not covered</td>'; }
        });
        html += '</tr>';
      });
    }
    html += '</tbody></table>';
  }

  // Rating tool comparison
  if (selectedToolsCompare.size >= 2 && RT) {
    const toolKeys = [...selectedToolsCompare];
    html += `<h3 style="margin:1.5rem 0 0.75rem;">Rating Tool Comparison (ASEAN Taxonomy Alignment)</h3>`;

    for (const activityType of ['construction', 'acquisition', 'renovation']) {
      const activityLabel = { construction: 'Construction of New Buildings', acquisition: 'Acquisition / Ownership', renovation: 'Renovation of Existing Buildings' }[activityType];
      const cols = RT.criteria_columns[activityType];
      const toolsInActivity = toolKeys.map(key => {
        const [country, tool] = key.split('|');
        return RT[activityType].find(t => t.country === country && t.tool === tool);
      }).filter(Boolean);

      if (!toolsInActivity.length) continue;

      html += `<div style="margin:1rem 0 0.5rem;font-weight:600;">${activityLabel}</div>`;
      html += `<table class="compare-table"><thead><tr><th>Criteria</th>${toolsInActivity.map(t => `<th>${t.tool}</th>`).join('')}</tr></thead><tbody>`;

      // Overall
      html += `<tr><td class="row-label">Overall Alignment</td>`;
      toolsInActivity.forEach(t => {
        html += `<td><span class="overall-badge ${t.overall}">${t.overall.charAt(0).toUpperCase() + t.overall.slice(1)}</span></td>`;
      });
      html += '</tr>';

      // Each criteria
      cols.forEach((col, i) => {
        html += `<tr><td class="row-label">${col}</td>`;
        toolsInActivity.forEach(t => {
          const s = t.scores[i];
          html += `<td><span class="hm-cell hm-${s}" style="display:inline-block;vertical-align:middle;margin-right:4px;"></span> ${SCORE_LABELS[s]}</td>`;
        });
        html += '</tr>';
      });
      html += '</tbody></table>';
    }
  }

  // Cross comparison: taxonomy + tool
  if (selectedCompare.size >= 1 && selectedToolsCompare.size >= 1) {
    html += `<h3 style="margin:1.5rem 0 0.75rem;">Taxonomy vs Rating Tool Cross-Reference</h3>`;
    html += `<p style="color:var(--text-light);font-size:0.85rem;">Shows how selected rating tools align with selected taxonomy criteria.</p>`;

    const taxonomies = [...selectedCompare].map(id => DATA.taxonomies.find(t => t.id === id)).filter(Boolean);
    const toolKeys = [...selectedToolsCompare];
    const toolsForConstruction = toolKeys.map(key => {
      const [country, tool] = key.split('|');
      return RT.construction.find(t => t.country === country && t.tool === tool);
    }).filter(Boolean);

    if (taxonomies.length && toolsForConstruction.length) {
      html += `<table class="compare-table"><thead><tr><th></th>`;
      taxonomies.forEach(t => { html += `<th>${t.name} (Taxonomy)</th>`; });
      toolsForConstruction.forEach(t => { html += `<th>${t.tool} (Tool)</th>`; });
      html += '</tr></thead><tbody>';

      const crossFields = ['Environmental Objectives', 'Activities Covered', 'Climate Mitigation', 'Climate Adaptation', 'Social Criteria'];
      crossFields.forEach(field => {
        html += `<tr><td class="row-label">${field}</td>`;
        taxonomies.forEach(t => {
          if (field === 'Environmental Objectives') html += `<td>${t.env_objectives.map(o => o.name).join('<br>') || '—'}</td>`;
          else if (field === 'Activities Covered') html += `<td>${t.activities.map(a => a.name).join('<br>') || '—'}</td>`;
          else if (field === 'Climate Mitigation') html += `<td>${t.green_criteria.length ? 'Detailed criteria defined' : '—'}</td>`;
          else if (field === 'Climate Adaptation') html += `<td>${t.dnsh_criteria.length ? 'DNSH criteria defined' : '—'}</td>`;
          else if (field === 'Social Criteria') html += `<td>${t.social_criteria || '—'}</td>`;
        });
        toolsForConstruction.forEach(t => {
          const cols = RT.criteria_columns.construction;
          if (field === 'Environmental Objectives') html += `<td>Assessed against 4 ASEAN EOs</td>`;
          else if (field === 'Activities Covered') html += `<td>Construction of new buildings</td>`;
          else if (field === 'Climate Mitigation') {
            const s = t.scores[0];
            html += `<td><span class="hm-cell hm-${s}" style="display:inline-block;vertical-align:middle;margin-right:4px;"></span> ${SCORE_LABELS[s]}</td>`;
          }
          else if (field === 'Climate Adaptation') {
            const s = t.scores[1];
            html += `<td><span class="hm-cell hm-${s}" style="display:inline-block;vertical-align:middle;margin-right:4px;"></span> ${SCORE_LABELS[s]}</td>`;
          }
          else if (field === 'Social Criteria') html += `<td>Via ASEAN social safeguards</td>`;
        });
        html += '</tr>';
      });
      html += '</tbody></table>';
    }
  }

  result.innerHTML = html || '<p style="color:var(--text-light);">Select at least 2 items of the same type, or mix taxonomies and tools for cross-reference.</p>';
}

// ─── Sustainable Finance ───
function renderFinance() {
  if (!FG) return;
  renderTaxonomyLandscape();
  renderFinanceAlignment();
  renderImpactIndicators();
  renderCaseStudies();
  document.getElementById('fin-activity-filter').addEventListener('change', renderFinanceAlignment);
}

function renderTaxonomyLandscape() {
  const tools = ['BREEAM', 'Green Mark', 'Green Star', 'LEED', 'HQE'];
  const envObjs = ['climate_mitigation', 'climate_adaptation', 'water', 'circular_economy', 'pollution', 'biodiversity'];
  const envLabels = ['Climate Mitigation', 'Climate Adaptation', 'Water', 'Circular Economy', 'Pollution', 'Biodiversity'];

  let html = '<thead><tr><th>Taxonomy</th><th>Year</th><th>System</th>';
  html += '<th>New</th><th>Acq.</th><th>Reno.</th>';
  envLabels.forEach(l => { html += `<th class="rotated">${l}</th>`; });
  tools.forEach(t => { html += `<th class="rotated">${t}</th>`; });
  html += '<th>Notes</th></tr></thead><tbody>';

  FG.taxonomies_comparison.forEach(t => {
    html += `<tr><td>${t.name}</td><td>${t.year}</td><td>${t.system}</td>`;
    html += `<td>${t.activities.new_construction ? '<span class="tax-check">&#10003;</span>' : '<span class="tax-cross">—</span>'}</td>`;
    html += `<td>${t.activities.acquisition ? '<span class="tax-check">&#10003;</span>' : '<span class="tax-cross">—</span>'}</td>`;
    html += `<td>${t.activities.renovation ? '<span class="tax-check">&#10003;</span>' : '<span class="tax-cross">—</span>'}</td>`;
    envObjs.forEach(eo => {
      html += `<td>${t.env_objectives[eo] ? '<span class="tax-check">&#10003;</span>' : '<span class="tax-cross">—</span>'}</td>`;
    });
    tools.forEach(tool => {
      html += `<td>${t.tools[tool] ? '<span class="tax-check">&#10003;</span>' : '<span class="tax-cross">—</span>'}</td>`;
    });
    html += `<td style="font-size:0.7rem;max-width:150px;">${t.notes}</td></tr>`;
  });

  html += '</tbody>';
  document.getElementById('taxonomy-landscape-table').innerHTML = html;
}

function renderFinanceAlignment() {
  const activity = document.getElementById('fin-activity-filter').value;
  const data = FG[activity];
  if (!data) return;

  const fwCriteria = FG.framework_criteria;
  const gbpCols = fwCriteria['Green Bond/Loan Principles'];
  const euCols = fwCriteria['EU Taxonomy'];
  const cbiCols = fwCriteria['Climate Bonds Standard'];

  const scoreMap = { aligned: 4, conditional: 2, not_aligned: 1 };

  let html = '<thead><tr><th>Rating Tool</th>';
  html += `<th colspan="${gbpCols.length}" style="background:#e3f2fd;text-align:center;">Green Bond/Loan Principles</th>`;
  html += `<th colspan="${euCols.length}" style="background:#e8f5e9;text-align:center;">EU Taxonomy</th>`;
  html += `<th colspan="${cbiCols.length}" style="background:#fff3e0;text-align:center;">Climate Bonds</th>`;
  html += '</tr><tr><th></th>';
  gbpCols.forEach(c => { html += `<th class="rotated" style="background:#e3f2fd;">${c}</th>`; });
  euCols.forEach(c => { html += `<th class="rotated" style="background:#e8f5e9;">${c}</th>`; });
  cbiCols.forEach(c => { html += `<th class="rotated" style="background:#fff3e0;">${c}</th>`; });
  html += '</tr></thead><tbody>';

  data.forEach(t => {
    html += `<tr><td>${t.tool}</td>`;
    t.gbp.forEach(v => { html += `<td><span class="hm-cell hm-${scoreMap[v]}" title="${v}"></span></td>`; });
    t.eu.forEach(v => { html += `<td><span class="hm-cell hm-${scoreMap[v]}" title="${v}"></span></td>`; });
    t.cbi.forEach(v => { html += `<td><span class="hm-cell hm-${scoreMap[v]}" title="${v}"></span></td>`; });
    html += '</tr>';
  });

  html += '</tbody>';
  document.getElementById('finance-alignment-table').innerHTML = html;
}

function renderImpactIndicators() {
  document.getElementById('impact-indicators').innerHTML = FG.impact_indicators.map(cat =>
    `<div class="indicator-category"><h4>${cat.category}</h4><ul>${cat.measures.map(m => `<li>${m}</li>`).join('')}</ul></div>`
  ).join('');
}

function renderCaseStudies() {
  document.getElementById('case-studies-grid').innerHTML = '<div class="case-study-grid">' + FG.case_studies.map(cs =>
    `<div class="case-study-card">
      <h4>${cs.entity}</h4>
      <div class="cs-meta">${cs.location} &mdash; ${cs.type}</div>
      <div class="cs-cert">${cs.certification}</div>
      <div class="cs-meta">${cs.framework}</div>
      <div class="cs-highlights">${cs.highlights}</div>
    </div>`
  ).join('') + '</div>';
}
