// Platform bootstrap: importing each register.js wires the adapter into the registry,
// and we export the platform read-routers for the app to mount. Adding a platform =
// add its two imports here (+ its own module). Nothing else in the app changes.
import './leetcode/register.js';
import leetcodeRoutes from './leetcode/leetcodeRoutes.js';
import './codeforces/register.js';
import codeforcesRoutes from './codeforces/codeforcesRoutes.js';

export const platformRoutes = [leetcodeRoutes, codeforcesRoutes];
export default platformRoutes;
