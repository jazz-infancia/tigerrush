import * as THREE from 'three';
import { SoundEngine } from './audio.js';
import {
  MAP_HALF,
  createDroneMesh,
  createOfficerMesh,
  createTigerMesh,
  createWorld,
} from './world.js';
import { TigerAI } from './tigerAI.js';

const MISSION_SECONDS = 180;

// DOM references
const canvas = document.getElementById('game-canvas');
const hudEl = document.getElementById('hud');
const loadingScreen = document.getElementById('loading-screen');
const loadingBarFill = document.getElementById('loading-bar-fill');
const loadingStatus = document.getElementById('loading-status');
const startModal = document.getElementById('start-modal');
const homeModal = document.getElementById('home-modal');
const endModal = document.getElementById('end-modal');
const guideNextBtn = document.getElementById('guide-next-btn');
const backToGuideBtn = document.getElementById('back-to-guide-btn');
const charCards = document.querySelectorAll('.char-card');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const exitHomeBtn = document.getElementById('exit-home-btn');
const droneOverlay = document.getElementById('drone-overlay');
const interactPrompt = document.getElementById('interact-prompt');
const pointerHint = document.getElementById('pointer-hint');
const alertFeed = document.getElementById('alert-feed');
const minimap = document.getElementById('minimap');
const mapCtx = minimap.getContext('2d');

const stressText = document.getElementById('stress-text');
const stressBar = document.getElementById('stress-bar');
const safetyText = document.getElementById('safety-text');
const safetyBar = document.getElementById('safety-bar');
const droneText = document.getElementById('drone-text');
const droneBar = document.getElementById('drone-bar');
const timerValue = document.getElementById('timer-value');
const phaseBadge = document.getElementById('phase-badge');
const phaseSub = document.getElementById('phase-sub');
const scoreText = document.getElementById('score-text');
const weatherPill = document.getElementById('weather-pill');
const cpDots = [
  document.getElementById('cp-dot-0'),
  document.getElementById('cp-dot-1'),
  document.getElementById('cp-dot-2'),
];

const emergencyPanel = document.getElementById('emergency-panel');
const emergencyTitle = document.getElementById('emergency-title');
const emergencyDesc = document.getElementById('emergency-desc');
const emBtn1 = document.getElementById('em-btn-1');
const emBtn2 = document.getElementById('em-btn-2');

const endBadge = document.getElementById('end-badge');
const endTitle = document.getElementById('end-title');
const endSummary = document.getElementById('end-summary');
const finalScoreEl = document.getElementById('final-score');
const finalTimeEl = document.getElementById('final-time');
const finalSafetyEl = document.getElementById('final-safety');
const finalStressEl = document.getElementById('final-stress');

// Renderer & Camera
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 320);
const sound = new SoundEngine();

// Input state
const keys = {};
let yaw = Math.PI * 0.5; // Facing east toward forest
let pitch = 0.28;
let isDraggingLook = false;
let lastMouseX = 0;
let lastMouseY = 0;

// Preview world behind start modal
const previewScene = new THREE.Scene();
createWorld(previewScene);

const CHARACTER_PERKS = {
  arjun: { name: 'Ranger Arjun', speedMult: 1.2, droneDrainMult: 1.0, droneChargeMult: 1.0, calmBonus: 0 },
  meera: { name: 'Dr. Meera', speedMult: 1.0, droneDrainMult: 1.0, droneChargeMult: 1.0, calmBonus: 1.8 },
  vikram: { name: 'Capt. Vikram', speedMult: 1.08, droneDrainMult: 0.6, droneChargeMult: 1.45, calmBonus: 0 },
};

// Game State
let selectedCharacter = 'arjun';
let game = null;
let lastTime = performance.now();

function runLoadingSequence() {
  const steps = [
    { pct: 35, text: 'Loading Chennai Forest Reserve...' },
    { pct: 72, text: 'Calibrating Aerial Recon Drone...' },
    { pct: 100, text: 'Tracking Bengal Tiger Signals...' },
  ];
  let idx = 0;
  const tick = () => {
    if (idx >= steps.length) {
      loadingScreen.style.opacity = '0';
      setTimeout(() => {
        loadingScreen.classList.add('hidden');
        startModal.classList.remove('hidden');
      }, 420);
      return;
    }
    loadingBarFill.style.width = `${steps[idx].pct}%`;
    loadingStatus.textContent = steps[idx].text;
    idx++;
    setTimeout(tick, 680);
  };
  setTimeout(tick, 220);
}

