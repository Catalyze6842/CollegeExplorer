function money(value) {
  if (value === null || value === undefined || value === '') return 'N/A';
  return Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}
function number(value) {
  if (value === null || value === undefined || value === '') return 'N/A';
  return Number(value).toLocaleString();
}
function percent(value) {
  if (value === null || value === undefined || value === '') return 'N/A';
  return `${Math.round(Number(value) * 100)}%`;
}
async function fetchJSON(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.details || data.error || `Request failed: ${response.status}`);
  return data;
}
async function loadSaved() {
  const status = document.querySelector('#savedStatus');
  const list = document.querySelector('#savedList');
  try {
    status.textContent = 'Loading saved schools...';
    const data = await fetchJSON('/api/saved');
    const schools = data.results || [];
    status.textContent = `${schools.length} saved school(s).`;
    list.innerHTML = '';
    if (!schools.length) {
      list.innerHTML = '<p class="status">No saved schools yet. Use the Home page to save a school.</p>';
      return;
    }
    schools.forEach((school) => list.appendChild(savedCard(school)));
    loadStats();
  } catch (error) {
    status.textContent = `Error: ${error.message}`;
  }
}
function savedCard(school) {
  const article = document.createElement('article');
  article.className = 'card';
  article.innerHTML = `
    <h3>${school.name}</h3>
    <div class="meta">${school.city || 'Unknown city'}, ${school.state || 'Unknown state'} · ${school.ownership_label || 'Unknown type'}</div>
    <div class="metric-row">
      <div class="metric"><span>Tuition</span><strong>${money(school.tuition_in_state)}</strong></div>
      <div class="metric"><span>Students</span><strong>${number(school.student_size)}</strong></div>
      <div class="metric"><span>Admission</span><strong>${percent(school.admission_rate)}</strong></div>
      <div class="metric"><span>Saved</span><strong>${new Date(school.created_at).toLocaleDateString()}</strong></div>
    </div>
    <label for="notes-${school.id}">Personal notes</label>
    <textarea id="notes-${school.id}">${school.notes || ''}</textarea>
    <div class="card-actions">
      <button class="small" data-action="update">Update notes</button>
      <button class="small danger" data-action="remove">Remove</button>
    </div>
  `;
  article.querySelector('[data-action="update"]').addEventListener('click', async () => {
    try {
      await fetchJSON(`/api/saved/${school.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: article.querySelector('textarea').value })
      });
      alert('Notes updated.');
    } catch (error) {
      alert(`Could not update notes: ${error.message}`);
    }
  });
  article.querySelector('[data-action="remove"]').addEventListener('click', async () => {
    if (!confirm(`Remove ${school.name}?`)) return;
    try {
      await fetchJSON(`/api/saved/${school.id}`, { method: 'DELETE' });
      loadSaved();
    } catch (error) {
      alert(`Could not remove school: ${error.message}`);
    }
  });
  return article;
}
async function loadStats() {
  const box = document.querySelector('#statsBox');
  if (!box) return;
  try {
    const stats = await fetchJSON('/api/saved-stats');
    box.innerHTML = `
      <h2>Saved school summary</h2>
      <div class="metric-row">
        <div class="metric"><span>Total saved</span><strong>${stats.count}</strong></div>
        <div class="metric"><span>Avg. in-state tuition</span><strong>${money(stats.averageTuition)}</strong></div>
      </div>
      <p class="meta">By state: ${Object.entries(stats.byState).map(([state, count]) => `${state}: ${count}`).join(', ') || 'N/A'}</p>
    `;
  } catch (error) {
    box.innerHTML = `<p class="status">Saved stats unavailable: ${error.message}</p>`;
  }
}
document.addEventListener('DOMContentLoaded', loadSaved);
