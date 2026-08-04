// DataSource PORT (Phase 2 — Guest Mode abstraction).
// WHY: platform read endpoints ask a DataSource for analytics, so the SAME controllers
// serve either real data (LiveDataSource) or demo fixtures (DemoDataSource, Stage 8.8)
// without any `if (guest)` branching. The mode middleware injects the right one.
export class DataSource {
  // eslint-disable-next-line no-unused-vars
  async getAnalytics(userId, platform) { throw new Error('getAnalytics not implemented'); }
  // eslint-disable-next-line no-unused-vars
  async getContests(userId, platform) { throw new Error('getContests not implemented'); }
  // eslint-disable-next-line no-unused-vars
  async getHistory(userId, platform) { throw new Error('getHistory not implemented'); }
  // eslint-disable-next-line no-unused-vars
  async listConnections(userId) { throw new Error('listConnections not implemented'); }
}
export default DataSource;
