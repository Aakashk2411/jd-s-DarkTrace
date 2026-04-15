/* ================================================================
   iptable.js — Top Attacking IPs Table  (v2 — no country column)
   ----------------------------------------------------------------
   CHANGED IN v2:
   • Country column removed from the table display entirely.
   • Country data is still stored internally so globe.js can use it.
   • renderIPTable() now outputs 4 columns instead of 5.
================================================================ */

const ABUSEIPDB_API_KEY = '';   // ← PUT YOUR KEY HERE (optional)

const SIM_IPS = [
  { ip: '103.21.244.12',  country: 'China',       attacks: 0, threat: 'CRITICAL' },
  { ip: '185.220.101.47', country: 'Russia',       attacks: 0, threat: 'HIGH'     },
  { ip: '45.33.32.156',   country: 'USA',          attacks: 0, threat: 'MEDIUM'   },
  { ip: '77.75.77.43',    country: 'Iran',         attacks: 0, threat: 'CRITICAL' },
  { ip: '162.142.125.19', country: 'Brazil',       attacks: 0, threat: 'HIGH'     },
  { ip: '198.54.117.200', country: 'Netherlands',  attacks: 0, threat: 'MEDIUM'   },
  { ip: '81.22.45.78',    country: 'Germany',      attacks: 0, threat: 'LOW'      },
  { ip: '178.128.83.55',  country: 'Ukraine',      attacks: 0, threat: 'HIGH'     },
];

let ipData = [];
// Expose ipData globally so globe.js can read country info if needed
window.getIPData = () => ipData;

const PILL_CLASS = {
  CRITICAL: 'pill-critical',
  HIGH:     'pill-high',
  MEDIUM:   'pill-medium',
  LOW:      'pill-low',
};

/**
 * renderIPTable
 * Renders 4 columns: # | IP Address | Attacks | Threat
 * Country column intentionally removed — data still lives in ipData
 * for use by globe.js origin markers.
 */
function renderIPTable(data) {
  const tbody = document.getElementById('ip-table-body');
  if (!tbody) return;

  const sorted = [...data].sort((a, b) => b.attacks - a.attacks);

  tbody.innerHTML = sorted.map((row, index) => `
    <tr>
      <td><span class="rank-num">${index + 1}</span></td>
      <td style="color: #00b4ff; font-family: var(--font-mono);">${row.ip}</td>
      <td style="color: #ffd60a; font-family: var(--font-mono);">${row.attacks.toLocaleString()}</td>
      <td><span class="threat-pill ${PILL_CLASS[row.threat] || 'pill-low'}">${row.threat}</span></td>
    </tr>
  `).join('');
}

function updateSimulatedIPs() {
  ipData.forEach(row => {
    row.attacks += Math.floor(Math.random() * 15) + 1;
  });
  renderIPTable(ipData);
}

async function fetchFromAbuseIPDB() {
  const sourceLabel = document.getElementById('ip-data-source');
  try {
    const url = 'https://api.abuseipdb.com/api/v2/blacklist?limit=8&confidenceMinimum=90';
    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Key': ABUSEIPDB_API_KEY, 'Accept': 'application/json' }
    });
    if (!response.ok) throw new Error('Status ' + response.status);
    const json = await response.json();
    ipData = json.data.map(item => ({
      ip:      item.ipAddress,
      country: item.countryCode || '??',
      attacks: item.abuseConfidenceScore * 10,
      threat:  item.abuseConfidenceScore >= 90 ? 'CRITICAL' :
               item.abuseConfidenceScore >= 70 ? 'HIGH' :
               item.abuseConfidenceScore >= 40 ? 'MEDIUM' : 'LOW',
    }));
    if (sourceLabel) {
      sourceLabel.textContent = 'LIVE API';
      sourceLabel.style.color = '#00ff99';
      sourceLabel.style.borderColor = '#00ff99';
    }
    renderIPTable(ipData);
  } catch (err) {
    console.warn('[DarkTrace] AbuseIPDB fetch failed, using simulated data.', err.message);
    useSimulatedIPData();
  }
}

function useSimulatedIPData() {
  const sourceLabel = document.getElementById('ip-data-source');
  if (sourceLabel) sourceLabel.textContent = 'SIMULATED';
  ipData = SIM_IPS.map(row => ({ ...row, attacks: Math.floor(Math.random() * 5000) + 500 }));
  renderIPTable(ipData);
  setInterval(updateSimulatedIPs, 5000);
}

function initIPTable() {
  if (ABUSEIPDB_API_KEY && ABUSEIPDB_API_KEY.trim() !== '') {
    fetchFromAbuseIPDB();
    setInterval(fetchFromAbuseIPDB, 60000);
  } else {
    useSimulatedIPData();
  }
}