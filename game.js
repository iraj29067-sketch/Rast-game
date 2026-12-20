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
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? "#3c5a35" : "#233621";
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 5);
  }
}, 28, 28);

const brickTex = makeCanvasTexture((ctx, w, h) => {
  ctx.fillStyle = "#b8682b";
  ctx.fillRect(0, 0, w, h);
  const rows = 8, cols = 4, bh = h / rows, bw = w / cols;
  ctx.strokeStyle = "rgba(55, 28, 12, 0.45)";
  ctx.lineWidth = 2;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      ctx.fillStyle = (r + c) % 3 === 0 ? "#c87535" : "#a85c24";
      ctx.fillRect(c * bw + offset + 1, r * bh + 1, bw - 2, bh - 2);
      ctx.strokeRect(c * bw + offset, r * bh, bw, bh);
    }
  }
}, 3, 2);

const roadTex = makeCanvasTexture((ctx, w, h) => {
  ctx.fillStyle = "#252a33";
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 3000; i++) {
    const v = 30 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
  ctx.fillStyle = "#d9a944";
  ctx.fillRect(0, h * 0.48, w * 0.55, 8);
}, 24, 1);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x162236);
scene.fog = new THREE.FogExp2(0x18253a, 0.017);

const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.08, 240);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x9ec0eb, 0x3b2c20, 0.95));

const sunLight = new THREE.DirectionalLight(0xffb978, 1.55);
sunLight.position.set(34, 36, 26);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 120;
const d = 32;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const colliders = [];
const drawers = [];

const addBox = (w, h, dBox, x, y, z, matOrColor, collide = true, isStair = false) => {
  const material = matOrColor?.isMaterial
    ? matOrColor
    : new THREE.MeshStandardMaterial({ color: matOrColor, roughness: 0.82, metalness: 0.05 });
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

// کمدهای دوکشو با بدنه توخالی (دیواره چپ، راست، پشت، کف و سقف) + ۲ کشوی جعبه‌ایِ توخالیِ قابل باز شدن
function addNeighborCabinet(variant, x, floorY, z, rotY, colorHex) {
  const g = new THREE.Group();
  g.position.set(x, floorY, z);
  g.rotation.y = rotY;

  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.62, metalness: 0.06, side: THREE.DoubleSide });
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x2b1b12, roughness: 0.88, side: THREE.DoubleSide });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.78 });

  const isTall = variant === "tall2";
  const w = isTall ? 1.35 : 1.05;
  const h = isTall ? 2.15 : 1.02;
  const dBox = isTall ? 0.62 : 0.54;
  const wallT = 0.06;

  // بدنه توخالی (بدون جلوی بسته تا کشوها داخل بروند و فضای داخلی معلوم باشد)
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.08, wallT), bodyMat);
  back.position.set(0, 0.08 + (h - 0.08) * 0.5, -dBox * 0.5 + wallT * 0.5);
  back.castShadow = true;
  g.add(back);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, h - 0.08, dBox), bodyMat);
  leftWall.position.set(-w * 0.5 + wallT * 0.5, 0.08 + (h - 0.08) * 0.5, 0);
  leftWall.castShadow = true;
  g.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, h - 0.08, dBox), bodyMat);
  rightWall.position.set(w * 0.5 - wallT * 0.5, 0.08 + (h - 0.08) * 0.5, 0);
  rightWall.castShadow = true;
  g.add(rightWall);

  const topCap = new THREE.Mesh(new THREE.BoxGeometry(w, wallT, dBox), bodyMat);
  topCap.position.set(0, h - wallT * 0.5, 0);
  topCap.castShadow = true;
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

    // جلوی کشو
    const front = new THREE.Mesh(new THREE.BoxGeometry(drawerW, drawerH - 0.04, 0.06), bodyMat);
    front.position.set(0, 0, dBox * 0.5 - 0.02);
    front.castShadow = true;
    drawerGroup.add(front);

    // کف، دیواره‌ها و پشتِ کشو (وقتی بیرون کشیده شود، عمق واقعی کشو دیده می‌شود)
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

    const border = new THREE.Mesh(new THREE.BoxGeometry(drawerW - 0.14, drawerH - 0.18, 0.03), trimMat);
    border.position.set(0, 0, dBox * 0.5 + 0.015);
    drawerGroup.add(border);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(isTall ? 0.28 : 0.22, 0.055, 0.06), brassHandleMat);
    handle.position.set(0, 0, dBox * 0.5 + 0.05);
    drawerGroup.add(handle);

    g.add(drawerGroup);

    const worldAnchor = new THREE.Vector3(0, floorY + dy, dBox * 0.5 + 0.05)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY)
      .add(new THREE.Vector3(x, 0, z));

    drawers.push({
      label: i === 0 ? "کشوی اول" : "کشوی دوم",
      group: drawerGroup,
      open: false,
      progress: 0,
      pullDist: isTall ? 0.44 : 0.36,
      worldPos: worldAnchor
    });
  }

  for (const px of [-w * 0.38, w * 0.38]) {
    for (const pz of [-dBox * 0.32, dBox * 0.32]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.1), trimMat);
      leg.position.set(px, 0.04, pz);
      g.add(leg);
    }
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
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

