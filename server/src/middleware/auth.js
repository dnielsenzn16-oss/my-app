import { getCurrentUser } from '../auth.js';

export function attachCurrentUser(db) {
  return (req, _res, next) => {
    req.currentUser = getCurrentUser(req, db);
    next();
  };
}
