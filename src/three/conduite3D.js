import * as THREE from 'three';

// Trouve le point de route le plus proche pour déposer la voiture
export function trouverRouteLaPlusProche(px, pz, routes = []) {
  let meilleureDist = Infinity;
  let meilleurX = px;
  let meilleurZ = pz;
  let meilleurCap = 0;

  routes.forEach(r => {
    if (!Array.isArray(r.pts) || r.pts.length < 2) return;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [x1, z1] = r.pts[i];
      const [x2, z2] = r.pts[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const lenSq = dx * dx + dz * dz;
      if (lenSq < 0.04) continue;
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
      const projX = x1 + t * dx;
      const projZ = z1 + t * dz;
      const dist = Math.hypot(px - projX, pz - projZ);
      if (dist < meilleureDist) {
        meilleureDist = dist;
        meilleurX = projX;
        meilleurZ = projZ;
        meilleurCap = Math.atan2(dx, dz);
      }
    }
  });

  return meilleureDist < Infinity
    ? { x: meilleurX, z: meilleurZ, heading: meilleurCap }
    : { x: px, z: pz, heading: 0 };
}

// Construit ou rattache le modèle 3D de la voiture de conduite
export function assurerMaillageVoiture(etatConduite, scene) {
  if (etatConduite.carGroup) {
    if (!scene.children.includes(etatConduite.carGroup)) scene.add(etatConduite.carGroup);
    return;
  }

  const voiture = new THREE.Group();

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.42, 2.35),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.25, metalness: 0.45 })
  );
  chassis.position.y = 0.36;
  chassis.castShadow = true;
  voiture.add(chassis);

  const cabine = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.36, 1.25),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.15, metalness: 0.7 })
  );
  cabine.position.set(0, 0.72, -0.12);
  cabine.castShadow = true;
  voiture.add(cabine);

  const matPhares = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  [-0.38, 0.38].forEach(lx => {
    const phare = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.06), matPhares);
    phare.position.set(lx, 0.38, 1.18);
    voiture.add(phare);
  });

  const matFrein = new THREE.MeshBasicMaterial({ color: '#7f1d1d' });
  etatConduite.brakeLightMat = matFrein;
  [-0.38, 0.38].forEach(lx => {
    const feu = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.06), matFrein);
    feu.position.set(lx, 0.38, -1.18);
    voiture.add(feu);
  });

  const geoRoue = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 14);
  geoRoue.rotateZ(Math.PI / 2);
  const matRoue = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.85 });

  const roues = [
    { x: 0.6, z: 0.74, prop: 'frontLeftWheel' },
    { x: -0.6, z: 0.74, prop: 'frontRightWheel' },
    { x: 0.6, z: -0.74, prop: null },
    { x: -0.6, z: -0.74, prop: null }
  ];
  roues.forEach(r => {
    const mesh = new THREE.Mesh(geoRoue, matRoue);
    mesh.position.set(r.x, 0.24, r.z);
    voiture.add(mesh);
    if (r.prop) etatConduite[r.prop] = mesh;
  });

  scene.add(voiture);
  etatConduite.carGroup = voiture;
}

// Met à jour la physique du véhicule et la caméra suiveuse à chaque frame
export function avancerPhysiqueConduite(dt, etatConduite, cibleCamera, spherique, majCamera, majVitesseUI) {
  if (!etatConduite.active || !etatConduite.carGroup) return;

  const k = etatConduite.keys;
  const accel = 18.0;
  const accelArriere = 11.0;
  const decelFrein = 26.0;
  const friction = 5.5;
  const vitesseMax = 24.0;
  const vitesseMaxArriere = -8.5;

  if (k.up) {
    etatConduite.speed = Math.min(vitesseMax, etatConduite.speed + accel * dt);
  } else if (k.down) {
    if (etatConduite.speed > 0.4) {
      etatConduite.speed = Math.max(0, etatConduite.speed - decelFrein * dt);
    } else {
      etatConduite.speed = Math.max(vitesseMaxArriere, etatConduite.speed - accelArriere * dt);
    }
  } else {
    if (Math.abs(etatConduite.speed) <= friction * dt) etatConduite.speed = 0;
    else etatConduite.speed -= Math.sign(etatConduite.speed) * friction * dt;
  }

  if (k.brake) {
    if (Math.abs(etatConduite.speed) <= decelFrein * 1.4 * dt) etatConduite.speed = 0;
    else etatConduite.speed -= Math.sign(etatConduite.speed) * decelFrein * 1.4 * dt;
  }

  if (etatConduite.brakeLightMat) {
    const freine = k.brake || (k.down && etatConduite.speed > 0.2);
    etatConduite.brakeLightMat.color.set(freine ? '#ff2a2a' : '#7f1d1d');
  }

  const braquageCible = (k.left ? 1 : 0) - (k.right ? 1 : 0);
  etatConduite.steerAngle += (braquageCible * 0.55 - etatConduite.steerAngle) * Math.min(1, dt * 10);

  if (etatConduite.frontLeftWheel) etatConduite.frontLeftWheel.rotation.y = etatConduite.steerAngle;
  if (etatConduite.frontRightWheel) etatConduite.frontRightWheel.rotation.y = etatConduite.steerAngle;

  if (Math.abs(etatConduite.speed) > 0.05) {
    const signeDir = etatConduite.speed >= 0 ? 1 : -1;
    const facteurVitesse = Math.min(1, Math.abs(etatConduite.speed) / 6);
    etatConduite.heading += etatConduite.steerAngle * 2.15 * facteurVitesse * signeDir * dt;
    etatConduite.x += Math.sin(etatConduite.heading) * etatConduite.speed * dt;
    etatConduite.z += Math.cos(etatConduite.heading) * etatConduite.speed * dt;
  }

  etatConduite.carGroup.position.set(etatConduite.x, 0.04, etatConduite.z);
  etatConduite.carGroup.rotation.y = etatConduite.heading;

  const thetaVise = etatConduite.heading + Math.PI;
  let deltaTheta = thetaVise - spherique.theta;
  while (deltaTheta > Math.PI) deltaTheta -= Math.PI * 2;
  while (deltaTheta < -Math.PI) deltaTheta += Math.PI * 2;
  spherique.theta += deltaTheta * Math.min(1, dt * 4.5);

  cibleCamera.set(etatConduite.x, 1.3, etatConduite.z);
  majCamera();
  majVitesseUI(Math.round(Math.abs(etatConduite.speed) * 4.2));
}
