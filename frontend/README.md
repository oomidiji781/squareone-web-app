# SquareOne Frontend

## Overview

The SquareOne frontend provides a responsive user interface
for managing students, assignments, programs, semesters,
user accounts, and student progress.

It communicates with the Django REST API to retrieve,
create, update, and delete application records.

## Technologies

- React
- TypeScript
- Vite
- CSS
- Recharts
- React Router

## Application Pages

| Page | Purpose |
| --- | --- |
| Login | User authentication |
| Dashboard | Statistics, analytics, and progress overview |
| Students | Student records and enrollment management |
| Assignments | Assignment management and status tracking |
| Progress | Individual student progress monitoring |
| Programs and Semesters | Academic program and semester management |
| User Management | Administrator-only account management |

## Additional Features

- Profile management
- Password changes
- Role-based navigation
- Search and filtering
- Responsive layouts
- Dashboard charts
- Authentication token handling
- Backend API integration

## Frontend Structure

```text
frontend/
├── public/
├── src/
│   ├── api/
│   │   └── client.ts
│   ├── assets/
│   ├── components/
│   │   ├── DashboardAnalytics.tsx
│   │   ├── HealthCheck.tsx
│   │   ├── ProgramManagement.tsx
│   │   ├── StudentEnrollment.tsx
│   │   └── UserManagement.tsx
│   ├── App.tsx
│   ├── App.css
│   ├── index.css
│   ├── Login.tsx
│   └── main.tsx
├── Dockerfile
├── package.json
├── package-lock.json
└── vite.config.ts
```

## Local Development

Ensure that Node.js and npm are installed.

From the frontend directory, install dependencies:

```bash
npm ci
```

Start the development server:

```bash
npm run dev
```

The local frontend is available at:

http://localhost:5173

The Django backend must also be running for authentication
and database-backed features to function.

## Docker Development

From the repository root:

```bash
docker compose up -d --build
```

Check running services:

```bash
docker compose ps
```

## API Integration

The frontend API client is located in:

```text
src/api/client.ts
```

The local backend runs at:

http://localhost:8000

For production deployment, configure the frontend API
connection to use the approved HTTPS backend endpoint.

Never store production secrets or private credentials
in frontend source code or client-side environment variables.

## Production Build

```bash
npm run build
```

The production build is generated in:

```text
dist/
```

Preview the production build locally:

```bash
npm run preview
```

## Code Quality

Run the configured lint command:

```bash
npm run lint
```

The production build has been successfully verified.
Remaining editor and lint findings should be reviewed
before final production acceptance.

## Responsive Design

The interface includes responsive navigation, flexible
layouts, scrollable tables, and mobile styling improvements.

Additional testing across browsers and physical mobile
devices is recommended before production deployment.

## Related Documentation

- [Main Project README](../README.md)
- [Deployment Guide](../DEPLOYMENT.md)

## Current Status

The frontend is functional in the local development
environment and integrated with the Django backend.

Full production deployment remains pending approved
hosting infrastructure and final integration testing.
