# SquareOne Developer Handover

## Project Overview

SquareOne is a web-based student progress management
application developed as part of the software development
internship project.

The application supports student enrollment, assignment
management, progress monitoring, academic program
management, and administrative account management.

## Developer

Oluwapelumi Omidiji
Software Development Intern

## Technology Stack

- React
- TypeScript
- Vite
- Recharts
- Django
- Django REST Framework
- PostgreSQL
- Docker
- Git and GitHub
- JWT authentication

## Implemented Features

### Dashboard

- Student and assignment statistics
- Progress visualization
- Assignment status breakdown
- Program and semester filtering
- Dashboard analytics

### Student Management

- Create, view, update, and delete student records
- Student search and filtering
- Program and semester enrollment
- Student progress tracking

### Assignment Management

- Create, view, update, and delete assignments
- Assignment due dates
- Assignment status management
- Program and semester integration
- Search and filtering

### Progress Monitoring

- Individual student progress
- Assignment completion tracking
- Program and semester filtering

### Programs and Semesters

- Program management
- Semester management
- Active and inactive records
- Duplicate semester validation
- Enrollment relationship validation

### Authentication and Administration

- JWT authentication
- Administrator and staff permissions
- Administrator-only user management
- Profile management
- Password changes
- Sign-out functionality

### User Interface

- Responsive navigation
- Dashboard charts
- Flexible layouts
- Scrollable tables
- Mobile styling improvements

## Local Development

Clone the repository:

```bash
git clone https://github.com/oomidiji781/squareone-web-app.git
cd squareone-web-app
```

Start Docker services:

```bash
docker compose up -d --build
```

Apply database migrations:

```bash
docker compose exec backend python manage.py migrate
```

Create an administrator account when required:

```bash
docker compose exec backend python manage.py createsuperuser
```

Start the frontend locally if needed:

```bash
cd frontend
npm ci
npm run dev
```

Local frontend:

http://localhost:5173

Local backend:

http://localhost:8000

## Testing and Validation

The latest local validation results include:

- Successful TypeScript and Vite production build
- 720 frontend modules transformed
- Django system check completed without issues
- 28 automated backend tests passed
- Duplicate semester validation verified
- Authentication and permission tests passed
- Assignment semester inheritance verified
- Password change validation verified

Run backend tests:

```bash
docker compose exec backend python manage.py test api
```

Run the frontend build:

```bash
cd frontend
npm run build
```

## Security Configuration

A separate production settings module is available at:

backend/config/settings_production.py

Production configuration includes:

- Environment-based secret key
- Disabled debug mode
- Configurable allowed hosts
- Configurable CORS and CSRF trusted origins
- HTTPS redirection
- Secure session cookies
- Secure CSRF cookies
- HTTP Strict Transport Security
- Environment-based database password

Production credentials must not be committed to GitHub.

HSTS subdomain enforcement and browser preload remain
disabled pending confirmation of the production domain
and HTTPS configuration.

## Repository Maintenance

Development backup files have been archived outside
the repository.

Git ignore rules have been updated to exclude local
backup and temporary editor files.

Future changes should be tested before committing
and pushing to the repository.

## Outstanding Tasks

- Confirm approved production hosting infrastructure
- Obtain authorized deployment access
- Configure production environment variables
- Configure production PostgreSQL database
- Configure HTTPS and domain settings
- Deploy the Django backend
- Configure and deploy the production frontend
- Verify production authentication and permissions
- Perform browser and physical mobile device testing
- Review remaining editor and lint findings
- Configure database backups and monitoring
- Complete production acceptance testing

## Known Limitations

The application is functional in the local development
environment.

Production deployment and production acceptance testing
have not yet been completed.

Automated backend testing does not replace comprehensive
frontend, security, and end-to-end testing.

Fresh installation on another developer's machine
should also be verified.

## Supporting Documentation

- README.md
- frontend/README.md
- DEPLOYMENT.md

## Repository

https://github.com/oomidiji781/squareone-web-app

## Handover Status

Core application development, local backend testing,
frontend production builds, production security
configuration, and project documentation have been
completed.

Final production deployment remains pending approved
infrastructure, authorized access, production
credentials, and acceptance testing.

## Post-Review Messaging Enhancement

Following the meeting with Justin, the application was
extended to support internal student and staff communication.

### Implementation Files

- backend/api/models.py
- backend/api/messaging.py
- backend/api/urls.py
- backend/api/migrations/0009_message.py
- backend/api/test_messaging.py
- frontend/src/components/Messages.tsx
- frontend/src/components/Messages.css
- frontend/src/components/StudentPortal.tsx
- frontend/src/App.tsx

### Handover Status

The messaging feature has been implemented, tested locally,
committed, and pushed to GitHub.

All 58 backend tests passed, and the frontend linting
and production build completed successfully.

Production deployment and final production acceptance
testing remain outstanding.