function pushToast(text, level = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${level === 'warn' ? 'warn' : level === 'danger' ? 'danger' : ''}`;
  el.textContent = text;
  alertFeed.appendChild(el);
  while (alertFeed.children.length > 3) {
    alertFeed.removeChild(alertFeed.firstChild);
  }
  setTimeout(() => {
    if (el.parentNode) el.parentNode.removeChild(el);
  }, 5000);
}

function formatClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function clearScene(scene) {
  while (scene.children.length > 0) {
    const obj = scene.children[0];
    scene.remove(obj);
  }
}

function startMission() {
  sound.init();
  if (game?.tiger) game.tiger.dispose();

  const scene = new THREE.Scene();
  const world = createWorld(scene);
  const perk = CHARACTER_PERKS[selectedCharacter] || CHARACTER_PERKS.arjun;

  const officerMesh = createOfficerMesh(selectedCharacter);
  officerMesh.group.position.set(-28, 0, 4);
  scene.add(officerMesh.group);

  const droneMesh = createDroneMesh();
  droneMesh.group.position.set(-28, 6, 4);
  scene.add(droneMesh.group);

  const tigerMesh = createTigerMesh();
  scene.add(tigerMesh.group);

  const tiger = new TigerAI(scene, world, tigerMesh);

  weatherPill.textContent = world.weather.label;
  alertFeed.innerHTML = '';
  emergencyPanel.classList.add('hidden');
  droneOverlay.classList.add('hidden');
  startModal.classList.add('hidden');
  homeModal.classList.add('hidden');
  endModal.classList.add('hidden');
  hudEl.classList.remove('hidden');

  yaw = -Math.PI * 0.5; // Look east (+X)
  pitch = 0.28;

  game = {
    running: true,
    perk,
    scene,
    world,
    officerMesh,
    droneMesh,
    tiger,
    officerPos: officerMesh.group.position,
    officerStride: 0,
    timeLeft: MISSION_SECONDS,
    elapsed: 0,
    publicSafety: 88,
    droneBattery: 100,
    droneActive: false,
    score: 0,
    lureCooldown: 0,
    emergencyStage: 0,
    activeEmergency: null,
    currentInteract: null,
  };

  cpDots.forEach((dot) => dot.classList.remove('active'));
  pushToast(`${perk.name} deployed! Press F for Drone Scan to locate the tiger.`);
}

function triggerEmergency(stage) {
  if (!game || !game.running) return;
  sound.playEmergency();

  if (stage === 1) {
    // Physical blocked vehicle near checkpoint 2 + tactical decision
    const blockPos = game.world.checkpoints[1].position.clone().add(new THREE.Vector3(-4, 0, 2));
    game.world.stalledVehicle.position.copy(blockPos);
    game.world.stalledVehicle.visible = true;
    pushToast('⚠️ Stalled auto-rickshaw blocking the central corridor! Clear it with E.', 'danger');

    showEmergencyChoice(
      '⚠️ EMERGENCY: ROAD & CROWD ALERT',
      'Residents are gathering near the outskirts road while a vehicle stalled on the trail!',
      {
        label: '[1] Dispatch Patrol Backup (-18% Drone, +14% Safety)',
        run: () => {
          game.droneBattery = Math.max(10, game.droneBattery - 18);
          game.publicSafety = Math.min(100, game.publicSafety + 14);
          game.score += 120;
          pushToast('Patrol team moved bystanders back (+14% Public Safety).');
        },
      },
      {
        label: '[2] Remote Acoustic Deterrent (+8% Stress, Tiger turns East)',
        run: () => {
          game.tiger.stress = Math.min(100, game.tiger.stress + 8);
          game.tiger.lureImpulse.set(14, 0, 0);
          game.tiger.lureTimer = 4.0;
          game.score += 90;
          pushToast('Acoustic deterrent pushed the tiger east toward cover.', 'warn');
        },
      }
    );
  } else if (stage === 2) {
    // Curious civilian wanders near restricted forest border + drone battery dip
    const wanderingCiv = game.world.civilians.find((c) => c.state !== 'safe');
    if (wanderingCiv) {
      wanderingCiv.position.set(-10, 0, game.tiger.position.z * 0.5);
      wanderingCiv.state = 'curious';
    }
    game.droneBattery = Math.max(15, game.droneBattery - 15);
    pushToast('⚠️ A resident entered the restricted forest edge! Guide them out with E.', 'danger');

    showEmergencyChoice(
      '⚠️ EMERGENCY: FINAL ESCORT CRISIS',
      'Tiger is restless and drone battery dropped! Make a split-second command call:',
      {
        label: '[1] Quiet Reserve Mode (-20s Drone Lock, -14% Tiger Stress)',
        run: () => {
          game.droneActive = false;
          droneOverlay.classList.add('hidden');
          game.tiger.stress = Math.max(0, game.tiger.stress - 14);
          game.score += 150;
          pushToast('Silence protocol calmed the tiger (-14% Stress).');
        },
      },
      {
        label: '[2] Overcharge Drone & Floodlights (+30% Drone, +10% Stress)',
        run: () => {
          game.droneBattery = Math.min(100, game.droneBattery + 30);
          game.tiger.stress = Math.min(100, game.tiger.stress + 10);
          game.score += 100;
          pushToast('Drone recharged to +30%, keep noise low!', 'warn');
        },
      }
    );
  }
}

function showEmergencyChoice(title, desc, opt1, opt2) {
  if (!game) return;
  emergencyTitle.textContent = title;
  emergencyDesc.textContent = desc;
  emBtn1.textContent = opt1.label;
  emBtn2.textContent = opt2.label;
  emergencyPanel.classList.remove('hidden');

  const resolve = (choice) => {
    if (!game || !game.activeEmergency) return;
    choice.run();
    game.activeEmergency = null;
    emergencyPanel.classList.add('hidden');
  };

  game.activeEmergency = { opt1, opt2, resolve };
  emBtn1.onclick = () => resolve(opt1);
  emBtn2.onclick = () => resolve(opt2);
}

function endMission(won, reason) {
  if (!game || !game.running) return;
  game.running = false;
  if (document.pointerLockElement === canvas) {
    document.exitPointerLock();
  }
  emergencyPanel.classList.add('hidden');
  droneOverlay.classList.add('hidden');

  if (won) {
    const timeBonus = Math.round(game.timeLeft * 12);
    const safetyBonus = Math.round(game.publicSafety * 10);
    const calmBonus = Math.round((100 - game.tiger.stress) * 10);
    game.score += timeBonus + safetyBonus + calmBonus + 500;
    sound.playVictory();
    endBadge.textContent = '🏆 OPERATION: SAFE RETURN COMPLETE';
    endBadge.style.color = '#4ade80';
    endTitle.textContent = 'Tiger Safely Returned to Sanctuary!';
  } else {
    sound.playDefeat();
    endBadge.textContent = '❌ MISSION FAILED';
    endBadge.style.color = '#f87171';
    endTitle.textContent = 'Rescue Operation Unsuccessful';
  }

  endSummary.textContent = reason;
  finalScoreEl.textContent = String(Math.round(game.score));
  finalTimeEl.textContent = formatClock(game.timeLeft);
  finalSafetyEl.textContent = `${Math.round(game.publicSafety)}%`;
  finalStressEl.textContent = `${Math.round(game.tiger.stress)}%`;
  endModal.classList.remove('hidden');
}

function findNearestInteraction() {
  if (!game) return null;
  const pos = game.officerPos;
  let best = null;
  let bestDist = Infinity;

  // 1. Stalled emergency vehicle
  if (game.world.stalledVehicle.visible) {
    const d = pos.distanceTo(game.world.stalledVehicle.position);
    if (d < 6.5 && d < bestDist) {
      bestDist = d;
      best = {
        label: '[E] Clear Blocked Vehicle from Corridor',
        action: () => {
          game.world.stalledVehicle.visible = false;
          game.score += 180;
          sound.playPlaceBarricade();
          pushToast('Corridor cleared! Safe passage restored (+180 pts).');
        },
      };
    }
  }

  // 2. Safe Corridor Checkpoints
  for (const cp of game.world.checkpoints) {
    if (cp.active) continue;
    const d = pos.distanceTo(cp.position);
    if (d < 5.8 && d < bestDist) {
      bestDist = d;
      best = {
        label: `[E] Activate Safe Corridor Checkpoint #${cp.id + 1}`,
        action: () => {
          cp.active = true;
          cp.orbMat.color.setHex(0x4ade80);
          cp.orbMat.emissive.setHex(0x16a34a);
          cp.ringMat.color.setHex(0x4ade80);
          cp.beam.visible = true;
          cpDots[cp.id].classList.add('active');
          game.score += 250;
          sound.playCheckpoint();
          const count = game.world.checkpoints.filter((c) => c.active).length;
          pushToast(
            count === 3
              ? 'All 3 Checkpoints Active! Keep the route clear into the Sanctuary!'
              : `Checkpoint #${cp.id + 1} Active (${count}/3).`
          );
        },
      };
    }
  }

  // 3. Water Stations
  for (const ws of game.world.waterStations) {
    if (ws.deployed) continue;
    const d = pos.distanceTo(ws.position);
    if (d < 5.4 && d < bestDist) {
      bestDist = d;
      best = {
        label: '[E] Deploy Calming Water Station',
        action: () => {
          ws.deployed = true;
          ws.trough.visible = true;
          ws.slotRing.visible = false;
          game.score += 150;
          sound.playWaterSplash();
          pushToast('Water Station deployed! It will calm and attract the tiger.');
        },
      };
    }
  }

  // 4. Barricades
  for (const bar of game.world.barricades) {
    if (bar.placed) continue;
    const d = pos.distanceTo(bar.position);
    if (d < 5.4 && d < bestDist) {
      bestDist = d;
      best = {
        label: '[E] Place Road Safety Barricade',
        action: () => {
          bar.placed = true;
          bar.barrier.visible = true;
          bar.ghostRing.visible = false;
          game.publicSafety = Math.min(100, game.publicSafety + 4);
          game.score += 120;
          sound.playPlaceBarricade();
          pushToast('Barricade placed! Residential road blocked from tiger path.');
        },
      };
    }
  }

  // 5. Civilians needing guidance
  for (const civ of game.world.civilians) {
    if (civ.state === 'safe') continue;
    const d = pos.distanceTo(civ.position);
    if (d < 6.0 && d < bestDist) {
      bestDist = d;
      best = {
        label: '[E] Guide Resident to Safe Zone',
        action: () => {
          civ.state = 'safe';
          civ.mesh.markerMat.color.setHex(0x4ade80);
          game.publicSafety = Math.min(100, game.publicSafety + 5);
          game.score += 100;
          sound.playCheckpoint();
          pushToast('Resident guided safely to shelter (+5% Public Safety).');
        },
      };
    }
  }

  return best;
}

