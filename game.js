import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js";
import { createAudioSystem } from "./music.js";

window.RastMultiplayerHook = {
  roomId: "neighbor-lobby-01",
  players: new Map(),
  onLocalState: null,
  musicController: null,
  inventory: ["flashlight", null, null],
  selectedSlot: 0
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
  ctx.fillStyle = "#195c4e";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(10, 32, 27, 0.52)";
  ctx.lineWidth = 2;
  for (let y = 0; y < h; y += 64) {
    for (let x = 0; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x + 32, y + 4);
      ctx.lineTo(x + 60, y + 32);
      ctx.lineTo(x + 32, y + 60);
      ctx.lineTo(x + 4, y + 32);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = "rgba(190, 224, 198, 0.22)";
      ctx.strokeRect(x + 22, y + 22, 20, 20);
      ctx.strokeStyle = "rgba(10, 32, 27, 0.52)";

      ctx.fillStyle = (x + y) % 128 === 0 ? "#a9d1b2" : "#df9f44";
      ctx.beginPath();
      ctx.arc(x + 32, y + 32, 3.8, 0, Math.PI * 2);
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
scene.fog = new THREE.FogExp2(0x121b26, 0.011);

const camera = new THREE.PerspectiveCamera(88, innerWidth / innerHeight, 0.08, 240);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xa9cde0, 0x3b2416, 0.84));

const sunLight = new THREE.DirectionalLight(0xffbe7d, 1.12);
sunLight.position.set(28, 34, 24);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
const d = 38;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
scene.add(sunLight);

// --- اتصال مولتی‌پلیر WebSocket به Railway ---
const RAST_WS_URL = "wss://rast-server-production.up.railway.app";
let rastSocket = null;
let rastReconnectTimer = null;
let lastStateSentAt = 0;
const remotePlayerMeshes = new Map();

function getOrCreateRemoteMesh(playerId) {
  let mesh = remotePlayerMeshes.get(playerId);
  if (mesh) return mesh;

  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.32, 1.05, 8, 12),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.6 })
  );
  body.position.y = 0.85;
  body.castShadow = true;
  g.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.65 })
  );
  head.position.y = 1.62;
  g.add(head);

  scene.add(g);
  remotePlayerMeshes.set(playerId, g);
  return g;
}

function removeRemoteMesh(playerId) {
  const mesh = remotePlayerMeshes.get(playerId);
  if (mesh) {
    scene.remove(mesh);
    remotePlayerMeshes.delete(playerId);
  }
}

function connectRastMultiplayer() {
  if (rastSocket && (rastSocket.readyState === WebSocket.OPEN || rastSocket.readyState === WebSocket.CONNECTING)) {
    return;
  }

  try {
    rastSocket = new WebSocket(RAST_WS_URL);
  } catch (_) {
    rastReconnectTimer = setTimeout(connectRastMultiplayer, 3000);
    return;
  }

  rastSocket.addEventListener("open", () => {
    rastSocket.send(JSON.stringify({
      type: "join",
      roomId: window.RastMultiplayerHook.roomId
    }));
  });

  rastSocket.addEventListener("message", (event) => {
    try {
      const msg = JSON.parse(event.data);
      const id = msg.playerId || msg.id;
      if (!id) return;

      if (msg.type === "player_leave" || msg.type === "leave") {
        window.RastMultiplayerHook.players.delete(id);
        removeRemoteMesh(id);
        return;
      }

      const st = msg.state || msg;
      if (typeof st.x === "number" && typeof st.y === "number" && typeof st.z === "number") {
        window.RastMultiplayerHook.players.set(id, st);
        const mesh = getOrCreateRemoteMesh(id);
        mesh.position.set(st.x, st.y - 1.72, st.z);
        if (typeof st.yaw === "number") mesh.rotation.y = st.yaw;
      }
    } catch (_) {}
  });

  rastSocket.addEventListener("close", () => {
    clearTimeout(rastReconnectTimer);
    rastReconnectTimer = setTimeout(connectRastMultiplayer, 2500);
  });
}

window.RastMultiplayerHook.onLocalState = (state) => {
  const now = performance.now();
  if (now - lastStateSentAt < 50) return;
  lastStateSentAt = now;

  if (rastSocket && rastSocket.readyState === WebSocket.OPEN) {
    rastSocket.send(JSON.stringify({
      type: "state",
      roomId: window.RastMultiplayerHook.roomId,
      ...state
    }));
  }
};

connectRastMultiplayer();

const colliders = [];
const drawers = [];
const hingedDoors = [];
const worldItems = [];
const sideRooms = [];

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

const addColliderBox = (w, h, dBox, x, y, z, isStair = false) => {
  colliders.push({
    box: new THREE.Box3().setFromCenterAndSize(
      new THREE.Vector3(x, y, z),
      new THREE.Vector3(w, h, dBox)
    ),
    minY: y - h * 0.5,
    maxY: y + h * 0.5,
    isStair
  });
};

const brassHandleMat = new THREE.MeshStandardMaterial({ color: 0xf2c96b, metalness: 0.8, roughness: 0.25 });
const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xd97724, roughness: 0.78 });
const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.65 });
const metalMat = new THREE.MeshStandardMaterial({ color: 0x2c333d, metalness: 0.75, roughness: 0.32 });
const lensMat = new THREE.MeshStandardMaterial({ color: 0xfff3d1, emissive: 0xffd27d, emissiveIntensity: 3.0 });
const strapMat = new THREE.MeshStandardMaterial({ color: 0x252a33, metalness: 0.74, roughness: 0.36 });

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
const woodDarkMat = new THREE.MeshStandardMaterial({ map: stairWoodTex, color: 0x6b3e22, roughness: 0.78, metalness: 0.04 });
const woodStepMat = new THREE.MeshStandardMaterial({ map: stairWoodTex, color: 0x8f5834, roughness: 0.74, metalness: 0.04 });
const stairTrimMat = new THREE.MeshStandardMaterial({ color: 0x3a1f10, roughness: 0.92, metalness: 0.02 });
const floorMat = new THREE.MeshStandardMaterial({ map: parquetTex, roughness: 0.88 });

const LEFT_WALL_X = -14.8;
const RIGHT_WALL_X = 12.0;
const H_W = RIGHT_WALL_X - LEFT_WALL_X;
const H_CX = (LEFT_WALL_X + RIGHT_WALL_X) * 0.5;
const H_D = 16.5;
const FRONT_Z = 6.2;
const BACK_Z = -10.3;
const H_CZ = (FRONT_Z + BACK_Z) * 0.5;
const BALCONY_Y = 4.0;
const BALCONY_TOP = BALCONY_Y + 0.18;
const CEILING_Y = 7.7;

