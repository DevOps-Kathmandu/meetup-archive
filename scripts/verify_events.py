import json

with open("data/events.json", "r", encoding="utf-8") as f:
    events = json.load(f)

print(f"Total events loaded: {len(events)}")

# Sort by dateTime descending
events.sort(key=lambda x: x.get('dateTime', ''), reverse=True)

print("\n--- Event List ---")
for i, event in enumerate(events):
    title = event.get('title')
    dt = event.get('dateTime')
    venue = event.get('venue')
    venue_name = venue.get('name') if venue else "No Venue"
    going = event.get('going', {}).get('totalCount') if event.get('going') else 0
    print(f"{i+1:2d}. [{dt}] {title} | Venue: {venue_name} | Going: {going}")
