// App state
let searchQuery = "";
let selectedYear = "all";
let selectedSort = "date-desc";

// Dom elements
const searchInput = document.getElementById("search-input");
const sortSelect = document.getElementById("sort-select");
const yearFiltersContainer = document.getElementById("year-filters");
const eventsGrid = document.getElementById("events-grid");
const resultsCount = document.getElementById("results-count");
const eventModal = document.getElementById("event-modal");
const modalClose = document.getElementById("modal-close");
const backToTopBtn = document.getElementById("back-to-top");

// Stats elements
const valMeetups = document.getElementById("val-meetups");
const valRsvps = document.getElementById("val-rsvps");
const valRatio = document.getElementById("val-ratio");
const valYears = document.getElementById("val-years");

// Helper: Format DateTime into human-readable string
function formatEventDate(dateStr) {
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', options);
}

// Helper: Format Time range
function formatEventTimeRange(startStr, endStr) {
  const dStart = new Date(startStr);
  const dEnd = new Date(endStr);
  const timeOptions = { hour: '2-digit', minute: '2-digit', hour12: false };
  
  const start = dStart.toLocaleTimeString('en-US', timeOptions);
  const end = dEnd.toLocaleTimeString('en-US', timeOptions);
  
  // Extract timezone name or offset
  const tz = dateStr => {
    try {
      return dateStr.split('+')[1] ? `GMT+${dateStr.split('+')[1]}` : 'NPT';
    } catch {
      return 'NPT';
    }
  };
  
  return `${start} - ${end} (${tz(startStr)})`;
}

