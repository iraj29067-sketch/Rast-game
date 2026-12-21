import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js";
import { createAudioSystem } from "./music.js";

window.RastMultiplayerHook = {
  roomId: "neighbor-lobby-01",
  players: new Map(),
  onLocalState: null,
  musicController: null
};

const audio = createAudioSystem();
window.RastMultiplayerHook.musicController = audio;

function makeCanvasTexture(drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  drawFn(ctx, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const grassTex = makeCanvasTexture((ctx, w, h) => {
  ctx.fillStyle = "#2f472c";
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? "#3c5a35" : "#233621";
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 5);
  }
}, 28, 28);

const wallpaperTex = makeCanvasTexture((ctx, w, h) => {
  ctx.fillStyle = "#165363";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(9, 30, 38, 0.35)";
  ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 32) {
    for (let x = 0; x < w; x += 32) {
      ctx.fillStyle = (x + y) % 64 === 0 ? "#85b5ad" : "#cfa05c";
      ctx.beginPath();
      ctx.arc(x + 16, y + 16, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}, 7, 2);

const parquetTex = makeCanvasTexture((ctx, w, h) => {
  ctx.fillStyle = "#5c4230";
  ctx.fillRect(0, 0, w, h);
  const rows = 8;
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    ctx.fillStyle = r % 2 === 0 ? "#664935" : "#513929";
    ctx.fillRect(0, r * rh, w, rh - 2);
    ctx.strokeStyle = "rgba(28, 16, 10, 0.45)";
    ctx.strokeRect(0, r * rh, w, rh);
  }
}, 8, 6);

const stairWoodTex = makeCanvasTexture((ctx, w, h) => {
  ctx.fillStyle = "#5a351e";
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) {
    ctx.fillStyle = y % 32 === 0 ? "#683e24" : "#4d2c18";
    ctx.fillRect(0, y, w, 12);
    ctx.fillStyle = "rgba(24, 12, 6, 0.35)";
    ctx.fillRect(0, y + 12, w, 4);
  }
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = "rgba(255, 210, 160, 0.06)";
    ctx.fillRect(Math.random() * w, Math.random() * h, 18, 2);
  }
}, 2, 2);

const rugTex = makeCanvasTexture((ctx, w, h) => {
  ctx.fillStyle = "#193040";
  ctx.fillRect(0, 0, w, h);
  const cx = w * 0.5, cy = h * 0.5;
  const rings = [
    [118, "#b88244"],
    [102, "#1f4c5e"],
    [76, "#d9ccb7"],
    [54, "#7d382d"],
    [28, "#c79046"]
  ];
  for (const [r, col] of rings) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}, 1, 1);

const roadTex = makeCanvasTexture((ctx, w, h) => {
  ctx.fillStyle = "#252a33";
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2800; i++) {
    const v = 30 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
  ctx.fillStyle = "#d9a944";
  ctx.fillRect(0, h * 0.48, w * 0.55, 8);
}, 24, 1);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0e1622);
scene.fog = new THREE.FogExp2(0x101926, 0.013);

const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.08, 240);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x7aa0cf, 0x2a1d14, 0.68));

const sunLight = new THREE.DirectionalLight(0xffb673, 1.0);
sunLight.position.set(28, 34, 24);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
const d = 38;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
scene.add(sunLight);

const colliders = [];
const drawers = [];

const addBox = (w, h, dBox, x, y, z, matOrColor, collide = true, isStair = false) => {
  const material = matOrColor?.isMaterial
    ? matOrColor
    : new THREE.MeshStandardMaterial({ color: matOrColor, roughness: 0.84, metalness: 0.05 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, dBox), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  if (collide) {
    colliders.push({
      box: new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(x, y, z),
        new THREE.Vector3(w, h, dBox)
      ),
      minY: y - h * 0.5,
      maxY: y + h * 0.5,
      isStair
    });
  }
  return mesh;
};

const brassHandleMat = new THREE.MeshStandardMaterial({ color: 0xf2c96b, metalness: 0.8, roughness: 0.25 });

