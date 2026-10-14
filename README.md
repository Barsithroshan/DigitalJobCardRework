# Digital Job Card System

A full-stack web application for managing CNC/mechanical industry job cards digitally.

This system replaces paper-based job cards with a modern web-based workflow where admins can create jobs, assign them to operators, and monitor job progress in real time.

## Project Overview

The **Digital Job Card System** is designed for mechanical and CNC industries where raw materials such as rods, bushes, shafts, plates, and metal components are machined according to customer requirements.

The system supports three user roles:

1. Super Admin
2. Admin
3. Operator / User

## Main Features

### Super Admin

* Login securely
* View full dashboard
* Create, edit, and manage users
* Create admins and operators
* Create and assign job cards
* View all jobs
* Monitor job status remotely
* Track pending, running, paused, completed, inspection, approved, rework, and rejected jobs
* View reports
* Export reports as PDF and Excel

### Admin

* Login securely
* Create job cards
* Add customer details
* Add drawing number, part name, material, thickness, quantity, machine, and operator
* Assign jobs to operators
* Monitor assigned jobs
* Review operator remarks
* Enter or review inspection details
* Mark jobs as completed or sent for inspection

### Operator / User

* Login securely
* View only assigned jobs
* Open job card details
* Start job
* Pause job
* Resume job
* Stop job
* Enter remarks
* Enter achieved dimensions
* Submit job completion

## Technology Stack

This project uses Option 01:

### Frontend

* React.js
* Vite
* Tailwind CSS
* React Router
* Axios

### Backend

* Node.js
* Express.js
* Prisma ORM
* JWT Authentication
* bcrypt for password hashing

### Database

* PostgreSQL

## Folder Structure

```bash
digital-job-card-system/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡
ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ backend/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ prisma/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ schema.prisma
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬ÂÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ seed.js
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ src/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ controllers/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ middleware/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ routes/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ utils/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬ÂÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ server.js
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ .env.example
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ package.json
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬ÂÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ README.md
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡
ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ frontend/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ src/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ assets/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ components/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ context/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ layouts/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ pages/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ services/
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ App.jsx
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬ÂÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ main.jsx
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ index.html
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ package.json
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ…â€œÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ tailwind.config.js
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡   ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬ÂÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ vite.config.js
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬Å¡
ÃƒÂ¢Ã¢â‚¬ÂÃ¢â‚¬ÂÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ README.md
```

## Prerequisites

Before running the project, install the following:

* Node.js
* npm
* PostgreSQL
* Git, optional

Recommended versions:

```bash
node -v
```

Node.js version 18 or above is recommended.

```bash
npm -v
```

npm version 9 or above is recommended.

## PostgreSQL Database Setup

Create a PostgreSQL database.

Example database name:

```bash
digital_job_card_system
```

Example PostgreSQL connection URL:

```bash
postgresql://postgres:your_password@localhost:5432/digital_job_card_system
```

Replace `your_password` with your actual PostgreSQL password.

## Backend Setup

Go to the backend folder:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file inside the `backend` folder.

You can copy from `.env.example` if available.

Example `.env` file:

```env
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/digital_job_card_system"
JWT_SECRET="digital_job_card_secret_key"
PORT=5000
```

Replace the database URL with your actual PostgreSQL credentials.

## Prisma Database Setup

Generate Prisma client:

```bash
npx prisma generate
```

Run the existing database migrations:

```bash
npm run db:migrate
```

Use `npx prisma migrate dev --name <name>` only when you are creating a new migration during development. That command needs PostgreSQL permission to create a temporary shadow database. If your database user cannot create databases, either use `npm run db:migrate` for existing migrations, or create a separate shadow database and configure `shadowDatabaseUrl` later.

Seed the database with demo data:

```bash
npm run seed
```

If `npm run seed` is not available, use:

```bash
node prisma/seed.js
```

## Start Backend Server

From the `backend` folder, run:

```bash
npm run dev
```

The backend should run on:

```bash
http://localhost:5000
```

## Frontend Setup

Open a new terminal.

Go to the frontend folder:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file inside the `frontend` folder.

Example:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

The frontend should run on:

```bash
http://localhost:5173
```

## Demo Login Details

After seeding the database, use these login credentials.

### Super Admin

```text
Email: superadmin@digitaljobcard.local
Password: password123
```

### Admin

```text
Email: admin@digitaljobcard.local
Password: password123
```

### Operator

```text
Email: operator@digitaljobcard.local
Password: password123
```

## Recommended Workflow

### Step 1: Super Admin Login

Login as Super Admin.

Super Admin can:

* View dashboard
* Create users
* Create admins
* Create operators
* View all job cards
* Monitor production

### Step 2: Admin Creates Job Card

Login as Admin.

Admin can create a new job card with details such as:

* Job card number
* Date
* Customer name
* Drawing number
* Part name
* Material type
* Raw material size
* Thickness
* Quantity
* Program number
* Machine number
* Operator name
* Job instructions
* Priority
* Delivery date

### Step 3: Operator Starts Work

Login as Operator.

Operator can:

* View assigned jobs
* Open job card
* Click Start Job
* Click Pause Job if needed
* Click Resume Job
* Click Stop Job
* Enter remarks
* Enter achieved dimension
* Submit job

### Step 4: Admin / Super Admin Reviews

Admin or Super Admin can:

* Review completed job
* Enter inspection report
* Mark job as approved, rework, or rejected
* Export report

## Job Status Flow

The system follows this basic job flow:

```text
Created ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Assigned ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Started ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Paused ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Resumed ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Completed ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Inspection ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Approved / Rework / Rejected
```

## Important Job Card Fields

The digital job card includes:

