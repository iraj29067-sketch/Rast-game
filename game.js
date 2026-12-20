<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>فضای بازی - Secret House</title>
  <style>
    body {
      margin: 0;
      overflow: hidden;
      background-color: #161029;
      font-family: Tahoma, sans-serif;
    }
    #overlay {
      position: absolute;
      inset: 0;
      background: rgba(12, 8, 24, 0.78);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: #f4e4c1;
      text-align: center;
      cursor: pointer;
      z-index: 10;
    }
    #overlay h1 {
      margin: 0 0 10px 0;
      font-size: 28px;
      color: #ffae42;
      text-shadow: 0 0 15px rgba(255, 174, 66, 0.6);
    }
    #overlay p {
      margin: 6px 0;
      font-size: 14px;
      color: #d8d0e8;
    }
    #crosshair {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 6px;
      height: 6px;
      background: rgba(255, 220, 150, 0.8);
      border-radius: 50%;
      transform: translate(-50%, -50%);
      pointer-events: none;
    }
  </style>
</head>
<body>
  <div id="overlay">
    <h1>برای ورود کلیک کن</h1>
    <p>حرکت: W A S D | چرخش: موس | پرش: Space | خروج از موس: Esc</p>
  </div>
  <div id="crosshair"></div>

  <!-- لینک خودکار Three.js (نیازی به نصب نیست) -->
  <script type="importmap">
    {
      "imports": {
        "three": "https://unpkg.com/three@0.160.0/build/three.module.js",
        "three/addons/": "https://unpkg.com/three@0.160.0/examples/jsm/"
      }
    }
  </script>

  <script type="module">
    import * as THREE from 'three';
    import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

    // 1. صحنه، آسمان غروب بنفش/آبی و مه (Fog)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1b1433);
    scene.fog = new THREE.FogExp2(0x1b1433, 0.032);

    // 2. دوربین اول‌شخص
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 200);
    camera.position.set(0, 1.7, 14); // شروع بیرون خونه جلوی در

    // 3. رندرر
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.appendChild(renderer.domElement);

    // 4. کنترل موس
    const controls = new PointerLockControls(camera, document.body);
    const overlay = document.getElementById('overlay');

    overlay.addEventListener('click', () => {
      controls.lock();
    });
    controls.addEventListener('lock', () => {
      overlay.style.display = 'none';
    });
    controls.addEventListener('unlock', () => {
      overlay.style.display = 'flex';
    });

    // 5. نورپردازی (تضاد سردِ بیرون با گرمِ داخل)
    const hemiLight = new THREE.HemisphereLight(0x6b5fa3, 0x1a1525, 0.55);
    scene.add(hemiLight);

    // نور مهتاب از بیرون
    const moonLight = new THREE.DirectionalLight(0x8899ff, 0.7);
    moonLight.position.set(-15, 25, 20);
    moonLight.castShadow = true;
    scene.add(moonLight);

    // لامپ‌های زرد/نارنجی داخل خونه
    function addWarmLamp(x, y, z, intensity = 18, distance = 16) {
      const light = new THREE.PointLight(0xff9f38, intensity, distance, 1.5);
      light.position.set(x, y, z);
      light.castShadow = true;
      scene.add(light);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffd080 })
      );
      bulb.position.set(x, y, z);
      scene.add(bulb);
    }

    // 6. متریال‌ها (ساده و کارتونی-ترسناک)
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x1e2c24, roughness: 0.95 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.85 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x5d4b5e, roughness: 0.9 });
    const innerWallMat = new THREE.MeshStandardMaterial({ color: 0x6e5544, roughness: 0.9 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x261d30, roughness: 0.9 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x3b2114, roughness: 0.8 });
    const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x2b1e16 });
    const treeLeafMat = new THREE.MeshStandardMaterial({ color: 0x1f362c });

    // زمین بیرون
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // تابع کمکی برای ساخت دیوار/باکس
    function addBox(w, h, d, x, y, z, mat) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    }

    // --- ساخت خونه دو طبقه ساده ---
    // کف طبقه اول
    addBox(16, 0.2, 14, 0, 0.1, 0, floorMat);
    // سقف طبقه اول / کف طبقه دوم
    addBox(16, 0.3, 14, 0, 4.15, 0, floorMat);
    // سقف اصلی بالا
    addBox(17, 0.6, 15, 0, 8.3, 0, roofMat);

    // دیوارهای اصلی بیرونی
    addBox(0.4, 8, 14, -8, 4, 0, wallMat); // چپ
    addBox(0.4, 8, 14, 8, 4, 0, wallMat);  // راست
    addBox(16, 8, 0.4, 0, 4, -7, wallMat); // پشت

    // دیوار جلو (با جای در ورودی)
    addBox(6.5, 4, 0.4, -4.75, 2, 7, wallMat); // پایین چپ
    addBox(6.5, 4, 0.4, 4.75, 2, 7, wallMat);  // پایین راست
    addBox(3, 1.3, 0.4, 0, 3.35, 7, wallMat);  // بالای در
    addBox(16, 4, 0.4, 0, 6, 7, wallMat);      // دیوار جلو طبقه دوم

    // در ورودی نیمه‌باز
    const frontDoor = addBox(1.8, 2.7, 0.15, -1.2, 1.35, 6.2, doorMat);
    frontDoor.rotation.y = 0.6;

    // دیوارهای داخلی (برای حس راهرو و تودرتو)
    addBox(0.3, 4, 8, -2.5, 2, -2, innerWallMat);
    addBox(0.3, 4, 8, 2.5, 2, -2, innerWallMat);

    // دو تا کمد برای قایم شدن (فقط دکور فعلاً)
    addBox(1.2, 2.4, 0.8, -6.8, 1.2, -5.5, doorMat);
    addBox(1.2, 2.4, 0.8, 6.8, 1.2, -5.5, doorMat);

    // چراغ‌های گرم داخل خونه و جلوی در
    addWarmLamp(0, 3.2, 8.2, 14, 14); // چراغ بالای در ورودی
    addWarmLamp(0, 3.4, 1.5, 20, 16); // راهروی طبقه اول
    addWarmLamp(-5.2, 3.4, -3, 16, 12); // اتاق چپ
    addWarmLamp(5.2, 3.4, -3, 16, 12);  // اتاق راست

    // چند تا درخت ساده (Low Poly) بیرون خونه
    function addTree(x, z, scale = 1) {
      addBox(0.6 * scale, 3 * scale, 0.6 * scale, x, 1.5 * scale, z, treeTrunkMat);
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(2.2 * scale, 5 * scale, 6),
        treeLeafMat
      );
      cone.position.set(x, 4.5 * scale, z);
      cone.castShadow = true;
      scene.add(cone);
    }

    addTree(-14, 10, 1.1);
    addTree(13, 11, 0.9);
    addTree(-18, -6, 1.3);
    addTree(16, -8, 1.2);
    addTree(0, -16, 1.4);

    // 7. سیستم حرکت با W A S D و پرش
    const keys = {};
    document.addEventListener('keydown', (e) => (keys[e.code] = true));
    document.addEventListener('keyup', (e) => (keys[e.code] = false));

    let velocityY = 0;
    let isGrounded = true;
    const clock = new THREE.Clock();

    function animate() {
      requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);

      if (controls.isLocked) {
        const speed = 6.5 * delta;
        if (keys['KeyW'] || keys['ArrowUp']) controls.moveForward(speed);
        if (keys['KeyS'] || keys['ArrowDown']) controls.moveForward(-speed);
        if (keys['KeyA'] || keys['ArrowLeft']) controls.moveRight(-speed);
        if (keys['KeyD'] || keys['ArrowRight']) controls.moveRight(speed);

        if (keys['Space'] && isGrounded) {
          velocityY = 6;
          isGrounded = false;
        }

        velocityY -= 16 * delta;
        camera.position.y += velocityY * delta;

        if (camera.position.y < 1.7) {
          camera.position.y = 1.7;
          velocityY = 0;
          isGrounded = true;
        }
      }

      renderer.render(scene, camera);
    }
    animate();

    // تنظیم سایز صفحه
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  </script>
</body>
</html>
