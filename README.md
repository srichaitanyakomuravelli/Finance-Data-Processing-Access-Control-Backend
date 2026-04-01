# Finance Dashboard Backend

A role-based finance dashboard REST API built with Node.js, Express, and SQLite.

## Tech Stack
- **Runtime**: Node.js (v18+)
- **Framework**: Express.js
- **Database**: SQLite (better-sqlite3)
- **Auth**: JWT (jsonwebtoken)
- **Validation**: Zod

## Setup & Installation

### 1. Clone the repository
```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
cd YOUR_REPO_NAME
```

### 2. Install dependencies
```bash
npm install
```

### 3. Create `.env` file
Create a `.env` file in the root directory:
```env
PORT=3000
JWT_SECRET=your_super_secret_key_change_this_in_production
JWT_EXPIRES_IN=7d
```

### 4. Seed the database (creates default admin user)
```bash
npm run seed
```
Default admin credentials:
- Email: `admin@finance.com`
- Password: `Admin@123`

### 5. Start the server
```bash
npm run dev     # development (with nodemon)
npm start       # production
```

Server runs at: `http://localhost:3000`

---

## Roles & Permissions

| Action | Viewer | Analyst | Admin |
|--------|--------|---------|-------|
| View records | ✅ | ✅ | ✅ |
| View dashboard | ✅ | ✅ | ✅ |
| Create records | ❌ | ✅ | ✅ |
| Update records | ❌ | ❌ | ✅ |
| Delete records | ❌ | ❌ | ✅ |
| Manage users | ❌ | ❌ | ✅ |

---

## API Endpoints

### Auth (Public)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login and get JWT token |
| POST | `/api/auth/register` | Register (viewer by default) |

### Users (Admin only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List all users |
| POST | `/api/users` | Create user |
| PATCH | `/api/users/:id` | Update user role/status |
| DELETE | `/api/users/:id` | Delete user |

### Financial Records
| Method | Endpoint | Min Role | Description |
|--------|----------|----------|-------------|
| GET | `/api/records` | Viewer | List records (filterable, paginated) |
| GET | `/api/records/:id` | Viewer | Get single record |
| POST | `/api/records` | Analyst | Create record |
| PATCH | `/api/records/:id` | Admin | Update record |
| DELETE | `/api/records/:id` | Admin | Soft delete record |

### Dashboard / Analytics
| Method | Endpoint | Min Role | Description |
|--------|----------|----------|-------------|
| GET | `/api/dashboard/summary` | Viewer | Total income, expenses, balance |
| GET | `/api/dashboard/by-category` | Viewer | Category-wise breakdown |
| GET | `/api/dashboard/monthly-trends` | Viewer | 12-month trend data |
| GET | `/api/dashboard/recent` | Viewer | Last 10 records |

---

## Query Parameters for Records
```
GET /api/records?type=income&category=Salary&from=2024-01-01&to=2024-12-31&page=1&limit=20
```

| Param | Type | Description |
|-------|------|-------------|
| type | string | `income` or `expense` |
| category | string | Partial match search |
| from | date | Start date (YYYY-MM-DD) |
| to | date | End date (YYYY-MM-DD) |
| page | number | Page number (default: 1) |
| limit | number | Items per page (default: 20, max: 100) |

---

## Design Decisions & Assumptions

- **SQLite** used for simplicity — swap `better-sqlite3` for `pg` (PostgreSQL) in production
- **Soft delete** on financial records — preserves audit trail (`is_deleted` flag)
- **Role hierarchy**: `viewer < analyst < admin`
- **JWT stateless auth** — no session store required
- **Analysts** can create records but not modify or delete them
- **Self-protection** — admins cannot deactivate or delete their own account
- `.env` file is excluded from git for security