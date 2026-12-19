# QuickBite

QuickBite is a full-stack food-ordering application with customer, restaurant-owner, and administrator workflows. Customers can browse available restaurants and menus, manage a cart, place orders, and use a simulated payment flow. Owners manage menu items and progress orders; administrators manage users, restaurants, categories, and orders.

## 1. Project Overview

QuickBite provides a single web application for ordering food from approved restaurants. Its React frontend communicates with a Node.js/Express REST API, which reads and updates a MySQL database.

Payments are simulated for demonstration purposes only. QuickBite does not charge money or integrate with a payment provider.

## 2. Problem Statement

Small food-ordering workflows often rely on disconnected menus, customer messages, and manual order updates. QuickBite brings restaurant discovery, order submission, menu administration, and order-status management into a role-based web application.

## 3. Key Features

### Customer Module

- Register and sign in as a customer.
- Browse restaurants that are both approved and available.
- Browse restaurant menus and search/filter the displayed food.
- Add food to the cart, adjust quantities, remove items, and see the calculated total.
- Place an order and view order history and status.
- Start a simulated payment and record a demo success or failure.
- Cancel an order while it is still in a cancellable pre-acceptance state.
- Submit one rating and review for a completed order and view public restaurant reviews.

### Restaurant Owner Module

- Register as an owner and submit a restaurant application.
- View restaurants assigned to the signed-in owner.
- Create, edit, enable/disable, and remove menu items. Removal archives the item rather than physically deleting it.
- View incoming orders for owned restaurants.
- Accept or reject eligible orders and progress accepted orders through preparation, ready for pickup, and completion.
- Access is restricted by the authenticated owner account and restaurant ownership checks.

### Admin Module

- View dashboard counts and order value.
- List users and update account roles.
- Approve restaurants, control availability, and assign an owner.
- Create, edit, and delete food categories.
- View orders and apply allowed order-status transitions.

## 4. Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, React Router 7, Vite 7 |
| Backend | Node.js (ES modules), Express 5 |
| Database | MySQL, accessed with `mysql2` |
| Authentication | JSON Web Tokens (`jsonwebtoken`) |
| Password hashing | `bcryptjs` |
| Other backend packages | `cors`, `dotenv` |
| Frontend quality tools | ESLint |

Dependency versions are declared in `frontend/package.json` and `backend/package.json`.

## 5. Application Architecture

```mermaid
flowchart LR
    Browser["Customer / Owner / Admin browser"]
    React["React SPA<br/>React Router + Vite"]
    Proxy["Vite development proxy<br/>/api"]
    API["Express REST API"]
    Middleware["JSON body, JWT, role<br/>and ownership middleware"]
    Controllers["API route handlers<br/>and controllers"]
    Pool["mysql2 connection pool"]
    MySQL[("MySQL<br/>quickbite_db")]
    Demo["Demo payment workflow<br/>(no payment provider)"]

    Browser --> React
    React --> Proxy
    Proxy --> API
    API --> Middleware
    Middleware --> Controllers
    Controllers --> Pool
    Pool --> MySQL
    Controllers --> Demo
```

In development, Vite forwards `/api` requests to `http://localhost:5000`. The Express server mounts route modules under `/api` and uses a MySQL connection pool.

## 6. Database Design and Tables

The application uses these tables:

| Table | Purpose |
|---|---|
| `users` | Customer, owner, and administrator accounts. |
| `restaurants` | Restaurant details, approval/availability, and assigned owner. |
| `categories` | Menu food categories. |
| `food_items` | Restaurant menu items, prices, availability, and archive flag. |
| `orders` | Customer order, restaurant, total, and order status. |
| `order_items` | Food item, quantity, and item price captured for an order. |
| `payments` | Payment method, amount, and payment status; the current workflow records demo payments. |
| `reviews` | Customer rating/comment associated with a restaurant and, when available, an order. |

Application queries link orders to their customer and restaurant, order items to foods, and payments to orders. The checked-in migrations additionally define `restaurants.owner_user_id` as a foreign key to `users` with `ON DELETE SET NULL`, and `reviews.order_id` as a unique foreign key to `orders` with `ON DELETE SET NULL`.

The repository does **not** contain the complete base schema or a schema-creation script. The four SQL files in `backend/migrations/` are additive migrations for an existing QuickBite database; they do not create all eight base tables. Exact base-table definitions and every base foreign-key constraint therefore cannot be verified from this repository alone.

The migrations add restaurant ownership, extend allowed order statuses, link reviews to orders, and add the food-item archive flag. Apply them only once and in numeric order to a compatible existing schema.