function addNeighborCabinet(variant, x, floorY, z, rotY, colorHex) {
  const g = new THREE.Group();
  g.position.set(x, floorY, z);
  g.rotation.y = rotY;

  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.65, metalness: 0.06, side: THREE.DoubleSide });
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x2b1b12, roughness: 0.9, side: THREE.DoubleSide });

  const isTall = variant === "tall2";
  const w = isTall ? 1.35 : 1.05;
  const h = isTall ? 2.15 : 1.02;
  const dBox = isTall ? 0.62 : 0.54;
  const wallT = 0.06;

  const back = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.08, wallT), bodyMat);
  back.position.set(0, 0.08 + (h - 0.08) * 0.5, -dBox * 0.5 + wallT * 0.5);
  g.add(back);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, h - 0.08, dBox), bodyMat);
  leftWall.position.set(-w * 0.5 + wallT * 0.5, 0.08 + (h - 0.08) * 0.5, 0);
  g.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, h - 0.08, dBox), bodyMat);
  rightWall.position.set(w * 0.5 - wallT * 0.5, 0.08 + (h - 0.08) * 0.5, 0);
  g.add(rightWall);

  const topCap = new THREE.Mesh(new THREE.BoxGeometry(w, wallT, dBox), bodyMat);
  topCap.position.set(0, h - wallT * 0.5, 0);
  g.add(topCap);

  const midShelf = new THREE.Mesh(new THREE.BoxGeometry(w - wallT * 2, 0.04, dBox - wallT), innerMat);
  midShelf.position.set(0, h * 0.52, -0.02);
  g.add(midShelf);

  const drawerH = (h - 0.24) * 0.5;
  const drawerDepth = dBox - 0.14;
  const drawerW = w - 0.16;

  for (let i = 0; i < 2; i++) {
    const dy = 0.14 + i * (drawerH + 0.05) + drawerH * 0.5;
    const drawerGroup = new THREE.Group();
    drawerGroup.position.set(0, dy, 0);

    const front = new THREE.Mesh(new THREE.BoxGeometry(drawerW, drawerH - 0.04, 0.06), bodyMat);
    front.position.set(0, 0, dBox * 0.5 - 0.02);
    drawerGroup.add(front);

    const dBottom = new THREE.Mesh(new THREE.BoxGeometry(drawerW - 0.06, 0.03, drawerDepth), innerMat);
    dBottom.position.set(0, -(drawerH - 0.04) * 0.5 + 0.02, dBox * 0.5 - drawerDepth * 0.5 - 0.03);
    drawerGroup.add(dBottom);

    const dBack = new THREE.Mesh(new THREE.BoxGeometry(drawerW - 0.06, drawerH - 0.08, 0.03), innerMat);
    dBack.position.set(0, 0, dBox * 0.5 - drawerDepth - 0.03);
    drawerGroup.add(dBack);

    const dLeft = new THREE.Mesh(new THREE.BoxGeometry(0.03, drawerH - 0.08, drawerDepth), innerMat);
    dLeft.position.set(-(drawerW - 0.06) * 0.5, 0, dBox * 0.5 - drawerDepth * 0.5 - 0.03);
    drawerGroup.add(dLeft);

    const dRight = new THREE.Mesh(new THREE.BoxGeometry(0.03, drawerH - 0.08, drawerDepth), innerMat);
    dRight.position.set((drawerW - 0.06) * 0.5, 0, dBox * 0.5 - drawerDepth * 0.5 - 0.03);
    drawerGroup.add(dRight);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(isTall ? 0.28 : 0.22, 0.055, 0.06), brassHandleMat);
    handle.position.set(0, 0, dBox * 0.5 + 0.05);
    drawerGroup.add(handle);

    g.add(drawerGroup);
    drawers.push({
      label: i === 0 ? "کشوی اول" : "کشوی دوم",
      group: drawerGroup,
      open: false,
      progress: 0,
      pullDist: isTall ? 0.44 : 0.36
    });
  }

  scene.add(g);

  const worldBox = new THREE.Box3().setFromCenterAndSize(
    new THREE.Vector3(x, floorY + h * 0.5, z),
    new THREE.Vector3(
      Math.abs(Math.cos(rotY)) * w + Math.abs(Math.sin(rotY)) * dBox,
      h,
      Math.abs(Math.sin(rotY)) * w + Math.abs(Math.cos(rotY)) * dBox
    )
  );
  colliders.push({ box: worldBox, minY: floorY, maxY: floorY + h, isStair: false });
}

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(220, 220),
  new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

addBox(220, 0.14, 9.2, 0, 0.07, 16.4, new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 }), false);
addBox(220, 0.24, 3.3, 0, 0.12, 10.4, 0x7c838e, false);

const wallMat = new THREE.MeshStandardMaterial({ map: wallpaperTex, roughness: 0.82 });
const trimMat = new THREE.MeshStandardMaterial({ color: 0xebe4d8, roughness: 0.74 });
const woodDarkMat = new THREE.MeshStandardMaterial({ map: stairWoodTex, color: 0x7a4729, roughness: 0.76, metalness: 0.04 });
const woodStepMat = new THREE.MeshStandardMaterial({ map: stairWoodTex, color: 0x9b6039, roughness: 0.72, metalness: 0.04 });
const stairTrimMat = new THREE.MeshStandardMaterial({ color: 0x4b2b18, roughness: 0.78, metalness: 0.05 });
const floorMat = new THREE.MeshStandardMaterial({ map: parquetTex, roughness: 0.78 });

const H_W = 24.0;
const H_D = 16.5;
const FRONT_Z = 6.2;
const BACK_Z = -10.3;
const H_CZ = (FRONT_Z + BACK_Z) * 0.5;
const BALCONY_Y = 4.0;
const BALCONY_TOP = BALCONY_Y + 0.18;
const CEILING_Y = 7.7;

