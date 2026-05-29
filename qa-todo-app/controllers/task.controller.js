const db = require('../database/db');

const priorities = ['Low', 'Medium', 'High'];
const statuses = ['Pending', 'In Progress', 'Done'];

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

const normalizeTask = (body) => ({
  title: (body.title || '').trim(),
  description: (body.description || '').trim(),
  priority: body.priority || '',
  status: body.status || '',
  due_date: body.due_date || '',
  assigned_tester: (body.assigned_tester || '').trim(),
  assigned_to: body.assigned_to || '',
  steps_to_reproduce: (body.steps_to_reproduce || '').trim(),
  expected_result: (body.expected_result || '').trim(),
  actual_result: (body.actual_result || '').trim()
});

const validateTask = (task) => {
  const errors = [];

  if (!task.title) errors.push('Task title is required.');
  if (!priorities.includes(task.priority)) errors.push('Priority is required.');
  if (!statuses.includes(task.status)) errors.push('Status is required.');

  return errors;
};

const formatDate = (value) => {
  if (!value) return 'No due date';

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const createdDate = (value) => {
  if (!value) return '';

  const date = new Date(value.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const helpers = {
  priorities,
  statuses,
  formatDate,
  createdDate,
  statusClass: (status) => String(status || '').toLowerCase().replace(/\s+/g, '-'),
  priorityClass: (priority) => String(priority || '').toLowerCase(),
  canAddTask: (user) => ['Admin', 'QA', 'User'].includes(user.role),
  canEditTask: () => true,
  canDeleteTask: () => true,
  canUpdateStatus: () => true
};

const taskSelect = `
  SELECT
    tasks.*,
    creator.name AS created_by_name,
    assignee.name AS assigned_to_name
  FROM tasks
  LEFT JOIN users creator ON creator.id = tasks.created_by
  LEFT JOIN users assignee ON assignee.id = tasks.assigned_to
`;

const scopedWhere = (user) => {
  if (user.role === 'Dev') {
    return { clause: 'WHERE tasks.assigned_to = ?', params: [user.id] };
  }

  return { clause: '', params: [] };
};

const renderError = (res, error) => {
  console.error(error);
  res.status(500).render('dashboard', {
    title: 'Server Error',
    activePage: 'dashboard',
    counts: {},
    recentTasks: [],
    helpers,
    serverError: 'Something went wrong. Please try again.'
  });
};

const getUsers = () => dbAll('SELECT id, name, email, role FROM users ORDER BY name ASC');

exports.dashboard = async (req, res) => {
  try {
    const scope = scopedWhere(req.session.user);
    const countRows = await dbAll(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS inProgress,
        SUM(CASE WHEN status = 'Done' THEN 1 ELSE 0 END) AS completed,
        SUM(CASE WHEN priority = 'High' THEN 1 ELSE 0 END) AS highPriority
      FROM tasks
      ${scope.clause}
    `, scope.params);
    const recentTasks = await dbAll(`
      ${taskSelect}
      ${scope.clause}
      ORDER BY tasks.created_at DESC, tasks.id DESC
      LIMIT 5
    `, scope.params);

    res.render('dashboard', {
      title: `Welcome Back, ${req.session.user.name}`,
      activePage: 'dashboard',
      counts: countRows[0] || {},
      recentTasks,
      helpers,
      serverError: null
    });
  } catch (error) {
    renderError(res, error);
  }
};

exports.listTasks = async (req, res) => {
  try {
    const scope = scopedWhere(req.session.user);
    const tasks = await dbAll(`
      ${taskSelect}
      ${scope.clause}
      ORDER BY tasks.created_at DESC, tasks.id DESC
    `, scope.params);

    res.render('task-list', {
      title: 'Task List',
      activePage: 'tasks',
      tasks,
      helpers
    });
  } catch (error) {
    renderError(res, error);
  }
};

exports.showAddForm = async (req, res) => {
  try {
    const users = await getUsers();
    res.render('add-task', {
      title: 'Add Task',
      activePage: 'add',
      errors: [],
      task: {},
      users,
      helpers
    });
  } catch (error) {
    renderError(res, error);
  }
};

exports.addTask = async (req, res) => {
  const task = normalizeTask(req.body);
  const errors = validateTask(task);

  if (errors.length) {
    const users = await getUsers();
    res.status(400).render('add-task', {
      title: 'Add Task',
      activePage: 'add',
      errors,
      task,
      users,
      helpers
    });
    return;
  }

  try {
    const assignedTo = task.assigned_to ? Number(task.assigned_to) : null;
    await dbRun(`
      INSERT INTO tasks (
        title, description, priority, status, due_date, assigned_tester,
        assigned_to, created_by, steps_to_reproduce, expected_result, actual_result
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      task.title,
      task.description,
      task.priority,
      task.status,
      task.due_date,
      task.assigned_tester,
      assignedTo,
      req.session.user.id,
      task.steps_to_reproduce,
      task.expected_result,
      task.actual_result
    ]);

    res.redirect('/tasks');
  } catch (error) {
    renderError(res, error);
  }
};

exports.showEditForm = async (req, res) => {
  try {
    const task = await dbGet('SELECT * FROM tasks WHERE id = ?', [req.params.id]);

    if (!task) {
      res.redirect('/tasks');
      return;
    }

    const users = await getUsers();
    res.render('edit-task', {
      title: 'Edit Task',
      activePage: 'tasks',
      errors: [],
      task,
      users,
      helpers
    });
  } catch (error) {
    renderError(res, error);
  }
};

exports.updateTask = async (req, res) => {
  const task = normalizeTask(req.body);
  const errors = validateTask(task);
  task.id = req.params.id;

  if (errors.length) {
    const users = await getUsers();
    res.status(400).render('edit-task', {
      title: 'Edit Task',
      activePage: 'tasks',
      errors,
      task,
      users,
      helpers
    });
    return;
  }

  try {
    const assignedTo = task.assigned_to ? Number(task.assigned_to) : null;
    await dbRun(`
      UPDATE tasks
      SET title = ?, description = ?, priority = ?, status = ?, due_date = ?,
          assigned_tester = ?, assigned_to = ?, steps_to_reproduce = ?,
          expected_result = ?, actual_result = ?
      WHERE id = ?
    `, [
      task.title,
      task.description,
      task.priority,
      task.status,
      task.due_date,
      task.assigned_tester,
      assignedTo,
      task.steps_to_reproduce,
      task.expected_result,
      task.actual_result,
      req.params.id
    ]);

    res.redirect('/tasks');
  } catch (error) {
    renderError(res, error);
  }
};

exports.deleteTask = async (req, res) => {
  try {
    await dbRun('DELETE FROM tasks WHERE id = ?', [req.params.id]);
    res.redirect('/tasks');
  } catch (error) {
    renderError(res, error);
  }
};

exports.updateStatus = async (req, res) => {
  const nextStatus = req.body.status === 'Done' ? 'Done' : req.body.status;

  if (!statuses.includes(nextStatus)) {
    res.redirect('/tasks');
    return;
  }

  try {
    const task = await dbGet('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    if (!task || !helpers.canUpdateStatus(req.session.user, task)) {
      res.redirect('/tasks');
      return;
    }

    await dbRun('UPDATE tasks SET status = ? WHERE id = ?', [nextStatus, req.params.id]);
    res.redirect('/tasks');
  } catch (error) {
    renderError(res, error);
  }
};
