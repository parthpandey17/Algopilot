// Codeforces public REST API (codeforces.com/api). Public data only.
// Three endpoints: user.info (rating/rank), user.status (all submissions -> tags,
// ratings, solved set), user.rating (contest history). `client` is injected for tests.
const BASE = 'https://codeforces.com/api';

export async function fetchCodeforcesRaw(client, handle) {
  const info = await client.json(`${BASE}/user.info?handles=${encodeURIComponent(handle)}`);
  if (info.status !== 'OK' || !info.result?.[0]) {
    const e = new Error('Codeforces handle not found'); e.code = 'PROFILE_NOT_FOUND'; throw e;
  }
  const status = await client.json(`${BASE}/user.status?handle=${encodeURIComponent(handle)}`);
  const rating = await client.json(`${BASE}/user.rating?handle=${encodeURIComponent(handle)}`);
  return {
    user: info.result[0],
    submissions: status.status === 'OK' ? status.result : [],
    contests: rating.status === 'OK' ? rating.result : [],
  };
}
export { BASE };