addBox(H_W, 0.4, H_D, 0, 0.2, H_CZ, floorMat, false);
const rug = new THREE.Mesh(new THREE.CircleGeometry(2.7, 36), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.92 }));
rug.rotation.x = -Math.PI / 2;
rug.position.set(0.5, 0.42, -1.2);
rug.receiveShadow = true;
scene.add(rug);

addBox(H_W, 0.36, 3.8, 0, BALCONY_Y, BACK_Z + 1.9, floorMat, true);
addBox(4.0, 0.36, 12.7, -10.0, BALCONY_Y, -2.05, floorMat, true);
addBox(4.0, 0.36, 12.7, 10.0, BALCONY_Y, -2.05, floorMat, true);

const RAIL_Z = BACK_Z + 3.8;
addBox(15.6, 0.14, 0.18, 0, BALCONY_TOP + 0.95, RAIL_Z, woodDarkMat, true);
for (let rx = -7.5; rx <= 7.5; rx += 1.05) {
  addBox(0.1, 0.95, 0.1, rx, BALCONY_TOP + 0.47, RAIL_Z, woodDarkMat, false);
}

addBox(9.6, 3.6, 0.5, -7.2, 2.0, FRONT_Z, wallMat);
addBox(9.6, 3.6, 0.5, 7.2, 2.0, FRONT_Z, wallMat);
addBox(4.8, 0.8, 0.5, 0, 3.4, FRONT_Z, wallMat);
addBox(H_W, 7.7, 0.5, 0, 4.0, BACK_Z, wallMat);
addBox(0.5, 7.7, H_D, -12.0, 4.0, H_CZ, wallMat);
addBox(0.5, 7.7, H_D, 12.0, 4.0, H_CZ, wallMat);
addBox(H_W, 3.8, 0.5, 0, 5.8, FRONT_Z, wallMat);

// در زیرزمین با قفل‌های رنگی و زنجیر
const basementDoorGroup = new THREE.Group();
basementDoorGroup.position.set(0, 0.4, BACK_Z + 0.32);

const bFrameMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.78 });
const bDoorMat = new THREE.MeshStandardMaterial({ color: 0x5c3620, roughness: 0.7 });
const bFrameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.75, 0.2), bFrameMat);
bFrameLeft.position.set(-1.05, 1.375, 0);
basementDoorGroup.add(bFrameLeft);
const bFrameRight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.75, 0.2), bFrameMat);
bFrameRight.position.set(1.05, 1.375, 0);
basementDoorGroup.add(bFrameRight);
const bFrameTop = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.2, 0.22), bFrameMat);
bFrameTop.position.set(0, 2.75, 0);
basementDoorGroup.add(bFrameTop);

const bDoorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.92, 2.65, 0.14), bDoorMat);
bDoorPanel.position.set(0, 1.325, -0.02);
basementDoorGroup.add(bDoorPanel);

const lockData = [
  { y: 2.15, color: 0x2f80ed, rot: 0.08 },
  { y: 1.65, color: 0xeb5757, rot: -0.07 },
  { y: 1.15, color: 0xf2c94c, rot: 0.05 },
  { y: 0.65, color: 0x27ae60, rot: -0.06 }
];
const strapMat = new THREE.MeshStandardMaterial({ color: 0x2b303a, metalness: 0.7, roughness: 0.38 });
for (const lk of lockData) {
  const strap = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.11, 0.06), strapMat);
  strap.position.set(0, lk.y, 0.07);
  strap.rotation.z = lk.rot;
  basementDoorGroup.add(strap);

  const lockBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.32, 0.1),
    new THREE.MeshStandardMaterial({ color: lk.color, metalness: 0.45, roughness: 0.32 })
  );
  lockBody.position.set(0, lk.y - 0.04, 0.13);
  basementDoorGroup.add(lockBody);

  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 8, 16, Math.PI), brassHandleMat);
  shackle.position.set(0, lk.y + 0.11, 0.13);
  basementDoorGroup.add(shackle);
}
scene.add(basementDoorGroup);

// دو درِ سفید طبقه بالا
function addUpperRoomDoor(xPos) {
  const g = new THREE.Group();
  g.position.set(xPos, BALCONY_TOP, BACK_Z + 0.32);

  const frameSide = new THREE.BoxGeometry(0.16, 2.55, 0.18);
  const fL = new THREE.Mesh(frameSide, trimMat);
  fL.position.set(-0.78, 1.275, 0);
  g.add(fL);
  const fR = new THREE.Mesh(frameSide, trimMat);
  fR.position.set(0.78, 1.275, 0);
  g.add(fR);
  const fT = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.16, 0.2), woodDarkMat);
  fT.position.set(0, 2.58, 0);
  g.add(fT);

  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.48, 0.1), trimMat);
  panel.position.set(0, 1.24, -0.02);
  g.add(panel);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), brassHandleMat);
  knob.position.set(xPos < 0 ? 0.52 : -0.52, 1.15, 0.08);
  g.add(knob);

  scene.add(g);
}
addUpperRoomDoor(-5.4);
addUpperRoomDoor(5.4);

