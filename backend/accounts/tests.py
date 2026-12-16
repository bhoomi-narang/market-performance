from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken
from .models import User


class AuthenticationAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(username='admin', password='StrongPass123!', role=User.Role.ADMIN)
        self.office = User.objects.create_user(username='office', password='StrongPass123!', role=User.Role.OFFICE_USER)

    def test_admin_login_returns_tokens_and_role(self):
        response = self.client.post('/api/auth/login/', {'username': 'admin', 'password': 'StrongPass123!'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
        self.assertEqual(response.data['user']['role'], 'ADMIN')

    def test_invalid_password_is_rejected(self):
        response = self.client.post('/api/auth/login/', {'username': 'admin', 'password': 'wrong'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_current_user_requires_authentication_and_returns_user(self):
        self.assertEqual(self.client.get('/api/auth/me/').status_code, status.HTTP_401_UNAUTHORIZED)
        token = str(RefreshToken.for_user(self.office).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        response = self.client.get('/api/auth/me/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['role'], 'OFFICE_USER')
