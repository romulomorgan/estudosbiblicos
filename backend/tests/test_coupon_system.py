"""
Test suite for the Coupon Discount System
Tests: Admin CRUD operations for coupons, coupon validation, discount calculation on payments
"""

import pytest
import requests
import os
from datetime import datetime, timedelta
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Admin credentials
ADMIN_EMAIL = "emgec.contato@gmail.com"
ADMIN_PASSWORD = "admin123"

# Study ID with price R$9.90 (Os Salmos)
PAID_STUDY_ID = "17cfdbed-f6bb-4675-843c-229886d732d4"
PAID_STUDY_PRICE = 9.90


@pytest.fixture(scope="module")
def admin_token():
    """Get admin authentication token"""
    response = requests.post(
        f"{BASE_URL}/api/auth/login",
        json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
    )
    assert response.status_code == 200, f"Admin login failed: {response.text}"
    return response.json()["token"]


@pytest.fixture(scope="module")
def test_user():
    """Create a test user and return credentials"""
    unique_id = uuid.uuid4().hex[:8]
    email = f"TEST_couponuser_{unique_id}@test.com"
    password = "testpass123"
    name = "Test Coupon User"
    
    response = requests.post(
        f"{BASE_URL}/api/auth/register",
        json={"email": email, "password": password, "name": name}
    )
    
    if response.status_code == 200:
        data = response.json()
        return {
            "token": data["token"],
            "user_id": data["user"]["id"],
            "email": email,
            "password": password
        }
    elif response.status_code == 400:
        # User exists, try login
        login_response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": email, "password": password}
        )
        if login_response.status_code == 200:
            data = login_response.json()
            return {
                "token": data["token"],
                "user_id": data["user"]["id"],
                "email": email,
                "password": password
            }
    
    pytest.skip("Could not create or login test user")