function updateCivilians(dt, time) {
  const { civilians, safeZonePos } = game.world;
  const tigerPos = game.tiger.position;
  let dangerCount = 0;

  for (const civ of civilians) {
    if (civ.state === 'safe') {
      // Walk gently into Safe Zone Pavilion
      const toSafe = new THREE.Vector3().subVectors(safeZonePos, civ.position);
      toSafe.y = 0;
      if (toSafe.length() > 2.2) {
        toSafe.normalize();
        civ.position.addScaledVector(toSafe, dt * 5.2);
      }
      civ.mesh.markerMat.color.setHex(0x4ade80);
      civ.mesh.marker.rotation.y += dt * 2;
      continue;
    }

    const distToTiger = civ.position.distanceTo(tigerPos);
    if (distToTiger < 24) {
      dangerCount++;
      if (civ.id % 3 === 0 && distToTiger > 10) {
        civ.state = 'curious';
        civ.mesh.markerMat.color.setHex(0xfbbf24);
        // Curious onlookers stare & drift closer!
        const toward = new THREE.Vector3().subVectors(tigerPos, civ.position);
        toward.y = 0;
        if (toward.length() > 0.1) civ.position.addScaledVector(toward.normalize(), dt * 1.4);
      } else {
        civ.state = 'panicked';
        civ.mesh.markerMat.color.setHex(0xf87171);
        const flee = new THREE.Vector3().subVectors(civ.position, tigerPos);
        flee.y = 0;
        if (flee.length() > 0.1) civ.position.addScaledVector(flee.normalize(), dt * 4.5);
      }
    } else {
      civ.state = 'roaming';
      civ.mesh.markerMat.color.setHex(0xfbbf24);
      civ.wanderAngle += (Math.sin(time + civ.id) * 0.5) * dt;
      civ.position.x += Math.cos(civ.wanderAngle) * dt * 1.1;
      civ.position.z += Math.sin(civ.wanderAngle) * dt * 1.1;
    }

    civ.position.x = THREE.MathUtils.clamp(civ.position.x, -MAP_HALF + 5, 10);
    civ.position.z = THREE.MathUtils.clamp(civ.position.z, -MAP_HALF + 5, MAP_HALF - 5);
    civ.mesh.marker.rotation.y += dt * 2.5;
  }

  // Public safety drifts down if tiger is right among unprotected civilians
  if (dangerCount > 0) {
    game.publicSafety = Math.max(0, game.publicSafety - dangerCount * 1.35 * dt);
  }
}

