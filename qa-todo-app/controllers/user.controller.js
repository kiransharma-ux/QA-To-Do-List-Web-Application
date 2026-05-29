const bcrypt = require('bcryptjs');
const db = require('../database/db');

const roles = ['Admin', 'QA', 'Dev', 'User'];

const dbAll = (sql, params = []) => new Promise((resolve, reject) => {
  db.all(sql, params, (error, rows) => (error ? reject(error) : resolve(rows)));
});

const dbGet = (sql, params = []) => new Promise((resolve, reject) => {
  db.get(sql, params, (error, row) => (error ? reject(error) : resolve(row)));
});

const dbRun = (sql, params = []) => new Promise((resolve, reject) => {
  db.run(sql, params, function runComplete(error) {
    if (error) {
      reject(error);
      return;
    }

    resolve({ id: this.lastID, changes: this.changes });
  });
});

const createdDate = (value) => {
  if (!value) return '';
  const date = new Date(value.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const normalizeUser = (body) => ({
  name: (body.name || '').trim(),
  email: (body.email || '').trim().toLowerCase(),
  password: body.password || '',
  role: body.role || ''
});

const validateUser = (user, isEdit = false) => {
  const errors = [];
  if (!user.name) errors.push('Name is required.');
  if (!user.email) errors.push('Email is required.');
  if (!isEdit && !user.password) errors.push('Password is required.');
  if (!roles.includes(user.role)) errors.push('Role is required.');
  return errors;
};

const renderForm = (res, view, statusCode, user, errors) => {
  res.status(statusCode).render(view, {
    title: view === 'add-user' ? 'Add User' : 'Edit User',
    activePage: 'users',
    user,
    roles,
    errors
  });
};

exports.listUsers = async (req, res) => {
  try {
    const users = await dbAll('SELECT id, name, email, role, is_active, created_at FROM users ORDER BY created_at DESC, id DESC');
    res.render('user-list', {
      title: 'User Management',
      activePage: 'users',
      users,
      createdDate
    });
  } catch (error) {
    console.error(error);
    res.status(500).send('Unable to load users.');
  }
};

exports.showAddForm = (req, res) => {
  renderForm(res, 'add-user', 200, {}, []);
};

exports.addUser = async (req, res) => {
  const user = normalizeUser(req.body);
  const errors = validateUser(user);

  if (errors.length) {
    renderForm(res, 'add-user', 400, user, errors);
    return;
  }

  try {
    const hashedPassword = bcrypt.hashSync(user.password, 10);
    await dbRun(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [user.name, user.email, hashedPassword, user.role]
    );
    res.redirect('/users');
  } catch (error) {
    if (error.message.includes('UNIQUE')) {
      errors.push('Email already exists.');
      renderForm(res, 'add-user', 400, user, errors);
      return;
    }

    console.error(error);
    res.status(500).send('Unable to add user.');
  }
};

exports.showEditForm = async (req, res) => {
  try {
    const user = await dbGet('SELECT id, name, email, role FROM users WHERE id = ?', [req.params.id]);
    if (!user) {
      res.redirect('/users');
      return;
    }

    renderForm(res, 'edit-user', 200, user, []);
  } catch (error) {
    console.error(error);
    res.status(500).send('Unable to load user.');
  }
};

exports.updateUser = async (req, res) => {
  const user = normalizeUser(req.body);
  user.id = req.params.id;
  const errors = validateUser(user, true);

  if (errors.length) {
    renderForm(res, 'edit-user', 400, user, errors);
    return;
  }

  try {
    if (user.password) {
      const hashedPassword = bcrypt.hashSync(user.password, 10);
      await dbRun(
        'UPDATE users SET name = ?, email = ?, password = ?, role = ? WHERE id = ?',
        [user.name, user.email, hashedPassword, user.role, user.id]
      );
    } else {
      await dbRun(
        'UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?',
        [user.name, user.email, user.role, user.id]
      );
    }

    if (Number(req.session.user.id) === Number(user.id)) {
      req.session.user.name = user.name;
      req.session.user.email = user.email;
      req.session.user.role = user.role;
    }

    res.redirect('/users');
  } catch (error) {
    if (error.message.includes('UNIQUE')) {
      errors.push('Email already exists.');
      renderForm(res, 'edit-user', 400, user, errors);
      return;
    }

    console.error(error);
    res.status(500).send('Unable to update user.');
  }
};

exports.deleteUser = async (req, res) => {
  if (Number(req.session.user.id) === Number(req.params.id)) {
    res.redirect('/users');
    return;
  }

  try {
    await dbRun('UPDATE tasks SET assigned_to = NULL WHERE assigned_to = ?', [req.params.id]);
    await dbRun('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.redirect('/users');
  } catch (error) {
    console.error(error);
    res.status(500).send('Unable to delete user.');
  }
};

exports.toggleUserStatus = async (req, res) => {
  if (Number(req.session.user.id) === Number(req.params.id)) {
    res.redirect('/users');
    return;
  }

  try {
    const user = await dbGet('SELECT id, is_active FROM users WHERE id = ?', [req.params.id]);
    if (!user) {
      res.redirect('/users');
      return;
    }

    const nextStatus = Number(user.is_active) === 1 ? 0 : 1;
    await dbRun('UPDATE users SET is_active = ? WHERE id = ?', [nextStatus, req.params.id]);
    res.redirect('/users');
  } catch (error) {
    console.error(error);
    res.status(500).send('Unable to update user status.');
  }
};
