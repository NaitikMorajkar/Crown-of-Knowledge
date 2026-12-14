import * as THREE from 'three';
import { createContactShadowMesh } from './materials';

export interface KingRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  cape: THREE.Mesh;
  swordArm: THREE.Group;
  bladeMesh: THREE.Mesh;
  bladeMat: THREE.MeshPhysicalMaterial;
  auraRing: THREE.Mesh;
  auraLight: THREE.PointLight;
  setBladeTier: (tier: number) => void;
}

export interface QueenRig {
  root: THREE.Group;
  figureGroup: THREE.Group;
  prisonGroup: THREE.Group;
  shards: Array<{ mesh: THREE.Mesh; basePos: THREE.Vector3; dir: THREE.Vector3 }>;
  prisonLight: THREE.PointLight;
}

export interface DemonRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  eyeLeft: THREE.Mesh;
  eyeRight: THREE.Mesh;
  wingsGroup: THREE.Group;
  crownGroup: THREE.Group;
  materialsToFade: THREE.MeshStandardMaterial[];
  setBossMode: (isMalakor: boolean) => void;
}

export interface SageRig {
  root: THREE.Group;
  orbMesh: THREE.Mesh;
  orbLight: THREE.PointLight;
}

export function createKingRig(shadowTex: THREE.CanvasTexture): KingRig {
  const root = new THREE.Group();
  root.add(createContactShadowMesh(shadowTex, 1.05));

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const armorMat = new THREE.MeshPhysicalMaterial({
    color: 0xc8d2e0,
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.4,
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6b83a,
    metalness: 0.94,
    roughness: 0.16,
    anisotropy: 0.75,
  });

  const tunicMat = new THREE.MeshStandardMaterial({
    color: 0x1e2c4a,
    metalness: 0.08,
    roughness: 0.78,
  });

  const capeMat = new THREE.MeshPhysicalMaterial({
    color: 0x991b2e,
    roughness: 0.82,
    metalness: 0.04,
    sheen: 0.85,
    sheenColor: new THREE.Color(0xef4444),
    side: THREE.DoubleSide,
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe8c4a4,
    roughness: 0.65,
    metalness: 0.02,
  });

  // 1. Boots & Greaves (bottom-center grounded at y=0)
  const legGeo = new THREE.CylinderGeometry(0.13, 0.15, 0.75, 12);
  const leftLeg = new THREE.Mesh(legGeo, armorMat);
  leftLeg.position.set(-0.18, 0.375, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, armorMat);
  rightLeg.position.set(0.18, 0.375, 0);
  rightLeg.castShadow = true;
  bodyGroup.add(leftLeg, rightLeg);

  // 2. Royal Tunic Skirt & Belt
  const skirtGeo = new THREE.CylinderGeometry(0.28, 0.38, 0.48, 14);
  const skirt = new THREE.Mesh(skirtGeo, tunicMat);
  skirt.position.set(0, 0.82, 0);
  skirt.castShadow = true;
  bodyGroup.add(skirt);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.045, 10, 24), goldMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.set(0, 0.98, 0);
  bodyGroup.add(belt);

  // 3. Chestplate
  const torsoGeo = new THREE.CylinderGeometry(0.35, 0.27, 0.72, 14);
  const torso = new THREE.Mesh(torsoGeo, armorMat);
  torso.position.set(0, 1.32, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Royal Crest Plate
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
  crest.scale.set(1, 1.4, 0.45);
  crest.position.set(0, 1.38, 0.3);
  bodyGroup.add(crest);

  // 4. Pauldrons (Shoulders)
  const pauldronGeo = new THREE.SphereGeometry(0.19, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.6);
  const leftPauldron = new THREE.Mesh(pauldronGeo, goldMat);
  leftPauldron.position.set(-0.42, 1.62, 0);
  leftPauldron.rotation.z = 0.35;
  const rightPauldron = new THREE.Mesh(pauldronGeo, goldMat);
  rightPauldron.position.set(0.42, 1.62, 0);
  rightPauldron.rotation.z = -0.35;
  bodyGroup.add(leftPauldron, rightPauldron);

  // 5. Flowing Crimson Cape
  const capeShape = new THREE.PlaneGeometry(0.84, 1.35, 8, 10);
  const cape = new THREE.Mesh(capeShape, capeMat);
  cape.position.set(0, 1.04, -0.32);
  cape.rotation.x = 0.16;
  cape.castShadow = true;
  bodyGroup.add(cape);

  // 6. Head & Beard/Visor Trim
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 16), skinMat);
  head.position.set(0, 1.88, 0);
  head.castShadow = true;
  bodyGroup.add(head);

  // 7. Golden Crown (Band + 5 spikes)
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 2.04, 0);
  const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.21, 0.11, 16), goldMat);
  crownGroup.add(crownBand);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 6), goldMat);
    spike.position.set(Math.cos(angle) * 0.19, 0.11, Math.sin(angle) * 0.19);
    crownGroup.add(spike);
  }
  bodyGroup.add(crownGroup);

  // 8. Shield Arm (Left)
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.62, 10), armorMat);
  leftArm.position.set(-0.46, 1.28, 0.08);
  leftArm.rotation.z = 0.25;
  leftArm.rotation.x = -0.3;
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.06, 6), goldMat);
  shield.rotation.x = Math.PI / 2;
  shield.position.set(-0.56, 1.18, 0.26);
  bodyGroup.add(leftArm, shield);

  // 9. Sword Arm Pivot (Right) + Upgradable Sunblade
  const swordArm = new THREE.Group();
  swordArm.position.set(0.45, 1.56, 0);
  bodyGroup.add(swordArm);

  const rightForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.075, 0.58, 10), armorMat);
  rightForearm.position.set(0.05, -0.24, 0.12);
  rightForearm.rotation.x = -0.55;
  swordArm.add(rightForearm);

  const hiltGroup = new THREE.Group();
  hiltGroup.position.set(0.08, -0.44, 0.32);
  hiltGroup.rotation.x = Math.PI / 4;
  swordArm.add(hiltGroup);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 8), tunicMat);
  const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.055, 0.08), goldMat);
  crossguard.position.y = 0.14;
  hiltGroup.add(grip, crossguard);

  const bladeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    metalness: 0.92,
    roughness: 0.14,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  });

  const bladeGeo = new THREE.ConeGeometry(0.065, 1.28, 4);
  const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
  bladeMesh.scale.set(1.2, 1, 0.35);
  bladeMesh.position.y = 0.8;
  bladeMesh.castShadow = true;
  hiltGroup.add(bladeMesh);

  // Aura ring around blade hilt for Tier 2 & 3
  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.58, 0.02, 8, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.0,
    }),
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.05;
  root.add(auraRing);

  const auraLight = new THREE.PointLight(0xfbbf24, 0, 5);
  auraLight.position.set(0.5, 1.4, 0.5);
  root.add(auraLight);

  const setBladeTier = (tier: number) => {
    const ringMat = auraRing.material as THREE.MeshBasicMaterial;
    if (tier <= 1) {
      bladeMat.color.setHex(0xe2e8f0);
      bladeMat.emissive.setHex(0x1e293b);
      bladeMat.emissiveIntensity = 0.2;
      bladeMesh.scale.set(1.2, 1.0, 0.35);
      ringMat.opacity = 0;
      auraLight.intensity = 0.2;
    } else if (tier === 2) {
      bladeMat.color.setHex(0xfde68a);
      bladeMat.emissive.setHex(0xf59e0b);
      bladeMat.emissiveIntensity = 1.1;
      bladeMesh.scale.set(1.35, 1.15, 0.42);
      ringMat.color.setHex(0xf59e0b);
      ringMat.opacity = 0.55;
      auraLight.color.setHex(0xf59e0b);
      auraLight.intensity = 1.6;
    } else {
      bladeMat.color.setHex(0xfffbeb);
      bladeMat.emissive.setHex(0xfbbf24);
      bladeMat.emissiveIntensity = 2.2;
      bladeMesh.scale.set(1.55, 1.32, 0.5);
      ringMat.color.setHex(0xfef08a);
      ringMat.opacity = 0.9;
      auraLight.color.setHex(0xfde047);
      auraLight.intensity = 3.0;
    }
  };

  setBladeTier(1);

  return {
    root,
    bodyGroup,
    cape,
    swordArm,
    bladeMesh,
    bladeMat,
    auraRing,
    auraLight,
    setBladeTier,
  };
}