function updateHUD() {
  if (!game) return;
  const stress = Math.round(game.tiger.stress);
  const stressLabel = stress < 45 ? 'Calm' : stress < 80 ? 'Alert' : 'Panicked';
  stressText.textContent = `${stress}% (${stressLabel})`;
  stressBar.style.width = `${stress}%`;
  stressBar.style.background = stress < 45 ? '#4ade80' : stress < 80 ? '#fbbf24' : '#f87171';

  const safety = Math.round(game.publicSafety);
  safetyText.textContent = `${safety}%`;
  safetyBar.style.width = `${safety}%`;
  safetyBar.style.background = safety > 65 ? '#34d399' : safety > 50 ? '#fbbf24' : '#f87171';

  const batt = Math.round(game.droneBattery);
  droneText.textContent = `${batt}%`;
  droneBar.style.width = `${batt}%`;

  timerValue.textContent = formatClock(game.timeLeft);
  timerValue.classList.toggle('urgent', game.timeLeft <= 30);

  // Live Next-Step Guiding Objective
  const elapsed = game.elapsed;
  const nextCp = game.world.checkpoints.find((c) => !c.active);
  const allActive = !nextCp;
  if (elapsed < 30) {
    phaseBadge.textContent = '0:00–0:30 • FIND';
  } else if (elapsed < 60) {
    phaseBadge.textContent = '0:30–1:00 • PROTECT';
  } else if (elapsed < 120) {
    phaseBadge.textContent = '1:00–2:00 • GUIDE';
  } else {
    phaseBadge.textContent = '2:00–3:00 • RESCUE';
  }

  if (game.world.stalledVehicle.visible) {
    const dVeh = Math.round(game.officerPos.distanceTo(game.world.stalledVehicle.position));
    phaseSub.textContent = `Clear the stalled vehicle (${dVeh}m) with E!`;
  } else if (!game.tiger.discovered) {
    phaseSub.textContent = 'Press F for Drone Scan to locate the tiger';
  } else if (nextCp) {
    const distCp = Math.round(game.officerPos.distanceTo(nextCp.position));
    phaseSub.textContent = `Next: Go to Yellow Checkpoint #${nextCp.id + 1} (${distCp}m) & press E`;
  } else if (allActive) {
    const distTigerToGate = Math.round(game.tiger.position.distanceTo(game.world.sanctuaryPos));
    phaseSub.textContent = `All 3 Green! Walk behind Tiger or press Q to guide it East (${distTigerToGate}m to Gate)`;
  }

  scoreText.textContent = String(Math.round(game.score));

  if (game.currentInteract) {
    interactPrompt.textContent = game.currentInteract.label;
    interactPrompt.classList.remove('hidden');
  } else {
    interactPrompt.classList.add('hidden');
  }
}

