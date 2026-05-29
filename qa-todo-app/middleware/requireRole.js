module.exports = (...allowedRoles) => (req, res, next) => {
  if (!req.session.user) {
    res.redirect('/login');
    return;
  }

  if (!allowedRoles.includes(req.session.user.role)) {
    res.status(403).render('dashboard', {
      title: 'Access Denied',
      activePage: 'dashboard',
      counts: {},
      recentTasks: [],
      helpers: {
        formatDate: () => '',
        createdDate: () => '',
        statusClass: () => '',
        priorityClass: () => '',
        canAddTask: () => false
      },
      serverError: 'You do not have permission to access that section.'
    });
    return;
  }

  next();
};
