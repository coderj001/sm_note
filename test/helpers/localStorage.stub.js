/**
 * Create a plain-object localStorage stub for unit testing.
 * Mimics the Web Storage API (getItem, setItem, removeItem).
 * Each call returns a fresh, isolated instance.
 * @returns {{ getItem: Function, setItem: Function, removeItem: Function }}
 */
export function createLocalStorageStub() {
  const store = Object.create(null);
  return {
    getItem(key) {
      return key in store ? store[key] : null;
    },
    setItem(key, value) {
      store[key] = String(value);
    },
    removeItem(key) {
      delete store[key];
    },
  };
}
