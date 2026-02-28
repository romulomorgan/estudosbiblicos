"""
Complete E2E Backend Tests for Bible Study Platform
Tests: Registration, Library, Study Access, Notes, Payments, Admin Approval
"""
import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "emgec.contato@gmail.com"
ADMIN_PASSWORD = "admin123"
TEST_USER_EMAIL = f"test_{uuid.uuid4().hex[:8]}@teste.com"
TEST_USER_PASSWORD = "senha123"
TEST_USER_NAME = "Novo Usuario Teste"


class TestUserRegistration:
    """Test 1: User Registration Flow"""
    
    def test_register_new_user(self):
        """Register a new user and verify response"""
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": TEST_USER_EMAIL,
            "password": TEST_USER_PASSWORD,
            "name": TEST_USER_NAME
        })
        print(f"Registration response status: {response.status_code}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "token" in data, "Token not returned"
        assert "user" in data, "User data not returned"
        assert data["user"]["email"] == TEST_USER_EMAIL
        assert data["user"]["name"] == TEST_USER_NAME
        assert data["user"]["is_admin"] == False
        print(f"✓ User registered successfully: {TEST_USER_EMAIL}")
        
        # Store token for later tests
        pytest.test_user_token = data["token"]
        pytest.test_user_id = data["user"]["id"]
    
    def test_duplicate_registration_fails(self):
        """Verify duplicate email registration fails"""
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": TEST_USER_EMAIL,
            "password": TEST_USER_PASSWORD,
            "name": TEST_USER_NAME
        })
        
        assert response.status_code == 400, f"Expected 400 for duplicate, got {response.status_code}"
        assert "já cadastrado" in response.json().get("detail", "").lower()
        print("✓ Duplicate registration correctly rejected")


class TestLibrary:
    """Test 2: Library displays studies with badges"""
    
    def test_get_all_studies(self):
        """Get studies list and verify structure"""
        response = requests.get(f"{BASE_URL}/api/studies")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        studies = response.json()
        assert isinstance(studies, list), "Expected list of studies"
        assert len(studies) > 0, "No studies found"
        
        # Store studies for later tests
        pytest.all_studies = studies
        pytest.free_studies = [s for s in studies if s.get("is_free", False)]
        pytest.paid_studies = [s for s in studies if not s.get("is_free", False)]
        
        print(f"✓ Found {len(studies)} studies: {len(pytest.free_studies)} free, {len(pytest.paid_studies)} paid")
    
    def test_studies_have_required_fields(self):
        """Verify studies have all required fields"""
        response = requests.get(f"{BASE_URL}/api/studies")
        studies = response.json()
        
        required_fields = ["id", "title", "description", "price", "is_free"]
        
        for study in studies:
            for field in required_fields:
                assert field in study, f"Missing field {field} in study {study.get('title', 'unknown')}"
        
        print("✓ All studies have required fields")
    
    def test_free_studies_identified(self):
        """Verify free studies have is_free=True and price=0"""
        response = requests.get(f"{BASE_URL}/api/studies")
        studies = response.json()
        
        free_studies = [s for s in studies if s.get("is_free", False)]
        
        for study in free_studies:
            assert study["price"] == 0, f"Free study {study['title']} should have price 0"
        
        print(f"✓ Verified {len(free_studies)} free studies")
    
    def test_paid_studies_have_price(self):
        """Verify paid studies have price > 0"""
        response = requests.get(f"{BASE_URL}/api/studies")
        studies = response.json()
        
        paid_studies = [s for s in studies if not s.get("is_free", False)]
        
        for study in paid_studies:
            assert study["price"] > 0, f"Paid study {study['title']} should have price > 0"
        
        print(f"✓ Verified {len(paid_studies)} paid studies have prices")