addBox(200, 0.14, 9.2, 0, 0.07, 14.2, new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 }), false);
addBox(200, 0.24, 3.3, 0, 0.12, 8.2, 0x7c838e, false);

for (let x = -14; x <= 14; x += 2.2) {
  if (Math.abs(x) < 2.15) continue;
  addBox(0.18, 1.3, 0.18, x, 0.65, 6.5, 0xe8edf2);
}
addBox(11.8, 0.12, 0.2, -8.1, 1.05, 6.5, 0xe8edf2, false);
addBox(11.8, 0.12, 0.2, 8.1, 1.05, 6.5, 0xe8edf2, false);

addBox(0.24, 5.4, 0.24, 5.6, 2.7, 8.9, 0x2b313a);
const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffe4a8, emissive: 0xffb347, emissiveIntensity: 2.2 });
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), bulbMat);
bulb.position.set(5.6, 5.45, 8.9);
scene.add(bulb);
const lampLight = new THREE.PointLight(0xffb454, 32, 26, 1.6);
lampLight.position.set(5.6, 5.2, 8.9);
scene.add(lampLight);

const addTree = (x, z, scale = 1) => {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.92 });
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x2f5a2d, roughness: 0.86 });
  const leafMid = new THREE.MeshStandardMaterial({ color: 0x3f7337, roughness: 0.84 });
  const leafLight = new THREE.MeshStandardMaterial({ color: 0x548c42, roughness: 0.82 });

  const baseMound = new THREE.Mesh(new THREE.CylinderGeometry(0.75 * scale, 1.05 * scale, 0.22 * scale, 10), leafDark);
  baseMound.position.y = 0.1 * scale;
  baseMound.receiveShadow = true;
  g.add(baseMound);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * scale, 0.42 * scale, 3.0 * scale, 10), trunkMat);
  trunk.position.y = 1.5 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const branches = [
    [0.45, 2.35, 0.15, 0.65, 0.55],
    [-0.45, 2.5, -0.15, 0.65, -0.55],
    [0.05, 2.75, 0.45, 0.55, 0.35]
  ];
  for (const [bx, by, bz, len, rz] of branches) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.14 * scale, len * scale, 8), trunkMat);
    br.position.set(bx * scale, by * scale, bz * scale);
    br.rotation.z = rz;
    br.castShadow = true;
    g.add(br);
  }

  const canopy = [
    [0, 3.85, 0, 1.55, leafMid],
    [1.05, 3.35, 0.35, 1.08, leafLight],
    [-1.05, 3.4, -0.3, 1.12, leafDark],
    [0.2, 4.75, -0.25, 1.05, leafLight],
    [-0.35, 4.25, 0.85, 0.92, leafMid],
    [0.65, 4.1, -0.75, 0.95, leafDark]
  ];
  for (const [cx, cy, cz, r, m] of canopy) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), m);
    c.position.set(cx * scale, cy * scale, cz * scale);
    c.castShadow = true;
    c.receiveShadow = true;
    g.add(c);
  }
  scene.add(g);
  colliders.push({
    box: new THREE.Box3().setFromCenterAndSize(
      new THREE.Vector3(x, 1.5, z),
      new THREE.Vector3(0.95 * scale, 3.0, 0.95 * scale)
    ),
    minY: 0,
    maxY: 3.0,
    isStair: false
  });
};
addTree(-11.5, -2.5, 1.2);
addTree(11.2, -3.5, 1.1);
addTree(-9.5, 4.2, 0.92);
addTree(10.4, 3.8, 1.0);