class TestAdminCouponCRUD:
    """Test Admin CRUD operations for coupons"""
    
    def test_get_all_coupons(self, admin_token):
        """Test getting all coupons list"""
        response = requests.get(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        coupons = response.json()
        assert isinstance(coupons, list)
        print(f"Found {len(coupons)} existing coupons")
    
    def test_create_percentage_coupon(self, admin_token):
        """Test creating a percentage discount coupon"""
        unique_code = f"TEST_PCT_{uuid.uuid4().hex[:6]}".upper()
        
        response = requests.post(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "code": unique_code,
                "discount_type": "percentage",
                "discount_value": 15.0,
                "max_uses": 50,
                "max_uses_per_user": 2,
                "is_active": True,
                "description": "Test percentage coupon"
            }
        )
        
        assert response.status_code == 200, f"Create percentage coupon failed: {response.text}"
        coupon = response.json()
        
        # Data assertions
        assert coupon["code"] == unique_code
        assert coupon["discount_type"] == "percentage"
        assert coupon["discount_value"] == 15.0
        assert coupon["max_uses"] == 50
        assert coupon["max_uses_per_user"] == 2
        assert coupon["is_active"] == True
        assert coupon["times_used"] == 0
        assert "id" in coupon
        
        print(f"Created percentage coupon: {unique_code}")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/admin/coupons/{coupon['id']}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
    
    def test_create_fixed_discount_coupon(self, admin_token):
        """Test creating a fixed value discount coupon"""
        unique_code = f"TEST_FIX_{uuid.uuid4().hex[:6]}".upper()
        
        response = requests.post(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "code": unique_code,
                "discount_type": "fixed",
                "discount_value": 5.00,
                "is_active": True,
                "description": "Test fixed value coupon - R$5.00 off"
            }
        )
        
        assert response.status_code == 200, f"Create fixed coupon failed: {response.text}"
        coupon = response.json()
        
        # Data assertions
        assert coupon["code"] == unique_code
        assert coupon["discount_type"] == "fixed"
        assert coupon["discount_value"] == 5.0
        assert coupon["is_active"] == True
        assert "id" in coupon
        
        print(f"Created fixed discount coupon: {unique_code}")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/admin/coupons/{coupon['id']}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
    
    def test_create_coupon_with_expiry_date(self, admin_token):
        """Test creating a coupon with validity date"""
        unique_code = f"TEST_EXP_{uuid.uuid4().hex[:6]}".upper()
        valid_until = (datetime.now() + timedelta(days=30)).isoformat()
        
        response = requests.post(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "code": unique_code,
                "discount_type": "percentage",
                "discount_value": 10.0,
                "valid_until": valid_until,
                "is_active": True,
                "description": "Test coupon with expiry"
            }
        )
        
        assert response.status_code == 200, f"Create coupon with expiry failed: {response.text}"
        coupon = response.json()
        
        assert coupon["code"] == unique_code
        assert coupon["valid_until"] is not None
        
        print(f"Created coupon with expiry: {unique_code}")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/admin/coupons/{coupon['id']}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
    
    def test_update_coupon(self, admin_token):
        """Test updating an existing coupon"""
        # First create a coupon
        unique_code = f"TEST_UPD_{uuid.uuid4().hex[:6]}".upper()
        
        create_response = requests.post(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "code": unique_code,
                "discount_type": "percentage",
                "discount_value": 10.0,
                "is_active": True,
                "description": "Original description"
            }
        )
        
        assert create_response.status_code == 200
        coupon_id = create_response.json()["id"]
        
        # Update the coupon
        update_response = requests.put(
            f"{BASE_URL}/api/admin/coupons/{coupon_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "discount_value": 25.0,
                "description": "Updated description"
            }
        )
        
        assert update_response.status_code == 200
        updated = update_response.json()
        
        # Verify update
        assert updated["discount_value"] == 25.0
        assert updated["description"] == "Updated description"
        
        # Verify by GET
        get_response = requests.get(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        coupons = get_response.json()
        found = next((c for c in coupons if c["id"] == coupon_id), None)
        assert found is not None
        assert found["discount_value"] == 25.0
        
        print(f"Updated coupon {unique_code}: 10% -> 25%")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/admin/coupons/{coupon_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
    
    def test_toggle_coupon_active(self, admin_token):
        """Test deactivating and reactivating a coupon"""
        # Create a coupon
        unique_code = f"TEST_TOG_{uuid.uuid4().hex[:6]}".upper()
        
        create_response = requests.post(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "code": unique_code,
                "discount_type": "percentage",
                "discount_value": 10.0,
                "is_active": True
            }
        )
        
        assert create_response.status_code == 200
        coupon_id = create_response.json()["id"]
        
        # Deactivate
        deactivate_response = requests.put(
            f"{BASE_URL}/api/admin/coupons/{coupon_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"is_active": False}
        )
        
        assert deactivate_response.status_code == 200
        assert deactivate_response.json()["is_active"] == False
        
        # Reactivate
        reactivate_response = requests.put(
            f"{BASE_URL}/api/admin/coupons/{coupon_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"is_active": True}
        )
        
        assert reactivate_response.status_code == 200
        assert reactivate_response.json()["is_active"] == True
        
        print(f"Toggled coupon {unique_code} active status successfully")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/admin/coupons/{coupon_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
    
    def test_delete_coupon(self, admin_token):
        """Test deleting a coupon"""
        # Create a coupon
        unique_code = f"TEST_DEL_{uuid.uuid4().hex[:6]}".upper()
        
        create_response = requests.post(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "code": unique_code,
                "discount_type": "percentage",
                "discount_value": 10.0,
                "is_active": True
            }
        )
        
        assert create_response.status_code == 200
        coupon_id = create_response.json()["id"]
        
        # Delete
        delete_response = requests.delete(
            f"{BASE_URL}/api/admin/coupons/{coupon_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert delete_response.status_code == 200
        
        # Verify deleted - should not be in list
        get_response = requests.get(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        coupons = get_response.json()
        found = next((c for c in coupons if c["id"] == coupon_id), None)
        assert found is None
        
        print(f"Successfully deleted coupon {unique_code}")
    
    def test_duplicate_code_error(self, admin_token):
        """Test that duplicate coupon codes are rejected"""
        unique_code = f"TEST_DUP_{uuid.uuid4().hex[:6]}".upper()
        
        # Create first coupon
        first_response = requests.post(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "code": unique_code,
                "discount_type": "percentage",
                "discount_value": 10.0,
                "is_active": True
            }
        )
        
        assert first_response.status_code == 200
        coupon_id = first_response.json()["id"]
        
        # Try to create duplicate
        duplicate_response = requests.post(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "code": unique_code,
                "discount_type": "percentage",
                "discount_value": 20.0,
                "is_active": True
            }
        )
        
        assert duplicate_response.status_code == 400
        assert "já existe" in duplicate_response.json()["detail"].lower() or "exists" in duplicate_response.json()["detail"].lower()
        
        print(f"Duplicate code {unique_code} correctly rejected")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/admin/coupons/{coupon_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )


class TestCouponValidation:
    """Test coupon validation and apply endpoint"""
    
    def test_apply_valid_percentage_coupon(self, admin_token, test_user):
        """Test applying a valid percentage coupon"""
        # Create a coupon
        unique_code = f"TEST_APPLY_{uuid.uuid4().hex[:6]}".upper()
        
        create_response = requests.post(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "code": unique_code,
                "discount_type": "percentage",
                "discount_value": 20.0,
                "is_active": True
            }
        )
        
        assert create_response.status_code == 200
        coupon_id = create_response.json()["id"]
        
        # Apply coupon with test user
        apply_response = requests.post(
            f"{BASE_URL}/api/coupons/apply",
            headers={"Authorization": f"Bearer {test_user['token']}"},
            json={
                "code": unique_code,
                "study_id": PAID_STUDY_ID
            }
        )
        
        assert apply_response.status_code == 200, f"Apply coupon failed: {apply_response.text}"
        result = apply_response.json()
        
        # Validate discount calculation (20% of R$9.90 = R$1.98)
        assert result["valid"] == True
        assert result["code"] == unique_code
        assert result["discount_type"] == "percentage"
        assert result["discount_value"] == 20.0
        assert result["original_price"] == PAID_STUDY_PRICE
        expected_discount = round(PAID_STUDY_PRICE * 0.20, 2)
        assert result["discount_amount"] == expected_discount
        assert result["final_price"] == round(PAID_STUDY_PRICE - expected_discount, 2)
        
        print(f"Applied percentage coupon: {PAID_STUDY_PRICE} - {expected_discount} = {result['final_price']}")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/admin/coupons/{coupon_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
    
    def test_apply_valid_fixed_coupon(self, admin_token, test_user):
        """Test applying a valid fixed value coupon"""
        # Create a coupon
        unique_code = f"TEST_FIXAP_{uuid.uuid4().hex[:6]}".upper()
        
        create_response = requests.post(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "code": unique_code,
                "discount_type": "fixed",
                "discount_value": 3.00,
                "is_active": True
            }
        )
        
        assert create_response.status_code == 200
        coupon_id = create_response.json()["id"]
        
        # Apply coupon with test user
        apply_response = requests.post(
            f"{BASE_URL}/api/coupons/apply",
            headers={"Authorization": f"Bearer {test_user['token']}"},
            json={
                "code": unique_code,
                "study_id": PAID_STUDY_ID
            }
        )
        
        assert apply_response.status_code == 200
        result = apply_response.json()
        
        # Validate discount calculation (R$3.00 fixed off R$9.90 = R$6.90)
        assert result["valid"] == True
        assert result["discount_type"] == "fixed"
        assert result["discount_amount"] == 3.00
        assert result["final_price"] == round(PAID_STUDY_PRICE - 3.00, 2)
        
        print(f"Applied fixed coupon: {PAID_STUDY_PRICE} - 3.00 = {result['final_price']}")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/admin/coupons/{coupon_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
    
    def test_apply_nonexistent_coupon(self, test_user):
        """Test applying a coupon that doesn't exist"""
        apply_response = requests.post(
            f"{BASE_URL}/api/coupons/apply",
            headers={"Authorization": f"Bearer {test_user['token']}"},
            json={
                "code": "NONEXISTENT123",
                "study_id": PAID_STUDY_ID
            }
        )
        
        assert apply_response.status_code == 404
        assert "não encontrado" in apply_response.json()["detail"].lower() or "not found" in apply_response.json()["detail"].lower()
        print("Nonexistent coupon correctly rejected with 404")
    
    def test_apply_inactive_coupon(self, admin_token, test_user):
        """Test applying an inactive coupon"""
        # Create an inactive coupon
        unique_code = f"TEST_INACT_{uuid.uuid4().hex[:6]}".upper()
        
        create_response = requests.post(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "code": unique_code,
                "discount_type": "percentage",
                "discount_value": 10.0,
                "is_active": False
            }
        )
        
        assert create_response.status_code == 200
        coupon_id = create_response.json()["id"]
        
        # Try to apply
        apply_response = requests.post(
            f"{BASE_URL}/api/coupons/apply",
            headers={"Authorization": f"Bearer {test_user['token']}"},
            json={
                "code": unique_code,
                "study_id": PAID_STUDY_ID
            }
        )
        
        assert apply_response.status_code == 400
        assert "ativo" in apply_response.json()["detail"].lower() or "active" in apply_response.json()["detail"].lower()
        print("Inactive coupon correctly rejected")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/admin/coupons/{coupon_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
    
    def test_apply_expired_coupon(self, admin_token, test_user):
        """Test applying an expired coupon"""
        # Create an expired coupon
        unique_code = f"TEST_EXPIR_{uuid.uuid4().hex[:6]}".upper()
        expired_date = (datetime.now() - timedelta(days=1)).isoformat()
        
        create_response = requests.post(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "code": unique_code,
                "discount_type": "percentage",
                "discount_value": 10.0,
                "valid_until": expired_date,
                "is_active": True
            }
        )
        
        assert create_response.status_code == 200
        coupon_id = create_response.json()["id"]
        
        # Try to apply
        apply_response = requests.post(
            f"{BASE_URL}/api/coupons/apply",
            headers={"Authorization": f"Bearer {test_user['token']}"},
            json={
                "code": unique_code,
                "study_id": PAID_STUDY_ID
            }
        )
        
        assert apply_response.status_code == 400
        assert "expir" in apply_response.json()["detail"].lower()
        print("Expired coupon correctly rejected")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/admin/coupons/{coupon_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
    
    def test_apply_coupon_on_free_study(self, admin_token, test_user):
        """Test applying coupon on a free study (should fail)"""
        # Create a coupon
        unique_code = f"TEST_FREE_{uuid.uuid4().hex[:6]}".upper()
        free_study_id = "0feef6c1-330a-4365-82da-dc95d928dce7"  # Free study
        
        create_response = requests.post(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "code": unique_code,
                "discount_type": "percentage",
                "discount_value": 10.0,
                "is_active": True
            }
        )
        
        assert create_response.status_code == 200
        coupon_id = create_response.json()["id"]
        
        # Try to apply on free study
        apply_response = requests.post(
            f"{BASE_URL}/api/coupons/apply",
            headers={"Authorization": f"Bearer {test_user['token']}"},
            json={
                "code": unique_code,
                "study_id": free_study_id
            }
        )
        
        assert apply_response.status_code == 400
        assert "gratuit" in apply_response.json()["detail"].lower() or "free" in apply_response.json()["detail"].lower()
        print("Coupon on free study correctly rejected")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/admin/coupons/{coupon_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )


