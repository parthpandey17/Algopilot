// Mode middleware — selects the DataSource for platform read routes.
// WHY: centralizes the guest-vs-live decision in ONE place so controllers never branch.
// attachDataSource('live') is used behind authGuard; attachDemo is public and injects a
// synthetic user so the SAME controllers work unmodified for Guest Mode.
import { resolveDataSource } from '../datasource/index.js';

export function attachDataSource(mode = 'live') {
  return (req, _res, next) => {
    req.mode = mode;
    req.dataSource = resolveDataSource(mode);
    next();
  };
}

export function attachDemo(req, _res, next) {
  req.mode = 'demo';
  req.user = req.user ?? { id: 'demo' }; // controllers read req.user.id; demo ignores it
  req.dataSource = resolveDataSource('demo');
  next();
}

export default attachDataSource;
