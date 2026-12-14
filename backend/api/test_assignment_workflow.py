from datetime import date
from tempfile import TemporaryDirectory

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

from .models import Assignment, Student, DocumentSubmission
from .serializers import StudentSerializer


class AssignmentWorkflowTests(APITestCase):

    def setUp(self):
        media = TemporaryDirectory()
        self.addCleanup(media.cleanup)
        settings = override_settings(MEDIA_ROOT=media.name)
        settings.enable()
        self.addCleanup(settings.disable)

        User = get_user_model()

        self.user = User.objects.create_user(username="workflow_student")
        self.staff = User.objects.create_user(username="workflow_staff")

        self.student = Student.objects.create(
            name="Workflow Student",
            email="workflow@example.com",
            user=self.user,
        )

        self.other_student = Student.objects.create(
            name="Other Student",
            email="other@example.com",
        )

        self.assignment = Assignment.objects.create(
            title="Java Programming Fundamentals",
            student=self.student,
            week=11,
            due_date=date(2027, 1, 15),
        )

        self.other_assignment = Assignment.objects.create(
            title="Other Assignment",
            student=self.other_student,
            due_date=date(2027, 1, 15),
        )

        self.url = reverse("student-document-list")

    def upload(self, assignment=None, document_type="Assignment"):
        self.client.force_authenticate(user=self.user)

        data = {
            "title": "Java Programming Submission",
            "document_type": document_type,
            "document": SimpleUploadedFile(
                "assignment.pdf",
                b"%PDF-1.4 test document",
                content_type="application/pdf",
            ),
        }

        if assignment is not None:
            data["assignment"] = assignment.pk

        return self.client.post(self.url, data, format="multipart")

    def review(self, submission_id, review_status):
        self.client.force_authenticate(user=self.staff)

        return self.client.patch(
            reverse("document-review-detail", args=[submission_id]),
            {
                "review_status": review_status,
                "mentor_feedback": "Assignment reviewed.",
            },
            format="json",
        )

    def assert_assignment_status(self, expected):
        self.assignment.refresh_from_db()
        self.assertEqual(self.assignment.status, expected)

    def test_assignment_requires_association(self):
        response = self.upload()
        self.assertEqual(response.status_code, 400)
        self.assertIn("assignment", response.data)
        self.assertFalse(DocumentSubmission.objects.exists())

    def test_other_students_assignment_rejected(self):
        response = self.upload(self.other_assignment)
        self.assertEqual(response.status_code, 400)

    def test_resume_cannot_link_to_assignment(self):
        response = self.upload(self.assignment, "Resume")
        self.assertEqual(response.status_code, 400)

    def test_cover_letter_without_assignment_allowed(self):
        response = self.upload(document_type="Cover Letter")
        self.assertEqual(response.status_code, 201)

    def test_submission_updates_assignment_status(self):
        response = self.upload(self.assignment)
        self.assertEqual(response.status_code, 201, response.data)
        self.assert_assignment_status("In Progress")

    def test_approval_completes_assignment_and_updates_progress(self):
        response = self.upload(self.assignment)
        self.assertEqual(response.status_code, 201)

        review = self.review(response.data["id"], "Approved")
        self.assertEqual(review.status_code, 200, review.data)

        self.assert_assignment_status("Completed")
        self.assertEqual(StudentSerializer(self.student).data["progress"], 100)

    def test_revision_request_keeps_assignment_in_progress(self):
        response = self.upload(self.assignment)
        self.assertEqual(response.status_code, 201)

        review = self.review(response.data["id"], "Revision Requested")
        self.assertEqual(review.status_code, 200)

        self.assert_assignment_status("In Progress")
        self.assertEqual(StudentSerializer(self.student).data["progress"], 0)

    def test_latest_submission_controls_assignment_status(self):
        first = self.upload(self.assignment)
        self.assertEqual(first.status_code, 201)

        second = self.upload(self.assignment)
        self.assertEqual(second.status_code, 201)

        review = self.review(first.data["id"], "Approved")
        self.assertEqual(review.status_code, 200)
        self.assert_assignment_status("In Progress")

        review = self.review(second.data["id"], "Approved")
        self.assertEqual(review.status_code, 200)
        self.assert_assignment_status("Completed")
