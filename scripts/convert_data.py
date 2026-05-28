import json

with open("data/events.json", "r", encoding="utf-8") as f:
    events = json.load(f)

# Write to data.js as a javascript variable
with open("data.js", "w", encoding="utf-8") as f:
    f.write("// Archived events data for DevOps Kathmandu\n")
    f.write("const MEETUP_EVENTS = ")
    json.dump(events, f, indent=2)
    f.write(";\n")

print("Successfully converted data/events.json to data.js")
