
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import (
    AllowAny,
    IsAuthenticated,
    BasePermission,
    SAFE_METHODS,
)
from rest_framework import status, generics
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.exceptions import ValidationError as APIValidationError

from .models import (
    Client,
    Student,
    Assignment,
    ResumeSubmission,
    Program,
    Semester,
)

from .serializers import (
    ClientSerializer,
    StudentSerializer,
    AssignmentSerializer,
    ResumeSubmissionSerializer,
    UserManagementSerializer,
    ProgramSerializer,
    SemesterSerializer,
)

User = get_user_model()


class IsAdministrator(BasePermission):
    message = "Only administrators can manage user accounts."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_active
            and request.user.is_superuser
        )


class IsAdministratorOrReadOnly(BasePermission):
    message = "Only administrators can modify programs and semesters."

    def has_permission(self, request, view):
        if not (
            request.user
            and request.user.is_authenticated
            and request.user.is_active
        ):
            return False

        if request.method in SAFE_METHODS:
            return True

        return request.user.is_superuser


def filter_by_program_and_semester(
    queryset,
    request,
    semester_field="semester",
):
    program = request.query_params.get("program")
    semester = request.query_params.get("semester")

    for field, value in [
        ("program", program),
        ("semester", semester),
    ]:
        if value is not None:
            try:
                if int(value) <= 0:
                    raise ValueError
            except (ValueError, TypeError):
                raise APIValidationError({
                    field: "Enter a valid positive ID."
                })

    if program:
        queryset = queryset.filter(
            **{f"{semester_field}__program_id": program}
        )

    if semester:
        queryset = queryset.filter(
            **{f"{semester_field}_id": semester}
        )

    return queryset


class ProgramListCreateView(generics.ListCreateAPIView):
    permission_classes = [
        IsAuthenticated,
        IsAdministratorOrReadOnly,
    ]
    serializer_class = ProgramSerializer
    queryset = Program.objects.all().order_by("name")


class ProgramDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [
        IsAuthenticated,
        IsAdministratorOrReadOnly,
    ]
    serializer_class = ProgramSerializer
    queryset = Program.objects.all()


class SemesterListCreateView(generics.ListCreateAPIView):
    permission_classes = [
        IsAuthenticated,
        IsAdministratorOrReadOnly,
    ]
    serializer_class = SemesterSerializer

    def get_queryset(self):
        queryset = Semester.objects.select_related("program").all()

        program = self.request.query_params.get("program")

        if program is not None:
            try:
                program_id = int(program)

                if program_id <= 0:
                    raise ValueError

            except (ValueError, TypeError):
                raise APIValidationError({
                    "program": "Enter a valid program ID."
                })

            queryset = queryset.filter(program_id=program_id)

        return queryset


class SemesterDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [
        IsAuthenticated,
        IsAdministratorOrReadOnly,
    ]
    serializer_class = SemesterSerializer
    queryset = Semester.objects.select_related("program").all()


class UserListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated, IsAdministrator]
    serializer_class = UserManagementSerializer
    queryset = User.objects.all().order_by("username")


class UserDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated, IsAdministrator]
    serializer_class = UserManagementSerializer
    queryset = User.objects.all()


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def profile_data(self, user):
        return {
            "id": user.id,
            "username": user.username,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "email": user.email,
            "full_name": user.get_full_name() or user.username,
            "role": "Administrator" if user.is_superuser else "Staff",
            "date_joined": user.date_joined,
        }

    def get(self, request):
        return Response(self.profile_data(request.user))

    def patch(self, request):
        user = request.user

        for field in ["first_name", "last_name", "email"]:
            if field in request.data:
                value = request.data[field]

                if not isinstance(value, str):
                    return Response(
                        {field: "Enter a valid text value."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                setattr(user, field, value.strip())

        if user.email:
            user.email = user.email.lower()

            if User.objects.filter(
                email__iexact=user.email
            ).exclude(pk=user.pk).exists():
                return Response(
                    {"email": "A user with this email already exists."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        try:
            user.full_clean()
        except ValidationError as error:
            return Response(
                error.message_dict,
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.save(update_fields=["first_name", "last_name", "email"])

        return Response(self.profile_data(user))


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        current_password = request.data.get("current_password")
        new_password = request.data.get("new_password")
        confirm_password = request.data.get("confirm_password")

        if not all(
            isinstance(value, str) and value
            for value in [
                current_password,
                new_password,
                confirm_password,
            ]
        ):
            return Response(
                {"detail": "All password fields are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not user.check_password(current_password):
            return Response(
                {"detail": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if new_password != confirm_password:
            return Response(
                {"detail": "New passwords do not match."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if user.check_password(new_password):
            return Response(
                {"detail": "Choose a different password."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            validate_password(new_password, user)
        except ValidationError as error:
            return Response(
                {"detail": " ".join(error.messages)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(new_password)
        user.save(update_fields=["password"])

        return Response(
            {"detail": "Password changed successfully."},
            status=status.HTTP_200_OK,
        )


class HealthCheckView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(
            {
                "status": "healthy",
                "message": "Django REST API is running!",
            },
            status=status.HTTP_200_OK,
        )


class ClientListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]
    queryset = Client.objects.all().order_by("-updated_at")
    serializer_class = ClientSerializer


class StudentListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = StudentSerializer

    def get_queryset(self):
        queryset = Student.objects.select_related(
            "semester",
            "semester__program",
        ).order_by("name")

        return filter_by_program_and_semester(
            queryset,
            self.request,
        )


class StudentDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated]
    queryset = Student.objects.all()
    serializer_class = StudentSerializer


class AssignmentListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = AssignmentSerializer

    def get_queryset(self):
        queryset = Assignment.objects.select_related(
            "student",
            "semester",
            "semester__program",
        ).order_by("due_date")

        queryset = filter_by_program_and_semester(
            queryset,
            self.request,
        )

        student = self.request.query_params.get("student")

        if student is not None:
            try:
                student_id = int(student)

                if student_id <= 0:
                    raise ValueError

            except (ValueError, TypeError):
                raise APIValidationError({
                    "student": "Enter a valid student ID."
                })

            queryset = queryset.filter(student_id=student_id)

        return queryset


class AssignmentDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated]
    queryset = Assignment.objects.all()
    serializer_class = AssignmentSerializer


class ResumeSubmissionListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = ResumeSubmissionSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        queryset = ResumeSubmission.objects.select_related(
            "student",
            "student__semester",
            "student__semester__program",
        ).order_by("-submitted_at")

        return filter_by_program_and_semester(
            queryset,
            self.request,
            semester_field="student__semester",
        )


class ResumeSubmissionDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated]
    queryset = ResumeSubmission.objects.select_related("student").all()
    serializer_class = ResumeSubmissionSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
