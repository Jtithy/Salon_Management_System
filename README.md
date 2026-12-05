# Salon Management System

Bilingual men's salon management application using HTML, CSS, JavaScript, Node.js, Express, MySQL, and Electron.

## Features currently connected to MySQL
- Customer list and customer creation
- Service list and service creation
- Service price updates
- Database health endpoint (`/api/health`)

Other modules still use the existing frontend demo state and have not yet been connected to MySQL.

## Setup (Windows PowerShell)

Run commands from the project root (the folder containing `package.json`):

```powershell
cd "D:\02_Front_End\Projects\Salon_Management_System"
Copy-Item .env.example .env
npm install
```

Edit `.env` and set `DB_PASSWORD` to your actual local MySQL password. Do not commit `.env` or share its contents.

Open `database/salon_management.sql` in MySQL Workbench and execute it. If the `services` table already existed before the `category` field was added, execute `database/migration_services_category.sql` once. If that migration reports that `category` already exists, do not run it again.

Start the server:

```powershell
npm start
```

Open `http://127.0.0.1:3000` and check `http://127.0.0.1:3000/api/health`.

## API endpoints

- `GET /api/health` — checks MySQL connectivity
- `GET /api/customers` — list customers, visits, spend, and latest invoice date
- `POST /api/customers` — create a customer (`name`, `phone`, optional `email`, `notes`)
- `GET /api/services` — list active services
- `POST /api/services` — create a service (`name`, `category`, `duration`, `price`)
- `PATCH /api/services/:id/price` — update an active service's price

## Notes

- The `Frontend/locales/` directory contains the English and Bangla translation files.
- `npm install` creates a new `package-lock.json` matching this `package.json`.
- This is an incremental integration. Billing, queue, staff, inventory, reports, authentication, and audit logging still need their own backend APIs before production use.
