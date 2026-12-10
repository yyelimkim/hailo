// Lamp page: the Hailo Lamp in 3D (assets/hailo-lamp.glb). Drag to turn it, scroll/pinch to zoom,
// and switch between the two modes: Light (the shade glows) and Warmth (the shade dims, the top ring glows red).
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
  const warmU = { value: 0 };
  // Per-mode targets; the scene eases toward them each frame
  const T = {
    light:  { body: SHADE_ON, shade: 0.68, shadeCol: WARM, ring: 0, inner: 2.8, innerCol: WARM, bloom: 0.32 },
    warmth: { body: SHADE_ON, shade: 0.5, shadeCol: WARM, ring: 6.0, inner: 0.9, innerCol: RED, bloom: 0.3 },   // shade becomes a red-to-pale gradient (shader), the ring lit
  };
  const cur = { shade: 0, ring: 0, inner: 0, bloom: 0.3, shadeCol: WARM.clone(), innerCol: WARM.clone() };

  new GLTFLoader().load('assets/hailo-lamp.glb', (gltf) => {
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
      m.emissive = WARM.clone(); m.color = new THREE.Color(0xEEEFF1);
      // Warmth mode: the shade glows as a vertical gradient, red at the top fading to pale at the bottom.
      // uWarm (0 → 1) blends from the even Light glow to that gradient.
      shade.geometry.computeBoundingBox();
      const bb = shade.geometry.boundingBox;
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uWarm = warmU; sh.uniforms.uY0 = { value: bb.min.y }; sh.uniforms.uY1 = { value: bb.max.y };
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nvarying float vH;\nuniform float uY0, uY1;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = clamp((position.y - uY0) / (uY1 - uY0), 0.0, 1.0);');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vH;\nuniform float uWarm;')
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            float tt = smoothstep(0.0, 1.0, vH);
            vec3 grad = mix(vec3(0.55, 0.45, 0.45) * 0.06, vec3(0.86, 0.15, 0.15) * 0.5, tt);
            totalEmissiveRadiance = mix(totalEmissiveRadiance, grad, uWarm);
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.3, 0.27, 0.27), vec3(0.5, 0.1, 0.1), tt), uWarm);   // bottom stays dim, not white`);
      };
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
    warmU.value += ((mode === 'warmth' ? 1 : 0) - warmU.value) * k;
    cur.shadeCol.lerp(g.shadeCol, k);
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
