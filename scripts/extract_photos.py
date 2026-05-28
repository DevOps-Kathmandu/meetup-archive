import json

with open("data/events.json", "r", encoding="utf-8") as f:
    events = json.load(f)

print(f"Inspecting photo fields for {len(events)} events:")
has_photo = 0
for i, e in enumerate(events):
    photo = e.get('featuredEventPhoto')
    title = e.get('title')
    print(f"{i+1:2d}. {title[:40]:<40} | Photo keys: {list(photo.keys()) if photo else 'None'}")
    if photo:
        has_photo += 1
        # Print URL
        url = photo.get('highResUrl') or photo.get('baseUrl')
        print(f"    URL: {url}")
print(f"\nTotal events with photo: {has_photo} / {len(events)}")