addBox(H_W + 0.6, 0.45, H_D + 0.6, H_CX, 0.22, H_CZ, floorMat, false);
const rug = new THREE.Mesh(new THREE.CircleGeometry(2.7, 36), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.92 }));
rug.rotation.x = -Math.PI / 2;
rug.position.set(0.5, 0.46, -1.2);
rug.receiveShadow = true;
scene.add(rug);

addBox(H_W + 0.4, 0.42, 4.1, H_CX, BALCONY_Y, BACK_Z + 2.0, stairTrimMat, true);

const RAIL_Z = BACK_Z + 3.8;
addBox(15.6, 0.14, 0.18, 0, BALCONY_TOP + 0.95, RAIL_Z, woodDarkMat, true);
for (let rx = -7.5; rx <= 7.5; rx += 1.05) {
  addBox(0.1, 0.95, 0.1, rx, BALCONY_TOP + 0.47, RAIL_Z, woodDarkMat, false);
}

const leftFrontLen = -2.4 - LEFT_WALL_X;
addBox(leftFrontLen, 3.6, 0.55, LEFT_WALL_X + leftFrontLen * 0.5, 2.0, FRONT_Z, wallMat);
const rightFrontLen = RIGHT_WALL_X - 2.4;
addBox(rightFrontLen, 3.6, 0.55, 2.4 + rightFrontLen * 0.5, 2.0, FRONT_Z, wallMat);
addBox(4.8, 0.85, 0.55, 0, 3.4, FRONT_Z, wallMat);
addBox(H_W + 0.6, 8.0, 0.55, H_CX, 4.0, BACK_Z, wallMat);
addBox(0.55, 8.0, H_D + 0.6, LEFT_WALL_X, 4.0, H_CZ, wallMat);
addBox(0.55, 8.0, H_D + 0.6, RIGHT_WALL_X, 4.0, H_CZ, wallMat);
addBox(H_W + 0.6, 4.0, 0.55, H_CX, 5.8, FRONT_Z, wallMat);

const BASEMENT_DOOR_X = -4.2;
const basementDoorGroup = new THREE.Group();
basementDoorGroup.position.set(BASEMENT_DOOR_X, 0.42, BACK_Z + 0.34);

const bFrameMat = new THREE.MeshStandardMaterial({ color: 0x331d11, roughness: 0.78 });
const bDoorMat = new THREE.MeshStandardMaterial({ color: 0x6b3d22, roughness: 0.68 });
const bPanelMat = new THREE.MeshStandardMaterial({ color: 0x4c2916, roughness: 0.75 });
const bFrameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.85, 0.24), bFrameMat);
bFrameLeft.position.set(-1.08, 1.425, 0);
basementDoorGroup.add(bFrameLeft);
const bFrameRight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.85, 0.24), bFrameMat);
bFrameRight.position.set(1.08, 1.425, 0);
basementDoorGroup.add(bFrameRight);
const bFrameTop = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.24, 0.26), bFrameMat);
bFrameTop.position.set(0, 2.84, 0);
basementDoorGroup.add(bFrameTop);

const bDoorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.94, 2.68, 0.14), bDoorMat);
bDoorPanel.position.set(0, 1.34, -0.02);
basementDoorGroup.add(bDoorPanel);

for (const py of [0.72, 2.02]) {
  const recess = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.88, 0.05), bPanelMat);
  recess.position.set(0, py, 0.04);
  basementDoorGroup.add(recess);
}

const lockData = [
  { x: -0.58, y: 2.38, color: 0x2f80ed, rot: 0.18 },
  { x: 0.62, y: 1.96, color: 0xeb5757, rot: -0.22 },
  { x: -0.45, y: 1.38, color: 0xf2c94c, rot: 0.12 },
  { x: 0.54, y: 0.78, color: 0x27ae60, rot: -0.14 }
];
for (const lk of lockData) {
  const strap = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.11, 0.05), strapMat);
  strap.position.set(0, lk.y, 0.068);
  strap.rotation.z = lk.rot * 0.35;
  basementDoorGroup.add(strap);

  const lockGroup = new THREE.Group();
  lockGroup.position.set(lk.x, lk.y, 0.11);
  lockGroup.rotation.z = lk.rot;

  const lockBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.32, 0.06),
    new THREE.MeshStandardMaterial({ color: lk.color, metalness: 0.45, roughness: 0.3 })
  );
  lockBody.position.set(0, -0.04, 0);
  lockGroup.add(lockBody);

  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.024, 8, 16, Math.PI), brassHandleMat);
  shackle.position.set(0, 0.11, 0);
  lockGroup.add(shackle);

  basementDoorGroup.add(lockGroup);
}
scene.add(basementDoorGroup);

const stoveGroup = new THREE.Group();
stoveGroup.position.set(BASEMENT_DOOR_X + 2.45, 0.42, BACK_Z + 0.92);
const stoveMat = new THREE.MeshStandardMaterial({ color: 0x1e242b, metalness: 0.72, roughness: 0.4 });
const stoveTrimMat = new THREE.MeshStandardMaterial({ color: 0x3b444f, metalness: 0.8, roughness: 0.28 });
const emberMat = new THREE.MeshStandardMaterial({ color: 0xff6b1a, emissive: 0xff5500, emissiveIntensity: 2.6 });

const stoveBase = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.22, 1.18), stoveMat);
stoveBase.position.y = 0.11;
stoveBase.castShadow = true;
stoveGroup.add(stoveBase);

const stoveBody = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.82, 1.02), stoveMat);
stoveBody.position.y = 1.13;
stoveBody.castShadow = true;
stoveBody.receiveShadow = true;
stoveGroup.add(stoveBody);

const stoveHood = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 1.12), stoveTrimMat);
stoveHood.position.y = 2.08;
stoveHood.castShadow = true;
stoveGroup.add(stoveHood);

const stoveWindowFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.56, 0.08), stoveTrimMat);
stoveWindowFrame.position.set(0, 0.96, 0.52);
stoveGroup.add(stoveWindowFrame);

const stoveWindow = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.06), emberMat);
stoveWindow.position.set(0, 0.96, 0.55);
stoveGroup.add(stoveWindow);

const fluePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.65, 16), stoveMat);
fluePipe.position.set(0, 3.45, 0);
fluePipe.castShadow = true;
stoveGroup.add(fluePipe);

const flueCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 16), stoveTrimMat);
flueCollar.position.set(0, 2.24, 0);
stoveGroup.add(flueCollar);

const stoveLight = new THREE.PointLight(0xff7838, 9.5, 10.5, 1.6);
stoveLight.position.set(0, 1.05, 1.15);
stoveGroup.add(stoveLight);
scene.add(stoveGroup);
addColliderBox(1.48, 2.15, 1.18, BASEMENT_DOOR_X + 2.45, 1.49, BACK_Z + 0.92);

function addHingedDoor(xPos, floorY, zPos, label, openDir = 1) {
  const g = new THREE.Group();
  g.position.set(xPos, floorY, zPos);

  const frameSide = new THREE.BoxGeometry(0.18, 2.62, 0.22);
  const fL = new THREE.Mesh(frameSide, trimMat);
  fL.position.set(-0.82, 1.31, 0);
  g.add(fL);
  const fR = new THREE.Mesh(frameSide, trimMat);
  fR.position.set(0.82, 1.31, 0);
  g.add(fR);
  const fT = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.2, 0.24), woodDarkMat);
  fT.position.set(0, 2.64, 0);
  g.add(fT);

  const hingeSide = openDir < 0 ? -0.72 : 0.72;
  const pivot = new THREE.Group();
  pivot.position.set(hingeSide, 1.26, -0.02);

  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.46, 2.48, 0.11), trimMat);
  panel.position.set(-hingeSide, 0, 0);
  pivot.add(panel);

  const trimPanelMat = new THREE.MeshStandardMaterial({ color: 0xd9cfc0, roughness: 0.72 });
  for (const py of [-0.58, 0.56]) {
    const sub = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.82, 0.04), trimPanelMat);
    sub.position.set(-hingeSide, py, 0.055);
    pivot.add(sub);
  }

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 12), brassHandleMat);
  knob.position.set(openDir < 0 ? 1.24 : -1.24, -0.09, 0.11);
  pivot.add(knob);

  g.add(pivot);
  scene.add(g);

  hingedDoors.push({
    label,
    worldPos: new THREE.Vector3(xPos, floorY + 1.2, zPos),
    pivot,
    openDir,
    open: false,
    currentRot: 0
  });
}

addHingedDoor(-5.4, BALCONY_TOP, BACK_Z + 0.34, "در کتابخانه", -1);
addHingedDoor(5.4, BALCONY_TOP, BACK_Z + 0.34, "در سالن غذاخوری", 1);

const clockGroup = new THREE.Group();
clockGroup.position.set(0, 6.2, BACK_Z + 0.34);

const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.065, 12, 28), brassHandleMat);
clockGroup.add(clockRim);

const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.08, 28), trimMat);
clockFace.rotation.x = Math.PI / 2;
clockGroup.add(clockFace);

const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 0.04), stairTrimMat);
hourHand.position.set(0.11, 0.09, 0.06);
hourHand.rotation.z = -0.9;
clockGroup.add(hourHand);

const minuteHand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.04), stairTrimMat);
minuteHand.position.set(-0.08, 0.16, 0.07);
minuteHand.rotation.z = 0.45;
clockGroup.add(minuteHand);
scene.add(clockGroup);

const artSpecs = [
  { x: -8.2, y: 6.25, z: BACK_Z + 0.31, w: 1.02, h: 0.76, color: 0x8b4a2b },
  { x: -2.4, y: 6.25, z: BACK_Z + 0.31, w: 1.12, h: 0.8, color: 0x9e7436 },
  { x: 2.5, y: 6.2, z: BACK_Z + 0.31, w: 0.98, h: 0.74, color: 0x6f394c },
  { x: 8.2, y: 6.15, z: BACK_Z + 0.31, w: 1.06, h: 0.76, color: 0x2f6b5d }
];
for (const a of artSpecs) {
  const gArt = new THREE.Group();
  gArt.position.set(a.x, a.y, a.z);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(a.w + 0.14, a.h + 0.14, 0.08), woodDarkMat);
  gArt.add(frame);

  const canvasMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(a.w, a.h),
    new THREE.MeshStandardMaterial({ color: a.color, roughness: 0.72 })
  );
  canvasMesh.position.z = 0.045;
  gArt.add(canvasMesh);

  const innerBorder = new THREE.Mesh(
    new THREE.RingGeometry(Math.min(a.w, a.h) * 0.18, Math.min(a.w, a.h) * 0.24, 4),
    brassHandleMat
  );
  innerBorder.position.z = 0.05;
  gArt.add(innerBorder);
  scene.add(gArt);
}

addBox(H_W + 1.0, 0.42, H_D + 1.0, H_CX, CEILING_Y, H_CZ, 0x26303d, false);
for (let bx = -13.0; bx <= 10.2; bx += 1.85) {
  addBox(0.28, 0.28, H_D - 0.2, bx, CEILING_Y - 0.24, H_CZ, woodDarkMat, false);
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
const hallLampLight = new THREE.PointLight(0xffcf82, 24, 28, 1.45);
hallLampLight.position.set(0, -1.1, 0);
chandelierGroup.add(hallLampLight);
scene.add(chandelierGroup);

const garlandColors = [0xff6b35, 0x38bdf8, 0xfbbf24, 0xf43f5e, 0x34d399];
for (const gz of [-4.6, 1.4]) {
  const cord = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.025, 0.025), strapMat);
  cord.position.set(0, CEILING_Y - 0.65, gz);
  scene.add(cord);

  for (let i = 0; i < 11; i++) {
    const gx = -7.5 + i * 1.5;
    const col = garlandColors[i % garlandColors.length];
    const lampMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.8 });
    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), lampMat);
    lamp.position.set(gx, CEILING_Y - 0.85 - (i % 2) * 0.08, gz);
    scene.add(lamp);

    if (i < 10) {
      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.17, 0.34, 3),
        new THREE.MeshStandardMaterial({ color: garlandColors[(i + 2) % garlandColors.length], roughness: 0.8, side: THREE.DoubleSide })
      );
      flag.rotation.z = Math.PI;
      flag.position.set(gx + 0.75, CEILING_Y - 0.84, gz);
      scene.add(flag);
    }
  }
}

