# JD's DarkTrace — SOC Cybersecurity Dashboard

A student-friendly, fully simulated Security Operations Centre (SOC) dashboard built with plain HTML, CSS, and Vanilla JavaScript.

---

## 📁 Project Structure

```
jds-darktrace/
├── index.html          ← Main HTML page (the entry point)
├── README.md           ← This file
├── css/
│   └── style.css       ← All styling: dark theme, grid layout, animations
└── js/
    ├── dashboard.js    ← Main controller: starts all simulations & updates
    ├── charts.js       ← Chart.js setup for Network Traffic & Attack Distribution
    ├── threatfeed.js   ← Generates and scrolls the Live Threat Feed log
    ├── iptable.js      ← Simulates Top Attacking IPs table data
    ├── systemstatus.js ← Simulates Firewall / IDS / VPN / Endpoint status
    └── threatmap.js    ← Leaflet.js world map with animated attack markers
```

---

## 🚀 How to Run (No Install Required)

### Option 1 — VS Code + Live Server (Recommended)

1. Install [Visual Studio Code](https://code.visualstudio.com/)
2. Open VS Code, go to **Extensions** (Ctrl+Shift+X), search for **"Live Server"** by Ritwick Dey, and click **Install**
3. Open the `jds-darktrace/` folder in VS Code (`File → Open Folder`)
4. Right-click on `index.html` in the Explorer panel → **"Open with Live Server"**
5. Your browser will open at `http://127.0.0.1:5500` — the dashboard is live!

### Option 2 — Python Simple Server

If you have Python installed, open a terminal inside the `jds-darktrace/` folder and run:

```bash
# Python 3
python -m http.server 8080
```
Then visit `http://localhost:8080` in your browser.

### Option 3 — Just Open the File

Double-click `index.html` to open it directly in your browser.  
> ⚠️ The Threat Map (Leaflet.js) may not load tiles in this mode due to browser security restrictions. Use Live Server for the best experience.

---

## 🔑 Optional: Real API Integration

The dashboard works fully with simulated data out of the box.  
To connect a real threat intelligence API, open `js/iptable.js` and follow the comments to add your free API key.

**Free APIs you can use:**
- [AbuseIPDB](https://www.abuseipdb.com/) — IP reputation checking (free tier: 1,000 checks/day)
- [VirusTotal](https://www.virustotal.com/) — File/URL/IP analysis (free tier available)

---

## 📂 What Each File Does

| File | Purpose |
|------|---------|
| `index.html` | The HTML skeleton — defines all panels and loads scripts |
| `css/style.css` | Full dark-theme styling, grid layout, animations, severity colours |
| `js/dashboard.js` | Master controller — runs the clock, threat counters, and ties everything together |
| `js/charts.js` | Sets up and updates the Network Traffic line chart and Attack Distribution doughnut chart |
| `js/threatfeed.js` | Generates random security events every few seconds and prepends them to the feed |
| `js/iptable.js` | Simulates or fetches Top Attacking IPs and renders them as a table |
| `js/systemstatus.js` | Randomly simulates status changes for Firewall, IDS/IPS, VPN, Endpoint |
| `js/threatmap.js` | Draws a Leaflet.js map and places animated pulsing markers for attack origins |

---

## 🎓 Learning Tips

- **Start with `dashboard.js`** — it's the entry point and calls everything else
- **Each `.js` file is self-contained** — you can disable any module and the rest still works
- **`setInterval`** is how all live updates work — search for it across files to understand the timing
- **Chart.js docs**: https://www.chartjs.org/docs/latest/
- **Leaflet.js docs**: https://leafletjs.com/reference.html

---

## 🛡️ Built for Learning

This project is designed to be read, modified, and broken on purpose.  
Every function has comments explaining the **what** and **why** — not just the how.