export function createQueenRig(
  shadowTex: THREE.CanvasTexture,
  isSoftwareGl: boolean,
): QueenRig {
  const root = new THREE.Group();
  root.add(createContactShadowMesh(shadowTex, 0.95));

  const figureGroup = new THREE.Group();
  root.add(figureGroup);

  const gownMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8f1e5,
    roughness: 0.52,
    metalness: 0.08,
    sheen: 0.75,
    sheenColor: new THREE.Color(0xfde68a),
  });

  const sashMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4af37,
    metalness: 0.88,
    roughness: 0.2,
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf3d5be,
    roughness: 0.62,
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x3b2314,
    roughness: 0.75,
  });

  // 1. Lathe Royal Gown Skirt
  const points = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.48, 0.02),
    new THREE.Vector2(0.38, 0.52),
    new THREE.Vector2(0.22, 1.02),
    new THREE.Vector2(0.24, 1.38),
    new THREE.Vector2(0.0, 1.42),
  ];
  const gown = new THREE.Mesh(new THREE.LatheGeometry(points, 20), gownMat);
  gown.castShadow = true;
  figureGroup.add(gown);

  // 2. Golden Waist Sash & Collar Trim
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.035, 8, 22), sashMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 1.02;
  figureGroup.add(sash);

  // 3. Arms
  const armGeo = new THREE.CylinderGeometry(0.055, 0.05, 0.5, 10);
  const leftArm = new THREE.Mesh(armGeo, gownMat);
  leftArm.position.set(-0.29, 1.18, 0.08);
  leftArm.rotation.z = 0.28;
  leftArm.rotation.x = -0.35;
  const rightArm = new THREE.Mesh(armGeo, gownMat);
  rightArm.position.set(0.29, 1.18, 0.08);
  rightArm.rotation.z = -0.28;
  rightArm.rotation.x = -0.35;
  figureGroup.add(leftArm, rightArm);

  // 4. Head, Hair & Tiara
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 16), skinMat);
  head.position.set(0, 1.62, 0);
  head.castShadow = true;
  figureGroup.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.205, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.65),
    hairMat,
  );
  hair.position.set(0, 1.65, -0.02);
  hair.rotation.x = -0.25;
  figureGroup.add(hair);

  const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 18, Math.PI), sashMat);
  tiara.position.set(0, 1.79, 0.04);
  tiara.rotation.x = -0.25;
  figureGroup.add(tiara);

  // 5. Floating Violet Crystal Prison
  const prisonGroup = new THREE.Group();
  prisonGroup.position.set(0, 1.05, 0);
  root.add(prisonGroup);

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x8b5cf6,
    emissive: new THREE.Color(0x4c1d95),
    emissiveIntensity: 0.45,
    metalness: 0.1,
    roughness: 0.12,
    transmission: isSoftwareGl ? 0 : 0.78,
    transparent: true,
    opacity: isSoftwareGl ? 0.36 : 0.72,
    ior: 1.65,
    thickness: 1.2,
    clearcoat: 1.0,
    depthWrite: false,
  });

  const shards: QueenRig['shards'] = [];
  const mainCage = new THREE.Mesh(new THREE.OctahedronGeometry(1.18, 0), crystalMat);
  mainCage.scale.set(0.85, 1.35, 0.85);
  mainCage.renderOrder = 2;
  prisonGroup.add(mainCage);
  shards.push({
    mesh: mainCage,
    basePos: new THREE.Vector3(0, 0, 0),
    dir: new THREE.Vector3(0, 1, 0),
  });

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 5), crystalMat);
    const bx = Math.cos(angle) * 0.78;
    const bz = Math.sin(angle) * 0.78;
    shard.position.set(bx, (i % 2 === 0 ? 0.35 : -0.35), bz);
    shard.rotation.z = -Math.cos(angle) * 0.4;
    shard.rotation.x = Math.sin(angle) * 0.4;
    shard.renderOrder = 3;
    prisonGroup.add(shard);
    shards.push({
      mesh: shard,
      basePos: shard.position.clone(),
      dir: new THREE.Vector3(Math.cos(angle), 0.5, Math.sin(angle)).normalize(),
    });
  }

  const prisonLight = new THREE.PointLight(0xa855f7, 2.2, 8);
  prisonLight.position.set(0, 1.3, 0);
  prisonGroup.add(prisonLight);

  return {
    root,
    figureGroup,
    prisonGroup,
    shards,
    prisonLight,
  };
}