class TestCouponPaymentIntegration:
    """Test coupon integration with payment flow"""
    
    def test_payment_with_percentage_coupon(self, admin_token, test_user):
        """Test creating payment with percentage coupon applied"""
        # Create a coupon
        unique_code = f"TEST_PAYP_{uuid.uuid4().hex[:6]}".upper()
        
        create_response = requests.post(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "code": unique_code,
                "discount_type": "percentage",
                "discount_value": 25.0,
                "is_active": True
            }
        )
        
        assert create_response.status_code == 200
        coupon = create_response.json()
        coupon_id = coupon["id"]
        
        # Apply coupon first to get coupon_id
        apply_response = requests.post(
            f"{BASE_URL}/api/coupons/apply",
            headers={"Authorization": f"Bearer {test_user['token']}"},
            json={
                "code": unique_code,
                "study_id": PAID_STUDY_ID
            }
        )
        
        assert apply_response.status_code == 200
        apply_result = apply_response.json()
        
        # Create payment with coupon
        payment_response = requests.post(
            f"{BASE_URL}/api/payments",
            headers={"Authorization": f"Bearer {test_user['token']}"},
            json={
                "study_id": PAID_STUDY_ID,
                "coupon_id": apply_result["coupon_id"]
            }
        )
        
        assert payment_response.status_code == 200, f"Payment creation failed: {payment_response.text}"
        payment = payment_response.json()
        
        # Validate payment has discount applied
        expected_discount = round(PAID_STUDY_PRICE * 0.25, 2)
        expected_final = round(PAID_STUDY_PRICE - expected_discount, 2)
        
        assert payment["coupon_code"] == unique_code
        assert payment["original_amount"] == PAID_STUDY_PRICE
        # Allow for minor floating point differences
        assert abs(payment["discount_amount"] - expected_discount) < 0.02
        assert abs(payment["amount"] - expected_final) < 0.02
        
        print(f"Payment created with coupon: {PAID_STUDY_PRICE} - {expected_discount} = {expected_final}")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/admin/coupons/{coupon_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
    
    def test_payment_with_fixed_coupon(self, admin_token, test_user):
        """Test creating payment with fixed value coupon applied"""
        # Use a different study (O Sermão do Monte - R$39.90)
        DIFFERENT_STUDY_ID = "9805d9fe-514c-4f55-b5ed-c1b0610d65f2"
        DIFFERENT_STUDY_PRICE = 39.90
        
        # Create a coupon with R$2.50 discount
        unique_code = f"TEST_PAYF_{uuid.uuid4().hex[:6]}".upper()
        
        create_response = requests.post(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "code": unique_code,
                "discount_type": "fixed",
                "discount_value": 5.00,
                "is_active": True
            }
        )
        
        assert create_response.status_code == 200
        coupon = create_response.json()
        coupon_id = coupon["id"]
        
        # Apply coupon first
        apply_response = requests.post(
            f"{BASE_URL}/api/coupons/apply",
            headers={"Authorization": f"Bearer {test_user['token']}"},
            json={
                "code": unique_code,
                "study_id": DIFFERENT_STUDY_ID
            }
        )
        
        assert apply_response.status_code == 200
        apply_result = apply_response.json()
        
        # Create payment with coupon
        payment_response = requests.post(
            f"{BASE_URL}/api/payments",
            headers={"Authorization": f"Bearer {test_user['token']}"},
            json={
                "study_id": DIFFERENT_STUDY_ID,
                "coupon_id": apply_result["coupon_id"]
            }
        )
        
        assert payment_response.status_code == 200
        payment = payment_response.json()
        
        # Validate payment has discount applied
        expected_final = round(DIFFERENT_STUDY_PRICE - 5.00, 2)
        
        assert payment["coupon_code"] == unique_code
        assert payment["discount_amount"] == 5.00
        assert abs(payment["amount"] - expected_final) < 0.02
        
        print(f"Payment created with fixed coupon: {DIFFERENT_STUDY_PRICE} - 5.00 = {expected_final}")
        
        # Cleanup
        requests.delete(
            f"{BASE_URL}/api/admin/coupons/{coupon_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
    
    def test_payment_without_coupon(self, test_user):
        """Test creating payment without coupon"""
        payment_response = requests.post(
            f"{BASE_URL}/api/payments",
            headers={"Authorization": f"Bearer {test_user['token']}"},
            json={
                "study_id": PAID_STUDY_ID
            }
        )
        
        # May return existing payment or create new one
        assert payment_response.status_code == 200
        payment = payment_response.json()
        
        # Either this is a new payment without discount or existing with/without
        assert payment["amount"] > 0
        print(f"Payment without coupon: amount = {payment['amount']}")


class TestExistingCoupon:
    """Test the existing NATAL20 coupon"""
    
    def test_natal20_coupon_exists(self, admin_token):
        """Verify NATAL20 coupon exists with correct configuration"""
        response = requests.get(
            f"{BASE_URL}/api/admin/coupons",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 200
        coupons = response.json()
        
        natal_coupon = next((c for c in coupons if c["code"] == "NATAL20"), None)
        assert natal_coupon is not None, "NATAL20 coupon not found"
        
        assert natal_coupon["discount_type"] == "percentage"
        assert natal_coupon["discount_value"] == 20.0
        assert natal_coupon["is_active"] == True
        
        print(f"NATAL20 coupon found: 20% discount, max_uses={natal_coupon.get('max_uses')}, times_used={natal_coupon.get('times_used')}")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