## 7. Project Folder Structure

```text
QUICKBITE/
├── backend/
│   ├── config/          # MySQL pool configuration
│   ├── controllers/     # Auth, restaurant, food, order, owner, admin, payment, review handlers
│   ├── middleware/      # JWT/role checks and request-body normalization
│   ├── migrations/      # Additive SQL migrations (not the base schema)
│   ├── routes/          # Express route modules
│   ├── scripts/         # Admin promotion and read-only API smoke script
│   ├── test/            # Node.js tests
│   ├── utils/           # Order workflow rules
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── pages/       # Customer, owner, and admin screens
│   │   ├── services/    # Frontend API requests
│   │   ├── assets/
│   │   ├── App.jsx
│   │   └── App.css
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

Generated `node_modules/` and `dist/` folders are omitted from this overview.

## 8. Prerequisites

- Node.js **20.19+ or 22.12+**, matching the installed Vite 7 engine requirement.
- npm.
- MySQL server; MySQL 8+ is recommended.
- MySQL command-line client if applying the SQL migrations from PowerShell.
- A compatible existing QuickBite base schema. Its creation script is not included in this repository.

## 9. Installation and Setup (Windows)

Open PowerShell and change to the project folder:

```powershell
Set-Location 'C:\path\to\QUICKBITE'
```

Install backend and frontend dependencies in their respective folders:

```powershell
Set-Location .\backend
npm install

Set-Location ..\frontend
npm install
```

Configure the backend environment as described below, and ensure the MySQL database contains the existing base schema before starting the API.

## 10. MySQL Database Configuration

The backend uses a MySQL server through `mysql2`. Have the MySQL command-line client (`mysql`) available and use an account with the necessary schema-alteration privileges. MySQL 8+ is recommended; the project does not declare a tested minimum server version. The backend connects to the database named by `DB_NAME` (the example uses `quickbite_db`).

### Existing database requirement

These migration files are **not** a base schema. Before applying them, the target database must already contain a compatible QuickBite schema, including the tables `users`, `restaurants`, `categories`, `food_items`, `orders`, `order_items`, `payments`, and `reviews`. The migrations depend on existing columns such as `users.user_id`, `orders.order_id`, `orders.order_status`, and `reviews.restaurant_id`.

The following changes are explicitly defined by the four migrations:

1. `001_restaurant_owner.sql` adds nullable `restaurants.owner_user_id INT`, index `idx_restaurants_owner_user_id`, and foreign key `fk_restaurants_owner_user` referencing `users(user_id)` with `ON DELETE SET NULL`.
2. `002_payment_pending_status.sql` modifies the existing `orders.order_status` column to nullable `ENUM('PLACED', 'PAYMENT_PENDING', 'PAID', 'ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP', 'COMPLETED', 'REJECTED', 'CANCELLED')` with default `'PLACED'`.
3. `003_review_order_link.sql` adds nullable `reviews.order_id INT`, unique index `uq_reviews_order_id`, and foreign key `fk_reviews_order` referencing `orders(order_id)` with `ON DELETE SET NULL`.
4. `004_food_archive_flag.sql` adds `food_items.is_deleted TINYINT(1) NOT NULL DEFAULT 0`.

These migration files declare no primary keys. Backend queries refer to identifiers in the base tables, but the repository does not include their `CREATE TABLE` definitions, so their data types, primary keys, other indexes, constraints, and foreign keys cannot be verified here.

### Applying migrations to a compatible existing database

Back up the database first. Confirm that it is the intended database, that its base tables and referenced columns are compatible, and that these migrations have not already been applied. Run each file once, in numeric order, against the same target database. Replace the example host, user, and database name with values for your environment; `-p` prompts for the password rather than placing it in the command:

```powershell
Set-Location 'C:\path\to\QUICKBITE\backend'
Get-Content .\migrations\001_restaurant_owner.sql | mysql -h your_mysql_host -u your_mysql_user -p quickbite_db
Get-Content .\migrations\002_payment_pending_status.sql | mysql -h your_mysql_host -u your_mysql_user -p quickbite_db
Get-Content .\migrations\003_review_order_link.sql | mysql -h your_mysql_host -u your_mysql_user -p quickbite_db
Get-Content .\migrations\004_food_archive_flag.sql | mysql -h your_mysql_host -u your_mysql_user -p quickbite_db
```

Do **not** rerun these migrations on a database where they have already been applied. They use `ALTER TABLE` statements and are not documented as repeatable or idempotent.

### Fresh database limitation

A completely fresh database **cannot currently be initialized from this repository alone**. No full base-schema SQL file or complete schema-creation instructions are included; the four migrations only alter existing tables. Fresh setup still requires a reviewed base-schema SQL file or equivalent documentation that defines and creates all required tables, columns, data types, primary keys, foreign keys, indexes, and constraints before these migrations can be applied. Do not treat an empty database plus these migration files as a supported setup.

## 11. Environment Variables

For a new local setup, copy the example file and replace placeholders with local values:

```powershell
Set-Location 'C:\path\to\QUICKBITE\backend'
Copy-Item .\.env.example .\.env
```

Do not overwrite an existing `backend/.env`. The variables used by the backend are:

| Variable | Purpose | Example placeholder |
|---|---|---|
| `PORT` | Backend HTTP port; defaults to `5000`. | `5000` |
| `DB_HOST` | MySQL hostname. | `localhost` |
| `DB_USER` | MySQL username. | `your_mysql_user` |
| `DB_PASSWORD` | MySQL password. | `your_mysql_password` |
| `DB_NAME` | MySQL database name. | `quickbite_db` |
| `JWT_SECRET` | Secret used to sign and verify JWTs. Use a long, random value. | `replace_with_a_long_random_secret` |
| `FRONTEND_URL` | Comma-separated allowed browser origins for CORS. | `http://localhost:5173` |
| `NODE_ENV` | Optional runtime mode; non-production owner errors may include diagnostic details. | `production` |

