const path = require('path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const session = require('express-session');
const taskRoutes = require('./routes/task.routes');
require('./database/db');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('layout', 'layout');

app.use(expressLayouts);
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: process.env.SESSION_SECRET || 'qa-todo-session-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 8
  }
}));

app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  next();
});

app.use('/', taskRoutes);

app.use((req, res) => {
  res.status(404).send('Page not found. Go back to http://localhost:3000');
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`QA To-Do app running at http://localhost:${PORT}`);
  });
}

module.exports = app;
