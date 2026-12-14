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

## Week 10 résumé confirmations

SquareOne attempts one confirmation after the upload is stored and the database
transaction commits. This covers new résumés from **Student Portal → My
Documents** and new submissions created by staff through
`POST /api/resume-submissions/`. Other document types, review updates and edits
to existing submissions do not send email. The recipient is the linked Django
user's email. Submissions without a linked user or an email address skip
notification. An SES failure is logged and the upload still succeeds. The app
does not automatically retry an attempt. A second successful upload creates a
new submission and gets its own confirmation.

### Configure SES

1. In the AWS console, select the Region you will use for sending. Open **Amazon
   SES → Configuration → Verified identities → Create identity**, choose **Email
   address**, enter the sender address, and click the verification link sent
   to that inbox. Confirm that its status is **Verified**.
2. Open **SES → Account dashboard** and check sandbox status in that same
   Region. In the sandbox, repeat email identity verification for the exact
   address on the test student's linked Django user. For sending to unverified
   recipients outside testing, request production access in the sending Region.
   The sender still needs a verified identity.
3. Grant the backend IAM role or local development identity `ses:SendEmail` on
   the sender identity ARN. Replace the example Region, account ID and address
   with your verified sender's values.

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{
       "Effect": "Allow",
       "Action": "ses:SendEmail",
       "Resource": "arn:aws:ses:us-east-1:123456789012:identity/sender@example.com"
     }]
   }
   ```

4. Set `SES_REGION` and `SES_FROM_EMAIL` in the Django process environment.
   Leaving `SES_FROM_EMAIL` empty disables confirmations. Boto3 uses the
   standard AWS credential chain. Use an IAM workload role in AWS. For Django
   running directly on a development machine, use an authorized local AWS
   profile. For local Docker Compose, make short-lived
   `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `AWS_SESSION_TOKEN`
   available in the shell environment before starting Compose. Compose passes
   them to the backend. Keep credentials out of project files and source
   control.

[AWS identity verification](https://docs.aws.amazon.com/ses/latest/dg/creating-identities.html) ·
[AWS sandbox and production access](https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html) ·
[Boto3 credentials](https://boto3.amazonaws.com/v1/documentation/api/latest/guide/credentials.html)

### Verify real delivery

1. Export `SES_REGION` and `SES_FROM_EMAIL` for the verified sender and start
   the stack from that shell with `docker compose up -d --build`. If running
   Django directly, install `backend/requirements.txt` and restart Django
   with the same settings.
2. Sign in as a test student linked to the verified recipient email. Upload a
   fresh PDF in **My Documents** with type **Resume** and a unique test title.
   Confirm the upload succeeds and the submission appears in the portal.
3. Check the linked user's inbox and spam folder for exactly one
   **Document Submission Confirmation** with the test title. SES accepting a
   message does not establish inbox delivery. If it does not arrive, check
   backend logs with `docker compose logs --tail=100 backend` for an SES error
   code, then check the Region, identities and IAM permission. Use a new test
   submission once the configuration is fixed.
4. For a negative check, refresh the page, review the existing submission, and
   upload a **Cover Letter**. None should trigger another confirmation.

The automated tests mock SES and can be run with
`docker compose exec backend python manage.py test api.test_resume_notifications`.

## Internal Messaging Enhancement

Following the project review meeting with Justin, an internal
messaging feature was implemented to improve communication
between students and staff.

### Features

- Student and staff messaging interfaces
- Role-based communication
- Conversation history and timestamps
- Unread message tracking
- Read status updates
- Responsive desktop and mobile layouts

The messaging workflow was successfully tested locally
using student and administrator accounts.

### Validation

- 58 backend tests passed
- Django system checks passed
- Database migration consistency verified
- Frontend ESLint passed
- TypeScript and Vite production build passed
- Messaging commit: 2cafd37

Production deployment remains pending.
