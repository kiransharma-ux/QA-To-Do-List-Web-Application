# QA To-Do List Web Application

A complete QA task management app built with Node.js, Express.js, EJS, SQLite, HTML, CSS, and JavaScript.

## Features

- Login/logout with session authentication
- Role-based access for Admin, QA, Dev, and User accounts
- Admin-only user management
- Admin can activate or inactive users from User Management
- Dashboard with task summary cards
- Add QA tasks with tester, priority, status, due date, reproduction steps, expected result, and actual result
- Assign tasks to users from the users table
- View all tasks in a responsive card layout
- Edit tasks
- Delete tasks
- Mark tasks as done
- Change status from the task list
- SQLite database created automatically at startup
- Server-rendered EJS frontend and Express backend in one server

## Project Structure

```txt
qa-todo-app/
├── package.json
├── server.js
├── database.sqlite
├── routes/
│   └── task.routes.js
├── controllers/
│   └── task.controller.js
├── database/
│   └── db.js
├── views/
│   ├── layout.ejs
│   ├── dashboard.ejs
│   ├── add-task.ejs
│   ├── edit-task.ejs
│   └── task-list.ejs
├── public/
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── app.js
└── README.md
```

## Setup

Install dependencies:

```bash
npm install
```

Required auth packages added by this upgrade:

```bash
npm install express-session bcryptjs
```

Start the app:

```bash
npm start
```

Open:

```txt
http://localhost:3000
```

For development with nodemon:

```bash
npm run dev
```

Default admin login:

```txt
Email: admin@test.com
Password: Admin@123
Role: Admin
```

## Vercel Deployment

This project includes `api/index.js` and `vercel.json` so the Express app can run on Vercel.

Deploy from the app folder:

```bash
cd "c:\My Projects_CC\QA To-Do List Web Application\qa-todo-app"
npm install
npm install -g vercel
vercel login
vercel --prod
```

Important: Vercel serverless storage is not persistent. SQLite will work for a demo, but database changes can be lost when the function instance resets. For production, replace SQLite with a hosted database such as Turso, Supabase, Neon, or another persistent database.

## Database

The app uses SQLite. The `database.sqlite` file is created automatically in the project root when the server starts.

The `tasks` table contains:

```sql
id INTEGER PRIMARY KEY AUTOINCREMENT,
title TEXT NOT NULL,
description TEXT,
priority TEXT NOT NULL,
status TEXT NOT NULL,
due_date TEXT,
assigned_tester TEXT,
steps_to_reproduce TEXT,
expected_result TEXT,
actual_result TEXT,
created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
created_by INTEGER,
assigned_to INTEGER
```

The `users` table contains:

```sql
id INTEGER PRIMARY KEY AUTOINCREMENT,
name TEXT NOT NULL,
email TEXT UNIQUE NOT NULL,
password TEXT NOT NULL,
role TEXT NOT NULL,
created_at DATETIME DEFAULT CURRENT_TIMESTAMP
```

## Routes

```txt
GET /login          Login page
POST /login         Login submit
GET /logout         Logout
GET /                Dashboard
GET /tasks           Task List
GET /tasks/add       Add Task Form
POST /tasks/add      Save Task
GET /tasks/edit/:id  Edit Task Form
POST /tasks/edit/:id Update Task
POST /tasks/delete/:id Delete Task
POST /tasks/status/:id Update Status
GET /users           User Management
GET /users/add       Add User Form
POST /users/add      Save User
GET /users/edit/:id  Edit User Form
POST /users/edit/:id Update User
POST /users/delete/:id Delete User
```

## Role Rules

- Admin can view, add, edit, and delete all tasks and users.
- Admin can activate or inactive users. Inactive users cannot login or continue using protected pages.
- QA can add tasks and view all tasks.
- Dev can view only tasks assigned to them and update status/details.
- User can create tasks and view only their own tasks.