function addLoungeDecor() {
  const sofaFabric = new THREE.MeshStandardMaterial({ color: 0x7c392b, roughness: 0.88 });
  const cushionFabric = new THREE.MeshStandardMaterial({ color: 0x9b4b38, roughness: 0.86 });
  const chairFabric = new THREE.MeshStandardMaterial({ color: 0x2a5b6c, roughness: 0.86 });
  const tableWood = new THREE.MeshStandardMaterial({ map: stairWoodTex, color: 0x8f3a1d, roughness: 0.72 });

  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(4.5, 0.42, -1.3);
  sofaGroup.rotation.y = -Math.PI * 0.5;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.44, 0.96), sofaFabric);
  seat.position.set(0, 0.28, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  sofaGroup.add(seat);

  for (const cx of [-0.72, 0, 0.72]) {
    const cush = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.78), cushionFabric);
    cush.position.set(cx, 0.54, 0.05);
    cush.castShadow = true;
    sofaGroup.add(cush);
  }

  const back = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.82, 0.3), sofaFabric);
  back.position.set(0, 0.68, -0.34);
  back.castShadow = true;
  sofaGroup.add(back);
  for (const ax of [-1.08, 1.08]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.66, 0.96), sofaFabric);
    arm.position.set(ax, 0.4, 0);
    arm.castShadow = true;
    sofaGroup.add(arm);
  }
  for (const [lx, lz] of [[-1.02, -0.38], [1.02, -0.38], [-1.02, 0.38], [1.02, 0.38]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.1, 8), stairTrimMat);
    leg.position.set(lx, 0.05, lz);
    sofaGroup.add(leg);
  }
  scene.add(sofaGroup);
  addColliderBox(1.18, 1.06, 2.38, 4.5, 0.95, -1.3);

  const chairGroup = new THREE.Group();
  chairGroup.position.set(2.4, 0.42, -3.1);
  chairGroup.rotation.y = -0.55;
  const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.16, 0.96), chairFabric);
  cSeat.position.set(0, 0.48, 0);
  cSeat.castShadow = true;
  chairGroup.add(cSeat);
  const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.12, 0.14), tableWood);
  cBack.position.set(0, 1.06, -0.42);
  cBack.castShadow = true;
  chairGroup.add(cBack);
  const cCrown = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.1, 0.18), brassHandleMat);
  cCrown.position.set(0, 1.62, -0.42);
  chairGroup.add(cCrown);
  for (const [lx, lz] of [[-0.42, -0.4], [0.42, -0.4], [-0.42, 0.4], [0.42, 0.4]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.48, 0.11), tableWood);
    leg.position.set(lx, 0.24, lz);
    chairGroup.add(leg);
  }
  scene.add(chairGroup);
  addColliderBox(1.08, 1.35, 1.08, 2.4, 1.09, -3.1);

  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.11, 0.98), tableWood);
  tableTop.position.set(0.7, 0.94, -1.1);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  scene.add(tableTop);
  const tableApron = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.12, 0.8), stairTrimMat);
  tableApron.position.set(0.7, 0.84, -1.1);
  scene.add(tableApron);
  for (const [tx, tz] of [[0.06, -0.72], [1.34, -0.72], [0.06, -1.48], [1.34, -1.48]]) {
    const tLeg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.54, 0.11), stairTrimMat);
    tLeg.position.set(tx, 0.66, tz);
    scene.add(tLeg);
  }
  addColliderBox(1.64, 0.6, 1.0, 0.7, 0.7, -1.1);
}
addLoungeDecor();

addNeighborCabinet("tall2", -10.8, BALCONY_TOP, BACK_Z + 0.9, 0, 0x3b96a8);
addNeighborCabinet("small2", 10.8, BALCONY_TOP, BACK_Z + 0.9, 0, 0xe69a28);

function buildBookshelf(x, y, z, rotY, width = 3.2, height = 4.4, depth = 0.68) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const frame = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), woodDarkMat);
  frame.position.y = height * 0.5;
  frame.castShadow = true;
  frame.receiveShadow = true;
  g.add(frame);

  const bookColors = [0x8b2635, 0x1f5f74, 0xc87d20, 0x2f6b4f, 0x6d3b7d, 0xb84a27];
  for (let s = 0; s < 5; s++) {
    const sy = 0.48 + s * 0.82;
    const recess = new THREE.Mesh(new THREE.BoxGeometry(width - 0.24, 0.58, 0.14), stairTrimMat);
    recess.position.set(0, sy, depth * 0.5 - 0.04);
    g.add(recess);

    const bookCount = 11;
    const bw = (width - 0.36) / bookCount;
    for (let b = 0; b < bookCount; b++) {
      const col = bookColors[(s * 3 + b) % bookColors.length];
      const bh = 0.42 + ((s + b) % 3) * 0.06;
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(bw * 0.82, bh, 0.18),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 })
      );
      book.position.set(
        -(width - 0.36) * 0.5 + (b + 0.5) * bw,
        sy - 0.26 + bh * 0.5,
        depth * 0.5 + 0.02
      );
      book.castShadow = true;
      g.add(book);
    }
  }
  scene.add(g);
  addColliderBox(
    Math.abs(Math.cos(rotY)) * width + Math.abs(Math.sin(rotY)) * depth,
    height,
    Math.abs(Math.sin(rotY)) * width + Math.abs(Math.cos(rotY)) * depth,
    x,
    y + height * 0.5,
    z
  );
}