function drawMinimap() {
  if (!game) return;
  const w = minimap.width;
  const h = minimap.height;
  mapCtx.clearRect(0, 0, w, h);

  const toMap = (x, z) => ({
    mx: ((x + MAP_HALF) / (MAP_HALF * 2)) * w,
    mz: ((z + MAP_HALF) / (MAP_HALF * 2)) * h,
  });

  // Forest vs Town tint
  mapCtx.fillStyle = '#12291c';
  mapCtx.fillRect(0, 0, w, h);
  mapCtx.fillStyle = '#292722';
  mapCtx.fillRect(0, 0, w * 0.38, h);

  // Main border road
  mapCtx.fillStyle = '#475569';
  const roadPos = toMap(-22, 0);
  mapCtx.fillRect(roadPos.mx - 3, 0, 6, h);

  // Sanctuary zone
  const sPos = toMap(game.world.sanctuaryPos.x, game.world.sanctuaryPos.z);
  mapCtx.fillStyle = 'rgba(52, 211, 153, 0.35)';
  mapCtx.beginPath();
  mapCtx.arc(sPos.mx + 4, sPos.mz, 16, 0, Math.PI * 2);
  mapCtx.fill();
  mapCtx.fillStyle = '#34d399';
  mapCtx.fillRect(sPos.mx - 3, sPos.mz - 6, 6, 12);

  // Water stations
  for (const ws of game.world.waterStations) {
    const p = toMap(ws.position.x, ws.position.z);
    mapCtx.fillStyle = ws.deployed ? '#38bdf8' : 'rgba(56, 189, 248, 0.35)';
    mapCtx.beginPath();
    mapCtx.arc(p.mx, p.mz, 3.2, 0, Math.PI * 2);
    mapCtx.fill();
  }

  // Barricades
  for (const b of game.world.barricades) {
    const p = toMap(b.position.x, b.position.z);
    mapCtx.fillStyle = b.placed ? '#f97316' : 'rgba(249, 115, 22, 0.35)';
    mapCtx.fillRect(p.mx - 2.5, p.mz - 2.5, 5, 5);
  }

  // Draw Safe Corridor path line on minimap
  mapCtx.strokeStyle = 'rgba(74, 222, 128, 0.45)';
  mapCtx.lineWidth = 2;
  mapCtx.setLineDash([4, 3]);
  mapCtx.beginPath();
  game.world.checkpoints.forEach((cp, idx) => {
    const p = toMap(cp.position.x, cp.position.z);
    if (idx === 0) mapCtx.moveTo(p.mx, p.mz);
    else mapCtx.lineTo(p.mx, p.mz);
  });
  mapCtx.lineTo(sPos.mx, sPos.mz);
  mapCtx.stroke();
  mapCtx.setLineDash([]);

  // Checkpoints
  for (const cp of game.world.checkpoints) {
    const p = toMap(cp.position.x, cp.position.z);
    mapCtx.fillStyle = cp.active ? '#4ade80' : '#fbbf24';
    mapCtx.beginPath();
    mapCtx.arc(p.mx, p.mz, cp.active ? 4.5 : 3.5, 0, Math.PI * 2);
    mapCtx.fill();
  }

  // Civilians
  for (const civ of game.world.civilians) {
    const p = toMap(civ.position.x, civ.position.z);
    mapCtx.fillStyle =
      civ.state === 'safe' ? '#4ade80' : civ.state === 'panicked' ? '#f87171' : '#fde047';
    mapCtx.fillRect(p.mx - 1.5, p.mz - 1.5, 3, 3);
  }

  // Tiger (shown if discovered or drone active)
  if (game.droneActive || game.tiger.discovered) {
    const tp = toMap(game.tiger.position.x, game.tiger.position.z);
    mapCtx.fillStyle = '#fb923c';
    mapCtx.beginPath();
    mapCtx.arc(tp.mx, tp.mz, 4.8, 0, Math.PI * 2);
    mapCtx.fill();
    mapCtx.strokeStyle = '#ffffff';
    mapCtx.lineWidth = 1.2;
    mapCtx.stroke();
  }

  // Officer
  const op = toMap(game.officerPos.x, game.officerPos.z);
  mapCtx.fillStyle = '#ffffff';
  mapCtx.beginPath();
  mapCtx.arc(op.mx, op.mz, 4, 0, Math.PI * 2);
  mapCtx.fill();
}

