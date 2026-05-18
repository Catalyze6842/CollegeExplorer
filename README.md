# College Explorer

College Explorer is a full-stack INST377 web application that helps prospective college students, transfer students, families, and advisors search, compare, and save college information in one place. The application uses the College Scorecard API for public school data and Supabase for saved schools and personal notes.

## Target Browsers

This project targets contemporary desktop browsers, especially the current versions of Google Chrome, Microsoft Edge, Firefox, and Safari. The layout is responsive enough for smaller screens, but the main testing target is desktop because comparison tables are easier to use on wider displays.

## Live Deployment

Add your Vercel deployment link here after deployment:

- Vercel URL: TBD

## Developer Manual

### 1. Project Structure

```text
college-explorer/
├── index.js                 # Express backend and API routes
├── package.json             # Node dependencies and scripts
├── vercel.json              # Vercel deployment config
├── .env.example             # Environment variable template
├── public/                  # Frontend pages, CSS, and browser JS
│   ├── index.html
│   ├── about.html
│   ├── help.html
│   ├── saved.html
│   ├── compare.html
│   ├── styles.css
│   ├── app.js
│   ├── saved.js
│   └── compare.js
├── docs/
│   └── schema.sql           # Supabase table and policy setup
└── tests/
    └── api-smoke-test.js    # Basic backend smoke test
```

### 2. Install the Application

1. Install Node.js 18 or newer.
2. Clone this repository.
3. Install dependencies:

```bash
npm install
```

4. Create a local environment file:

```bash
cp .env.example .env
```

5. Add your Supabase project values to `.env`:

```bash
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
COLLEGE_SCORECARD_API_KEY=DEMO_KEY
PORT=3000
```

For the College Scorecard API, `DEMO_KEY` can work for light testing, but a personal api.data.gov key is better for usage availability and reliability.

### 3. Configure Supabase

1. Create a Supabase project.
2. Open the Supabase SQL Editor.
3. Run the SQL in `docs/schema.sql`.
4. Confirm that the `saved_schools` table exists.

The current schema is intentionally simple, as it is a class project in its core. It allows the user to save schools and editing notes without user accounts. A future production version should add authentication and stricter row-level security policies.

### 4. Run the Application Locally

Start the server:

```bash
npm start
```

For development with automatic restarts:

```bash
npm run dev
```

Open the local app at:

```text
http://localhost:3000
```

### 5. Run Tests

Start the server in one terminal, then run:

```bash
npm test
```

The current smoke test checks that the health endpoint responds and that the College Scorecard search endpoint returns a results array.

### 6. Server API Endpoints

#### `GET /api/health`

Returns a basic status check showing whether Supabase and the College Scorecard API key are configured.

#### `GET /api/colleges`

Retrieves college data from the College Scorecard API through the backend.

Query parameters:

- `search`: optional college name search
- `state`: optional two-letter state abbreviation, such as `MD`
- `ownership`: optional ownership code; `1` public, `2` private nonprofit, `3` private for-profit
- `page`: optional page number, default `0`
- `per_page`: optional result count, default `12`

Example:

```text
/api/colleges?search=Maryland&state=MD&ownership=1
```

#### `GET /api/college/:id`

Retrieves one school by College Scorecard school ID.

#### `GET /api/saved`

Retrieves saved schools from Supabase.

#### `POST /api/saved`

Writes a saved school to Supabase. This endpoint is used by the Save button on school cards.

Expected JSON body:

```json
{
  "school_id": "163286",
  "name": "University of Maryland-College Park",
  "city": "College Park",
  "state": "MD",
  "ownership_label": "Public",
  "student_size": 30000,
  "tuition_in_state": 11000,
  "admission_rate": 0.45,
  "notes": "Interested in this school."
}
```

#### `PATCH /api/saved/:id`

Updates notes for a saved school.

Expected JSON body:

```json
{
  "notes": "Updated note text."
}
```

#### `DELETE /api/saved/:id`

Deletes a saved school from Supabase.

#### `GET /api/saved-stats`

Retrieves simple summary data about saved schools, including total saved schools, saved count by state, and average in-state tuition.

### 7. Frontend Fetch Calls

The frontend uses Fetch API calls through backend routes only. The major calls are:

- Home page: `GET /api/colleges`
- Home page: `POST /api/saved`
- Saved Schools page: `GET /api/saved`
- Saved Schools page: `PATCH /api/saved/:id`
- Saved Schools page: `DELETE /api/saved/:id`
- Saved Schools page: `GET /api/saved-stats`

### 8. Frontend JavaScript Libraries

This project uses two frontend libraries that provide visible functionality:

1. Chart.js on the Home page to create a tuition chart from current search results.
2. Tabulator on the Compare page to create an interactive comparison table.

### 9. Deployment to Vercel

1. Push the project to a public GitHub repository.
2. In Vercel, import the GitHub repository.
3. Add these environment variables in the Vercel project settings:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `COLLEGE_SCORECARD_API_KEY`
4. Deploy the project.
5. After deployment, test:
   - `/api/health`
   - `/api/colleges?state=MD&per_page=2`
   - Home page search
   - Save school
   - Saved Schools page
   - Compare page

### 10. Known Bugs and Limitations

- The app does not currently include login accounts, so saved schools are shared globally in one Supabase table.
- College Scorecard fields may be missing for some schools. The frontend displays `N/A` when data is unavailable.
- The Compare page uses browser local storage, so comparison selections are stored only on the user's current browser.
- `DEMO_KEY` for the College Scorecard API may be rate limited. A personal API key is recommended.

### 11. Roadmap for Future Development

- Add Supabase Auth so each user has a private saved-school list.
- Add stronger row-level security policies connected to authenticated users.
- Add more filters, such as tuition range, enrollment range, admission rate, and degree type.
- Add a dedicated school detail page with more data fields.
- Add import/export features for saved colleges.
- Improve mobile table layout for comparison workflows.
