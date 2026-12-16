// Lamp page: the Hailo Lamp in 3D. Drag to turn it (no zoom), and switch between the two modes:
// Light (assets/hailo-lamp.glb, the shade glows) and Warmth (the shade from assets/hailo-heat.glb, a baked
// red-to-pale gradient, and the top ring glowing red).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const root = document.querySelector('[data-lamp3d]');
if (root) {
  const canvas = root.querySelector('canvas');
  // Which model: Lamp 1 by default; Lamp 2 (the stand) sets data-model and has no separate heat shade.
  const MODEL = root.dataset.model || 'assets/hailo-lamp.glb';
  const HEAT = root.dataset.heat === 'none' ? null : (root.dataset.heat || 'assets/hailo-heat.glb');
  const BG = 0x000000, RED = new THREE.Color(0xDC2626), WARM = new THREE.Color(0xFFF4E0);
  const SHADE_ON = new THREE.Color(0xEEEFF1), SHADE_OFF = new THREE.Color(0x2a2626);   // shade surface: lit vs dimmed

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NoToneMapping;   // keeps the background pure black

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.enableZoom = false;   // drag only: the page scroll stays the page's
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.6;   // one slow turn about every 40s
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI * 0.62;

  // Light the lamp casts: a point light inside the shade, recoloured per mode
  const inner = new THREE.PointLight(0xffffff, 0, 0, 2);
  scene.add(inner);

  // A very dark floor, just enough to read as ground; its edge fades into the black
  const fade = document.createElement('canvas'); fade.width = fade.height = 256;
  const fg = fade.getContext('2d'), grad = fg.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, '#fff'); grad.addColorStop(0.5, '#999'); grad.addColorStop(1, '#000');   // alphaMap reads brightness
  fg.fillStyle = grad; fg.fillRect(0, 0, 256, 256);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(5, 64), new THREE.MeshBasicMaterial({
    color: 0x262626, transparent: true, alphaMap: new THREE.CanvasTexture(fade), depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.45, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let shade, ring, mode = 'light';
  // Per-mode targets; the scene eases toward them each frame
  const T = {
    light:  { heat: 0, body: SHADE_ON, shade: 0.68, shadeCol: WARM, ring: 0, inner: 2.8, innerCol: WARM, bloom: 0.32 },
    warmth: { heat: 0.45, body: SHADE_ON, shade: 0.5, shadeCol: WARM, ring: 6.0, inner: 0.9, innerCol: RED, bloom: 0.3 },   // the heat model's gradient shade replaces the white one, the ring lit
  };
  let heatShade, shadeMaps = {};
  const cur = { heat: 0, shade: 0, ring: 0, inner: 0, bloom: 0.3, shadeCol: WARM.clone(), innerCol: WARM.clone() };

  new GLTFLoader().load(MODEL, (gltf) => {
    const lamp = gltf.scene;
    lamp.traverse((o) => {
      if (!o.isMesh) return;
      o.material = o.material.clone();
      // three.js strips dots from node names: "light.rd" arrives as "lightrd"
      const n = (o.name + ' ' + (o.parent ? o.parent.name : '')).toLowerCase();
      if (/light\.?rd/.test(n)) shade = o;
      else if (/heat/.test(n)) ring = o;
    });
    if (shade) {
      const m = shade.material;
      shadeMaps = { map: m.map, emissiveMap: m.emissiveMap };
      m.emissive = WARM.clone(); m.color = new THREE.Color(0xEEEFF1);
      m.needsUpdate = true;
    }
    if (ring) {
      // The ring's red pattern only exists as light: off in Light mode (plain grey), glowing red in Warmth
      const m = ring.material;
      m.emissiveMap = m.map; m.map = null; m.color = new THREE.Color(0x3a3a3a);
      m.emissive = RED.clone(); m.needsUpdate = true;
    }

    // Fit: stand it on the floor, frame it
    const box = new THREE.Box3().setFromObject(lamp);
    const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    lamp.position.set(-c.x, -box.min.y, -c.z);
    scene.add(lamp);
    const h = size.y;
    inner.position.set(0, h * 0.6, 0);
    controls.target.set(0, h * 0.48, 0);
    camera.position.set(h * 1.2, h * 1.85, h * 1.5);   // ~36° above, looking down into the shade   // starts close: the lamp fills the panel; high enough to see the ring
    controls.minDistance = h * 0.9;
    controls.maxDistance = h * 4;
    controls.update();
    root.classList.add('is-ready');

    // Warmth mode's shade: the gradient shade from the heat model, placed exactly where the white one is
    if (HEAT) new GLTFLoader().load(HEAT, (g2) => {
      g2.scene.traverse((o) => {
        if (!o.isMesh) return;
        const n = (o.name + ' ' + (o.parent ? o.parent.name : '')).toLowerCase();
        if (/light\.?rd/.test(n)) heatShade = o; else o.visible = false;
      });
      if (!heatShade) return;
      heatShade.visible = false;
      g2.scene.position.copy(lamp.position);
      scene.add(g2.scene);
    });
  });

  // Mode buttons
  const btns = root.querySelectorAll('[data-mode3d]');
  btns.forEach((b) => b.addEventListener('click', () => {
    mode = b.dataset.mode3d;
    btns.forEach((x) => x.setAttribute('aria-pressed', x === b));
    root.dataset.mode = mode;
  }));

  // Stop auto-turn while the user drags; resume after a pause
  let idle;
  controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(idle); });
  controls.addEventListener('end', () => { idle = setTimeout(() => { controls.autoRotate = true; }, 1200); });

  function resize() {
    const w = root.clientWidth, h = root.clientHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(root);
  resize();

  // Only render while on screen
  let visible = false;
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { rootMargin: '100px' }).observe(root);

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05), k = 1 - Math.exp(-dt * 4), t = clock.elapsedTime;
    const g = T[mode];
    cur.shade += (g.shade - cur.shade) * k;
    cur.ring += (g.ring - cur.ring) * k;
    cur.inner += (g.inner - cur.inner) * k;
    cur.bloom += (g.bloom - cur.bloom) * k;
    cur.heat += (g.heat - cur.heat) * k;
    if (shade && heatShade) { shade.visible = mode === 'light'; heatShade.visible = mode === 'warmth'; heatShade.material.emissiveIntensity = cur.heat; }
    cur.shadeCol.lerp(g.shadeCol, k);
    // No separate heat shade (Lamp 2): the shade's own baked red gradient shows only in H mode; O mode is plain white.
    if (shade && !HEAT) {
      const m = shade.material, want = mode === 'warmth';
      if ((m.map === shadeMaps.map) !== want) { m.map = want ? shadeMaps.map : null; m.emissiveMap = want ? shadeMaps.emissiveMap : null; m.needsUpdate = true; }
    }
    cur.innerCol.lerp(g.innerCol, k);
    const breathe = mode === 'warmth' ? 1 + 0.12 * Math.sin(t * 1.6) : 1;   // warmth wavers softly
    if (shade) { shade.material.emissiveIntensity = cur.shade; shade.material.emissive.copy(cur.shadeCol); shade.material.color.lerp(g.body, k); }
    if (ring) ring.material.emissiveIntensity = cur.ring * breathe;
    inner.intensity = cur.inner * breathe;
    inner.color.copy(cur.innerCol);
    bloom.strength = cur.bloom;
    controls.update();
    composer.render();
  });
}
