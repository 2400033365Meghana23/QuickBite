# 🍔 QuickBite

### Smart Multi-Vendor Food Ordering & Management Platform

A full-stack food-ordering application that connects customers, restaurant owners, and administrators through a role-based platform.

Customers can discover restaurants, browse menus, manage their carts, place orders, and track order status. Restaurant owners can manage menus and process incoming orders, while administrators oversee users, restaurants, categories, and platform activity.

**Built with React, Node.js, Express, and MySQL.**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-ES_Modules-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-Database-4479A1?logo=mysql&logoColor=white)
![License](https://img.shields.io/badge/License-Not_Specified-lightgrey)

---

## 📌 Table of Contents

- [Project Overview](#-project-overview)
- [Problem Statement](#-problem-statement)
- [Key Features](#-key-features)
- [Application Screenshots](#-application-screenshots)
- [Technology Stack](#-technology-stack)
- [Application Architecture](#-application-architecture)
- [Database Design](#-database-design)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Installation and Setup](#-installation-and-setup)
- [Environment Configuration](#-environment-configuration)
- [Running the Application](#-running-the-application)
- [API Overview](#-api-overview)
- [Authentication and Security](#-authentication-and-security)
- [Testing and Verification](#-testing-and-verification)
- [Known Limitations](#-known-limitations)
- [Future Enhancements](#-future-enhancements)
- [Author](#-author)

---

## 🚀 Project Overview

QuickBite is designed to simplify food ordering and restaurant management through one integrated web application.

It provides separate workflows for:

- **Customers:** Discover restaurants, explore food menus, place orders, and submit reviews.
- **Restaurant Owners:** Manage restaurant menus and handle customer orders.
- **Administrators:** Manage users, restaurant approvals, food categories, and orders.

The frontend communicates with a REST API built using Node.js and Express. Application data is stored in a MySQL database.

> **Payment Notice:** The current payment workflow is simulated for demonstration purposes. No real money is charged, and no external payment provider is integrated.

## 🎯 Problem Statement

Small restaurant-ordering workflows can involve disconnected menus, customer messages, and manual order updates.

QuickBite brings these activities into one role-based application, providing a centralized workflow for restaurant discovery, menu management, order placement, and order-status administration.

## ✨ Key Features

### 👤 Customer Module

- Customer registration and login.
- Browse approved and available restaurants.
- View restaurant details and food menus.
- Search and filter displayed food items.
- Add, update, and remove cart items.
- Calculate cart totals.
- Place food orders.
- View order history and order status.
- Use a simulated payment workflow.
- Cancel eligible orders before acceptance.
- Submit ratings and reviews for completed orders.
- View public restaurant reviews.

### 🏪 Restaurant Owner Module

- Register as a restaurant owner.
- Submit a restaurant application for approval.
- View assigned restaurants.
- Add, edit, enable, and disable food items.
- Archive menu items instead of physically deleting them.
- View incoming restaurant orders.
- Accept or reject eligible orders.
- Update accepted orders through preparation, ready-for-pickup, and completion stages.
- Access only the restaurants associated with the authenticated owner account.

### 🛡️ Admin Module

- View dashboard statistics and order value.
- View registered users.
- Update account roles.
- Approve restaurant applications.
- Manage restaurant availability.
- Assign or unassign restaurant owners.
- Create, update, and delete food categories.
- View platform orders.
- Apply permitted order-status transitions.

## 📸 Application Screenshots

The following screenshots demonstrate the main customer interface and management dashboards of QuickBite.

### Customer Interface

**1. Home Page**

![QuickBite Home Page](screenshots/home.png)

**2. Restaurants**

![Restaurants Page](screenshots/restaurants.png)

**3. Food Menu**

![Food Menu](screenshots/foodmenu.png)

**4. Shopping Cart**

![Shopping Cart](screenshots/cart.png)

**5. My Orders**

![My Orders](screenshots/myorders.png)

### Management Dashboards

**6. Restaurant Owner Dashboard**

![Restaurant Owner Dashboard](screenshots/owner.png)

**7. Admin Dashboard**

![Admin Dashboard](screenshots/admin.png)

---

## 🧰 Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, React Router 7 |
| Build Tool | Vite 7 |
| Backend | Node.js, Express 5 |
| Database | MySQL |
| Database Driver | mysql2 |
| Authentication | JSON Web Tokens |
| Password Security | bcryptjs |
| Configuration | dotenv |
| Cross-Origin Requests | cors |
| Code Quality | ESLint |

Dependency versions are maintained in the respective `package.json` files.

## 🏗️ Application Architecture

QuickBite follows a client-server architecture.

```mermaid
flowchart TD
    A["Customer / Owner / Admin"] --> B["React Frontend"]
    B --> C["React Router"]
    C --> D["Vite API Proxy"]
    D --> E["Express REST API"]
    E --> F["JWT and Role Middleware"]
    F --> G["API Routes and Controllers"]
    G --> H["MySQL Connection Pool"]
    H --> I[("MySQL Database")]
    G --> J["Simulated Payment Workflow"]
```

**Application flow:**

1. Users interact with the React frontend.
2. Frontend services send API requests.
3. Express receives and processes requests.
4. Authentication and authorization middleware validate protected operations.
5. Controllers interact with MySQL through the connection pool.
6. API responses are returned to the frontend.

During development, Vite forwards `/api` requests to `http://localhost:5000`.

## 🗄️ Database Design

QuickBite uses MySQL to store application information.

| Table | Responsibility |
|---|---|
| `users` | Customer, owner, and administrator accounts |
| `restaurants` | Restaurant details, approval, availability, and ownership |
| `categories` | Food categories |
| `food_items` | Menu items, prices, availability, and archive status |
| `orders` | Customer orders and order status |
| `order_items` | Food items and quantities within orders |
| `payments` | Simulated payment records |
| `reviews` | Customer ratings and comments |

The application connects these records through database relationships and application queries.

### Database Setup Note

The repository currently contains four additive SQL migrations, not the complete base database schema.

The migrations are:

1. `001_restaurant_owner.sql`
2. `002_payment_pending_status.sql`
3. `003_review_order_link.sql`
4. `004_food_archive_flag.sql`

They add restaurant ownership, extend order statuses, connect reviews to orders, and add food-item archiving.

**Important:** A compatible existing QuickBite database is required. The repository does not currently provide a complete base-schema creation script, so an empty database cannot be initialized using these migration files alone.

The migrations must be applied only once, in numeric order, after backing up and checking the existing database.

## 📁 Project Structure

```text
QUICKBITE/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── migrations/
│   ├── routes/
│   ├── scripts/
│   ├── test/
│   ├── utils/
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   └── App.css
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
│
├── screenshots/
│   ├── home.png
│   ├── restaurants.png
│   ├── foodmenu.png
│   ├── cart.png
│   ├── myorders.png
│   ├── owner.png
│   └── admin.png
│
├── .gitignore
└── README.md
```

Generated folders such as `node_modules/` and `dist/` are excluded.

## 💻 Prerequisites

Install the following before running the application:

- Node.js 20.19+ or 22.12+
- npm
- MySQL server (MySQL 8+ recommended)
- MySQL command-line client
- A compatible existing QuickBite base database schema

The complete base-schema creation script is not included in the repository.

## ⚙️ Installation and Setup

### 1. Clone the Repository

```powershell
git clone https://github.com/2400033365Meghana23/QuickBite.git
cd QuickBite
```

### 2. Install Backend Dependencies

```powershell
cd backend
npm install
```

### 3. Install Frontend Dependencies

```powershell
cd ..\frontend
npm install
```

### 4. Configure the Database

Ensure MySQL is running and a compatible existing QuickBite database has been prepared.

The backend expects the database name configured through `DB_NAME`, using `quickbite_db` in the example configuration.

See the database setup section before applying migrations. Do not treat the migration files as a replacement for the base schema.

## 🔐 Environment Configuration

Create the backend environment file:

```powershell
cd ..\backend
Copy-Item .\.env.example .\.env
```

Do not overwrite an existing `.env` file.

Configure the following variables using your own local values:

| Variable | Description |
|---|---|
| `PORT` | Backend server port; defaults to `5000` |
| `DB_HOST` | MySQL hostname |
| `DB_USER` | MySQL username |
| `DB_PASSWORD` | MySQL password |
| `DB_NAME` | Database name |
| `JWT_SECRET` | Secret used for JWT signing and verification |
| `FRONTEND_URL` | Allowed frontend origins for CORS |
| `NODE_ENV` | Runtime environment |

The frontend example file defines:

```env
VITE_API_URL=http://localhost:5000/api
```

The Vite development server uses the configured `/api` proxy. For a production build, configure `VITE_API_URL` to point to the API base URL or serve the API at `/api`.

Never commit real credentials, passwords, or JWT secrets.

## ▶️ Running the Application

Start the backend in the first terminal:

```powershell
cd backend
npm run dev
```

The backend listens on port `5000` by default.

Start the frontend in a second terminal:

```powershell
cd frontend
npm run dev
```

Open the URL printed by Vite, normally:

```text
http://localhost:5173
```

If Vite selects another port, update `FRONTEND_URL` to allow that frontend origin.

### Creating an Administrator Account

Public registration supports customer and owner accounts, not administrator accounts.

After registering the intended account, use the local promotion command:

```powershell
cd backend
npm run admin:promote -- admin@example.com
```

Replace the example email with the registered account's email address. Sign out and sign in again to obtain a JWT with the updated role.

## 🔗 API Overview

All endpoints are mounted under `/api`.

| Module | Endpoint Examples | Access |
|---|---|---|
| Authentication | `/auth/register`, `/auth/login`, `/auth/me` | Public / JWT |
| Restaurants | `/restaurants`, `/restaurants/:id` | Public |
| Food | `/food`, `/food/restaurant/:id` | Public |
| Orders | `/orders`, `/orders/my-orders`, `/orders/:id/cancel` | JWT |
| Payments | `/payments/orders/:orderId/demo`, `/payments/:paymentId/demo-result` | JWT |
| Reviews | `/reviews`, `/reviews/restaurants/:id` | Customer JWT / Public |
| Owner | `/owner/dashboard`, `/owner/food`, `/owner/orders` | Owner JWT |
| Admin | `/admin/dashboard`, `/admin/users`, `/admin/restaurants`, `/admin/categories`, `/admin/orders` | Admin JWT |

Additional endpoints support individual CRUD operations and permitted order-status updates.

Service checks:

- `GET /api/health`
- `GET /api/db-check`

See the backend route modules for the complete endpoint definitions and supported request formats.

## 🔒 Authentication and Security

- Passwords are hashed using `bcryptjs`.
- JWTs are issued after successful login and expire after one day.
- Protected requests use bearer-token authentication.
- Backend middleware verifies the current account and role.
- Owner routes enforce restaurant ownership checks.
- SQL values are passed as query parameters.
- Express JSON request bodies are limited to 100 KB.
- CORS uses configured frontend-origin restrictions.
- Environment secrets are excluded from version control.

These controls support the current demonstration scope. A separate security review is required before production deployment.

## 🧪 Testing and Verification

Project verification performed during development includes:

| Check | Result |
|---|---|
| Backend unit tests | 11 passed, 0 failed |
| Frontend ESLint | Passed |
| Frontend production build | Passed |
| Customer registration and login | Manually checked |
| Cart and order placement | Manually checked |
| Simulated payment and order history | Manually checked |
| Restaurant owner workflow | Manually checked |
| Admin dashboard workflow | Manually checked |

These results describe the checks performed during development. They are not a claim that every test was rerun during this README update.

Run the checks locally:

**Backend tests**

```powershell
cd backend
npm test
```

**API smoke checks**

```powershell
npm run smoke
```

The backend and MySQL must be running and configured for the smoke checks.

**Frontend checks**

```powershell
cd frontend
npm run lint
npm run build
```

## ⚠️ Known Limitations

- Payment processing is simulated; no real payment provider is integrated.
- Duplicate order submissions are not protected by an idempotency mechanism.
- Live courier location and real-time delivery tracking are not implemented.
- A complete base database schema is not included.
- Owner-submitted restaurant applications require administrator approval and owner assignment.
- Administrator promotion is performed using a local command.

## 🔮 Future Enhancements

- Implement idempotency protection for order creation.
- Integrate a real payment provider and verified payment webhooks.
- Add real-time delivery updates.
- Include a complete versioned database schema and setup guide.
- Expand automated integration and browser testing.
- Add API rate limiting and production monitoring.

## 👩‍💻 Author

**Meghana Lalam**

- GitHub: [2400033365Meghana23](https://github.com/2400033365Meghana23)
- Project Repository: [QuickBite](https://github.com/2400033365Meghana23/QuickBite)

---

*QuickBite — Bringing customers, restaurants, and food ordering together.*