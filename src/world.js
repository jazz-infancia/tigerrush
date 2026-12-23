import * as THREE from 'three';

export const MAP_HALF = 74;

const WEATHER_PRESETS = [
  {
    id: 'light-rain',
    label: '🌦️ Light Rainy Dusk',
    sky: 0x627c85,
    fogColor: 0x6f878f,
    fogDensity: 0.0105,
    sunColor: 0xdbeafe,
    sunIntensity: 1.05,
    ambientIntensity: 0.82,
    rain: true,
    rainCount: 520,
  },
  {
    id: 'monsoon-mist',
    label: '🌧️ Gentle Monsoon Mist',
    sky: 0x566e74,
    fogColor: 0x657d82,
    fogDensity: 0.012,
    sunColor: 0xcbe2ea,
    sunIntensity: 0.95,
    ambientIntensity: 0.85,
    rain: true,
    rainCount: 680,
  },
];

function createTigerStripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Rich Bengal coat gradient: deep burnt-orange back to golden flank to cream belly
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#c85a12');
  grad.addColorStop(0.45, '#e67e22');
  grad.addColorStop(0.76, '#f4b068');
  grad.addColorStop(0.84, '#f8ebd6');
  grad.addColorStop(1.0, '#fdf6eb');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Organic tapered & forked Bengal tiger stripes
  ctx.fillStyle = '#1b120d';
  for (let i = 0; i < 20; i++) {
    const x = 14 + i * 25 + (i % 2) * 4;
    const w = 6 + (i % 3) * 2.5;
    const len = 155 + (i % 4) * 14;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + w * 0.9, len * 0.45, x + 2, len);
    ctx.quadraticCurveTo(x - w * 0.7, len * 0.5, x - w * 0.4, 0);
    ctx.closePath();
    ctx.fill();

    // Subtle secondary fork stripe
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.moveTo(x + 9, 18);
      ctx.quadraticCurveTo(x + 15, 70, x + 10, 128);
      ctx.lineTo(x + 6, 120);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTigerMesh() {
  const group = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({
    map: createTigerStripeTexture(),
    roughness: 0.78,
  });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xde6f1c, roughness: 0.76 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7ecd9, roughness: 0.78 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x19120e, roughness: 0.65 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x8f4343, roughness: 0.5 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xffc83d,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });

  // Sculpted Torso (Ribcage + Waist + Muscular Haunches)
  const ribcage = new THREE.Mesh(new THREE.SphereGeometry(0.64, 16, 14), furMat);
  ribcage.scale.set(0.95, 0.92, 1.45);
  ribcage.position.set(0, 1.12, 0.38);
  ribcage.castShadow = true;
  group.add(ribcage);

  const midBody = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.56, 1.45, 16), furMat);
  midBody.rotation.x = Math.PI / 2;
  midBody.position.set(0, 1.09, -0.05);
  midBody.castShadow = true;
  group.add(midBody);

  const haunches = new THREE.Mesh(new THREE.SphereGeometry(0.58, 16, 14), furMat);
  haunches.scale.set(0.92, 0.95, 1.25);
  haunches.position.set(0, 1.1, -0.78);
  haunches.castShadow = true;
  group.add(haunches);

  // Cream underbelly & chest ruff
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 12), whiteMat);
  chest.scale.set(0.86, 0.95, 0.92);
  chest.position.set(0, 0.98, 0.92);
  chest.castShadow = true;
  group.add(chest);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.72, 14), furMat);
  neck.rotation.x = Math.PI * 0.28;
  neck.position.set(0, 1.32, 1.08);
  neck.castShadow = true;
  group.add(neck);

  // Sculpted Feline Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.52, 1.42);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 14), furMat);
  skull.scale.set(1.04, 0.92, 1.08);
  skull.castShadow = true;
  headGroup.add(skull);

  // White cheek ruffs
  [-0.32, 0.32].forEach((cx) => {
    const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), whiteMat);
    ruff.scale.set(0.95, 0.85, 0.75);
    ruff.position.set(cx, -0.1, 0.08);
    headGroup.add(ruff);
  });

  // Tapered Snout & Lower Jaw
  const snoutBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.42, 12), orangeMat);
  snoutBridge.rotation.x = Math.PI / 2;
  snoutBridge.position.set(0, -0.05, 0.38);
  headGroup.add(snoutBridge);

  const muzzlePads = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), whiteMat);
  muzzlePads.scale.set(1.12, 0.68, 0.95);
  muzzlePads.position.set(0, -0.15, 0.42);
  headGroup.add(muzzlePads);

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), whiteMat);
  jaw.scale.set(0.9, 0.52, 1.05);
  jaw.position.set(0, -0.25, 0.36);
  headGroup.add(jaw);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), noseMat);
  nose.scale.set(1.25, 0.85, 0.8);
  nose.position.set(0, -0.06, 0.58);
  headGroup.add(nose);

  // Rounded Ears with signature white spots + Amber Eyes with dark pupils
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), darkMat);
    ear.scale.set(0.85, 1.05, 0.48);
    ear.position.set(side * 0.28, 0.36, -0.08);
    ear.rotation.z = -side * 0.28;
    headGroup.add(ear);

    const earSpot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), whiteMat);
    earSpot.position.set(side * 0.28, 0.38, -0.14);
    headGroup.add(earSpot);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), eyeMat);
    eye.position.set(side * 0.19, 0.1, 0.39);
    headGroup.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), darkMat);
    pupil.position.set(side * 0.19, 0.1, 0.44);
    headGroup.add(pupil);
  });
  group.add(headGroup);

  // 4 Muscular Tapered Legs + Paws
  const legs = [];
  const legOffsets = [
    [-0.36, 0.88, 0.72],
    [0.36, 0.88, 0.72],
    [-0.36, 0.88, -0.78],
    [0.36, 0.88, -0.78],
  ];
  legOffsets.forEach(([lx, ly, lz], idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, ly, lz);

    const upper = new THREE.Mesh(
      new THREE.CylinderGeometry(idx < 2 ? 0.17 : 0.19, 0.13, 0.48, 10),
      furMat
    );
    upper.position.y = -0.22;
    upper.castShadow = true;
    pivot.add(upper);

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.44, 10), orangeMat);
    lower.position.set(0, -0.62, 0.03);
    lower.castShadow = true;
    pivot.add(lower);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), whiteMat);
    paw.scale.set(1.05, 0.65, 1.3);
    paw.position.set(0, -0.84, 0.08);
    paw.castShadow = true;
    pivot.add(paw);

    group.add(pivot);
    legs.push(pivot);
  });

  // Curved Multi-Segment Striped Tail with Black Tip
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.24, -1.24);
  const tailSeg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, 0.68, 10), furMat);
  tailSeg1.rotation.x = Math.PI * 0.64;
  tailSeg1.position.set(0, -0.14, -0.28);
  tailPivot.add(tailSeg1);

  const tailSeg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.048, 0.64, 10), furMat);
  tailSeg2.rotation.x = Math.PI * 0.42;
  tailSeg2.position.set(0, -0.22, -0.78);
  tailPivot.add(tailSeg2);

  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), darkMat);
  tailTip.position.set(0, -0.15, -1.08);
  tailPivot.add(tailTip);
  group.add(tailPivot);

  // Ground Stress / Scan Ring (visible clearly during stress spikes & drone scans)
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x4ade80,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.55,
  });
  const stressRing = new THREE.Mesh(new THREE.RingGeometry(1.55, 1.98, 32), ringMat);
  stressRing.rotation.x = -Math.PI / 2;
  stressRing.position.y = 0.06;
  group.add(stressRing);

  return { group, headGroup, ribcage, legs, tailPivot, stressRing, ringMat };
}