const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.82 });
const trimMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.72 });
const floorMat = new THREE.MeshStandardMaterial({ color: 0x6b4f3b, roughness: 0.78 });
const winMat = new THREE.MeshStandardMaterial({
  color: 0xffcf78,
  emissive: 0xff9d2e,
  emissiveIntensity: 1.15,
  roughness: 0.2
});

addBox(14.4, 0.4, 11.2, 0, 0.2, -2, 0x574132, false);
addBox(10.2, 0.36, 11.2, -1.7, 3.85, -2, floorMat, true);
addBox(4.2, 0.36, 1.5, 5.1, 3.85, 2.65, floorMat, true);
addBox(4.2, 0.36, 1.5, 5.1, 3.85, -6.55, floorMat, true);

addBox(5.2, 3.6, 0.48, -4.4, 2.0, 3.3, brickMat);
addBox(5.2, 3.6, 0.48, 4.4, 2.0, 3.3, brickMat);
addBox(3.6, 0.72, 0.48, 0, 3.46, 3.3, brickMat);
addBox(14.4, 3.6, 0.48, 0, 2.0, -7.3, brickMat);
addBox(0.48, 3.6, 11.2, -6.8, 2.0, -2, brickMat);
addBox(0.48, 3.6, 11.2, 6.8, 2.0, -2, brickMat);

for (const wx of [-4.4, 4.4]) {
  addBox(1.8, 1.35, 0.14, wx, 2.1, 3.55, winMat, false);
  addBox(1.95, 0.14, 0.22, wx, 1.4, 3.58, trimMat, false);
  addBox(1.8, 1.35, 0.14, wx, 5.65, 3.55, winMat, false);
}

addBox(14.4, 3.2, 0.48, 0, 5.6, 3.3, brickMat);
addBox(14.4, 3.2, 0.48, 0, 5.6, -7.3, brickMat);
addBox(0.48, 3.2, 11.2, -6.8, 5.6, -2, brickMat);
addBox(0.48, 3.2, 11.2, 6.8, 5.6, -2, brickMat);

const roof = new THREE.Mesh(
  new THREE.ConeGeometry(11.1, 3.8, 4),
  new THREE.MeshStandardMaterial({ color: 0x35455c, roughness: 0.88 })
);
roof.position.set(0, 9.05, -2);
roof.rotation.y = Math.PI / 4;
roof.scale.set(1.15, 1, 0.86);
roof.castShadow = true;
scene.add(roof);

// کمدهای دوکشو و کوچک دوکشو در طبقه اول و دوم
addNeighborCabinet("tall2", -5.9, 0.4, -5.8, Math.PI * 0.5, 0xe69a28);
addNeighborCabinet("tall2", -2.2, 0.4, -6.65, 0, 0x3b96a8);
addNeighborCabinet("small2", -5.9, 0.4, -2.5, Math.PI * 0.5, 0xd95f43);
addNeighborCabinet("small2", -0.5, 0.4, -6.65, 0, 0x7c5338);

addNeighborCabinet("tall2", -5.9, 4.03, -5.6, Math.PI * 0.5, 0x3b96a8);
addNeighborCabinet("tall2", -2.4, 4.03, -6.65, 0, 0xe69a28);
addNeighborCabinet("small2", -5.9, 4.03, 1.4, Math.PI * 0.5, 0xd95f43);
addNeighborCabinet("small2", 1.8, 4.03, 2.75, Math.PI, 0x4b78a6);

