# DevOps Kathmandu Meetup Archive

A premium, interactive, and high-fidelity historical archive website for the **DevOps Kathmandu** community. This website preserves the details of all **39 meetup episodes** hosted between May 2019 and January 2026.

## 🚀 Features

- **Premium Tech Aesthetic**: Dark theme built using modern typography (`Outfit` font), custom CSS variables, subtle background grid lines, and glowing glassmorphism panels.
- **Dynamic Stats Widgets**: High-level counters displaying Total Events, Total RSVPs, Years Active, and percentage of Online vs. Physical formats.
- **Embedded SVG Visualizations**: Inline SVG charts generated dynamically on load:
  - **Attendance Trend**: A glowing path tracking RSVP counts per event chronologically.
  - **Format Ratio**: An interactive donut chart highlighting the split of Online vs. Physical meetups.
- **Interactive Listing Control**:
  - Live full-text search across titles, descriptions, and venues.
  - Quick-toggle tags to filter events by Year (2019–2026).
  - Sorting drop-down (Newest First, Oldest First, Most Popular).
- **Detail Overlay Modal**: Blur-background modal showing high-res images, full descriptions with active hyperlinks, RSVP counts, and integrated Google Maps link for physical venues.
- **Lu.ma Migration Banner**: An information header directing members to the new [DevOps Kathmandu Lu.ma page](https://lu.ma/devops-kathmandu) for upcoming events.

## 📂 Project Structure

- `index.html` - Core layout, SEO metadata, and modals markup.
- `styles.css` - Custom style sheets, gradients, responsive grids, and hover transitions.
- `app.js` - Core client logic, search/filters state, modal routing, and SVG visual charts generation.
- `data.js` - Offline database containing all 39 past events stored in a global array for instant load times (avoiding CORS issues).
- `data/events.json` - Raw scraped event details connection object.
- `scripts/` - Utilities for crawling and verification:
  - `fetch_events.py` - Scrapes all past event data from Meetup's GraphQL endpoint using the persisted query hash.
  - `convert_data.py` - Packs raw JSON data into the Javascript database.
  - `verify_events.py` - Validates the count, titles, dates, and RSVPs.

## 💻 How to Run Locally

You can open the website completely offline or host it on any static provider (GitHub Pages, Vercel, Netlify).

### Option 1: Direct File Opening
Double-click `index.html` or drag it into your web browser. Because the event dataset is packaged in `data.js`, it works flawlessly without running into local CORS issues.

### Option 2: Using a local web server (Recommended)
Run Python's built-in HTTP server in the repository directory:
```bash
python3 -m http.server 8000
```
Open [http://localhost:8000](http://localhost:8000) in your web browser.

---

*DevOps Kathmandu is a common community platform in Nepal established to discuss DevOps, Cloud Native, SRE, and build collaborations.*
