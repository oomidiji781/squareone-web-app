import logging

from django.conf import settings
from django.db import transaction

logger = logging.getLogger(__name__)


def schedule_resume_confirmation(submission, title):
    if not settings.SES_FROM_EMAIL:
        return

    transaction.on_commit(
        lambda: send_resume_confirmation(submission, title),
        using=submission._state.db,
        robust=True,
    )


def send_resume_confirmation(submission, title):
    student = submission.student
    user = student.user
    recipient = user.email.strip() if user else ""
    if not recipient:
        return

    if not settings.SES_REGION:
        logger.warning("Résumé confirmation skipped because SES_REGION is unset")
        return

    import boto3
    from botocore.config import Config
    from botocore.exceptions import ClientError

    # A timed-out request may already have been accepted by SES.
    try:
        ses = boto3.client(
            "ses",
            region_name=settings.SES_REGION,
            config=Config(
                connect_timeout=3,
                read_timeout=5,
                retries={"total_max_attempts": 1},
            ),
        )
        ses.send_email(
            Source=settings.SES_FROM_EMAIL,
            Destination={"ToAddresses": [recipient]},
            Message={
                "Subject": {"Data": "Document Submission Confirmation", "Charset": "UTF-8"},
                "Body": {
                    "Text": {
                        "Data": (
                            f"Hello {student.name},\n\n"
                            "Your résumé has been successfully submitted through "
                            "the SquareOne Student Portal.\n\n"
                            f"Document: {title}\n"
                            f"Status: {submission.get_review_status_display()}\n\n"
                            "Log in to the student portal to track your submission "
                            "and view feedback.\n\n"
                            "SquareOne Team"
                        ),
                        "Charset": "UTF-8",
                    },
                },
            },
        )
    except Exception as error:
        code = (
            error.response["Error"]["Code"]
            if isinstance(error, ClientError)
            else type(error).__name__
        )
        logger.warning(
            "Résumé confirmation failed for %s %s (%s)",
            submission._meta.model_name,
            submission.pk,
            code,
        )
