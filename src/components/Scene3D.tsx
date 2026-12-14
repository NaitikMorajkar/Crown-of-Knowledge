import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { BattleAnimEvent, BiomeType, GamePhase, PrologueBeat } from '../lib/types';
import { createDemonRig, createKingRig, createQueenRig, createSageRig } from '../three/characters';
import { createWorldEnvironments } from '../three/environments';
import {
  createContactShadowTexture,
  createParticleSpriteTexture,
  createStoneFloorTexture,
} from '../three/materials';
import { createParticleSystem } from '../three/particles';

interface Scene3DProps {
  phase: GamePhase;
  prologueBeat: PrologueBeat;
  biome: BiomeType;
  bladeTier: number;
  isMalakor: boolean;
  remainingDemons: number;
  animEvent: BattleAnimEvent;
}

interface SceneSnapshot {
  phase: GamePhase;
  prologueBeat: PrologueBeat;
  biome: BiomeType;
  bladeTier: number;
  isMalakor: boolean;
  remainingDemons: number;
  animEvent: BattleAnimEvent;
}

// Module-level scratch vectors to ensure zero GC inside the render loop
const _targetCamPos = new THREE.Vector3(0, 3.6, 9.2);
const _targetLookAt = new THREE.Vector3(0, 1.4, 0);
const _currLookAt = new THREE.Vector3(0, 1.4, 0);
const _targetSkyColor = new THREE.Color(0x141824);
const _targetKeyColor = new THREE.Color(0xfff1d6);
const _burstOrigin = new THREE.Vector3();

