"""
Test suite for Biblical Study Platform - Feature Testing
Tests for: WhatsApp settings, Payment flow, Platform name
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://estudo-biblico-pix.preview.emergentagent.com')

# Test credentials
ADMIN_EMAIL = "emgec.contato@gmail.com"
ADMIN_PASSWORD = "admin123"


class TestWhatsAppSettings:
    """Tests for WhatsApp configuration functionality in admin panel"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        return response.json()["token"]
    
    def test_get_admin_whatsapp_settings(self, admin_token):
        """Test admin can retrieve WhatsApp settings"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/whatsapp-settings", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        assert "whatsapp_number" in data
        assert "whatsapp_message" in data
        print(f"✓ Admin WhatsApp settings retrieved: {data}")
    
    def test_update_whatsapp_settings(self, admin_token):
        """Test admin can update WhatsApp settings"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        payload = {
            "whatsapp_number": "5511999999999",
            "whatsapp_message": "Test message"
        }
        response = requests.put(f"{BASE_URL}/api/admin/whatsapp-settings", headers=headers, json=payload)
        
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print(f"✓ WhatsApp settings updated: {data}")
    
    def test_public_whatsapp_info_endpoint(self):
        """Test public endpoint returns WhatsApp info when configured"""
        response = requests.get(f"{BASE_URL}/api/whatsapp-info")
        
        assert response.status_code == 200
        data = response.json()
        assert "configured" in data
        print(f"✓ Public WhatsApp info: {data}")
    
    def test_whatsapp_settings_requires_auth(self):
        """Test WhatsApp admin settings require authentication"""
        response = requests.get(f"{BASE_URL}/api/admin/whatsapp-settings")
        
        assert response.status_code in [401, 403]
        print("✓ WhatsApp settings correctly requires authentication")


class TestPaymentFlow:
    """Tests for payment flow - AGUARDANDO_LIBERACAO status"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        return response.json()["token"]
    
    def test_admin_login(self):
        """Test admin can login successfully"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert data["user"]["is_admin"] == True
        print(f"✓ Admin login successful: {data['user']['name']}")
    
    def test_get_user_payments_with_status(self, admin_token):
        """Test retrieving payments with different statuses"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/payments", headers=headers)
        
        assert response.status_code == 200
        payments = response.json()
        
        # Check status values are correct (PENDENTE, AGUARDANDO_LIBERACAO, LIBERADO, REJEITADO)
        valid_statuses = ["PENDENTE", "AGUARDANDO_LIBERACAO", "LIBERADO", "REJEITADO"]
        for payment in payments:
            assert payment["status"] in valid_statuses, f"Invalid status: {payment['status']}"
            print(f"  Payment: {payment['study_title']} - Status: {payment['status']}")
        
        print(f"✓ Found {len(payments)} payments with valid statuses")
    
    def test_payment_with_aguardando_liberacao_status(self, admin_token):
        """Test specific payment with AGUARDANDO_LIBERACAO status exists"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/payments", headers=headers)
        
        assert response.status_code == 200
        payments = response.json()
        
        aguardando_payments = [p for p in payments if p["status"] == "AGUARDANDO_LIBERACAO"]
        
        if aguardando_payments:
            print(f"✓ Found {len(aguardando_payments)} payment(s) with AGUARDANDO_LIBERACAO status")
            for p in aguardando_payments:
                assert "study_title" in p
                assert "study_id" in p
                print(f"  - {p['study_title']} (ID: {p['study_id']})")
        else:
            print("ℹ No payments with AGUARDANDO_LIBERACAO status found (may need to be set up)")
    
    def test_study_access_check_for_paid_study(self, admin_token):
        """Test that admin does not get automatic access to paid studies"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        # Get paid study ID
        studies_response = requests.get(f"{BASE_URL}/api/studies")
        studies = studies_response.json()
        paid_study = next((s for s in studies if not s.get("is_free", False)), None)
        
        if not paid_study:
            pytest.skip("No paid studies available")
        
        # Check access
        access_response = requests.get(f"{BASE_URL}/api/studies/{paid_study['id']}/access", headers=headers)
        
        assert access_response.status_code == 200
        access_data = access_response.json()
        
        # Admin should NOT have automatic access to paid studies
        if not access_data.get("is_purchased"):
            assert access_data["has_access"] == False, "Admin should not have automatic access to paid studies"
            print(f"✓ Admin correctly does NOT have automatic access to paid study: {paid_study['title']}")
        else:
            print(f"ℹ Admin has purchased this study: {paid_study['title']}")


class TestPlatformConfiguration:
    """Tests for platform configuration and settings"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        return response.json()["token"]
    
    def test_pix_info_public_endpoint(self):
        """Test public PIX info endpoint"""
        response = requests.get(f"{BASE_URL}/api/pix-info")
        
        assert response.status_code == 200
        data = response.json()
        assert "configured" in data
        print(f"✓ PIX info endpoint working: configured={data['configured']}")
    
    def test_admin_pix_settings(self, admin_token):
        """Test admin PIX settings endpoint"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/pix-settings", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        assert "pix_key" in data
        assert "beneficiary_name" in data
        print(f"✓ Admin PIX settings: Beneficiary={data.get('beneficiary_name')}")
    
    def test_studies_endpoint(self):
        """Test studies list endpoint"""
        response = requests.get(f"{BASE_URL}/api/studies")
        
        assert response.status_code == 200
        studies = response.json()
        assert isinstance(studies, list)
        assert len(studies) > 0
        
        # Check study structure
        for study in studies:
            assert "id" in study
            assert "title" in study
            assert "is_free" in study
            assert "price" in study
        
        free_count = sum(1 for s in studies if s.get("is_free"))
        paid_count = len(studies) - free_count
        print(f"✓ Found {len(studies)} studies ({free_count} free, {paid_count} paid)")


class TestAdminPanel:
    """Tests for admin panel endpoints"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        return response.json()["token"]
    
    def test_admin_get_all_payments(self, admin_token):
        """Test admin can get all payments"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/payments", headers=headers)
        
        assert response.status_code == 200
        payments = response.json()
        assert isinstance(payments, list)
        print(f"✓ Admin retrieved {len(payments)} payments")
    
    def test_admin_get_all_users(self, admin_token):
        """Test admin can get all users"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/users", headers=headers)
        
        assert response.status_code == 200
        users = response.json()
        assert isinstance(users, list)
        
        # Verify password is not returned
        for user in users:
            assert "password" not in user
        
        print(f"✓ Admin retrieved {len(users)} users (passwords excluded)")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
