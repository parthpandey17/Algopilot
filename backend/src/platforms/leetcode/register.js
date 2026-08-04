// Registering the adapter is the ONLY integration step for the platform (Phase 2).
import { registerPlatform } from '../registry.js';
import { leetcodeAdapter } from './adapter.js';
registerPlatform(leetcodeAdapter);
export { leetcodeAdapter };