export function createOfficerMesh(characterId = 'arjun') {
  const group = new THREE.Group();
  const palette =
    characterId === 'meera'
      ? { torso: 0x0f766e, pants: 0x1e3a2f, hair: 0x1c1715, accent: 0x34d399, skin: 0xd29768 }
      : characterId === 'vikram'
        ? { torso: 0x334155, pants: 0x0f172a, hair: 0x0f172a, accent: 0x38bdf8, skin: 0xc28354 }
        : { torso: 0x6b7042, pants: 0x35472a, hair: 0x261d17, accent: 0xfbbf24, skin: 0xc88a5a };

  const torsoMat = new THREE.MeshStandardMaterial({ color: palette.torso, roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: palette.pants, roughness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: palette.hair, roughness: 0.62 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: palette.accent,
    emissive: palette.accent,
    emissiveIntensity: 0.5,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: palette.skin, roughness: 0.65 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  // Sculpted Torso & Waist
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.78, 14), torsoMat);
  chest.position.y = 1.32;
  chest.scale.set(1.08, 1, 0.72);
  chest.castShadow = true;
  group.add(chest);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 16), accentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.7;
  group.add(collar);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.16, 10), skinMat);
  neck.position.y = 1.76;
  group.add(neck);

  // Anime-proportioned Head + Hair + Expressive Eyes
  const headGroup = new THREE.Group();
  headGroup.position.y = 2.02;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), skinMat);
  head.scale.set(0.95, 1.04, 0.96);
  head.castShadow = true;
  headGroup.add(head);

  // Expressive anime eyes
  [-0.085, 0.085].forEach((ex) => {
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), scleraMat);
    white.scale.set(1, 1.2, 0.5);
    white.position.set(ex, 0.01, 0.21);
    headGroup.add(white);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
    iris.position.set(ex, 0.01, 0.228);
    headGroup.add(iris);
  });

  // Character-specific Hair & Headgear
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.255, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairCap.rotation.x = -0.22;
  headGroup.add(hairCap);

  if (characterId === 'meera') {
    const ponytail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 10), hairMat);
    ponytail.rotation.x = -Math.PI * 0.78;
    ponytail.position.set(0, 0.02, -0.28);
    headGroup.add(ponytail);
  } else if (characterId === 'vikram') {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.14), accentMat);
    visor.position.set(0, 0.03, 0.2);
    headGroup.add(visor);
  } else {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.26, 0.11, 14), pantsMat);
    cap.position.y = 0.19;
    headGroup.add(cap);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 12, 1, false, -0.8, 1.6), pantsMat);
    brim.position.set(0, 0.14, 0.08);
    headGroup.add(brim);
  }
  group.add(headGroup);

  // Backpack Drone Pack
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.2), packMat);
  backpack.position.set(0, 1.32, -0.26);
  backpack.castShadow = true;
  group.add(backpack);

  // Articulated Arms (swing opposite legs!)
  const arms = [];
  [-0.36, 0.36].forEach((ax) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(ax, 1.62, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.46, 10), torsoMat);
    sleeve.position.y = -0.23;
    sleeve.castShadow = true;
    armPivot.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), skinMat);
    hand.position.y = -0.49;
    armPivot.add(hand);
    group.add(armPivot);
    arms.push(armPivot);
  });

  // Articulated Legs + Boots
  const legs = [];
  [-0.14, 0.14].forEach((lx) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, 0.92, 0);
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.088, 0.72, 10), pantsMat);
    limb.position.y = -0.36;
    limb.castShadow = true;
    legPivot.add(limb);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.26), bootMat);
    boot.position.set(0, -0.82, 0.04);
    boot.castShadow = true;
    legPivot.add(boot);
    group.add(legPivot);
    legs.push(legPivot);
  });

  // Warm field lantern light around the officer
  const lantern = new THREE.PointLight(0xffdfb0, 0.95, 16, 1.5);
  lantern.position.set(0, 2.2, 0.4);
  group.add(lantern);

  return { group, legs, arms };
}

