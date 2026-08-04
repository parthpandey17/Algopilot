// Human labels for weakness detector codes (mirrors the backend's REASONS). Used to turn
// evidence codes into short, plain chips next to a weak area.
export const DETECTOR_LABELS = {
  // LeetCode
  D1: 'Under-practiced', D2: 'Low acceptance', D3: 'Abandoned midway', D4: 'Practiced long ago',
  D5: 'Many attempts/problem', D5star: 'Fails despite practice', D6: 'Inconsistent cadence', D7: 'Stuck on easy',
  // Codeforces
  CD2: 'Low accuracy', CD3: 'Stale & light', CD4: 'Not attempted recently',
  CD5star: 'Fails despite practice', CD6: 'Inconsistent cadence', CD7: 'Difficulty-stalled',
};
export const detectorLabel = (code) => DETECTOR_LABELS[code] ?? code;
