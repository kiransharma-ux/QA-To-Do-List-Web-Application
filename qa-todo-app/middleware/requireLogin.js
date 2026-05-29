const db = require('../database/db');

const dbGet = (sql, params = []) => new Promise((resolve, reject) => {
  db.get(sql, params, (error, row) => (error ? reject(error) : resolve(row)));
});

module.exports = async (req, res, next) => {
  if (!req.session.user) {
    res.redirect('/login');
    return;
  }

  try {
    const user = await dbGet('SELECT id, is_active FROM users WHERE id = ?', [req.session.user.id]);
    if (!user || Number(user.is_active) !== 1) {
      req.session.destroy(() => {
        res.redirect('/login');
      });
      return;
    }

    next();
  } catch (error) {
    console.error(error);
    res.status(500).send('Unable to verify login status.');
  }
};
