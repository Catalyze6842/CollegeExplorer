require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 3000;
const SCORECARD_BASE_URL = 'https://api.data.gov/ed/collegescorecard/v1/schools';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

function requireSupabase(res) {
  if (!supabase) {
    res.status(500).json({
      error: 'Supabase is not configured. Add SUPABASE_URL and SUPABASE_ANON_KEY to .env or Vercel Environment Variables.'
    });
    return false;
  }
  return true;
}

function ownershipLabel(value) {
  const lookup = {
    1: 'Public',
    2: 'Private nonprofit',
    3: 'Private for-profit'
  };
  return lookup[value] || 'Unknown';
}

function formatMoney(value) {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function normalizeSchool(raw) {
  return {
    id: raw.id,
    name: raw['school.name'],
    city: raw['school.city'],
    state: raw['school.state'],
    url: raw['school.school_url'],
    ownership: raw['school.ownership'],
    ownership_label: ownershipLabel(raw['school.ownership']),
    student_size: raw['latest.student.size'],
    admission_rate: raw['latest.admissions.admission_rate.overall'],
    completion_rate: raw['latest.completion.completion_rate_4yr_150nt'],
    tuition_in_state: formatMoney(raw['latest.cost.tuition.in_state']),
    tuition_out_of_state: formatMoney(raw['latest.cost.tuition.out_of_state']),
    average_net_price: formatMoney(raw['latest.cost.avg_net_price.overall'])
  };
}

async function fetchCollegeScorecard(params) {
  const apiKey = process.env.COLLEGE_SCORECARD_API_KEY || 'DEMO_KEY';
  const url = new URL(SCORECARD_BASE_URL);
  url.searchParams.set('api_key', apiKey);
  url.searchParams.set('fields', [
    'id',
    'school.name',
    'school.city',
    'school.state',
    'school.school_url',
    'school.ownership',
    'latest.student.size',
    'latest.admissions.admission_rate.overall',
    'latest.completion.completion_rate_4yr_150nt',
    'latest.cost.tuition.in_state',
    'latest.cost.tuition.out_of_state',
    'latest.cost.avg_net_price.overall'
  ].join(','));

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, value);
    }
  });

  const response = await fetch(url);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`College Scorecard API returned ${response.status}: ${text.slice(0, 400)}`);
  }
  return response.json();
}

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    supabaseConfigured: Boolean(supabase),
    collegeScorecardKeyConfigured: Boolean(process.env.COLLEGE_SCORECARD_API_KEY)
  });
});

app.get('/api/colleges', async (req, res) => {
  try {
    const { search = '', state = '', ownership = '', page = '0', per_page = '12' } = req.query;
    const params = {
      page,
      per_page,
      sort: 'latest.student.size:desc'
    };

    if (search) params['school.name'] = search;
    if (state) params['school.state'] = state.toUpperCase();
    if (ownership) params['school.ownership'] = ownership;

    const data = await fetchCollegeScorecard(params);
    res.json({
      metadata: data.metadata,
      results: (data.results || []).map(normalizeSchool)
    });
  } catch (error) {
    console.error('GET /api/colleges failed:', error.message);
    res.status(500).json({ error: 'Unable to retrieve college data.', details: error.message });
  }
});

app.get('/api/college/:id', async (req, res) => {
  try {
    const data = await fetchCollegeScorecard({ id: req.params.id, per_page: '1' });
    const school = (data.results || [])[0];
    if (!school) return res.status(404).json({ error: 'College not found.' });
    res.json(normalizeSchool(school));
  } catch (error) {
    console.error('GET /api/college/:id failed:', error.message);
    res.status(500).json({ error: 'Unable to retrieve college detail.', details: error.message });
  }
});

app.get('/api/saved', async (req, res) => {
  if (!requireSupabase(res)) return;
  const { data, error } = await supabase
    .from('saved_schools')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: 'Unable to retrieve saved schools.', details: error.message });
  res.json({ results: data });
});

app.post('/api/saved', async (req, res) => {
  if (!requireSupabase(res)) return;
  const school = req.body || {};
  if (!school.school_id || !school.name) {
    return res.status(400).json({ error: 'school_id and name are required.' });
  }

  const payload = {
    school_id: String(school.school_id),
    name: school.name,
    city: school.city || null,
    state: school.state || null,
    ownership_label: school.ownership_label || null,
    student_size: school.student_size || null,
    tuition_in_state: school.tuition_in_state || null,
    admission_rate: school.admission_rate || null,
    notes: school.notes || ''
  };

  const { data, error } = await supabase
    .from('saved_schools')
    .upsert(payload, { onConflict: 'school_id' })
    .select()
    .single();

  if (error) return res.status(500).json({ error: 'Unable to save school.', details: error.message });
  res.status(201).json(data);
});

app.patch('/api/saved/:id', async (req, res) => {
  if (!requireSupabase(res)) return;
  const { notes = '' } = req.body || {};
  const { data, error } = await supabase
    .from('saved_schools')
    .update({ notes })
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: 'Unable to update note.', details: error.message });
  res.json(data);
});

app.delete('/api/saved/:id', async (req, res) => {
  if (!requireSupabase(res)) return;
  const { error } = await supabase.from('saved_schools').delete().eq('id', req.params.id);
  if (error) return res.status(500).json({ error: 'Unable to remove saved school.', details: error.message });
  res.json({ status: 'deleted' });
});

app.get('/api/saved-stats', async (req, res) => {
  if (!requireSupabase(res)) return;
  const { data, error } = await supabase.from('saved_schools').select('state, tuition_in_state, student_size');
  if (error) return res.status(500).json({ error: 'Unable to retrieve saved stats.', details: error.message });

  const byState = data.reduce((acc, row) => {
    const key = row.state || 'Unknown';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  res.json({
    count: data.length,
    byState,
    averageTuition: data.length
      ? Math.round(data.reduce((sum, row) => sum + (Number(row.tuition_in_state) || 0), 0) / data.length)
      : 0
  });
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/about', (req, res) => res.sendFile(path.join(__dirname, 'public', 'about.html')));
app.get('/help', (req, res) => res.sendFile(path.join(__dirname, 'public', 'help.html')));
app.get('/saved', (req, res) => res.sendFile(path.join(__dirname, 'public', 'saved.html')));
app.get('/compare', (req, res) => res.sendFile(path.join(__dirname, 'public', 'compare.html')));

app.listen(PORT, () => {
  console.log(`College Explorer server running on port ${PORT}`);
});

module.exports = app;