// ساعت دیواری روی دیوار پشتی
const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 24), trimMat);
clockFace.rotation.x = Math.PI / 2;
clockFace.position.set(0, 4.6, BACK_Z + 0.3);
scene.add(clockFace);

// سقف تیرچوبی و لوستر شاخه‌ای
addBox(H_W + 0.6, 0.35, H_D + 0.6, 0, CEILING_Y, H_CZ, 0x26303d, false);
for (let bx = -10.2; bx <= 10.2; bx += 1.85) {
  addBox(0.28, 0.28, H_D - 0.4, bx, CEILING_Y - 0.22, H_CZ, woodDarkMat, false);
}

const chandelierGroup = new THREE.Group();
chandelierGroup.position.set(0, CEILING_Y - 0.35, -2.2);
const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.9, 12), strapMat);
stem.position.y = -0.45;
chandelierGroup.add(stem);

const hub = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), brassHandleMat);
hub.position.y = -0.9;
chandelierGroup.add(hub);

const bulbMat = new THREE.MeshStandardMaterial({
  color: 0xfff5d6,
  emissive: 0xffd27a,
  emissiveIntensity: 3.2
});
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.06), woodDarkMat);
  arm.position.set(Math.cos(a) * 0.48, -0.9, Math.sin(a) * 0.48);
  arm.rotation.y = -a;
  chandelierGroup.add(arm);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), bulbMat);
  bulb.position.set(Math.cos(a) * 0.95, -0.82, Math.sin(a) * 0.95);
  chandelierGroup.add(bulb);
}
const hallLampLight = new THREE.PointLight(0xffcf82, 22, 26, 1.5);
hallLampLight.position.set(0, -1.1, 0);
chandelierGroup.add(hallLampLight);
scene.add(chandelierGroup);

// کمدهای دوکشو در بالکن با فاصله تمیز از راه‌پله
addNeighborCabinet("tall2", -10.8, BALCONY_TOP, BACK_Z + 0.9, 0, 0x3b96a8);
addNeighborCabinet("small2", 10.8, BALCONY_TOP, BACK_Z + 0.9, 0, 0xe69a28);

// راه‌پله‌های سه‌بعدیِ واقعی با پله‌های مجزا، تیرهای شیب‌دار (Stringers)، ستون‌های زیرین و نرده دوطرفه
const stairZones = [];
const stairStepHeights = [];

function createHandrailSide(group, xPos, zStart, zEnd, yStart, yEnd, postCount, isInnerSide) {
  const run = zStart - zEnd;
  const rise = yEnd - yStart;
  const slopeAngle = Math.atan2(rise, run);
  const railLen = Math.hypot(run, rise) + 0.24;

  // ستون‌های اصلی شروع و پایان (Newels) با تاج گرد کارتونی
  for (const [pz, py] of [[zStart - 0.08, yStart], [zEnd + 0.08, yEnd]]) {
    const newelH = 1.14;
    const newel = new THREE.Mesh(new THREE.BoxGeometry(0.18, newelH, 0.18), stairTrimMat);
    newel.position.set(xPos, py + newelH * 0.5, pz);
    newel.castShadow = true;
    newel.receiveShadow = true;
    group.add(newel);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), woodStepMat);
    cap.scale.set(1, 0.72, 1);
    cap.position.set(xPos, py + newelH + 0.04, pz);
    cap.castShadow = true;
    group.add(cap);
  }

  // تیرهای نرده عمودی (Balusters) با فاصله یکسان
  const balusterCount = postCount * 2;
  for (let i = 1; i < balusterCount; i++) {
    const t = i / balusterCount;
    const pz = THREE.MathUtils.lerp(zStart - 0.08, zEnd + 0.08, t);
    const py = THREE.MathUtils.lerp(yStart, yEnd, t);
    const balH = 0.94;
    const bal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.042, balH, 8),
      isInnerSide ? woodDarkMat : stairTrimMat
    );
    bal.position.set(xPos, py + balH * 0.5, pz);
    bal.castShadow = true;
    bal.receiveShadow = true;
    group.add(bal);
  }

  // نرده میانی باریک برای انسجام سازه‌ای
  const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, railLen - 0.14), stairTrimMat);
  midRail.position.set(xPos, (yStart + yEnd) * 0.5 + 0.46, (zStart + zEnd) * 0.5);
  midRail.rotation.x = slopeAngle;
  midRail.castShadow = true;
  group.add(midRail);

  // دستگیره بالایی شیب‌دار
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.085, railLen), woodStepMat);
  topRail.position.set(xPos, (yStart + yEnd) * 0.5 + 0.98, (zStart + zEnd) * 0.5);
  topRail.rotation.x = slopeAngle;
  topRail.castShadow = true;
  topRail.receiveShadow = true;
  group.add(topRail);
}