`frontend/.env.example` defines `VITE_API_URL=http://localhost:5000/api`. The Vite development server uses its configured `/api` proxy to `http://localhost:5000`; for a production frontend build, set `VITE_API_URL` to the API base URL or serve the API at `/api`.

The API smoke script also accepts optional `QUICKBITE_API_URL` to target a different API base URL. Never commit `.env` files or publish real passwords, JWT secrets, or database credentials. `.gitignore` excludes environment files while allowing the example files.

## 12. How to Run Frontend and Backend

Start the backend in one PowerShell terminal:

```powershell
Set-Location 'C:\path\to\QUICKBITE\backend'
npm run dev
```

The backend listens on port `5000` by default. `npm start` runs the same server without Nodemon.

Start the frontend in a second terminal:

```powershell
Set-Location 'C:\path\to\QUICKBITE\frontend'
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`. If that port is occupied, Vite can select another port; set `FRONTEND_URL` to the actual frontend origin so the browser origin is allowed by backend CORS.

The API provides `GET /api/health` and `GET /api/db-check` for service and database connectivity checks.

### Creating an administrator account

Public registration creates customer or owner accounts, not administrators. Register the intended account, then run this local administrative command:

```powershell
Set-Location 'C:\path\to\QUICKBITE\backend'
npm run admin:promote -- admin@example.com
```

Replace the example address with the registered account's email. Sign out and sign in again after promotion so the browser obtains a JWT with the updated role.

## 13. API Endpoints Overview

All endpoints are mounted under `/api`. Routes marked **JWT** require `Authorization: Bearer <token>`; **customer**, **owner**, and **admin** indicate role-protected routes.

