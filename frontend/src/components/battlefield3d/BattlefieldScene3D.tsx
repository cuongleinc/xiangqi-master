import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { getPiece, indexFromRowCol, parseFen } from '@repo/xiangqi-core';
import { Color } from '@repo/shared';
import { useBattlefield3dStore } from '../../stores/battlefield3d.store';
import { uciToCoords } from '../../lib/notation';
import { boardToWorld, clamp01, easeInOutCubic, getCameraPresetPose, worldToBoard } from './three/coords';
import { createMaterialLibrary } from './three/materials';
import { createUnitRig, type UnitRig3D } from './three/unit-models';
import { createWarCampScene } from './three/war-camp-scene';
import { CombatDirector3D } from './three/combat-fx-3d';

interface LivePieceEntity {
  id: number;
  pieceCode: number;
  row: number;
  col: number;
  rig: UnitRig3D;
  moveAnim?: {
    from: THREE.Vector3;
    to: THREE.Vector3;
    startMs: number;
    durationMs: number;
    isHorse: boolean;
  };
}

function findKingCoord(fen: string, side: Color | null): [number, number] | null {
  if (!side) return null;
  try {
    const { board } = parseFen(fen);
    const target = side === Color.RED ? 1 : 8;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        if (getPiece(board, indexFromRowCol(r, c)) === target) return [r, c];
      }
    }
    return null;
  } catch {
    return null;
  }
}

