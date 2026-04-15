/* ================================================================
   systemstatus.js — System Status Panel
   ----------------------------------------------------------------
   Renders and simulates the status of key security systems:
     - Firewall
     - IDS/IPS (Intrusion Detection / Prevention)
     - VPN Gateway
     - Endpoint Protection

   Each system can be in one of three states:
     online  → green dot, "ONLINE"
     warning → yellow dot, "WARNING"
     offline → red dot,   "OFFLINE"

   Status changes are randomly simulated every 12 seconds to
   make the panel feel "alive" without being distracting.
================================================================ */

// ── System definitions ───────────────────────────────────────
// Each system has a name, icon, initial status, and some metadata.
// You can add more systems here — just follow the same format.

let systems = [
  {
    id:     'firewall',
    name:   'Firewall',
    icon:   '🛡️',
    status: 'online',   // starting status
    meta:   'Rules: 2,847 active',
  },
  {
    id:     'ids',
    name:   'IDS / IPS',
    icon:   '🔍',
    status: 'online',
    meta:   'Signatures: 48,302 loaded',
  },
  {
    id:     'vpn',
    name:   'VPN Gateway',
    icon:   '🔒',
    status: 'online',
    meta:   'Tunnels: 14 active',
  },
  {
    id:     'endpoint',
    name:   'Endpoint Protection',
    icon:   '💻',
    status: 'warning',  // Starts in warning to demonstrate the yellow state
    meta:   '3 agents need update',
  },
];


// ── Status configuration lookup ──────────────────────────────
// Maps a status string to the CSS classes and display text.
// style.css defines the colours for each dot and label class.

const STATUS_CONFIG = {
  online: {
    dotClass:   'dot-online',
    labelClass: 'label-online',
    text:       'ONLINE',
  },
  warning: {
    dotClass:   'dot-warning',
    labelClass: 'label-warning',
    text:       'WARNING',
  },
  offline: {
    dotClass:   'dot-offline',
    labelClass: 'label-offline',
    text:       'OFFLINE',
  },
};


// ── Render the status list ────────────────────────────────────

/**
 * renderStatusList
 * Rebuilds the entire status panel HTML from the systems array.
 * Called on init and every time a status changes.
 */
function renderStatusList() {
  const container = document.getElementById('status-list');
  if (!container) return;

  container.innerHTML = systems.map(sys => {
    const cfg = STATUS_CONFIG[sys.status];  // Look up display config for this status

    return `
      <div class="status-row" id="status-row-${sys.id}">
        <div class="status-dot ${cfg.dotClass}"></div>
        <span class="status-name">${sys.icon} ${sys.name}</span>
        <span class="status-meta">${sys.meta}</span>
        <span class="status-label ${cfg.labelClass}">${cfg.text}</span>
      </div>
    `;
  }).join('');
}


// ── Simulate random status changes ───────────────────────────

/**
 * simulateStatusChanges
 * Randomly changes one system's status to simulate real-world
 * fluctuations in security infrastructure.
 *
 * Probability weights:
 *   70% chance: nothing changes (keeps things mostly stable)
 *   20% chance: a random system flips to 'warning'
 *   10% chance: a random system goes 'offline' briefly
 *   After any warning/offline, it recovers to 'online' within 8–16s
 */
function simulateStatusChanges() {
  const rand = Math.random();

  if (rand < 0.70) {
    // 70% — do nothing, everything is stable
    return;
  }

  // Pick a random system to affect
  const idx    = Math.floor(Math.random() * systems.length);
  const system = systems[idx];

  if (rand < 0.90) {
    // 20% — set to warning
    setSystemStatus(idx, 'warning');
    // Auto-recover after 8–16 seconds
    setTimeout(() => setSystemStatus(idx, 'online'), randomBetween(8000, 16000));

  } else {
    // 10% — set to offline (more serious!)
    setSystemStatus(idx, 'offline');
    // Auto-recover after 12–25 seconds
    setTimeout(() => setSystemStatus(idx, 'online'), randomBetween(12000, 25000));
  }
}

/**
 * setSystemStatus
 * Updates a single system's status and re-renders the panel.
 *
 * @param {number} index  - index into the systems array
 * @param {string} status - 'online' | 'warning' | 'offline'
 */
function setSystemStatus(index, status) {
  systems[index].status = status;
  renderStatusList();
}


// ── Init function (called by dashboard.js) ───────────────────

/**
 * initSystemStatus
 * Renders the initial status panel and starts the simulation interval.
 */
function initSystemStatus() {
  renderStatusList();

  // Check if anything should change every 12 seconds
  setInterval(simulateStatusChanges, 12000);
}

// randomBetween() is defined in charts.js (loaded before this file)
