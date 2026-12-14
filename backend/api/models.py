
from django.db import models


class Program(models.Model):
    name = models.CharField(max_length=150, unique=True)
    code = models.CharField(max_length=20, unique=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Semester(models.Model):
    SEASON_CHOICES = [
        ("Winter", "Winter"),
        ("Spring", "Spring"),
        ("Summer", "Summer"),
        ("Fall", "Fall"),
    ]

    program = models.ForeignKey(
        Program,
        on_delete=models.PROTECT,
        related_name="semesters",
    )
    season = models.CharField(
        max_length=10,
        choices=SEASON_CHOICES,
    )
    year = models.PositiveIntegerField()
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["-year", "program__name", "season"]
        constraints = [
            models.UniqueConstraint(
                fields=["program", "season", "year"],
                name="unique_program_semester",
            )
        ]

    def __str__(self):
        return f"{self.program.name} - {self.season} {self.year}"


class Client(models.Model):
    STATUS_CHOICES = [
        ("home", "Home"),
        ("away_with_family", "Away with Family"),
        ("hospital", "At Hospital"),
    ]

    name = models.CharField(max_length=100)
    room_number = models.CharField(max_length=20, blank=True)
    status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default="home",
    )
    latest_update = models.TextField(blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


class Student(models.Model):

    user = models.OneToOneField(
        "auth.User",
        on_delete=models.SET_NULL,
        related_name="student_account",
        null=True,
        blank=True,
    )

    STATUS_CHOICES = [
        ("Active", "Active"),
        ("Completed", "Completed"),
    ]

    name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    semester = models.ForeignKey(
        Semester,
        on_delete=models.PROTECT,
        related_name="students",
        null=True,
        blank=True,
    )
    progress = models.PositiveIntegerField(default=0)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="Active",
    )

    def __str__(self):
        return self.name


class Assignment(models.Model):
    STATUS_CHOICES = [
        ("Pending", "Pending"),
        ("In Progress", "In Progress"),
        ("Completed", "Completed"),
    ]

    title = models.CharField(max_length=200)
    week = models.PositiveSmallIntegerField(
    null=True,
    blank=True,
)
    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        related_name="assignments",
    )
    semester = models.ForeignKey(
        Semester,
        on_delete=models.PROTECT,
        related_name="assignments",
        null=True,
        blank=True,
    )
    due_date = models.DateField()
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="Pending",
    )

    def __str__(self):
        return self.title


class ResumeSubmission(models.Model):
    REVIEW_STATUS_CHOICES = [
        ("Submitted", "Submitted"),
        ("Under Review", "Under Review"),
        ("Revision Requested", "Revision Requested"),
        ("Approved", "Approved"),
    ]

    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        related_name="resume_submissions",
    )
    resume = models.FileField(upload_to="resumes/")
    version = models.PositiveIntegerField(default=1)
    review_status = models.CharField(
        max_length=30,
        choices=REVIEW_STATUS_CHOICES,
        default="Submitted",
    )
    mentor_feedback = models.TextField(blank=True)
    submitted_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.student.name} - Resume v{self.version}"


class DocumentSubmission(models.Model):
    DOCUMENT_TYPES = [
        ("Resume", "Resume"),
        ("Cover Letter", "Cover Letter"),
        ("Assignment", "Assignment"),
    ]

    REVIEW_STATUS_CHOICES = [
        ("Submitted", "Submitted"),
        ("Under Review", "Under Review"),
        ("Revision Requested", "Revision Requested"),
        ("Approved", "Approved"),
    ]

    student = models.ForeignKey(
        Student,
        on_delete=models.PROTECT,
        related_name="document_submissions",
    )

    assignment = models.ForeignKey(
        Assignment,
        on_delete=models.PROTECT,
        related_name="document_submissions",
        null=True,
        blank=True,
    )

    document_type = models.CharField(
        max_length=30,
        choices=DOCUMENT_TYPES,
    )

    title = models.CharField(max_length=200)

    document = models.FileField(
        upload_to="student_documents/",
    )

    review_status = models.CharField(
        max_length=30,
        choices=REVIEW_STATUS_CHOICES,
        default="Submitted",
    )

    mentor_feedback = models.TextField(blank=True)

    submitted_at = models.DateTimeField(auto_now_add=True)

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    class Meta:
        ordering = ["-submitted_at"]

    def __str__(self):
        return f"{self.student.name} - {self.title}"


class Message(models.Model):
    sender = models.ForeignKey(
        "auth.User",
        on_delete=models.PROTECT,
        related_name="sent_messages",
    )
    recipient = models.ForeignKey(
        "auth.User",
        on_delete=models.PROTECT,
        related_name="received_messages",
    )
    body = models.TextField(max_length=4000)
    created_at = models.DateTimeField(auto_now_add=True)
    read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at", "-pk"]
        indexes = [
            models.Index(fields=["recipient", "read_at"]),
            models.Index(fields=["sender", "recipient", "created_at"]),
        ]

    def __str__(self):
        return f"Message {self.pk}"
