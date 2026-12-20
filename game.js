import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";

// صحنه، مه و دوربین
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090a0f);
scene.fog = new THREE.FogExp2(0x090a0f, 0.045);

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  120
);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// نورها
const ambientLight = new THREE.AmbientLight(0x4b587a, 0.7);
scene.add(ambientLight);

const ceilingLight = new THREE.PointLight(0xffb454, 18, 16, 1.6);
ceilingLight.position.set(0, 3.6, 0);
ceilingLight.castShadow = true;
scene.add(ceilingLight);

const innerLight = new THREE.PointLight(0xff9b42, 12, 12, 1.7);
innerLight.position.set(0, 3.4, -7.5);
scene.add(innerLight);

// چراغ‌قوه بازیکن (کلید F)
const flashlight = new THREE.SpotLight(0xfff4d6, 26, 24, Math.PI / 6, 0.45, 1.3);
flashlight.castShadow = true;
camera.add(flashlight);
camera.add(flashlight.target);
flashlight.target.position.set(0, 0, -1);
scene.add(camera);

let flashlightOn = true;

// متریال‌ها
const floorMat = new THREE.MeshStandardMaterial({ color: 0x262933, roughness: 0.85, metalness: 0.05 });
const wallMat = new THREE.MeshStandardMaterial({ color: 0x3b4154, roughness: 0.9, metalness: 0.05 });
const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x1c1f29, roughness: 0.95 });
const accentMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.8 });

const colliders = [];

function addBox(w, h, d, x, y, z, mat, collide = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  if (collide) {
    colliders.push(new THREE.Box3().setFromObject(mesh));
  }
  return mesh;
}

// کف و سقف بیرونی/داخلی
addBox(26, 0.4, 26, 0, -0.2, -3, floorMat, false);
addBox(12, 0.3, 10, 0, 4.1, 0, ceilingMat, false);
addBox(10, 0.3, 8, 0, 4.1, -8, ceilingMat, false);

// اتاق اول (ورودی)
addBox(12, 4.2, 0.4, 0, 2.1, 5, wallMat);        // دیوار پشت
addBox(0.4, 4.2, 10, -6, 2.1, 0, wallMat);       // دیوار چپ
addBox(0.4, 4.2, 10, 6, 2.1, 0, wallMat);        // دیوار راست

// دیوار میانی با درگاه باز
addBox(4.4, 4.2, 0.4, -3.8, 2.1, -5, wallMat);
addBox(4.4, 4.2, 0.4, 3.8, 2.1, -5, wallMat);
addBox(3.2, 1.0, 0.4, 0, 3.7, -5, wallMat);

// اتاق دوم (پشت در)
addBox(0.4, 4.2, 8, -5, 2.1, -8, wallMat);
addBox(0.4, 4.2, 8, 5, 2.1, -8, wallMat);
addBox(10.4, 4.2, 0.4, 0, 2.1, -12, wallMat);

// چند جسم تزئینی / میز
addBox(2.2, 0.9, 1.1, -3.4, 0.45, 2.2, accentMat);
addBox(1.4, 1.4, 1.4, 3.2, 0.7, -8.5, accentMat);

// لامپ‌های سقفی نمایی
const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd28a });
const bulb1 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), bulbMat);
bulb1.position.copy(ceilingLight.position);
scene.add(bulb1);

const bulb2 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), bulbMat);
bulb2.position.copy(innerLight.position);
scene.add(bulb2);

// وضعیت بازیکن
const player = {
  pos: new THREE.Vector3(0, 1.7, 3.2),
  velY: 0,
  radius: 0.45,
  yaw: 0,
  pitch: 0,
  onGround: true
};

const keys = {};
window.addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (e.code === "KeyF") {
    flashlightOn = !flashlightOn;
    flashlight.intensity = flashlightOn ? 26 : 0;
  }
  if (e.code === "Space" && player.onGround) {
    player.velY = 6.2;
    player.onGround = false;
  }
});
window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

document.addEventListener("mousemove", (e) => {
  if (document.pointerLockElement !== renderer.domElement) return;
  const sensitivity = 0.0022;
  player.yaw -= e.movementX * sensitivity;
  player.pitch -= e.movementY * sensitivity;
  player.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, player.pitch));
});

function collidesAt(x, z) {
  const box = new THREE.Box3(
    new THREE.Vector3(x - player.radius, 0.2, z - player.radius),
    new THREE.Vector3(x + player.radius, 1.8, z + player.radius)
  );
  for (const c of colliders) {
    if (box.intersectsBox(c)) return true;
  }
  return false;
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  // حرکت افقی
  const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  const move = new THREE.Vector3();

  if (keys["KeyW"] || keys["ArrowUp"]) move.add(forward);
  if (keys["KeyS"] || keys["ArrowDown"]) move.sub(forward);
  if (keys["KeyD"] || keys["ArrowRight"]) move.add(right);
  if (keys["KeyA"] || keys["ArrowLeft"]) move.sub(right);

  if (move.lengthSq() > 0) {
    move.normalize().multiplyScalar(4.4 * dt);
    if (!collidesAt(player.pos.x + move.x, player.pos.z)) player.pos.x += move.x;
    if (!collidesAt(player.pos.x, player.pos.z + move.z)) player.pos.z += move.z;
  }

  // جاذبه و پرش
  player.velY -= 16 * dt;
  player.pos.y += player.velY * dt;
  if (player.pos.y <= 1.7) {
    player.pos.y = 1.7;
    player.velY = 0;
    player.onGround = true;
  }

  // سوسو زدن ملایم چراغ سقفی
  ceilingLight.intensity = 17 + Math.sin(now * 0.012) * 1.4 + (Math.random() - 0.5) * 0.8;

  camera.position.copy(player.pos);
  camera.rotation.order = "YXZ";
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