function buildStraightStair(centerX, isLeft) {
  const zStart = 3.1;
  const zEnd = RAIL_Z;
  const yStart = 0.4;
  const yEnd = BALCONY_TOP;
  const width = 3.35;
  const steps = 15;
  const run = zStart - zEnd;
  const rise = yEnd - yStart;
  const stepD = run / steps;
  const stepH = rise / steps;
  const slopeAngle = Math.atan2(rise, run);
  const stringerLen = Math.hypot(run, rise) + 0.32;

  const group = new THREE.Group();

  // ۱. تیرهای شیب‌دار کناری و میانی (Open Stringers) — بدون مکعب یا مثلث توپر
  const stringerOffsets = [-width * 0.5 + 0.1, 0, width * 0.5 - 0.1];
  for (const sx of stringerOffsets) {
    const stringer = new THREE.Mesh(
      new THREE.BoxGeometry(sx === 0 ? 0.12 : 0.16, 0.26, stringerLen),
      stairTrimMat
    );
    stringer.position.set(
      centerX + sx,
      (yStart + yEnd) * 0.5 - 0.18,
      (zStart + zEnd) * 0.5
    );
    stringer.rotation.x = slopeAngle;
    stringer.castShadow = true;
    stringer.receiveShadow = true;
    group.add(stringer);
  }

  // ۲. ستون‌های عمودیِ تکیه‌گاه در زیر راه‌پله (ساختار باز و واقعی)
  const supportTs = [0.28, 0.56, 0.82];
  for (const t of supportTs) {
    const pz = THREE.MathUtils.lerp(zStart, zEnd, t);
    const deckY = THREE.MathUtils.lerp(yStart, yEnd, t) - 0.22;
    const postH = Math.max(0.45, deckY - yStart);

    for (const sx of [-width * 0.5 + 0.12, width * 0.5 - 0.12]) {
      const support = new THREE.Mesh(new THREE.BoxGeometry(0.16, postH, 0.16), stairTrimMat);
      support.position.set(centerX + sx, yStart + postH * 0.5, pz);
      support.castShadow = true;
      support.receiveShadow = true;
      group.add(support);
    }

    const crossBrace = new THREE.Mesh(new THREE.BoxGeometry(width - 0.2, 0.11, 0.11), woodDarkMat);
    crossBrace.position.set(centerX, yStart + postH * 0.65, pz);
    crossBrace.castShadow = true;
    group.add(crossBrace);
  }

  // ۳. پله‌های کاملاً مجزا: سطح افقی (Tread) + دماغه (Nosing) + پیشانی عمودی (Riser)
  for (let i = 0; i < steps; i++) {
    const stepTopY = yStart + (i + 1) * stepH;
    const zFront = zStart - i * stepD;
    const zBack = zFront - stepD;
    const zCenter = (zFront + zBack) * 0.5;

    // پیشانی عمودی هر پله
    const riser = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.18, stepH + 0.02, 0.055),
      woodDarkMat
    );
    riser.position.set(centerX, stepTopY - stepH * 0.5, zBack + 0.028);
    riser.castShadow = true;
    riser.receiveShadow = true;
    group.add(riser);

    // سطح افقی مجزا
    const tread = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.04, 0.075, stepD + 0.06),
      woodStepMat
    );
    tread.position.set(centerX, stepTopY - 0.035, zCenter);
    tread.castShadow = true;
    tread.receiveShadow = true;
    group.add(tread);

    // دماغه گردِ لبه پله
    const nosing = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.08, 0.055, 0.075),
      stairTrimMat
    );
    nosing.position.set(centerX, stepTopY - 0.025, zFront - 0.01);
    nosing.castShadow = true;
    group.add(nosing);

    stairStepHeights.push({
      xMin: centerX - width * 0.5 - 0.08,
      xMax: centerX + width * 0.5 + 0.08,
      zMin: zBack - 0.04,
      zMax: zFront + 0.08,
      topY: stepTopY
    });
  }

  // ۴. پاگرد کوچکِ هم‌تراز با لبه بالکن برای اتصال طبیعی
  const landing = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.1, 0.42), woodStepMat);
  landing.position.set(centerX, yEnd - 0.05, zEnd - 0.14);
  landing.castShadow = true;
  landing.receiveShadow = true;
  group.add(landing);

  // ۵. نرده‌های چوبی دوطرفه با پایه‌های عمودی
  const innerRailX = isLeft ? centerX + width * 0.5 - 0.08 : centerX - width * 0.5 + 0.08;
  const outerRailX = isLeft ? centerX - width * 0.5 + 0.08 : centerX + width * 0.5 - 0.08;
  createHandrailSide(group, innerRailX, zStart, zEnd, yStart, yEnd, 7, true);
  createHandrailSide(group, outerRailX, zStart, zEnd, yStart, yEnd, 7, false);

  scene.add(group);

  stairZones.push({
    xMin: centerX - width * 0.5 - 0.12,
    xMax: centerX + width * 0.5 + 0.12,
    zStart,
    zEnd,
    yStart,
    yEnd
  });
}
buildStraightStair(-9.8, true);
buildStraightStair(9.8, false);

