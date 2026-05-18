const baseUrl = process.env.TEST_BASE_URL || 'http://localhost:3000';

async function main() {
  const health = await fetch(`${baseUrl}/api/health`);
  if (!health.ok) throw new Error(`Health check failed: ${health.status}`);
  console.log('Health endpoint passed.');

  const colleges = await fetch(`${baseUrl}/api/colleges?state=MD&per_page=2`);
  if (!colleges.ok) throw new Error(`College search failed: ${colleges.status}`);
  const data = await colleges.json();
  if (!Array.isArray(data.results)) throw new Error('College search did not return results array.');
  console.log(`College search endpoint passed with ${data.results.length} result(s).`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