function updateLoop(now) {
  requestAnimationFrame(updateLoop);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (!game) {
    const t = now * 0.00018;
    camera.position.set(Math.cos(t) * 44, 24, Math.sin(t) * 44);
    camera.lookAt(8, 2, 0);
    renderer.render(previewScene, camera);
    return;
  }
  const time = now / 1000;

  if (game.running) {
    game.timeLeft = Math.max(0, game.timeLeft - dt);
    game.elapsed += dt;
    if (game.lureCooldown > 0) game.lureCooldown = Math.max(0, game.lureCooldown - dt);

    // Trigger dynamic emergencies
    if (game.emergencyStage === 0 && game.timeLeft <= 128) {
      game.emergencyStage = 1;
      triggerEmergency(1);
    } else if (game.emergencyStage === 1 && game.timeLeft <= 68) {
      game.emergencyStage = 2;
      triggerEmergency(2);
    }

    // Officer Movement (WASD + Shift)
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const move = new THREE.Vector3();
    if (keys['KeyW'] || keys['ArrowUp']) move.add(forward);
    if (keys['KeyS'] || keys['ArrowDown']) move.sub(forward);
    if (keys['KeyD'] || keys['ArrowRight']) move.add(right);
    if (keys['KeyA'] || keys['ArrowLeft']) move.sub(right);

    const running = Boolean(keys['ShiftLeft'] || keys['ShiftRight']);
    const baseSpeed = running ? 11.2 : 6.6;
    const moveSpeed = baseSpeed * (game.perk?.speedMult || 1);

    if (move.lengthSq() > 0.001 && !game.droneActive) {
      move.normalize();
      game.officerPos.addScaledVector(move, moveSpeed * dt);
      game.officerPos.x = THREE.MathUtils.clamp(game.officerPos.x, -MAP_HALF + 3, MAP_HALF - 3);
      game.officerPos.z = THREE.MathUtils.clamp(game.officerPos.z, -MAP_HALF + 3, MAP_HALF - 3);

      // Soft obstacle push for officer
      for (const obs of game.world.obstacles) {
        const dx = game.officerPos.x - obs.x;
        const dz = game.officerPos.z - obs.z;
        const minR = obs.radius + 0.65;
        const dSq = dx * dx + dz * dz;
        if (dSq < minR * minR && dSq > 0.001) {
          const d = Math.sqrt(dSq);
          game.officerPos.x = obs.x + (dx / d) * minR;
          game.officerPos.z = obs.z + (dz / d) * minR;
        }
      }

      game.officerMesh.group.rotation.y = Math.atan2(move.x, move.z);
      game.officerStride += dt * moveSpeed * 1.9;
      const swing = Math.sin(game.officerStride) * 0.55;
      game.officerMesh.legs[0].rotation.x = swing;
      game.officerMesh.legs[1].rotation.x = -swing;
      if (game.officerMesh.arms) {
        game.officerMesh.arms[0].rotation.x = -swing * 0.85;
        game.officerMesh.arms[1].rotation.x = swing * 0.85;
      }
      sound.playFootstep(running);
    } else {
      game.officerMesh.legs[0].rotation.x *= 0.85;
      game.officerMesh.legs[1].rotation.x *= 0.85;
      if (game.officerMesh.arms) {
        game.officerMesh.arms[0].rotation.x *= 0.85;
        game.officerMesh.arms[1].rotation.x *= 0.85;
      }
    }

    // Drone battery & drone positioning
    if (game.droneActive) {
      game.droneBattery = Math.max(0, game.droneBattery - 7.5 * (game.perk?.droneDrainMult || 1) * dt);
      if (game.droneBattery <= 0) {
        game.droneActive = false;
        droneOverlay.classList.add('hidden');
        pushToast('Drone battery depleted! Recharging slowly.', 'warn');
      }
      // Drone glides toward tiger sector when scanning
      const targetDronePos = new THREE.Vector3(
        THREE.MathUtils.lerp(game.officerPos.x, game.tiger.position.x, 0.65),
        22,
        THREE.MathUtils.lerp(game.officerPos.z, game.tiger.position.z, 0.65)
      );
      game.droneMesh.group.position.lerp(targetDronePos, Math.min(1, dt * 3));
      game.droneMesh.scanCone.visible = true;
      game.droneMesh.spotLight.visible = true;
      game.tiger.discovered = true;
    } else {
      game.droneBattery = Math.min(100, game.droneBattery + 3.2 * (game.perk?.droneChargeMult || 1) * dt);
      const hoverPos = new THREE.Vector3(
        game.officerPos.x - 1.2,
        4.4 + Math.sin(time * 2.4) * 0.25,
        game.officerPos.z - 1.2
      );
      game.droneMesh.group.position.lerp(hoverPos, Math.min(1, dt * 5));
      game.droneMesh.scanCone.visible = false;
      game.droneMesh.spotLight.visible = false;
    }
    game.droneMesh.rotors.forEach((r) => {
      r.rotation.y += dt * 28;
    });

    // Update Tiger AI & Civilians
    game.tiger.update(dt, time, game.officerPos, running && move.lengthSq() > 0, game.droneActive, sound);
    if (game.perk?.calmBonus && game.officerPos.distanceTo(game.tiger.position) < 24) {
      game.tiger.stress = Math.max(0, game.tiger.stress - game.perk.calmBonus * dt);
    }
    updateCivilians(dt, time);

    // Realistic nature animations: swaying trees, pond ripples, fireflies
    for (const t of game.world.trees) {
      t.tree.rotation.z = Math.sin(time * 1.3 + t.phase) * 0.02;
    }
    if (game.world.pondRipple) {
      const rp = (time * 0.55) % 1;
      game.world.pondRipple.scale.setScalar(0.5 + rp * 1.7);
      game.world.pondRipple.material.opacity = (1 - rp) * 0.4;
    }
    if (game.world.fireflies) {
      game.world.fireflies.position.y = Math.sin(time * 1.1) * 0.45;
      game.world.fireflies.rotation.y = time * 0.015;
    }

    // Rain animation if Monsoon preset
    if (game.world.rainPoints) {
      const posAttr = game.world.rainPoints.geometry.getAttribute('position');
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) - dt * 26;
        if (y < 0) y = 34;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }

    // Pulse unactivated checkpoint orbs
    for (const cp of game.world.checkpoints) {
      cp.orb.position.y = 3.9 + Math.sin(time * 3 + cp.id) * 0.2;
    }

    // Check interactable & update UI
    game.currentInteract = findNearestInteraction();
    updateHUD();
    drawMinimap();

    // Check Win / Lose conditions
    const allCheckpoints = game.world.checkpoints.every((c) => c.active);
    const tigerAtSanctuary =
      game.tiger.position.distanceTo(game.world.sanctuaryPos) < 9.5 ||
      game.tiger.position.x > game.world.sanctuaryPos.x + 2;

    if (
      tigerAtSanctuary &&
      allCheckpoints &&
      game.publicSafety > 50 &&
      game.tiger.stress < 80
    ) {
      endMission(
        true,
        'You protected the residents, kept the tiger calm, activated all 3 corridor checkpoints, and guided the tiger home to the Chennai Sanctuary!'
      );
    } else if (game.timeLeft <= 0) {
      endMission(false, 'The 3-minute rescue window expired before the tiger reached the sanctuary.');
    } else if (game.publicSafety < 50) {
      endMission(false, 'Public safety fell below 50%! Too many residents were exposed to danger.');
    } else if (game.tiger.stress >= 100) {
      endMission(false, 'Tiger stress reached 100% and the panicked animal fled uncontrollably.');
    }
  }

  // Camera Rig (3rd-person follow OR Drone Aerial Surveillance)
  if (game.droneActive) {
    const camPos = new THREE.Vector3(
      game.droneMesh.group.position.x - 10,
      36,
      game.droneMesh.group.position.z + 18
    );
    camera.position.lerp(camPos, Math.min(1, dt * 4));
    camera.lookAt(
      THREE.MathUtils.lerp(game.officerPos.x, game.tiger.position.x, 0.7),
      0,
      THREE.MathUtils.lerp(game.officerPos.z, game.tiger.position.z, 0.7)
    );
  } else {
    const dist = 8.2;
    const camX = game.officerPos.x + Math.sin(yaw) * Math.cos(pitch) * dist;
    const camY = 2.6 + Math.sin(pitch) * dist;
    const camZ = game.officerPos.z + Math.cos(yaw) * Math.cos(pitch) * dist;
    camera.position.lerp(new THREE.Vector3(camX, Math.max(1.4, camY), camZ), Math.min(1, dt * 12));
    camera.lookAt(game.officerPos.x, 1.65, game.officerPos.z);
  }

  renderer.render(game.scene, camera);
}

