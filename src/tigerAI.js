import * as THREE from 'three';
import { MAP_HALF } from './world.js';

export class TigerAI {
  constructor(scene, world, meshParts) {
    this.scene = scene;
    this.world = world;
    this.mesh = meshParts;
    this.position = meshParts.group.position;
    this.position.copy(world.tigerSpawn);

    this.velocity = new THREE.Vector3(0.6, 0, 0.3).normalize().multiplyScalar(3.6);
    this.heading = Math.atan2(this.velocity.x, this.velocity.z);
    this.stress = 22; // 0..100
    this.wanderPhase = Math.random() * 100;
    this.stridePhase = 0;
    this.discovered = false;
    this.lastGrowlTime = 0;

    // Sound lure impulse
    this.lureImpulse = new THREE.Vector3();
    this.lureTimer = 0;

    // Footprints ring buffer
    this.footprints = [];
    this.lastFootprintPos = this.position.clone();
    this.footprintMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });

    // Prediction trail spheres (10 steps ahead)
    this.predictionDots = [];
    const predGeo = new THREE.SphereGeometry(0.32, 8, 8);
    this.predMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.0,
    });
    for (let i = 0; i < 10; i++) {
      const dot = new THREE.Mesh(predGeo, this.predMat);
      dot.position.y = 0.35;
      scene.add(dot);
      this.predictionDots.push(dot);
    }
  }

  applySoundLure(sourcePos) {
    const away = new THREE.Vector3().subVectors(this.position, sourcePos);
    away.y = 0;
    const dist = away.length();
    if (dist > 55) return { hit: false, tooClose: false };

    away.normalize();
    // Steer strongly toward the next active checkpoint or Sanctuary Gate!
    const nextCp = this.world.checkpoints.find((c) => c.active && this.position.x < c.position.x - 3);
    const goal = nextCp ? nextCp.position : this.world.sanctuaryPos;
    const toGoal = new THREE.Vector3().subVectors(goal, this.position);
    toGoal.y = 0;
    if (toGoal.lengthSq() > 0.1) toGoal.normalize();

    away.multiplyScalar(0.55).addScaledVector(toGoal, 0.85).normalize();
    this.lureImpulse.copy(away).multiplyScalar(17);
    this.lureTimer = 4.2;
    this.discovered = true;

    const tooClose = dist < 8;
    if (tooClose) {
      this.stress = Math.min(100, this.stress + 12);
    } else {
      this.stress = Math.min(100, this.stress + 1.5);
    }
    return { hit: true, tooClose };
  }

  computeSteering(pos, vel, dt, time) {
    const force = new THREE.Vector3();
    const { world } = this;

    // Gentle organic wander
    const wanderAngle = Math.sin(time * 0.55 + this.wanderPhase) * 1.4;
    force.x += Math.cos(wanderAngle) * 1.6;
    force.z += Math.sin(wanderAngle) * 1.6;

    // 1. Repel from civilians & crowds
    let nearCivilians = 0;
    for (const civ of world.civilians) {
      if (civ.state === 'safe') continue;
      const toTiger = new THREE.Vector3().subVectors(pos, civ.position);
      toTiger.y = 0;
      const d = toTiger.length();
      if (d < 22 && d > 0.1) {
        nearCivilians++;
        const weight = civ.state === 'panicked' ? 24 : 15;
        force.add(toTiger.normalize().multiplyScalar((weight * (22 - d)) / 22));
      }
    }

    // 2. Repel from placed road barricades
    for (const bar of world.barricades) {
      if (!bar.placed) continue;
      const away = new THREE.Vector3().subVectors(pos, bar.position);
      away.y = 0;
      const d = away.length();
      if (d < 15 && d > 0.1) {
        force.add(away.normalize().multiplyScalar((26 * (15 - d)) / 15));
      }
    }

    // 3. Repel from stalled emergency vehicle
    if (world.stalledVehicle.visible) {
      const away = new THREE.Vector3().subVectors(pos, world.stalledVehicle.position);
      away.y = 0;
      const d = away.length();
      if (d < 15 && d > 0.1) {
        force.add(away.normalize().multiplyScalar((22 * (15 - d)) / 15));
      }
    }

    // 4. Village boundary wariness (less wary if panicked!)
    if (pos.x < -18 && this.stress < 70) {
      force.x += (-18 - pos.x) * 0.65;
    }

    // 5. Attraction to deployed Water Stations (calm resting lure, softer once corridor is open!)
    const activeCount = world.checkpoints.filter((c) => c.active).length;
    let nearWater = false;
    for (const ws of world.waterStations) {
      if (!ws.deployed) continue;
      const toWater = new THREE.Vector3().subVectors(ws.position, pos);
      toWater.y = 0;
      const d = toWater.length();
      if (d < 30) {
        if (d < 7) nearWater = true;
        // Once all 3 checkpoints are active, only mildly soothe rather than holding the tiger back
        const waterPull = activeCount === 3 ? 2.5 : d < 6 ? 1.0 : 8.5;
        force.add(toWater.normalize().multiplyScalar(waterPull));
      }
    }

    // 6. Forward Safe Corridor Checkpoints -> Sanctuary progression
    // Always pick the first active checkpoint that is still ahead (east) of the tiger!
    let targetGoal = null;
    for (const cp of world.checkpoints) {
      if (cp.active && pos.x < cp.position.x - 3 && pos.distanceTo(cp.position) > 6.5) {
        targetGoal = cp.position;
        break;
      }
    }
    if (activeCount === 3) {
      // Once all 3 checkpoints are active and tiger is past checkpoint #2 or near #3, guide straight to Sanctuary Gate
      if (pos.x >= world.checkpoints[1].position.x - 2) {
        targetGoal = world.sanctuaryPos;
      } else if (!targetGoal) {
        targetGoal = world.checkpoints[2].position;
      }
    } else if (!targetGoal && activeCount > 0) {
      // Tiger already passed the currently active checkpoints; encourage forward toward the furthest active one or east forest
      const activeList = world.checkpoints.filter((c) => c.active);
      const furthest = activeList[activeList.length - 1];
      if (pos.distanceTo(furthest.position) > 8 && pos.x < furthest.position.x) {
        targetGoal = furthest.position;
      }
    }

    if (targetGoal) {
      const toGoal = new THREE.Vector3().subVectors(targetGoal, pos);
      toGoal.y = 0;
      const d = toGoal.length();
      if (d > 0.5) {
        const pull = activeCount === 3 ? 16.0 : 10.5;
        force.add(toGoal.normalize().multiplyScalar(pull));
      }
    } else {
      // Before corridor is built, tiger prefers forest cover edges over deep village
      const forestCenter = new THREE.Vector3(10, 0, Math.sin(time * 0.2) * 20);
      const toForest = new THREE.Vector3().subVectors(forestCenter, pos);
      toForest.y = 0;
      if (toForest.length() > 8) {
        force.add(toForest.normalize().multiplyScalar(2.4));
      }
    }

    // 7. Sound lure active impulse
    if (this.lureTimer > 0) {
      force.add(this.lureImpulse);
    }

    // 8. Soft obstacle avoidance (houses & trees)
    for (const obs of world.obstacles) {
      const dx = pos.x - obs.x;
      const dz = pos.z - obs.z;
      const distSq = dx * dx + dz * dz;
      const avoidR = obs.radius + 2.4;
      if (distSq < avoidR * avoidR && distSq > 0.01) {
        const dist = Math.sqrt(distSq);
        const push = (avoidR - dist) * 14;
        force.x += (dx / dist) * push;
        force.z += (dz / dist) * push;
      }
    }

    // Keep inside playable valley
    if (pos.x < -MAP_HALF + 6) force.x += 18;
    if (pos.x > MAP_HALF - 4) force.x -= 18;
    if (pos.z < -MAP_HALF + 6) force.z += 18;
    if (pos.z > MAP_HALF - 6) force.z -= 18;

    return { force, nearCivilians, nearWater, activeCount };
  }

  update(dt, time, officerPos, officerRunning, droneActive, soundEngine) {
    if (this.lureTimer > 0) this.lureTimer = Math.max(0, this.lureTimer - dt);

    const { force, nearCivilians, nearWater, activeCount } = this.computeSteering(
      this.position,
      this.velocity,
      dt,
      time
    );

    // Officer proximity & noise interaction
    const officerDist = this.position.distanceTo(officerPos);
    if (officerDist < 20) {
      this.discovered = true;
      const awayOfficer = new THREE.Vector3().subVectors(this.position, officerPos);
      awayOfficer.y = 0;
      if (awayOfficer.lengthSq() > 0.01) {
        awayOfficer.normalize();
        const pushStrength = officerRunning ? 16 : officerDist < 9 ? 9 : 2.5;
        force.add(awayOfficer.multiplyScalar(pushStrength));
      }
    }

    // Stress calculation
    let stressDelta = -1.2; // Base calm recovery in open space
    if (this.position.x > 0) stressDelta -= 1.4; // Forest cover calming
    if (nearWater) stressDelta -= 7.5;
    if (activeCount >= 2 && this.position.x > -6) stressDelta -= 1.2;

    if (nearCivilians > 0) stressDelta += nearCivilians * 3.8;
    if (officerDist < 12 && officerRunning) stressDelta += 6.5;
    else if (officerDist < 6.5) stressDelta += 5.5;
    if (droneActive && officerDist < 14) stressDelta += 1.2;
    if (this.world.stalledVehicle.visible && this.position.distanceTo(this.world.stalledVehicle.position) < 12) {
      stressDelta += 3.5;
    }

    this.stress = THREE.MathUtils.clamp(this.stress + stressDelta * dt, 0, 100);

    // Occasional tiger vocalization when stressed or discovered
    if (this.stress > 55 && time - this.lastGrowlTime > 9) {
      this.lastGrowlTime = time;
      soundEngine?.playTigerGrowl(this.stress);
    }

    // Speed & erratic jitter scale with stress
    let targetSpeed = 4.0;
    if (nearWater && this.stress < 60) targetSpeed = 2.0;
    else if (this.stress >= 80) targetSpeed = 7.2;
    else if (this.stress >= 45) targetSpeed = 5.4;

    if (this.stress >= 75) {
      force.x += Math.sin(time * 5.2) * 8.5;
      force.z += Math.cos(time * 4.7) * 8.5;
    }

    this.velocity.addScaledVector(force, dt * 1.45);
    this.velocity.y = 0;
    if (this.velocity.length() > 0.05) {
      this.velocity.normalize().multiplyScalar(targetSpeed);
    }
    this.position.addScaledVector(this.velocity, dt);
    this.position.x = THREE.MathUtils.clamp(this.position.x, -MAP_HALF + 3, MAP_HALF - 2);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -MAP_HALF + 3, MAP_HALF - 3);

    // Smooth orientation
    const targetHeading = Math.atan2(this.velocity.x, this.velocity.z);
    let diff = targetHeading - this.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.heading += diff * Math.min(1, dt * 6);
    this.mesh.group.rotation.y = this.heading;

    // Animate tiger legs, head, breathing chest, and tail
    const speed = this.velocity.length();
    this.stridePhase += dt * speed * 2.2;
    const swing = Math.sin(this.stridePhase) * 0.45;
    this.mesh.legs[0].rotation.x = swing;
    this.mesh.legs[3].rotation.x = swing;
    this.mesh.legs[1].rotation.x = -swing;
    this.mesh.legs[2].rotation.x = -swing;
    this.mesh.tailPivot.rotation.y = Math.sin(time * 4.2) * 0.35;
    this.mesh.headGroup.rotation.y = Math.sin(time * 1.7) * (this.stress > 60 ? 0.25 : 0.12);
    if (this.mesh.ribcage) {
      const breathRate = this.stress > 70 ? 6.5 : 2.6;
      const breath = 1 + Math.sin(time * breathRate) * 0.035;
      this.mesh.ribcage.scale.set(0.95 * breath, 0.92 * breath, 1.45);
    }

    // Update ground stress ring color
    if (this.stress < 45) {
      this.mesh.ringMat.color.setHex(0x4ade80);
    } else if (this.stress < 80) {
      this.mesh.ringMat.color.setHex(0xfbbf24);
    } else {
      this.mesh.ringMat.color.setHex(0xf87171);
    }
    this.mesh.ringMat.opacity = droneActive ? 0.85 : 0.45;

    // Spawn footprints along travel path
    if (this.position.distanceTo(this.lastFootprintPos) >= 3.2) {
      this.spawnFootprint(this.position, this.heading);
      this.lastFootprintPos.copy(this.position);
    }
    this.footprintMat.opacity = droneActive ? 0.88 : 0.38;

    // Update Predicted Path Trail (more visible & accurate when calm or during drone scan)
    this.updatePrediction(dt, time, droneActive);
  }

  spawnFootprint(pos, heading) {
    const paw = new THREE.Mesh(new THREE.CircleGeometry(0.32, 8), this.footprintMat);
    paw.rotation.x = -Math.PI / 2;
    paw.position.set(pos.x, 0.065, pos.z);
    paw.rotation.z = heading;
    this.scene.add(paw);
    this.footprints.push(paw);
    if (this.footprints.length > 36) {
      const old = this.footprints.shift();
      this.scene.remove(old);
      old.geometry.dispose();
    }
  }

  updatePrediction(dt, time, droneActive) {
    const showStrength = droneActive ? 0.85 : this.discovered ? 0.42 : 0.0;
    this.predMat.opacity = showStrength;
    if (showStrength <= 0.01) return;

    // Stress reduces prediction accuracy
    const uncertainty = this.stress >= 80 ? 2.6 : this.stress >= 45 ? 1.1 : 0.25;
    this.predMat.color.setHex(this.stress >= 80 ? 0xf87171 : 0x38bdf8);

    const simPos = this.position.clone();
    const simVel = this.velocity.clone();
    const stepDt = 0.75;

    for (let i = 0; i < this.predictionDots.length; i++) {
      const { force } = this.computeSteering(simPos, simVel, stepDt, time + i * stepDt);
      simVel.addScaledVector(force, stepDt * 1.1);
      simVel.y = 0;
      if (simVel.length() > 0.1) simVel.normalize().multiplyScalar(4.4);
      simPos.addScaledVector(simVel, stepDt);

      const jitterX = Math.sin(time * 3 + i * 1.9) * uncertainty * (i * 0.22);
      const jitterZ = Math.cos(time * 2.6 + i * 2.1) * uncertainty * (i * 0.22);
      this.predictionDots[i].position.set(simPos.x + jitterX, 0.38, simPos.z + jitterZ);
      const scale = Math.max(0.45, 1.15 - i * 0.07);
      this.predictionDots[i].scale.setScalar(scale);
    }
  }

  dispose() {
    for (const fp of this.footprints) {
      this.scene.remove(fp);
      fp.geometry.dispose();
    }
    for (const dot of this.predictionDots) {
      this.scene.remove(dot);
      dot.geometry.dispose();
    }
    this.footprintMat.dispose();
    this.predMat.dispose();
  }
}
