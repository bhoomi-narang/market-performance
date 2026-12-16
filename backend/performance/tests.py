from datetime import date
from decimal import Decimal
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken
from accounts.models import User
from .models import Region, Vessel, DailyPerformance


class PerformanceAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(username='admin', password='StrongPass123!', role=User.Role.ADMIN)
        self.office = User.objects.create_user(username='office', password='StrongPass123!', role=User.Role.OFFICE_USER)
        self.region = Region.objects.create(name='Asia')
        self.other_region = Region.objects.create(name='Europe')
        self.vessel = Vessel.objects.create(name='MV Ocean Star', region=self.region)
        self.other_vessel = Vessel.objects.create(name='MV Blue Horizon', region=self.other_region)
        self.record = DailyPerformance.objects.create(vessel=self.vessel, date=date(2026, 1, 1), market_rate=Decimal('100.00'), hire_rate=Decimal('120.00'), hs_code='HS123')

    def authenticate(self, user):
        token = str(RefreshToken.for_user(user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def payload(self, **overrides):
        data = {'vessel': self.vessel.id, 'region_id': self.region.id, 'date': '2026-01-02', 'market_rate': '100.00', 'hire_rate': '120.00', 'hs_code': 'HS123'}
        data.update(overrides)
        return data

    def test_unauthenticated_api_access_is_rejected(self):
        self.assertEqual(self.client.get('/api/regions/').status_code, status.HTTP_401_UNAUTHORIZED)

    def test_office_user_can_read_but_cannot_create_performance(self):
        self.authenticate(self.office)
        self.assertEqual(self.client.get('/api/performance/').status_code, status.HTTP_200_OK)
        self.assertEqual(self.client.post('/api/performance/', self.payload(), format='json').status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_create_valid_performance(self):
        self.authenticate(self.admin)
        response = self.client.post('/api/performance/', self.payload(), format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(DailyPerformance.objects.count(), 2)

    def test_duplicate_vessel_date_is_rejected(self):
        self.authenticate(self.admin)
        response = self.client.post('/api/performance/', self.payload(date='2026-01-01'), format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_negative_rates_are_rejected(self):
        self.authenticate(self.admin)
        response = self.client.post('/api/performance/', self.payload(market_rate='-1'), format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        response = self.client.post('/api/performance/', self.payload(hire_rate='-1'), format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_invalid_vessel_and_region_pair_is_rejected(self):
        self.authenticate(self.admin)
        response = self.client.post('/api/performance/', self.payload(vessel=self.other_vessel.id), format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_invalid_date_range_is_rejected_by_both_dashboards(self):
        self.authenticate(self.office)
        for url in ['/api/dashboard/vessel/?vessel_id=1&from_date=2026-02-01&to_date=2026-01-01', '/api/dashboard/aggregated/?from_date=2026-02-01&to_date=2026-01-01']:
            self.assertEqual(self.client.get(url).status_code, status.HTTP_400_BAD_REQUEST)

    def test_individual_dashboard_returns_selected_vessel_records(self):
        self.authenticate(self.office)
        response = self.client.get(f'/api/dashboard/vessel/?vessel_id={self.vessel.id}')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['hire_rate'], 120.0)
        self.assertEqual(response.data[0]['hs_code'], 'HS123')

    def test_aggregated_dashboard_returns_correct_sums_without_hs_code(self):
        DailyPerformance.objects.create(vessel=self.other_vessel, date=date(2026, 1, 1), market_rate=Decimal('50.00'), hire_rate=Decimal('70.00'), hs_code='HS999')
        self.authenticate(self.office)
        response = self.client.get('/api/dashboard/aggregated/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['total_hire_rate'], 190.0)
        self.assertEqual(response.data['total_market_rate'], 150.0)
        self.assertNotIn('hs_code', response.data['daily_totals'][0])

    def test_admin_can_manage_regions_and_vessels(self):
        self.authenticate(self.admin)
        response = self.client.patch(f'/api/regions/{self.region.id}/', {'name': 'South Asia'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        response = self.client.patch(f'/api/vessels/{self.vessel.id}/', {'name': 'MV Ocean Star II'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_office_user_cannot_modify_master_data(self):
        self.authenticate(self.office)
        self.assertEqual(self.client.post('/api/regions/', {'name': 'Africa'}, format='json').status_code, status.HTTP_403_FORBIDDEN)
