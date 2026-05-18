const stateNames = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME',
  'MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI',
  'SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'
];

let currentResults = [];
let tuitionChart;

function money(value) {
  if (value === null || value === undefined || value === '') return 'N/A';
  return Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

function percent(value) {
  if (value === null || value === undefined || value === '') return 'N/A';
  return `${Math.round(Number(value) * 100)}%`;
}

function number(value) {
  if (value === null || value === undefined || value === '') return 'N/A';
  return Number(value).toLocaleString();
}

function setupStateOptions() {
  document.querySelectorAll('[data-state-select]').forEach((select) => {
    stateNames.forEach((state) => {
      const option = document.createElement('option');
      option.value = state;
      option.textContent = state;
      select.appendChild(option);
    });
  });
}

async function fetchJSON(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.details || data.error || `Request failed: ${response.status}`);
  return data;
}

function schoolCard(school) {
  const article = document.createElement('article');
  article.className = 'card';
  article.innerHTML = `
    <h3>${school.name || 'Unnamed school'}</h3>
    <div class="meta">${school.city || 'Unknown city'}, ${school.state || 'Unknown state'} · ${school.ownership_label || 'Unknown type'}</div>
    <div class="metric-row">
      <div class="metric"><span>In-state tuition</span><strong>${money(school.tuition_in_state)}</strong></div>
      <div class="metric"><span>Students</span><strong>${number(school.student_size)}</strong></div>
      <div class="metric"><span>Admission</span><strong>${percent(school.admission_rate)}</strong></div>
      <div class="metric"><span>Completion</span><strong>${percent(school.completion_rate)}</strong></div>
    </div>
    <div class="card-actions">
      <button class="small" data-action="details">View details</button>
      <button class="small secondary" data-action="compare">Compare</button>
      <button class="small secondary" data-action="save">Save</button>
    </div>
  `;

  article.querySelector('[data-action="details"]').addEventListener('click', () => showDetail(school));
  article.querySelector('[data-action="compare"]').addEventListener('click', () => addToCompare(school));
  article.querySelector('[data-action="save"]').addEventListener('click', () => saveSchool(school));
  return article;
}

function renderResults(results) {
  const container = document.querySelector('#results');
  if (!container) return;
  container.innerHTML = '';
  if (!results.length) {
    container.innerHTML = '<p class="status">No colleges found. Try broadening your search.</p>';
    renderChart([]);
    return;
  }
  results.forEach((school) => container.appendChild(schoolCard(school)));
  renderChart(results);
}

function renderChart(results) {
  const canvas = document.querySelector('#tuitionChart');
  if (!canvas || typeof Chart === 'undefined') return;
  const usable = results.filter((school) => school.tuition_in_state).slice(0, 8);
  if (tuitionChart) tuitionChart.destroy();
  tuitionChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: usable.map((school) => school.name.length > 22 ? `${school.name.slice(0, 22)}…` : school.name),
      datasets: [{
        label: 'In-state tuition',
        data: usable.map((school) => school.tuition_in_state)
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        title: { display: true, text: 'Tuition snapshot from current results' }
      },
      scales: {
        y: { ticks: { callback: (value) => `$${Number(value).toLocaleString()}` } }
      }
    }
  });
}

async function searchColleges(event) {
  event?.preventDefault();
  const status = document.querySelector('#status');
  const form = document.querySelector('#searchForm');
  const params = new URLSearchParams(new FormData(form));
  status.textContent = 'Loading college data...';
  try {
    const data = await fetchJSON(`/api/colleges?${params.toString()}`);
    currentResults = data.results || [];
    status.textContent = `Showing ${currentResults.length} result(s).`;
    renderResults(currentResults);
  } catch (error) {
    status.textContent = `Error: ${error.message}`;
  }
}

function showDetail(school) {
  const drawer = document.querySelector('#detailDrawer');
  if (!drawer) return;
  drawer.classList.remove('hidden');
  drawer.innerHTML = `
    <div class="panel">
      <h2>${school.name}</h2>
      <p class="lead">${school.city || 'Unknown city'}, ${school.state || 'Unknown state'} · ${school.ownership_label}</p>
      <div class="grid three">
        <div class="metric"><span>Average net price</span><strong>${money(school.average_net_price)}</strong></div>
        <div class="metric"><span>Out-of-state tuition</span><strong>${money(school.tuition_out_of_state)}</strong></div>
        <div class="metric"><span>Student size</span><strong>${number(school.student_size)}</strong></div>
      </div>
      <p>${school.url ? `<a class="button secondary" href="https://${school.url.replace(/^https?:\/\//, '')}" target="_blank" rel="noreferrer">Visit school website</a>` : ''}</p>
    </div>
  `;
  drawer.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function getCompareList() {
  return JSON.parse(localStorage.getItem('compareSchools') || '[]');
}

function setCompareList(list) {
  localStorage.setItem('compareSchools', JSON.stringify(list));
}

function addToCompare(school) {
  const list = getCompareList();
  if (!list.find((item) => String(item.id) === String(school.id))) list.push(school);
  setCompareList(list.slice(0, 4));
  alert(`${school.name} added to the comparison list.`);
}

async function saveSchool(school) {
  try {
    await fetchJSON('/api/saved', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        school_id: school.id,
        name: school.name,
        city: school.city,
        state: school.state,
        ownership_label: school.ownership_label,
        student_size: school.student_size,
        tuition_in_state: school.tuition_in_state,
        admission_rate: school.admission_rate,
        notes: ''
      })
    });
    alert(`${school.name} saved.`);
  } catch (error) {
    alert(`Could not save school: ${error.message}`);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  setupStateOptions();
  const form = document.querySelector('#searchForm');
  if (form) {
    form.addEventListener('submit', searchColleges);
    searchColleges();
  }
});
