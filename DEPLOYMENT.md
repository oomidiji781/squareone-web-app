# SquareOne Production Deployment Guide

## Application Architecture

- Frontend: React, TypeScript and Vite
- Backend: Django and Django REST Framework
- Database: PostgreSQL
- Authentication: JWT
- Local environment: Docker Compose
- Version control: GitHub

## Production Configuration

The backend includes a dedicated production settings module:

config.settings_production

The development settings remain separate to support local development.

## Environment Variables

Configure the following variables in the production hosting environment:

- DJANGO_SETTINGS_MODULE=config.settings_production
- DEBUG=False
- SECRET_KEY
- ALLOWED_HOSTS
- CORS_ALLOWED_ORIGINS
- CSRF_TRUSTED_ORIGINS
- DATABASE_NAME
- DATABASE_USER
- DATABASE_PASSWORD
- DATABASE_HOST
- DATABASE_PORT

Use a strong, randomly generated secret key.

Never commit production credentials or environment files containing secrets to GitHub.

## Backend Deployment

Use a production-grade WSGI or ASGI server rather than the Django development server.

Configure HTTPS and a secure database connection.

If a reverse proxy is used, configure trusted proxy headers appropriately.

Run the following commands from the configured backend environment:

python manage.py check --deploy --settings=config.settings_production

python manage.py migrate --settings=config.settings_production

python manage.py collectstatic --noinput --settings=config.settings_production

## Frontend Deployment

Configure the frontend API base URL to point to the approved HTTPS backend endpoint.

Install dependencies and generate the production build:

npm ci
npm run build

Deploy the generated dist directory to the approved frontend hosting service.

Configure routing fallback to index.html for client-side navigation.

## Security

Production settings include:

- Disabled Django debug mode
- Strong secret key validation
- Restricted allowed hosts
- Restricted CORS origins
- HTTPS redirection
- Secure session cookies
- Secure CSRF cookies
- HTTP Strict Transport Security
- Clickjacking protection
- Content type sniffing protection

Django's deployment check validated the production settings and reported two expected warnings: HSTS subdomain enforcement (`security.W005`) and HSTS preloading (`security.W021`). Both remain disabled pending infrastructure confirmation.

## Testing

The backend passed all 46 automated tests in 9.608 seconds. Coverage includes student document uploads, staff review and feedback, résumé confirmation, and the existing checks for authentication, authorization, input validation, password management, program and semester validation, and assignment enrollment consistency.

Run backend tests in the development environment:

docker compose exec backend python manage.py test api

Frontend lint and production build both passed. To rerun them:

cd frontend
npm run lint
npm run build

The development database had no pending migrations. Git ignores uploaded files under `backend/private_media/`.

## Résumé Confirmation Email

An end-to-end résumé upload sent a confirmation through AWS SES in `us-east-2` to a verified SES sandbox recipient. The message arrived in Gmail's Spam folder. After the test, the original student email was restored and the temporary SES environment configuration and credentials were removed.

Temporary AWS credentials expire. Reconfigure SES with valid credentials and a verified recipient before repeating a sandbox test.

## Production Deployment Checklist

- [ ] Obtain hosting authorization
- [ ] Confirm production frontend and backend domains
- [ ] Configure production environment variables
- [ ] Provision and secure the PostgreSQL database
- [ ] Configure HTTPS and production application server
- [ ] Configure static file serving
- [ ] Apply database migrations
- [ ] Deploy the backend
- [ ] Deploy the frontend
- [ ] Verify authentication and role permissions
- [ ] Verify student and assignment management
- [ ] Verify dashboard analytics
- [ ] Configure database backups and monitoring
- [ ] Complete final production acceptance testing

## Current Deployment Status

Local development and automated backend testing are functional.

Production deployment remains pending authorization, approved hosting infrastructure, HTTPS configuration, production credentials, and final production acceptance testing.

## Responsive Design and Accessibility Validation

- Added collapsible mobile navigation for student and staff portals.
- Converted document submission and review tables into responsive cards on smaller screens.
- Improved keyboard navigation, focus management, form identifiers, and label associations.
- Validated responsive layouts at 320, 440, 768, and 1440 pixels.
- Simulated browser testing found zero remaining form or autofill issues across the tested screens.
- Manually verified the document review and feedback workflow using Chrome mobile device emulation.
- Confirmed successful authentication token refresh and request retry following a 401 response.
- Frontend lint, production build, and all 46 automated backend tests passed.
- Production deployment remains subject to authorization and infrastructure approval.

## Messaging Enhancement Deployment

The internal messaging feature introduces the Message model
and migration 0009_message.

Before deploying the updated application:

1. Back up the production database.
2. Review production authentication and access permissions.
3. Apply the database migrations.
4. Build and deploy the updated frontend.
5. Verify student and staff messaging.
6. Verify conversation access restrictions.
7. Verify unread counters and read status updates.
8. Confirm HTTPS and production security settings.

### Local Validation Results

- Backend automated tests: 58 passed
- Django system checks: passed
- Migration consistency: passed
- Frontend linting: passed
- Production build: passed
- Desktop messaging workflow: verified
- Mobile layout: verified using Chrome device emulation

Feature branch: feature/mvp-refinement
Messaging implementation commit: 2cafd37

Production deployment and acceptance testing remain pending.