// Helper: Linkify plain text URLs
function linkify(text) {
  const urlRegex = /(\b(https?):\/\/[-A-Z0-9+&@#\/%?=~_|!:,.;]*[-A-Z0-9+&@#\/%=~_|])/ig;
  return text.replace(urlRegex, function(url) {
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`;
  });
}

// Helper: Parse description paragraphs
function formatDescription(desc) {
  if (!desc) return "<p>No description provided.</p>";
  
  // Linkify first
  const linkedText = linkify(desc);
  
  // Split by double line breaks and wrap in paragraphs
  const paragraphs = linkedText.split(/\n\s*\n/);
  return paragraphs.map(p => {
    // Replace single line breaks with <br> to preserve layouts
    const cleaned = p.replace(/\n/g, "<br>");
    return `<p>${cleaned}</p>`;
  }).join("");
}

// Helper: Extract event photo URL
function getEventPhotoUrl(event) {
  const photo = event.featuredEventPhoto;
  if (photo) {
    return photo.highResUrl || photo.baseUrl;
  }
  return null;
}

// Calculate Stats and Render Dashboard
function initStatsDashboard() {
  const totalMeetups = MEETUP_EVENTS.length;
  valMeetups.textContent = totalMeetups;
  
  // Total RSVPs (going counts)
  let totalRsvps = 0;
  let onlineCount = 0;
  const years = new Set();
  
  MEETUP_EVENTS.forEach(e => {
    if (e.going && e.going.totalCount) {
      totalRsvps += e.going.totalCount;
    }
    if (e.isOnline || (e.venue && e.venue.name.toLowerCase().includes("online"))) {
      onlineCount++;
    }
    if (e.dateTime) {
      const year = new Date(e.dateTime).getFullYear();
      years.add(year);
    }
  });
  
  valRsvps.textContent = totalRsvps.toLocaleString();
  
  const onlineRatio = Math.round((onlineCount / totalMeetups) * 100);
  valRatio.textContent = `${onlineRatio}%`;
  
  const sortedYears = Array.from(years).sort();
  valYears.textContent = `${sortedYears[0]} - ${sortedYears[sortedYears.length - 1]}`;
  
  // Generate filter buttons dynamically
  yearFiltersContainer.innerHTML = `<button class="year-btn active" data-year="all">All Time (${totalMeetups})</button>`;
  sortedYears.reverse().forEach(yr => {
    const yrCount = MEETUP_EVENTS.filter(e => new Date(e.dateTime).getFullYear() === yr).length;
    yearFiltersContainer.innerHTML += `<button class="year-btn" data-year="${yr}">${yr} (${yrCount})</button>`;
  });
  
  // Event listeners for year filter buttons
  document.querySelectorAll(".year-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      document.querySelectorAll(".year-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      selectedYear = btn.getAttribute("data-year");
      renderEvents();
    });
  });
}

// Generate Inline SVGs for Visualization Charts
function renderCharts() {
  // 1. RSVP Trend Chart (Chronological order)
  const cronEvents = [...MEETUP_EVENTS].sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));
  const rsvps = cronEvents.map(e => e.going ? e.going.totalCount || 0 : 0);
  
  const maxRsvps = Math.max(...rsvps, 100);
  const minRsvps = 0;
  
  const width = 800;
  const height = 180;
  const paddingX = 40;
  const paddingY = 20;
  
  // Map points
  const points = cronEvents.map((e, i) => {
    const x = paddingX + (i * (width - 2 * paddingX) / (cronEvents.length - 1));
    const y = height - paddingY - (rsvps[i] * (height - 2 * paddingY) / maxRsvps);
    return { x, y, rsvp: rsvps[i], title: e.title, date: new Date(e.dateTime).toLocaleDateString() };
  });
  
  // Draw line path
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  
  // Draw area path (filled to bottom)
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(height - paddingY).toFixed(1)} L ${points[0].x.toFixed(1)} ${(height - paddingY).toFixed(1)} Z`;
  
  // Generate years marker coordinates
  const yearMarkers = [];
  let currentYear = null;
  points.forEach((p, i) => {
    const yr = new Date(cronEvents[i].dateTime).getFullYear();
    if (yr !== currentYear) {
      currentYear = yr;
      yearMarkers.push({ x: p.x, label: yr });
    }
  });

  const trendContainer = document.getElementById("chart-attendance-trend");
  trendContainer.innerHTML = `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}">
      <defs>
        <linearGradient id="trend-gradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--accent-indigo)" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="var(--accent-indigo)" stop-opacity="0.0"/>
        </linearGradient>
        <filter id="glow-filter" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over"/>
        </filter>
      </defs>
      
      <!-- Grid lines -->
      <line x1="${paddingX}" y1="${height - paddingY}" x2="${width - paddingX}" y2="${height - paddingY}" stroke="var(--border-color)" stroke-width="1"/>
      <line x1="${paddingX}" y1="${paddingY}" x2="${width - paddingX}" y2="${paddingY}" stroke="var(--border-color)" stroke-width="1" stroke-dasharray="3,3"/>
      <line x1="${paddingX}" y1="${height/2}" x2="${width - paddingX}" y2="${height/2}" stroke="var(--border-color)" stroke-width="1" stroke-dasharray="3,3"/>
      
      <!-- Area fill -->
      <path d="${areaPath}" fill="url(#trend-gradient)"/>
      
      <!-- Trend Line -->
      <path d="${linePath}" fill="none" stroke="var(--accent-cyan)" stroke-width="2.5" filter="url(#glow-filter)"/>
      
      <!-- Grid Axes Label -->
      <text x="${paddingX - 10}" y="${paddingY + 5}" fill="var(--text-muted)" font-size="9" text-anchor="end">${maxRsvps}</text>
      <text x="${paddingX - 10}" y="${height/2 + 3}" fill="var(--text-muted)" font-size="9" text-anchor="end">${Math.round(maxRsvps/2)}</text>
      <text x="${paddingX - 10}" y="${height - paddingY + 3}" fill="var(--text-muted)" font-size="9" text-anchor="end">0</text>
      
      <!-- Year Markers -->
      ${yearMarkers.map(m => `
        <line x1="${m.x.toFixed(1)}" y1="${height - paddingY}" x2="${m.x.toFixed(1)}" y2="${height - paddingY + 5}" stroke="var(--border-color)" stroke-width="1"/>
        <text x="${m.x.toFixed(1)}" y="${height - paddingY + 15}" fill="var(--text-secondary)" font-size="9" text-anchor="middle">${m.label}</text>
      `).join('')}
      
      <!-- Interactive Points -->
      ${points.map(p => `
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3" fill="var(--accent-indigo)" stroke="var(--accent-cyan)" stroke-width="1" class="chart-point">
          <title>${p.title} (${p.rsvp} RSVPs) - ${p.date}</title>
        </circle>
      `).join('')}
    </svg>
  `;

  // 2. Event Types Ratio Donut Chart
  let physicalCount = 0;
  let onlineCount = 0;
  MEETUP_EVENTS.forEach(e => {
    if (e.isOnline || (e.venue && e.venue.name.toLowerCase().includes("online"))) {
      onlineCount++;
    } else {
      physicalCount++;
    }
  });
  
  const total = physicalCount + onlineCount;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  
  const onlinePercent = (onlineCount / total) * 100;
  const physicalPercent = (physicalCount / total) * 100;
  
  const strokeDashArray = circumference;
  // Offset represents how much to push back the circle stroke. Dashoffset for the second segment starts at the end of the first.
  const onlineDashOffset = circumference - (onlinePercent / 100) * circumference;
  
  const ratioContainer = document.getElementById("chart-event-types");
  ratioContainer.innerHTML = `
    <div style="display:flex; align-items:center; width:100%; justify-content:space-around; gap:1rem;">
      <svg width="120" height="120" viewBox="0 0 120 120">
        <!-- Base track (physical events) -->
        <circle cx="60" cy="60" r="${radius}" fill="transparent" stroke="var(--accent-indigo)" stroke-width="14" />
        
        <!-- Online segment overlay -->
        <circle cx="60" cy="60" r="${radius}" fill="transparent" 
                stroke="var(--accent-cyan)" stroke-width="14" 
                stroke-dasharray="${strokeDashArray}" 
                stroke-dashoffset="${onlineDashOffset}" 
                transform="rotate(-90 60 60)" 
                stroke-linecap="round"/>
                
        <!-- Inner details text -->
        <text x="60" y="58" fill="#fff" font-size="16" font-weight="700" text-anchor="middle">${total}</text>
        <text x="60" y="74" fill="var(--text-muted)" font-size="9" text-anchor="middle" uppercase>Events</text>
      </svg>
      
      <!-- Legends -->
      <div style="display:flex; flex-direction:column; gap:0.5rem; text-align:left;">
        <div style="display:flex; align-items:center; gap:0.5rem; font-size:0.85rem; font-weight:500;">
          <span style="display:inline-block; width:12px; height:12px; border-radius:3px; background-color:var(--accent-cyan);"></span>
          <span>Online: ${onlineCount} (${Math.round(onlinePercent)}%)</span>
        </div>
        <div style="display:flex; align-items:center; gap:0.5rem; font-size:0.85rem; font-weight:500;">
          <span style="display:inline-block; width:12px; height:12px; border-radius:3px; background-color:var(--accent-indigo);"></span>
          <span>Physical: ${physicalCount} (${Math.round(physicalPercent)}%)</span>
        </div>
      </div>
    </div>
  `;
}

// Render filtered and sorted events list
function renderEvents() {
  // 1. Filter
  let filtered = MEETUP_EVENTS.filter(e => {
    // Year filter
    if (selectedYear !== "all") {
      const yr = new Date(e.dateTime).getFullYear().toString();
      if (yr !== selectedYear) return false;
    }
    
    // Search filter
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      const title = (e.title || "").toLowerCase();
      const desc = (e.description || "").toLowerCase();
      const venueName = (e.venue && e.venue.name || "").toLowerCase();
      const venueAddr = (e.venue && e.venue.address || "").toLowerCase();
      const venueCity = (e.venue && e.venue.city || "").toLowerCase();
      
      return title.includes(q) || desc.includes(q) || venueName.includes(q) || venueAddr.includes(q) || venueCity.includes(q);
    }
    
    return true;
  });
  
  // 2. Sort
  filtered.sort((a, b) => {
    if (selectedSort === "date-desc") {
      return new Date(b.dateTime) - new Date(a.dateTime);
    } else if (selectedSort === "date-asc") {
      return new Date(a.dateTime) - new Date(b.dateTime);
    } else if (selectedSort === "rsvps-desc") {
      const rsvpA = a.going ? a.going.totalCount || 0 : 0;
      const rsvpB = b.going ? b.going.totalCount || 0 : 0;
      return rsvpB - rsvpA;
    }
    return 0;
  });
  
  // 3. Update result counter
  resultsCount.textContent = `Showing ${filtered.length} event${filtered.length === 1 ? '' : 's'}`;
  
  // 4. Render Grid HTML
  if (filtered.length === 0) {
    eventsGrid.innerHTML = `
      <div class="no-results">
        <div class="no-results-icon">🔍</div>
        <h3>No Archived Meetups Found</h3>
        <p>Try adjustments in search text or select another year filter.</p>
      </div>
    `;
    return;
  }
  
  eventsGrid.innerHTML = "";
  filtered.forEach(event => {
    const photoUrl = getEventPhotoUrl(event);
    const goingCount = event.going ? event.going.totalCount || 0 : 0;
    const isOnline = event.isOnline || (event.venue && event.venue.name.toLowerCase().includes("online"));
    
    // Venue name formatting
    let venueStr = "No Venue Listed";
    if (event.venue) {
      venueStr = event.venue.name;
    }
    
    // Card Element creation
    const card = document.createElement("div");
    card.className = "event-card";
    card.id = `event-card-${event.id}`;
    card.setAttribute("tabindex", "0");
    
    let imgBlock = `<div class="card-img-fallback"></div>`;
    if (photoUrl) {
      imgBlock = `<img src="${photoUrl}" alt="${event.title} cover" class="card-img" loading="lazy">`;
    }
    
    card.innerHTML = `
      <div class="card-img-wrapper">
        ${imgBlock}
        <div class="card-badges">
          <span class="badge badge-type ${isOnline ? 'online' : 'physical'}">${isOnline ? 'Online' : 'Physical'}</span>
          <span class="badge badge-attendees">${goingCount} RSVPs</span>
        </div>
      </div>
      <div class="card-body">
        <div class="card-date">${formatEventDate(event.dateTime)}</div>
        <h3 class="card-title">${event.title}</h3>
        <p class="card-desc">${event.description ? event.description.replace(/<[^>]*>/g, '') : 'Join us for this meetup episode.'}</p>
        <div class="card-footer">
          <div class="card-venue" title="${venueStr}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
            <span>${venueStr}</span>
          </div>
          <span class="card-action">
            Details
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:14px; height:14px;"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
          </span>
        </div>
      </div>
    `;
    
    // Click events
    card.addEventListener("click", () => openModal(event));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openModal(event);
      }
    });
    
    eventsGrid.appendChild(card);
  });
}

