const { db } = require('../db');

/** 写入一条站内通知 */
function notify(userId, type, content, link = '') {
  if (!userId) return;
  db.prepare('INSERT INTO messages (user_id, type, content, link) VALUES (?, ?, ?, ?)').run(userId, type, content, link);
}

module.exports = { notify };