function buildUpperLibraryHall() {
  const xMin = -18.5;
  const xMax = 0.0;
  const zMin = -24.5;
  const zMax = BACK_Z;
  const w = xMax - xMin;
  const dRoom = zMax - zMin;
  const cx = (xMin + xMax) * 0.5;
  const cz = (zMin + zMax) * 0.5;

  sideRooms.push({ xMin: xMin + 0.45, xMax: xMax - 0.35, zMin: zMin + 0.45, zMax: zMax + 0.5, floorY: BALCONY_TOP });

  addBox(w + 0.4, 0.42, dRoom + 0.4, cx, BALCONY_Y, cz, floorMat, true);
  addBox(w + 0.4, 0.4, dRoom + 0.4, cx, CEILING_Y + 0.6, cz, 0x2f3b4a, false);
  addBox(w + 0.4, 5.2, 0.5, cx, BALCONY_TOP + 2.4, zMin, woodDarkMat);
  addBox(0.5, 5.2, dRoom + 0.4, xMin, BALCONY_TOP + 2.4, cz, woodDarkMat);
  addBox(0.5, 5.2, dRoom + 0.4, xMax, BALCONY_TOP + 2.4, cz, woodDarkMat);

  const doorX = -5.4;
  const doorGap = 2.2;
  const leftSeg = (doorX - doorGap * 0.5) - xMin;
  const rightSeg = xMax - (doorX + doorGap * 0.5);
  if (leftSeg > 0.2) addBox(leftSeg, 5.2, 0.45, xMin + leftSeg * 0.5, BALCONY_TOP + 2.4, zMax, wallMat);
  if (rightSeg > 0.2) addBox(rightSeg, 5.2, 0.45, xMax - rightSeg * 0.5, BALCONY_TOP + 2.4, zMax, wallMat);
  addBox(doorGap, 2.35, 0.45, doorX, BALCONY_TOP + 3.85, zMax, wallMat);

  buildBookshelf(cx - 5.2, BALCONY_TOP, zMin + 0.72, 0, 4.4, 4.4, 0.72);
  buildBookshelf(cx + 0.2, BALCONY_TOP, zMin + 0.72, 0, 4.4, 4.4, 0.72);
  buildBookshelf(cx + 5.6, BALCONY_TOP, zMin + 0.72, 0, 3.8, 4.4, 0.72);
  buildBookshelf(xMin + 0.72, BALCONY_TOP, cz, Math.PI * 0.5, 5.2, 4.4, 0.72);
  buildBookshelf(xMax - 0.72, BALCONY_TOP, cz, -Math.PI * 0.5, 5.2, 4.4, 0.72);

  addBox(3.6, 0.16, 1.6, cx, BALCONY_TOP + 0.88, cz, woodStepMat);
  addColliderBox(3.6, 0.88, 1.6, cx, BALCONY_TOP + 0.44, cz);

  const libLight1 = new THREE.PointLight(0xffe0ad, 36, 34, 1.15);
  libLight1.position.set(cx, BALCONY_TOP + 3.6, cz);
  scene.add(libLight1);
  const libLight2 = new THREE.PointLight(0xffcf87, 24, 24, 1.2);
  libLight2.position.set(doorX, BALCONY_TOP + 2.7, zMax - 2.2);
  scene.add(libLight2);
}

function buildUpperDiningHall() {
  const xMin = 0.0;
  const xMax = 18.8;
  const zMin = -24.5;
  const zMax = BACK_Z;
  const w = xMax - xMin;
  const dRoom = zMax - zMin;
  const cx = (xMin + xMax) * 0.5;
  const cz = (zMin + zMax) * 0.5;

  sideRooms.push({ xMin: xMin + 0.35, xMax: xMax - 0.45, zMin: zMin + 0.45, zMax: zMax + 0.5, floorY: BALCONY_TOP });

  const diningWallMat = new THREE.MeshStandardMaterial({ color: 0x1d5f63, roughness: 0.82 });
  const redRailMat = new THREE.MeshStandardMaterial({ color: 0x9b2822, roughness: 0.74 });
  const tableMat = new THREE.MeshStandardMaterial({ map: stairWoodTex, color: 0x7c311b, roughness: 0.68 });

  addBox(w + 0.4, 0.42, dRoom + 0.4, cx, BALCONY_Y, cz, floorMat, true);
  addBox(w + 0.4, 0.4, dRoom + 0.4, cx, CEILING_Y + 0.6, cz, 0x2f3b4a, false);
  addBox(w + 0.4, 5.2, 0.5, cx, BALCONY_TOP + 2.4, zMin, diningWallMat);
  addBox(0.5, 5.2, dRoom + 0.4, xMin, BALCONY_TOP + 2.4, cz, diningWallMat);
  addBox(0.5, 5.2, dRoom + 0.4, xMax, BALCONY_TOP + 2.4, cz, diningWallMat);

  const doorX = 5.4;
  const doorGap = 2.2;
  const leftSeg = (doorX - doorGap * 0.5) - xMin;
  const rightSeg = xMax - (doorX + doorGap * 0.5);
  if (leftSeg > 0.2) addBox(leftSeg, 5.2, 0.45, xMin + leftSeg * 0.5, BALCONY_TOP + 2.4, zMax, diningWallMat);
  if (rightSeg > 0.2) addBox(rightSeg, 5.2, 0.45, xMax - rightSeg * 0.5, BALCONY_TOP + 2.4, zMax, diningWallMat);
  addBox(doorGap, 2.35, 0.45, doorX, BALCONY_TOP + 3.85, zMax, diningWallMat);

  for (const fx of [cx - 4.8, cx, cx + 4.8]) {
    addBox(1.9, 1.4, 0.14, fx, BALCONY_TOP + 2.8, zMin + 0.36, redRailMat, false);
    addBox(1.55, 1.08, 0.08, fx, BALCONY_TOP + 2.8, zMin + 0.44, 0xd8ad62, false);
  }
  addBox(w - 2.0, 0.18, 0.24, cx, BALCONY_TOP + 1.05, zMin + 0.9, redRailMat, false);
  addBox(w - 2.0, 0.18, 0.24, cx, BALCONY_TOP + 1.05, zMax - 0.9, redRailMat, false);

  addBox(6.0, 0.18, 1.9, cx, BALCONY_TOP + 0.92, cz, tableMat);
  addColliderBox(6.0, 0.92, 1.9, cx, BALCONY_TOP + 0.46, cz);

  const lampStand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.45, 12), brassHandleMat);
  lampStand.position.set(cx - 3.6, BALCONY_TOP + 1.22, cz - 2.4);
  scene.add(lampStand);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.48, 14), bulbMat);
  lampShade.position.set(cx - 3.6, BALCONY_TOP + 1.64, cz - 2.4);
  scene.add(lampShade);

  const diningLight1 = new THREE.PointLight(0xffcb85, 36, 34, 1.15);
  diningLight1.position.set(cx, BALCONY_TOP + 3.6, cz);
  scene.add(diningLight1);
  const diningLight2 = new THREE.PointLight(0xffbe76, 24, 24, 1.2);
  diningLight2.position.set(doorX, BALCONY_TOP + 2.7, zMax - 2.2);
  scene.add(diningLight2);
}

buildUpperLibraryHall();
buildUpperDiningHall();

const stairZones = [];
const stairStepHeights = [];

