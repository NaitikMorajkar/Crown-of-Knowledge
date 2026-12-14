import * as THREE from 'three';
import type { BiomeType } from '../lib/types';

export interface WorldEnvironments {
  root: THREE.Group;
  floorMesh: THREE.Mesh;
  weddingGroup: THREE.Group;
  forestGroup: THREE.Group;
  bridgeGroup: THREE.Group;
  citadelGroup: THREE.Group;
  demonGateGroup: THREE.Group;
  floatingStones: THREE.Object3D[];
  applyMode: (mode: 'wedding' | 'abduction' | BiomeType | 'finale') => void;
}

export function createWorldEnvironments(floorTex: THREE.CanvasTexture): WorldEnvironments {
  const root = new THREE.Group();
  const floatingStones: THREE.Object3D[] = [];

  // Extended Horizon Terrain Floor (never boxed inside walls)
  const floorGeo = new THREE.CircleGeometry(72, 64);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.82,
    metalness: 0.12,
    color: 0x3a4052,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Subtle central stone dais slightly raised (+0.025 on Y to prevent Z-fighting)
  const daisMat = new THREE.MeshStandardMaterial({
    color: 0x4b5163,
    roughness: 0.72,
    metalness: 0.18,
  });
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.4, 0.16, 32), daisMat);
  dais.position.y = 0.08;
  dais.receiveShadow = true;
  root.add(dais);

  // 1. Wedding Courtyard Colonnade (Golden Marble Arch & Pillars)
  const weddingGroup = new THREE.Group();
  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xe9dec8,
    roughness: 0.55,
    metalness: 0.08,
  });
  const goldTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4af37,
    metalness: 0.9,
    roughness: 0.18,
  });

  const pillarPositions = [
    [-5.2, -3.2],
    [5.2, -3.2],
    [-6.6, 0.8],
    [6.6, 0.8],
  ];
  pillarPositions.forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 4.6, 12), marbleMat);
    col.position.set(px, 2.3, pz);
    col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.92), goldTrimMat);
    cap.position.set(px, 4.65, pz);
    weddingGroup.add(col, cap);
  });

  const arch = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.24, 12, 32, Math.PI), marbleMat);
  arch.position.set(0, 2.4, -4.6);
  arch.castShadow = true;
  const archCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), goldTrimMat);
  archCrown.position.set(0, 6.25, -4.6);
  weddingGroup.add(arch, archCrown);
  root.add(weddingGroup);

  // 2. Ancient Sage Forest (Instanced Pine Trees + Glowing Runestones)
  const forestGroup = new THREE.Group();
  const treeCount = 34;
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.8, 8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.9 });
  const canopyGeo = new THREE.ConeGeometry(1.15, 3.4, 7);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.85 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
  trunks.castShadow = true;
  canopies.castShadow = true;

  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();
  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2;
    const radius = 10.5 + (i % 4) * 3.8;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius - 2;
    const s = 0.85 + ((i * 7) % 10) * 0.03;

    dummy.position.set(x, 0.9 * s, z);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 2.9 * s, z);
    dummy.updateMatrix();
    canopies.setMatrixAt(i, dummy.matrix);

    tintColor.setHSL(0.4 + ((i % 5) - 2) * 0.015, 0.45, 0.18 + (i % 3) * 0.04);
    canopies.setColorAt(i, tintColor);
  }
  trunks.computeBoundingSphere();
  canopies.computeBoundingSphere();
  forestGroup.add(trunks, canopies);
  root.add(forestGroup);

  // 3. Mist Chasm Stone Bridge & Braziers
  const bridgeGroup = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3e4454, roughness: 0.86 });
  const span = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.32, 26), stoneMat);
  span.position.set(0, 0.04, 0);
  span.receiveShadow = true;
  bridgeGroup.add(span);

  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: new THREE.Color(0xf97316),
    emissiveIntensity: 2.2,
  });

  for (let i = -3; i <= 3; i++) {
    const z = i * 3.6;
    [-3.3, 3.3].forEach((x) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.35, 0.42), stoneMat);
      post.position.set(x, 0.7, z);
      post.castShadow = true;
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), flameMat);
      flame.position.set(x, 1.55, z);
      bridgeGroup.add(post, flame);
      floatingStones.push(flame);
    });
  }
  root.add(bridgeGroup);

  // 4. Shadow Citadel Basalt Spires & Floating Shards
  const citadelGroup = new THREE.Group();
  const basaltMat = new THREE.MeshStandardMaterial({
    color: 0x161224,
    roughness: 0.48,
    metalness: 0.45,
  });
  const crystalGlowMat = new THREE.MeshStandardMaterial({
    color: 0x7c3aed,
    emissive: new THREE.Color(0x6d28d9),
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const rad = 9.5 + (i % 2) * 3.2;
    const h = 5.5 + (i % 3) * 2.4;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.9, h, 5), basaltMat);
    spire.position.set(Math.cos(angle) * rad, h / 2, Math.sin(angle) * rad - 2);
    spire.castShadow = true;
    citadelGroup.add(spire);

    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), crystalGlowMat);
    shard.position.set(
      Math.cos(angle + 0.25) * (rad - 2.2),
      2.6 + (i % 3) * 0.8,
      Math.sin(angle + 0.25) * (rad - 2.2) - 2,
    );
    citadelGroup.add(shard);
    floatingStones.push(shard);
  }
  root.add(citadelGroup);

  // 5. Obsidian Demon Gate Archway (for Beat 4 & Gauntlet Stages)
  const demonGateGroup = new THREE.Group();
  demonGateGroup.position.set(3.4, 0, -1.2);
  demonGateGroup.rotation.y = -Math.PI / 2 + 0.15;

  const gateLeft = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.4, 0.75), basaltMat);
  gateLeft.position.set(-2.1, 2.2, 0);
  gateLeft.castShadow = true;
  const gateRight = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.4, 0.75), basaltMat);
  gateRight.position.set(2.1, 2.2, 0);
  gateRight.castShadow = true;
  const gateLintels = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.65, 0.9), basaltMat);
  gateLintels.position.set(0, 4.55, 0);
  gateLintels.castShadow = true;
  const gateRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), crystalGlowMat);
  gateRune.position.set(0, 4.55, 0.48);
  demonGateGroup.add(gateLeft, gateRight, gateLintels, gateRune);
  floatingStones.push(gateRune);
  root.add(demonGateGroup);

  const applyMode = (mode: 'wedding' | 'abduction' | BiomeType | 'finale') => {
    weddingGroup.visible = mode === 'wedding' || mode === 'abduction' || mode === 'finale';
    forestGroup.visible = mode === 'forest';
    bridgeGroup.visible = mode === 'bridge';
    citadelGroup.visible = mode === 'citadel' || mode === 'abduction';
    demonGateGroup.visible = mode === 'forest' || mode === 'bridge' || mode === 'citadel';

    if (mode === 'wedding' || mode === 'finale') {
      floorMat.color.setHex(0xd6c7ad);
      daisMat.color.setHex(0xe5d7be);
    } else if (mode === 'forest') {
      floorMat.color.setHex(0x1f302b);
      daisMat.color.setHex(0x364943);
    } else if (mode === 'bridge') {
      floorMat.color.setHex(0x283042);
      daisMat.color.setHex(0x475166);
    } else {
      floorMat.color.setHex(0x1c162b);
      daisMat.color.setHex(0x2c2242);
    }
  };

  applyMode('wedding');

  return {
    root,
    floorMesh,
    weddingGroup,
    forestGroup,
    bridgeGroup,
    citadelGroup,
    demonGateGroup,
    floatingStones,
    applyMode,
  };
}
