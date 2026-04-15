/* ================================================================
   charts.js — Chart.js Setup & Updates
   ----------------------------------------------------------------
   Handles two charts:
     1. networkChart — Line chart: Inbound vs Outbound traffic
     2. attackChart  — Doughnut chart: Attack type breakdown

   Chart.js is loaded via CDN in index.html.
   Docs: https://www.chartjs.org/docs/latest/
================================================================ */

// ── Shared references to chart instances ────────────────────
// We keep these outside the functions so we can update them later
let networkChart = null;
let attackChart  = null;

// ── Network chart data: rolling window of last N points ──────
const NETWORK_MAX_POINTS = 20;   // How many data points to show on screen

// These arrays hold the time labels and data for each line
const networkLabels   = [];
const networkInbound  = [];
const networkOutbound = [];


// ── 1. NETWORK TRAFFIC LINE CHART ───────────────────────────

/**
 * createNetworkChart
 * Builds the Chart.js line chart for inbound vs outbound traffic.
 * Called once during init.
 */
function createNetworkChart() {
  const ctx = document.getElementById('networkChart').getContext('2d');

  // Pre-fill with some starting data so the chart isn't empty on load
  for (let i = NETWORK_MAX_POINTS; i > 0; i--) {
    const d = new Date(Date.now() - i * 3000);  // Past timestamps
    networkLabels.push(formatChartTime(d));
    networkInbound.push(randomBetween(200, 800));
    networkOutbound.push(randomBetween(100, 500));
  }

  networkChart = new Chart(ctx, {
    type: 'line',

    data: {
      labels: networkLabels,
      datasets: [
        {
          label: 'Inbound (Mbps)',
          data: networkInbound,
          borderColor: '#00ff99',
          backgroundColor: 'rgba(0, 255, 153, 0.06)',
          borderWidth: 1.5,
          tension: 0.4,         // Makes lines curved instead of jagged
          pointRadius: 0,       // Hide the dots — cleaner for live data
          fill: true,
        },
        {
          label: 'Outbound (Mbps)',
          data: networkOutbound,
          borderColor: '#00b4ff',
          backgroundColor: 'rgba(0, 180, 255, 0.05)',
          borderWidth: 1.5,
          tension: 0.4,
          pointRadius: 0,
          fill: true,
        }
      ]
    },

    options: {
      responsive: true,
      maintainAspectRatio: true,
      animation: { duration: 500 },    // Smooth 500ms transition when data updates

      scales: {
        x: {
          ticks: {
            color: '#4a6b82',
            font: { family: 'Share Tech Mono', size: 9 },
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: 6,      // Limit x-axis labels so they don't crowd
          },
          grid: { color: 'rgba(26,45,61,0.6)' }
        },
        y: {
          ticks: {
            color: '#4a6b82',
            font: { family: 'Share Tech Mono', size: 9 },
          },
          grid: { color: 'rgba(26,45,61,0.6)' },
          min: 0,
        }
      },

      plugins: {
        legend: {
          labels: {
            color: '#4a6b82',
            font: { family: 'Rajdhani', size: 11 },
            boxWidth: 12,
          }
        },
        tooltip: {
          backgroundColor: '#0c1219',
          borderColor: '#1a2d3d',
          borderWidth: 1,
          titleColor: '#00ff99',
          bodyColor: '#e0f0ff',
          titleFont: { family: 'Share Tech Mono' },
          bodyFont:  { family: 'Share Tech Mono' },
        }
      }
    }
  });
}

/**
 * updateNetworkChart
 * Adds a new data point to both lines and removes the oldest one.
 * This creates the "scrolling" live chart effect.
 */
function updateNetworkChart() {
  // Add new timestamp label
  networkLabels.push(formatChartTime(new Date()));

  // Add new random data point to each dataset
  networkInbound.push(randomBetween(150, 950));
  networkOutbound.push(randomBetween(80, 600));

  // Remove oldest data point (shift = remove from front of array)
  if (networkLabels.length > NETWORK_MAX_POINTS) {
    networkLabels.shift();
    networkInbound.shift();
    networkOutbound.shift();
  }

  // Tell Chart.js to re-render with the new data
  networkChart.update();
}


// ── 2. ATTACK DISTRIBUTION DOUGHNUT CHART ───────────────────

// Attack types and their initial simulated counts
const attackTypes  = ['DDoS', 'Phishing', 'Ransomware', 'SQL Injection', 'Brute Force', 'Zero-Day'];
const attackCounts = [35, 22, 15, 18, 25, 8];  // Starting values

/**
 * createAttackChart
 * Builds the doughnut chart showing how many attacks of each type
 * have been detected. Called once during init.
 */
function createAttackChart() {
  const ctx = document.getElementById('attackChart').getContext('2d');

  attackChart = new Chart(ctx, {
    type: 'doughnut',

    data: {
      labels: attackTypes,
      datasets: [{
        data: attackCounts,
        backgroundColor: [
          'rgba(255, 45,  85,  0.75)',   // DDoS       — red
          'rgba(255, 214, 10,  0.75)',   // Phishing   — yellow
          'rgba(191, 90,  242, 0.75)',   // Ransomware — purple
          'rgba(0,   180, 255, 0.75)',   // SQL Inject — blue
          'rgba(255, 107, 53,  0.75)',   // Brute Force— orange
          'rgba(0,   255, 153, 0.75)',   // Zero-Day   — green
        ],
        borderColor: '#0c1219',
        borderWidth: 3,
        hoverOffset: 6,
      }]
    },

    options: {
      responsive: true,
      maintainAspectRatio: true,
      cutout: '62%',                     // How "thick" the doughnut ring is
      animation: { duration: 600 },

      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: '#4a6b82',
            font: { family: 'Rajdhani', size: 11 },
            boxWidth: 12,
            padding: 10,
          }
        },
        tooltip: {
          backgroundColor: '#0c1219',
          borderColor: '#1a2d3d',
          borderWidth: 1,
          titleColor: '#00ff99',
          bodyColor: '#e0f0ff',
          titleFont: { family: 'Share Tech Mono' },
          bodyFont:  { family: 'Share Tech Mono' },
        }
      }
    }
  });
}

/**
 * updateAttackChart
 * Slightly adjusts each attack count to simulate live data changes.
 * Values can drift up or down but never below zero.
 */
function updateAttackChart() {
  // Loop through each attack type count and nudge it randomly
  for (let i = 0; i < attackCounts.length; i++) {
    const change = Math.floor(Math.random() * 5) - 2;   // -2 to +2
    attackCounts[i] = Math.max(1, attackCounts[i] + change);
    // Update the chart's dataset in-place
    attackChart.data.datasets[0].data[i] = attackCounts[i];
  }

  attackChart.update();
}


// ── 3. UTILITY FUNCTIONS ─────────────────────────────────────

/**
 * randomBetween
 * Returns a random integer between min and max (inclusive).
 * Used throughout the app for simulation.
 */
function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * formatChartTime
 * Formats a Date object as "HH:MM:SS" for the x-axis labels.
 */
function formatChartTime(date) {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  const s = String(date.getSeconds()).padStart(2, '0');
  return `${h}:${m}:${s}`;
}


// ── 4. INIT FUNCTION (called by dashboard.js) ────────────────

/**
 * initCharts
 * Creates both charts and starts their update intervals.
 * dashboard.js calls this once at startup.
 */
function initCharts() {
  createNetworkChart();
  createAttackChart();

  // Update network chart every 3 seconds
  setInterval(updateNetworkChart, 3000);

  // Update attack distribution every 7 seconds (slower = more readable)
  setInterval(updateAttackChart, 7000);
}
