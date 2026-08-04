import { registerPlatform } from '../registry.js';
import { codeforcesAdapter } from './adapter.js';
registerPlatform(codeforcesAdapter);
export { codeforcesAdapter };
