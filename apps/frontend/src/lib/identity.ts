const STORAGE_KEY = 'clearcharge.userId';

/** Anonymous identity of this browser. It is not an account, see README. */
export function getUserId(): string {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) return stored;
  const created = crypto.randomUUID();
  localStorage.setItem(STORAGE_KEY, created);
  return created;
}
