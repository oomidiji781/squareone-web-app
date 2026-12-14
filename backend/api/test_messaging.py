from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase

from .models import Student, Message

User = get_user_model()


class MessagingTests(APITestCase):

    def setUp(self):
        self.staff = User.objects.create_user(
            username="message_staff",
            is_staff=True,
        )
        self.student1 = User.objects.create_user(
            username="message_student1",
        )
        self.student2 = User.objects.create_user(
            username="message_student2",
        )
        self.outsider = User.objects.create_user(
            username="message_outsider",
        )

        Student.objects.create(
            name="Messaging Student One",
            email="message1@example.com",
            user=self.student1,
        )
        Student.objects.create(
            name="Messaging Student Two",
            email="message2@example.com",
            user=self.student2,
        )

        self.messages = reverse("message-list")
        self.contacts = reverse("message-contacts")
        self.unread = reverse("message-unread")

    def send(self, sender, recipient, body="Test message"):
        self.client.force_authenticate(user=sender)
        return self.client.post(
            self.messages,
            {"recipient": recipient.pk, "body": body},
            format="json",
        )

    def test_student_can_message_staff(self):
        response = self.send(self.student1, self.staff)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Message.objects.count(), 1)

    def test_staff_can_reply(self):
        response = self.send(self.staff, self.student1)
        self.assertEqual(response.status_code, 201)

    def test_student_cannot_message_another_student(self):
        response = self.send(self.student1, self.student2)
        self.assertEqual(response.status_code, 403)

    def test_private_conversation_isolation(self):
        self.send(self.student1, self.staff)
        self.client.force_authenticate(user=self.student2)
        response = self.client.get(self.messages)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["results"]), 0)

    def test_unauthorized_contact_filter(self):
        self.client.force_authenticate(user=self.student1)
        response = self.client.get(
            self.messages,
            {"contact": self.student2.pk},
        )
        self.assertEqual(response.status_code, 403)

    def test_unread_count_and_mark_read(self):
        response = self.send(self.staff, self.student1)
        self.assertEqual(response.status_code, 201)
        message_id = response.data["id"]

        self.client.force_authenticate(user=self.student1)
        response = self.client.get(self.unread)
        self.assertEqual(response.data["unread"], 1)

        response = self.client.post(
            reverse("message-read", args=[message_id])
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["updated"], 1)

        response = self.client.get(self.unread)
        self.assertEqual(response.data["unread"], 0)

    def test_other_student_cannot_mark_message_read(self):
        self.send(self.staff, self.student1)
        message = Message.objects.get()

        self.client.force_authenticate(user=self.student2)
        self.client.post(
            reverse("message-read", args=[message.pk])
        )

        message.refresh_from_db()
        self.assertIsNone(message.read_at)

    def test_sender_identity_cannot_be_forged(self):
        self.client.force_authenticate(user=self.student1)
        response = self.client.post(
            self.messages,
            {
                "sender": self.student2.pk,
                "recipient": self.staff.pk,
                "body": "Sender verification",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            Message.objects.get().sender,
            self.student1,
        )

    def test_outsider_is_blocked(self):
        self.client.force_authenticate(user=self.outsider)
        response = self.client.get(self.contacts)
        self.assertEqual(response.status_code, 403)

    def test_unauthenticated_access_is_blocked(self):
        self.client.force_authenticate(user=None)
        response = self.client.get(self.messages)
        self.assertIn(response.status_code, [401, 403])

    def test_empty_message_is_rejected(self):
        response = self.send(self.student1, self.staff, "")
        self.assertEqual(response.status_code, 400)

    def test_student_contact_list(self):
        self.client.force_authenticate(user=self.student1)
        response = self.client.get(self.contacts)
        self.assertEqual(response.status_code, 200)
        ids = [contact["id"] for contact in response.data]
        self.assertIn(self.staff.pk, ids)
        self.assertNotIn(self.student2.pk, ids)
        self.assertNotIn(self.outsider.pk, ids)
