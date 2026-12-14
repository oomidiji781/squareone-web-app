from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from rest_framework import serializers

from .models import (
    Client,
    Student,
    Assignment,
    ResumeSubmission,
    Program,
    Semester,
)

User = get_user_model()


class ProgramSerializer(serializers.ModelSerializer):
    class Meta:
        model = Program
        fields = [
            "id",
            "name",
            "code",
            "description",
            "is_active",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class SemesterSerializer(serializers.ModelSerializer):
    program_name = serializers.CharField(
        source="program.name",
        read_only=True
    )

    program_code = serializers.CharField(
        source="program.code",
        read_only=True
    )

    class Meta:
        model = Semester
        fields = "__all__"

    def validate(self, attrs):
        program = attrs.get(
            "program",
            getattr(self.instance, "program", None)
        )
        season = attrs.get(
            "season",
            getattr(self.instance, "season", None)
        )
        year = attrs.get(
            "year",
            getattr(self.instance, "year", None)
        )

        existing = Semester.objects.filter(
            program=program,
            season=season,
            year=year,
        )

        if self.instance is not None:
            existing = existing.exclude(
                pk=self.instance.pk
            )

        if existing.exists():
            raise serializers.ValidationError({
                "non_field_errors": [
                    "This semester already exists for the selected program."
                ]
            })

        return attrs


class ClientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Client
        fields = "__all__"


class StudentSerializer(serializers.ModelSerializer):
    progress = serializers.SerializerMethodField()

    def get_progress(self, obj):
        assignments = obj.assignments.all()
        total = assignments.count()

        if total == 0:
            return 0

        completed = assignments.filter(
            status="Completed"
        ).count()

        return round((completed / total) * 100)

    program_name = serializers.CharField(
        source="semester.program.name",
        read_only=True,
        default=None
    )

    semester_name = serializers.StringRelatedField(
        source="semester",
        read_only=True
    )

    class Meta:
        model = Student
        fields = "__all__"
        read_only_fields = ["user"]

    def validate(self, attrs):
        if self.instance and "semester" in attrs:
            semester = attrs["semester"]

            if self.instance.assignments.exclude(
                semester=semester
            ).filter(semester__isnull=False).exists():
                raise serializers.ValidationError({
                    "semester": (
                        "Resolve existing assignment semester "
                        "conflicts before changing the student's semester."
                    )
                })

        return attrs


class AssignmentSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(
        source="student.name",
        read_only=True
    )

    program_name = serializers.CharField(
        source="semester.program.name",
        read_only=True,
        default=None
    )

    semester_name = serializers.StringRelatedField(
        source="semester",
        read_only=True
    )

    class Meta:
        model = Assignment
        fields = [
            "id",
            "title",
            "week",
            "student",
            "student_name",
            "semester",
            "semester_name",
            "program_name",
            "due_date",
            "status",
        ]

    def validate(self, attrs):
        student = attrs.get(
            "student",
            getattr(self.instance, "student", None)
        )

        semester = attrs.get(
            "semester",
            getattr(self.instance, "semester", None)
        )

        if student and student.semester_id:
            if semester is None:
                attrs["semester"] = student.semester

            elif semester.pk != student.semester_id:
                raise serializers.ValidationError({
                    "semester": (
                        "The assignment semester must match "
                        "the student's semester."
                    )
                })

        elif student and semester is not None:
            raise serializers.ValidationError({
                "student": (
                    "Assign the student to a semester first."
                )
            })

        return attrs


class ResumeSubmissionSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(
        source="student.name",
        read_only=True
    )

    class Meta:
        model = ResumeSubmission
        fields = [
            "id",
            "student",
            "student_name",
            "resume",
            "version",
            "review_status",
            "mentor_feedback",
            "submitted_at",
            "reviewed_at",
        ]

        read_only_fields = [
            "id",
            "submitted_at",
            "reviewed_at",
        ]


class UserManagementSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()

    password = serializers.CharField(
        write_only=True,
        required=False,
        trim_whitespace=False
    )

    email = serializers.EmailField(required=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "first_name",
            "last_name",
            "full_name",
            "email",
            "password",
            "role",
            "is_staff",
            "is_active",
            "date_joined",
            "last_login",
        ]

        read_only_fields = [
            "id",
            "full_name",
            "role",
            "is_staff",
            "date_joined",
            "last_login",
        ]

    def get_full_name(self, obj):
        return obj.get_full_name() or obj.username

    def get_role(self, obj):
        if obj.is_superuser:
            return "Administrator"
        return "Staff"

    def validate_email(self, value):
        value = value.strip().lower()

        users = User.objects.filter(email__iexact=value)

        if self.instance:
            users = users.exclude(pk=self.instance.pk)

        if users.exists():
            raise serializers.ValidationError(
                "A user with this email already exists."
            )

        return value

    def validate(self, attrs):
        password = attrs.get("password")
        request = self.context.get("request")

        if self.instance is None and not password:
            raise serializers.ValidationError({
                "password": "A password is required."
            })

        if self.instance is not None:
            if self.instance.is_superuser:
                raise serializers.ValidationError(
                    "Administrator accounts cannot be modified here."
                )

            if (
                request
                and request.user.pk == self.instance.pk
                and attrs.get("is_active") is False
            ):
                raise serializers.ValidationError({
                    "is_active": "You cannot deactivate your own account."
                })

            if "password" in attrs:
                raise serializers.ValidationError({
                    "password": "Use the Change Password feature."
                })

        if password:
            candidate = User(
                username=attrs.get("username", ""),
                first_name=attrs.get("first_name", ""),
                last_name=attrs.get("last_name", ""),
                email=attrs.get("email", "")
            )

            try:
                validate_password(password, user=candidate)

            except ValidationError as error:
                raise serializers.ValidationError({
                    "password": list(error.messages)
                })

        return attrs

    def create(self, validated_data):
        password = validated_data.pop("password")

        user = User(
            **validated_data,
            is_staff=False,
            is_superuser=False
        )

        user.set_password(password)
        user.save()

        return user

    def update(self, instance, validated_data):
        validated_data.pop("password", None)

        for field, value in validated_data.items():
            setattr(instance, field, value)

        instance.save()

        return instance

from .models import DocumentSubmission
from pathlib import Path


class DocumentSubmissionSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(
        source="student.name",
        read_only=True
    )

    filename = serializers.SerializerMethodField()

    document = serializers.FileField(write_only=True)

    class Meta:
        model = DocumentSubmission
        fields = [
            "id",
            "student",
            "student_name",
            "assignment",
            "document_type",
            "title",
            "document",
            "filename",
            "review_status",
            "mentor_feedback",
            "submitted_at",
            "reviewed_at",
        ]

        read_only_fields = [
            "student",
            "review_status",
            "mentor_feedback",
            "submitted_at",
            "reviewed_at",
        ]

    def get_filename(self, obj):
        return Path(obj.document.name).name

    def validate_document(self, value):
        allowed = {".pdf", ".docx"}
        extension = Path(value.name).suffix.lower()

        if extension not in allowed:
            raise serializers.ValidationError(
                "Only PDF and DOCX files are allowed."
            )

        if value.size > 10 * 1024 * 1024:
            raise serializers.ValidationError(
                "File size must not exceed 10 MB."
            )

        if value.size == 0:
            raise serializers.ValidationError(
                "The uploaded file is empty."
            )

        header = value.read(5)
        value.seek(0)

        if extension == ".pdf" and header != b"%PDF-":
            raise serializers.ValidationError(
                "Invalid PDF file."
            )

        if extension == ".docx":
            import zipfile

            try:
                with zipfile.ZipFile(value) as archive:
                    names = set(archive.namelist())
                    if not {
                        "[Content_Types].xml",
                        "word/document.xml"
                    }.issubset(names):
                        raise serializers.ValidationError(
                            "Invalid Word document."
                        )
            except zipfile.BadZipFile:
                raise serializers.ValidationError(
                    "Invalid Word document."
                )
            finally:
                value.seek(0)

        return value

    def validate(self, attrs):
        request = self.context["request"]
        student = Student.objects.filter(
            user=request.user
        ).first()

        if student is None:
            raise serializers.ValidationError(
                "A linked student account is required."
            )

        assignment = attrs.get("assignment")
        document_type = attrs.get("document_type")

        if document_type == "Assignment" and assignment is None:
            raise serializers.ValidationError({
                "assignment": "Please select the assignment you are submitting."
            })

        if document_type != "Assignment" and assignment is not None:
            raise serializers.ValidationError({
                "assignment": "Only assignment documents can be linked to an assignment."
            })

        if assignment and assignment.student_id != student.id:
            raise serializers.ValidationError({
                "assignment": "This assignment does not belong to you."
            })

        return attrs


class DocumentReviewSerializer(DocumentSubmissionSerializer):

    class Meta(DocumentSubmissionSerializer.Meta):
        read_only_fields = [
            "student",
            "assignment",
            "document_type",
            "title",
            "submitted_at",
            "reviewed_at",
        ]

    document = serializers.FileField(read_only=True)

    def validate(self, attrs):
        return attrs

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data.pop("document", None)
        return data
