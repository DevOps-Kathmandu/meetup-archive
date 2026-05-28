import urllib.request
import json
import os
from datetime import datetime
import time

url = "https://www.meetup.com/gql2"
headers = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Content-Type": "application/json",
}

sha_hash = "9463f7c9ab5b08db3f2172223c806fb48993508781cd939184d9151c75214e3a"
group_slug = "devops-kathmandu"

all_events = []
has_next = True
cursor = None
before_dt = datetime.now().strftime("%Y-%m-%dT%H:%M:%S.000Z")

print(f"Starting crawl for {group_slug} past events...")

while has_next:
    variables = {
        "urlname": group_slug,
        "beforeDateTime": before_dt,
    }
    if cursor:
        variables["after"] = cursor
        
    payload = {
        "operationName": "getPastGroupEvents",
        "variables": variables,
        "extensions": {
            "persistedQuery": {
                "version": 1,
                "sha256Hash": sha_hash
            }
        }
    }
    
    print(f"Fetching page with cursor: {cursor}...")
    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode('utf-8'),
            headers=headers,
            method="POST"
        )
        with urllib.request.urlopen(req, timeout=15) as response:
            body = response.read().decode('utf-8')
            data = json.loads(body)
            
            group_data = data.get('data', {}).get('groupByUrlname', {})
            if not group_data:
                print("Error: No group data found in response.")
                break
                
            events_conn = group_data.get('events', {})
            edges = events_conn.get('edges', [])
            
            print(f"Fetched {len(edges)} events.")
            for edge in edges:
                node = edge.get('node')
                if node:
                    all_events.append(node)
                    
            page_info = events_conn.get('pageInfo', {})
            has_next = page_info.get('hasNextPage', False)
            cursor = page_info.get('endCursor', None)
            
            # Wait a brief moment to be polite
            time.sleep(1)
            
    except Exception as e:
        print(f"Error fetching page: {e}")
        break

print(f"Finished crawling. Total events fetched: {len(all_events)}")

# Write events to data/events.json
os.makedirs("data", exist_ok=True)
with open("data/events.json", "w", encoding="utf-8") as f:
    json.dump(all_events, f, indent=2)
print("Saved all events to data/events.json")
