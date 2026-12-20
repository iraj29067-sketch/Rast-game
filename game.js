import * as THREE from "https://esm.sh/three@0.170.0";

// 1. صحنه، دوربین و رندر
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090a0f);
scene.fog = new THREE.FogExp2(0x090a0f, 0.055);

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  120
);
camera.position.set(0, 1.7, 6);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
document.body.appendChild(renderer.domElement);

// 2. نورپردازی و چراغ‌قوه
const ambientLight = new THREE.AmbientLight(0x283044, 0.6);
scene.add(ambientLight);

const flashlight = new THREE.SpotLight(0xfff4d6, 4.5, 28, Math.PI / 6, 0.45, 1.2);
flashlight.position.copy(camera.position);
flashlight.target.position.set(0, 1.4, 0);
scene.add(flashlight);
scene.add(flashlight.target);

// 3. زمین و دیوارهای ساده برای تست
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(50, 50),
  new THREE.MeshStandardMaterial({ color: 0x1b1d24, roughness: 0.9 })
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

const wallMat = new THREE.MeshStandardMaterial({ color: 0x2c303a, roughness: 0.85 });
const wallGeo = new THREE.BoxGeometry(8, 4, 0.5);
const wall1 = new THREE.Mesh(wallGeo, wallMat);
wall1.position.set(0, 2, -6);
scene.add(wall1);

// 4. صدا (بدون نیاز به تغییر اسم فایل آپلودشده)
const audioPath = encodeURI("./14. Old Ambience 3 (Basement Door Open).mp3");
const bgm = new Audio(audioPath);
bgm.loop = true;
bgm.volume = 0.45;

let audioStarted = false;
function startAudioOnce() {
  if (audioStarted) return;
  audioStarted = true;
  bgm.play().catch(() => {
    audioStarted = false;
  });
}

window.addEventListener("pointerdown", startAudioOnce, { once: true });
window.addEventListener("keydown", startAudioOnce, { once: true });

// 5. حرکت ساده با WASD / جهت‌نما
const keys = new Set();
window.addEventListener("keydown", (e) => keys.add(e.code));
window.addEventListener("keyup", (e) => keys.delete(e.code));

const moveSpeed = 0.09;
function updateMovement() {
  const forward = new THREE.Vector3();
  camera.getWorldDirection(forward);
  forward.y = 0;
  forward.normalize();

  const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();

  if (keys.has("KeyW") || keys.has("ArrowUp")) camera.position.addScaledVector(forward, moveSpeed);
  if (keys.has("KeyS") || keys.has("ArrowDown")) camera.position.addScaledVector(forward, -moveSpeed);
  if (keys.has("KeyD") || keys.has("ArrowRight")) camera.position.addScaledVector(right, moveSpeed);
  if (keys.has("KeyA") || keys.has("ArrowLeft")) camera.position.addScaledVector(right, -moveSpeed);

  flashlight.position.copy(camera.position);
  const lookTarget = camera.position.clone().add(forward.multiplyScalar(10));
  lookTarget.y = camera.position.y - 0.15;
  flashlight.target.position.copy(lookTarget);
}

// 6. حلقه اصلی
function animate() {
  requestAnimationFrame(animate);
  updateMovement();
  renderer.render(scene, camera);
}
animate();

// 7. ریسایز پنجره
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
