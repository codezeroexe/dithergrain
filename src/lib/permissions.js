import { api, isExt } from './env.js';

// Asks the browser for something optional. Resolves to whether it may be used; outside an
// extension there is nothing to ask.
export function allow({ permissions = [], origins = [] }) {
  if (!isExt || !api.permissions) return Promise.resolve(true);
  return api.permissions.request({ permissions, origins }).catch(() => false);
}

export const REFUSED = 'The browser did not allow it';