// Input Listeners
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  keys[e.code] = true;
  if (!game || !game.running) return;

  if (e.code === 'KeyE' && game.currentInteract) {
    game.currentInteract.action();
  } else if (e.code === 'KeyF') {
    if (!game.droneActive && game.droneBattery < 12) {
      pushToast('Drone battery too low! Wait a moment to recharge.', 'warn');
      return;
    }
    game.droneActive = !game.droneActive;
    droneOverlay.classList.toggle('hidden', !game.droneActive);
    if (game.droneActive) {
      sound.playDroneScan();
      pushToast('Drone Aerial Scan active! Footprints & prediction trail highlighted.');
    }
  } else if (e.code === 'KeyQ') {
    if (game.lureCooldown > 0) {
      pushToast(`Sound lure recharging (${Math.ceil(game.lureCooldown)}s)...`, 'warn');
      return;
    }
    game.lureCooldown = 4.5;
    sound.playAcousticSignal();
    const res = game.tiger.applySoundLure(game.officerPos);
    if (!res.hit) {
      pushToast('Sound lure sent, but the tiger is too far away to hear it.');
    } else if (res.tooClose) {
      pushToast('Too close! Loud signal startled the tiger (+12% Stress).', 'danger');
    } else {
      game.score += 60;
      pushToast('Gentle sound lure nudged the tiger away from the village.');
    }
  } else if (e.code === 'Digit1' && game.activeEmergency) {
    game.activeEmergency.resolve(game.activeEmergency.opt1);
  } else if (e.code === 'Digit2' && game.activeEmergency) {
    game.activeEmergency.resolve(game.activeEmergency.opt2);
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// Mouse Look: Pointer Lock on click + Drag fallback
canvas.addEventListener('mousedown', (e) => {
  if (!game || !game.running) return;
  isDraggingLook = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
    try {
      canvas.requestPointerLock();
    } catch {
      // Fallback drag look remains active
    }
  }
});

