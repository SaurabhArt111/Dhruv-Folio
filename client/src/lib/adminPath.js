/** Where the admin panel lives. Set VITE_ADMIN_PATH in client/.env to change it (rebuild after).
 *  Keep it long and unguessable — /admin itself is just a normal 404 page. */
const raw = (import.meta.env.VITE_ADMIN_PATH || '/studio-dhruv-admin').trim()
export const ADMIN = `/${raw.replace(/^\/+|\/+$/g, '')}`
/** ap('/projects') -> '/studio-dhruv-admin/projects' */
export const ap = (p = '') => `${ADMIN}${p}`
