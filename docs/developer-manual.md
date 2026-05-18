# Developer Manual

## Project: College Explorer

This document is intended for future developers who may take over or continue development on the College Explorer web application.

College Explorer is a full-stack web application that helps users search, compare, and save college information. The application uses a Node.js and Express backend, a browser-based frontend served from the `public` folder, the College Scorecard API as an external data source, and Supabase as the database for saved schools and user notes.

---

## 1. System Overview

College Explorer follows a simple three-part web application structure:

1. **Frontend**
   - HTML, CSS, and browser JavaScript files are stored in the `public/` directory.
   - The frontend displays college search results, saved schools, charts, and comparison tables.
   - The frontend does not call Supabase or the College Scorecard API directly. It uses Fetch API calls to the backend.

2. **Backend**
   - The backend is written in JavaScript using Node.js and Express.
   - The main server file is `index.js`.
   - The backend serves frontend pages and exposes API endpoints under `/api`.
   - Backend routes handle external College Scorecard API calls and Supabase database operations.

3. **Database**
   - Supabase stores saved college records and user notes.
   - The database table setup SQL is located in `docs/schema.sql`.

---

## 2. Required Software

Before running the project locally, install the following:

- Node.js
- npm
- Git
- A Supabase account and project
- A modern web browser such as Chrome, Edge, Firefox, or Safari

Recommended Node version:

```bash
node -v
```

Any recent LTS version of Node.js should work.

---

## 3. Project Structure

```text
college-explorer/
├── index.js
├── package.json
├── package-lock.json
├── vercel.json
├── .env.example
├── .gitignore
├── README.md
├── public/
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
│   ├── developer-manual.md
│   └── schema.sql
└── tests/
    └── api-smoke-test.js
```

Important files:

- `index.js` contains the Express server and backend API routes.
- `public/` contains the frontend pages and client-side JavaScript.
- `docs/schema.sql` contains the SQL needed to create the Supabase table.
- `.env.example` shows which environment variables are required.
- `vercel.json` configures the project for Vercel deployment.

---

## 4. Environment Variables

Create a `.env` file in the root project directory. Do not commit this file to GitHub.

Use `.env.example` as the template:

```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
COLLEGE_SCORECARD_API_KEY=DEMO_KEY
PORT=3000
```

### Environment Variable Descriptions

| Variable | Purpose |
|---|---|
| `SUPABASE_URL` | The URL of the Supabase project. |
| `SUPABASE_ANON_KEY` | The Supabase public anon/publishable key used by the backend. |
| `COLLEGE_SCORECARD_API_KEY` | API key for the College Scorecard API. `DEMO_KEY` may work for light testing, but a real key is preferred. |
| `PORT` | Local server port. The default is `3000`. |

---

## 5. Supabase Setup

1. Create a new Supabase project.
2. Open the Supabase SQL Editor.
3. Copy the contents of `docs/schema.sql`.
4. Run the SQL script.
5. Confirm that the required table was created.

The expected table is usually named:

```text
saved_schools
```

This table stores saved college records, notes, and basic school information.

If Row Level Security is enabled, make sure the app has permission to read, insert, update, and delete records as needed for the class demo. For a class project, the simplest approach is often to use policies that permit access for the anon key, but production applications should use stronger authentication and security rules.

---

## 6. Installing the Application Locally

Clone or download the repository, then open the project folder in a terminal.

Install dependencies:

```bash
npm install
```

This reads `package.json` and installs the required Node packages.

---

## 7. Running the Application Locally

Start the server:

```bash
npm start
```

If the server starts successfully, open the app in a browser:

```text
http://localhost:3000
```

The Express server serves both the frontend pages and backend API routes.

---

## 8. Development Workflow

During development:

1. Make code changes.
2. Stop the server with `Ctrl + C`.
3. Restart the server with:

```bash
npm start
```

If using a development script with nodemon, the server may restart automatically when files change.

Do not use Live Server for this project because the frontend needs to communicate with the Express backend. Running only the HTML files directly may break backend Fetch API calls.

---

## 9. Running Tests

A basic smoke test file is included in the `tests/` folder.

After starting the server locally, run:

