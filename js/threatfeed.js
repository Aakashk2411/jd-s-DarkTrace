/* ================================================================
   threatfeed.js — Live Threat Feed
   ----------------------------------------------------------------
   Generates random security event log entries and prepends them
   to the scrolling feed list in the dashboard.

   Each event has:
     - A timestamp (current time)
     - An event type (e.g., "Port Scan Detected")
     - A source IP address (simulated)
     - A severity level (Low / Medium / High / Critical)
================================================================ */

// ── Event data pools ─────────────────────────────────────────
// These arrays are pools of possible values. Each new log entry
// picks randomly from these lists. Add your own to customise!

const THREAT_EVENTS = [
  { msg: 'Port Scan Detected',            sev: 'medium'   },
  { msg: 'Brute Force Attempt',           sev: 'high'     },
  { msg: 'Malware Signature Blocked',     sev: 'high'     },
  { msg: 'SQL Injection Attempt',         sev: 'critical' },
  { msg: 'Suspicious Outbound Traffic',   sev: 'medium'   },
  { msg: 'Phishing URL Blocked',          sev: 'medium'   },
  { msg: 'DDoS Attack Mitigated',         sev: 'critical' },
  { msg: 'Unauthorized Login Attempt',    sev: 'high'     },
  { msg: 'Ransomware Behaviour Detected', sev: 'critical' },
  { msg: 'Privilege Escalation Attempt',  sev: 'high'     },
  { msg: 'Firewall Rule Triggered',       sev: 'low'      },
  { msg: 'DNS Tunnelling Detected',       sev: 'high'     },
  { msg: 'Anomalous Traffic Pattern',     sev: 'medium'   },
  { msg: 'Known Bad IP Blocked',          sev: 'medium'   },
  { msg: 'Zero-Day Exploit Attempt',      sev: 'critical' },
  { msg: 'VPN Authentication Failure',    sev: 'medium'   },
  { msg: 'Lateral Movement Detected',     sev: 'critical' },
  { msg: 'Config Change on Firewall',     sev: 'low'      },
  { msg: 'ICMP Flood Detected',           sev: 'high'     },
  { msg: 'Data Exfiltration Attempt',     sev: 'critical' },
];

// Fake source IP address pools by region
const FAKE_IPS = [
  '103.21.244.', '185.220.101.', '45.33.32.', '192.241.207.',
  '77.75.77.',   '162.142.125.', '198.54.117.', '81.22.45.',
  '178.128.83.', '104.21.49.',
];

// Country flags and names for display alongside IPs
const COUNTRIES = [
  '🇷🇺 Russia',   '🇨🇳 China',    '🇧🇷 Brazil',   '🇮🇷 Iran',
  '🇰🇵 N.Korea', '🇺🇸 USA',      '🇩🇪 Germany',  '🇳🇱 Netherlands',
  '🇺🇦 Ukraine',  '🇮🇳 India',
];

// Maximum number of feed items to keep in the DOM
// (removes old ones so the page doesn't get too heavy)
const FEED_MAX_ITEMS = 60;


// ── Helper: generate a random fake IP address ────────────────
function randomIP() {
  const prefix = FAKE_IPS[Math.floor(Math.random() * FAKE_IPS.length)];
  const lastOctet = Math.floor(Math.random() * 254) + 1;
  return prefix + lastOctet;
}

// ── Helper: pick a random item from an array ─────────────────
function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ── Helper: format the current time as HH:MM:SS ──────────────
function nowTimestamp() {
  const d = new Date();
  return [d.getHours(), d.getMinutes(), d.getSeconds()]
    .map(n => String(n).padStart(2, '0'))
    .join(':');
}


// ── Core function: add one new event to the feed ─────────────

/**
 * addFeedEvent
 * Creates a new <li> element for the feed and prepends it to
 * the list so the newest events always appear at the top.
 */
function addFeedEvent() {
  const list = document.getElementById('threat-feed-list');
  if (!list) return;

  // Pick a random event from our pool
  const event   = pickRandom(THREAT_EVENTS);
  const ip      = randomIP();
  const time    = nowTimestamp();
  const sev     = event.sev;            // e.g. 'critical'
  const sevText = sev.toUpperCase();    // e.g. 'CRITICAL'

  // Build the HTML for the list item
  // Each part (time, badge, message, IP) is a separate span for styling
  const li = document.createElement('li');
  li.className = `feed-item sev-${sev}`;   // CSS class controls left-border colour
  li.innerHTML = `
    <span class="feed-time">${time}</span>
    <span class="sev-badge sev-${sev}">${sevText}</span>
    <span class="feed-event">${event.msg}</span>
    <span class="feed-ip">${ip}</span>
  `;

  // prepend = add to the TOP of the list (newest first)
  list.prepend(li);

  // Trim old items: if we have more than FEED_MAX_ITEMS, remove the last one
  // This prevents the DOM from growing forever and slowing the browser
  while (list.children.length > FEED_MAX_ITEMS) {
    list.removeChild(list.lastChild);
  }

  // Tell the footer counter in dashboard.js to increment
  // window.incrementEventCounter is defined in dashboard.js
  if (typeof window.incrementEventCounter === 'function') {
    window.incrementEventCounter();
  }
}


// ── Init function (called by dashboard.js) ───────────────────

/**
 * initThreatFeed
 * Seeds the feed with a few initial events, then starts an
 * interval that adds a new event every 2–5 seconds.
 */
function initThreatFeed() {
  // Add 8 initial events so the feed isn't empty on load
  for (let i = 0; i < 8; i++) {
    addFeedEvent();
  }

  // Add new events at a variable rate using a recursive setTimeout.
  // This is more realistic than a fixed setInterval because real
  // security events don't arrive at perfectly equal intervals.
  function scheduleNext() {
    const delay = randomBetween(1500, 4500);  // 1.5 to 4.5 seconds
    setTimeout(() => {
      addFeedEvent();
      scheduleNext();   // Schedule the NEXT event after this one fires
    }, delay);
  }

  scheduleNext();
}

// randomBetween is defined in charts.js which loads before this file.
// In a bigger project you'd put shared utilities in a utils.js file.
// Here we just rely on script load order (set in index.html).
