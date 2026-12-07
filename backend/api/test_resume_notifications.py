from tempfile import TemporaryDirectory
from unittest.mock import patch

from botocore.exceptions import ClientError
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import transaction
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

from .models import DocumentSubmission, ResumeSubmission, Student


@override_settings(SES_REGION="us-east-1", SES_FROM_EMAIL="sender@example.com")
class ResumeNotificationTests(APITestCase):
    def setUp(self):
        media = self.enterContext(TemporaryDirectory())
        self.enterContext(override_settings(MEDIA_ROOT=media))
        self.aws = self.enterContext(patch("boto3.client"))
        self.send = self.aws.return_value.send_email
        self.user = get_user_model().objects.create_user(
            username="student", email="linked@example.com"
        )
        self.staff = get_user_model().objects.create_superuser(username="staff")
        self.student = Student.objects.create(
            name="Test Student", email="profile@example.com", user=self.user
        )

    def upload(self, *, legacy=False, document_type="Resume", contents=b"%PDF-1.4 test"):
        file = SimpleUploadedFile("resume.pdf", contents, content_type="application/pdf")
        if legacy:
            self.client.force_authenticate(user=self.staff)
            return self.client.post(
                reverse("resume-submission-list"),
                {"student": self.student.pk, "resume": file},
                format="multipart",
            )

        self.client.force_authenticate(user=self.user)
        return self.client.post(
            reverse("student-document-list"),
            {"title": "Test Résumé", "document_type": document_type, "document": file},
            format="multipart",
        )

    def test_portal_sends_once_after_commit_to_linked_user(self):
        with self.captureOnCommitCallbacks(execute=True) as callbacks:
            response = self.upload()
            self.assertEqual(response.status_code, 201, response.data)
            submission = DocumentSubmission.objects.get(pk=response.data["id"])
            self.assertTrue(submission.document.storage.exists(submission.document.name))
            self.aws.assert_not_called()

        self.assertEqual(len(callbacks), 1)
        self.aws.assert_called_once()
        self.assertEqual(self.aws.call_args.kwargs["region_name"], "us-east-1")
        self.send.assert_called_once()
        email = self.send.call_args.kwargs
        self.assertEqual(email["Source"], "sender@example.com")
        self.assertEqual(email["Destination"], {"ToAddresses": ["linked@example.com"]})
        self.assertIn("Test Résumé", email["Message"]["Body"]["Text"]["Data"])

    def test_legacy_create_sends_once_and_review_does_not_resend(self):
        with self.captureOnCommitCallbacks(execute=True):
            response = self.upload(legacy=True)
            self.assertEqual(response.status_code, 201, response.data)
            self.aws.assert_not_called()

        with self.captureOnCommitCallbacks(execute=True):
            detail = reverse("resume-submission-detail", args=[response.data["id"]])
            review = self.client.patch(detail, {"review_status": "Approved"})
            self.assertEqual(review.status_code, 200, review.data)

        self.send.assert_called_once()
        self.assertEqual(
            self.send.call_args.kwargs["Destination"], {"ToAddresses": ["linked@example.com"]}
        )
        self.assertTrue(ResumeSubmission.objects.filter(pk=response.data["id"]).exists())

    def test_legacy_submission_without_linked_user_skips_email(self):
        self.student.user = None
        self.student.save(update_fields=["user"])
        with self.captureOnCommitCallbacks(execute=True):
            self.assertEqual(self.upload(legacy=True).status_code, 201)
        self.aws.assert_not_called()

    def test_upload_without_user_email_skips_email(self):
        self.user.email = ""
        self.user.save(update_fields=["email"])
        with self.captureOnCommitCallbacks(execute=True):
            self.assertEqual(self.upload().status_code, 201)
        self.aws.assert_not_called()

    def test_non_resume_and_invalid_uploads_skip_email(self):
        with self.captureOnCommitCallbacks(execute=True):
            self.assertEqual(self.upload(document_type="Cover Letter").status_code, 201)
            self.assertEqual(self.upload(contents=b"invalid pdf").status_code, 400)
        self.aws.assert_not_called()

    def test_rolled_back_upload_does_not_send(self):
        with self.captureOnCommitCallbacks(execute=True) as callbacks:
            with transaction.atomic():
                self.assertEqual(self.upload().status_code, 201)
                transaction.set_rollback(True)
        self.assertEqual(callbacks, [])
        self.assertFalse(DocumentSubmission.objects.exists())
        self.aws.assert_not_called()

    def test_ses_rejection_preserves_uploaded_file_and_success_response(self):
        self.send.side_effect = ClientError(
            {"Error": {"Code": "MessageRejected", "Message": "Private recipient details"}},
            "SendEmail",
        )
        with self.assertLogs("api.notifications", level="WARNING") as logs:
            with self.captureOnCommitCallbacks(execute=True):
                response = self.upload()
        self.assertEqual(response.status_code, 201, response.data)
        submission = DocumentSubmission.objects.get(pk=response.data["id"])
        self.assertTrue(submission.document.storage.exists(submission.document.name))
        self.send.assert_called_once()
        self.assertIn("MessageRejected", logs.output[0])
        self.assertNotIn("Private recipient details", logs.output[0])

    @override_settings(SES_FROM_EMAIL="")
    def test_unconfigured_sender_disables_email(self):
        with self.captureOnCommitCallbacks(execute=True) as callbacks:
            self.assertEqual(self.upload().status_code, 201)
        self.assertEqual(callbacks, [])
        self.aws.assert_not_called()
