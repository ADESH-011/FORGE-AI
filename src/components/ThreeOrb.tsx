import React, { useEffect, useRef, useState } from 'react';
import { VoiceState, ThemeMode } from '../types';

export type OrbModelStyle = 'crystal' | 'tesseract' | 'neural' | 'astrolabe' | 'merkaba';

interface VoiceOrbProps {
  voiceState: VoiceState;
  volume: number;
  theme: ThemeMode;
  modelStyle?: OrbModelStyle;
  onModelChange?: (model: OrbModelStyle) => void;
  showModelSelector?: boolean;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
}

const MODEL_LABELS: Array<{ id: OrbModelStyle; name: string; icon: string }> = [
  { id: 'crystal', name: 'Crystal Gem', icon: '💎' },
  { id: 'tesseract', name: '4D Tesseract', icon: '💠' },
  { id: 'neural', name: 'Neural Sphere', icon: '🌐' },
  { id: 'astrolabe', name: 'Astrolabe', icon: '⚙️' },
  { id: 'merkaba', name: 'Merkaba Star', icon: '✦' }
];

export const ThreeOrb: React.FC<VoiceOrbProps> = ({
  voiceState,
  volume,
  theme,
  modelStyle: controlledModel,
  onModelChange,
  showModelSelector = true
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [internalModel, setInternalModel] = useState<OrbModelStyle>(() => {
    if (controlledModel) return controlledModel;
    if (typeof window !== 'undefined') {
      const saved = (localStorage.getItem('clarion_orb_model') || localStorage.getItem('forge_orb_model')) as OrbModelStyle;
      if (saved && MODEL_LABELS.some(m => m.id === saved)) return saved;
    }
    return 'crystal';
  });

  const activeModel = controlledModel || internalModel;

  const handleSelectModel = (model: OrbModelStyle) => {
    setInternalModel(model);
    if (typeof window !== 'undefined') {
      localStorage.setItem('clarion_orb_model', model);
    }
    onModelChange?.(model);
  };

  const handleCycleModel = () => {
    const idx = MODEL_LABELS.findIndex(m => m.id === activeModel);
    const nextModel = MODEL_LABELS[(idx + 1) % MODEL_LABELS.length].id;
    handleSelectModel(nextModel);
  };

  const stateRef = useRef({ voiceState, volume, theme, activeModel });

  useEffect(() => {
    stateRef.current = { voiceState, volume, theme, activeModel };
  }, [voiceState, volume, theme, activeModel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let animationFrameId: number;
    let time = 0;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 380;
    const height = 280;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const cx = width / 2;
    const cy = height / 2 - 6;
    const fov = 360;

    const rotate3D = (p: Point3D, rx: number, ry: number, rz: number): Point3D => {
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const y1 = p.y * cosX - p.z * sinX;
      const z1 = p.y * sinX + p.z * cosX;

      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const x2 = p.x * cosY + z1 * sinY;
      const z2 = -p.x * sinY + z1 * cosY;

      const cosZ = Math.cos(rz);
      const sinZ = Math.sin(rz);
      const x3 = x2 * cosZ - y1 * sinZ;
      const y3 = x2 * sinZ + y1 * cosZ;

      return { x: x3, y: y3, z: z2 };
    };

    const project = (p: Point3D): { x: number; y: number; scale: number; z: number } => {
      const scale = fov / (fov + p.z);
      return {
        x: cx + p.x * scale,
        y: cy + p.y * scale,
        scale,
        z: p.z
      };
    };

    // 1. Octahedron (Luminous Smoked-Glass Crystal Gem)
    const baseOctahedron: Point3D[] = [
      { x: 0, y: -52, z: 0 },
      { x: 0, y: 52, z: 0 },
      { x: 44, y: 0, z: 0 },
      { x: 0, y: 0, z: 44 },
      { x: -44, y: 0, z: 0 },
      { x: 0, y: 0, z: -44 }
    ];
    const octahedronFaces = [
      [0, 2, 3], [0, 3, 4], [0, 4, 5], [0, 5, 2],
      [1, 3, 2], [1, 4, 3], [1, 5, 4], [1, 2, 5]
    ];
    const innerCrystal: Point3D[] = [
      { x: 0, y: -28, z: 0 },
      { x: 0, y: 28, z: 0 },
      { x: 24, y: 0, z: 24 },
      { x: -24, y: 0, z: 24 },
      { x: -24, y: 0, z: -24 },
      { x: 24, y: 0, z: -24 }
    ];

    // 2. 4D Tesseract (Hypercube)
    const baseTesseract4D: Array<{ x: number; y: number; z: number; w: number }> = [];
    [-1, 1].forEach(x => {
      [-1, 1].forEach(y => {
        [-1, 1].forEach(z => {
          [-1, 1].forEach(w => {
            baseTesseract4D.push({ x: x * 36, y: y * 36, z: z * 36, w: w * 24 });
          });
        });
      });
    });

    // 3. Icosahedron (Geodesic Neural Sphere)
    const phi = (1 + Math.sqrt(5)) / 2;
    const icoScale = 26;
    const baseIcosahedron: Point3D[] = [
      { x: -1 * icoScale, y: phi * icoScale, z: 0 },
      { x: 1 * icoScale, y: phi * icoScale, z: 0 },
      { x: -1 * icoScale, y: -phi * icoScale, z: 0 },
      { x: 1 * icoScale, y: -phi * icoScale, z: 0 },
      { x: 0, y: -1 * icoScale, z: phi * icoScale },
      { x: 0, y: 1 * icoScale, z: phi * icoScale },
      { x: 0, y: -1 * icoScale, z: -phi * icoScale },
      { x: 0, y: 1 * icoScale, z: -phi * icoScale },
      { x: phi * icoScale, y: 0, z: -1 * icoScale },
      { x: phi * icoScale, y: 0, z: 1 * icoScale },
      { x: -phi * icoScale, y: 0, z: -1 * icoScale },
      { x: -phi * icoScale, y: 0, z: 1 * icoScale }
    ];
    const icosahedronFaces = [
      [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
      [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
      [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
    ];

    // 4. Astrolabe Core Diamond
    const astrolabeDiamond: Point3D[] = [
      { x: 0, y: -40, z: 0 },
      { x: 0, y: 40, z: 0 },
      { x: 28, y: 0, z: 0 },
      { x: 0, y: 0, z: 28 },
      { x: -28, y: 0, z: 0 },
      { x: 0, y: 0, z: -28 }
    ];

    // 5. Merkaba Star
    const merkabaTetra1: Point3D[] = [
      { x: 0, y: -46, z: 0 },
      { x: 40 * Math.cos(0), y: 16, z: 40 * Math.sin(0) },
      { x: 40 * Math.cos((2 * Math.PI) / 3), y: 16, z: 40 * Math.sin((2 * Math.PI) / 3) },
      { x: 40 * Math.cos((4 * Math.PI) / 3), y: 16, z: 40 * Math.sin((4 * Math.PI) / 3) }
    ];
    const merkabaTetra2: Point3D[] = [
      { x: 0, y: 46, z: 0 },
      { x: 40 * Math.cos(Math.PI), y: -16, z: 40 * Math.sin(Math.PI) },
      { x: 40 * Math.cos(Math.PI + (2 * Math.PI) / 3), y: -16, z: 40 * Math.sin(Math.PI + (2 * Math.PI) / 3) },
      { x: 40 * Math.cos(Math.PI + (4 * Math.PI) / 3), y: -16, z: 40 * Math.sin(Math.PI + (4 * Math.PI) / 3) }
    ];
    const tetraFaces = [
      [0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]
    ];

    const particles = Array.from({ length: 26 }, (_, i) => {
      const theta = (i / 26) * Math.PI * 2;
      const phiAngle = (i % 3 - 1) * 0.78;
      const dist = 84 + (i % 4) * 9;
      return {
        theta,
        phi: phiAngle,
        dist,
        speed: 0.02 + (i % 5) * 0.005,
        size: 1.3 + (i % 3) * 0.8
      };
    });

    // Orbital Rings in Electric Coral & Pearl White
    const rings = [
      { radius: 76, tiltX: 0.85, tiltY: 0.45, tiltZ: 0.2, speed: 1.2, colorCoral: '#FF5A4E', colorPearl: '#F4F1EA', width: 2 },
      { radius: 94, tiltX: -0.65, tiltY: 0.95, tiltZ: -0.4, speed: -0.9, colorCoral: '#FF7D73', colorPearl: '#F4F1EA', width: 1.6 },
      { radius: 110, tiltX: 0.35, tiltY: -0.75, tiltZ: 1.1, speed: 1.5, colorCoral: '#E04338', colorPearl: '#FFE0DC', width: 1.7 }
    ];

    const lightVec: Point3D = { x: 0.577, y: -0.577, z: -0.577 };

    const render = () => {
      const { voiceState: state, volume: vol, theme: currentTheme, activeModel: model } = stateRef.current;
      const isInkNavy = currentTheme === 'dark';

      let speedMult = 1.0;
      if (state === 'speaking') speedMult = 1.9 + vol * 1.5;
      else if (state === 'listening') speedMult = 1.5 + vol * 2.0;
      else if (state === 'thinking' || state === 'executing') speedMult = 2.4;

      time += 0.016 * speedMult;
      ctx.clearRect(0, 0, width, height);

      const pulse = state === 'speaking' || state === 'listening'
        ? 1 + vol * 0.6
        : 1 + Math.sin(time * 2.5) * 0.06;

      // 1. Electric Coral Atmospheric Backlight Glow + Luminous Horizon Reflection
      const coreGlow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 120 * pulse);
      if (isInkNavy) {
        coreGlow.addColorStop(0, state === 'thinking' ? 'rgba(244, 241, 234, 0.35)' : 'rgba(255, 90, 78, 0.42)');
        coreGlow.addColorStop(0.5, 'rgba(255, 90, 78, 0.14)');
        coreGlow.addColorStop(1, 'rgba(20, 27, 45, 0)');
      } else {
        coreGlow.addColorStop(0, 'rgba(255, 90, 78, 0.28)');
        coreGlow.addColorStop(0.55, 'rgba(255, 90, 78, 0.10)');
        coreGlow.addColorStop(1, 'rgba(244, 241, 234, 0)');
      }
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, 120 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Horizon reflection flare at bottom of centerpiece (echoing reference droplet)
      const horizonY = height - 28;
      const horizonGlow = ctx.createRadialGradient(cx, horizonY, 2, cx, horizonY, 130);
      horizonGlow.addColorStop(0, 'rgba(255, 90, 78, 0.42)');
      horizonGlow.addColorStop(0.45, 'rgba(255, 90, 78, 0.12)');
      horizonGlow.addColorStop(1, 'rgba(20, 27, 45, 0)');
      ctx.save();
      ctx.scale(1, 0.25);
      ctx.fillStyle = horizonGlow;
      ctx.beginPath();
      ctx.arc(cx, horizonY * 4, 130, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const rotX = time * 0.85;
      const rotY = time * 1.15;
      const rotZ = time * 0.45;

      // A. REVOLVING ORBITAL RINGS (BACK HALF)
      rings.forEach((ring, rIdx) => {
        const ringTime = time * ring.speed;
        const numSegments = 24;
        const ringPoints: Point3D[] = [];

        for (let i = 0; i <= numSegments; i++) {
          const theta = (i / numSegments) * Math.PI * 2;
          const p: Point3D = {
            x: Math.cos(theta) * ring.radius * (1 + vol * 0.15),
            y: 0,
            z: Math.sin(theta) * ring.radius * (1 + vol * 0.15)
          };
          const rotated = rotate3D(p, ring.tiltX + Math.sin(ringTime * 0.4) * 0.2, ring.tiltY + ringTime, ring.tiltZ);
          ringPoints.push(rotated);
        }

        ctx.beginPath();
        for (let i = 0; i < numSegments; i++) {
          const p1 = ringPoints[i];
          const p2 = ringPoints[i + 1];
          if ((p1.z + p2.z) / 2 > 0) {
            const proj1 = project(p1);
            const proj2 = project(p2);
            ctx.moveTo(proj1.x, proj1.y);
            ctx.lineTo(proj2.x, proj2.y);
          }
        }
        ctx.lineWidth = ring.width * 0.85;
        ctx.strokeStyle = isInkNavy ? 'rgba(255, 90, 78, 0.28)' : 'rgba(255, 90, 78, 0.35)';
        ctx.stroke();

        const cometAngle = (ringTime * 2.2 + rIdx * 1.5) % (Math.PI * 2);
        const cometP: Point3D = {
          x: Math.cos(cometAngle) * ring.radius * (1 + vol * 0.15),
          y: 0,
          z: Math.sin(cometAngle) * ring.radius * (1 + vol * 0.15)
        };
        const cometRot = rotate3D(cometP, ring.tiltX + Math.sin(ringTime * 0.4) * 0.2, ring.tiltY + ringTime, ring.tiltZ);
        if (cometRot.z > 0) {
          const cProj = project(cometRot);
          ctx.save();
          ctx.beginPath();
          ctx.arc(cProj.x, cProj.y, 2.5 * cProj.scale, 0, Math.PI * 2);
          ctx.fillStyle = ring.colorPearl;
          ctx.shadowColor = ring.colorCoral;
          ctx.shadowBlur = 8;
          ctx.fill();
          ctx.restore();
        }
      });

      // B. 3D CORE VISUALIZER
      if (model === 'crystal') {
        const transformedVerts = baseOctahedron.map(v => {
          const scaled = { x: v.x * pulse, y: v.y * pulse, z: v.z * pulse };
          return rotate3D(scaled, rotX, rotY, rotZ);
        });
        const projectedVerts = transformedVerts.map(project);

        const facesWithDepth = octahedronFaces.map(faceIdxs => {
          const vA = transformedVerts[faceIdxs[0]];
          const vB = transformedVerts[faceIdxs[1]];
          const vC = transformedVerts[faceIdxs[2]];

          const edge1 = { x: vB.x - vA.x, y: vB.y - vA.y, z: vB.z - vA.z };
          const edge2 = { x: vC.x - vA.x, y: vC.y - vA.y, z: vC.z - vA.z };
          const nx = edge1.y * edge2.z - edge1.z * edge2.y;
          const ny = edge1.z * edge2.x - edge1.x * edge2.z;
          const nz = edge1.x * edge2.y - edge1.y * edge2.x;
          const len = Math.hypot(nx, ny, nz) || 1;
          const norm = { x: nx / len, y: ny / len, z: nz / len };
          const avgZ = (vA.z + vB.z + vC.z) / 3;
          const dot = Math.max(0.12, norm.x * lightVec.x + norm.y * lightVec.y + norm.z * lightVec.z);

          return { indices: faceIdxs, avgZ, dot };
        });

        facesWithDepth.sort((a, b) => b.avgZ - a.avgZ);

        facesWithDepth.forEach(({ indices, dot }) => {
          const p0 = projectedVerts[indices[0]];
          const p1 = projectedVerts[indices[1]];
          const p2 = projectedVerts[indices[2]];

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.closePath();

          let fillStyle: string;
          if (isInkNavy) {
            // Smoked Ink Navy glass facet lit with Electric Coral rim reflections
            const r = Math.round(32 + dot * 215);
            const g = Math.round(40 + dot * 62);
            const b = Math.round(64 + dot * 42);
            fillStyle = `rgba(${r}, ${g}, ${b}, ${0.78 + dot * 0.18})`;
          } else {
            const r = Math.round(255 - dot * 25);
            const g = Math.round(90 + dot * 30);
            const b = Math.round(78 + dot * 25);
            fillStyle = `rgba(${r}, ${g}, ${b}, ${0.84 + dot * 0.12})`;
          }

          ctx.fillStyle = fillStyle;
          ctx.fill();

          ctx.strokeStyle = isInkNavy
            ? `rgba(244, 241, 234, ${0.4 + dot * 0.55})`
            : `rgba(20, 27, 45, ${0.4 + dot * 0.45})`;
          ctx.lineWidth = 1.3;
          ctx.stroke();
          ctx.restore();
        });

        // Inner Coral-Lit Core Lattice
        const innerTransformed = innerCrystal.map(v => rotate3D(v, -rotX * 1.2, -rotY * 1.2, rotZ));
        const innerProjected = innerTransformed.map(project);
        ctx.save();
        ctx.strokeStyle = isInkNavy ? 'rgba(255, 90, 78, 0.7)' : 'rgba(244, 241, 234, 0.85)';
        ctx.lineWidth = 1.1;
        for (let i = 0; i < innerProjected.length; i++) {
          for (let j = i + 1; j < innerProjected.length; j++) {
            ctx.beginPath();
            ctx.moveTo(innerProjected[i].x, innerProjected[i].y);
            ctx.lineTo(innerProjected[j].x, innerProjected[j].y);
            ctx.stroke();
          }
        }
        ctx.restore();

      } else if (model === 'tesseract') {
        const wAngle = time * 0.95;
        const cosW = Math.cos(wAngle);
        const sinW = Math.sin(wAngle);

        const tesseract3D: Point3D[] = baseTesseract4D.map(pt => {
          const x4 = pt.x * cosW - pt.w * sinW;
          const w4 = pt.x * sinW + pt.w * cosW;
          const k = 100 / (100 + w4 * 0.4);
          const p3: Point3D = {
            x: x4 * k * pulse,
            y: pt.y * k * pulse,
            z: pt.z * k * pulse
          };
          return rotate3D(p3, rotX * 0.8, rotY * 0.9, rotZ * 0.5);
        });

        const projTess = tesseract3D.map(project);

        ctx.save();
        const centerGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 22 * pulse);
        centerGrad.addColorStop(0, '#F4F1EA');
        centerGrad.addColorStop(0.35, '#FF5A4E');
        centerGrad.addColorStop(1, 'rgba(255, 90, 78, 0)');
        ctx.fillStyle = centerGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, 22 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 16; i++) {
          for (let j = i + 1; j < 16; j++) {
            const diff = i ^ j;
            if (diff === 1 || diff === 2 || diff === 4 || diff === 8) {
              const pA = projTess[i];
              const pB = projTess[j];
              const avgDepth = (tesseract3D[i].z + tesseract3D[j].z) / 2;
              const alpha = Math.max(0.22, Math.min(0.95, 0.6 - avgDepth * 0.008));

              ctx.beginPath();
              ctx.moveTo(pA.x, pA.y);
              ctx.lineTo(pB.x, pB.y);
              ctx.strokeStyle = isInkNavy
                ? `rgba(244, 241, 234, ${alpha})`
                : `rgba(20, 27, 45, ${alpha})`;
              ctx.stroke();
            }
          }
        }

        projTess.forEach((pt) => {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, Math.max(1.4, 2.4 * pt.scale), 0, Math.PI * 2);
          ctx.fillStyle = '#FF5A4E';
          ctx.fill();
        });
        ctx.restore();

      } else if (model === 'neural') {
        const transformedIco = baseIcosahedron.map(v => {
          const scaled = { x: v.x * pulse, y: v.y * pulse, z: v.z * pulse };
          return rotate3D(scaled, rotX * 0.7, rotY * 0.85, rotZ * 0.6);
        });
        const projIco = transformedIco.map(project);

        const icoFacesDepth = icosahedronFaces.map(f => {
          const avgZ = (transformedIco[f[0]].z + transformedIco[f[1]].z + transformedIco[f[2]].z) / 3;
          return { indices: f, avgZ };
        }).sort((a, b) => b.avgZ - a.avgZ);

        ctx.save();
        icoFacesDepth.forEach(({ indices, avgZ }) => {
          const p0 = projIco[indices[0]];
          const p1 = projIco[indices[1]];
          const p2 = projIco[indices[2]];

          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.closePath();

          const alpha = Math.max(0.12, Math.min(0.6, 0.36 - avgZ * 0.008));
          ctx.fillStyle = isInkNavy
            ? `rgba(255, 90, 78, ${alpha * 0.85})`
            : `rgba(255, 90, 78, ${alpha * 0.65})`;
          ctx.fill();

          ctx.strokeStyle = isInkNavy
            ? 'rgba(244, 241, 234, 0.42)'
            : 'rgba(20, 27, 45, 0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();
        });

        projIco.forEach((pt, idx) => {
          const nodePulse = Math.sin(time * 3 + idx * 0.8) * 0.5 + 0.5;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, (2.4 + nodePulse * 1.6) * pt.scale, 0, Math.PI * 2);
          ctx.fillStyle = isInkNavy ? '#F4F1EA' : '#141B2D';
          ctx.shadowColor = '#FF5A4E';
          ctx.shadowBlur = 8;
          ctx.fill();
        });

        for (let i = 0; i < 3; i++) {
          const edgeIdx = Math.floor((time * 2 + i * 4) % icosahedronFaces.length);
          const f = icosahedronFaces[edgeIdx];
          const pA = projIco[f[0]];
          const pB = projIco[f[1]];
          const tProgress = (time * 1.8 + i * 0.33) % 1;
          const pulseX = pA.x + (pB.x - pA.x) * tProgress;
          const pulseY = pA.y + (pB.y - pA.y) * tProgress;

          ctx.beginPath();
          ctx.arc(pulseX, pulseY, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = '#FF5A4E';
          ctx.shadowColor = '#F4F1EA';
          ctx.shadowBlur = 10;
          ctx.fill();
        }
        ctx.restore();

      } else if (model === 'astrolabe') {
        ctx.save();
        const laserLen = 140 * pulse;
        const beamAngles = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
        beamAngles.forEach(ang => {
          const beamDir: Point3D = {
            x: Math.cos(ang + time * 0.3) * laserLen,
            y: Math.sin(ang + time * 0.3) * laserLen * 0.3,
            z: Math.sin(ang + time * 0.3) * laserLen
          };
          const bProj = project(beamDir);

          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(bProj.x, bProj.y);
          ctx.strokeStyle = isInkNavy
            ? 'rgba(255, 90, 78, 0.7)'
            : 'rgba(255, 90, 78, 0.8)';
          ctx.lineWidth = 1.6;
          ctx.shadowColor = '#FF5A4E';
          ctx.shadowBlur = 12;
          ctx.stroke();
        });

        const astrolabeVerts = astrolabeDiamond.map(v => {
          return rotate3D({ x: v.x * pulse, y: v.y * pulse, z: v.z * pulse }, rotX * 1.2, rotY * 1.4, 0);
        });
        const projAstro = astrolabeVerts.map(project);

        octahedronFaces.forEach(f => {
          const p0 = projAstro[f[0]];
          const p1 = projAstro[f[1]];
          const p2 = projAstro[f[2]];
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.closePath();
          ctx.fillStyle = isInkNavy ? 'rgba(255, 90, 78, 0.78)' : 'rgba(255, 90, 78, 0.88)';
          ctx.fill();
          ctx.strokeStyle = isInkNavy ? '#F4F1EA' : '#141B2D';
          ctx.lineWidth = 1;
          ctx.stroke();
        });

        const astrolabeRings = [
          { r: 52, tiltX: 0.9, tiltY: time * 0.8, tiltZ: 0 },
          { r: 72, tiltX: -0.7, tiltY: -time * 0.9, tiltZ: 0.3 },
          { r: 92, tiltX: 0.4, tiltY: time * 1.1, tiltZ: -0.5 },
          { r: 112, tiltX: 0, tiltY: 0, tiltZ: time * 0.6 }
        ];

        astrolabeRings.forEach((ar, ringIdx) => {
          const segments = 32;
          const pts: Point3D[] = [];
          for (let s = 0; s <= segments; s++) {
            const th = (s / segments) * Math.PI * 2;
            const p: Point3D = {
              x: Math.cos(th) * ar.r * pulse,
              y: 0,
              z: Math.sin(th) * ar.r * pulse
            };
            pts.push(rotate3D(p, ar.tiltX, ar.tiltY, ar.tiltZ));
          }

          ctx.beginPath();
          for (let s = 0; s < segments; s++) {
            const pA = project(pts[s]);
            const pB = project(pts[s + 1]);
            ctx.moveTo(pA.x, pA.y);
            ctx.lineTo(pB.x, pB.y);
          }
          ctx.strokeStyle = isInkNavy
            ? `rgba(244, 241, 234, ${0.35 + ringIdx * 0.14})`
            : `rgba(20, 27, 45, ${0.35 + ringIdx * 0.14})`;
          ctx.lineWidth = 1.3;
          ctx.stroke();

          for (let s = 0; s < segments; s += 4) {
            const pNode = project(pts[s]);
            ctx.beginPath();
            ctx.arc(pNode.x, pNode.y, 2.2 * pNode.scale, 0, Math.PI * 2);
            ctx.fillStyle = '#FF5A4E';
            ctx.fill();
          }
        });
        ctx.restore();

      } else if (model === 'merkaba') {
        const rotTetra1 = merkabaTetra1.map(v => {
          const scaled = { x: v.x * pulse, y: v.y * pulse, z: v.z * pulse };
          return rotate3D(scaled, rotX * 0.7, rotY * 1.1, 0);
        });
        const projTetra1 = rotTetra1.map(project);

        const rotTetra2 = merkabaTetra2.map(v => {
          const scaled = { x: v.x * pulse, y: v.y * pulse, z: v.z * pulse };
          return rotate3D(scaled, rotX * 0.7, -rotY * 1.1, 0);
        });
        const projTetra2 = rotTetra2.map(project);

        ctx.save();
        tetraFaces.forEach(f => {
          const p0 = projTetra1[f[0]];
          const p1 = projTetra1[f[1]];
          const p2 = projTetra1[f[2]];
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.closePath();
          ctx.fillStyle = 'rgba(255, 90, 78, 0.45)';
          ctx.fill();
          ctx.strokeStyle = '#FF7E74';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        });

        tetraFaces.forEach(f => {
          const p0 = projTetra2[f[0]];
          const p1 = projTetra2[f[1]];
          const p2 = projTetra2[f[2]];
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.closePath();
          ctx.fillStyle = isInkNavy ? 'rgba(244, 241, 234, 0.16)' : 'rgba(20, 27, 45, 0.22)';
          ctx.fill();
          ctx.strokeStyle = isInkNavy ? '#F4F1EA' : '#141B2D';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        });

        ctx.beginPath();
        ctx.arc(cx, cy, 14 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = '#F4F1EA';
        ctx.shadowColor = '#FF5A4E';
        ctx.shadowBlur = 18;
        ctx.fill();

        [projTetra1[0], projTetra2[0]].forEach(apex => {
          ctx.beginPath();
          ctx.arc(apex.x, apex.y, 3.2 * apex.scale, 0, Math.PI * 2);
          ctx.fillStyle = '#FF5A4E';
          ctx.shadowColor = '#F4F1EA';
          ctx.shadowBlur = 10;
          ctx.fill();
        });
        ctx.restore();
      }

      // C. REVOLVING ORBITAL RINGS (FRONT HALF)
      rings.forEach((ring, rIdx) => {
        const ringTime = time * ring.speed;
        const numSegments = 24;
        const ringPoints: Point3D[] = [];

        for (let i = 0; i <= numSegments; i++) {
          const theta = (i / numSegments) * Math.PI * 2;
          const p: Point3D = {
            x: Math.cos(theta) * ring.radius * (1 + vol * 0.15),
            y: 0,
            z: Math.sin(theta) * ring.radius * (1 + vol * 0.15)
          };
          const rotated = rotate3D(p, ring.tiltX + Math.sin(ringTime * 0.4) * 0.2, ring.tiltY + ringTime, ring.tiltZ);
          ringPoints.push(rotated);
        }

        ctx.beginPath();
        for (let i = 0; i < numSegments; i++) {
          const p1 = ringPoints[i];
          const p2 = ringPoints[i + 1];
          if ((p1.z + p2.z) / 2 <= 0) {
            const proj1 = project(p1);
            const proj2 = project(p2);
            ctx.moveTo(proj1.x, proj1.y);
            ctx.lineTo(proj2.x, proj2.y);
          }
        }
        ctx.lineWidth = ring.width * 1.25;
        ctx.strokeStyle = isInkNavy ? 'rgba(255, 90, 78, 0.78)' : 'rgba(255, 90, 78, 0.85)';
        ctx.stroke();

        const cometAngle = (ringTime * 2.2 + rIdx * 1.5) % (Math.PI * 2);
        const cometP: Point3D = {
          x: Math.cos(cometAngle) * ring.radius * (1 + vol * 0.15),
          y: 0,
          z: Math.sin(cometAngle) * ring.radius * (1 + vol * 0.15)
        };
        const cometRot = rotate3D(cometP, ring.tiltX + Math.sin(ringTime * 0.4) * 0.2, ring.tiltY + ringTime, ring.tiltZ);

        if (cometRot.z <= 0) {
          const cProj = project(cometRot);
          ctx.save();
          ctx.beginPath();
          ctx.arc(cProj.x, cProj.y, 3.8 * cProj.scale, 0, Math.PI * 2);
          ctx.fillStyle = isInkNavy ? '#F4F1EA' : '#141B2D';
          ctx.shadowColor = ring.colorCoral;
          ctx.shadowBlur = 14;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(cProj.x, cProj.y, 6.8 * cProj.scale, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 90, 78, 0.35)';
          ctx.fill();
          ctx.restore();
        }
      });

      // D. FLOATING 3D QUANTUM STARDUST PARTICLES
      particles.forEach((pt) => {
        const curTheta = pt.theta + time * pt.speed;
        const p: Point3D = {
          x: Math.cos(curTheta) * Math.cos(pt.phi) * pt.dist * pulse,
          y: Math.sin(pt.phi) * pt.dist * pulse,
          z: Math.sin(curTheta) * Math.cos(pt.phi) * pt.dist * pulse
        };

        const rot = rotate3D(p, time * 0.3, time * 0.4, 0);
        const proj = project(rot);

        ctx.save();
        ctx.beginPath();
        const pRadius = pt.size * proj.scale;
        ctx.arc(proj.x, proj.y, Math.max(0.8, pRadius), 0, Math.PI * 2);
        const alpha = Math.max(0.18, Math.min(0.88, (proj.scale - 0.7) * 2));
        ctx.fillStyle = isInkNavy
          ? `rgba(244, 241, 234, ${alpha})`
          : `rgba(255, 90, 78, ${alpha})`;
        ctx.fill();
        ctx.restore();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const isInkNavy = theme === 'dark';

  return (
    <div className="relative w-full flex flex-col items-center justify-center select-none overflow-visible">
      {/* 3D Canvas Visualizer (Click anywhere to cycle models) */}
      <div
        onClick={handleCycleModel}
        className="cursor-pointer group relative flex items-center justify-center"
        title="Click to cycle 3D Clarion Core"
      >
        <canvas
          ref={canvasRef}
          style={{ width: '380px', height: '280px' }}
          className="max-w-full transition-transform group-hover:scale-[1.02] duration-200"
        />
        <div className={`absolute bottom-3 px-3 py-1 rounded-full text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none border ${
          isInkNavy
            ? 'bg-[#192238]/95 text-[#F4F1EA] border-[#FF5A4E]/40'
            : 'bg-[#F4F1EA]/95 text-[#141B2D] border-[#141B2D]/20 shadow-sm'
        }`}>
          Click to cycle core
        </div>
      </div>

      {/* Interactive 3D Model Selector Pills */}
      {showModelSelector && (
        <div className={`mt-1 flex flex-wrap items-center justify-center gap-1 p-1 rounded-full border transition-all ${
          isInkNavy
            ? 'bg-[#192238]/85 border-[#F4F1EA]/12 text-[#F4F1EA]/70'
            : 'bg-white/80 border-[#141B2D]/12 text-[#141B2D]/70 shadow-sm'
        }`}>
          {MODEL_LABELS.map(m => {
            const isSelected = activeModel === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSelectModel(m.id)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                  isSelected
                    ? 'bg-[#FF5A4E] text-[#F4F1EA] shadow-sm shadow-[#FF5A4E]/40'
                    : isInkNavy
                    ? 'hover:text-[#F4F1EA] hover:bg-[#F4F1EA]/10'
                    : 'hover:text-[#141B2D] hover:bg-[#141B2D]/5'
                }`}
                title={`Switch to ${m.name}`}
              >
                <span>{m.icon}</span>
                <span className="hidden sm:inline">{m.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
