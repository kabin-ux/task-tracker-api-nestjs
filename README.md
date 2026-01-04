# Task Tracker REST API

A comprehensive REST API for managing tasks, projects, and users built with NestJS, TypeScript, PostgreSQL, and JWT authentication.

## Features

- 🔐 JWT-based authentication with role-based access control (ADMIN, USER)
- 👥 User management with profile updates
- 📁 Project management with member collaboration
- ✅ Task management with filtering, pagination, and sorting
- 🗑️ Soft delete support for projects and tasks
- 📚 Complete Swagger/OpenAPI documentation
- ✅ Input validation with class-validator
- 🛡️ Role-based authorization guards

## Tech Stack

- **Framework**: NestJS (latest stable)
- **Language**: TypeScript
- **Database**: PostgreSQL
- **ORM**: TypeORM
- **Authentication**: JWT (Passport)
- **Validation**: class-validator, class-transformer
- **Documentation**: Swagger/OpenAPI

## Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Task-Tracker-NestJS
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

4. Edit `.env` file with your database credentials:
```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=task-tracker

JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=1d

PORT=3000
NODE_ENV=development
```

5. Create the PostgreSQL database:
```bash
createdb task-tracker
# or using psql:
# psql -U postgres
# CREATE DATABASE task-tracker;
```

6. Start the application:
```bash
# Development mode
npm run start:dev

# Production mode
npm run build
npm run start:prod
```

The API will be available at `http://localhost:3000`
Swagger documentation will be available at `http://localhost:3000/api/docs`

## API Documentation

Once the server is running, visit `http://localhost:3000/api/docs` to access the interactive Swagger documentation.

## Creating an Admin User

By default, all users are created with the `USER` role. To create an admin user, you have several options:

### Option 1: Using the Node.js Script (Recommended)

```bash
# Using npm script
npm run create:admin admin@example.com admin123 "Admin User"

# Or directly with node
node scripts/create-admin.js admin@example.com admin123 "Admin User"
```

This script will:
- Create a new admin user if the email doesn't exist
- Update an existing user to ADMIN if the email already exists

### Option 2: Direct Database Update

Connect to your PostgreSQL database and run:

```sql
-- Update existing user to ADMIN
UPDATE users SET role = 'ADMIN' WHERE email = 'your-email@example.com';
```

Or use the SQL script:
```bash
psql -U postgres -d task-tracker -f scripts/create-admin.sql
```

### Option 3: Temporarily Modify Registration (Development Only)

For development, you can temporarily allow role selection during registration by modifying the `RegisterDto` and `AuthService`, but this is not recommended for production.

## Authentication

The API uses JWT (JSON Web Tokens) for authentication. To access protected endpoints:

1. Register a new user or login to get an access token
2. Include the token in the Authorization header:
```
Authorization: Bearer <your-access-token>
```

### Register
```bash
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}
```

### Login
```bash
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

Response:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "USER"
  }
}
```

## API Endpoints

### Users

- `GET /users/me` - Get current authenticated user
- `GET /users` - List all users (ADMIN only)
- `GET /users/:id` - Get user by ID (ADMIN or owner)
- `PATCH /users/:id` - Update user (own profile or ADMIN)
- `DELETE /users/:id` - Delete user (ADMIN only)

### Projects

- `POST /projects` - Create a new project
- `GET /projects` - List projects accessible to the user
- `GET /projects/:id` - Get project by ID
- `PATCH /projects/:id` - Update project (owner only)
- `DELETE /projects/:id` - Delete project (owner or ADMIN only)
- `POST /projects/:id/members` - Add a member to the project
- `DELETE /projects/:id/members/:userId` - Remove a member from the project

### Tasks

- `POST /projects/:projectId/tasks` - Create a task in a project
- `GET /projects/:projectId/tasks` - List tasks in a project (with filters and pagination)
- `GET /tasks/:id` - Get task by ID
- `PATCH /tasks/:id` - Update task
- `DELETE /tasks/:id` - Delete task (soft delete)

