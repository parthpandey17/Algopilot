import { createContext, useContext } from 'react';
// Lets the SAME analytics views run against live data or the public demo endpoints,
// with no per-view branching (the Guest-Mode-as-DataSource idea, mirrored on the client).
const PlatformModeContext = createContext('live');
export function PlatformModeProvider({ mode = 'live', children }) {
  return <PlatformModeContext.Provider value={mode}>{children}</PlatformModeContext.Provider>;
}
export function usePlatformMode() { return useContext(PlatformModeContext); }
export default PlatformModeContext;