export function createDroneMesh() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.4, roughness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
  });

  const core = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.7), bodyMat);
  group.add(core);

  const rotors = [];
  const corners = [
    [-0.55, 0.12, -0.55],
    [0.55, 0.12, -0.55],
    [-0.55, 0.12, 0.55],
    [0.55, 0.12, 0.55],
  ];
  corners.forEach(([x, y, z]) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.7), bodyMat);
    arm.position.set(x * 0.5, 0.04, z * 0.5);
    arm.lookAt(x, 0.04, z);
    group.add(arm);

    const rotor = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.02, 0.09), accentMat);
    rotor.position.set(x, y, z);
    group.add(rotor);
    rotors.push(rotor);
  });

  // Scan Cone + real-time SpotLight
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const scanCone = new THREE.Mesh(new THREE.ConeGeometry(8.5, 16, 20, 1, true), coneMat);
  scanCone.position.y = -8;
  group.add(scanCone);

  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(0, -22, 0);
  group.add(spotTarget);

  const spotLight = new THREE.SpotLight(0x7dd3fc, 2.5, 42, Math.PI * 0.24, 0.55, 1.2);
  spotLight.position.set(0, -0.2, 0);
  spotLight.target = spotTarget;
  spotLight.visible = false;
  group.add(spotLight);

  return { group, rotors, scanCone, spotLight };
}