const stairSteps = [];
const stepCount = 14;
for (let i = 0; i < stepCount; i++) {
  const t = i / (stepCount - 1);
  const stepY = 0.56 + t * 3.42;
  const stepZ = 1.8 - t * 6.9;
  addBox(2.2, 0.22, 0.62, 5.05, stepY, stepZ, trimMat, true, true);
  stairSteps.push({
    xMin: 3.85,
    xMax: 6.35,
    zMin: stepZ - 0.42,
    zMax: stepZ + 0.42,
    topY: stepY + 0.11
  });
}
addBox(0.18, 3.5, 7.2, 3.75, 2.15, -1.65, 0x5c3c24, true);
for (let rz = -5.0; rz <= 1.8; rz += 1.35) {
  addBox(0.12, 0.95, 0.12, 3.75, 4.35, rz, trimMat, false);
}
addBox(0.16, 0.1, 7.2, 3.75, 4.82, -1.65, 0x4b2f1d, false);

const doorFrameMat = new THREE.MeshStandardMaterial({ color: 0xeae2d3, roughness: 0.7 });
addBox(0.24, 3.1, 0.42, -1.85, 1.95, 3.3, doorFrameMat, true);
addBox(0.24, 3.1, 0.42, 1.85, 1.95, 3.3, doorFrameMat, true);
addBox(3.95, 0.26, 0.46, 0, 3.42, 3.3, doorFrameMat, true);

const doorPivot = new THREE.Group();
doorPivot.position.set(-1.72, 1.85, 3.3);
const doorWoodMat = new THREE.MeshStandardMaterial({ color: 0x6b3a1e, roughness: 0.62 });
const doorPanelMat = new THREE.MeshStandardMaterial({ color: 0x522a13, roughness: 0.68 });
const brassMat = new THREE.MeshStandardMaterial({ color: 0xe5be63, metalness: 0.82, roughness: 0.28 });

const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(3.38, 2.82, 0.2), doorWoodMat);
doorMesh.position.set(1.69, 0, 0);
doorMesh.castShadow = true;
doorPivot.add(doorMesh);

const topPanel = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.85, 0.06), doorPanelMat);
topPanel.position.set(0.95, 0.68, 0.11);
doorPivot.add(topPanel);
const botPanel = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.95, 0.06), doorPanelMat);
botPanel.position.set(0.95, -0.58, 0.11);
doorPivot.add(botPanel);

const doorWindow = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.25, 0.07), winMat);
doorWindow.position.set(2.38, 0.35, 0.11);
doorPivot.add(doorWindow);

const doorHandle = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), brassMat);
doorHandle.position.set(3.05, -0.08, 0.18);
doorPivot.add(doorHandle);
scene.add(doorPivot);

const playerPos = new THREE.Vector3(0, 1.75, 12.5);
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
const cuffMat = new THREE.MeshStandardMaterial({ color: 0xb45c17, roughness: 0.82 });
const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.65 });
const skinShadowMat = new THREE.MeshStandardMaterial({ color: 0xd8a37b, roughness: 0.72 });
const metalMat = new THREE.MeshStandardMaterial({ color: 0x2c333d, metalness: 0.75, roughness: 0.32 });
const lensMat = new THREE.MeshStandardMaterial({
  color: 0xfff3d1,
  emissive: 0xffd27d,
  emissiveIntensity: 3.0
});

const upperSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.18, 10, 16), sleeveMat);
upperSleeve.rotation.set(Math.PI * 0.43, 0.12, -0.18);
upperSleeve.position.set(0.11, -0.11, 0.36);
viewModel.add(upperSleeve);

const forearmSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.16, 10, 16), sleeveMat);
forearmSleeve.rotation.set(Math.PI * 0.49, -0.05, 0.06);
forearmSleeve.position.set(0.055, -0.045, 0.19);
viewModel.add(forearmSleeve);

const cuffRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.013, 10, 20), cuffMat);
cuffRing.rotation.y = Math.PI * 0.5;
cuffRing.position.set(0.032, -0.02, 0.125);
viewModel.add(cuffRing);

const palm = new THREE.Mesh(new THREE.SphereGeometry(0.066, 16, 14), skinMat);
palm.scale.set(1.12, 0.65, 1.0);
palm.position.set(0.012, -0.012, 0.055);
viewModel.add(palm);

const thumbPivot = new THREE.Group();
thumbPivot.position.set(-0.036, 0.026, 0.02);
const thumbBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.042, 6, 10), skinMat);
thumbBase.rotation.set(-0.42, 0.12, -0.62);
thumbBase.position.set(-0.01, 0.018, -0.015);
thumbPivot.add(thumbBase);

const thumbTipPivot = new THREE.Group();
thumbTipPivot.position.set(-0.022, 0.038, -0.033);
const thumbTip = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.03, 6, 10), skinShadowMat);
thumbTip.rotation.set(0.72, 0, -0.18);
thumbTip.position.set(0.002, 0.005, -0.016);
thumbTipPivot.add(thumbTip);
thumbPivot.add(thumbTipPivot);
viewModel.add(thumbPivot);

for (let i = 0; i < 3; i++) {
  const zOff = 0.006 - i * 0.046;
  const lenScale = i === 2 ? 0.85 : 1.0;
  const fGroup = new THREE.Group();
  fGroup.position.set(0.046, 0.008, zOff);

  const prox = new THREE.Mesh(new THREE.CapsuleGeometry(0.016 * lenScale, 0.032 * lenScale, 6, 10), skinMat);
  prox.rotation.z = Math.PI * 0.44;
  prox.position.set(0.022, 0.014, 0);
  fGroup.add(prox);

  const dist = new THREE.Mesh(new THREE.CapsuleGeometry(0.014 * lenScale, 0.028 * lenScale, 6, 10), skinShadowMat);
  dist.rotation.z = -Math.PI * 0.25;
  dist.position.set(0.036, -0.016, 0);
  fGroup.add(dist);

  viewModel.add(fGroup);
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

const switchBtn = new THREE.Mesh(
  new THREE.BoxGeometry(0.024, 0.018, 0.032),
  new THREE.MeshStandardMaterial({ color: 0xe64833, roughness: 0.4 })
);
switchBtn.position.set(-0.028, 0.045, -0.03);
viewModel.add(switchBtn);

const flashlight = new THREE.SpotLight(0xfff1d4, 34, 36, Math.PI / 6.2, 0.45, 1.25);
flashlight.castShadow = true;
flashlight.shadow.mapSize.set(1024, 1024);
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
  flashlight.intensity = torchOn ? 34 : 0;
  lensMat.emissiveIntensity = torchOn ? 3.2 : 0.05;
  torchBadge.textContent = torchOn ? "چراغ‌قوه: روشن" : "چراغ‌قوه: خاموش";
  thumbPressAnim = 1;
}

