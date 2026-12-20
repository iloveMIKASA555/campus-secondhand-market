class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function ok(res, data = null, message = 'ok', status = 200) {
  res.status(status).json({ code: 0, message, data });
}

function genOrderNo() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  const rand = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `SH${stamp}${rand}`;
}

function safeUser(row) {
  if (!row) return null;
  const { password, ...rest } = row;
  return rest;
}

module.exports = { HttpError, ok, genOrderNo, safeUser };