function createCleanRailSide(group, xPos, zStart, zEnd, yStart, yEnd, isInner) {
  const railH = 0.96;

  for (const [pz, py] of [
    [zStart - 0.12, yStart],
    [zEnd + 0.12, yEnd]
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, railH + 0.18, 0.18), stairTrimMat);
    post.position.set(xPos, py + (railH + 0.18) * 0.5, pz);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), woodStepMat);
    cap.scale.set(1, 0.7, 1);
    cap.position.set(xPos, py + railH + 0.21, pz);
    cap.castShadow = true;
    group.add(cap);
  }

  const postCount = 6;
  for (let i = 1; i <= postCount; i++) {
    const t = i / (postCount + 1);
    const pz = THREE.MathUtils.lerp(zStart - 0.12, zEnd + 0.12, t);
    const py = THREE.MathUtils.lerp(yStart, yEnd, t);
    const bal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.04, railH, 8),
      isInner ? woodDarkMat : stairTrimMat
    );
    bal.position.set(xPos, py + railH * 0.5, pz);
    bal.castShadow = true;
    bal.receiveShadow = true;
    group.add(bal);
  }
}

function buildCleanStair(centerX, isLeft) {
  const zStart = 3.1;
  const zEnd = RAIL_Z;
  const yStart = 0.42;
  const yEnd = BALCONY_TOP;
  const width = 3.4;
  const steps = 18;
  const run = zStart - zEnd;
  const rise = yEnd - yStart;
  const stepD = run / steps;
  const stepH = rise / steps;

  const group = new THREE.Group();

  const landingDepth = 0.45;
  const landing = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.08, landingDepth),
    stairTrimMat
  );
  landing.position.set(centerX, yEnd - 0.04, zEnd - landingDepth * 0.5 + 0.04);
  landing.castShadow = true;
  landing.receiveShadow = true;
  group.add(landing);

  for (let i = 0; i < steps; i++) {
    const stepTopY = yStart + (i + 1) * stepH;
    const zFront = zStart - i * stepD;
    const zBack = zFront - stepD;
    const zCenter = (zFront + zBack) * 0.5;

    const riser = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.24, stepH - 0.04, 0.06),
      woodDarkMat
    );
    riser.position.set(centerX, stepTopY - stepH * 0.5, zBack + 0.03);
    riser.castShadow = true;
    riser.receiveShadow = true;
    group.add(riser);

    const tread = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.075, stepD - 0.03),
      woodStepMat
    );
    tread.position.set(centerX, stepTopY - 0.0375, zCenter);
    tread.castShadow = true;
    tread.receiveShadow = true;
    group.add(tread);

    const nosing = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.02, 0.045, 0.065),
      stairTrimMat
    );
    nosing.position.set(centerX, stepTopY - 0.022, zFront - 0.01);
    group.add(nosing);

    stairStepHeights.push({
      xMin: centerX - width * 0.5 - 0.08,
      xMax: centerX + width * 0.5 + 0.08,
      zMin: zBack - 0.03,
      zMax: zFront + 0.06,
      topY: stepTopY
    });
  }

  const innerRailX = isLeft ? centerX + width * 0.5 - 0.09 : centerX - width * 0.5 + 0.09;
  const outerRailX = isLeft ? centerX - width * 0.5 + 0.09 : centerX + width * 0.5 - 0.09;
  createCleanRailSide(group, innerRailX, zStart, zEnd, yStart, yEnd, true);
  createCleanRailSide(group, outerRailX, zStart, zEnd, yStart, yEnd, false);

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
buildCleanStair(-9.8, true);
buildCleanStair(9.8, false);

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

function createKeyMesh() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 10, 20), brassHandleMat);
  ring.position.set(-0.13, 0, 0);
  g.add(ring);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.042, 0.042), brassHandleMat);
  shaft.position.set(0.08, 0, 0);
  g.add(shaft);
  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.07, 0.042), brassHandleMat);
  tooth1.position.set(0.15, -0.042, 0);
  g.add(tooth1);
  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.055, 0.042), brassHandleMat);
  tooth2.position.set(0.2, -0.035, 0);
  g.add(tooth2);
  return g;
}

function createFlashlightMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.28, 16), metalMat);
  body.rotation.x = Math.PI * 0.5;
  body.position.set(0, 0, -0.02);
  g.add(body);

  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.038, 0.08, 16), metalMat);
  head.rotation.x = Math.PI * 0.5;
  head.position.set(0, 0, -0.18);
  g.add(head);

  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.048, 16), lensMat);
  lens.position.set(0, 0, -0.221);
  lens.rotation.y = Math.PI;
  g.add(lens);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.06, 16), strapMat);
  grip.rotation.x = Math.PI * 0.5;
  grip.position.set(0, 0, 0.05);
  g.add(grip);

  return g;
}

function spawnWorldItem(type, pos, vel = new THREE.Vector3()) {
  const mesh = type === "key" ? createKeyMesh() : createFlashlightMesh();
  mesh.position.copy(pos);
  if (type === "key") {
    mesh.rotation.set(Math.PI * 0.5, 0, Math.random() * Math.PI);
  } else {
    mesh.rotation.set(0, Math.random() * Math.PI, Math.PI * 0.5);
  }
  mesh.castShadow = true;
  scene.add(mesh);
  worldItems.push({
    type,
    label: type === "key" ? "کلید طلایی" : "چراغ‌قوه",
    mesh,
    vel: vel.clone(),
    grounded: false
  });
}

spawnWorldItem("key", new THREE.Vector3(0.7, 1.06, -1.1));

const playerPos = new THREE.Vector3(0, 1.72, 13.5);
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

const torchGroup = new THREE.Group();
const bodyTorch = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.031, 0.28, 16), metalMat);
bodyTorch.rotation.x = Math.PI * 0.5;
bodyTorch.position.set(0, 0.02, -0.08);
torchGroup.add(bodyTorch);

const headTorch = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.036, 0.075, 16), metalMat);
headTorch.rotation.x = Math.PI * 0.5;
headTorch.position.set(0, 0.02, -0.24);
torchGroup.add(headTorch);

const lensMesh = new THREE.Mesh(new THREE.CircleGeometry(0.046, 16), lensMat);
lensMesh.position.set(0, 0.02, -0.278);
lensMesh.rotation.y = Math.PI;
torchGroup.add(lensMesh);
viewModel.add(torchGroup);

const heldKeyMesh = createKeyMesh();
heldKeyMesh.scale.setScalar(0.95);
heldKeyMesh.position.set(0.01, 0.03, -0.14);
heldKeyMesh.rotation.set(0.08, Math.PI * 0.5, -0.12);
heldKeyMesh.visible = false;
viewModel.add(heldKeyMesh);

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