function createCivilianMesh(shirtColor) {
  const group = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.72 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.82 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xc28355, roughness: 0.68 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x1e1815, roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.23, 0.72, 12), shirt);
  body.position.y = 1.2;
  body.scale.set(1.05, 1, 0.72);
  body.castShadow = true;
  group.add(body);

  [-0.31, 0.31].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.48, 8), shirt);
    arm.position.set(ax, 1.22, 0);
    arm.castShadow = true;
    group.add(arm);
  });

  [-0.12, 0.12].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.8, 8), pants);
    leg.position.set(lx, 0.42, 0);
    leg.castShadow = true;
    group.add(leg);
  });

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), skin);
  head.position.y = 1.82;
  head.castShadow = true;
  group.add(head);

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hair);
  hairCap.position.y = 1.85;
  hairCap.rotation.x = -0.2;
  group.add(hairCap);

  const markerMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), markerMat);
  marker.position.y = 2.38;
  group.add(marker);

  return { group, marker, markerMat };
}

export function createWorld(scene) {
  const weather = WEATHER_PRESETS[Math.floor(Math.random() * WEATHER_PRESETS.length)];
  scene.background = new THREE.Color(weather.sky);
  scene.fog = new THREE.FogExp2(weather.fogColor, weather.fogDensity);

  // Lights
  const hemi = new THREE.HemisphereLight(0xdff5ea, 0x364a2d, weather.ambientIntensity);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(weather.sunColor, weather.sunIntensity);
  sun.position.set(45, 70, -30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 200;
  const d = 82;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  scene.add(sun);

  // Terrain Ground (Forest green + outskirts earth)
  const groundGeo = new THREE.PlaneGeometry(180, 180, 32, 32);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x3e6232, roughness: 0.95 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // Residential Outskirts Patch (West side)
  const townPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(66, 154),
    new THREE.MeshStandardMaterial({ color: 0x7e7664, roughness: 0.92 })
  );
  townPatch.rotation.x = -Math.PI / 2;
  townPatch.position.set(-44, 0.02, 0);
  townPatch.receiveShadow = true;
  scene.add(townPatch);

  // Sanctuary Dense Lush Patch (East side)
  const sanctuaryPos = new THREE.Vector3(56, 0, (Math.random() - 0.5) * 28);
  const sanctuaryPatch = new THREE.Mesh(
    new THREE.CircleGeometry(24, 32),
    new THREE.MeshStandardMaterial({ color: 0x22542b, roughness: 0.95 })
  );
  sanctuaryPatch.rotation.x = -Math.PI / 2;
  sanctuaryPatch.position.set(sanctuaryPos.x + 6, 0.03, sanctuaryPos.z);
  sanctuaryPatch.receiveShadow = true;
  scene.add(sanctuaryPatch);

  // Calm Sanctuary Waterhole + animated ripple ring
  const pond = new THREE.Mesh(
    new THREE.CircleGeometry(7.5, 24),
    new THREE.MeshStandardMaterial({ color: 0x1d8a99, roughness: 0.25, metalness: 0.15 })
  );
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(sanctuaryPos.x + 11, 0.05, sanctuaryPos.z + 7);
  scene.add(pond);

  const pondRipple = new THREE.Mesh(
    new THREE.RingGeometry(2.5, 2.8, 24),
    new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
  );
  pondRipple.rotation.x = -Math.PI / 2;
  pondRipple.position.set(sanctuaryPos.x + 11, 0.07, sanctuaryPos.z + 7);
  scene.add(pondRipple);

  // Wet Rain-Slicked Asphalt Roads in Chennai Outskirts
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x262b30, roughness: 0.38, metalness: 0.22 });
  const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(10, 150), roadMat);
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.set(-22, 0.04, 0);
  mainRoad.receiveShadow = true;
  scene.add(mainRoad);

  // Dashed road center stripes + Roadside Streetlamps
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  for (let dz = -66; dz <= 66; dz += 8) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 3.6), dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(-22, 0.055, dz);
    scene.add(dash);
  }

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.1,
  });
  [-48, -16, 16, 48].forEach((lz) => {
    const lamp = new THREE.Group();
    lamp.position.set(-27.4, 0, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.2, 8), poleMat);
    pole.position.y = 2.6;
    lamp.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.12), poleMat);
    arm.position.set(0.6, 5.15, 0);
    lamp.add(arm);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), bulbMat);
    bulb.position.set(1.2, 5.02, 0);
    lamp.add(bulb);
    scene.add(lamp);
  });

  [-26, 20].forEach((rz) => {
    const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(58, 7.5), roadMat);
    crossRoad.rotation.x = -Math.PI / 2;
    crossRoad.position.set(-40, 0.045, rz);
    crossRoad.receiveShadow = true;
    scene.add(crossRoad);
  });

  // Dirt Trails through Forest Transition Zone
  const dirtMat = new THREE.MeshStandardMaterial({ color: 0x8b6f47, roughness: 0.95 });
  const centerTrail = new THREE.Mesh(new THREE.PlaneGeometry(78, 6.2), dirtMat);
  centerTrail.rotation.x = -Math.PI / 2;
  centerTrail.position.set(16, 0.035, sanctuaryPos.z * 0.45);
  centerTrail.rotation.z = Math.atan2(-sanctuaryPos.z * 0.5, 78);
  scene.add(centerTrail);

  // Sanctuary Gate Arch
  const gateGroup = new THREE.Group();
  gateGroup.position.copy(sanctuaryPos);
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5a3b22, roughness: 0.85 });
  const bannerMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.75,
  });
  [-5.2, 5.2].forEach((gz) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.8, 1.1), woodMat);
    pillar.position.set(0, 3.4, gz);
    pillar.castShadow = true;
    gateGroup.add(pillar);
  });
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 12.2), bannerMat);
  topBeam.position.set(0, 6.6, 0);
  gateGroup.add(topBeam);

  // Glowing Sanctuary Floor Zone
  const gatePad = new THREE.Mesh(
    new THREE.RingGeometry(4.5, 6.2, 32),
    new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
  );
  gatePad.rotation.x = -Math.PI / 2;
  gatePad.position.set(5, 0.07, 0);
  gateGroup.add(gatePad);
  scene.add(gateGroup);

  // Obstacles list for collision & steering
  const obstacles = [];

  // South Indian Concrete Houses on West Outskirts
  const houseColors = [0xf2c57c, 0xe89b78, 0x9bd1c8, 0xf1e3c6, 0xd8b4a0];
  const housePositions = [
    [-40, -44], [-58, -42], [-40, -10], [-58, -10],
    [-40, 36], [-58, 38], [-38, 56], [-56, 56],
  ];
  housePositions.forEach(([hx, hz], idx) => {
    const w = 8 + (idx % 2) * 2;
    const h = 4.6 + (idx % 3) * 0.9;
    const dHouse = 7.5;
    const house = new THREE.Group();
    house.position.set(hx, 0, hz);

    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, dHouse),
      new THREE.MeshStandardMaterial({ color: houseColors[idx % houseColors.length], roughness: 0.82 })
    );
    wall.position.y = h / 2;
    wall.castShadow = true;
    wall.receiveShadow = true;
    house.add(wall);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.7, 0.55, dHouse + 0.7),
      new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.8 })
    );
    roof.position.y = h + 0.25;
    roof.castShadow = true;
    house.add(roof);

    scene.add(house);
    obstacles.push({ x: hx, z: hz, radius: Math.max(w, dHouse) * 0.58 });
  });

  // Civilian Safe Zone Pavilion
  const safeZonePos = new THREE.Vector3(-56, 0, -26);
  const safePad = new THREE.Mesh(
    new THREE.CircleGeometry(7.2, 24),
    new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.3, side: THREE.DoubleSide })
  );
  safePad.rotation.x = -Math.PI / 2;
  safePad.position.set(safeZonePos.x, 0.06, safeZonePos.z);
  scene.add(safePad);

  // Forest Cover Zones & Trees (scattered in center & east, avoiding roads & checkpoints)
  const forestCoverZones = [];
  const trees = [];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d24, roughness: 0.9 });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: 0x2d6a32, roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: 0x3b7a38, roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: 0x1e5226, roughness: 0.85 }),
  ];

  for (let i = 0; i < 82; i++) {
    const tx = -10 + Math.random() * 80;
    const tz = (Math.random() - 0.5) * 138;
    // Keep gate & main road clear
    if (Math.abs(tx - sanctuaryPos.x) < 10 && Math.abs(tz - sanctuaryPos.z) < 10) continue;
    if (tx < -14) continue;

    const tree = new THREE.Group();
    tree.position.set(tx, 0, tz);
    const height = 4.2 + Math.random() * 3.8;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, height * 0.5, 7), trunkMat);
    trunk.position.y = height * 0.25;
    trunk.castShadow = true;
    tree.add(trunk);

    const canopy = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.9 + Math.random() * 1.1, 1),
      leafMats[i % leafMats.length]
    );
    canopy.position.y = height * 0.68;
    canopy.castShadow = true;
    tree.add(canopy);
    scene.add(tree);
    trees.push({ tree, phase: Math.random() * Math.PI * 2 });

    obstacles.push({ x: tx, z: tz, radius: 1.1 });
    if (i % 3 === 0) {
      forestCoverZones.push(new THREE.Vector3(tx, 0, tz));
    }
  }

  // Randomized Safe Corridor Checkpoints (3 sequential points leading toward Sanctuary)
  const routeVariant = Math.floor(Math.random() * 3);
  const zOffsets = routeVariant === 0 ? [-14, -6, 2] : routeVariant === 1 ? [16, 8, -2] : [2, -10, 4];
  const checkpointCoords = [
    new THREE.Vector3(-4, 0, zOffsets[0]),
    new THREE.Vector3(18, 0, zOffsets[1]),
    new THREE.Vector3(38, 0, sanctuaryPos.z * 0.65 + zOffsets[2] * 0.35),
  ];

  const checkpoints = checkpointCoords.map((pos, index) => {
    const grp = new THREE.Group();
    grp.position.copy(pos);

    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.35, 3.6, 10),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
    );
    post.position.y = 1.8;
    post.castShadow = true;
    grp.add(post);

    const orbMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.9,
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 14), orbMat);
    orb.position.y = 3.9;
    grp.add(orb);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.0, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    grp.add(ring);

    // Tall light beam visible when activated
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 16, 16, 1, true), beamMat);
    beam.position.y = 8;
    beam.visible = false;
    grp.add(beam);

    scene.add(grp);
    return {
      id: index,
      position: pos,
      active: false,
      group: grp,
      orb,
      orbMat,
      ringMat,
      beam,
    };
  });

  // Barricade Placement Slots along Residential Border Road
  const barricadeCoords = [
    new THREE.Vector3(-17, 0, -24),
    new THREE.Vector3(-17, 0, -4),
    new THREE.Vector3(-17, 0, 14),
    new THREE.Vector3(-22, 0, 32),
  ];
  const barricades = barricadeCoords.map((pos, idx) => {
    const grp = new THREE.Group();
    grp.position.copy(pos);

    const ghostRing = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 1.9, 20),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    ghostRing.rotation.x = -Math.PI / 2;
    ghostRing.position.y = 0.06;
    grp.add(ghostRing);

    // Deployed barrier mesh (hidden until placed)
    const barrier = new THREE.Group();
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1.1, 4.6),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 })
    );
    plank.position.y = 0.85;
    plank.castShadow = true;
    barrier.add(plank);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.35, 3.6),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })
    );
    stripe.position.y = 0.85;
    barrier.add(stripe);
    barrier.visible = false;
    grp.add(barrier);

    scene.add(grp);
    return {
      id: idx,
      position: pos,
      placed: false,
      group: grp,
      ghostRing,
      barrier,
    };
  });

  // Water Station Slots near Transition Forest
  const waterCoords = [
    new THREE.Vector3(6, 0, -18),
    new THREE.Vector3(16, 0, 14),
    new THREE.Vector3(32, 0, -6),
  ];
  const waterStations = waterCoords.map((pos, idx) => {
    const grp = new THREE.Group();
    grp.position.copy(pos);

    const slotRing = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 1.85, 20),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    slotRing.rotation.x = -Math.PI / 2;
    slotRing.position.y = 0.06;
    grp.add(slotRing);

    const trough = new THREE.Group();
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.7, 0.6, 16),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 })
    );
    rim.position.y = 0.3;
    trough.add(rim);

    const water = new THREE.Mesh(
      new THREE.CircleGeometry(1.3, 16),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        roughness: 0.15,
      })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.62;
    trough.add(water);
    trough.visible = false;
    grp.add(trough);

    scene.add(grp);
    return {
      id: idx,
      position: pos,
      deployed: false,
      group: grp,
      slotRing,
      trough,
    };
  });

  // Stalled Vehicle Emergency Prop (placed on corridor when triggered)
  const stalledVehicle = new THREE.Group();
  const autoBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.7, 3.8),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 })
  );
  autoBody.position.y = 1.0;
  autoBody.castShadow = true;
  stalledVehicle.add(autoBody);
  const autoRoof = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.5, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.7 })
  );
  autoRoof.position.y = 2.05;
  stalledVehicle.add(autoRoof);
  stalledVehicle.visible = false;
  scene.add(stalledVehicle);

  // Civilians (Randomized positions along outskirts & road edges)
  const civilianColors = [0xe11d48, 0x2563eb, 0xd97706, 0x7c3aed, 0x0d9488, 0xf43f5e, 0x0284c7];
  const civilians = [];
  for (let i = 0; i < 9; i++) {
    const mesh = createCivilianMesh(civilianColors[i % civilianColors.length]);
    const startX = -26 - Math.random() * 24;
    const startZ = (Math.random() - 0.5) * 86;
    mesh.group.position.set(startX, 0, startZ);
    scene.add(mesh.group);

    civilians.push({
      id: i,
      position: mesh.group.position,
      home: new THREE.Vector3(startX, 0, startZ),
      state: i % 3 === 0 ? 'curious' : 'roaming', // 'roaming' | 'curious' | 'panicked' | 'safe'
      wanderAngle: Math.random() * Math.PI * 2,
      mesh,
    });
  }

  // Slight Rainy Particle System
  let rainPoints = null;
  if (weather.rain) {
    const count = weather.rainCount || 600;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 145;
      positions[i * 3 + 1] = Math.random() * 34;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 145;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: 0xdbeafe, size: 0.22, transparent: true, opacity: 0.52 });
    rainPoints = new THREE.Points(geo, mat);
    scene.add(rainPoints);
  }

  // Floating Forest Fireflies / Dust Motes for natural atmosphere
  const fireflyCount = 120;
  const fireflyPositions = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    fireflyPositions[i * 3] = -6 + Math.random() * 76;
    fireflyPositions[i * 3 + 1] = 1.0 + Math.random() * 4.5;
    fireflyPositions[i * 3 + 2] = (Math.random() - 0.5) * 130;
  }
  const fireflyGeo = new THREE.BufferGeometry();
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPositions, 3));
  const fireflies = new THREE.Points(
    fireflyGeo,
    new THREE.PointsMaterial({ color: 0xfef08a, size: 0.26, transparent: true, opacity: 0.72 })
  );
  scene.add(fireflies);

  // Random Tiger Start Position in outskirts/forest border
  const tigerSpawn = new THREE.Vector3(-12 + Math.random() * 14, 0, (Math.random() - 0.5) * 60);

  return {
    weather,
    sanctuaryPos,
    safeZonePos,
    tigerSpawn,
    obstacles,
    forestCoverZones,
    trees,
    pondRipple,
    fireflies,
    checkpoints,
    barricades,
    waterStations,
    stalledVehicle,
    civilians,
    rainPoints,
  };
}
