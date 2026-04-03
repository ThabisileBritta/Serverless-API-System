// lib/db.js
// In-memory data store with CRUD helpers
// Swap the store object for a real DB client (Supabase, PlanetScale, MongoDB Atlas, etc.)

function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

const store = {
  users: [
    { id: 'user_001', name: 'Alice Dlamini',  email: 'alice@example.com',  role: 'admin',  createdAt: '2024-01-10T08:00:00Z', active: true },
    { id: 'user_002', name: 'Bob Mokoena',    email: 'bob@example.com',    role: 'editor', createdAt: '2024-02-14T09:30:00Z', active: true },
    { id: 'user_003', name: 'Carol Sithole',  email: 'carol@example.com',  role: 'viewer', createdAt: '2024-03-05T11:00:00Z', active: false },
  ],
  products: [
    { id: 'prod_001', name: 'API Starter',    price: 9.99,  category: 'software', stock: 999, createdAt: '2024-01-01T00:00:00Z' },
    { id: 'prod_002', name: 'API Pro',        price: 49.99, category: 'software', stock: 999, createdAt: '2024-01-01T00:00:00Z' },
    { id: 'prod_003', name: 'API Enterprise', price: 199.0, category: 'software', stock: 999, createdAt: '2024-01-01T00:00:00Z' },
  ],
};

const db = {
  /** Find all records in a collection, with optional filter function */
  findAll(collection, filterFn = null) {
    const data = store[collection] ?? [];
    return filterFn ? data.filter(filterFn) : [...data];
  },

  /** Find one record by id */
  findById(collection, id) {
    return (store[collection] ?? []).find(r => r.id === id) ?? null;
  },

  /** Insert a record, auto-generates id and createdAt */
  insert(collection, data) {
    if (!store[collection]) store[collection] = [];
    const record = { id: `${collection.slice(0,-1)}_${uuid().slice(0,8)}`, createdAt: new Date().toISOString(), ...data };
    store[collection].push(record);
    return record;
  },

  /** Update a record by id — returns updated record or null */
  update(collection, id, changes) {
    const idx = (store[collection] ?? []).findIndex(r => r.id === id);
    if (idx === -1) return null;
    store[collection][idx] = { ...store[collection][idx], ...changes, updatedAt: new Date().toISOString() };
    return store[collection][idx];
  },

  /** Delete a record by id — returns true if deleted */
  delete(collection, id) {
    const before = (store[collection] ?? []).length;
    store[collection] = (store[collection] ?? []).filter(r => r.id !== id);
    return store[collection].length < before;
  },

  /** Count records in a collection */
  count(collection) {
    return (store[collection] ?? []).length;
  },
};

module.exports = { db };
