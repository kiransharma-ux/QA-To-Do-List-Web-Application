const express = require('express');
const taskController = require('../controllers/task.controller');
const authController = require('../controllers/auth.controller');
const userController = require('../controllers/user.controller');
const requireLogin = require('../middleware/requireLogin');
const requireRole = require('../middleware/requireRole');

const router = express.Router();

router.get('/login', authController.showLogin);
router.post('/login', authController.login);
router.get('/logout', authController.logout);

router.get('/', requireLogin, taskController.dashboard);
router.get('/tasks', requireLogin, taskController.listTasks);
router.get('/tasks/add', requireLogin, requireRole('Admin', 'QA', 'User'), taskController.showAddForm);
router.post('/tasks/add', requireLogin, requireRole('Admin', 'QA', 'User'), taskController.addTask);
router.get('/tasks/edit/:id', requireLogin, taskController.showEditForm);
router.post('/tasks/edit/:id', requireLogin, taskController.updateTask);
router.post('/tasks/delete/:id', requireLogin, taskController.deleteTask);
router.post('/tasks/status/:id', requireLogin, taskController.updateStatus);

router.get('/users', requireLogin, requireRole('Admin'), userController.listUsers);
router.get('/users/add', requireLogin, requireRole('Admin'), userController.showAddForm);
router.post('/users/add', requireLogin, requireRole('Admin'), userController.addUser);
router.get('/users/edit/:id', requireLogin, requireRole('Admin'), userController.showEditForm);
router.post('/users/edit/:id', requireLogin, requireRole('Admin'), userController.updateUser);
router.post('/users/toggle/:id', requireLogin, requireRole('Admin'), userController.toggleUserStatus);
router.post('/users/delete/:id', requireLogin, requireRole('Admin'), userController.deleteUser);

module.exports = router;