// انتخاب کشوی اول یا دوم با Raycast از مرکز دوربین (تا کشوی اول هم راحت باز شود)
const raycaster = new THREE.Raycaster();
function findLookedDrawer() {
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const roots = drawers.map((d) => d.group);
  const hits = raycaster.intersectObjects(roots, true);
  if (hits.length > 0 && hits[0].distance < 3.4) {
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
const startBtn = document.getElementById("startBtn");
startBtn.addEventListener("click", () => {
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
    const dDoor = Math.hypot(playerPos.x - 0, playerPos.z - 3.3);
    if (dDoor < 4.4 && playerPos.y < 3.6) {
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

const clock = new THREE.Clock();
let walkPhase = 0;
let stepAccum = 0;

function computeDoorBox(angleRad, pad = 0.22) {
  const len = 3.38;
  const endX = -1.72 + Math.cos(angleRad) * len;
  const endZ = 3.3 - Math.sin(angleRad) * len;
  return new THREE.Box3(
    new THREE.Vector3(Math.min(-1.72, endX) - pad, 0.4, Math.min(3.3, endZ) - pad),
    new THREE.Vector3(Math.max(-1.72, endX) + pad, 3.22, Math.max(3.3, endZ) + pad)
  );
}

function isPlayerBlockingDoorClose(nextAngleRad) {
  const nextBox = computeDoorBox(nextAngleRad, 0.32);
  const pBox = new THREE.Box3(
    new THREE.Vector3(playerPos.x - 0.4, playerPos.y - 1.65, playerPos.z - 0.4),
    new THREE.Vector3(playerPos.x + 0.4, playerPos.y + 0.2, playerPos.z + 0.4)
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
    if (c.isStair) {
      if (feetY + 0.48 < c.maxY && box.intersectsBox(c.box)) return true;
      continue;
    }
    if (c.maxY <= feetY + 0.45) continue;
    if (box.intersectsBox(c.box)) return true;
  }
  return false;
}

function getStairHeight(x, z, currentFeetY) {
  let best = -Infinity;
  for (const st of stairSteps) {
    if (x >= st.xMin && x <= st.xMax && z >= st.zMin && z <= st.zMax) {
      if (st.topY <= currentFeetY + 0.85 && st.topY > best) best = st.topY;
    }
  }
  return best;
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  const crouching = Boolean(keys["ControlLeft"] || keys["KeyC"]);
  const eyeHeight = crouching ? 1.15 : 1.75;
  const running = Boolean(keys["ShiftLeft"]) && !crouching;
  const speed = (running ? 8.4 : 4.9) * (crouching ? 0.62 : 1);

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
  const insideHouse = Math.abs(playerPos.x) < 6.45 && playerPos.z < 3.05 && playerPos.z > -7.05;
  const inStairWell = playerPos.x >= 3.85 && playerPos.x <= 6.35 && playerPos.z >= -5.6 && playerPos.z <= 2.25;

  let floorFeetY = 0;
  if (insideHouse) {
    if (inStairWell) {
      const stairY = getStairHeight(playerPos.x, playerPos.z, currentFeetY);
      floorFeetY = stairY > -Infinity ? stairY : (currentFeetY >= 3.5 ? 4.03 : 0.4);
    } else {
      floorFeetY = currentFeetY >= 3.5 ? 4.03 : 0.4;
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
    const targetP = dr.open ? 1 : 0;
    dr.progress = THREE.MathUtils.lerp(dr.progress, targetP, Math.min(1, dt * 8));
    dr.group.position.z = dr.progress * dr.pullDist;
  }

  if (isMoving && onGround) {
    const cadence = running ? 12.5 : 8.2;
    walkPhase += dt * cadence;
    stepAccum += dt * cadence;
    if (stepAccum >= Math.PI) {
      stepAccum -= Math.PI;
      const surface = inStairWell || insideHouse ? "wood" : (playerPos.z > 10.5 ? "road" : "grass");
      audio.playFootstep(surface, running);
    }
  } else {
    stepAccum = Math.PI * 0.65;
  }

  thumbPressAnim = Math.max(0, thumbPressAnim - dt * 4.5);

  const bobX = Math.cos(walkPhase * 0.5) * 0.016;
  const bobY = Math.abs(Math.sin(walkPhase)) * (inStairWell && isMoving ? 0.024 : 0.018);

  viewModel.position.set(0.36 + bobX, -0.34 - bobY, -0.58);
  viewModel.rotation.x = THREE.MathUtils.lerp(viewModel.rotation.x, 0, Math.min(1, dt * 10));
  thumbPivot.rotation.x = thumbPressAnim * 0.55;
  thumbTipPivot.rotation.x = thumbPressAnim * 0.35;
  switchBtn.position.y = 0.045 - thumbPressAnim * 0.01;

  camera.position.set(playerPos.x, playerPos.y + bobY * 0.4, playerPos.z);
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;

  const nearDoor = Math.hypot(playerPos.x - 0, playerPos.z - 3.3) < 4.4 && playerPos.y < 3.6;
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
