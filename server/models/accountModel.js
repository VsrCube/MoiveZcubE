const { v4: uuidv4 } = require("uuid");
const { getDb } = require("../config/db");

/**
 * Shared account repository for both `users` and `admins` tables
 * to avoid duplicating auth CRUD logic across roles.
 */
function createAccountStore(tableName, includePhone = false) {
  return {
    findByEmail(email) {
      const db = getDb();
      return db.prepare(`SELECT * FROM ${tableName} WHERE LOWER(email) = LOWER(?)`).get(email) || null;
    },

    findByUsername(username) {
      const db = getDb();
      return db.prepare(`SELECT * FROM ${tableName} WHERE LOWER(username) = LOWER(?)`).get(username) || null;
    },

    findById(id) {
      const db = getDb();
      return db.prepare(`SELECT * FROM ${tableName} WHERE id = ?`).get(id) || null;
    },

    create({ username, email, password, phone = "" }) {
      const db = getDb();
      const id = uuidv4();
      const createdAt = new Date().toISOString();
      if (includePhone) {
        db.prepare(
          `INSERT INTO ${tableName} (id, username, email, password, phone, createdAt) VALUES (?, ?, ?, ?, ?, ?)`
        ).run(id, username.trim(), email.trim().toLowerCase(), password, phone.trim(), createdAt);
      } else {
        db.prepare(
          `INSERT INTO ${tableName} (id, username, email, password, createdAt) VALUES (?, ?, ?, ?, ?)`
        ).run(id, username.trim(), email.trim().toLowerCase(), password, createdAt);
      }
      return this.findById(id);
    },

    updateProfile(id, { username, phone }) {
      const db = getDb();
      if (includePhone) {
        db.prepare(`UPDATE ${tableName} SET username = COALESCE(?, username), phone = COALESCE(?, phone) WHERE id = ?`).run(
          username !== undefined ? username.trim() : null,
          phone !== undefined ? phone.trim() : null,
          id
        );
      } else {
        db.prepare(`UPDATE ${tableName} SET username = COALESCE(?, username) WHERE id = ?`).run(
          username !== undefined ? username.trim() : null,
          id
        );
      }
      return this.findById(id);
    },

    updatePassword(id, hashedPassword) {
      const db = getDb();
      db.prepare(`UPDATE ${tableName} SET password = ? WHERE id = ?`).run(hashedPassword, id);
      return true;
    },

    count() {
      const db = getDb();
      return db.prepare(`SELECT COUNT(*) AS count FROM ${tableName}`).get().count;
    },
  };
}

module.exports = { createAccountStore };

