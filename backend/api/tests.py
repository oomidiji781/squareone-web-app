from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

User = get_user_model()


class SecurityTests(APITestCase):

    @classmethod
    def setUpTestData(cls):
        cls.password = "SquareOneTest!2026"

        cls.admin = User.objects.create_superuser(
            username="test_admin",
            email="admin@example.com",
            password=cls.password,
        )

        cls.staff = User.objects.create_user(
            username="test_staff",
            email="staff@example.com",
            password=cls.password,
            is_staff=True,
        )

    def test_public_health_check(self):
        response = self.client.get("/api/health/")
        self.assertEqual(response.status_code, 200)

    def test_unauthenticated_access_denied(self):
        endpoints = [
            "/api/profile/",
            "/api/users/",
            "/api/programs/",
            "/api/semesters/",
            "/api/students/",
            "/api/assignments/",
            "/api/clients/",
            "/api/resume-submissions/",
        ]

        for endpoint in endpoints:
            with self.subTest(endpoint=endpoint):
                response = self.client.get(endpoint)
                self.assertIn(response.status_code, [401, 403])

    def test_unauthenticated_write_denied(self):
        for endpoint in [
            "/api/students/",
            "/api/assignments/",
            "/api/users/",
        ]:
            with self.subTest(endpoint=endpoint):
                response = self.client.post(
                    endpoint, {}, format="json"
                )
                self.assertIn(response.status_code, [401, 403])

    def test_valid_login(self):
        response = self.client.post(
            "/api/token/",
            {
                "username": "test_staff",
                "password": self.password,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_invalid_login(self):
        response = self.client.post(
            "/api/token/",
            {
                "username": "test_staff",
                "password": "incorrect-password",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 401)

    def test_token_refresh(self):
        login = self.client.post(
            "/api/token/",
            {
                "username": "test_staff",
                "password": self.password,
            },
            format="json",
        )
        self.assertEqual(login.status_code, 200)

        response = self.client.post(
            "/api/token/refresh/",
            {"refresh": login.data["refresh"]},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)

    def test_authenticated_jwt_access(self):
        login = self.client.post(
            "/api/token/",
            {
                "username": "test_staff",
                "password": self.password,
            },
            format="json",
        )
        self.assertEqual(login.status_code, 200)

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login.data['access']}"
        )

        response = self.client.get("/api/students/")
        self.assertEqual(response.status_code, 200)

    def test_staff_cannot_list_users(self):
        self.client.force_authenticate(user=self.staff)
        response = self.client.get("/api/users/")
        self.assertEqual(response.status_code, 403)

    def test_staff_cannot_create_users(self):
        self.client.force_authenticate(user=self.staff)
        response = self.client.post(
            "/api/users/", {}, format="json"
        )
        self.assertEqual(response.status_code, 403)

    def test_staff_cannot_modify_admin(self):
        self.client.force_authenticate(user=self.staff)
        response = self.client.patch(
            f"/api/users/{self.admin.pk}/",
            {"first_name": "Unauthorized"},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_staff_cannot_delete_admin(self):
        self.client.force_authenticate(user=self.staff)
        response = self.client.delete(
            f"/api/users/{self.admin.pk}/"
        )
        self.assertEqual(response.status_code, 403)

    def test_admin_can_list_users(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.get("/api/users/")
        self.assertEqual(response.status_code, 200)

    def test_staff_can_access_students(self):
        self.client.force_authenticate(user=self.staff)
        response = self.client.get("/api/students/")
        self.assertEqual(response.status_code, 200)

    def test_staff_can_access_assignments(self):
        self.client.force_authenticate(user=self.staff)
        response = self.client.get("/api/assignments/")
        self.assertEqual(response.status_code, 200)

    def test_invalid_student_rejected(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.post(
            "/api/students/",
            {"name": "", "email": "invalid-email"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_invalid_assignment_rejected(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.post(
            "/api/assignments/", {}, format="json"
        )
        self.assertEqual(response.status_code, 400)


from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from .models import Program, Semester, Student, Assignment


class AdvancedBackendTests(APITestCase):

    def setUp(self):
        User = get_user_model()

        self.admin = User.objects.create_superuser(
            username="advanced_admin",
            email="advanced_admin@example.com",
            password="OriginalPassword!2026",
        )

        self.staff = User.objects.create_user(
            username="advanced_staff",
            password="OriginalPassword!2026",
        )

        self.program = Program.objects.create(
            name="Software Development",
            code="DEV",
        )

        self.semester = Semester.objects.create(
            program=self.program,
            season="Fall",
            year=2026,
        )

        self.other_semester = Semester.objects.create(
            program=self.program,
            season="Winter",
            year=2027,
        )

        self.student = Student.objects.create(
            name="Test Student",
            email="student@example.com",
            semester=self.semester,
        )

        self.client.force_authenticate(user=self.admin)

    def test_staff_can_read_programs(self):
        self.client.force_authenticate(user=self.staff)
        response = self.client.get("/api/programs/")
        self.assertEqual(response.status_code, 200)

    def test_staff_cannot_create_program(self):
        self.client.force_authenticate(user=self.staff)
        response = self.client.post(
            "/api/programs/",
            {"name": "New Program", "code": "NEW"},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_staff_can_read_semesters(self):
        self.client.force_authenticate(user=self.staff)
        response = self.client.get("/api/semesters/")
        self.assertEqual(response.status_code, 200)

    def test_staff_cannot_create_semester(self):
        self.client.force_authenticate(user=self.staff)
        response = self.client.post(
            "/api/semesters/",
            {
                "program": self.program.pk,
                "season": "Spring",
                "year": 2027,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_assignment_inherits_student_semester(self):
        response = self.client.post(
            "/api/assignments/",
            {
                "title": "Java Fundamentals",
                "student": self.student.pk,
                "due_date": "2026-12-10",
                "status": "Pending",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        assignment = Assignment.objects.get(
            pk=response.data["id"]
        )
        self.assertEqual(
            assignment.semester_id,
            self.semester.pk,
        )

    def test_assignment_rejects_wrong_semester(self):
        response = self.client.post(
            "/api/assignments/",
            {
                "title": "Invalid Assignment",
                "student": self.student.pk,
                "semester": self.other_semester.pk,
                "due_date": "2026-12-10",
                "status": "Pending",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_student_semester_conflict_rejected(self):
        Assignment.objects.create(
            title="Existing Assignment",
            student=self.student,
            semester=self.semester,
            due_date="2026-12-10",
        )

        response = self.client.patch(
            f"/api/students/{self.student.pk}/",
            {"semester": self.other_semester.pk},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.student.refresh_from_db()
        self.assertEqual(
            self.student.semester_id,
            self.semester.pk,
        )

    def test_duplicate_program_rejected(self):
        response = self.client.post(
            "/api/programs/",
            {
                "name": self.program.name,
                "code": self.program.code,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_duplicate_semester_rejected(self):
        response = self.client.post(
            "/api/semesters/",
            {
                "program": self.program.pk,
                "season": "Fall",
                "year": 2026,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_password_change_success(self):
        response = self.client.post(
            "/api/change-password/",
            {
                "current_password": "OriginalPassword!2026",
                "new_password": "NewSecurePassword!2027",
                "confirm_password": "NewSecurePassword!2027",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.admin.refresh_from_db()
        self.assertTrue(
            self.admin.check_password(
                "NewSecurePassword!2027"
            )
        )

    def test_wrong_current_password_rejected(self):
        response = self.client.post(
            "/api/change-password/",
            {
                "current_password": "IncorrectPassword",
                "new_password": "NewSecurePassword!2027",
                "confirm_password": "NewSecurePassword!2027",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_password_mismatch_rejected(self):
        response = self.client.post(
            "/api/change-password/",
            {
                "current_password": "OriginalPassword!2026",
                "new_password": "NewSecurePassword!2027",
                "confirm_password": "DifferentPassword!2027",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