// در ورودی اصلی
const doorFrameMat = new THREE.MeshStandardMaterial({ color: 0xeae2d3, roughness: 0.7 });
addBox(0.24, 3.1, 0.42, -2.3, 1.95, FRONT_Z, doorFrameMat, true);
addBox(0.24, 3.1, 0.42, 2.3, 1.95, FRONT_Z, doorFrameMat, true);
addBox(4.8, 0.26, 0.46, 0, 3.42, FRONT_Z, doorFrameMat, true);

const doorPivot = new THREE.Group();
doorPivot.position.set(-2.18, 1.85, FRONT_Z);
const doorWoodMat = new THREE.MeshStandardMaterial({ color: 0x6b3a1e, roughness: 0.62 });
const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(4.32, 2.82, 0.2), doorWoodMat);
doorMesh.position.set(2.16, 0, 0);
doorMesh.castShadow = true;
doorPivot.add(doorMesh);
const doorHandle = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), brassHandleMat);
doorHandle.position.set(3.92, -0.08, 0.18);
doorPivot.add(doorHandle);
scene.add(doorPivot);

// بازیکن و دست اول‌شخص
const playerPos = new THREE.Vector3(0, 1.75, 13.5);
let yaw = 0, pitch = 0, velY = 0, onGround = true;
const keys = {};
let doorWantedOpen = false;
let doorCurrentRot = 0;
let torchOn = true;
let pointerDragging = false, lastX = 0, lastY = 0;

camera.rotation.order = "YXZ";
scene.add(camera);

const viewModel = new THREE.Group();
viewModel.position.set(0.36, -0.34, -0.58);
camera.add(viewModel);

const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xd97724, roughness: 0.78 });
const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.65 });
const metalMat = new THREE.MeshStandardMaterial({ color: 0x2c333d, metalness: 0.75, roughness: 0.32 });
const lensMat = new THREE.MeshStandardMaterial({ color: 0xfff3d1, emissive: 0xffd27d, emissiveIntensity: 3.0 });

const upperSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.18, 10, 16), sleeveMat);
upperSleeve.rotation.set(Math.PI * 0.43, 0.12, -0.18);
upperSleeve.position.set(0.11, -0.11, 0.36);
viewModel.add(upperSleeve);

const forearmSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.16, 10, 16), sleeveMat);
forearmSleeve.rotation.set(Math.PI * 0.49, -0.05, 0.06);
forearmSleeve.position.set(0.055, -0.045, 0.19);
viewModel.add(forearmSleeve);

const palm = new THREE.Mesh(new THREE.SphereGeometry(0.066, 16, 14), skinMat);
palm.scale.set(1.12, 0.65, 1.0);
palm.position.set(0.012, -0.012, 0.055);
viewModel.add(palm);

const thumbPivot = new THREE.Group();
thumbPivot.position.set(-0.036, 0.026, 0.02);
const thumbBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.045, 6, 10), skinMat);
thumbBase.rotation.set(-0.42, 0.12, -0.62);
thumbBase.position.set(-0.01, 0.018, -0.015);
thumbPivot.add(thumbBase);
viewModel.add(thumbPivot);

for (let i = 0; i < 3; i++) {
  const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.052, 6, 10), skinMat);
  finger.rotation.z = Math.PI * 0.48;
  finger.position.set(0.062, 0.008, 0.006 - i * 0.044);
  viewModel.add(finger);
}

const bodyTorch = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.031, 0.28, 16), metalMat);
bodyTorch.rotation.x = Math.PI * 0.5;
bodyTorch.position.set(0, 0.02, -0.08);
viewModel.add(bodyTorch);

const headTorch = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.036, 0.075, 16), metalMat);
headTorch.rotation.x = Math.PI * 0.5;
headTorch.position.set(0, 0.02, -0.24);
viewModel.add(headTorch);

const lensMesh = new THREE.Mesh(new THREE.CircleGeometry(0.046, 16), lensMat);
lensMesh.position.set(0, 0.02, -0.278);
lensMesh.rotation.y = Math.PI;
viewModel.add(lensMesh);

const flashlight = new THREE.SpotLight(0xfff1d4, 28, 42, Math.PI / 6.2, 0.45, 1.25);
flashlight.castShadow = true;
flashlight.position.set(0, 0.02, -0.28);
const torchTarget = new THREE.Object3D();
torchTarget.position.set(0, -0.04, -8);
viewModel.add(flashlight);
viewModel.add(torchTarget);
flashlight.target = torchTarget;

const torchBadge = document.getElementById("torchBadge");
const crosshairEl = document.getElementById("crosshair");
const promptEl = document.getElementById("prompt");

let thumbPressAnim = 0;
function setTorchState(state) {
  torchOn = state;
  flashlight.intensity = torchOn ? 28 : 0;
  lensMat.emissiveIntensity = torchOn ? 3.2 : 0.05;
  torchBadge.textContent = torchOn ? "چراغ‌قوه: روشن" : "چراغ‌قوه: خاموش";
  thumbPressAnim = 1;
}