const itemIcons = { flashlight: "🔦", key: "🔑" };
function syncHotbarHud() {
  const slots = document.querySelectorAll("#hotbarHud .slot");
  const inv = window.RastMultiplayerHook.inventory;
  const activeIdx = window.RastMultiplayerHook.selectedSlot;
  slots.forEach((el, idx) => {
    el.classList.toggle("active", idx === activeIdx);
    const iconEl = el.querySelector(".slot-icon");
    if (iconEl) iconEl.textContent = itemIcons[inv[idx]] || "";
  });
}

let thumbPressAnim = 0;
function setTorchState(state) {
  torchOn = state;
  const activeItem = window.RastMultiplayerHook.inventory[window.RastMultiplayerHook.selectedSlot];
  flashlight.intensity = torchOn && activeItem === "flashlight" ? 28 : 0;
  lensMat.emissiveIntensity = torchOn ? 3.2 : 0.05;
  torchBadge.textContent = torchOn ? "چراغ‌قوه: روشن" : "چراغ‌قوه: خاموش";
  thumbPressAnim = 1;
}

function selectHotbarSlot(index) {
  const clamped = ((index % 3) + 3) % 3;
  window.RastMultiplayerHook.selectedSlot = clamped;
  const item = window.RastMultiplayerHook.inventory[clamped];
  torchGroup.visible = item === "flashlight";
  heldKeyMesh.visible = item === "key";
  flashlight.intensity = item === "flashlight" && torchOn ? 28 : 0;
  syncHotbarHud();
}
selectHotbarSlot(0);

function dropSelectedItem() {
  const inv = window.RastMultiplayerHook.inventory;
  const idx = window.RastMultiplayerHook.selectedSlot;
  const item = inv[idx];
  if (!item) return;

  inv[idx] = null;
  const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
  const dropPos = playerPos.clone().addScaledVector(forward, 1.0);
  dropPos.y -= 0.4;
  const dropVel = forward.multiplyScalar(1.4);
  dropVel.y = -0.5;
  spawnWorldItem(item, dropPos, dropVel);
  selectHotbarSlot(idx);
}

function pickupWorldItem(itemObj) {
  const inv = window.RastMultiplayerHook.inventory;
  let targetSlot = inv.findIndex((v) => v === null);
  if (targetSlot === -1) return false;
  inv[targetSlot] = itemObj.type;
  scene.remove(itemObj.mesh);
  const idx = worldItems.indexOf(itemObj);
  if (idx !== -1) worldItems.splice(idx, 1);
  selectHotbarSlot(targetSlot);
  return true;
}

const raycaster = new THREE.Raycaster();
function findLookedWorldItem() {
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const meshes = worldItems.map((w) => w.mesh);
  const hits = raycaster.intersectObjects(meshes, true);
  if (hits.length > 0 && hits[0].distance < 2.8) {
    let obj = hits[0].object;
    while (obj) {
      const found = worldItems.find((w) => w.mesh === obj);
      if (found) return found;
      obj = obj.parent;
    }
  }
  return null;
}

function findLookedDrawer() {
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const hits = raycaster.intersectObjects(drawers.map((d) => d.group), true);
  if (hits.length > 0 && hits[0].distance < 2.6) {
    let obj = hits[0].object;
    while (obj) {
      const found = drawers.find((dr) => dr.group === obj);
      if (found) return found;
      obj = obj.parent;
    }
  }
  return null;
}

