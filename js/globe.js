/* ================================================================
   globe.js — 3D Rotating Threat Globe (Three.js)
   ----------------------------------------------------------------
   Replaces the flat Leaflet map with a fully interactive 3D Earth
   globe that shows simulated attack arc lines from attacker IPs
   to a simulated target (London HQ).

   WHAT REPLACES WHAT:
   ───────────────────
   • Leaflet.js removed entirely (no longer needed)
   • Three.js loaded via CDN in index.html
   • This file replaces threatmap.js completely
   • The globe renders into <div id="threat-map"> (same element)

   FEATURES:
   ─────────
   • Realistic Earth texture (NASA Blue Marble via CDN)
   • Atmospheric glow halo
   • Auto-rotation with mouse-drag override
   • Attack arcs: red curved lines from attacker → target
   • Pulsing markers at attack origin cities
   • Country origin labels from the IP data (replaces table column)
   • Responsive — resizes with the panel
================================================================ */

// ── Globe module (IIFE to avoid polluting global scope) ───────
const GlobeModule = (function() {
  'use strict';

  // ── Constants ────────────────────────────────────────────────
  const EARTH_RADIUS   = 100;     // Three.js units
  const ARC_HEIGHT     = 60;      // How high attack arcs curve above the surface
  const ARC_SEGMENTS   = 64;      // Smoothness of arc curves
  const TARGET_LAT     = 51.5;    // Target city: London
  const TARGET_LNG     = -0.12;
  const ROTATION_SPEED = 0.0015;  // Auto-rotate radians per frame
  const MAX_ARCS       = 14;      // Max simultaneous arcs before oldest removed

  // All active arcs (so we can remove old ones)
  let arcObjects = [];

  // Three.js core objects
  let scene, camera, renderer, earth, atmosphere, clock;
  let isUserDragging  = false;
  let prevMouseX = 0, prevMouseY = 0;
  let autoRotate = true;
  let animFrameId = null;

  // Attack origin coordinates (lat/lng → 3D point on sphere)
  // Same cities as the original threatmap.js for consistency
  const ATTACK_ORIGINS = [
    { lat: 39.9,  lng: 116.4, city: 'Beijing',      country: 'China'       },
    { lat: 55.75, lng: 37.62, city: 'Moscow',        country: 'Russia'      },
    { lat: 35.68, lng: 139.7, city: 'Tokyo',         country: 'Japan'       },
    { lat: 37.77, lng:-122.4, city: 'San Francisco', country: 'USA'         },
    { lat: 48.86, lng:  2.35, city: 'Paris',         country: 'France'      },
    { lat: 52.52, lng: 13.40, city: 'Berlin',        country: 'Germany'     },
    { lat: 28.61, lng: 77.21, city: 'New Delhi',     country: 'India'       },
    { lat:-23.55, lng:-46.63, city: 'São Paulo',     country: 'Brazil'      },
    { lat: 35.69, lng: 51.39, city: 'Tehran',        country: 'Iran'        },
    { lat: 37.57, lng:126.98, city: 'Seoul',         country: 'South Korea' },
    { lat:  1.35, lng:103.82, city: 'Singapore',     country: 'Singapore'   },
    { lat: 40.71, lng: -74.0, city: 'New York',      country: 'USA'         },
    { lat: 25.20, lng: 55.27, city: 'Dubai',         country: 'UAE'         },
    { lat: 41.01, lng: 28.98, city: 'Istanbul',      country: 'Turkey'      },
    { lat:-33.87, lng:151.21, city: 'Sydney',        country: 'Australia'   },
    { lat: 19.08, lng: 72.88, city: 'Mumbai',        country: 'India'       },
    { lat: 31.23, lng:121.47, city: 'Shanghai',      country: 'China'       },
    { lat: 50.45, lng: 30.52, city: 'Kyiv',          country: 'Ukraine'     },
  ];


  // ── Coordinate conversion ─────────────────────────────────────
  /**
   * latLngToVec3
   * Converts latitude/longitude (degrees) to a THREE.Vector3 point
   * on the surface of a sphere with the given radius.
   *
   * The maths: standard spherical-to-Cartesian conversion.
   */
  function latLngToVec3(lat, lng, radius) {
    const phi   = (90 - lat)  * (Math.PI / 180);   // Polar angle from top
    const theta = (lng + 180) * (Math.PI / 180);   // Azimuthal angle

    return new THREE.Vector3(
      -radius * Math.sin(phi) * Math.cos(theta),
       radius * Math.cos(phi),
       radius * Math.sin(phi) * Math.sin(theta)
    );
  }


  // ── Bezier arc between two surface points ─────────────────────
  /**
   * buildArcGeometry
   * Computes a smooth arc (quadratic bezier curve) between two
   * points on the globe surface, lifting through a midpoint above
   * the surface.
   *
   * Returns a THREE.BufferGeometry of line segments.
   */
  function buildArcGeometry(startVec, endVec) {
    // Mid-point of the chord between start and end
    const mid = new THREE.Vector3().addVectors(startVec, endVec).multiplyScalar(0.5);

    // Push the midpoint outward from the sphere centre so the arc curves upward
    const outwardDir = mid.clone().normalize();
    mid.addScaledVector(outwardDir, ARC_HEIGHT);

    // Sample points along the quadratic bezier curve
    const points = [];
    for (let t = 0; t <= 1; t += 1 / ARC_SEGMENTS) {
      // Quadratic Bezier: B(t) = (1-t)²P0 + 2(1-t)tP1 + t²P2
      const p = new THREE.Vector3()
        .addScaledVector(startVec,  (1-t)*(1-t))
        .addScaledVector(mid,       2*(1-t)*t)
        .addScaledVector(endVec,    t*t);
      points.push(p);
    }

    return new THREE.BufferGeometry().setFromPoints(points);
  }


  // ── Pulsing origin marker ─────────────────────────────────────
  /**
   * createOriginMarker
   * Places a small glowing sphere at an attack origin coordinate.
   */
  function createOriginMarker(pos) {
    const geo = new THREE.SphereGeometry(1.4, 8, 8);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff2d55,
      transparent: true,
      opacity: 0.9,
    });
    const sphere = new THREE.Mesh(geo, mat);
    sphere.position.copy(pos);

    // Attach pulse metadata — used in the animation loop
    sphere.userData.pulse = {
      base: 1.0,
      phase: Math.random() * Math.PI * 2,  // Stagger pulses randomly
    };

    scene.add(sphere);
    return sphere;
  }


  // ── Add one attack arc to the scene ──────────────────────────
  /**
   * addAttackArc
   * Picks a random origin, draws an arc to the target (London),
   * adds a marker at origin. Old arcs are removed when MAX_ARCS exceeded.
   *
   * @returns {object} origin data {city, country} for external use
   */
  function addAttackArc() {
    const origin = ATTACK_ORIGINS[Math.floor(Math.random() * ATTACK_ORIGINS.length)];

    // Apply a small jitter so multiple arcs from same city don't overlap exactly
    const jLat = (Math.random() - 0.5) * 4;
    const jLng = (Math.random() - 0.5) * 4;

    const startVec = latLngToVec3(origin.lat + jLat, origin.lng + jLng, EARTH_RADIUS + 1);
    const endVec   = latLngToVec3(TARGET_LAT, TARGET_LNG, EARTH_RADIUS + 1);

    // Build the arc line
    const arcGeo = buildArcGeometry(startVec, endVec);
    const arcMat = new THREE.LineBasicMaterial({
      color: 0xff2d55,
      transparent: true,
      opacity: 0.7,
    });
    const arcLine = new THREE.Line(arcGeo, arcMat);

    // Build the origin marker
    const marker = createOriginMarker(startVec);

    // Group line + marker so we can remove both together
    const group = new THREE.Group();
    group.add(arcLine);
    group.add(marker);
    group.userData = {
      createdAt: Date.now(),
      arcMat,       // Keep reference for opacity fade
      marker,
      origin,
    };

    scene.add(group);
    arcObjects.push(group);

    // Prune oldest arc if we exceed the cap
    if (arcObjects.length > MAX_ARCS) {
      const oldest = arcObjects.shift();
      scene.remove(oldest);
      // Dispose GPU resources to avoid memory leaks
      oldest.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
    }

    return origin;
  }


  // ── Three.js scene setup ──────────────────────────────────────

  function initScene(container) {
    const W = container.clientWidth;
    const H = container.clientHeight;

    // ─ Renderer ─
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,        // Transparent background — panel bg shows through
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H);
    renderer.setClearColor(0x000000, 0);  // Fully transparent clear
    container.appendChild(renderer.domElement);

    // ─ Scene ─
    scene = new THREE.Scene();

    // ─ Camera ─
    camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 2000);
    camera.position.z = 270;

    // ─ Clock (for animation timing) ─
    clock = new THREE.Clock();


    // ─ Star field background ─
    const starGeo = new THREE.BufferGeometry();
    const starPositions = new Float32Array(3000 * 3);
    for (let i = 0; i < starPositions.length; i++) {
      starPositions[i] = (Math.random() - 0.5) * 2000;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.5,
      transparent: true,
      opacity: 0.6,
    });
    scene.add(new THREE.Points(starGeo, starMat));


    // ─ Earth sphere ─
    const earthGeo  = new THREE.SphereGeometry(EARTH_RADIUS, 64, 64);

    // Load the Earth texture from a public CDN
    // If loading fails, we fall back to a simple procedural planet
    const textureLoader = new THREE.TextureLoader();
    textureLoader.crossOrigin = 'anonymous';

    // Using NASA Blue Marble texture (public domain)
    const earthTexture = textureLoader.load(
      'https://unpkg.com/three-globe@2.31.1/example/img/earth-blue-marble.jpg',
      undefined,
      undefined,
      () => {
        // Texture failed to load — use a simple dark-green fallback material
        earth.material = new THREE.MeshPhongMaterial({
          color: 0x1a4a3a,
          shininess: 30,
        });
      }
    );

    const earthMat  = new THREE.MeshPhongMaterial({
      map: earthTexture,
      shininess: 20,
    });

    earth = new THREE.Mesh(earthGeo, earthMat);
    scene.add(earth);


    // ─ Atmospheric glow (additive blending sphere slightly larger than Earth) ─
    const atmGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.025, 64, 64);
    const atmMat = new THREE.ShaderMaterial({
      uniforms: {},
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          // Rim lighting: glow strongest at the edges (where normal ⊥ camera)
          float intensity = pow(0.65 - dot(vNormal, vec3(0,0,1.0)), 3.0);
          gl_FragColor = vec4(0.1, 0.6, 1.0, 1.0) * intensity * 0.8;
        }
      `,
      side: THREE.BackSide,       // Render inside of sphere
      blending: THREE.AdditiveBlending,
      transparent: true,
    });
    atmosphere = new THREE.Mesh(atmGeo, atmMat);
    scene.add(atmosphere);


    // ─ Target marker (London) ─
    const targetVec = latLngToVec3(TARGET_LAT, TARGET_LNG, EARTH_RADIUS + 1.5);
    const tGeo = new THREE.SphereGeometry(2, 8, 8);
    const tMat = new THREE.MeshBasicMaterial({ color: 0x00ff99 });
    const targetMarker = new THREE.Mesh(tGeo, tMat);
    targetMarker.position.copy(targetVec);
    earth.add(targetMarker);    // Added to earth group so it rotates with it


    // ─ Ambient + directional light ─
    scene.add(new THREE.AmbientLight(0x333355, 0.8));
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(500, 200, 300);
    scene.add(sun);
  }


  // ── Animation loop ───────────────────────────────────────────

  function animate() {
    animFrameId = requestAnimationFrame(animate);
    const delta = clock.getDelta();
    const elapsed = clock.getElapsedTime();

    // Auto-rotate the Earth when user isn't dragging
    if (autoRotate) {
      earth.rotation.y      += ROTATION_SPEED;
      atmosphere.rotation.y += ROTATION_SPEED;
    }

    // Pulse arc markers (sine wave scale animation)
    arcObjects.forEach(group => {
      const { marker, arcMat, createdAt } = group.userData;
      const age = (Date.now() - createdAt) / 1000;   // Seconds alive

      // Fade arc out slowly over its lifetime
      if (arcMat) {
        arcMat.opacity = Math.max(0.1, 0.8 - age * 0.025);
      }

      // Pulse the origin marker
      if (marker && marker.userData.pulse) {
        const { phase } = marker.userData.pulse;
        const scale = 1.0 + 0.5 * Math.sin(elapsed * 3 + phase);
        marker.scale.setScalar(scale);
      }
    });

    renderer.render(scene, camera);
  }


  // ── Mouse/touch interaction ───────────────────────────────────

  function initInteraction(container) {
    // Mouse drag to rotate globe
    container.addEventListener('mousedown',  e => {
      isUserDragging = true;
      autoRotate = false;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    });

    document.addEventListener('mousemove', e => {
      if (!isUserDragging) return;
      const dx = e.clientX - prevMouseX;
      const dy = e.clientY - prevMouseY;
      earth.rotation.y      += dx * 0.005;
      earth.rotation.x      += dy * 0.005;
      atmosphere.rotation.y += dx * 0.005;
      atmosphere.rotation.x += dy * 0.005;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    });

    document.addEventListener('mouseup', () => {
      isUserDragging = false;
      // Resume auto-rotate after 3s of inactivity
      setTimeout(() => { autoRotate = true; }, 3000);
    });

    // Touch equivalents
    let prevTouchX = 0, prevTouchY = 0;
    container.addEventListener('touchstart', e => {
      isUserDragging = true;
      autoRotate = false;
      prevTouchX = e.touches[0].clientX;
      prevTouchY = e.touches[0].clientY;
    }, { passive: true });

    container.addEventListener('touchmove', e => {
      if (!isUserDragging) return;
      const dx = e.touches[0].clientX - prevTouchX;
      const dy = e.touches[0].clientY - prevTouchY;
      earth.rotation.y      += dx * 0.005;
      earth.rotation.x      += dy * 0.005;
      atmosphere.rotation.y += dx * 0.005;
      atmosphere.rotation.x += dy * 0.005;
      prevTouchX = e.touches[0].clientX;
      prevTouchY = e.touches[0].clientY;
    }, { passive: true });

    container.addEventListener('touchend', () => {
      isUserDragging = false;
      setTimeout(() => { autoRotate = true; }, 3000);
    });
  }


  // ── Responsive resize ─────────────────────────────────────────

  function handleResize(container) {
    window.addEventListener('resize', () => {
      const W = container.clientWidth;
      const H = container.clientHeight;
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      renderer.setSize(W, H);
    });
  }


  // ── Scheduling new attack arcs ────────────────────────────────

  function scheduleAttacks() {
    function nextAttack() {
      const delay = 2500 + Math.random() * 4500;  // 2.5–7 seconds
      setTimeout(() => {
        addAttackArc();
        nextAttack();
      }, delay);
    }
    nextAttack();
  }


  // ── Public init function ──────────────────────────────────────

  /**
   * initGlobe
   * Entry point — called by dashboard.js instead of initThreatMap().
   * Finds the container div, sets it up, starts the animation.
   */
  function initGlobe() {
    const container = document.getElementById('threat-map');
    if (!container) {
      console.warn('[DarkTrace] #threat-map element not found');
      return;
    }

    // Clear any existing content (removes Leaflet map if still present)
    container.innerHTML = '';

    // Ensure the container has a height (set in style.css)
    // If for some reason it's 0, set a fallback
    if (container.clientHeight < 50) {
      container.style.height = '400px';
    }

    // Build the Three.js scene
    initScene(container);
    initInteraction(container);
    handleResize(container);

    // Seed a few arcs immediately, then schedule ongoing attacks
    for (let i = 0; i < 4; i++) {
      setTimeout(() => addAttackArc(), i * 600);
    }
    scheduleAttacks();

    // Start the render loop
    animate();

    console.log('[DarkTrace] 3D Globe initialised.');
  }


  // Expose only what dashboard.js needs
  return { initGlobe };

})();


// ── Global function alias for dashboard.js ────────────────────
// dashboard.js calls initThreatMap() — we alias it to our new function
// so dashboard.js doesn't need any changes.
function initThreatMap() {
  GlobeModule.initGlobe();
}