const raycaster = new THREE.Raycaster();
function findLookedDrawer() {
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const hits = raycaster.intersectObjects(drawers.map((d) => d.group), true);
  if (hits.length > 0 && hits[0].distance < 3.6) {
    let obj = hits[0].object;
    while (obj) {
      const found = drawers.find((dr) => dr.group === obj);
      if (found) return found;
      obj = obj.parent;
    }
  }
  return null;
}

const startOverlay = document.getElementById("startOverlay");
document.getElementById("startBtn").addEventListener("click", () => {
  audio.ensureAudioCtx();
  startOverlay.style.display = "none";
  renderer.domElement.requestPointerLock?.();
  audio.playBgMusic();
});

document.addEventListener("mousemove", (e) => {
  if (document.pointerLockElement === renderer.domElement) {
    yaw -= e.movementX * 0.0022;
    pitch = THREE.MathUtils.clamp(pitch - e.movementY * 0.0022, -1.4, 1.4);
  } else if (pointerDragging) {
    yaw -= (e.clientX - lastX) * 0.004;
    pitch = THREE.MathUtils.clamp(pitch - (e.clientY - lastY) * 0.004, -1.4, 1.4);
    lastX = e.clientX;
    lastY = e.clientY;
  }
});

renderer.domElement.addEventListener("mousedown", (e) => {
  audio.ensureAudioCtx();
  pointerDragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
  if (document.pointerLockElement !== renderer.domElement && startOverlay.style.display === "none") {
    renderer.domElement.requestPointerLock?.();
  }
});
window.addEventListener("mouseup", () => (pointerDragging = false));

window.addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (e.code === "KeyF") {
    audio.ensureAudioCtx();
    setTorchState(!torchOn);
  }
  if (e.code === "KeyE") {
    audio.ensureAudioCtx();
    const dDoor = Math.hypot(playerPos.x - 0, playerPos.z - FRONT_Z);
    if (dDoor < 4.6 && playerPos.y < 3.6) {
      doorWantedOpen = !doorWantedOpen;
      audio.playDoorCreak(doorWantedOpen);
      return;
    }
    const dr = findLookedDrawer();
    if (dr) {
      dr.open = !dr.open;
      audio.playDrawerWoodSound(dr.open);
    }
  }
});
window.addEventListener("keyup", (e) => (keys[e.code] = false));

function computeDoorBox(angleRad, pad = 0.22) {
  const len = 4.32;
  const endX = -2.18 + Math.cos(angleRad) * len;
  const endZ = FRONT_Z - Math.sin(angleRad) * len;
  return new THREE.Box3(
    new THREE.Vector3(Math.min(-2.18, endX) - pad, 0.4, Math.min(FRONT_Z, endZ) - pad),
    new THREE.Vector3(Math.max(-2.18, endX) + pad, 3.22, Math.max(FRONT_Z, endZ) + pad)
  );
}

function isPlayerBlockingDoorClose(nextAngleRad) {
  const nextBox = computeDoorBox(nextAngleRad, 0.34);
  const pBox = new THREE.Box3(
    new THREE.Vector3(playerPos.x - 0.42, playerPos.y - 1.65, playerPos.z - 0.42),
    new THREE.Vector3(playerPos.x + 0.42, playerPos.y + 0.2, playerPos.z + 0.42)
  );
  return pBox.intersectsBox(nextBox);
}

function hitsWorld(pos, eyeHeight) {
  const feetY = pos.y - eyeHeight;
  const box = new THREE.Box3().setFromCenterAndSize(
    new THREE.Vector3(pos.x, feetY + eyeHeight * 0.52, pos.z),
    new THREE.Vector3(0.68, eyeHeight * 0.85, 0.68)
  );
  const doorBox = computeDoorBox(doorCurrentRot, 0.14);
  if (feetY < 3.22 && box.intersectsBox(doorBox)) return true;

  for (const c of colliders) {
    if (c.isStair) continue;
    if (c.maxY <= feetY + 0.45) continue;
    if (box.intersectsBox(c.box)) return true;
  }
  return false;
}

function getStairHeight(x, z, currentFeetY) {
  let matchedHeight = -Infinity;
  for (const step of stairStepHeights) {
    if (x >= step.xMin && x <= step.xMax && z >= step.zMin && z <= step.zMax) {
      if (step.topY <= currentFeetY + 0.45 && step.topY > matchedHeight) {
        matchedHeight = step.topY;
      }
    }
  }
  if (matchedHeight > -Infinity) return matchedHeight;

  for (const st of stairZones) {
    if (x >= st.xMin && x <= st.xMax && z <= st.zStart && z >= st.zEnd) {
      const t = (st.zStart - z) / (st.zStart - st.zEnd);
      const slopeY = THREE.MathUtils.lerp(st.yStart, st.yEnd, THREE.MathUtils.clamp(t, 0, 1));
      if (slopeY <= currentFeetY + 0.45) return slopeY;
    }
  }
  return -Infinity;
}