```bash
npm test
```

The smoke test checks whether important backend endpoints respond correctly. These tests are not a full test suite, but they help confirm that the server is running and that the major routes are available.

---

## 10. Backend API Endpoints

All frontend data requests should go through the backend API. The frontend should not directly call Supabase or the College Scorecard API.

### `GET /api/health`

Checks whether the server is running.

**Example response:**

```json
{
  "status": "ok",
  "message": "College Explorer API is running"
}
```

---

### `GET /api/colleges`

Retrieves college search results from the College Scorecard API.

This endpoint supports the main search/results page.

**Example query:**

```text
/api/colleges?search=University%20of%20Maryland&state=MD
```

**Possible query parameters:**

| Parameter | Purpose |
|---|---|
| `search` | Searches for colleges by name or keyword. |
| `state` | Filters schools by state abbreviation, such as `MD`. |
| `ownership` | Filters by ownership type, such as public/private categories if supported by the backend. |
| `per_page` | Controls the number of returned results. |

**Returns:**

A list of simplified college objects containing fields such as school name, city, state, tuition, enrollment, admission rate, and school URL.

---

### `GET /api/college/:id`

Retrieves detailed information for a single college from the external API.

This endpoint supports detail views and comparison functionality.

**Example:**

```text
/api/college/163286
```

**Returns:**

A single school object with more detailed fields, depending on what the College Scorecard API returns.

---

### `GET /api/saved`

Retrieves saved schools from the Supabase database.

This endpoint supports the Saved Schools page.

**Example:**

```text
/api/saved
```

**Returns:**

A list of saved school records.

---

### `POST /api/saved`

Writes a saved school record to the Supabase database.

This endpoint supports the Save button on the frontend.

**Example request body:**

```json
{
  "school_id": "163286",
  "school_name": "University of Maryland, College Park",
  "city": "College Park",
  "state": "MD",
  "tuition": 11233,
  "enrollment": 30922,
  "admission_rate": 0.45,
  "school_url": "www.umd.edu",
  "notes": ""
}
```

**Returns:**

The saved school record or a success message.

---

### `PATCH /api/saved/:id`

Updates a saved school record, usually for editing notes.

**Example:**

```text
/api/saved/1
```

**Example request body:**

```json
{
  "notes": "Strong data science programs. Compare financial aid later."
}
```

**Returns:**

The updated saved school record or a success message.

---

### `DELETE /api/saved/:id`

Deletes a saved school record from Supabase.

**Example:**

```text
/api/saved/1
```

**Returns:**

A success message after deletion.

---

### `GET /api/saved-stats`

Retrieves summary statistics from saved schools.

This endpoint may be used by frontend charts or dashboard summaries.

**Returns:**

Summary data such as number of saved schools, average tuition, or counts by state, depending on implementation.

---

## 11. Frontend Pages

### Home Page

File:

```text
public/index.html
```

Purpose:

- Search for colleges.
- Filter by state or ownership.
- Display result cards.
- Save schools to Supabase.
- Show a chart using frontend JavaScript libraries.

Main JavaScript file:

```text
public/app.js
```

---

### About Page

File:

```text
public/about.html
```

Purpose:

- Explains the project.
- Describes the information problem.
- Identifies the intended users and stakeholders.
- Explains how public college data is used.

---

### Help Page

File:

```text
public/help.html
```

Purpose:

- Explains how to search, filter, compare, and save schools.
- Helps first-time users understand how to use the application.

---

### Saved Schools Page

File:

```text
public/saved.html
```

Purpose:

- Displays schools saved in Supabase.
- Allows users to review saved schools.
- Allows users to edit notes or delete saved schools.

Main JavaScript file:

```text
public/saved.js
```

---

### Compare Page

File:

```text
public/compare.html
```

Purpose:

- Allows users to compare selected schools side by side.
- Uses an interactive table or comparison display.

Main JavaScript file:

```text
public/compare.js
```

---

## 12. Frontend JavaScript Libraries

The project uses frontend libraries to satisfy the final project requirement for at least two frontend JavaScript libraries.

Examples included in this project:

