from tempfile import TemporaryDirectory

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

from .models import DocumentSubmission, Program, Semester, Student


class StudentDocumentTests(APITestCase):

    def setUp(self):
        self.media = TemporaryDirectory()
        self.addCleanup(self.media.cleanup)

        settings = override_settings(
            MEDIA_ROOT=self.media.name
        )
        settings.enable()
        self.addCleanup(settings.disable)

        User = get_user_model()

        self.admin = User.objects.create_superuser(
            username="portal_admin",
            email="admin@example.com",
            password="TestAdminPassword123!"
        )

        self.user1 = User.objects.create_user(
            username="student_one",
            password="TestStudentPassword123!"
        )

        self.user2 = User.objects.create_user(
            username="student_two",
            password="TestStudentPassword123!"
        )

        self.student1 = Student.objects.create(
            name="Student One",
            email="one@example.com",
            user=self.user1
        )

        self.student2 = Student.objects.create(
            name="Student Two",
            email="two@example.com",
            user=self.user2
        )

        self.upload_url = reverse("student-document-list")

    def upload(self):
        self.client.force_authenticate(user=self.user1)

        return self.client.post(
            self.upload_url,
            {
                "title": "Test Resume",
                "document_type": DocumentSubmission.DOCUMENT_TYPES[0][0],
                "document": SimpleUploadedFile(
                    "resume.pdf",
                    b"%PDF-1.4 test document",
                    content_type="application/pdf"
                ),
                "student": self.student2.id,
                "review_status": "Approved",
                "mentor_feedback": "Unauthorized feedback"
            },
            format="multipart"
        )

    def test_student_upload(self):
        response = self.upload()
        self.assertEqual(response.status_code, 201, response.data)

        submission = DocumentSubmission.objects.get()
        self.assertEqual(submission.student, self.student1)
        self.assertEqual(submission.review_status, "Submitted")
        self.assertEqual(submission.mentor_feedback, "")

    def test_student_cannot_see_other_submissions(self):
        self.assertEqual(self.upload().status_code, 201)

        self.client.force_authenticate(user=self.user2)
        response = self.client.get(self.upload_url)

        self.assertEqual(response.status_code, 200)

        data = response.data
        if isinstance(data, dict):
            data = data["results"]

        self.assertEqual(len(data), 0)

    def test_student_cannot_download_other_document(self):
        self.assertEqual(self.upload().status_code, 201)
        submission = DocumentSubmission.objects.get()

        self.client.force_authenticate(user=self.user2)

        response = self.client.get(
            reverse("document-download", args=[submission.id])
        )

        self.assertEqual(response.status_code, 404)

    def test_student_can_download_own_document(self):
        self.assertEqual(self.upload().status_code, 201)
        submission = DocumentSubmission.objects.get()

        response = self.client.get(
            reverse("document-download", args=[submission.id])
        )

        self.assertEqual(response.status_code, 200)
        b''.join(response.streaming_content)

    def test_student_cannot_review_document(self):
        self.assertEqual(self.upload().status_code, 201)
        submission = DocumentSubmission.objects.get()

        response = self.client.patch(
            reverse("document-review-detail", args=[submission.id]),
            {"review_status": "Approved"},
            format="json"
        )

        self.assertEqual(response.status_code, 403)

    def test_admin_can_review_document(self):
        self.assertEqual(self.upload().status_code, 201)
        submission = DocumentSubmission.objects.get()

        self.client.force_authenticate(user=self.admin)

        response = self.client.patch(
            reverse("document-review-detail", args=[submission.id]),
            {
                "review_status": "Approved",
                "mentor_feedback": "Excellent work."
            },
            format="json"
        )

        self.assertEqual(response.status_code, 200, response.data)

        submission.refresh_from_db()

        self.assertEqual(submission.review_status, "Approved")
        self.assertEqual(
            submission.mentor_feedback,
            "Excellent work."
        )
        self.assertIsNotNone(submission.reviewed_at)

    def test_invalid_file_rejected(self):
        self.client.force_authenticate(user=self.user1)

        response = self.client.post(
            self.upload_url,
            {
                "title": "Invalid Document",
                "document_type": DocumentSubmission.DOCUMENT_TYPES[0][0],
                "document": SimpleUploadedFile(
                    "invalid.exe",
                    b"invalid file"
                )
            },
            format="multipart"
        )

        self.assertEqual(response.status_code, 400)

    def test_unauthenticated_access_denied(self):
        response = self.client.get(self.upload_url)
        self.assertIn(response.status_code, [401, 403])

    def test_staff_filters_are_applied_before_pagination(self):
        program = Program.objects.create(name="Testing", code="TEST")
        semester = Semester.objects.create(program=program, season="Fall", year=2026)
        other_semester = Semester.objects.create(program=program, season="Winter", year=2027)
        self.student1.semester = semester
        self.student1.save(update_fields=["semester"])
        self.student2.semester = other_semester
        self.student2.save(update_fields=["semester"])

        def create_submission(student, review_status):
            return DocumentSubmission.objects.create(
                student=student,
                document_type="Resume",
                title="Test resume",
                document="student_documents/test.pdf",
                review_status=review_status,
            )

        matches = [create_submission(self.student1, "Approved") for _ in range(11)]
        create_submission(self.student1, "Under Review")
        create_submission(self.student2, "Approved")

        staff = get_user_model().objects.create_user(username="portal_staff")
        self.client.force_authenticate(user=staff)
        url = reverse("document-review-list")
        filters = {
            "program": program.pk,
            "semester": semester.pk,
            "review_status": "Approved",
        }
        first = self.client.get(url, filters)
        second = self.client.get(url, {**filters, "page": 2})
        self.assertEqual(first.status_code, 200, first.data)
        self.assertEqual(second.status_code, 200, second.data)
        self.assertEqual(first.data["count"], 11)
        self.assertEqual(len(first.data["results"]), 10)
        self.assertEqual(
            [row["id"] for row in first.data["results"] + second.data["results"]],
            [submission.id for submission in reversed(matches)],
        )
        self.assertEqual(self.client.get(url, {"review_status": "Invalid"}).status_code, 400)

    def test_students_cannot_read_staff_review_list_or_detail(self):
        self.assertEqual(self.upload().status_code, 201)
        submission = DocumentSubmission.objects.get()
        self.assertEqual(self.client.get(reverse("document-review-list")).status_code, 403)
        detail = reverse("document-review-detail", args=[submission.id])
        self.assertEqual(self.client.get(detail).status_code, 403)
