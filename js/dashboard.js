/* ================================================================
   dashboard.js — Master Controller
   ----------------------------------------------------------------
   This is the MAIN entry point for the dashboard.
   It runs after all other script files have loaded.

   What it does:
   1. Starts the live clock
   2. Initialises all simulated counters
   3. Calls the init functions in every other module
   4. Orchestrates the refresh intervals for each panel

   TIP: Every interval time is set here so you can tune update
   frequencies from one place.
================================================================ */

// ── Shared state object ──────────────────────────────────────
// We use a simple global object so all modules can share counts.
// In a real app you'd use a state manager — but for learning,
// a plain object works perfectly and is easy to understand.
const dashState = {
  totalEventsLogged: 0,  // counts every log entry ever added
};


// ── 1. LIVE CLOCK ────────────────────────────────────────────
/**
 * updateClock
 * Called every second via setInterval.
 * Gets the current date/time and updates the two clock elements.
 */
function updateClock() {
  const now = new Date();

  // Format time as HH:MM:SS using padStart to ensure 2 digits
  const h  = String(now.getHours()).padStart(2, '0');
  const m  = String(now.getMinutes()).padStart(2, '0');
  const s  = String(now.getSeconds()).padStart(2, '0');
  document.getElementById('live-time').textContent = `${h}:${m}:${s}`;

  // Format date as "Mon 14 Apr 2025"
  const dateStr = now.toLocaleDateString('en-GB', {
    weekday: 'short', day: '2-digit', month: 'short', year: 'numeric'
  }).toUpperCase();
  document.getElementById('live-date').textContent = dateStr;
}


// ── 2. THREAT OVERVIEW COUNTERS ──────────────────────────────
/**
 * updateCounters
 * Simulates live fluctuation in the four overview counters.
 * Each counter changes by a small random amount each interval.
 */

// Starting values for each counter
let cntThreats = 12;
let cntBlocked = 4831;
let cntAlerts  = 247;
let cntHealth  = 97;

/**
 * Helper: animate a number change on screen.
 * It briefly adds a CSS class that triggers a flash animation,
 * then removes it so the animation can fire again next time.
 *
 * @param {string} elementId - the id of the element to update
 * @param {string} newValue  - the new display value (string)
 */
function animateCounter(elementId, newValue) {
  const el = document.getElementById(elementId);
  if (!el) return;

  // Flash animation class is defined in style.css
  el.classList.add('counter-flash');
  el.innerHTML = newValue;  // innerHTML so we can include the <span> for %

  // Remove the class after the animation completes (400ms)
  setTimeout(() => el.classList.remove('counter-flash'), 400);
}

/**
 * Clamps a number so it never goes below min or above max.
 * Useful for keeping health % between 0 and 100.
 */
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function updateCounters() {
  // Active Threats: can go up or down randomly by 0–2
  cntThreats = clamp(cntThreats + Math.floor(Math.random() * 5) - 2, 0, 99);

  // Blocked Attacks: only goes up (it's a cumulative count)
  cntBlocked += Math.floor(Math.random() * 8);

  // Alerts Today: goes up most of the time, occasional tiny drop
  cntAlerts += Math.floor(Math.random() * 4) - 1;
  cntAlerts = clamp(cntAlerts, 0, 9999);

  // System Health: stays high but occasionally dips
  cntHealth = clamp(cntHealth + Math.floor(Math.random() * 3) - 1, 70, 100);

  // Update the DOM
  animateCounter('cnt-threats', cntThreats);
  animateCounter('cnt-blocked', cntBlocked.toLocaleString());
  animateCounter('cnt-alerts',  cntAlerts.toLocaleString());
  animateCounter('cnt-health',  cntHealth + '<span class="pct">%</span>');
}


// ── 3. EVENT COUNTER IN FOOTER ───────────────────────────────
/**
 * Increments the total events logged counter in the footer.
 * Called by threatfeed.js each time a new log entry is added.
 * We expose it globally so other files can call it.
 */
function incrementEventCounter() {
  dashState.totalEventsLogged++;
  const el = document.querySelector('#event-counter strong');
  if (el) el.textContent = dashState.totalEventsLogged.toLocaleString();
}

// Make it available globally so threatfeed.js can call it
window.incrementEventCounter = incrementEventCounter;


// ── 4. INITIALISE EVERYTHING ─────────────────────────────────
/**
 * init
 * Called once when the page loads (at the bottom of this file).
 * Sets up all intervals and calls module init functions.
 */
function init() {

  // --- Clock: update every 1 second ---
  updateClock();
  setInterval(updateClock, 1000);

  // --- Overview counters: update every 3 seconds ---
  updateCounters();
  setInterval(updateCounters, 3000);

  // --- Charts module (charts.js): init and start updates ---
  // initCharts() is defined in charts.js
  initCharts();

  // --- Threat Feed (threatfeed.js): init and start adding events ---
  // initThreatFeed() is defined in threatfeed.js
  initThreatFeed();

  // --- IP Table (iptable.js): first load, then refresh periodically ---
  // initIPTable() is defined in iptable.js
  initIPTable();

  // --- System Status (systemstatus.js): init then randomly flip statuses ---
  // initSystemStatus() is defined in systemstatus.js
  initSystemStatus();

  // --- Threat Map (threatmap.js): draw map and start adding markers ---
  // initThreatMap() is defined in threatmap.js
  initThreatMap();

  console.log('%c[JDs DarkTrace] Dashboard initialised.', 'color: #00ff99; font-weight: bold;');
}

// ── Start everything once the DOM is fully loaded ──
document.addEventListener('DOMContentLoaded', init);