export function createDemonRig(shadowTex: THREE.CanvasTexture): DemonRig {
  const root = new THREE.Group();
  root.add(createContactShadowMesh(shadowTex, 1.25));

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x1a1525,
    metalness: 0.68,
    roughness: 0.35,
    transparent: true,
    opacity: 1,
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x3b1d2e,
    metalness: 0.15,
    roughness: 0.72,
    transparent: true,
    opacity: 1,
  });

  const hornMat = new THREE.MeshStandardMaterial({
    color: 0x140d18,
    metalness: 0.45,
    roughness: 0.25,
    transparent: true,
    opacity: 1,
  });

  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: new THREE.Color(0xf43f5e),
    emissiveIntensity: 2.5,
    roughness: 0.2,
    transparent: true,
    opacity: 1,
  });

  const materialsToFade = [obsidianMat, skinMat, hornMat, eyeMat];

  // 1. Lower Pillars / Legs
  const legGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.9, 10);
  const leftLeg = new THREE.Mesh(legGeo, obsidianMat);
  leftLeg.position.set(-0.26, 0.45, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, obsidianMat);
  rightLeg.position.set(0.26, 0.45, 0);
  rightLeg.castShadow = true;
  bodyGroup.add(leftLeg, rightLeg);

  // 2. Towering Armored Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.34, 1.05, 8), obsidianMat);
  torso.position.set(0, 1.38, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // 3. Shoulder Spikes
  const spikeGeo = new THREE.ConeGeometry(0.18, 0.55, 6);
  const leftSpike = new THREE.Mesh(spikeGeo, hornMat);
  leftSpike.position.set(-0.62, 1.92, 0);
  leftSpike.rotation.z = 0.65;
  const rightSpike = new THREE.Mesh(spikeGeo, hornMat);
  rightSpike.position.set(0.62, 1.92, 0);
  rightSpike.rotation.z = -0.65;
  bodyGroup.add(leftSpike, rightSpike);

  // 4. Horned Head & Glowing Eyes
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), skinMat);
  head.position.set(0, 2.15, 0.04);
  head.castShadow = true;
  bodyGroup.add(head);

  const hornGeo = new THREE.ConeGeometry(0.09, 0.68, 7);
  const leftHorn = new THREE.Mesh(hornGeo, hornMat);
  leftHorn.position.set(-0.24, 2.46, -0.02);
  leftHorn.rotation.z = 0.55;
  leftHorn.rotation.x = -0.2;
  const rightHorn = new THREE.Mesh(hornGeo, hornMat);
  rightHorn.position.set(0.24, 2.46, -0.02);
  rightHorn.rotation.z = -0.55;
  rightHorn.rotation.x = -0.2;
  bodyGroup.add(leftHorn, rightHorn);

  const eyeGeo = new THREE.SphereGeometry(0.045, 8, 8);
  const eyeLeft = new THREE.Mesh(eyeGeo, eyeMat);
  eyeLeft.position.set(-0.09, 2.18, 0.25);
  const eyeRight = new THREE.Mesh(eyeGeo, eyeMat);
  eyeRight.position.set(0.09, 2.18, 0.25);
  bodyGroup.add(eyeLeft, eyeRight);

  // 5. Arms & Dark Halberd/Blade
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.64, 1.72, 0);
  const leftClaw = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.85, 8), skinMat);
  leftClaw.position.set(-0.08, -0.35, 0.14);
  leftClaw.rotation.x = -0.45;
  leftArm.add(leftClaw);
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.64, 1.72, 0);
  const rightClaw = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.85, 8), skinMat);
  rightClaw.position.set(0.08, -0.35, 0.14);
  rightClaw.rotation.x = -0.45;
  const darkBlade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.65, 0.22), hornMat);
  darkBlade.position.set(0.12, -0.48, 0.55);
  darkBlade.rotation.x = Math.PI / 3;
  rightArm.add(rightClaw, darkBlade);
  bodyGroup.add(rightArm);

  // 6. Malakor-only Wings & Shadow Crown
  const wingsGroup = new THREE.Group();
  wingsGroup.position.set(0, 1.55, -0.32);
  const wingGeo = new THREE.ConeGeometry(0.55, 1.85, 4);
  const leftWing = new THREE.Mesh(wingGeo, obsidianMat);
  leftWing.scale.set(0.2, 1, 0.7);
  leftWing.position.set(-0.82, 0.35, -0.2);
  leftWing.rotation.z = 0.75;
  leftWing.rotation.y = 0.35;
  const rightWing = new THREE.Mesh(wingGeo, obsidianMat);
  rightWing.scale.set(0.2, 1, 0.7);
  rightWing.position.set(0.82, 0.35, -0.2);
  rightWing.rotation.z = -0.75;
  rightWing.rotation.y = -0.35;
  wingsGroup.add(leftWing, rightWing);
  wingsGroup.visible = false;
  bodyGroup.add(wingsGroup);

  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 2.42, 0.04);
  const crownSpike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 5), eyeMat);
  crownGroup.add(crownSpike);
  crownGroup.visible = false;
  bodyGroup.add(crownGroup);

  const setBossMode = (isMalakor: boolean) => {
    wingsGroup.visible = isMalakor;
    crownGroup.visible = isMalakor;
    const s = isMalakor ? 1.24 : 1.0;
    bodyGroup.scale.set(s, s, s);
    eyeMat.color.setHex(isMalakor ? 0xc026d3 : 0xf43f5e);
    eyeMat.emissive.setHex(isMalakor ? 0xc026d3 : 0xf43f5e);
    obsidianMat.color.setHex(isMalakor ? 0x110b1c : 0x1a1525);
  };

  return {
    root,
    bodyGroup,
    rightArm,
    leftArm,
    eyeLeft,
    eyeRight,
    wingsGroup,
    crownGroup,
    materialsToFade,
    setBossMode,
  };
}

