/* ================================================================
   splash.js — Welcome Splash Screen with Interactive Bulb Switch
   ----------------------------------------------------------------
   Shows a full-screen cinematic intro before the dashboard loads.

   HOW IT WORKS:
   ─────────────────────────────────────────────────────────────
   1. On page load, the splash screen covers everything (#splash-screen)
   2. The user sees "Welcome to JD's DarkTrace" + an OFF bulb + switch
   3. User clicks/drags the switch lever to turn the bulb ON
   4. Bulb flickers on (power-on CRT animation), then the splash
      fades out revealing the live SOC dashboard underneath
   5. The splash element is removed from the DOM after transition

   TOUCH SUPPORT:
   Mouse events have touch equivalents so it works on tablets/phones.
================================================================ */

(function() {
  'use strict';

  // ── State ────────────────────────────────────────────────────
  let bulbOn        = false;   // Is the bulb currently ON?
  let isDragging    = false;   // Is the user currently dragging the lever?
  let dragStartY    = 0;       // Y position where drag began
  let leverY        = 0;       // Current lever offset (px, 0=up/OFF, max=down/ON)
  const LEVER_TRAVEL = 36;     // How far (px) the lever needs to travel to trigger ON

  // ── Create the splash DOM ────────────────────────────────────
  // We build the entire splash screen in JS so it's self-contained
  // and doesn't pollute index.html with one-time-use markup.

  function buildSplash() {
    const splash = document.createElement('div');
    splash.id = 'splash-screen';
    splash.innerHTML = `
      <div class="splash-bg-grid"></div>
      <div class="splash-scanlines"></div>

      <!-- Floating particle sparks (purely decorative CSS) -->
      <div class="splash-particles">
        ${Array.from({length: 20}, (_, i) => `<div class="spark spark-${i}"></div>`).join('')}
      </div>

      <!-- Central content card -->
      <div class="splash-card" id="splash-card">

        <!-- Top brand mark -->
        <div class="splash-brand">
          <div class="splash-radar">
            <div class="splash-radar-ring r1"></div>
            <div class="splash-radar-ring r2"></div>
            <div class="splash-radar-ring r3"></div>
            <div class="splash-radar-core"></div>
          </div>
        </div>

        <!-- Main heading -->
        <h1 class="splash-title">
          <span class="splash-title-welcome">Welcome to</span>
          <span class="splash-title-name">JD's <em>DarkTrace</em></span>
        </h1>
        <p class="splash-subtitle">Security Operations Centre · Live Intelligence Platform</p>

        <!-- ── The Bulb + Switch Component ── -->
        <div class="switch-assembly" id="switch-assembly">

          <!-- Bulb SVG — classes toggle between off/on/flicker states -->
          <div class="bulb-container" id="bulb-container">
            <svg class="bulb-svg" id="bulb-svg" viewBox="0 0 80 120" xmlns="http://www.w3.org/2000/svg">
              <!-- Glow halo behind bulb (only visible when ON) -->
              <circle class="bulb-halo" cx="40" cy="42" r="38" />
              <!-- Glass dome -->
              <path class="bulb-glass" d="M40 8 C20 8 10 22 10 38 C10 55 20 68 28 76 L28 88 L52 88 L52 76 C60 68 70 55 70 38 C70 22 60 8 40 8Z"/>
              <!-- Filament wires -->
              <line class="bulb-filament" x1="32" y1="88" x2="32" y2="58"/>
              <line class="bulb-filament" x1="48" y1="88" x2="48" y2="58"/>
              <path class="bulb-filament-coil" d="M32 58 Q36 52 40 58 Q44 64 48 58"/>
              <!-- Base ridges -->
              <rect class="bulb-base" x="27" y="88" width="26" height="5" rx="1"/>
              <rect class="bulb-base" x="28" y="95" width="24" height="5" rx="1"/>
              <rect class="bulb-base" x="29" y="102" width="22" height="5" rx="1"/>
              <!-- Bottom cap -->
              <rect class="bulb-cap" x="30" y="108" width="20" height="6" rx="2"/>
              <!-- Inner glow fill (only shows when ON) -->
              <path class="bulb-glow-fill" d="M40 14 C23 14 14 26 14 40 C14 56 23 67 30 74 L30 86 L50 86 L50 74 C57 67 66 56 66 40 C66 26 57 14 40 14Z"/>
            </svg>
            <!-- Outer radial glow (CSS animated) -->
            <div class="bulb-outer-glow" id="bulb-glow"></div>
          </div>

          <!-- Switch housing + lever -->
          <div class="switch-housing" id="switch-housing">
            <div class="switch-label switch-label-off">OFF</div>
            <div class="switch-track" id="switch-track">
              <div class="switch-lever" id="switch-lever">
                <div class="lever-knob"></div>
                <div class="lever-grip"></div>
              </div>
            </div>
            <div class="switch-label switch-label-on">ON</div>
            <p class="switch-hint" id="switch-hint">Click or drag the switch</p>
          </div>

        </div>

        <p class="splash-footer-text">INITIALISING SECURE CHANNEL...</p>
      </div>
    `;

    document.body.prepend(splash);
    return splash;
  }


  // ── Bulb ON sequence ─────────────────────────────────────────

  /**
   * powerOnBulb
   * Plays the CRT power-on flicker effect, then triggers the
   * transition into the main dashboard.
   */
  function powerOnBulb() {
    if (bulbOn) return;
    bulbOn = true;

    const bulbSvg  = document.getElementById('bulb-svg');
    const bulbGlow = document.getElementById('bulb-glow');
    const hint     = document.getElementById('switch-hint');
    const splash   = document.getElementById('splash-screen');
    const card     = document.getElementById('splash-card');

    if (hint) hint.textContent = 'SYSTEM POWERING ON...';

    // Phase 1: First flicker (fast, uncertain)
    bulbSvg.classList.add('bulb-flicker-1');
    setTimeout(() => {
      bulbSvg.classList.remove('bulb-flicker-1');

      // Phase 2: Second flicker (stronger)
      bulbSvg.classList.add('bulb-flicker-2');
      setTimeout(() => {
        bulbSvg.classList.remove('bulb-flicker-2');

        // Phase 3: Full ON — steady bright glow
        bulbSvg.classList.add('bulb-on');
        if (bulbGlow) bulbGlow.classList.add('glow-active');

        // Ripple flash across the whole screen
        splash.classList.add('splash-flash');
        setTimeout(() => splash.classList.remove('splash-flash'), 200);

        // Phase 4: After a beat, begin the exit transition
        setTimeout(() => {
          exitSplash(splash, card);
        }, 900);

      }, 150);
    }, 100);
  }


  // ── Dash board reveal transition ─────────────────────────────

  /**
   * exitSplash
   * Fades out the splash card, then the full overlay, then removes
   * the element from the DOM entirely.
   */
  function exitSplash(splash, card) {
    // Card shrinks + fades first
    card.classList.add('card-exit');

    setTimeout(() => {
      // Then full splash overlay fades to black
      splash.classList.add('splash-exit');

      setTimeout(() => {
        // Remove from DOM — dashboard is now fully visible
        splash.remove();
        // Fire a custom event so other modules can react if needed
        document.dispatchEvent(new CustomEvent('darktrace:dashboardReady'));
      }, 800);
    }, 400);
  }


  // ── Switch interaction logic ──────────────────────────────────
  // Supports BOTH click-to-toggle AND drag-to-connect gestures.

  function initSwitch() {
    const lever    = document.getElementById('switch-lever');
    const track    = document.getElementById('switch-track');
    if (!lever || !track) return;

    // ─ Click handler (simple tap / click to toggle) ─
    lever.addEventListener('click', function(e) {
      if (!isDragging) {
        snapLeverOn();
        powerOnBulb();
      }
    });

    // Also let clicking the whole track work
    track.addEventListener('click', function(e) {
      if (!isDragging && !bulbOn) {
        snapLeverOn();
        powerOnBulb();
      }
    });

    // ─ Drag handlers (mouse) ─
    lever.addEventListener('mousedown', onDragStart);
    document.addEventListener('mousemove', onDragMove);
    document.addEventListener('mouseup',   onDragEnd);

    // ─ Drag handlers (touch — same logic) ─
    lever.addEventListener('touchstart', onDragStart, { passive: true });
    document.addEventListener('touchmove',  onDragMove, { passive: true });
    document.addEventListener('touchend',   onDragEnd);
  }

  function getEventY(e) {
    // Normalise mouse and touch Y coordinates
    return e.touches ? e.touches[0].clientY : e.clientY;
  }

  function onDragStart(e) {
    if (bulbOn) return;
    isDragging  = true;
    dragStartY  = getEventY(e);
    leverY      = 0;
    const lever = document.getElementById('switch-lever');
    if (lever) lever.classList.add('lever-dragging');
  }

  function onDragMove(e) {
    if (!isDragging || bulbOn) return;
    const lever = document.getElementById('switch-lever');
    if (!lever) return;

    const delta = getEventY(e) - dragStartY;
    // Clamp movement between 0 (OFF position) and LEVER_TRAVEL (ON position)
    leverY = Math.max(0, Math.min(LEVER_TRAVEL, delta));
    lever.style.transform = `translateY(${leverY}px)`;

    // Visual feedback: lever glows more as it approaches ON threshold
    const progress = leverY / LEVER_TRAVEL;
    lever.style.boxShadow = `0 0 ${progress * 20}px rgba(0,255,153,${progress * 0.8})`;
  }

  function onDragEnd(e) {
    if (!isDragging) return;
    isDragging = false;

    const lever = document.getElementById('switch-lever');
    if (lever) lever.classList.remove('lever-dragging');

    if (leverY >= LEVER_TRAVEL * 0.6) {
      // Dragged far enough — snap ON and power up
      snapLeverOn();
      powerOnBulb();
    } else {
      // Not far enough — snap back to OFF
      snapLeverOff();
    }
  }

  function snapLeverOn() {
    const lever = document.getElementById('switch-lever');
    const track = document.getElementById('switch-track');
    if (lever) {
      lever.style.transition = 'transform 0.2s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.2s';
      lever.style.transform  = `translateY(${LEVER_TRAVEL}px)`;
      lever.style.boxShadow  = '0 0 20px rgba(0,255,153,0.9)';
    }
    if (track) track.classList.add('track-on');
  }

  function snapLeverOff() {
    const lever = document.getElementById('switch-lever');
    if (lever) {
      lever.style.transition = 'transform 0.3s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.3s';
      lever.style.transform  = 'translateY(0px)';
      lever.style.boxShadow  = '';
    }
  }


  // ── Spark / particle animation seeds ─────────────────────────
  // Randomise each spark's position and animation delay via
  // inline CSS custom properties so pure CSS handles motion.

  function seedParticles() {
    document.querySelectorAll('.spark').forEach(spark => {
      spark.style.setProperty('--x', (Math.random() * 100) + 'vw');
      spark.style.setProperty('--y', (Math.random() * 100) + 'vh');
      spark.style.setProperty('--d', (Math.random() * 6) + 's');
      spark.style.setProperty('--s', (Math.random() * 0.8 + 0.2) + '');
    });
  }


  // ── Boot ─────────────────────────────────────────────────────

  function initSplash() {
    buildSplash();
    initSwitch();
    seedParticles();
  }

  // Run as soon as DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSplash);
  } else {
    initSplash();
  }

})();