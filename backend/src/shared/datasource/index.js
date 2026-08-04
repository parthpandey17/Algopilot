// DataSource composition + resolver.
import { LiveDataSource } from './LiveDataSource.js';
import { DemoDataSource } from './DemoDataSource.js';
import { cache } from '../cache/index.js';
import * as registry from '../../platforms/registry.js';

export const liveDataSource = new LiveDataSource({ registry, cache });
export const demoDataSource = new DemoDataSource();

// Pick a DataSource by request mode. Guest Mode -> demo fixtures; otherwise live.
export function resolveDataSource(mode = 'live') {
  switch (mode) {
    case 'demo':
      return demoDataSource;
    case 'live':
    default:
      return liveDataSource;
  }
}
export { DataSource } from './DataSource.js';
export default liveDataSource;
