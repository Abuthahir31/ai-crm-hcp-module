import requests
import json

def test_save():
    """Test saving an interaction with proper enum conversion"""
    
    # First, get an HCP
    response = requests.get("http://localhost:8000/api/interactions/hcps")
    hcps = response.json()
    
    if not hcps:
        print("❌ No HCPs found. Please run the SQL script first.")
        return
    
    hcp_id = hcps[0]['id']
    print(f"✅ Using HCP ID: {hcp_id}")
    
    # Test with lowercase type (should be converted to uppercase)
    interaction_data = {
        "hcp_id": hcp_id,
        "interaction_type": "meeting",  # Lowercase - will be converted
        "notes": "Test interaction from script with lowercase meeting",
        "sentiment_score": 0.8,
        "key_topics": ["Test topic 1", "Test topic 2"],
        "action_items": ["Action 1", "Action 2"],
        "follow_up_date": "2025-05-01"
    }
    
    response = requests.post(
        "http://localhost:8000/api/interactions/",
        json=interaction_data,
        headers={"Content-Type": "application/json"}
    )
    
    print(f"Status: {response.status_code}")
    if response.status_code == 200:
        print("✅ Interaction saved successfully!")
        print(json.dumps(response.json(), indent=2))
    else:
        print(f"❌ Error: {response.text}")

if __name__ == "__main__":
    test_save()