* Job Card Number
* Date
* Customer Name
* Drawing Number
* Part Name
* Material Type
* Raw Material Size
* Required Dimension
* Thickness
* Quantity
* Program Number
* Machine Number
* Operator Name
* Priority
* Delivery Date
* Job Instructions
* Remarks
* Drawing Dimension
* Achieved Dimension
* Inspection Status

## API Overview

The backend may include APIs like:

```text
POST   /api/auth/login
GET    /api/auth/me

GET    /api/users
POST   /api/users
PUT    /api/users/:id
DELETE /api/users/:id

GET    /api/customers
POST   /api/customers

GET    /api/machines
POST   /api/machines

GET    /api/job-cards
POST   /api/job-cards
GET    /api/job-cards/:id
PUT    /api/job-cards/:id

POST   /api/job-cards/:id/start
POST   /api/job-cards/:id/pause
POST   /api/job-cards/:id/resume
POST   /api/job-cards/:id/stop
POST   /api/job-cards/:id/submit

GET    /api/reports
GET    /api/reports/pdf
GET    /api/reports/excel
```

## Environment Variables

### Backend `.env`

```env
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/digital_job_card_system"
JWT_SECRET="digital_job_card_secret_key"
PORT=5000
```

### Frontend `.env`

```env
VITE_API_URL=http://localhost:5000/api
```

## Common Commands

### Backend

Install packages:

```bash
npm install
```

Start development server:

```bash
npm run dev
```

Generate Prisma client:

```bash
npx prisma generate
```

Run existing migrations:

```bash
npm run db:migrate
```

Create a new migration only during development:

```bash
npm run db:dev -- --name your_change_name
```

If `migrate dev` shows `P3014 permission denied to create database`, your PostgreSQL user cannot create Prisma's shadow database. Use `npm run db:migrate` to apply the existing migrations, or grant `CREATEDB`/configure a dedicated shadow database.

Open Prisma Studio:

```bash
npx prisma studio
```

### Frontend

Install packages:

```bash
npm install
```

Start development server:

```bash
npm run dev
```

Build frontend:

```bash
npm run build
```

Preview production build:

```bash
npm run preview
```

## Troubleshooting

### Database connection error

Check your backend `.env` file.

Make sure your PostgreSQL database is running and the `DATABASE_URL` is correct.

Example:

```env
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/digital_job_card_system"
```

### Prisma migration error

### PostgreSQL permission error P3018 / 42501

If `npm run db:migrate` fails with `permission denied for database digital_job_card_system`, login to PostgreSQL as an admin user, usually `postgres`, and run:

```sql
GRANT CONNECT ON DATABASE digital_job_card_system TO test_user;
GRANT USAGE, CREATE ON SCHEMA public TO test_user;
```

You can also run the helper script in this project from the `server` folder:

```bash
psql -U postgres -d digital_job_card_system -f prisma/postgres_permissions.sql
```

After fixing permissions, mark the failed migration as rolled back, then apply it again:

```bash
npx prisma migrate resolve --rolled-back 20260625035805_init
npm run db:migrate
npm run seed
```

The seed command must be run only after migration succeeds, otherwise tables like `public.users` will not exist.

If you are applying the migrations already present in this project, run:

```bash
cd server
npm run db:migrate
```

If `npx prisma migrate dev --name init` fails with `P3014 permission denied to create database`, that is because `migrate dev` needs to create a shadow database. For this project setup, use `migrate deploy` / `npm run db:migrate` unless you are creating new migrations.

If the database has old test data and you want to reset it:

```bash
npx prisma migrate reset
```

This will delete existing database data.

### Frontend API error

Check the frontend `.env` file:

```env
VITE_API_URL=http://localhost:5000/api
```

Also make sure the backend server is running.


### Seed error 42P10 / ON CONFLICT

If `npm run seed` fails with `there is no unique or exclusion constraint matching the ON CONFLICT specification`, apply the corrective unique-index migration first:

```bash
npm run db:migrate
npm run seed
```

This project includes `20260628090000_align_prisma_unique_indexes` to make PostgreSQL indexes match Prisma `@unique` fields used by `upsert`.
### Login not working

Make sure you have seeded the database:

```bash
npm run seed
```

or:

```bash
node prisma/seed.js
```

Then try the demo login again.

## Suggested Future Improvements

The following features can be added later:

* QR code for every job card
* Barcode scanning
* Drawing file upload
* Job photo upload
* WhatsApp notification
* Email notification
* Machine utilization analytics
* Operator productivity chart
* Customer portal
* Inventory and raw material tracking
* Invoice and billing module
* Android mobile app
* CNC program file attachment
* Multi-branch support
* Approval workflow
* Audit logs

## Production Deployment Suggestions

For production deployment, you can use:

### Frontend

* Vercel
* Netlify
* Render
* DigitalOcean
* VPS hosting

### Backend

* Render
* Railway
* DigitalOcean
* AWS EC2
* VPS hosting

### Database

* Supabase PostgreSQL
* Neon PostgreSQL
* Railway PostgreSQL
* Render PostgreSQL
* DigitalOcean Managed PostgreSQL

For a real factory environment, a VPS or cloud server is recommended so the Super Admin can monitor jobs remotely.

## Security Notes

Before using this project in production:

* Change the `JWT_SECRET`
* Use strong passwords
* Enable HTTPS
* Add proper validation
* Add rate limiting
* Add audit logs
* Restrict API access by user role
* Backup the database regularly
* Use secure file storage for drawings and job images

## Project Name

```text
Digital Job Card System
```

## Description

A modern web-based job card management system for CNC and mechanical manufacturing industries.

It helps factories digitize job creation, job assignment, machine work tracking, operator timing, inspection reports, and production monitoring.
