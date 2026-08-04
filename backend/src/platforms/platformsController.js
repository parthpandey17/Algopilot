// /platforms/available — registered adapters appear as "live" (with capabilities);
// planned-but-unregistered ones appear as "coming-soon". Drives the Add Platform UI.
import { availablePlatforms } from './registry.js';
export async function getAvailable(req, res) {
  res.json({ data: availablePlatforms() });
}
