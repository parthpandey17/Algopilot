// UserRepository.
// WHY: repositories are the ONLY layer that talks to Mongoose. Services depend on
// this shape, not on the model, which (a) keeps DB details out of business logic and
// (b) makes services unit-testable by injecting a fake repository (see AuthService
// tests). This is the Repository pattern / Dependency Inversion in practice.

import { User } from './User.model.js';

export class UserRepository {
  async findById(id) {
    return User.findById(id);
  }

  async findByEmail(email, { withPassword = false } = {}) {
    const q = User.findOne({ email: String(email).toLowerCase() });
    if (withPassword) q.select('+passwordHash');
    return q;
  }

  async findByGoogleId(googleId) {
    return User.findOne({ googleId });
  }

  async create(data) {
    return User.create(data);
  }

  async updateById(id, patch) {
    return User.findByIdAndUpdate(id, patch, { new: true });
  }

  async deleteById(id) {
    return User.findByIdAndDelete(id);
  }
}

export const userRepository = new UserRepository();
export default userRepository;
