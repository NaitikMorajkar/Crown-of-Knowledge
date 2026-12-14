import * as THREE from 'three';

export interface ParticleSystem {
  points: THREE.Points;
  update: (delta: number, mode: 'petals' | 'embers' | 'gold' | 'violet') => void;
  burst: (origin: THREE.Vector3, colorHex: number, count?: number) => void;
}

export function createParticleSystem(spriteTex: THREE.CanvasTexture): ParticleSystem {
  const total = 220;
  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const velocities = new Float32Array(total * 3);
  const lifetimes = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 18;
    positions[i * 3 + 1] = Math.random() * 8;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 18;
    velocities[i * 3] = (Math.random() - 0.5) * 0.4;
    velocities[i * 3 + 1] = 0.4 + Math.random() * 0.7;
    velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
    lifetimes[i] = 0;
    colors[i * 3] = 1;
    colors[i * 3 + 1] = 0.85;
    colors[i * 3 + 2] = 0.5;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.24,
    map: spriteTex,
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    opacity: 0.85,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  const tmpColor = new THREE.Color();

  const burst = (origin: THREE.Vector3, colorHex: number, count = 48) => {
    tmpColor.setHex(colorHex);
    let spawned = 0;
    for (let i = 0; i < total && spawned < count; i++) {
      if (lifetimes[i] <= 0) {
        positions[i * 3] = origin.x + (Math.random() - 0.5) * 0.5;
        positions[i * 3 + 1] = origin.y + Math.random() * 1.4;
        positions[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 0.5;

        const theta = Math.random() * Math.PI * 2;
        const speed = 2.4 + Math.random() * 4.2;
        velocities[i * 3] = Math.cos(theta) * speed;
        velocities[i * 3 + 1] = 1.5 + Math.random() * 3.8;
        velocities[i * 3 + 2] = Math.sin(theta) * speed;

        colors[i * 3] = tmpColor.r;
        colors[i * 3 + 1] = tmpColor.g;
        colors[i * 3 + 2] = tmpColor.b;
        lifetimes[i] = 0.9 + Math.random() * 0.6;
        spawned++;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  };

  const update = (delta: number, mode: 'petals' | 'embers' | 'gold' | 'violet') => {
    if (mode === 'petals') tmpColor.setHex(0xf9a8d4);
    else if (mode === 'gold') tmpColor.setHex(0xfbbf24);
    else if (mode === 'violet') tmpColor.setHex(0xa855f7);
    else tmpColor.setHex(0x6ee7b7);

    for (let i = 0; i < total; i++) {
      const idx = i * 3;
      if (lifetimes[i] > 0) {
        lifetimes[i] -= delta;
        velocities[idx + 1] -= delta * 5.2;
        positions[idx] += velocities[idx] * delta;
        positions[idx + 1] = Math.max(0.05, positions[idx + 1] + velocities[idx + 1] * delta);
        positions[idx + 2] += velocities[idx + 2] * delta;
      } else {
        const driftDir = mode === 'petals' ? -0.55 : 0.45;
        positions[idx] += Math.sin(i + positions[idx + 1]) * delta * 0.35;
        positions[idx + 1] += driftDir * delta;
        positions[idx + 2] += Math.cos(i + positions[idx]) * delta * 0.35;

        colors[idx] += (tmpColor.r - colors[idx]) * 0.08;
        colors[idx + 1] += (tmpColor.g - colors[idx + 1]) * 0.08;
        colors[idx + 2] += (tmpColor.b - colors[idx + 2]) * 0.08;

        if (positions[idx + 1] < 0.05 || positions[idx + 1] > 8.5) {
          positions[idx] = (Math.random() - 0.5) * 16;
          positions[idx + 1] = mode === 'petals' ? 7.5 + Math.random() : 0.2;
          positions[idx + 2] = (Math.random() - 0.5) * 16;
        }
      }
    }

    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  };

  return {
    points,
    update,
    burst,
  };
}
