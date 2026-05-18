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
function getCompareList() {
  return JSON.parse(localStorage.getItem('compareSchools') || '[]');
}
function setCompareList(list) {
  localStorage.setItem('compareSchools', JSON.stringify(list));
}
function renderCompareTable() {
  const schools = getCompareList();
  const status = document.querySelector('#compareStatus');
  if (!schools.length) {
    status.textContent = 'No schools added yet. Add schools from the Home page first.';
    return;
  }
  status.textContent = `${schools.length} school(s) ready to compare.`;
  const rows = schools.map((school) => ({
    name: school.name,
    location: `${school.city || 'Unknown'}, ${school.state || 'Unknown'}`,
    type: school.ownership_label || 'Unknown',
    tuition: money(school.tuition_in_state),
    outState: money(school.tuition_out_of_state),
    students: number(school.student_size),
    admission: percent(school.admission_rate),
    completion: percent(school.completion_rate)
  }));
  new Tabulator('#comparisonTable', {
    data: rows,
    layout: 'fitColumns',
    responsiveLayout: 'collapse',
    columns: [
      { title: 'School', field: 'name', widthGrow: 2 },
      { title: 'Location', field: 'location' },
      { title: 'Type', field: 'type' },
      { title: 'In-state tuition', field: 'tuition' },
      { title: 'Out-of-state tuition', field: 'outState' },
      { title: 'Students', field: 'students' },
      { title: 'Admission', field: 'admission' },
      { title: 'Completion', field: 'completion' }
    ]
  });
}
document.addEventListener('DOMContentLoaded', () => {
  renderCompareTable();
  document.querySelector('#clearCompare').addEventListener('click', () => {
    setCompareList([]);
    location.reload();
  });
});