| Method | Path | Access / purpose |
|---|---|---|
| `POST` | `/auth/register` | Public registration for customers or owner applications. |
| `POST` | `/auth/login` | Public login. |
| `GET` | `/auth/me` | JWT; verify the current account. |
| `GET` | `/restaurants` | Public list of approved, available restaurants. |
| `GET` | `/restaurants/:id` | Public restaurant details. |
| `GET` | `/food` | Public food list. |
| `GET` | `/food/restaurant/:id` | Public food items for a restaurant. |
| `POST` | `/orders` | JWT; create an order. |
| `GET` | `/orders/my-orders` | JWT; read the signed-in account's order history. |
| `PATCH` | `/orders/:id/cancel` | JWT; cancel an eligible order belonging to the signed-in account. |
| `POST` | `/payments/orders/:orderId/demo` | JWT; create or return a pending simulated payment. |
| `POST` | `/payments/:paymentId/demo-result` | JWT; record a simulated `SUCCESS` or `FAILED` result. |
| `GET` | `/reviews/restaurants/:id` | Public restaurant reviews. |
| `POST` | `/reviews` | JWT customer; review an eligible completed order. |
| `GET` | `/owner/dashboard` | JWT owner; assigned restaurant overview. |
| `GET` | `/owner/food` | JWT owner; owned restaurants' food items. |
| `GET` | `/owner/food/categories` | JWT owner; available food categories. |
| `POST` | `/owner/food` | JWT owner; create a food item. |
| `PATCH` | `/owner/food/:id` | JWT owner; update an owned food item. |
| `DELETE` | `/owner/food/:id` | JWT owner; archive an owned food item. |
| `GET` | `/owner/orders` | JWT owner; orders for owned restaurants. |
| `PATCH` | `/owner/orders/:id/status` | JWT owner; apply an allowed status transition. |
| `GET` | `/admin/dashboard` | JWT admin; dashboard statistics. |
| `GET` | `/admin/users` | JWT admin; list users. |
| `PATCH` | `/admin/users/:id/role` | JWT admin; update an account role. |
| `GET` | `/admin/restaurants` | JWT admin; list restaurants. |
| `PATCH` | `/admin/restaurants/:id` | JWT admin; update approval or availability. |
| `PATCH` | `/admin/restaurants/:id/owner` | JWT admin; assign or unassign an owner. |
| `GET` | `/admin/categories` | JWT admin; list categories. |
| `POST` | `/admin/categories` | JWT admin; create a category. |
| `PATCH` | `/admin/categories/:id` | JWT admin; update a category. |
| `DELETE` | `/admin/categories/:id` | JWT admin; delete a category. |
| `GET` | `/admin/orders` | JWT admin; list orders. |
| `PATCH` | `/admin/orders/:id/status` | JWT admin; apply an allowed status transition. |
| `GET` | `/health` | Backend health response. |
| `GET` | `/db-check` | Check MySQL connectivity and return the selected database name. |

## 14. Authentication and Security

- Passwords are hashed with `bcryptjs` before storage; they are not returned by the authentication endpoints.
- Successful login issues a JWT that expires after one day. Protected frontend requests send it as a bearer token.
- The frontend stores the login token in browser `localStorage`.
- Backend middleware verifies the token and looks up the current account and role. Owner and admin routes enforce role checks; owner data queries also scope access to the owner's assigned restaurant.
- SQL values are passed as query parameters in database operations.
- Express JSON request bodies are limited to 100 KB, and CORS uses the configured frontend-origin allowlist.
- Keep secrets in local environment files. The example files contain placeholders only.

These controls are suitable for the application's current demonstration scope; perform a separate production security review before deployment.

## 15. Testing and Verification Results

The following checks have been recorded for the project:

- `backend`: `npm test` — **11 tests passed, 0 failed** in a previous documentation verification; not rerun during the current README review.
- `frontend`: `npm run lint` and `npm run build` — **passed** during the Phase 5 UI polish verification; Vite reported version 7.3.8.
- Read-only API smoke checks and authenticated customer/owner/admin workflow verification — **reported passed during Phase 5**. The smoke script checks health/database access, selected read routes, session verification, role denials, and invalid requests; it does not create orders, payments, or reviews.
- Browser UI checks — login/registration, password visibility, validation/loading feedback, and tested public/owner/admin pages were checked at 1366px, 768px, and 390px. These checks do not represent exhaustive manual verification of every route and form.

For local checks, use the commands actually defined in the package manifests:

```powershell
# Backend unit tests
Set-Location 'C:\path\to\QUICKBITE\backend'
npm test

# Read-only API smoke checks (backend and MySQL must be running/configured)
npm run smoke

# Frontend checks
Set-Location 'C:\path\to\QUICKBITE\frontend'
npm run lint
npm run build
```

## 16. Known Limitations

- **Duplicate-order idempotency is not implemented.** Repeated order submissions are not deduplicated by an idempotency key.
- Payments are simulated. No real payment gateway, charge, settlement, or provider callback is integrated.
- Order status is shown in order history; there is no live courier location or real-time delivery tracking.
- The complete base MySQL schema/creation script is not included, so a fresh database cannot be initialized solely from this repository.
- Owner registration creates an unapproved, unavailable restaurant application; an administrator must review it and assign an owner before it appears to customers.
- Admin promotion uses a local command rather than a public self-service registration flow.

## 17. Future Enhancements

- Add idempotency protection for order creation and safely handle repeated client submissions.
- Integrate a payment provider with verified webhooks and a documented refund lifecycle.
- Add real-time delivery updates if delivery operations are introduced.
- Check in versioned, reproducible base-schema setup and migration guidance.
- Expand automated browser and integration coverage across all roles and error paths.
- Add operational controls such as API rate limiting and production monitoring.

## 18. Author / Developer

**Author:** Meghana Lalam  
**GitHub:** [Add your GitHub profile URL]

No GitHub profile URL was available in the project context or Git configuration.