window.addEventListener('mouseup', () => {
  isDraggingLook = false;
});

window.addEventListener('mousemove', (e) => {
  if (!game || !game.running) return;
  if (document.pointerLockElement === canvas) {
    yaw -= e.movementX * 0.0024;
    pitch = THREE.MathUtils.clamp(pitch + e.movementY * 0.002, 0.05, 0.95);
  } else if (isDraggingLook) {
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    yaw -= dx * 0.005;
    pitch = THREE.MathUtils.clamp(pitch + dy * 0.004, 0.05, 0.95);
  }
});

document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas;
  pointerHint.classList.toggle('hidden', locked);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

guideNextBtn.addEventListener('click', () => {
  startModal.classList.add('hidden');
  homeModal.classList.remove('hidden');
});

backToGuideBtn.addEventListener('click', () => {
  homeModal.classList.add('hidden');
  startModal.classList.remove('hidden');
});

charCards.forEach((card) => {
  card.addEventListener('click', () => {
    charCards.forEach((c) => c.classList.remove('selected'));
    card.classList.add('selected');
    selectedCharacter = card.dataset.char || 'arjun';
  });
});

startBtn.addEventListener('click', startMission);
restartBtn.addEventListener('click', startMission);
exitHomeBtn.addEventListener('click', () => {
  if (game?.tiger) game.tiger.dispose();
  game = null;
  hudEl.classList.add('hidden');
  endModal.classList.add('hidden');
  homeModal.classList.remove('hidden');
});

runLoadingSequence();
requestAnimationFrame(updateLoop);