function findNearbyHingedDoor() {
  for (const hd of hingedDoors) {
    if (playerPos.distanceTo(hd.worldPos) < 2.8) return hd;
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

window.addEventListener("wheel", (e) => {
  const dir = e.deltaY > 0 ? 1 : -1;
  selectHotbarSlot(window.RastMultiplayerHook.selectedSlot + dir);
}, { passive: true });

window.addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (e.code === "Digit1") selectHotbarSlot(0);
  if (e.code === "Digit2") selectHotbarSlot(1);
  if (e.code === "Digit3") selectHotbarSlot(2);
  if (e.code === "KeyG") {
    dropSelectedItem();
  }
  if (e.code === "KeyF") {
    audio.ensureAudioCtx();
    if (window.RastMultiplayerHook.inventory[window.RastMultiplayerHook.selectedSlot] !== "flashlight") {
      const fIdx = window.RastMultiplayerHook.inventory.indexOf("flashlight");
      if (fIdx !== -1) selectHotbarSlot(fIdx);
    }
    setTorchState(!torchOn);
  }
  if (e.code === "KeyE") {
    audio.ensureAudioCtx();
    const lookedItem = findLookedWorldItem();
    if (lookedItem && pickupWorldItem(lookedItem)) {
      return;
    }
    const nearLockedDoor = Math.hypot(playerPos.x - BASEMENT_DOOR_X, playerPos.z - (BACK_Z + 0.34)) < 2.8 && playerPos.y < 3.6;
    if (nearLockedDoor) return;

    const dDoor = Math.hypot(playerPos.x - 0, playerPos.z - FRONT_Z);
    if (dDoor < 2.6 && playerPos.y < 3.6) {
      doorWantedOpen = !doorWantedOpen;
      audio.playDoorCreak(doorWantedOpen);
      return;
    }
    const hDoor = findNearbyHingedDoor();
    if (hDoor) {
      hDoor.open = !hDoor.open;
      audio.playDoorCreak(hDoor.open);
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
    new THREE.Vector3(playerPos.x - 0.36, playerPos.y - 1.65, playerPos.z - 0.36),
    new THREE.Vector3(playerPos.x + 0.36, playerPos.y + 0.2, playerPos.z + 0.36)
  );
  return pBox.intersectsBox(nextBox);
}

function hitsWorld(pos, eyeHeight) {
  const feetY = pos.y - eyeHeight;
  const box = new THREE.Box3().setFromCenterAndSize(
    new THREE.Vector3(pos.x, feetY + eyeHeight * 0.52, pos.z),
    new THREE.Vector3(0.56, eyeHeight * 0.85, 0.56)
  );
  const doorBox = computeDoorBox(doorCurrentRot, 0.14);
  if (feetY < 3.22 && box.intersectsBox(doorBox)) return true;

  for (const c of colliders) {
    if (c.isStair) continue;
    if (c.maxY <= feetY + 0.38) continue;
    if (box.intersectsBox(c.box)) return true;
  }
  return false;
}

function getStairHeight(x, z, currentFeetY) {
  let matchedHeight = -Infinity;
  for (const step of stairStepHeights) {
    if (x >= step.xMin && x <= step.xMax && z >= step.zMin && z <= step.zMax) {
      if (step.topY <= currentFeetY + 0.65 && step.topY > matchedHeight) {
        matchedHeight = step.topY;
      }
    }
  }
  if (matchedHeight > -Infinity) return matchedHeight;

  for (const st of stairZones) {
    if (x >= st.xMin && x <= st.xMax && z <= st.zStart && z >= st.zEnd) {
      const t = (st.zStart - z) / (st.zStart - st.zEnd);
      const slopeY = THREE.MathUtils.lerp(st.yStart, st.yEnd, THREE.MathUtils.clamp(t, 0, 1));
      if (slopeY <= currentFeetY + 0.65) return slopeY;
    }
  }
  return -Infinity;
}

function findSideRoomFloor(x, z) {
  for (const rm of sideRooms) {
    if (x >= rm.xMin && x <= rm.xMax && z >= rm.zMin && z <= rm.zMax) {
      return rm.floorY;
    }
  }
  return null;
}

const clock = new THREE.Clock();
let walkPhase = 0;
let stepAccum = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  const crouching = Boolean(keys["ControlLeft"] || keys["KeyC"]);
  const eyeHeight = crouching ? 1.15 : 1.72;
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
  const insideHouse =
    playerPos.x > LEFT_WALL_X + 0.3 &&
    playerPos.x < RIGHT_WALL_X - 0.3 &&
    playerPos.z < FRONT_Z - 0.25 &&
    playerPos.z > BACK_Z + 0.25;

  const sideRoomFloor = findSideRoomFloor(playerPos.x, playerPos.z);
  let floorFeetY = 0;
  if (insideHouse) {
    const stairY = getStairHeight(playerPos.x, playerPos.z, currentFeetY);
    const onBalcony = playerPos.z < RAIL_Z || Math.abs(playerPos.x) > 8.2;
    if (stairY > -Infinity) {
      floorFeetY = stairY;
    } else if (onBalcony && currentFeetY >= 3.15) {
      floorFeetY = BALCONY_TOP;
    } else {
      floorFeetY = 0.44;
    }
  } else if (sideRoomFloor !== null) {
    floorFeetY = sideRoomFloor;
  }

  const targetFloorY = floorFeetY + eyeHeight;
  if (playerPos.y <= targetFloorY) {
    playerPos.y = targetFloorY;
    velY = 0;
    onGround = true;
  }

  for (const w of worldItems) {
    if (w.grounded) continue;
    w.vel.y -= 14.0 * dt;
    w.mesh.position.addScaledVector(w.vel, dt);

    const wInside =
      w.mesh.position.x > LEFT_WALL_X + 0.4 &&
      w.mesh.position.x < RIGHT_WALL_X - 0.4 &&
      w.mesh.position.z < FRONT_Z - 0.4 &&
      w.mesh.position.z > BACK_Z + 0.4;
    const wSideFloor = findSideRoomFloor(w.mesh.position.x, w.mesh.position.z);
    let wFloor = 0.08;
    if (wInside) {
      const stY = getStairHeight(w.mesh.position.x, w.mesh.position.z, w.mesh.position.y);
      const onBal = w.mesh.position.z < RAIL_Z && w.mesh.position.y > 3.2;
      wFloor = stY > -Infinity ? stY + 0.06 : onBal ? BALCONY_TOP + 0.06 : 0.49;
    } else if (wSideFloor !== null) {
      wFloor = wSideFloor + 0.05;
    }
    if (w.mesh.position.y <= wFloor) {
      w.mesh.position.y = wFloor;
      w.vel.set(0, 0, 0);
      w.grounded = true;
    }
  }

  const targetDoorRot = doorWantedOpen ? -Math.PI * 0.45 : 0;
  const maxStep = (doorWantedOpen ? 4.0 : 2.1) * dt;
  const diff = targetDoorRot - doorCurrentRot;
  const candidateRot = doorCurrentRot + THREE.MathUtils.clamp(diff, -maxStep, maxStep);
  if (doorWantedOpen || !isPlayerBlockingDoorClose(candidateRot)) {
    doorCurrentRot = candidateRot;
  }
  doorPivot.rotation.y = doorCurrentRot;

  for (const hd of hingedDoors) {
    const targetRot = hd.open ? hd.openDir * (Math.PI * 0.48) : 0;
    hd.currentRot = THREE.MathUtils.lerp(hd.currentRot, targetRot, Math.min(1, dt * 8));
    hd.pivot.rotation.y = hd.currentRot;
  }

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
      const surface = (insideHouse || sideRoomFloor !== null) ? "wood" : (playerPos.z > 12.5 ? "road" : "grass");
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

  const lookedItem = findLookedWorldItem();
  const nearLockedDoor = Math.hypot(playerPos.x - BASEMENT_DOOR_X, playerPos.z - (BACK_Z + 0.34)) < 2.8 && playerPos.y < 3.6;
  const nearDoor = !lookedItem && !nearLockedDoor && Math.hypot(playerPos.x - 0, playerPos.z - FRONT_Z) < 2.6 && playerPos.y < 3.6;
  const nearHingedDoor = !lookedItem && !nearLockedDoor && !nearDoor ? findNearbyHingedDoor() : null;
  const lookedDrawer = !lookedItem && !nearLockedDoor && !nearDoor && !nearHingedDoor ? findLookedDrawer() : null;
  promptEl.style.display = lookedItem || nearDoor || nearHingedDoor || lookedDrawer ? "block" : "none";
  if (lookedItem) promptEl.textContent = `E - برداشتن ${lookedItem.label}`;
  else if (nearDoor) promptEl.textContent = doorWantedOpen ? "E - بستن در" : "E - باز کردن در";
  else if (nearHingedDoor) promptEl.textContent = nearHingedDoor.open ? `E - بستن ${nearHingedDoor.label}` : `E - باز کردن ${nearHingedDoor.label}`;
  else if (lookedDrawer) promptEl.textContent = lookedDrawer.open ? `E - بستن ${lookedDrawer.label}` : `E - باز کردن ${lookedDrawer.label}`;
  crosshairEl.classList.toggle("active", Boolean(lookedItem || nearDoor || nearHingedDoor || lookedDrawer));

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