const clock = new THREE.Clock();
let walkPhase = 0;
let stepAccum = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  const crouching = Boolean(keys["ControlLeft"] || keys["KeyC"]);
  const eyeHeight = crouching ? 1.15 : 1.75;
  const running = Boolean(keys["ShiftLeft"]) && !crouching;
  const speed = (running ? 8.8 : 5.2) * (crouching ? 0.62 : 1);

  const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const move = new THREE.Vector3();
  if (keys["KeyW"]) move.add(forward);
  if (keys["KeyS"]) move.sub(forward);
  if (keys["KeyD"]) move.add(right);
  if (keys["KeyA"]) move.sub(right);

  const isMoving = move.lengthSq() > 0;
  if (isMoving) move.normalize().multiplyScalar(speed * dt);

  const nextX = playerPos.clone().add(new THREE.Vector3(move.x, 0, 0));
  if (!hitsWorld(nextX, eyeHeight)) playerPos.x = nextX.x;

  const nextZ = playerPos.clone().add(new THREE.Vector3(0, 0, move.z));
  if (!hitsWorld(nextZ, eyeHeight)) playerPos.z = nextZ.z;

  if (keys["Space"] && onGround) {
    velY = 6.6;
    onGround = false;
  }
  velY -= 16.5 * dt;
  playerPos.y += velY * dt;

  const currentFeetY = playerPos.y - eyeHeight;
  const insideHouse = Math.abs(playerPos.x) < 11.5 && playerPos.z < FRONT_Z - 0.3 && playerPos.z > BACK_Z + 0.3;

  let floorFeetY = 0;
  if (insideHouse) {
    const stairY = getStairHeight(playerPos.x, playerPos.z, currentFeetY);
    const onBalcony = playerPos.z < RAIL_Z || Math.abs(playerPos.x) > 8.2;
    if (stairY > -Infinity) {
      floorFeetY = stairY;
    } else if (onBalcony && currentFeetY >= 3.2) {
      floorFeetY = BALCONY_TOP;
    } else {
      floorFeetY = 0.4;
    }
  }

  const targetFloorY = floorFeetY + eyeHeight;
  if (playerPos.y <= targetFloorY) {
    playerPos.y = targetFloorY;
    velY = 0;
    onGround = true;
  }

  const targetDoorRot = doorWantedOpen ? -Math.PI * 0.45 : 0;
  const maxStep = (doorWantedOpen ? 4.0 : 2.1) * dt;
  const diff = targetDoorRot - doorCurrentRot;
  const candidateRot = doorCurrentRot + THREE.MathUtils.clamp(diff, -maxStep, maxStep);
  if (doorWantedOpen || !isPlayerBlockingDoorClose(candidateRot)) {
    doorCurrentRot = candidateRot;
  }
  doorPivot.rotation.y = doorCurrentRot;

  for (const dr of drawers) {
    dr.progress = THREE.MathUtils.lerp(dr.progress, dr.open ? 1 : 0, Math.min(1, dt * 8));
    dr.group.position.z = dr.progress * dr.pullDist;
  }

  if (isMoving && onGround) {
    const cadence = running ? 12.5 : 8.2;
    walkPhase += dt * cadence;
    stepAccum += dt * cadence;
    if (stepAccum >= Math.PI) {
      stepAccum -= Math.PI;
      const surface = insideHouse ? "wood" : (playerPos.z > 12.5 ? "road" : "grass");
      audio.playFootstep(surface, running);
    }
  } else {
    stepAccum = Math.PI * 0.65;
  }

  thumbPressAnim = Math.max(0, thumbPressAnim - dt * 4.5);
  const bobX = Math.cos(walkPhase * 0.5) * 0.016;
  const bobY = Math.abs(Math.sin(walkPhase)) * 0.018;

  viewModel.position.set(0.36 + bobX, -0.34 - bobY, -0.58);
  thumbPivot.rotation.x = thumbPressAnim * 0.55;

  camera.position.set(playerPos.x, playerPos.y + bobY * 0.4, playerPos.z);
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;

  const nearDoor = Math.hypot(playerPos.x - 0, playerPos.z - FRONT_Z) < 4.8 && playerPos.y < 3.6;
  const lookedDrawer = !nearDoor ? findLookedDrawer() : null;
  promptEl.style.display = nearDoor || lookedDrawer ? "block" : "none";
  if (nearDoor) promptEl.textContent = doorWantedOpen ? "E - بستن در" : "E - باز کردن در";
  else if (lookedDrawer) promptEl.textContent = lookedDrawer.open ? `E - بستن ${lookedDrawer.label}` : `E - باز کردن ${lookedDrawer.label}`;
  crosshairEl.classList.toggle("active", Boolean(nearDoor || lookedDrawer));

  window.RastMultiplayerHook.onLocalState?.({
    x: playerPos.x,
    y: playerPos.y,
    z: playerPos.z,
    yaw,
    torchOn
  });

  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

animate();
