const bcrypt = require('bcryptjs');
const db = require('../database/db');

const dbGet = (sql, params = []) => new Promise((resolve, reject) => {
  db.get(sql, params, (error, row) => (error ? reject(error) : resolve(row)));
});

exports.showLogin = (req, res) => {
  if (req.session.user) {
    res.redirect('/');
    return;
  }

  res.render('login', {
    title: 'Login',
    layout: false,
    error: null,
    email: ''
  });
};

exports.login = async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';

  try {
    const user = await dbGet('SELECT * FROM users WHERE email = ?', [email]);
    const isValid = user && bcrypt.compareSync(password, user.password);

    if (!isValid) {
      res.status(400).render('login', {
        title: 'Login',
        layout: false,
        error: 'Invalid email or password.',
        email
      });
      return;
    }

    if (Number(user.is_active) !== 1) {
      res.status(403).render('login', {
        title: 'Login',
        layout: false,
        error: 'Your account is inactive. Please contact an administrator.',
        email
      });
      return;
    }

    req.session.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    res.redirect('/');
  } catch (error) {
    console.error(error);
    res.status(500).render('login', {
      title: 'Login',
      layout: false,
      error: 'Unable to login right now.',
      email
    });
  }
};

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
};