// Modal open and fill logic
function openModal(event) {
  const modalTitle = document.getElementById("modal-title");
  const modalImgContainer = document.getElementById("modal-img-container");
  const modalBadges = document.getElementById("modal-badges");
  const modalDate = document.getElementById("modal-date");
  const modalTime = document.getElementById("modal-time");
  const modalVenueName = document.getElementById("modal-venue-name");
  const modalVenueAddress = document.getElementById("modal-venue-address");
  const modalVenueLinkContainer = document.getElementById("modal-venue-link-container");
  const modalDescription = document.getElementById("modal-description");
  const modalMeetupLink = document.getElementById("modal-meetup-link");
  const modalAttendeesCount = document.getElementById("modal-attendees-count");

  // Title
  modalTitle.textContent = event.title;
  
  // Cover Photo
  const photoUrl = getEventPhotoUrl(event);
  if (photoUrl) {
    modalImgContainer.innerHTML = `<img src="${photoUrl}" alt="${event.title} cover" class="modal-img">`;
  } else {
    modalImgContainer.innerHTML = `<div class="modal-img-fallback"></div>`;
  }
  
  // Badges
  const goingCount = event.going ? event.going.totalCount || 0 : 0;
  const isOnline = event.isOnline || (event.venue && event.venue.name.toLowerCase().includes("online"));
  modalBadges.innerHTML = `
    <span class="badge badge-type ${isOnline ? 'online' : 'physical'}">${isOnline ? 'Online' : 'Physical'}</span>
    <span class="badge badge-attendees" style="background-color:rgba(6, 182, 212, 0.2); color:var(--accent-cyan); border:1px solid rgba(6, 182, 212, 0.3);">${goingCount} Went</span>
  `;
  
  // DateTime
  modalDate.textContent = formatEventDate(event.dateTime);
  modalTime.textContent = formatEventTimeRange(event.dateTime, event.endTime);
  
  // Venue Details
  if (event.venue) {
    modalVenueName.textContent = event.venue.name;
    const addr = event.venue.address || "";
    const city = event.venue.city || "";
    const fullAddress = [addr, city].filter(x => x.trim() !== "").join(", ");
    
    modalVenueAddress.textContent = fullAddress;
    modalVenueAddress.style.display = fullAddress ? "block" : "none";
    
    if (!isOnline && event.venue.name.toLowerCase() !== "no venue" && event.venue.name.toLowerCase() !== "no venue listed") {
      const qStr = encodeURIComponent(`${event.venue.name} ${fullAddress}`);
      modalVenueLinkContainer.innerHTML = `
        <a href="https://www.google.com/maps/search/?api=1&query=${qStr}" target="_blank" rel="noopener noreferrer">
          View on Google Maps
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:12px; height:12px; display:inline;"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
        </a>
      `;
    } else {
      modalVenueLinkContainer.innerHTML = "";
    }
  } else {
    modalVenueName.textContent = "No Venue Listed";
    modalVenueAddress.style.display = "none";
    modalVenueLinkContainer.innerHTML = "";
  }
  
  // Description
  modalDescription.innerHTML = formatDescription(event.description);
  
  // Meetup Link & Attendee count
  modalMeetupLink.href = event.eventUrl || "https://www.meetup.com/devops-kathmandu/";
  modalAttendeesCount.textContent = `${goingCount} people RSVP'd`;
  
  // Show Modal
  eventModal.classList.add("active");
  document.body.style.overflow = "hidden"; // disable body scrolling
  
  // Focus close button for accessibility
  modalClose.focus();
}

function closeModal() {
  eventModal.classList.remove("active");
  document.body.style.overflow = ""; // restore body scrolling
}

// Event Listeners
searchInput.addEventListener("input", (e) => {
  searchQuery = e.target.value;
  renderEvents();
});

sortSelect.addEventListener("change", (e) => {
  selectedSort = e.target.value;
  renderEvents();
});

modalClose.addEventListener("click", closeModal);
eventModal.addEventListener("click", (e) => {
  if (e.target === eventModal) {
    closeModal();
  }
});

// Keyboard modal close (Escape)
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && eventModal.classList.contains("active")) {
    closeModal();
  }
});

// Back to top behavior
window.addEventListener("scroll", () => {
  if (window.scrollY > 400) {
    backToTopBtn.classList.add("visible");
  } else {
    backToTopBtn.classList.remove("visible");
  }
});

backToTopBtn.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// Initialize Page
document.addEventListener("DOMContentLoaded", () => {
  initStatsDashboard();
  renderCharts();
  renderEvents();
});
