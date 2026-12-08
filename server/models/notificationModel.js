const { v4: uuidv4 } = require("uuid");
const { getDb } = require("../config/db");

const notificationModel = {
  create({ userEmail, title, message, type = "info" }) {
    const db = getDb();
    const id = `ntf_${uuidv4().slice(0, 8)}`;
    const createdAt = new Date().toISOString();
    db.prepare(`
      INSERT INTO notifications (id, userEmail, title, message, type, read, createdAt)
      VALUES (?, ?, ?, ?, ?, 0, ?)
    `).run(id, userEmail.toLowerCase(), title, message, type, createdAt);
    return { id, userEmail: userEmail.toLowerCase(), title, message, type, read: false, createdAt };
  },

  findByUserEmail(userEmail) {
    const db = getDb();
    return db
      .prepare("SELECT * FROM notifications WHERE LOWER(userEmail) = LOWER(?) ORDER BY createdAt DESC LIMIT 25")
      .all(userEmail)
      .map((n) => ({ ...n, read: Boolean(n.read) }));
  },

  markAllRead(userEmail) {
    const db = getDb();
    db.prepare("UPDATE notifications SET read = 1 WHERE LOWER(userEmail) = LOWER(?)").run(userEmail);
    return true;
  },
};

module.exports = notificationModel;

