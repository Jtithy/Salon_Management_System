<<<<<<< HEAD
This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
=======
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
>>>>>>> 1e5c2de754e82ae82ba78f632c68a8b405cf7941