export const BattlefieldScene3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const calloutRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const activeCombat = useBattlefield3dStore((s) => s.activeCombat);
  const checkBannerText = useBattlefield3dStore((s) => s.checkBannerText);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('Trình duyệt không hỗ trợ WebGL để hiển thị Sa Bàn 3D.');
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x4a3525);
    scene.fog = new THREE.FogExp2(0x4a3525, 0.0085);

    // Warm golden-hour sunset panorama sky dome
    const skyGeo = new THREE.SphereGeometry(110, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp((dir.y + 0.08) / 0.82, 0.0, 1.0);
          vec3 horizon = vec3(0.66, 0.42, 0.24);
          vec3 mid = vec3(0.28, 0.19, 0.17);
          vec3 zenith = vec3(0.07, 0.09, 0.16);
          vec3 col = mix(horizon, mid, smoothstep(0.0, 0.36, h));
          col = mix(col, zenith, smoothstep(0.36, 1.0, h));

          // Soft warm late-afternoon sun glow on the western horizon
          vec3 sunDir = normalize(vec3(0.42, 0.22, -0.88));
          float sunDot = max(0.0, dot(dir, sunDir));
          col += vec3(0.95, 0.64, 0.28) * pow(sunDot, 10.0) * 0.45;
          col += vec3(1.0, 0.90, 0.68) * pow(sunDot, 140.0) * 0.72;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    // ── Camera & 360° OrbitControls ──
    const initialState = useBattlefield3dStore.getState();
    const initialPose = getCameraPresetPose(
      initialState.cameraPreset,
      initialState.flipped,
      width / Math.max(1, height),
    );
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.2, 220);
    camera.position.copy(initialPose.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(initialPose.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minPolarAngle = 0.12;
    controls.maxPolarAngle = Math.PI / 2.28;
    controls.minDistance = 8.5;
    controls.maxDistance = 60;
    controls.update();

    // Smooth camera transition state (canceled immediately if user grabs OrbitControls)
    let camTransition: {
      fromPos: THREE.Vector3;
      toPos: THREE.Vector3;
      fromTarget: THREE.Vector3;
      toTarget: THREE.Vector3;
      startMs: number;
      durationMs: number;
    } | null = null;

    const cancelTransition = () => {
      camTransition = null;
    };
    controls.addEventListener('start', cancelTransition);

    // ── Warm Cinematic Three-Point War-Camp Lighting ──
    const hemiLight = new THREE.HemisphereLight(0xfff1d6, 0x4d3a26, 0.92);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffe6bd, 2.35);
    sunLight.position.set(11.5, 18.5, 12.5);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 55;
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 16;
    sunLight.shadow.camera.bottom = -16;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x88b4e8, 0.72);
    rimLight.position.set(-10, 8, -11);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xf6c78c, 0.45);
    fillLight.position.set(-8, 6, 9);
    scene.add(fillLight);

    // ── Shared Material Library & Diorama War-Camp Scene ──
    const mats = createMaterialLibrary();
    const warCamp = createWarCampScene(mats);
    scene.add(warCamp.group);

    // ── Pieces Group & Combat Director ──
    const piecesGroup = new THREE.Group();
    scene.add(piecesGroup);
    const combatDirector = new CombatDirector3D(scene);

    let nextEntityId = 1;
    let entities: LivePieceEntity[] = [];
    let retiringRigs: UnitRig3D[] = [];
    let prevFen = '';
    let prevCombatId = 0;
    let prevResetTick = initialState.cameraResetTick;
    let prevFlipped = initialState.flipped;
    let prevPreset = initialState.cameraPreset;

    const cleanupRetiringRigs = () => {
      for (const r of retiringRigs) {
        piecesGroup.remove(r.root);
        r.dispose();
      }
      retiringRigs = [];
    };

    const syncBoardFromStore = (state: ReturnType<typeof useBattlefield3dStore.getState>) => {
      const fen = state.fen;
      if (fen === prevFen) return;

      let board: Uint8Array;
      try {
        board = parseFen(fen).board;
      } catch {
        return;
      }

      const moveCoords = state.lastMoveUci ? uciToCoords(state.lastMoveUci) : null;
      const combat = state.activeCombat;
      const newCombatStarted = Boolean(combat && combat.id !== prevCombatId);

      // Build lookup of desired squares
      const desired: Array<{ row: number; col: number; pieceCode: number }> = [];
      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 9; c++) {
          const code = getPiece(board, indexFromRowCol(r, c));
          if (code > 0) desired.push({ row: r, col: c, pieceCode: code });
        }
      }

      const usedOldIds = new Set<number>();
      const nextEntities: LivePieceEntity[] = [];
      const nowMs = performance.now();

      let combatAttackerRig: UnitRig3D | null = null;
      let combatDefenderRig: UnitRig3D | null = null;

      // Identify captured entity if a combat sequence is starting right now
      let capturedCandidate: LivePieceEntity | null = null;
      if (newCombatStarted && combat) {
        capturedCandidate =
          entities.find(
            (e) =>
              e.row === combat.toRow &&
              e.col === combat.toCol &&
              e.pieceCode === combat.defenderCode,
          ) || null;
        if (capturedCandidate) {
          usedOldIds.add(capturedCandidate.id);
          combatDefenderRig = capturedCandidate.rig;
        }
      }

      for (const d of desired) {
        // 1. Exact square & code match
        let matched = entities.find(
          (e) =>
            !usedOldIds.has(e.id) &&
            e.row === d.row &&
            e.col === d.col &&
            e.pieceCode === d.pieceCode,
        );

        // 2. Last-move relocation match
        if (!matched && moveCoords && d.row === moveCoords.to[0] && d.col === moveCoords.to[1]) {
          matched = entities.find(
            (e) =>
              !usedOldIds.has(e.id) &&
              e.row === moveCoords.from[0] &&
              e.col === moveCoords.from[1] &&
              e.pieceCode === d.pieceCode,
          );
        }

        if (matched) {
          usedOldIds.add(matched.id);
          const moved = matched.row !== d.row || matched.col !== d.col;
          const prevPos = boardToWorld(matched.row, matched.col, 0);
          const destPos = boardToWorld(d.row, d.col, 0);

          matched.row = d.row;
          matched.col = d.col;

          if (moved) {
            if (newCombatStarted && combat && d.row === combat.toRow && d.col === combat.toCol) {
              matched.moveAnim = undefined;
              combatAttackerRig = matched.rig;
            } else {
              matched.moveAnim = {
                from: prevPos,
                to: destPos,
                startMs: nowMs,
                durationMs: 280,
                isHorse: matched.rig.skill === 'horse',
              };
            }
          } else {
            matched.moveAnim = undefined;
            matched.rig.root.position.copy(destPos);
          }

          nextEntities.push(matched);
        } else {
          // Spawn new rig (e.g. initial setup, undo, or new game)
          const rig = createUnitRig(d.pieceCode, mats);
          const pos = boardToWorld(d.row, d.col, 0);
          rig.root.position.copy(pos);
          rig.root.rotation.y = rig.isRed ? Math.PI : 0;
          piecesGroup.add(rig.root);
          nextEntities.push({
            id: nextEntityId++,
            pieceCode: d.pieceCode,
            row: d.row,
            col: d.col,
            rig,
          });
        }
      }

      // Retire unused old rigs
      for (const old of entities) {
        if (!usedOldIds.has(old.id)) {
          piecesGroup.remove(old.rig.root);
          old.rig.dispose();
        }
      }

      entities = nextEntities;
      prevFen = fen;

      if (newCombatStarted && combat && combatAttackerRig) {
        cleanupRetiringRigs();
        if (combatDefenderRig) {
          retiringRigs.push(combatDefenderRig);
        }
        prevCombatId = combat.id;
        combatDirector.start(combat, combatAttackerRig, combatDefenderRig);
      } else if (!combat) {
        combatDirector.clear();
        cleanupRetiringRigs();
      }
    };

    const syncHighlights = (state: ReturnType<typeof useBattlefield3dStore.getState>) => {
      const lastCoords = state.lastMoveUci ? uciToCoords(state.lastMoveUci) : null;
      warCamp.setHighlights({
        selected: state.selectedSquare,
        legalMoves: state.legalMoves,
        lastMove: lastCoords ? { from: lastCoords.from, to: lastCoords.to } : null,
        checkedKing: findKingCoord(state.fen, state.checkedKingColor),
        checkedColor: state.checkedKingColor,
        hintArrow: state.hintArrow,
      });
    };

    const scheduleCameraPreset = (preset: typeof prevPreset, flipped: boolean) => {
      const cw = container.clientWidth || window.innerWidth;
      const ch = Math.max(1, container.clientHeight || window.innerHeight);
      const pose = getCameraPresetPose(preset, flipped, cw / ch);
      camTransition = {
        fromPos: camera.position.clone(),
        toPos: pose.position,
        fromTarget: controls.target.clone(),
        toTarget: pose.target,
        startMs: performance.now(),
        durationMs: 560,
      };
    };

    // Initial board sync
    syncBoardFromStore(initialState);
    syncHighlights(initialState);

    // Subscribe directly to Zustand store (zero React overhead per frame!)
    const unsubscribe = useBattlefield3dStore.subscribe((state) => {
      syncBoardFromStore(state);
      syncHighlights(state);
      if (
        state.cameraResetTick !== prevResetTick ||
        state.flipped !== prevFlipped ||
        state.cameraPreset !== prevPreset
      ) {
        prevResetTick = state.cameraResetTick;
        prevFlipped = state.flipped;
        prevPreset = state.cameraPreset;
        scheduleCameraPreset(state.cameraPreset, state.flipped);
      }
      if (!state.activeCombat && retiringRigs.length > 0) {
        combatDirector.clear();
        cleanupRetiringRigs();
      }
    });

    // ── Drag-vs-Click Raycasting ──
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let pointerDownActive = false;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      downX = e.clientX;
      downY = e.clientY;
      pointerDownActive = true;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownActive) return;
      pointerDownActive = false;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return; // user was orbiting/dragging

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      // 1. Check piece hit colliders first (easier to click tall 3D models!)
      const colliders = entities.map((ent) => ent.rig.hitCollider);
      const pieceHits = raycaster.intersectObjects(colliders, false);
      if (pieceHits.length > 0) {
        const hitObj = pieceHits[0]!.object;
        const found = entities.find((ent) => ent.rig.hitCollider === hitObj);
        if (found) {
          useBattlefield3dStore.getState().selectOrMoveSquare(found.row, found.col);
          return;
        }
      }

      // 2. Fallback to ground plane intersection
      const groundHits = raycaster.intersectObject(warCamp.groundPlane, false);
      if (groundHits.length > 0) {
        const pt = groundHits[0]!.point;
        const sq = worldToBoard(pt.x, pt.z);
        if (sq) {
          useBattlefield3dStore.getState().selectOrMoveSquare(sq[0], sq[1]);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ── Responsive Resize Handling ──
    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      camTransition = null;
      const st = useBattlefield3dStore.getState();
      const pose = getCameraPresetPose(st.cameraPreset, st.flipped, w / h);
      camera.position.copy(pose.position);
      controls.target.copy(pose.target);
      controls.update();
    };
    window.addEventListener('resize', onResize);

    // ── Main 60fps Animation Loop ──
    let rafId = 0;
    let lastTimeMs = performance.now();
    const startMs = lastTimeMs;
    const projVec = new THREE.Vector3();

    const animate = (nowMs: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTimeMs) / 1000));
      lastTimeMs = nowMs;
      const elapsedSec = (nowMs - startMs) / 1000;

      // Smooth preset camera interpolation
      if (camTransition) {
        const tt = clamp01((nowMs - camTransition.startMs) / camTransition.durationMs);
        const eased = easeInOutCubic(tt);
        camera.position.lerpVectors(camTransition.fromPos, camTransition.toPos, eased);
        controls.target.lerpVectors(camTransition.fromTarget, camTransition.toTarget, eased);
        if (tt >= 1) camTransition = null;
      }

      controls.update();
      warCamp.update(elapsedSec, dt);

      // Update piece glide animations, subtle idle life, banner flutter, and camera-facing plaques
      const selSq = useBattlefield3dStore.getState().selectedSquare;
      for (const ent of entities) {
        const rig = ent.rig;
        if (ent.moveAnim) {
          const mt = clamp01((nowMs - ent.moveAnim.startMs) / ent.moveAnim.durationMs);
          const eased = easeInOutCubic(mt);
          rig.root.position.lerpVectors(ent.moveAnim.from, ent.moveAnim.to, eased);
          if (ent.moveAnim.isHorse) {
            rig.root.position.y = Math.sin(mt * Math.PI) * 0.9;
          }
          for (const w of rig.parts.wheels) {
            w.rotation.x = mt * Math.PI * 4;
          }
          if (mt >= 1) {
            rig.root.position.copy(ent.moveAnim.to);
            ent.moveAnim = undefined;
          }
        }

        // Gentle selected unit hover lift
        const isSel = Boolean(selSq && selSq[0] === ent.row && selSq[1] === ent.col);
        const targetLift = isSel ? 0.14 + Math.sin(elapsedSec * 5.2) * 0.04 : 0;
        rig.visual.position.y = THREE.MathUtils.lerp(rig.visual.position.y, targetLift, 0.18);

        // Subtle idle living motion on weapons/parasol/torch/elephant trunk
        if (rig.parts.torchFlame) {
          const fs = 0.85 + Math.sin(elapsedSec * 14 + ent.id) * 0.25;
          rig.parts.torchFlame.scale.set(1, fs, 1);
        }
        if (rig.parts.trunk) {
          rig.parts.trunk.rotation.x = Math.sin(elapsedSec * 1.8 + ent.id) * 0.09;
        }
        if (rig.parts.banners.length > 0) {
          for (let bi = 0; bi < rig.parts.banners.length; bi++) {
            const b = rig.parts.banners[bi]!;
            const pos = b.geometry.attributes.position as THREE.BufferAttribute;
            const base = b.userData.basePositions as Float32Array | undefined;
            if (!base) continue;
            for (let i = 0; i < pos.count; i++) {
              const bx = base[i * 3]!;
              const wave = Math.sin(elapsedSec * 4.5 + ent.id + bi + bx * 12) * 0.025;
              pos.setZ(i, wave);
            }
            pos.needsUpdate = true;
          }
        }

        // Billboard Hanzi plaque azimuth so characters always face the player cleanly
        const camAngle = Math.atan2(
          camera.position.x - rig.root.position.x,
          camera.position.z - rig.root.position.z,
        );
        rig.plaqueGroup.rotation.y = camAngle - rig.root.rotation.y;
      }

      // Advance active 3D combat choreography & VFX
      const combatRes = combatDirector.update(nowMs, dt);

      // Update projected 2D floating combat stamp position
      const calloutEl = calloutRef.current;
      if (calloutEl) {
        if (combatRes.active && combatRes.calloutWorldPos) {
          projVec.copy(combatRes.calloutWorldPos).project(camera);
          const cw = container.clientWidth || window.innerWidth;
          const ch = container.clientHeight || window.innerHeight;
          const sx = (projVec.x * 0.5 + 0.5) * cw;
          const sy = (-projVec.y * 0.5 + 0.5) * ch;
          calloutEl.style.opacity = String(combatRes.calloutAlpha);
          calloutEl.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
        } else {
          calloutEl.style.opacity = '0';
        }
      }

      // Apply micro impact shake without permanently drifting OrbitControls
      if (combatRes.shakeOffset.lengthSq() > 0.00001) {
        camera.position.add(combatRes.shakeOffset);
        renderer.render(scene, camera);
        camera.position.sub(combatRes.shakeOffset);
      } else {
        renderer.render(scene, camera);
      }
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', cancelTransition);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      unsubscribe();
      controls.dispose();
      combatDirector.dispose();
      cleanupRetiringRigs();
      for (const e of entities) {
        piecesGroup.remove(e.rig.root);
        e.rig.dispose();
      }
      entities = [];
      warCamp.dispose();
      mats.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center p-6 text-center">
        <div className="max-w-sm rounded-2xl bg-ink-elevated border border-brass/40 p-5">
          <p className="text-sm font-semibold text-ivory">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden select-none cursor-grab active:cursor-grabbing">
      {/* Projected floating combat calligraphic stamp */}
      <div
        ref={calloutRef}
        className="pointer-events-none fixed left-0 top-0 z-30 flex flex-col items-center gap-0.5 transition-none"
        style={{ opacity: 0, willChange: 'transform, opacity' }}
      >
        {activeCombat && (
          <>
            <span
              className="font-display font-black text-4xl sm:text-5xl tracking-wider drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)]"
              style={{ color: activeCombat.accent }}
            >
              {activeCombat.callout}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#16120D]/85 border border-brass/50 text-[11px] font-semibold tracking-wide text-ivory whitespace-nowrap shadow-lg">
              {activeCombat.skillName}
            </span>
          </>
        )}
      </div>

      {/* Dramatic Check Alert Banner */}
      {checkBannerText && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-30 flex justify-center">
          <div className="animate-modal-in px-6 py-2 rounded-full bg-cinnabar/90 border border-brass/70 shadow-[0_0_28px_rgba(220,38,38,0.65)]">
            <span className="font-display text-xl sm:text-2xl font-black tracking-[0.18em] text-[#FFF4B8]">
              {checkBannerText}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