class TestFreeStudyAccess:
    """Test 3 & 4: Free study access and content"""
    
    def test_free_study_accessible(self):
        """Free study should be accessible without purchase"""
        response = requests.get(f"{BASE_URL}/api/studies")
        studies = response.json()
        
        free_studies = [s for s in studies if s.get("is_free", False)]
        assert len(free_studies) > 0, "No free studies found"
        
        free_study = free_studies[0]
        pytest.free_study_id = free_study["id"]
        
        # Get study details
        detail_response = requests.get(f"{BASE_URL}/api/studies/{free_study['id']}")
        assert detail_response.status_code == 200
        
        study_data = detail_response.json()
        assert study_data.get("content"), "Free study should have content"
        print(f"✓ Free study '{study_data['title']}' accessible with full content")
    
    def test_free_study_access_check_as_user(self):
        """Check access endpoint returns has_access=True for free study"""
        if not hasattr(pytest, 'test_user_token') or not hasattr(pytest, 'free_study_id'):
            pytest.skip("No test user token or free study ID")
        
        headers = {"Authorization": f"Bearer {pytest.test_user_token}"}
        response = requests.get(
            f"{BASE_URL}/api/studies/{pytest.free_study_id}/access",
            headers=headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("has_access") == True, "Free study should have has_access=True"
        assert data.get("is_free") == True, "Free study should show is_free=True"
        print("✓ Free study access check returns has_access=True")


class TestNotes:
    """Test 4: Notes creation and saving"""
    
    def test_create_note_on_study(self):
        """Create a note on a study"""
        if not hasattr(pytest, 'test_user_token') or not hasattr(pytest, 'free_study_id'):
            pytest.skip("No test user token or free study ID")
        
        headers = {"Authorization": f"Bearer {pytest.test_user_token}"}
        note_content = f"Test note created at {datetime.now().isoformat()}"
        
        response = requests.post(
            f"{BASE_URL}/api/notes",
            json={
                "study_id": pytest.free_study_id,
                "content": note_content
            },
            headers=headers
        )
        
        assert response.status_code == 200, f"Failed to create note: {response.text}"
        
        data = response.json()
        assert data.get("content") == note_content
        assert data.get("study_id") == pytest.free_study_id
        pytest.test_note_id = data["id"]
        print(f"✓ Note created successfully: {data['id']}")
    
    def test_get_study_notes(self):
        """Verify note appears in study notes"""
        if not hasattr(pytest, 'test_user_token') or not hasattr(pytest, 'free_study_id'):
            pytest.skip("No test user token or free study ID")
        
        headers = {"Authorization": f"Bearer {pytest.test_user_token}"}
        response = requests.get(
            f"{BASE_URL}/api/notes/study/{pytest.free_study_id}",
            headers=headers
        )
        
        assert response.status_code == 200
        notes = response.json()
        assert isinstance(notes, list)
        assert len(notes) > 0, "No notes found for study"
        print(f"✓ Retrieved {len(notes)} notes for study")
    
    def test_delete_note(self):
        """Delete the created note"""
        if not hasattr(pytest, 'test_user_token') or not hasattr(pytest, 'test_note_id'):
            pytest.skip("No test user token or note ID")
        
        headers = {"Authorization": f"Bearer {pytest.test_user_token}"}
        response = requests.delete(
            f"{BASE_URL}/api/notes/{pytest.test_note_id}",
            headers=headers
        )
        
        assert response.status_code == 200
        print("✓ Note deleted successfully")


class TestPaidStudyAccess:
    """Test 5: Paid study shows preview and buy button"""
    
    def test_paid_study_details(self):
        """Get paid study details"""
        response = requests.get(f"{BASE_URL}/api/studies")
        studies = response.json()
        
        paid_studies = [s for s in studies if not s.get("is_free", False)]
        assert len(paid_studies) > 0, "No paid studies found"
        
        paid_study = paid_studies[0]
        pytest.paid_study_id = paid_study["id"]
        pytest.paid_study_price = paid_study["price"]
        
        # Get study details
        detail_response = requests.get(f"{BASE_URL}/api/studies/{paid_study['id']}")
        assert detail_response.status_code == 200
        
        study_data = detail_response.json()
        assert study_data.get("price") > 0, "Paid study should have price > 0"
        print(f"✓ Paid study '{study_data['title']}' has price R${study_data['price']}")
    
    def test_paid_study_access_blocked(self):
        """Verify user doesn't have access to paid study"""
        if not hasattr(pytest, 'test_user_token') or not hasattr(pytest, 'paid_study_id'):
            pytest.skip("No test user token or paid study ID")
        
        headers = {"Authorization": f"Bearer {pytest.test_user_token}"}
        response = requests.get(
            f"{BASE_URL}/api/studies/{pytest.paid_study_id}/access",
            headers=headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("has_access") == False, "User should not have access to paid study"
        assert data.get("is_free") == False, "Should show is_free=False"
        print("✓ Paid study correctly shows has_access=False for new user")


class TestPaymentFlow:
    """Test 6 & 7: Payment creation and receipt upload"""
    
    def test_get_pix_info(self):
        """Get PIX payment info"""
        response = requests.get(f"{BASE_URL}/api/pix-info")
        
        assert response.status_code == 200
        data = response.json()
        # PIX info may or may not be configured
        print(f"✓ PIX info retrieved: configured={data.get('configured', False)}")
    
    def test_create_payment(self):
        """Create a payment for paid study"""
        if not hasattr(pytest, 'test_user_token') or not hasattr(pytest, 'paid_study_id'):
            pytest.skip("No test user token or paid study ID")
        
        headers = {"Authorization": f"Bearer {pytest.test_user_token}"}
        response = requests.post(
            f"{BASE_URL}/api/payments",
            json={"study_id": pytest.paid_study_id},
            headers=headers
        )
        
        assert response.status_code == 200, f"Failed to create payment: {response.text}"
        
        data = response.json()
        assert data.get("status") == "PENDENTE"
        assert data.get("study_id") == pytest.paid_study_id
        assert data.get("amount") > 0
        assert "pix_code" in data
        pytest.payment_id = data["id"]
        print(f"✓ Payment created: {data['id']} for R${data['amount']}")
    
    def test_upload_receipt(self):
        """Upload payment receipt"""
        if not hasattr(pytest, 'test_user_token') or not hasattr(pytest, 'payment_id'):
            pytest.skip("No test user token or payment ID")
        
        headers = {"Authorization": f"Bearer {pytest.test_user_token}"}
        
        # Create a simple test image (1x1 PNG)
        import base64
        simple_png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        image_data = base64.b64decode(simple_png)
        
        files = {
            'receipt': ('comprovante.png', image_data, 'image/png')
        }
        
        response = requests.post(
            f"{BASE_URL}/api/payments/{pytest.payment_id}/upload-receipt",
            files=files,
            headers=headers
        )
        
        assert response.status_code == 200, f"Failed to upload receipt: {response.text}"
        print("✓ Receipt uploaded successfully")
    
    def test_payment_status_updated(self):
        """Verify payment status changed to AGUARDANDO_LIBERACAO"""
        if not hasattr(pytest, 'test_user_token'):
            pytest.skip("No test user token")
        
        headers = {"Authorization": f"Bearer {pytest.test_user_token}"}
        response = requests.get(f"{BASE_URL}/api/payments", headers=headers)
        
        assert response.status_code == 200
        payments = response.json()
        
        if hasattr(pytest, 'payment_id'):
            payment = next((p for p in payments if p["id"] == pytest.payment_id), None)
            if payment:
                assert payment["status"] == "AGUARDANDO_LIBERACAO", f"Expected AGUARDANDO_LIBERACAO, got {payment['status']}"
                print(f"✓ Payment status correctly updated to {payment['status']}")


class TestAdminApproval:
    """Test 8 & 9: Admin sees pending payments and can approve"""
    
    @pytest.fixture(autouse=True)
    def admin_login(self):
        """Login as admin"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        if response.status_code != 200:
            pytest.skip(f"Admin login failed: {response.text}")
        
        pytest.admin_token = response.json()["token"]
        print(f"✓ Admin logged in: {ADMIN_EMAIL}")
    
    def test_admin_sees_pending_payments(self):
        """Admin can see pending payments"""
        if not hasattr(pytest, 'admin_token'):
            pytest.skip("No admin token")
        
        headers = {"Authorization": f"Bearer {pytest.admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/payments", headers=headers)
        
        assert response.status_code == 200
        payments = response.json()
        assert isinstance(payments, list)
        
        pending = [p for p in payments if p.get("status") in ["PENDENTE", "AGUARDANDO_LIBERACAO"]]
        print(f"✓ Admin sees {len(payments)} total payments, {len(pending)} pending")
    
    def test_admin_approve_payment(self):
        """Admin approves the test payment"""
        if not hasattr(pytest, 'admin_token') or not hasattr(pytest, 'payment_id'):
            pytest.skip("No admin token or payment ID")
        
        headers = {"Authorization": f"Bearer {pytest.admin_token}"}
        response = requests.post(
            f"{BASE_URL}/api/admin/payments/{pytest.payment_id}/approve",
            headers=headers
        )
        
        assert response.status_code == 200, f"Failed to approve: {response.text}"
        print("✓ Admin approved payment successfully")
    
    def test_user_has_access_after_approval(self):
        """Verify user now has access to the paid study"""
        if not hasattr(pytest, 'test_user_token') or not hasattr(pytest, 'paid_study_id'):
            pytest.skip("No test user token or paid study ID")
        
        headers = {"Authorization": f"Bearer {pytest.test_user_token}"}
        response = requests.get(
            f"{BASE_URL}/api/studies/{pytest.paid_study_id}/access",
            headers=headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data.get("has_access") == True, "User should now have access after approval"
        assert data.get("is_purchased") == True, "Study should be marked as purchased"
        print("✓ User now has access to paid study after admin approval")


class TestAdminStudiesManagement:
    """Test admin can manage studies"""
    
    def test_admin_get_all_studies(self):
        """Admin can see all studies"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        
        admin_token = response.json()["token"]
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        response = requests.get(f"{BASE_URL}/api/studies", headers=headers)
        
        assert response.status_code == 200
        studies = response.json()
        print(f"✓ Admin sees {len(studies)} studies")
    
    def test_admin_get_all_users(self):
        """Admin can see all users"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        
        admin_token = response.json()["token"]
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        response = requests.get(f"{BASE_URL}/api/admin/users", headers=headers)
        
        assert response.status_code == 200
        users = response.json()
        assert isinstance(users, list)
        print(f"✓ Admin sees {len(users)} users")


class TestCleanup:
    """Cleanup test data"""
    
    def test_cleanup_test_user(self):
        """Note: In production, you'd have an admin endpoint to delete test users"""
        print(f"✓ Test user created: {TEST_USER_EMAIL}")
        print("✓ Note: Manual cleanup may be needed for test data")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
