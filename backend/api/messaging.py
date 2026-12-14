
from django.contrib.auth import get_user_model
from django.db.models import Q
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.pagination import PageNumberPagination

from .models import Message, Student

User = get_user_model()


def student_ids():
    return Student.objects.exclude(
        user__isnull=True
    ).values_list("user_id", flat=True)


def authorized_contacts(user):
    if not user.is_active:
        raise PermissionDenied("Inactive account.")

    active = User.objects.filter(
        is_active=True
    ).exclude(pk=user.pk)

    if Student.objects.filter(user=user).exists():
        return active.filter(
            Q(is_staff=True) | Q(is_superuser=True)
        ).exclude(pk__in=student_ids())

    if user.is_staff or user.is_superuser:
        return active.filter(pk__in=student_ids())

    raise PermissionDenied("Messaging access is not authorized.")


class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()
    recipient_name = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = [
            "id", "sender", "recipient",
            "sender_name", "recipient_name",
            "body", "created_at", "read_at",
        ]
        read_only_fields = [
            "id", "sender", "created_at", "read_at",
        ]

    def get_sender_name(self, obj):
        return message_display_name(obj.sender)

    def get_recipient_name(self, obj):
        return message_display_name(obj.recipient)


class MessageContactsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        contacts = authorized_contacts(request.user)
        return Response([
            {
                "id": user.pk,
                "name": message_display_name(user),
            }
            for user in contacts.order_by("first_name", "last_name")
        ])


class MessageListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        contacts = authorized_contacts(user)

        messages = Message.objects.filter(
            Q(sender=user, recipient__in=contacts)
            | Q(recipient=user, sender__in=contacts)
        ).select_related("sender", "recipient")

        contact = request.query_params.get("contact")

        if contact is not None:
            try:
                contact = int(contact)
            except ValueError:
                return Response(
                    {"detail": "Invalid contact."}, status=400
                )

            if not contacts.filter(pk=contact).exists():
                raise PermissionDenied("Contact not authorized.")

            messages = messages.filter(
                Q(sender_id=contact) | Q(recipient_id=contact)
            )

        paginator = PageNumberPagination()
        paginator.page_size = 50
        page = paginator.paginate_queryset(messages, request)
        return paginator.get_paginated_response(
            MessageSerializer(page, many=True).data
        )

    def post(self, request):
        contacts = authorized_contacts(request.user)

        serializer = MessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        recipient = serializer.validated_data["recipient"]

        if not contacts.filter(pk=recipient.pk).exists():
            raise PermissionDenied("Contact not authorized.")

        serializer.save(sender=request.user)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )


class MessageReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        contacts = authorized_contacts(request.user)

        updated = Message.objects.filter(
            pk=pk,
            recipient=request.user,
            sender__in=contacts,
            read_at__isnull=True,
        ).update(read_at=timezone.now())

        return Response({"updated": updated})


class MessageUnreadView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        contacts = authorized_contacts(request.user)

        count = Message.objects.filter(
            recipient=request.user,
            sender__in=contacts,
            read_at__isnull=True,
        ).count()

        return Response({"unread": count})
def message_display_name(user):
    student = getattr(user, "student_account", None)
    if student and student.name.strip():
        return student.name.strip()
    return user.get_full_name().strip() or user.username
