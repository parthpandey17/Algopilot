// DemoDataSource — serves Guest Mode from precomputed demo fixtures (Stage 8.8).
// WHY it exists: Guest Mode is a DataSource implementation, NOT an `if (guest)` branch.
// The same platform controllers call req.dataSource.getAnalytics/... and get demo data,
// so guest and live paths are identical code. `userId` is ignored (demo is global).
import { DataSource } from './DataSource.js';
import { NotFoundError } from '../errors/AppError.js';
import { demoData } from '../../demo/fixtures.js';

export class DemoDataSource extends DataSource {
  _p(platform) {
    const d = demoData()[platform];
    if (!d) throw new NotFoundError(`No demo data for "${platform}"`);
    return d;
  }
  async getAnalytics(_userId, platform) { return { data: this._p(platform).analytics, meta: { source: 'demo' } }; }
  async getContests(_userId, platform) { return { data: this._p(platform).contests ?? { contests: [], trends: null }, meta: { source: 'demo' } }; }
  async getHistory(_userId, platform) { return { data: { series: this._p(platform).history ?? [] }, meta: { source: 'demo' } }; }
}
export default DemoDataSource;
