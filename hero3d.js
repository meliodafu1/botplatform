/* Interactive 3D robot for the hero. It follows the cursor while the cursor is over its section. */
(() => {
  const el = document.getElementById('hero3d');
  if (!el || !window.THREE) return;
  const T = THREE;
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); }
  catch { el.hidden = true; return; }               // no WebGL: just hide the model
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  el.appendChild(renderer.domElement);

  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(35, 1, 0.1, 100);
  cam.position.set(0, 0.35, 10.5);

  scene.add(new T.AmbientLight(0xffffff, 0.6));
  const key = new T.DirectionalLight(0xffffff, 1.3); key.position.set(3, 5, 6); scene.add(key);
  const rim = new T.PointLight(0x4f7bff, 60, 0, 2); rim.position.set(-5, 2, -3); scene.add(rim);
  const fill = new T.PointLight(0x22d3ee, 40, 0, 2); fill.position.set(5, -1, 4); scene.add(fill);

  const mat = (color, rough = 0.35, extra = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: 0.08, ...extra });
  const white = mat(0xf4f7ff), blue = mat(0x8fbcf4), light = mat(0xcfe6ff), dark = mat(0x14161c, 0.15);
  const cyan = mat(0x7df3ff, 0.3, { emissive: 0x7df3ff, emissiveIntensity: 1.1 });

  const ball = (m, sx, sy, sz, x, y, z, parent) => {
    const o = new T.Mesh(new T.SphereGeometry(1, 48, 32), m);
    o.scale.set(sx, sy, sz); o.position.set(x, y, z); parent.add(o); return o;
  };

  const robot = new T.Group(); scene.add(robot);
  const rig = new T.Group(); robot.add(rig);

  // head, screen, face
  ball(white, 1.45, 1.15, 1.1, 0, 1.5, 0, rig);
  ball(dark, 1.18, 0.88, 0.5, 0, 1.5, 0.62, rig);
  for (const s of [-1, 1]) {
    const eye = new T.Mesh(new T.TorusGeometry(0.17, 0.05, 12, 32, Math.PI), cyan);
    eye.position.set(0.42 * s, 1.4, 1.12); rig.add(eye);
    ball(blue, 0.32, 0.5, 0.5, 1.55 * s, 1.45, 0, rig);                       // ear pods
    const ant = ball(blue, 0.14, 0.5, 0.14, 1.05 * s, 2.7, 0, rig);           // antennas
    ant.rotation.z = -0.35 * s;
  }

  // body + chest light
  ball(light, 0.95, 1.1, 0.85, 0, -0.35, 0, rig);
  const btn = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.1, 32), cyan);
  btn.rotation.x = Math.PI / 2; btn.position.set(0, -0.05, 0.83); rig.add(btn);
  const ring = new T.Mesh(new T.TorusGeometry(0.25, 0.05, 12, 32), white);
  ring.position.set(0, -0.05, 0.83); rig.add(ring);

  // arms (pivot at the shoulder so they can wave)
  const arms = [-1, 1].map(s => {
    const g = new T.Group(); g.position.set(0.95 * s, 0.1, 0); g.rotation.z = 0.55 * s; rig.add(g);
    ball(white, 0.75, 0.24, 0.24, 0.75 * s, 0, 0, g);
    ball(blue, 0.3, 0.3, 0.3, 1.5 * s, 0, 0, g);
    return g;
  });

  // sizing
  const resize = () => {
    const w = el.clientWidth, h = el.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    cam.position.z = Math.max(10.5, 10.5 / cam.aspect);   // pull back on tall/narrow screens so the arms never get cropped
    cam.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(el); resize();

  // interaction
  // The robot looks toward the cursor while it is inside the model's section; it returns to front when the cursor leaves.
  let ry = 0, rx = 0, mx = 0, my = 0, visible = true;
  const zone = el.closest('.hero') || el;          // the whole hero section, text included
  const clamp = v => Math.max(-1, Math.min(1, v));
  zone.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    mx = clamp((e.clientX - (r.left + r.width / 2)) / (zone.clientWidth / 2));
    my = clamp((e.clientY - (r.top + r.height / 2)) / r.height);
  });
  zone.addEventListener('pointerleave', () => { mx = 0; my = 0; });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(el);

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock = new T.Clock();
  (function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = clock.getElapsedTime();
    ry += (mx * 0.7 - ry) * 0.08;
    rx += (my * 0.35 - rx) * 0.08;
    robot.rotation.set(rx, ry, 0);
    if (!still) {
      rig.position.y = Math.sin(t * 1.6) * 0.12;
      arms[0].rotation.z = -0.55 + Math.sin(t * 2) * 0.12;
      arms[1].rotation.z = 0.55 - Math.sin(t * 2) * 0.12;
      cyan.emissiveIntensity = 1.1 + Math.sin(t * 3) * 0.3;
    }
    renderer.render(scene, cam);
  })();
})();
