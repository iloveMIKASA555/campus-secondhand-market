const { db } = require('../db');

function notify(userId, type, content, link = '') {
  if (!userId) return;
  db.prepare('INSERT INTO messages (user_id, type, content, link) VALUES (?, ?, ?, ?)').run(userId, type, content, link);
}

module.exports = { notify };