export function Scene3D({
  phase,
  prologueBeat,
  biome,
  bladeTier,
  isMalakor,
  remainingDemons,
  animEvent,
}: Scene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const snapshotRef = useRef<SceneSnapshot>({
    phase,
    prologueBeat,
    biome,
    bladeTier,
    isMalakor,
    remainingDemons,
    animEvent,
  });

  useEffect(() => {
    snapshotRef.current = {
      phase,
      prologueBeat,
      biome,
      bladeTier,
      isMalakor,
      remainingDemons,
      animEvent,
    };
  }, [phase, prologueBeat, biome, bladeTier, isMalakor, remainingDemons, animEvent]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x141824);
    scene.fog = new THREE.FogExp2(0x141824, 0.032);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 140);
    camera.position.set(0, 3.6, 9.2);
    camera.lookAt(_currLookAt);

    // 3-Point Studio & World Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x8fa8ff, 0x2a231c, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.1);
    keyLight.position.set(6, 12, 8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 40;
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x818cf8, 0.95);
    rimLight.position.set(-7, 6, -9);
    scene.add(rimLight);

    // Procedural Textures & World Assembly
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const floorTex = createStoneFloorTexture(maxAniso);
    const shadowTex = createContactShadowTexture();
    const spriteTex = createParticleSpriteTexture();

    const world = createWorldEnvironments(floorTex);
    scene.add(world.root);

    const king = createKingRig(shadowTex);
    const queen = createQueenRig(shadowTex, isSoftwareGl);
    const demon = createDemonRig(shadowTex);
    const sage = createSageRig(shadowTex);
    const particles = createParticleSystem(spriteTex);

    // Queued shadow demons waiting sequentially behind the active challenger
    const queuedDemons = [0, 1, 2, 3].map(() => {
      const rig = createDemonRig(shadowTex);
      rig.root.scale.setScalar(0.88);
      rig.root.visible = false;
      scene.add(rig.root);
      return rig;
    });

    scene.add(king.root, queen.root, demon.root, sage.root, particles.points);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    let lastAnimSeq = 0;
    let slashTimer = 0;
    let counterTimer = 0;
    let demonFade = 1;
    let prisonShatter = 0;
    let lastBladeTier = -1;
    let lastBossFlag: boolean | null = null;

    let pointerX = 0;
    let pointerY = 0;
    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      pointerX = nx * 0.45;
      pointerY = ny * 0.2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const snap = snapshotRef.current;

      if (snap.bladeTier !== lastBladeTier) {
        lastBladeTier = snap.bladeTier;
        king.setBladeTier(snap.bladeTier);
      }

      if (snap.isMalakor !== lastBossFlag) {
        lastBossFlag = snap.isMalakor;
        demon.setBossMode(snap.isMalakor);
      }

      // Detect new animation triggers
      if (snap.animEvent.seq !== lastAnimSeq) {
        lastAnimSeq = snap.animEvent.seq;
        if (snap.animEvent.type === 'king_slash') {
          slashTimer = 0.85;
          _burstOrigin.copy(demon.root.position);
          particles.burst(_burstOrigin, 0xfbbf24, 52);
        } else if (snap.animEvent.type === 'demon_counter') {
          counterTimer = 0.7;
          _burstOrigin.copy(king.root.position);
          particles.burst(_burstOrigin, 0xf43f5e, 42);
        } else if (snap.animEvent.type === 'sunblade_upgrade') {
          _burstOrigin.copy(king.root.position);
          particles.burst(_burstOrigin, 0xfde047, 60);
        } else if (snap.animEvent.type === 'chapter_clear') {
          _burstOrigin.copy(king.root.position);
          particles.burst(_burstOrigin, 0xfbbf24, 72);
        }
      }

      if (slashTimer > 0) slashTimer = Math.max(0, slashTimer - delta);
      if (counterTimer > 0) counterTimer = Math.max(0, counterTimer - delta);

      // Update floating environment accents
      world.floatingStones.forEach((obj, idx) => {
        obj.rotation.y += delta * (0.8 + (idx % 3) * 0.2);
      });

      // State-driven choreography & lighting
      let particleMode: 'petals' | 'embers' | 'gold' | 'violet' = 'gold';

      if (snap.phase === 'upload') {
        world.applyMode('wedding');
        _targetSkyColor.setHex(0x141724);
        _targetKeyColor.setHex(0xffd78a);
        keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, 2.2, 4, delta);
        hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, 0.85, 4, delta);

        king.root.visible = true;
        queen.root.visible = true;
        demon.root.visible = true;
        sage.root.visible = false;

        king.root.position.set(-1.15, 0, 0.8);
        king.root.rotation.y = 0.42;
        queen.root.position.set(1.45, 0.12 + Math.sin(elapsed * 1.8) * 0.08, 0.35);
        queen.root.rotation.y = -0.35;
        queen.prisonGroup.visible = true;
        demon.root.position.set(0.25, 0, -4.4);
        demon.root.rotation.y = 0;
        queuedDemons.forEach((qd) => {
          qd.root.visible = false;
        });

        const desktopShift = window.innerWidth >= 1024 ? -1.85 : 0;
        _targetCamPos.set(
          desktopShift + Math.sin(elapsed * 0.18) * 0.9 + pointerX,
          3.15 - pointerY,
          7.6,
        );
        _targetLookAt.set(desktopShift * 0.85, 1.45, -0.6);
        particleMode = 'petals';
        prisonShatter = THREE.MathUtils.damp(prisonShatter, 0, 4, delta);
      } else if (snap.phase === 'prologue_cutscene') {
        queuedDemons.forEach((qd) => {
          qd.root.visible = false;
        });
        if (snap.prologueBeat === 1) {
          world.applyMode('wedding');
          _targetSkyColor.setHex(0x2d2436);
          _targetKeyColor.setHex(0xffd89b);
          keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, 2.5, 4, delta);
          king.root.visible = true;
          queen.root.visible = true;
          demon.root.visible = false;
          sage.root.visible = false;
          queen.prisonGroup.visible = false;

          king.root.position.set(-0.75, 0, 0);
          king.root.rotation.y = Math.PI / 2 - 0.2;
          queen.root.position.set(0.75, 0, 0);
          queen.root.rotation.y = -Math.PI / 2 + 0.2;

          _targetCamPos.set(Math.sin(elapsed * 0.25) * 1.1, 2.5, 5.4);
          _targetLookAt.set(0, 1.35, 0);
          particleMode = 'petals';
        } else if (snap.prologueBeat === 2) {
          world.applyMode('abduction');
          _targetSkyColor.setHex(0x0c0716);
          _targetKeyColor.setHex(0xc084fc);
          keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, 1.5, 4, delta);
          king.root.visible = true;
          queen.root.visible = true;
          demon.root.visible = true;
          sage.root.visible = false;
          queen.prisonGroup.visible = true;

          king.root.position.set(-2.2, 0, 1.4);
          king.root.rotation.y = 0.6;
          queen.root.position.set(1.6, 0.9 + Math.sin(elapsed * 2) * 0.14, -1.6);
          queen.root.rotation.y = -0.35;
          demon.setBossMode(true);
          demon.root.position.set(2.3, 0.3, -2.9);
          demon.root.rotation.y = -0.4;

          _targetCamPos.set(-0.8, 3.0, 6.8);
          _targetLookAt.set(0.8, 1.7, -1.2);
          particleMode = 'violet';
        } else if (snap.prologueBeat === 3) {
          world.applyMode('forest');
          _targetSkyColor.setHex(0x0b1d19);
          _targetKeyColor.setHex(0xbae6fd);
          keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, 1.9, 4, delta);
          king.root.visible = true;
          queen.root.visible = false;
          demon.root.visible = false;
          sage.root.visible = true;

          king.root.position.set(-1.7, 0, 1.1);
          king.root.rotation.y = 0.72;
          sage.root.position.set(1.5, 0, -1.2);
          sage.root.rotation.y = -0.65;

          _targetCamPos.set(0.2, 2.7, 6.4);
          _targetLookAt.set(0, 1.45, 0);
          particleMode = 'embers';
        } else {
          // Beat 4: The Demon Gauntlet — King draws glowing sword before the first Demon Gate
          world.applyMode('forest');
          _targetSkyColor.setHex(0x091616);
          _targetKeyColor.setHex(0xfde68a);
          keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, 2.25, 4, delta);

          king.root.visible = true;
          queen.root.visible = false;
          demon.root.visible = true;
          sage.root.visible = false;
          demon.setBossMode(false);

          king.root.position.set(-1.9, 0, 1.1);
          king.root.rotation.y = Math.PI / 2 - 0.18;
          demon.root.position.set(2.35, 0, -0.55);
          demon.root.rotation.y = -Math.PI / 2 + 0.18;

          _targetCamPos.set(-1.2, 2.15, 5.4);
          _targetLookAt.set(0.2, 1.5, 0.25);
          particleMode = 'gold';
        }
        prisonShatter = THREE.MathUtils.damp(prisonShatter, 0, 4, delta);
      } else if (snap.phase === 'rescue_finale') {
        world.applyMode('finale');
        _targetSkyColor.setHex(0x3a2a1e);
        _targetKeyColor.setHex(0xffe099);
        keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, 2.8, 3, delta);
        hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, 1.1, 3, delta);

        king.root.visible = true;
        queen.root.visible = true;
        demon.root.visible = false;
        sage.root.visible = false;
        queuedDemons.forEach((qd) => {
          qd.root.visible = false;
        });

        king.root.position.set(-0.85, 0, 0.2);
        king.root.rotation.y = Math.PI / 2 - 0.3;
        queen.root.position.set(0.85, 0, 0.2);
        queen.root.rotation.y = -Math.PI / 2 + 0.3;

        prisonShatter = THREE.MathUtils.damp(prisonShatter, 1, 2.4, delta);
        queen.prisonGroup.visible = prisonShatter < 0.96;

        _targetCamPos.set(Math.sin(elapsed * 0.22) * 1.6, 2.6, 5.8);
        _targetLookAt.set(0, 1.35, 0.2);
        particleMode = 'petals';
      } else {
        // Gauntlet Battle / Chapter Reset / Chapter Victory
        world.applyMode(snap.biome);
        if (snap.biome === 'forest') {
          _targetSkyColor.setHex(0x0a1e18);
          _targetKeyColor.setHex(0xbef264);
          particleMode = 'embers';
        } else if (snap.biome === 'bridge') {
          _targetSkyColor.setHex(0x211112);
          _targetKeyColor.setHex(0xfdba74);
          particleMode = 'gold';
        } else {
          _targetSkyColor.setHex(0x120a1f);
          _targetKeyColor.setHex(0xe9d5ff);
          particleMode = 'violet';
        }
        keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, 2.1, 4, delta);

        king.root.visible = true;
        demon.root.visible = snap.phase !== 'chapter_victory';
        sage.root.visible = snap.phase === 'chapter_victory';
        queen.root.visible = snap.biome === 'citadel';
        queen.prisonGroup.visible = true;
        prisonShatter = 0;

        // King dash on slash, recoil on counter
        const slashOffset = slashTimer > 0 ? Math.sin((slashTimer / 0.85) * Math.PI) * 1.9 : 0;
        const hitRecoil = counterTimer > 0 ? -Math.sin((counterTimer / 0.7) * Math.PI) * 0.65 : 0;
        king.root.position.x = THREE.MathUtils.damp(king.root.position.x, -2.0 + slashOffset + hitRecoil, 10, delta);
        king.root.position.z = THREE.MathUtils.damp(king.root.position.z, 0.9, 10, delta);
        king.root.rotation.y = THREE.MathUtils.damp(king.root.rotation.y, Math.PI / 2 - 0.15, 8, delta);

        // Demon lunge on counter, fade on victory
        const demonLunge = counterTimer > 0 ? -Math.sin((counterTimer / 0.7) * Math.PI) * 1.45 : 0;
        demon.root.position.x = THREE.MathUtils.damp(demon.root.position.x, 2.0 + demonLunge, 10, delta);
        demon.root.position.z = THREE.MathUtils.damp(demon.root.position.z, -0.35, 10, delta);
        demon.root.rotation.y = THREE.MathUtils.damp(demon.root.rotation.y, -Math.PI / 2 + 0.15, 8, delta);

        const targetDemonOpacity = slashTimer > 0.25 ? 0.25 : 1;
        demonFade = THREE.MathUtils.damp(demonFade, targetDemonOpacity, 8, delta);
        demon.materialsToFade.forEach((m) => {
          m.opacity = demonFade;
        });

        sage.root.position.set(1.8, 0, -0.5);
        sage.root.rotation.y = -Math.PI / 2 + 0.2;

        if (queen.root.visible) {
          queen.root.position.set(0.2, 2.3 + Math.sin(elapsed * 2) * 0.16, -4.6);
          queen.root.rotation.y = 0;
        }

        // Sequential lineup of remaining Demons queued behind the active challenger
        const queueVisibleCount =
          snap.phase === 'gauntlet_battle' ? Math.min(queuedDemons.length, snap.remainingDemons) : 0;
        queuedDemons.forEach((qd, idx) => {
          qd.root.visible = idx < queueVisibleCount;
          if (qd.root.visible) {
            const targetX = 3.85 + idx * 1.55;
            const targetZ = -1.6 - idx * 1.15;
            qd.root.position.x = THREE.MathUtils.damp(qd.root.position.x, targetX, 6, delta);
            qd.root.position.z = THREE.MathUtils.damp(qd.root.position.z, targetZ, 6, delta);
            qd.root.rotation.y = -Math.PI / 2 + 0.18;
            qd.bodyGroup.position.y = Math.sin(elapsed * 1.8 + idx * 0.9) * 0.035;
          }
        });

        // Dynamic Battle Camera + hit-shake
        const shakeX = counterTimer > 0 ? Math.sin(elapsed * 55) * 0.16 * counterTimer : 0;
        const shakeY = counterTimer > 0 ? Math.cos(elapsed * 48) * 0.12 * counterTimer : 0;
        const zoomIn = slashTimer > 0 ? 1.15 : 0;

        _targetCamPos.set(0.1 + shakeX, 3.05 + shakeY, 7.35 - zoomIn);
        _targetLookAt.set(0, 1.35, -0.2);
      }

      // Character procedural idle & combat limb animations
      king.bodyGroup.position.y = Math.sin(elapsed * 2.4) * 0.03;
      king.cape.rotation.x = 0.16 + Math.sin(elapsed * 3.1) * 0.06;
      king.auraRing.rotation.z = elapsed * 1.6;
      const isBeat4Draw = snap.phase === 'prologue_cutscene' && snap.prologueBeat === 4;
      const targetArmSwing =
        slashTimer > 0
          ? -1.4 * Math.sin((slashTimer / 0.85) * Math.PI)
          : isBeat4Draw
            ? -1.15 + Math.sin(elapsed * 2.2) * 0.06
            : Math.sin(elapsed * 2) * 0.06;
      king.swordArm.rotation.x = THREE.MathUtils.damp(king.swordArm.rotation.x, targetArmSwing, 14, delta);

      demon.bodyGroup.position.y = Math.sin(elapsed * 2.1 + 1.2) * 0.04;
      demon.rightArm.rotation.x =
        counterTimer > 0
          ? -1.2 * Math.sin((counterTimer / 0.7) * Math.PI)
          : Math.sin(elapsed * 1.9) * 0.08;

      sage.orbMesh.rotation.y = elapsed * 1.5;
      sage.orbMesh.position.y = 2.42 + Math.sin(elapsed * 2.5) * 0.08;

      // Queen crystal prison shatter animation
      queen.prisonGroup.rotation.y = elapsed * 0.35;
      queen.shards.forEach((shard) => {
        shard.mesh.position.copy(shard.basePos).addScaledVector(shard.dir, prisonShatter * 4.5);
        shard.mesh.scale.setScalar(Math.max(0.01, 1 - prisonShatter));
      });
      queen.prisonLight.intensity = 2.2 * (1 - prisonShatter);

      // Smooth sky, fog, and camera damping
      (scene.background as THREE.Color).lerp(_targetSkyColor, 1 - Math.exp(-3.5 * delta));
      (scene.fog as THREE.FogExp2).color.copy(scene.background as THREE.Color);
      keyLight.color.lerp(_targetKeyColor, 1 - Math.exp(-3.5 * delta));

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 5.5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 5.5, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 5.5, delta);
      _currLookAt.x = THREE.MathUtils.damp(_currLookAt.x, _targetLookAt.x, 6, delta);
      _currLookAt.y = THREE.MathUtils.damp(_currLookAt.y, _targetLookAt.y, 6, delta);
      _currLookAt.z = THREE.MathUtils.damp(_currLookAt.z, _targetLookAt.z, 6, delta);
      camera.lookAt(_currLookAt);

      particles.update(delta, particleMode);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      floorTex.dispose();
      shadowTex.dispose();
      spriteTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden pointer-events-none select-none z-0">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div
          className="absolute inset-0 flex items-center justify-center p-8"
          style={{
            background:
              'radial-gradient(circle at 50% 35%, rgba(212, 175, 55, 0.16), rgba(11, 13, 20, 0.96) 70%)',
          }}
        >
          <div className="text-center max-w-md">
            <p className="font-display text-xl text-[#D4AF37]">Royal Stage</p>
            <p className="mt-2 text-sm text-[#A3ABB8]">
              WebGL rendering is paused on this device, while your quest trials remain fully playable.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
