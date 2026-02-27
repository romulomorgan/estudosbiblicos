import requests
import sys
import json
from datetime import datetime
import base64
import os

class BiblicalStudyAPITester:
    def __init__(self, base_url="https://biblia-interativa-7.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.admin_token = None
        self.user_id = None
        self.admin_id = None
        self.study_id = None
        self.free_study_id = None
        self.payment_id = None
        self.note_id = None
        self.tests_run = 0
        self.tests_passed = 0

    def log(self, message):
        """Log test messages with timestamp"""
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {message}")

    def run_test(self, name, method, endpoint, expected_status=200, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        self.log(f"Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ {name} - Status: {response.status_code}")
                try:
                    return success, response.json() if response.content else {}
                except:
                    return success, {}
            else:
                self.log(f"❌ {name} - Expected {expected_status}, got {response.status_code}")
                self.log(f"   Response: {response.text[:200]}...")
                return False, {}

        except Exception as e:
            self.log(f"❌ {name} - Error: {str(e)}")
            return False, {}

    def test_admin_initialization(self):
        """Test admin initialization"""
        self.log("\n🔧 ADMIN INITIALIZATION")
        success, response = self.run_test(
            "Initialize Admin",
            "POST",
            "init-admin",
            400  # Expecting 400 if admin already exists
        )
        return success

    def test_authentication_flow(self):
        """Test user registration and login"""
        self.log("\n🔐 AUTHENTICATION TESTS")
        
        # Test user registration
        test_email = f"test_user_{datetime.now().strftime('%H%M%S')}@teste.com"
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data={
                "email": test_email,
                "password": "TestPass123!",
                "name": "Test User"
            }
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            self.log(f"   User ID: {self.user_id}")

        # Test admin login
        success, response = self.run_test(
            "Admin Login", 
            "POST",
            "auth/login",
            200,
            data={
                "email": "admin@estudobiblico.com",
                "password": "admin123"
            }
        )
        
        if success and 'token' in response:
            self.admin_token = response['token']
            self.admin_id = response['user']['id']
            self.log(f"   Admin ID: {self.admin_id}")

        # Test user login
        success, response = self.run_test(
            "User Login",
            "POST", 
            "auth/login",
            200,
            data={
                "email": test_email,
                "password": "TestPass123!"
            }
        )

        # Test /auth/me endpoint
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        
        return success

    def test_studies_endpoints(self):
        """Test studies management"""
        self.log("\n📚 STUDIES TESTS")
        
        # Switch to admin token for creation
        original_token = self.token
        self.token = self.admin_token
        
        # Test seed studies (might already exist)
        success, response = self.run_test(
            "Seed Studies",
            "POST",
            "seed-studies",
            200
        )

        # Test get all studies
        self.token = original_token  # Switch back to user token
        success, response = self.run_test(
            "Get All Studies",
            "GET",
            "studies",
            200
        )
        
        if success and response:
            studies = response
            if studies:
                # Find free and paid studies
                free_studies = [s for s in studies if s.get('is_free', False)]
                paid_studies = [s for s in studies if not s.get('is_free', False)]
                
                if free_studies:
                    self.free_study_id = free_studies[0]['id']
                    self.log(f"   Found free study: {self.free_study_id}")
                
                if paid_studies:
                    self.study_id = paid_studies[0]['id']
                    self.log(f"   Found paid study: {self.study_id}")

        # Test get single study
        if self.free_study_id:
            success, response = self.run_test(
                "Get Single Study",
                "GET",
                f"studies/{self.free_study_id}",
                200
            )

        # Test study access check
        if self.free_study_id:
            success, response = self.run_test(
                "Check Study Access (Free)",
                "GET",
                f"studies/{self.free_study_id}/access",
                200
            )

        return success

    def test_admin_studies(self):
        """Test admin study management"""
        self.log("\n👨‍💼 ADMIN STUDIES TESTS")
        
        # Switch to admin token
        original_token = self.token
        self.token = self.admin_token
        
        # Test create study
        study_data = {
            "title": "Test Study Created by API",
            "description": "This is a test study created via API testing",
            "content": "# Test Content\n\nThis is test content for API testing.",
            "price": 19.90,
            "is_free": False,
            "order": 999
        }
        
        success, response = self.run_test(
            "Create Study",
            "POST",
            "admin/studies",
            200,
            data=study_data
        )
        
        created_study_id = None
        if success and 'id' in response:
            created_study_id = response['id']
            self.log(f"   Created study ID: {created_study_id}")

        # Test update study
        if created_study_id:
            update_data = {
                "title": "Updated Test Study",
                "price": 29.90
            }
            success, response = self.run_test(
                "Update Study",
                "PUT",
                f"admin/studies/{created_study_id}",
                200,
                data=update_data
            )

        # Test delete study (cleanup)
        if created_study_id:
            success, response = self.run_test(
                "Delete Study",
                "DELETE",
                f"admin/studies/{created_study_id}",
                200
            )

        # Switch back to user token
        self.token = original_token
        return success

    def test_notes_system(self):
        """Test notes functionality"""
        self.log("\n📝 NOTES TESTS")
        
        if not self.free_study_id:
            self.log("⚠️  No free study available for notes testing")
            return False

        # Test create note
        note_data = {
            "study_id": self.free_study_id,
            "content": "This is a test note created via API testing."
        }
        
        success, response = self.run_test(
            "Create Note",
            "POST",
            "notes",
            200,
            data=note_data
        )
        
        if success and 'id' in response:
            self.note_id = response['id']
            self.log(f"   Created note ID: {self.note_id}")

        # Test get all user notes
        success, response = self.run_test(
            "Get All User Notes",
            "GET",
            "notes",
            200
        )

        # Test get study-specific notes
        success, response = self.run_test(
            "Get Study Notes",
            "GET",
            f"notes/study/{self.free_study_id}",
            200
        )

        # Test update note
        if self.note_id:
            update_data = {
                "content": "Updated test note content"
            }
            success, response = self.run_test(
                "Update Note",
                "PUT",
                f"notes/{self.note_id}",
                200,
                data=update_data
            )

        # Test delete note (cleanup)
        if self.note_id:
            success, response = self.run_test(
                "Delete Note",
                "DELETE",
                f"notes/{self.note_id}",
                200
            )

        return success

    def test_payment_system(self):
        """Test payment functionality"""
        self.log("\n💳 PAYMENT TESTS")
        
        if not self.study_id:
            self.log("⚠️  No paid study available for payment testing")
            return False

        # Test create payment
        payment_data = {
            "study_id": self.study_id
        }
        
        success, response = self.run_test(
            "Create Payment",
            "POST",
            "payments",
            200,
            data=payment_data
        )
        
        if success and 'id' in response:
            self.payment_id = response['id']
            self.log(f"   Created payment ID: {self.payment_id}")
            self.log(f"   PIX code length: {len(response.get('pix_code', ''))}")

        # Test get user payments
        success, response = self.run_test(
            "Get User Payments",
            "GET",
            "payments",
            200
        )

        # Test receipt upload (simulated - without actual file)
        # Note: This will fail as expected since we're not sending a real file
        if self.payment_id:
            self.run_test(
                "Upload Receipt (Expected to fail - no file)",
                "POST",
                f"payments/{self.payment_id}/upload-receipt",
                422  # Expected failure
            )

        return success

    def test_admin_payments(self):
        """Test admin payment management"""
        self.log("\n💼 ADMIN PAYMENT TESTS")
        
        # Switch to admin token
        original_token = self.token
        self.token = self.admin_token

        # Test get all payments
        success, response = self.run_test(
            "Get All Payments (Admin)",
            "GET",
            "admin/payments",
            200
        )

        # Test approve/reject payment
        if self.payment_id:
            success, response = self.run_test(
                "Approve Payment",
                "POST",
                f"admin/payments/{self.payment_id}/approve",
                200
            )

        # Switch back to user token
        self.token = original_token
        return success

    def test_admin_users(self):
        """Test admin user management"""
        self.log("\n👥 ADMIN USER TESTS")
        
        # Switch to admin token
        original_token = self.token
        self.token = self.admin_token

        # Test get all users
        success, response = self.run_test(
            "Get All Users",
            "GET",
            "admin/users",
            200
        )

        # Switch back to user token
        self.token = original_token
        return success

    def run_all_tests(self):
        """Run complete test suite"""
        self.log("🚀 Starting Biblical Study Platform API Tests")
        self.log(f"🌐 Testing against: {self.base_url}")
        
        test_results = {
            "admin_init": self.test_admin_initialization(),
            "authentication": self.test_authentication_flow(),
            "studies": self.test_studies_endpoints(),
            "admin_studies": self.test_admin_studies(),
            "notes": self.test_notes_system(),
            "payments": self.test_payment_system(),
            "admin_payments": self.test_admin_payments(),
            "admin_users": self.test_admin_users()
        }

        self.log(f"\n📊 TEST SUMMARY")
        self.log(f"Total Tests: {self.tests_run}")
        self.log(f"Passed: {self.tests_passed}")
        self.log(f"Failed: {self.tests_run - self.tests_passed}")
        self.log(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")

        # Show results by category
        self.log("\n📋 Results by Category:")
        for category, result in test_results.items():
            status = "✅ PASS" if result else "❌ FAIL"
            self.log(f"  {category}: {status}")

        return self.tests_passed == self.tests_run

def main():
    tester = BiblicalStudyAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())