## Task Filtering and Pagination

The `GET /projects/:projectId/tasks` endpoint supports various query parameters:

- `status` - Filter by status (TODO, IN_PROGRESS, DONE, BLOCKED) - can be multiple
- `assigneeId` - Filter by assignee
- `dueBefore` - Filter tasks due before date (YYYY-MM-DD)
- `dueAfter` - Filter tasks due after date (YYYY-MM-DD)
- `search` - Search in title and description
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10, max: 100)
- `sortBy` - Sort field: `createdAt` or `dueDate` (default: createdAt)
- `sortOrder` - Sort order: `ASC` or `DESC` (default: DESC)

Example:
```bash
GET /projects/{projectId}/tasks?status=TODO&status=IN_PROGRESS&assigneeId={userId}&page=1&limit=20&sortBy=dueDate&sortOrder=ASC
```

## Example Requests

### Create a Project
```bash
curl -X POST http://localhost:3000/projects \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Project",
    "description": "Project description"
  }'
```

### Create a Task
```bash
curl -X POST http://localhost:3000/projects/{projectId}/tasks \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Complete documentation",
    "description": "Write API documentation",
    "status": "TODO",
    "dueDate": "2024-12-31",
    "assigneeId": "user-uuid"
  }'
```

### List Tasks with Filters
```bash
curl -X GET "http://localhost:3000/projects/{projectId}/tasks?status=TODO&page=1&limit=10" \
  -H "Authorization: Bearer <token>"
```

### Add Project Member
```bash
curl -X POST http://localhost:3000/projects/{projectId}/members \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user-uuid"
  }'
```

## Role-Based Access Control

### ADMIN Role
- Can list all users
- Can delete users
- Can update any user's role
- Can access all projects and tasks
- Can delete any project

### USER Role
- Can only view/update their own profile
- Can create projects (becomes owner)
- Can access projects they own or are members of
- Can manage tasks in accessible projects

## Project Structure

```
src/
├── auth/                 # Authentication module
│   ├── decorators/      # Custom decorators (Roles, CurrentUser)
│   ├── guards/          # Auth guards (JWT, Roles)
│   ├── strategies/      # Passport strategies
│   └── dto/             # Auth DTOs
├── users/               # Users module
│   ├── entities/        # User entity
│   └── dto/             # User DTOs
├── projects/            # Projects module
│   ├── entities/        # Project entity
│   └── dto/             # Project DTOs
├── tasks/               # Tasks module
│   ├── entities/        # Task entity
│   ├── enums/           # Task status enum
│   └── dto/             # Task DTOs
├── config/              # Configuration files
│   └── typeorm.config.ts
├── app.module.ts        # Root module
└── main.ts              # Application entry point
```

## Scripts

- `npm run start` - Start the application
- `npm run start:dev` - Start in development mode with watch
- `npm run start:prod` - Start in production mode
- `npm run build` - Build the application
- `npm run lint` - Run ESLint
- `npm run test` - Run tests
- `npm run test:watch` - Run tests in watch mode
- `npm run test:cov` - Run tests with coverage

## Database Migrations

The application uses TypeORM with `synchronize: true` in development mode. For production, you should use migrations:

```bash
# Generate migration
npm run migration:generate -- -n MigrationName

# Run migrations
npm run migration:run

# Revert migration
npm run migration:revert
```

## Soft Delete

Projects and Tasks support soft delete using the `deletedAt` field. Soft-deleted records are excluded from queries by default. To include them, modify the repository queries to use `withDeleted: true`.

## Error Handling

The API uses NestJS's built-in exception filters and returns consistent error responses:

```json
{
  "statusCode": 404,
  "message": "Resource not found",
  "error": "Not Found"
}
```

## Security Best Practices

- Passwords are hashed using bcrypt before storage
- JWT tokens are used for authentication
- Role-based access control is enforced
- Input validation is performed on all DTOs
- SQL injection protection via TypeORM parameterized queries

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT

