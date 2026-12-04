# SquareOne Student Progress Management System

## Project Overview

The SquareOne Student Progress Management System is a
full-stack web application designed to help administrators
and staff manage students, programs, semesters, assignments,
and student progress through a centralized platform.

The application provides an organized interface for monitoring
student performance, managing academic activities, and supporting
program administration.

## Features

### Dashboard
- Student and assignment statistics
- Progress monitoring
- Data visualization and analytics
- Program and semester filtering
- Assignment completion tracking

### Student Management
- Add, edit, and delete student records
- Search and filter students
- Enroll students in programs and semesters
- Monitor individual student progress

### Assignment Management
- Create, edit, and delete assignments
- Assign tasks to students
- Track due dates and assignment statuses
- Filter assignments by program, semester, and status
- Automatically associate assignments with student semesters

### Programs and Semesters
- Create and manage programs
- Create and manage academic semesters
- Manage active and inactive records
- Prevent duplicate semester records
- Maintain student enrollment relationships

### Progress Monitoring
- Track student assignment completion
- View individual student progress
- Filter progress records
- Monitor completion percentages

### Authentication and User Management
- JWT-based authentication
- Administrator and staff roles
- Administrator-only user management
- Profile management
- Password changes
- Protected API endpoints

### User Interface
- Responsive application layout
- Centralized sidebar navigation
- Dashboard charts and visualizations
- Consistent form and button styling
- Mobile layout improvements

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| Styling | CSS |
| Backend | Python, Django |
| REST API | Django REST Framework |
| Authentication | Simple JWT |
| Database | PostgreSQL |
| Containerization | Docker and Docker Compose |
| Version Control | Git and GitHub |
| Initial Design | Figma |

## System Architecture

The React frontend communicates with the Django REST API
through HTTP requests. Django handles authentication,
authorization, validation, and application business logic.
PostgreSQL provides persistent database storage.

Docker Compose manages the local frontend, backend,
and database services.

## Project Structure

```text
squareone-web-app/
├── backend/
│   ├── api/
│   │   ├── migrations/
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   ├── urls.py
│   │   └── tests.py
│   ├── config/
│   │   ├── settings.py
│   │   ├── settings_production.py
│   │   └── urls.py
│   ├── Dockerfile
│   ├── manage.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── App.tsx
│   │   ├── App.css
│   │   ├── Login.tsx
│   │   └── main.tsx
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── DEPLOYMENT.md
├── .gitignore
└── README.md
```

## Local Development Setup

### Prerequisites

- Git
- Docker and Docker Compose
- Node.js and npm for direct frontend development

### Clone the Repository

```bash
git clone https://github.com/oomidiji781/squareone-web-app.git
cd squareone-web-app
```

Repository access may be required.

### Start the Application

```bash
docker compose up -d --build
```

### Apply Database Migrations

```bash
docker compose exec backend python manage.py migrate
```

### Create a Local Administrator

```bash
docker compose exec backend python manage.py createsuperuser
```

Use development credentials only. Do not commit passwords,
production secrets, or private environment files.

### Local Application URLs

| Service | URL |
| --- | --- |
| Frontend | http://localhost:5173 |
| Backend | http://localhost:8000 |
| Django Admin | http://localhost:8000/admin/ |
| Swagger Documentation | http://localhost:8000/swagger/ |
| ReDoc Documentation | http://localhost:8000/redoc/ |
| API Health Check | http://localhost:8000/api/health/ |

## API Endpoints

| Endpoint | Purpose |
| --- | --- |
| /api/token/ | Obtain authentication tokens |
| /api/token/refresh/ | Refresh access tokens |
| /api/profile/ | Manage user profile |
| /api/change-password/ | Change account password |
| /api/users/ | Administrator user management |
| /api/programs/ | Program management |
| /api/semesters/ | Semester management |
| /api/students/ | Student management |
| /api/assignments/ | Assignment management |
| /api/health/ | Application health check |

Protected endpoints require authentication.
Administrative operations require appropriate permissions.

## Testing

Run the backend system check:

```bash
docker compose exec backend python manage.py check
```

Run automated backend tests:

```bash
docker compose exec backend python manage.py test api --verbosity 2
```

The latest verified backend test run completed successfully
with 28 passing tests.

Test coverage includes authentication, role permissions,
invalid data rejection, duplicate record validation,
password management, and semester relationships.

### Frontend Production Build

```bash
cd frontend
npm ci
npm run build
```

The frontend production build has been successfully verified.

## Security

The application includes authentication, role-based permissions,
password validation, and protected API endpoints.

A separate production settings module provides configuration
for HTTPS, secure cookies, environment-based credentials,
and additional Django security settings.

Production credentials must be supplied through a secure
environment configuration.

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for production deployment
requirements and security configuration.

The application is functional in the local development
environment. Full production deployment remains pending
approved hosting infrastructure, production credentials,
and final integration and acceptance testing.

## Current Development Status

- [x] Frontend design and implementation
- [x] Backend API integration
- [x] PostgreSQL database integration
- [x] Authentication and role-based permissions
- [x] Student and assignment management
- [x] Program and semester management
- [x] Dashboard analytics and filtering
- [x] Responsive interface improvements
- [x] Automated backend testing
- [x] Production security configuration
- [x] Deployment documentation
- [x] Repository cleanup
- [ ] Final production deployment
- [ ] Production acceptance testing

## Developer

Oluwapelumi Omidiji

Developed as part of the SquareOne software development
internship project.
