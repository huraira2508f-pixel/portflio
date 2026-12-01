(function () {
  const host = document.getElementById("stage");
  if (!host) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
  catch (e) { host.classList.add("no-webgl"); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.z = 8;

  scene.add(new THREE.AmbientLight(0x6f9ccc, 0.8));
  const key = new THREE.DirectionalLight(0x7dd8ff, 2.2); key.position.set(4, 5, 6); scene.add(key);
  const rim = new THREE.PointLight(0x2a6fd1, 40, 30); rim.position.set(-5, -3, 3); scene.add(rim);

  const group = new THREE.Group(); scene.add(group);

  // Centre piece: glossy torus knot + cyan wireframe shell
  const knotGeo = new THREE.TorusKnotGeometry(1.15, 0.36, 180, 24);
  const knot = new THREE.Mesh(knotGeo, new THREE.MeshStandardMaterial({ color: 0x1c5fa8, metalness: 0.7, roughness: 0.22 }));
  const knotWire = new THREE.Mesh(knotGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.18 }));
  knotWire.scale.setScalar(1.04);
  group.add(knot, knotWire);

  // Outer wireframe icosahedron and rings
  const ico = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 1), new THREE.MeshBasicMaterial({ color: 0x5aa9e6, wireframe: true, transparent: true, opacity: 0.16 }));
  group.add(ico);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.012, 8, 160), ringMat); ring1.rotation.x = 1.2;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.01, 8, 160), ringMat); ring2.rotation.y = 1.1;
  group.add(ring1, ring2);

  // Orbiting tech labels
  function label(text) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 96;
    const g = c.getContext("2d");
    g.fillStyle = "rgba(255,255,255,0.96)"; g.beginPath(); g.roundRect(4, 4, 248, 88, 22); g.fill();
    g.fillStyle = "#183456"; g.font = "700 44px Manrope, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 128, 50);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
    s.scale.set(1.5, 0.56, 1); return s;
  }
  const tags = ["PHP", "Laravel", "MySQL", "JavaScript", "Bootstrap", "GitHub"].map((t, i) => ({ s: label(t), a: (i / 6) * Math.PI * 2, r: 3.5 + (i % 2) * 0.45, h: (i % 3 - 1) * 0.9 }));
  tags.forEach((t) => group.add(t.s));

  // Small floating solids
  const solids = [
    [new THREE.OctahedronGeometry(0.28), 0x38bdf8, [-3.6, 1.8, 1]],
    [new THREE.BoxGeometry(0.4, 0.4, 0.4), 0x7dd8ff, [3.4, -1.9, 0.5]],
    [new THREE.DodecahedronGeometry(0.3), 0x5aa9e6, [2.8, 2.3, -1]],
    [new THREE.TetrahedronGeometry(0.32), 0x9bdfff, [-2.9, -2.2, 0.8]],
  ].map(([geo, color, p], i) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.3, emissive: color, emissiveIntensity: 0.25 }));
    m.position.set(...p); m.userData.base = p[1]; m.userData.i = i; group.add(m); return m;
  });

  // Particle field
  const N = 700, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 6 + Math.random() * 9, t = Math.random() * Math.PI * 2, p = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(p) * Math.cos(t), r * Math.sin(p) * Math.sin(t), r * Math.cos(p)], i * 3);
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x9bdfff, size: 0.04, transparent: true, opacity: 0.8 }));
  scene.add(stars);

  // Layout: object sits right on desktop, centred and smaller on mobile
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    const wide = w > 992;
    group.position.set(wide ? 2.6 : 0, wide ? 0 : -1.2, 0);
    group.scale.setScalar(wide ? 1 : 0.62);
  }
  new ResizeObserver(resize).observe(host); resize();

  // Mouse + scroll parallax
  const m = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  addEventListener("pointermove", (e) => { m.x = e.clientX / innerWidth - 0.5; m.y = e.clientY / innerHeight - 0.5; });
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = true;
  new IntersectionObserver((e) => (visible = e[0].isIntersecting)).observe(host);

  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    const t = clock.getElapsedTime();
    cur.x += (m.x - cur.x) * 0.05; cur.y += (m.y - cur.y) * 0.05;
    if (!still) {
      knot.rotation.x = knotWire.rotation.x = t * 0.25; knot.rotation.y = knotWire.rotation.y = t * 0.35;
      ico.rotation.y = -t * 0.08; ico.rotation.x = t * 0.05;
      ring1.rotation.z = t * 0.15; ring2.rotation.z = -t * 0.1;
      stars.rotation.y = t * 0.012;
      tags.forEach((o) => { const a = o.a + t * 0.25; o.s.position.set(Math.cos(a) * o.r, o.h + Math.sin(t + o.a) * 0.15, Math.sin(a) * o.r); });
      solids.forEach((s) => { s.rotation.x = t * 0.6; s.rotation.y = t * 0.4; s.position.y = s.userData.base + Math.sin(t * 0.9 + s.userData.i) * 0.25; });
    }
    group.rotation.y = cur.x * 0.9; group.rotation.x = cur.y * 0.6 + scrollY * 0.0008;
    camera.position.x = cur.x * 0.6; camera.position.y = -cur.y * 0.4; camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  frame();
})();
