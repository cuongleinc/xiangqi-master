import * as THREE from 'three';
import type { CombatSequence3D } from '../types';
import { boardToWorld, clamp01, easeInOutCubic, easeOutCubic } from './coords';
import type { UnitRig3D } from './unit-models';

interface Particle3D {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  growTo?: number;
}

export interface CombatUpdateResult {
  active: boolean;
  shakeOffset: THREE.Vector3;
  calloutWorldPos: THREE.Vector3 | null;
  calloutAlpha: number;
}

export class CombatDirector3D {
  public readonly fxGroup = new THREE.Group();
  private particles: Particle3D[] = [];
  private ephemeralMeshes: THREE.Object3D[] = [];

  private activeSeq: CombatSequence3D | null = null;
  private attackerRig: UnitRig3D | null = null;
  private defenderGhost: THREE.Group | null = null;

  private fromPos = new THREE.Vector3();
  private toPos = new THREE.Vector3();
  private attackDir = new THREE.Vector3(0, 0, -1);
  private attackYaw = 0;
  private impactTriggered = false;
  private muzzleTriggered = false;

  // Cannon projectile
  private cannonBall: THREE.Mesh | null = null;
  private trailTimer = 0;

  // Skill VFX refs
  private shockwaveRing: THREE.Mesh | null = null;
  private heavenlyPillar: THREE.Mesh | null = null;
  private heavenlySeal: THREE.Mesh | null = null;
  private slashArc1: THREE.Mesh | null = null;
  private slashArc2: THREE.Mesh | null = null;
  private lanceBeam1: THREE.Mesh | null = null;
  private lanceBeam2: THREE.Mesh | null = null;
  private vortexCone: THREE.Mesh | null = null;
  private chariotTrackTimer = 0;