export function createSageRig(shadowTex: THREE.CanvasTexture): SageRig {
  const root = new THREE.Group();
  root.add(createContactShadowMesh(shadowTex, 1.0));

  const robeMat = new THREE.MeshPhysicalMaterial({
    color: 0x1f3b4d,
    roughness: 0.78,
    metalness: 0.08,
    sheen: 0.65,
    sheenColor: new THREE.Color(0x38bdf8),
  });

  const trimMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4af37,
    metalness: 0.85,
    roughness: 0.22,
  });

  const altarMat = new THREE.MeshStandardMaterial({
    color: 0x333b4d,
    roughness: 0.85,
    metalness: 0.1,
  });

  // Altar pedestal
  const altar = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.02, 0.32, 8), altarMat);
  altar.position.y = 0.16;
  altar.receiveShadow = true;
  root.add(altar);

  // Robed Figure
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.55, 12), robeMat);
  robe.position.y = 1.08;
  robe.castShadow = true;
  root.add(robe);

  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), robeMat);
  hood.position.y = 1.92;
  root.add(hood);

  // Arcane Staff
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 2.0, 8), trimMat);
  staff.position.set(0.42, 1.32, 0.18);
  root.add(staff);

  const orbMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.8,
      roughness: 0.15,
    }),
  );
  orbMesh.position.set(0.42, 2.42, 0.18);
  root.add(orbMesh);

  const orbLight = new THREE.PointLight(0x38bdf8, 1.4, 7);
  orbLight.position.set(0.42, 2.42, 0.18);
  root.add(orbLight);

  return {
    root,
    orbMesh,
    orbLight,
  };
}