1. **Chart.js**
   - Used to display college-related chart data, such as tuition comparisons.

2. **Tabulator**
   - Used to display interactive comparison tables.

These libraries provide visible frontend functionality and are separate from backend/database libraries.

---

## 13. Deployment to Vercel

The project is intended to be deployed to Vercel.

General deployment steps:

1. Push the project to a public GitHub repository.
2. Log in to Vercel.
3. Import the GitHub repository.
4. Confirm that Vercel detects the Node/Express project.
5. Add environment variables in the Vercel project settings:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `COLLEGE_SCORECARD_API_KEY`
6. Deploy the project.
7. Test the deployed URL.

The `vercel.json` file tells Vercel how to route requests to the Express application.

---

## 14. Known Bugs and Limitations

Current known limitations:

1. **No full user authentication**
   - The app saves schools globally rather than per authenticated user.
   - Future versions should add Supabase Auth.

2. **College Scorecard API rate limits**
   - Using `DEMO_KEY` may work for testing, but it can be rate-limited.
   - A real API key should be used for more reliable deployment.

3. **Saved schools may not be user-specific**
   - Since authentication is not fully implemented, all saved schools may appear to all users.

4. **Limited error handling**
   - The app includes basic error messages, but future versions should provide clearer user-facing error states.

5. **Comparison workflow is basic**
   - The comparison page works as a class-project feature but could be improved with better selection controls and persistent comparison lists.

6. **No advanced testing suite**
   - The included smoke test only verifies basic endpoint availability.
   - Future developers should add unit tests and integration tests.

---

## 15. Roadmap for Future Development

Recommended future improvements:

1. **Add user accounts**
   - Use Supabase Auth so each user has their own saved schools and notes.

2. **Improve comparison tools**
   - Let users select multiple schools and save comparison groups.

3. **Add more filters**
   - Include tuition ranges, enrollment ranges, admission rate ranges, and degree type.

4. **Improve data visualization**
   - Add more charts for tuition, admission rate, enrollment, completion rate, and ownership type.

5. **Add accessibility improvements**
   - Improve keyboard navigation, contrast, ARIA labels, and screen reader support.

6. **Improve mobile layout**
   - Make comparison tables easier to use on phones and tablets.

7. **Add stronger validation**
   - Validate all backend request bodies before writing to the database.

8. **Add better automated tests**
   - Add endpoint tests, frontend interaction tests, and database integration tests.

---

## 16. Troubleshooting

### `npm is not recognized`

Node.js may not be installed or may not be on the system PATH.

Fix:

1. Install Node.js LTS.
2. Restart VSCode.
3. Run:

```bash
node -v
npm -v
```

---

### Supabase requests fail

Check the following:

1. `.env` exists in the root folder.
2. `SUPABASE_URL` is correct.
3. `SUPABASE_ANON_KEY` is correct.
4. The `saved_schools` table exists.
5. Supabase policies allow the required operations.

---

### College search does not return data

Check the following:

1. `COLLEGE_SCORECARD_API_KEY` is set.
2. Try using a real API key instead of `DEMO_KEY`.
3. Confirm that the search query and filters are valid.
4. Check the server terminal for backend error logs.

---

### Frontend loads, but buttons do not work

Check the browser console:

1. Right-click the page.
2. Click **Inspect**.
3. Open the **Console** tab.
4. Look for JavaScript errors.
5. Open the **Network** tab and confirm that Fetch requests to `/api/...` are working.

---

## 17. Maintenance Notes

Future developers should follow these practices:

- Keep sensitive keys in `.env` locally and in Vercel environment variables for deployment.
- Do not commit `.env` to GitHub.
- Keep frontend Fetch calls pointed at backend `/api` routes.
- Keep database schema changes documented in `docs/`.
- Update this Developer Manual whenever backend routes, setup steps, or database tables change.

---

## 18. Summary

College Explorer is a class-focused full-stack web application that combines:

- Node.js
- Express
- Supabase
- College Scorecard API
- HTML/CSS/JavaScript frontend pages
- Frontend chart and table libraries
- Vercel deployment

The project is designed to satisfy the INST377 final project requirements while remaining understandable for future developers.
