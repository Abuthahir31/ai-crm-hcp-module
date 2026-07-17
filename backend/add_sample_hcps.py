import requests
import json
import time

# Wait a moment for server to start
time.sleep(2)

# Sample HCPs to add
sample_hcps = [
    {
        "first_name": "John",
        "last_name": "Smith",
        "email": "john.smith@hospital.com",
        "phone": "555-0101",
        "specialty": "Cardiology",
        "hospital": "General Hospital",
        "address": "123 Main St, Boston, MA"
    },
    {
        "first_name": "Sarah",
        "last_name": "Johnson",
        "email": "sarah.j@clinic.com",
        "phone": "555-0102",
        "specialty": "Pediatrics",
        "hospital": "Children's Hospital",
        "address": "456 Oak Ave, New York, NY"
    },
    {
        "first_name": "Michael",
        "last_name": "Chen",
        "email": "m.chen@medical.org",
        "phone": "555-0103",
        "specialty": "Neurology",
        "hospital": "University Medical Center",
        "address": "789 Pine St, San Francisco, CA"
    }
]

print("✅ Adding sample HCPs...")

for hcp in sample_hcps:
    try:
        response = requests.post(
            "http://localhost:8000/api/interactions/hcps",
            json=hcp,
            headers={"Content-Type": "application/json"}
        )
        if response.status_code == 200:
            print(f"✅ Added: {hcp['first_name']} {hcp['last_name']}")
        else:
            print(f"❌ Failed to add {hcp['first_name']}: {response.text}")
    except Exception as e:
        print(f"❌ Error adding {hcp['first_name']}: {e}")

print("\n✅ Sample HCPs added successfully!")
print("Refresh your browser to see them in the dropdown.")