  private sharedSphereGeo = new THREE.SphereGeometry(0.08, 8, 6);
  private sharedBoxGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);

  constructor(private readonly scene: THREE.Scene) {
    this.scene.add(this.fxGroup);
  }

  public start(
    seq: CombatSequence3D,
    attackerRig: UnitRig3D,
    defenderRig: UnitRig3D | null,
  ): void {
    this.clear();

    this.activeSeq = seq;
    this.attackerRig = attackerRig;
    this.impactTriggered = false;
    this.muzzleTriggered = false;
    this.trailTimer = 0;
    this.chariotTrackTimer = 0;

    this.fromPos.copy(boardToWorld(seq.fromRow, seq.fromCol, 0));
    this.toPos.copy(boardToWorld(seq.toRow, seq.toCol, 0));
    this.attackDir.subVectors(this.toPos, this.fromPos).setY(0);
    if (this.attackDir.lengthSq() < 0.001) {
      this.attackDir.set(0, 0, seq.attackerIsRed ? -1 : 1);
    } else {
      this.attackDir.normalize();
    }
    this.attackYaw = Math.atan2(this.attackDir.x, this.attackDir.z);

    // Put attacker at start facing target
    attackerRig.root.position.copy(this.fromPos);
    attackerRig.root.rotation.y = this.attackYaw;

    // Keep defender visibly present until impact knockback finishes
    if (defenderRig) {
      this.defenderGhost = defenderRig.root;
      this.defenderGhost.position.copy(this.toPos);
      this.defenderGhost.visible = true;
    }

    // Prepare unit-specific signature VFX meshes
    switch (seq.skill) {
      case 'cannon': {
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(0.20, 14, 12),
          new THREE.MeshStandardMaterial({
            color: 0x262626,
            emissive: 0xff5a12,
            emissiveIntensity: 1.8,
            roughness: 0.3,
          }),
        );
        ball.position.copy(this.fromPos).add(new THREE.Vector3(0, 0.55, 0));
        this.cannonBall = ball;
        this.addEphemeral(ball);
        break;
      }
      case 'king': {
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.72, 9.5, 20, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0xffe066,
            transparent: true,
            opacity: 0.0,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
        );
        pillar.position.set(this.toPos.x, 4.75, this.toPos.z);
        const seal = new THREE.Mesh(
          new THREE.RingGeometry(0.55, 0.85, 24),
          new THREE.MeshBasicMaterial({
            color: 0xff5733,
            transparent: true,
            opacity: 0.0,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        seal.rotation.x = -Math.PI / 2;
        seal.position.set(this.toPos.x, 2.2, this.toPos.z);
        this.heavenlyPillar = pillar;
        this.heavenlySeal = seal;
        this.addEphemeral(pillar);
        this.addEphemeral(seal);
        break;
      }
      case 'advisor': {
        const makeArc = (color: number, tiltZ: number) => {
          const arc = new THREE.Mesh(
            new THREE.TorusGeometry(0.75, 0.065, 6, 22, Math.PI * 1.15),
            new THREE.MeshBasicMaterial({
              color,
              transparent: true,
              opacity: 0,
              side: THREE.DoubleSide,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            }),
          );
          arc.position.set(this.toPos.x, 0.78, this.toPos.z);
          arc.rotation.set(0.3, this.attackYaw, tiltZ);
          this.addEphemeral(arc);
          return arc;
        };
        this.slashArc1 = makeArc(0xffffff, 0.5);
        this.slashArc2 = makeArc(seq.attackerIsRed ? 0xff7043 : 0x60a5fa, -0.65);
        break;
      }
      case 'soldier': {
        const makeLance = (offsetX: number) => {
          const beam = new THREE.Mesh(
            new THREE.ConeGeometry(0.11, 1.5, 8),
            new THREE.MeshBasicMaterial({
              color: 0xfde047,
              transparent: true,
              opacity: 0,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            }),
          );
          beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), this.attackDir);
          beam.position.copy(this.toPos).addScaledVector(this.attackDir, -0.5).setY(0.65);
          const side = new THREE.Vector3(-this.attackDir.z, 0, this.attackDir.x);
          beam.position.addScaledVector(side, offsetX);
          this.addEphemeral(beam);
          return beam;
        };
        this.lanceBeam1 = makeLance(-0.18);
        this.lanceBeam2 = makeLance(0.18);
        break;
      }
      case 'horse': {
        const vortex = new THREE.Mesh(
          new THREE.ConeGeometry(0.85, 1.65, 14, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        vortex.position.set(this.toPos.x, 0.85, this.toPos.z);
        this.vortexCone = vortex;
        this.addEphemeral(vortex);
        break;
      }
      default:
        break;
    }
  }

  private addEphemeral(obj: THREE.Object3D): void {
    this.ephemeralMeshes.push(obj);
    this.fxGroup.add(obj);
  }

  private spawnBurst(
    origin: THREE.Vector3,
    count: number,
    colorHex: number,
    speedMin: number,
    speedMax: number,
    size = 0.09,
    gravity = 9.5,
    useBoxes = false,
  ): void {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.96,
    });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(useBoxes ? this.sharedBoxGeo : this.sharedSphereGeo, mat);
      m.position.copy(origin);
      m.scale.setScalar(size / 0.08 * (0.65 + Math.random() * 0.7));
      const theta = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      const vy = 2.0 + Math.random() * speedMax * 0.75;
      this.fxGroup.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(theta) * spd, vy, Math.sin(theta) * spd),
        rotVel: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10),
        life: 0,
        maxLife: 0.45 + Math.random() * 0.42,
        gravity,
      });
    }
  }

  private spawnSmokeCloud(origin: THREE.Vector3, count: number): void {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x3b3532,
      roughness: 1,
      transparent: true,
      opacity: 0.68,
    });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.sharedSphereGeo, mat);
      m.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.2, (Math.random() - 0.5) * 0.4));
      m.scale.setScalar(2.6);
      this.fxGroup.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 1.1, 1.3 + Math.random() * 1.4, (Math.random() - 0.5) * 1.1),
        rotVel: new THREE.Vector3(0, 0, 0),
        life: 0,
        maxLife: 0.75 + Math.random() * 0.45,
        gravity: -0.6,
        growTo: 5.5,
      });
    }
  }

  private triggerImpact(seq: CombatSequence3D): void {
    this.impactTriggered = true;
    const hitPoint = this.toPos.clone().setY(0.55);

    // Expanding ground shockwave ring
    const ringColor =
      seq.skill === 'cannon' ? 0xff6b1a : seq.skill === 'horse' ? 0x38bdf8 : 0xffe066;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.36, 32),
      new THREE.MeshBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(this.toPos.x, 0.08, this.toPos.z);
    this.shockwaveRing = ring;
    this.addEphemeral(ring);

    switch (seq.skill) {
      case 'cannon':
        this.spawnBurst(hitPoint, 28, 0xff5a12, 1.5, 5.2, 0.14, 7.5);
        this.spawnBurst(hitPoint, 16, 0xffe066, 2.0, 6.2, 0.11, 8.5);
        this.spawnSmokeCloud(hitPoint, 10);
        if (this.cannonBall) this.cannonBall.visible = false;
        break;
      case 'elephant':
        this.spawnBurst(this.toPos.clone().setY(0.2), 18, 0x9c8b70, 1.4, 4.2, 0.15, 13.0, true);
        this.spawnBurst(hitPoint, 12, 0xf59e0b, 1.2, 3.8, 0.09, 6.0);
        break;
      case 'king':
        this.spawnBurst(hitPoint, 24, 0xffe066, 1.6, 4.8, 0.11, 5.0);
        this.spawnBurst(hitPoint, 14, 0xff3b30, 1.8, 4.6, 0.10, 7.0);
        break;
      case 'horse':
        this.spawnBurst(hitPoint, 18, 0x38bdf8, 1.6, 4.8, 0.09, 6.5);
        break;
      case 'chariot':
        this.spawnBurst(hitPoint, 20, 0xfb923c, 1.5, 4.5, 0.10, 8.0);
        break;
      case 'advisor':
        this.spawnBurst(hitPoint, 16, 0xe2e8f0, 1.6, 4.6, 0.08, 7.0);
        break;
      case 'soldier':
      default:
        this.spawnBurst(hitPoint, 16, 0xfde047, 1.5, 4.4, 0.08, 7.0);
        break;
    }

    // Defender armor shatter sparks
    const defColor = seq.attackerIsRed ? 0x3b82f6 : 0xef4444;
    this.spawnBurst(hitPoint, 14, defColor, 1.4, 4.4, 0.09, 10.5, true);
  }

  public update(nowMs: number, dt: number): CombatUpdateResult {
    const shakeOffset = new THREE.Vector3();

    // Always advance flying particles even after main combat ends
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]!;
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.fxGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < 0.05) {
        p.mesh.position.y = 0.05;
        p.vel.y *= -0.35;
        p.vel.x *= 0.65;
        p.vel.z *= 0.65;
      }
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      const ratio = p.life / p.maxLife;
      if (p.growTo) {
        p.mesh.scale.setScalar(2.6 + (p.growTo - 2.6) * ratio);
      } else {
        p.mesh.scale.multiplyScalar(1 - dt * 1.4);
      }
      if (p.mesh.material instanceof THREE.Material) {
        p.mesh.material.opacity = Math.max(0, 1 - ratio * ratio);
      }
    }

    if (!this.activeSeq || !this.attackerRig) {
      return { active: false, shakeOffset, calloutWorldPos: null, calloutAlpha: 0 };
    }

    const seq = this.activeSeq;
    const t = clamp01((nowMs - seq.startedAt) / seq.durationMs);
    const atk = this.attackerRig;
    const imp = seq.impactPct;

    // ── Attacker Skill Choreography ──
    switch (seq.skill) {
      case 'cannon': {
        if (t < 0.56) {
          // Stay at firing square, recoil when firing at t = 0.14
          atk.root.position.copy(this.fromPos);
          if (t >= 0.14 && !this.muzzleTriggered) {
            this.muzzleTriggered = true;
            const muzzlePos = this.fromPos.clone().addScaledVector(this.attackDir, 0.55).setY(0.50);
            this.spawnBurst(muzzlePos, 14, 0xffaa33, 0.8, 3.0, 0.10, 2.0);
          }
          // Whole-body recoil works cleanly for both procedural rigs & Tripo GLB models
          {
            const rec = t >= 0.14 && t < 0.36 ? Math.sin(clamp01((t - 0.14) / 0.22) * Math.PI) : 0;
            atk.visual.position.z = -rec * 0.22;
            atk.visual.rotation.x = -rec * 0.16;
          }
          if (atk.parts.barrel) {
            const rec = t >= 0.14 && t < 0.36 ? Math.sin(clamp01((t - 0.14) / 0.22) * Math.PI) : 0;
            atk.parts.barrel.position.z = 0.06 - rec * 0.22;
            atk.parts.barrel.rotation.x = -0.18 - rec * 0.22;
          }
          // Blazing cannonball arcs high in 3D space
          if (this.cannonBall) {
            const bt = clamp01((t - 0.12) / (imp - 0.12));
            const cur = this.fromPos.clone().lerp(this.toPos, bt);
            cur.y = 0.52 + Math.sin(bt * Math.PI) * 3.1;
            this.cannonBall.position.copy(cur);
            this.cannonBall.visible = t >= 0.12 && t < imp;

            this.trailTimer += dt;
            if (this.cannonBall.visible && this.trailTimer > 0.025) {
              this.trailTimer = 0;
              this.spawnBurst(cur, 1, 0xff7b1a, 0.1, 0.4, 0.09, 0.4);
            }
          }
        } else {
          // Roll forward smoothly to occupy target square (gentle arc clears screen piece!)
          const rt = easeInOutCubic(clamp01((t - 0.56) / 0.44));
          atk.root.position.lerpVectors(this.fromPos, this.toPos, rt);
          atk.root.position.y = Math.sin(rt * Math.PI) * 0.65;
          for (const w of atk.parts.wheels) {
            w.rotation.x = rt * Math.PI * 5;
          }
          if (atk.parts.barrel) {
            atk.parts.barrel.position.z = 0.06;
            atk.parts.barrel.rotation.x = -0.18;
          }
        }
        break;
      }

      case 'horse': {
        const mt = easeInOutCubic(clamp01(t / (imp + 0.16)));
        atk.root.position.lerpVectors(this.fromPos, this.toPos, mt);
        atk.root.position.y = Math.sin(mt * Math.PI) * 1.9;
        atk.visual.rotation.x = Math.cos(mt * Math.PI) * -0.22;
        if (atk.parts.mount) {
          atk.parts.mount.rotation.x = Math.cos(mt * Math.PI) * -0.25;
        }
        if (atk.parts.rightArm) {
          atk.parts.rightArm.rotation.x = -0.8 * Math.sin(clamp01((t - 0.12) / 0.4) * Math.PI);
        }
        if (this.vortexCone) {
          const vt = clamp01((t - imp + 0.12) / 0.35);
          (this.vortexCone.material as THREE.MeshBasicMaterial).opacity =
            t > imp - 0.12 && t < imp + 0.25 ? Math.sin(vt * Math.PI) * 0.65 : 0;
          this.vortexCone.rotation.y += dt * 14;
          this.vortexCone.scale.setScalar(0.8 + vt * 0.6);
        }
        break;
      }

      case 'elephant': {
        const mt = easeOutCubic(clamp01(t / imp));
        atk.root.position.lerpVectors(this.fromPos, this.toPos, mt * 0.92);
        if (t < imp) {
          const rear = Math.sin(clamp01((t - 0.1) / (imp - 0.1)) * Math.PI);
          atk.root.position.y = rear * 0.85;
          atk.visual.rotation.x = -rear * 0.28;
          if (atk.parts.mount) atk.parts.mount.rotation.x = -rear * 0.38;
        } else {
          const settle = clamp01((t - imp) / 0.25);
          atk.root.position.lerpVectors(this.fromPos, this.toPos, 0.92 + settle * 0.08);
          atk.root.position.y = 0;
          atk.visual.rotation.x = 0;
          if (atk.parts.mount) atk.parts.mount.rotation.x = 0;
        }
        break;
      }

      case 'chariot': {
        const mt = easeInOutCubic(clamp01(t / (imp + 0.06)));
        atk.root.position.lerpVectors(this.fromPos, this.toPos, mt);
        atk.visual.rotation.x = t < imp ? 0.18 : 0;
        for (const w of atk.parts.wheels) {
          w.rotation.x = mt * Math.PI * 10;
        }
        this.chariotTrackTimer += dt;
        if (t < imp && this.chariotTrackTimer > 0.03) {
          this.chariotTrackTimer = 0;
          const side = new THREE.Vector3(-this.attackDir.z, 0, this.attackDir.x);
          for (const s of [-0.34, 0.34]) {
            this.spawnBurst(
              atk.root.position.clone().addScaledVector(side, s).setY(0.10),
              1,
              0xfb923c,
              0.1,
              0.5,
              0.08,
              0.8,
            );
          }
        }
        break;
      }

      case 'advisor': {
        const mt = easeOutCubic(clamp01(t / imp));
        atk.root.position.lerpVectors(this.fromPos, this.toPos, Math.min(1, mt));
        {
          const swing = Math.sin(clamp01((t - 0.08) / 0.36) * Math.PI);
          atk.visual.rotation.y = swing * 0.52;
          atk.visual.rotation.x = swing * 0.16;
        }
        if (atk.parts.rightArm) {
          atk.parts.rightArm.rotation.x = -1.6 * Math.sin(clamp01((t - 0.08) / 0.36) * Math.PI);
          atk.parts.rightArm.rotation.z = 0.8 * Math.sin(clamp01((t - 0.08) / 0.36) * Math.PI);
        }
        const a1 = this.slashArc1;
        const a2 = this.slashArc2;
        if (a1 && a2) {
          const st = clamp01((t - imp + 0.1) / 0.32);
          const vis = t > imp - 0.1 && t < imp + 0.25 ? Math.sin(st * Math.PI) : 0;
          (a1.material as THREE.MeshBasicMaterial).opacity = vis * 0.92;
          (a2.material as THREE.MeshBasicMaterial).opacity = vis * 0.85;
          a1.scale.setScalar(0.75 + st * 0.85);
          a2.scale.setScalar(0.65 + st * 0.95);
          a1.rotation.z = 0.5 + st * 2.2;
          a2.rotation.z = -0.65 - st * 2.2;
        }
        break;
      }

      case 'king': {
        const mt = easeInOutCubic(clamp01((t - 0.45) / 0.55));
        atk.root.position.lerpVectors(this.fromPos, this.toPos, mt);
        if (atk.parts.rightArm) {
          atk.parts.rightArm.rotation.x = -1.5 * Math.sin(clamp01(t / 0.5) * Math.PI);
        }
        if (this.heavenlyPillar && this.heavenlySeal) {
          const pt = clamp01(t / 0.72);
          const op = t < 0.72 ? Math.sin(pt * Math.PI) : 0;
          (this.heavenlyPillar.material as THREE.MeshBasicMaterial).opacity = op * 0.52;
          (this.heavenlySeal.material as THREE.MeshBasicMaterial).opacity = op * 0.9;
          this.heavenlySeal.position.y = THREE.MathUtils.lerp(3.2, 0.18, easeOutCubic(clamp01(t / imp)));
          this.heavenlySeal.rotation.z = t * 8;
        }
        break;
      }

      case 'soldier':
      default: {
        const mt = easeOutCubic(clamp01(t / (imp + 0.12)));
        atk.root.position.lerpVectors(this.fromPos, this.toPos, mt);
        atk.visual.position.z = Math.abs(Math.sin(clamp01(t / 0.5) * Math.PI * 2)) * 0.22;
        for (const tw of atk.parts.twins) {
          tw.rightArm.rotation.x = -1.1 * Math.abs(Math.sin(clamp01(t / 0.5) * Math.PI * 2));
        }
        if (this.lanceBeam1 && this.lanceBeam2) {
          const lt = clamp01((t - 0.16) / 0.32);
          const vis = t > 0.16 && t < 0.52 ? Math.sin(lt * Math.PI) : 0;
          (this.lanceBeam1.material as THREE.MeshBasicMaterial).opacity = vis * 0.88;
          (this.lanceBeam2.material as THREE.MeshBasicMaterial).opacity = vis * 0.88;
        }
        break;
      }
    }

    // ── Impact Trigger ──
    if (t >= imp && !this.impactTriggered) {
      this.triggerImpact(seq);
    }

    // Expanding ground shockwave ring
    if (this.shockwaveRing) {
      const st = clamp01((t - imp) / 0.42);
      const scale = 1 + st * 4.4;
      this.shockwaveRing.scale.set(scale, scale, 1);
      (this.shockwaveRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - st);
    }

    // ── Defender 3D Knockback & Tumble Elimination ──
    if (this.defenderGhost && t >= imp) {
      const dtNorm = clamp01((t - imp) / 0.38);
      const knockDist = dtNorm * 2.1;
      const knockY = Math.sin(dtNorm * Math.PI) * 1.35;
      this.defenderGhost.position
        .copy(this.toPos)
        .addScaledVector(this.attackDir, knockDist)
        .setY(knockY);
      this.defenderGhost.rotation.x = dtNorm * Math.PI * 1.6;
      this.defenderGhost.rotation.z = dtNorm * Math.PI * 1.2;
      this.defenderGhost.scale.setScalar(Math.max(0.01, 1 - dtNorm * 0.92));
      if (dtNorm >= 0.98) {
        this.defenderGhost.visible = false;
      }
    }

    // Camera impact micro-shake
    if (t >= imp && t < imp + 0.22) {
      const mag = (1 - (t - imp) / 0.22) * (seq.skill === 'cannon' || seq.skill === 'elephant' ? 0.30 : 0.16);
      shakeOffset.set(
        (Math.random() - 0.5) * mag,
        (Math.random() - 0.5) * mag * 0.8,
        (Math.random() - 0.5) * mag,
      );
    }

    const calloutAlpha = t < 0.08 ? t / 0.08 : t > 0.78 ? (1 - t) / 0.22 : 1;
    const calloutWorldPos = this.toPos.clone().setY(1.45 + clamp01(t) * 0.35);

    if (t >= 1) {
      // Snap attacker cleanly to final resting posture
      atk.root.position.copy(this.toPos);
      atk.root.rotation.y = seq.attackerIsRed ? Math.PI : 0;
      atk.visual.position.set(0, 0, 0);
      atk.visual.rotation.set(0, 0, 0);
      if (atk.parts.mount) atk.parts.mount.rotation.set(0, 0, 0);
      if (atk.parts.rightArm) atk.parts.rightArm.rotation.set(0, 0, 0);
      if (atk.parts.barrel) {
        atk.parts.barrel.position.z = 0.06;
        atk.parts.barrel.rotation.x = -0.18;
      }
      for (const tw of atk.parts.twins) tw.rightArm.rotation.set(0, 0, 0);
      this.clear();
      return { active: false, shakeOffset, calloutWorldPos: null, calloutAlpha: 0 };
    }

    return { active: true, shakeOffset, calloutWorldPos, calloutAlpha };
  }

  public clear(): void {
    for (const obj of this.ephemeralMeshes) {
      this.fxGroup.remove(obj);
      obj.traverse((c) => {
        if (c instanceof THREE.Mesh) {
          c.geometry.dispose();
          if (c.material instanceof THREE.Material) c.material.dispose();
        }
      });
    }
    this.ephemeralMeshes = [];
    this.cannonBall = null;
    this.shockwaveRing = null;
    this.heavenlyPillar = null;
    this.heavenlySeal = null;
    this.slashArc1 = null;
    this.slashArc2 = null;
    this.lanceBeam1 = null;
    this.lanceBeam2 = null;
    this.vortexCone = null;
    this.activeSeq = null;
    this.attackerRig = null;
    this.defenderGhost = null;
  }

  public dispose(): void {
    this.clear();
    for (const p of this.particles) {
      this.fxGroup.remove(p.mesh);
    }
    this.particles = [];
    this.sharedSphereGeo.dispose();
    this.sharedBoxGeo.dispose();
    this.scene.remove(this.fxGroup);
  }
}
