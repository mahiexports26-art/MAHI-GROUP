import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { useReducedMotion } from 'motion/react';
import {
  ChevronDown,
  ChevronUp,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { CatalogItem } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import { ResilientImage } from './ResilientImage';

interface CatalogItem3DViewportProps {
  item: CatalogItem;
}

type CameraPreset = 'hero' | 'profile' | 'top';
export type CarFinishId = 'obsidian' | 'pearl' | 'champagne' | 'graphite';
export type EstateLightingMode = 'daylight' | 'twilight';

export interface FinishSwatch {
  id: CarFinishId;
  hex: number;
  swatchCss: string;
}

export const CAR_FINISH_SWATCHES: FinishSwatch[] = [
  { id: 'obsidian', hex: 0x16191f, swatchCss: '#16191F' },
  { id: 'pearl', hex: 0xeef0ed, swatchCss: '#EEF0ED' },
  { id: 'champagne', hex: 0xb79458, swatchCss: '#B79458' },
  { id: 'graphite', hex: 0x4d545e, swatchCss: '#4D545E' },
];

const _targetCameraPos = new THREE.Vector3();
const _targetControlsFocus = new THREE.Vector3();

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function getDefaultCarFinish(item: CatalogItem): CarFinishId {
  const haystack = `${item.title} ${item.subtitle}`.toLowerCase();
  if (haystack.includes('pearl white') || haystack.includes('white')) return 'pearl';
  if (haystack.includes('silver') || haystack.includes('xenon') || haystack.includes('grey')) {
    return 'graphite';
  }
  if (haystack.includes('two-tone') || haystack.includes('champagne')) return 'champagne';
  return 'obsidian';
}

export function getVehicleArchetype(
  item: CatalogItem
): 'sedan' | 'suv' | 'coupe' | 'carrier' {
  const id = item.id.toLowerCase();
  if (id.includes('transport')) return 'carrier';
  if (id.includes('aston') || id.includes('amg-gt') || id.includes('coupe')) return 'coupe';
  if (
    id.includes('suv') ||
    id.includes('range-rover') ||
    id.includes('gls') ||
    id.includes('q7') ||
    id.includes('vellfire') ||
    id.includes('air-freight')
  ) {
    return 'suv';
  }
  return 'sedan';
}

export function getRealEstateArchetype(
  item: CatalogItem
): 'commercial-tower' | 'villa' | 'logistics' | 'land' {
  const id = item.id.toLowerCase();
  if (id.includes('vista-commercial')) return 'commercial-tower';
  if (id.includes('limestone-villas')) return 'villa';
  if (id.includes('logistics-park') || id.includes('industrial-land')) return 'logistics';
  return 'land';
}

function createTurntableTexture(
  isDarkSurface: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;

    const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.49);
    if (isDarkSurface) {
      grad.addColorStop(0, '#232832');
      grad.addColorStop(0.68, '#171A21');
      grad.addColorStop(1, '#101318');
    } else {
      grad.addColorStop(0, '#F5F4EE');
      grad.addColorStop(0.68, '#E6E4DA');
      grad.addColorStop(1, '#D5D2C7');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Concentric brass/gold architectural calibration rings
    ctx.strokeStyle = isDarkSurface ? 'rgba(214, 158, 86, 0.34)' : 'rgba(154, 91, 19, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.455, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = isDarkSurface ? 'rgba(255, 255, 255, 0.08)' : 'rgba(18, 20, 23, 0.1)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.33, 0, Math.PI * 2);
    ctx.stroke();

    // Degree tick ring
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = (deg * Math.PI) / 180;
      const isMajor = deg % 30 === 0;
      const isMid = deg % 15 === 0;
      const outerR = size * 0.45;
      const innerR = outerR - (isMajor ? 22 : isMid ? 14 : 8);
      ctx.strokeStyle = isMajor
        ? isDarkSurface
          ? 'rgba(242, 183, 102, 0.7)'
          : 'rgba(154, 91, 19, 0.72)'
        : isDarkSurface
          ? 'rgba(255, 255, 255, 0.16)'
          : 'rgba(18, 20, 23, 0.18)';
      ctx.lineWidth = isMajor ? 2.5 : 1.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * innerR, cy + Math.sin(rad) * innerR);
      ctx.lineTo(cx + Math.cos(rad) * outerR, cy + Math.sin(rad) * outerR);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.08,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.56)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createRoadSurfaceTexture(
  isFarmland: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    if (isFarmland) {
      ctx.fillStyle = '#4B643D';
      ctx.fillRect(0, 0, size, size);
      // Contour rows & orchard paths
      ctx.strokeStyle = 'rgba(214, 158, 86, 0.24)';
      ctx.lineWidth = 3;
      for (let i = 40; i < size; i += 64) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.bezierCurveTo(size * 0.35, i - 16, size * 0.65, i + 16, size, i);
        ctx.stroke();
      }
      // Stone service trail
      ctx.fillStyle = '#B8A88A';
      ctx.fillRect(0, size * 0.78, size, size * 0.14);
    } else {
      ctx.fillStyle = '#2A2F38';
      ctx.fillRect(0, 0, size, size);
      // Dual carriageway / layout avenue markings
      ctx.strokeStyle = '#E5DFD0';
      ctx.lineWidth = 6;
      ctx.setLineDash([28, 22]);
      ctx.beginPath();
      ctx.moveTo(0, size * 0.5);
      ctx.lineTo(size, size * 0.5);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#C9984D';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, size * 0.08);
      ctx.lineTo(size, size * 0.08);
      ctx.moveTo(0, size * 0.92);
      ctx.lineTo(size, size * 0.92);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function buildWheelAssembly(
  radius: number,
  width: number,
  tireMat: THREE.Material,
  alloyMat: THREE.Material,
  discMat: THREE.Material,
  caliperMat: THREE.Material
): THREE.Group {
  const wheel = new THREE.Group();

  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 28);
  tireGeo.rotateX(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  tire.receiveShadow = true;
  wheel.add(tire);

  const rimGeo = new THREE.CylinderGeometry(radius * 0.66, radius * 0.66, width * 1.03, 24);
  rimGeo.rotateX(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, discMat);
  wheel.add(rim);

  const spokeCount = 6;
  const spokeGeo = new THREE.BoxGeometry(radius * 1.24, radius * 0.1, width * 1.06);
  for (let i = 0; i < spokeCount / 2; i++) {
    const spoke = new THREE.Mesh(spokeGeo, alloyMat);
    spoke.rotation.z = (i * Math.PI) / (spokeCount / 2);
    wheel.add(spoke);
  }

  const hubGeo = new THREE.CylinderGeometry(radius * 0.17, radius * 0.17, width * 1.08, 16);
  hubGeo.rotateX(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, alloyMat);
  wheel.add(hub);

  const caliperGeo = new THREE.BoxGeometry(radius * 0.3, radius * 0.42, width * 0.6);
  const caliper = new THREE.Mesh(caliperGeo, caliperMat);
  caliper.position.set(radius * 0.34, radius * 0.2, 0);
  wheel.add(caliper);

  return wheel;
}

export function buildVehicleModel(
  item: CatalogItem,
  initialFinishHex: number
): {
  group: THREE.Group;
  paintMaterials: THREE.MeshPhysicalMaterial[];
} {
  const archetype = getVehicleArchetype(item);
  const group = new THREE.Group();

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: initialFinishHex,
    metalness: 0.78,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const secondaryTwoToneMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2b296,
    metalness: 0.85,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d23,
    metalness: 0.25,
    roughness: 0.78,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe6e8ec,
    metalness: 0.96,
    roughness: 0.12,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x16202b,
    metalness: 0.15,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16181c,
    metalness: 0.08,
    roughness: 0.86,
  });

  const discMat = new THREE.MeshStandardMaterial({
    color: 0x2c3038,
    metalness: 0.82,
    roughness: 0.36,
  });

  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xc28a38,
    metalness: 0.85,
    roughness: 0.25,
  });

  const headLedMat = new THREE.MeshStandardMaterial({
    color: 0xfff8ea,
    emissive: 0xfff3d4,
    emissiveIntensity: 1.6,
    roughness: 0.15,
  });

  const tailLedMat = new THREE.MeshStandardMaterial({
    color: 0xd92d20,
    emissive: 0xd92d20,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const isSuv = archetype === 'suv';
  const isCoupe = archetype === 'coupe';
  const isCarrier = archetype === 'carrier';
  const isTwoTone = item.id.includes('two-tone');

  const bodyScale = isCarrier ? 0.86 : 1;
  const carGroup = new THREE.Group();

  // Extruded lateral profile silhouette for authentic automotive stance
  const wheelR = isSuv ? 0.39 : isCoupe ? 0.34 : 0.35;
  const bodyLength = isSuv ? 4.4 : isCoupe ? 4.15 : 4.5;
  const bodyWidth = isSuv ? 1.82 : isCoupe ? 1.84 : 1.78;
  const baseClearance = isSuv ? 0.28 : isCoupe ? 0.16 : 0.19;
  const hoodY = isSuv ? 1.06 : isCoupe ? 0.78 : 0.88;
  const roofY = isSuv ? 1.66 : isCoupe ? 1.24 : 1.38;

  const halfL = bodyLength / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-halfL, baseClearance + 0.1);
  shape.lineTo(halfL, baseClearance + 0.08);
  shape.lineTo(halfL + 0.05, hoodY * 0.72);
  shape.lineTo(halfL - 0.18, hoodY);
  shape.lineTo(halfL * 0.36, hoodY + 0.08);
  shape.lineTo(halfL * 0.05, roofY);
  shape.lineTo(isSuv ? -halfL * 0.68 : -halfL * 0.38, roofY);
  shape.lineTo(
    isSuv ? -halfL + 0.14 : -halfL + 0.26,
    isSuv ? hoodY + 0.18 : hoodY + 0.06
  );
  shape.lineTo(-halfL - 0.04, hoodY * 0.72);
  shape.lineTo(-halfL + 0.08, baseClearance + 0.14);
  shape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: bodyWidth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.08,
    bevelThickness: 0.08,
  });
  bodyGeo.translate(0, 0, -bodyWidth / 2);
  bodyGeo.computeVertexNormals();

  const mainBody = new THREE.Mesh(bodyGeo, paintMat);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  carGroup.add(mainBody);

  // Two-tone upper shoulder canopy for Maybach Haute Two-Tone
  if (isTwoTone) {
    const capGeo = new THREE.BoxGeometry(bodyLength * 0.7, 0.28, bodyWidth * 0.94);
    const cap = new THREE.Mesh(capGeo, secondaryTwoToneMat);
    cap.position.set(-0.22, roofY - 0.16, 0);
    cap.castShadow = true;
    carGroup.add(cap);
  }

  // Sculpted lower aero side skirts & floor pan
  const skirtGeo = new THREE.BoxGeometry(bodyLength + 0.08, 0.16, bodyWidth + 0.1);
  const skirt = new THREE.Mesh(skirtGeo, trimMat);
  skirt.position.set(0, baseClearance + 0.06, 0);
  skirt.castShadow = true;
  carGroup.add(skirt);

  // Glazed upper cabin greenhouse + windshield wrap
  const cabinLen = isSuv ? bodyLength * 0.56 : isCoupe ? bodyLength * 0.42 : bodyLength * 0.5;
  const cabinGeo = new THREE.BoxGeometry(cabinLen, roofY - hoodY + 0.06, bodyWidth * 0.88);
  const cabin = new THREE.Mesh(cabinGeo, glassMat);
  cabin.position.set(isSuv ? -0.35 : -0.28, (roofY + hoodY) / 2 - 0.01, 0);
  carGroup.add(cabin);

  // Roof rails (SUV) or subtle panoramic roof frame
  if (isSuv) {
    [-bodyWidth * 0.36, bodyWidth * 0.36].forEach((zPos) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(cabinLen * 0.88, 0.05, 0.05),
        chromeMat
      );
      rail.position.set(-0.36, roofY + 0.09, zPos);
      carGroup.add(rail);
    });
  }

  // Front luxury grille with vertical chrome slats
  const grilleHeight = isSuv ? 0.44 : 0.34;
  const grilleHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, grilleHeight, bodyWidth * 0.48),
    trimMat
  );
  grilleHousing.position.set(halfL + 0.07, baseClearance + 0.36, 0);
  carGroup.add(grilleHousing);

  for (let i = -4; i <= 4; i++) {
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, grilleHeight * 0.84, 0.025),
      chromeMat
    );
    slat.position.set(halfL + 0.12, baseClearance + 0.36, i * 0.085);
    carGroup.add(slat);
  }

  // Front LED headlights (Left & Right)
  [-bodyWidth * 0.36, bodyWidth * 0.36].forEach((zPos) => {
    const headlamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.09, 0.28),
      headLedMat
    );
    headlamp.position.set(halfL + 0.06, baseClearance + 0.44, zPos);
    carGroup.add(headlamp);
  });

  // Rear full-width LED tail light blade & dual exhaust tips
  const tailBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.075, bodyWidth * 0.84),
    tailLedMat
  );
  tailBar.position.set(-halfL - 0.03, hoodY * 0.84, 0);
  carGroup.add(tailBar);

  [-bodyWidth * 0.32, bodyWidth * 0.32].forEach((zPos) => {
    const exhaust = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.08, 0.22),
      chromeMat
    );
    exhaust.position.set(-halfL - 0.02, baseClearance + 0.08, zPos);
    carGroup.add(exhaust);
  });

  // Side mirrors
  [-bodyWidth * 0.52, bodyWidth * 0.52].forEach((zPos) => {
    const mirror = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.1, 0.14),
      paintMat
    );
    mirror.position.set(halfL * 0.25, hoodY + 0.1, zPos);
    carGroup.add(mirror);
  });

  // 4 Multi-part alloy wheel assemblies resting flush on y = 0
  const axleX = bodyLength * 0.31;
  const trackZ = bodyWidth * 0.48;
  const wheelOffsets: [number, number][] = [
    [axleX, trackZ],
    [axleX, -trackZ],
    [-axleX, trackZ],
    [-axleX, -trackZ],
  ];
  wheelOffsets.forEach(([wx, wz]) => {
    const wheel = buildWheelAssembly(wheelR, 0.25, tireMat, chromeMat, discMat, caliperMat);
    wheel.position.set(wx, wheelR, wz);
    carGroup.add(wheel);
  });

  if (isCarrier) {
    // Enclosed Hydraulic Carrier Platform + Ramp
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x262b34,
      metalness: 0.72,
      roughness: 0.35,
    });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 2.35), deckMat);
    deck.position.set(0, 0.12, 0);
    deck.receiveShadow = true;
    deck.castShadow = true;
    group.add(deck);

    // Side safety rails with gold edge trim
    [-1.14, 1.14].forEach((zPos) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.28, 0.06), chromeMat);
      rail.position.set(0, 0.32, zPos);
      group.add(rail);
    });

    // Angled rear hydraulic ramp
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 2.1), deckMat);
    ramp.position.set(-2.95, 0.08, 0);
    ramp.rotation.z = 0.2;
    group.add(ramp);

    carGroup.scale.setScalar(bodyScale);
    carGroup.position.set(0.25, 0.24, 0);
    group.add(carGroup);
  } else {
    group.add(carGroup);
  }

  return {
    group,
    paintMaterials: [paintMat],
  };
}

function buildTreeCluster(
  x: number,
  y: number,
  z: number,
  scale: number,
  trunkMat: THREE.Material,
  foliageMat: THREE.Material
): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05 * scale, 0.07 * scale, 0.38 * scale, 8),
    trunkMat
  );
  trunk.position.y = 0.19 * scale;
  trunk.castShadow = true;
  tree.add(trunk);

  const crown = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.24 * scale, 1),
    foliageMat
  );
  crown.position.y = 0.44 * scale;
  crown.castShadow = true;
  tree.add(crown);

  tree.position.set(x, y, z);
  return tree;
}

export function buildRealEstateModel(
  item: CatalogItem,
  maxAnisotropy: number
): {
  group: THREE.Group;
  windowMaterials: THREE.MeshStandardMaterial[];
} {
  const archetype = getRealEstateArchetype(item);
  const group = new THREE.Group();
  const windowMaterials: THREE.MeshStandardMaterial[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xd8d3c8,
    metalness: 0.05,
    roughness: 0.78,
  });

  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x2b303a,
    metalness: 0.4,
    roughness: 0.48,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xa67b3b,
    metalness: 0.85,
    roughness: 0.24,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x2c4b68,
    metalness: 0.25,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.82,
  });

  const interiorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf7dca8,
    emissive: 0xd99b43,
    emissiveIntensity: 0.35,
    roughness: 0.5,
  });
  windowMaterials.push(interiorGlowMat);

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x5c4738,
    roughness: 0.9,
  });
  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x3b6340,
    roughness: 0.8,
  });

  if (archetype === 'commercial-tower') {
    // Tiered architectural plaza podium
    const podium = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.28, 3.2), stoneMat);
    podium.position.set(0, 0.14, 0);
    podium.receiveShadow = true;
    podium.castShadow = true;
    group.add(podium);

    // Core lit elevator shaft & interior floor glow
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.72, 3.05, 1.48), interiorGlowMat);
    core.position.set(0, 1.8, 0);
    group.add(core);

    // Glazed curtain-wall shell
    const curtainShell = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.12, 1.76), glassMat);
    curtainShell.position.set(0, 1.84, 0);
    curtainShell.castShadow = true;
    group.add(curtainShell);

    // 7 Horizontal bronze floor spandrel bands + setback roof terrace
    for (let floor = 0; floor < 7; floor++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.06, 1.82), bronzeMat);
      band.position.set(0, 0.56 + floor * 0.44, 0);
      group.add(band);
    }

    // Vertical structural limestone corner fins
    [-0.98, 0.98].forEach((x) => {
      [-0.82, 0.82].forEach((z) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.18), stoneMat);
        fin.position.set(x, 1.88, z);
        fin.castShadow = true;
        group.add(fin);
      });
    });

    // Rooftop crown & executive drop-off portico
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.26, 1.4), slateMat);
    crown.position.set(0, 3.52, 0);
    crown.castShadow = true;
    group.add(crown);

    const portico = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.72), bronzeMat);
    portico.position.set(0, 0.72, 1.24);
    portico.castShadow = true;
    group.add(portico);

    // Landscaped architectural trees
    [
      [-1.45, 0.28, 1.1],
      [1.45, 0.28, 1.1],
      [-1.45, 0.28, -1.1],
      [1.45, 0.28, -1.1],
    ].forEach(([tx, ty, tz]) => {
      group.add(buildTreeCluster(tx, ty, tz, 0.9, trunkMat, foliageMat));
    });
  } else if (archetype === 'villa') {
    // Travertine estate terrace plinth
    const plotBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 3.6), stoneMat);
    plotBase.position.set(0, 0.1, 0);
    plotBase.receiveShadow = true;
    group.add(plotBase);

    // Courtyard reflection water pool
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x1b657c,
      metalness: 0.1,
      roughness: 0.05,
      clearcoat: 1.0,
    });
    const pool = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.05, 0.95), waterMat);
    pool.position.set(-1.05, 0.21, 0.85);
    group.add(pool);

    // Ground floor wing + warm glazed interior
    const groundInterior = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.75, 1.45),
      interiorGlowMat
    );
    groundInterior.position.set(0.55, 0.58, -0.3);
    group.add(groundInterior);

    const groundGlass = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.78, 1.58), glassMat);
    groundGlass.position.set(0.55, 0.6, -0.3);
    group.add(groundGlass);

    // Cantilevered mid-floor slab
    const midSlab = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.14, 2.2), stoneMat);
    midSlab.position.set(0.25, 1.06, -0.15);
    midSlab.castShadow = true;
    group.add(midSlab);

    // Upper master bedroom wing
    const upperCore = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.74, 1.4), interiorGlowMat);
    upperCore.position.set(-0.25, 1.5, -0.25);
    group.add(upperCore);

    const upperGlass = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.76, 1.5), glassMat);
    upperGlass.position.set(-0.25, 1.5, -0.25);
    group.add(upperGlass);

    // Sculpted bronze fascia & roof overhang
    const roofOverhang = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.14, 1.92), stoneMat);
    roofOverhang.position.set(-0.2, 1.94, -0.22);
    roofOverhang.castShadow = true;
    group.add(roofOverhang);

    const bronzeRim = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.05, 1.95), bronzeMat);
    bronzeRim.position.set(-0.2, 1.99, -0.22);
    group.add(bronzeRim);

    // Driveway + stone privacy wall + trees
    const driveway = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 1.35), slateMat);
    driveway.position.set(-1.35, 0.21, -0.85);
    group.add(driveway);

    [
      [1.75, 0.2, 1.2],
      [-1.85, 0.2, 1.35],
      [1.82, 0.2, -1.25],
    ].forEach(([tx, ty, tz]) => {
      group.add(buildTreeCluster(tx, ty, tz, 1.05, trunkMat, foliageMat));
    });
  } else if (archetype === 'logistics') {
    // Elevated concrete industrial plinth & 18m freight apron
    const apron = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.16, 3.6), stoneMat);
    apron.position.set(0, 0.08, 0);
    apron.receiveShadow = true;
    group.add(apron);

    const asphaltApron = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.04, 1.15), slateMat);
    asphaltApron.position.set(0, 0.17, 1.05);
    group.add(asphaltApron);

    // Main high-clearance 12m logistics warehouse block
    const warehouseMat = new THREE.MeshStandardMaterial({
      color: 0xe6e5df,
      metalness: 0.2,
      roughness: 0.62,
    });
    const hall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.05, 1.9), warehouseMat);
    hall.position.set(0, 0.7, -0.45);
    hall.castShadow = true;
    hall.receiveShadow = true;
    group.add(hall);

    // Clerestory roof skylight monitors
    for (let i = -1; i <= 1; i++) {
      const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 1.65), glassMat);
      monitor.position.set(i * 1.18, 1.28, -0.45);
      group.add(monitor);
    }

    // 7 Hydraulic Loading Dock Bays on front elevation
    for (let bay = -3; bay <= 3; bay++) {
      const bayDoor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.06), bronzeMat);
      bayDoor.position.set(bay * 0.5, 0.44, 0.52);
      group.add(bayDoor);
    }

    // Mezzanine office annex wing
    const officeAnnex = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 0.75), glassMat);
    officeAnnex.position.set(-1.35, 0.6, 0.25);
    group.add(officeAnnex);
  } else {
    // Topographic Site Masterplan Table Model (Airport Land, Villa Plots, Nandi Farmland)
    const isFarmland = item.id.includes('farmland');
    const isPlots = item.id.includes('villa-plots');

    // Architectural travertine plinth base
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.24, 3.4), stoneMat);
    basePlinth.position.set(0, 0.12, 0);
    basePlinth.receiveShadow = true;
    basePlinth.castShadow = true;
    group.add(basePlinth);

    const terrainTex = createRoadSurfaceTexture(isFarmland, maxAnisotropy);
    const terrainMat = new THREE.MeshStandardMaterial({
      map: terrainTex,
      roughness: 0.82,
      metalness: 0.05,
    });
    const terrainPad = new THREE.Mesh(new THREE.BoxGeometry(4.36, 0.06, 3.16), terrainMat);
    terrainPad.position.set(0, 0.27, 0);
    terrainPad.receiveShadow = true;
    group.add(terrainPad);

    if (isFarmland) {
      // Orchards, palms, stone wall & water basin
      const pond = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.04, 24),
        new THREE.MeshPhysicalMaterial({ color: 0x1c6a80, roughness: 0.08, clearcoat: 1 })
      );
      pond.position.set(1.25, 0.31, -0.55);
      group.add(pond);

      for (let gx = -1.65; gx <= 1.65; gx += 0.72) {
        for (let gz = -1.05; gz <= 0.65; gz += 0.68) {
          if (gx > 0.7 && gz < -0.1) continue;
          group.add(buildTreeCluster(gx, 0.3, gz, 0.85, trunkMat, foliageMat));
        }
      }

      // Farmhouse pavilion
      const pavilion = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.36, 0.65), stoneMat);
      pavilion.position.set(-1.25, 0.48, 0.55);
      pavilion.castShadow = true;
      group.add(pavilion);
    } else if (isPlots) {
      // 8 Demarcated Villa Plots with boundary plinths & clubhouse center
      const plotMat = new THREE.MeshStandardMaterial({
        color: 0x5c7c52,
        roughness: 0.78,
      });
      for (let col = -1.5; col <= 1.5; col += 1.0) {
        [-0.9, 0.9].forEach((rowZ) => {
          const plotPad = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.9), plotMat);
          plotPad.position.set(col, 0.32, rowZ);
          group.add(plotPad);

          const pin = new THREE.Mesh(
            new THREE.CylinderGeometry(0.035, 0.035, 0.16, 10),
            bronzeMat
          );
          pin.position.set(col + 0.32, 0.4, rowZ + 0.36);
          group.add(pin);
        });
      }
      // Corner stone clubhouse beacon
      const clubhouse = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.34, 0.55), stoneMat);
      clubhouse.position.set(1.5, 0.48, 0.9);
      clubhouse.castShadow = true;
      group.add(clubhouse);
    } else {
      // NH-44 Airport Corridor Highway Frontage Parcel (translucent zoned massing envelope)
      const parcelPad = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 0.08, 1.85),
        new THREE.MeshStandardMaterial({ color: 0x627c54, roughness: 0.8 })
      );
      parcelPad.position.set(0, 0.32, -0.45);
      group.add(parcelPad);

      // Conceptual commercial zoning massing blocks
      const massingGlass = new THREE.MeshPhysicalMaterial({
        color: 0xc99645,
        metalness: 0.18,
        roughness: 0.16,
        transparent: true,
        opacity: 0.42,
      });
      const massBlockA = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.78, 0.95), massingGlass);
      massBlockA.position.set(-0.85, 0.74, -0.5);
      group.add(massBlockA);

      const massBlockB = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.05, 0.95), massingGlass);
      massBlockB.position.set(0.85, 0.88, -0.5);
      group.add(massBlockB);

      // 4 Golden Surveyor Corner Beacons
      [-1.85, 1.85].forEach((bx) => {
        [-1.32, 0.42].forEach((bz) => {
          const beacon = new THREE.Mesh(
            new THREE.CylinderGeometry(0.04, 0.04, 0.35, 12),
            bronzeMat
          );
          beacon.position.set(bx, 0.5, bz);
          group.add(beacon);
        });
      });
    }
  }

  return { group, windowMaterials };
}

export function CatalogItem3DViewport({ item }: CatalogItem3DViewportProps) {
  const { t, language } = useLanguage();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const prefersReducedMotion = useReducedMotion();
  const dir = language === 'ar' ? 'rtl' : 'ltr';

  const isCar = item.division === 'premium-cars';
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [webglFallback, setWebglFallback] = useState(false);
  const [fallbackAngle, setFallbackAngle] = useState(25);
  const [isSpinning, setIsSpinning] = useState(!prefersReducedMotion);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [selectedFinish, setSelectedFinish] = useState<CarFinishId>(() =>
    getDefaultCarFinish(item)
  );
  const [lightingMode, setLightingMode] = useState<EstateLightingMode>(
    isDark ? 'twilight' : 'daylight'
  );
  const [azimuthDeg, setAzimuthDeg] = useState(38);

  // Refs bridging React controls into the imperative Three.js lifecycle cleanly
  const isSpinningRef = useRef(isSpinning);
  const paintMaterialsRef = useRef<THREE.MeshPhysicalMaterial[]>([]);
  const windowMaterialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const sceneRefs = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    keyLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    rimLight: THREE.DirectionalLight;
    requestRender: () => void;
    transitionActive: boolean;
  } | null>(null);

  useEffect(() => {
    setSelectedFinish(getDefaultCarFinish(item));
  }, [item]);

  useEffect(() => {
    setLightingMode(isDark ? 'twilight' : 'daylight');
  }, [isDark]);

  useEffect(() => {
    isSpinningRef.current = isSpinning;
    if (sceneRefs.current) {
      sceneRefs.current.controls.autoRotate = isSpinning;
      sceneRefs.current.requestRender();
    }
  }, [isSpinning]);

  // Apply finish swatch live without tearing down the WebGL scene
  useEffect(() => {
    const swatch = CAR_FINISH_SWATCHES.find((s) => s.id === selectedFinish);
    if (!swatch || paintMaterialsRef.current.length === 0) return;
    paintMaterialsRef.current.forEach((mat) => {
      mat.color.setHex(swatch.hex);
      mat.needsUpdate = true;
    });
    sceneRefs.current?.requestRender();
  }, [selectedFinish]);

  // Apply real-estate / studio lighting theme live without tearing down WebGL
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const twilight = isCar ? isDark : lightingMode === 'twilight';
    const bgHex = twilight ? 0x101319 : 0xe8e5dc;

    refs.scene.background = new THREE.Color(bgHex);
    refs.scene.fog = new THREE.FogExp2(bgHex, 0.042);
    refs.keyLight.color.setHex(twilight ? 0xffdfb8 : 0xfff5e4);
    refs.keyLight.intensity = twilight ? 2.1 : 2.5;
    refs.hemiLight.color.setHex(twilight ? 0x6b88b5 : 0xdde7f4);
    refs.hemiLight.groundColor.setHex(twilight ? 0x1e1a15 : 0x8d8476);
    refs.hemiLight.intensity = twilight ? 0.65 : 0.95;
    refs.rimLight.intensity = twilight ? 1.55 : 0.95;

    windowMaterialsRef.current.forEach((mat) => {
      mat.emissiveIntensity = twilight ? 1.35 : 0.25;
    });

    refs.requestRender();
  }, [lightingMode, isDark, isCar]);

  // Main Three.js Scene Lifecycle
  useEffect(() => {
    const container = mountRef.current;
    if (!container || webglFallback) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFallback(true);
    };
    const handleContextRestored = () => {
      setWebglFallback(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initialW = container.clientWidth || 640;
    const initialH = container.clientHeight || 380;
    renderer.setSize(initialW, initialH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    const scene = new THREE.Scene();
    const initialTwilight = isCar ? isDark : lightingMode === 'twilight';
    const initialBg = initialTwilight ? 0x101319 : 0xe8e5dc;
    scene.background = new THREE.Color(initialBg);
    scene.fog = new THREE.FogExp2(initialBg, 0.042);

    // Studio IBL reflections via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, initialW / initialH, 0.1, 60);
    camera.position.set(4.5, 2.35, 5.1);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.minDistance = 3.1;
    controls.maxDistance = 10.5;
    controls.target.set(0, isCar ? 0.65 : 0.8, 0);
    controls.autoRotate = !isSoftwareGl && isSpinningRef.current;
    controls.autoRotateSpeed = 1.45;
    controls.update();

    // 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(
      initialTwilight ? 0x6b88b5 : 0xdde7f4,
      initialTwilight ? 0x1e1a15 : 0x8d8476,
      initialTwilight ? 0.65 : 0.95
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(
      initialTwilight ? 0xffdfb8 : 0xfff5e4,
      initialTwilight ? 2.1 : 2.5
    );
    keyLight.position.set(6, 9, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    const d = 4.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      0xffe0b2,
      initialTwilight ? 1.55 : 0.95
    );
    rimLight.position.set(-6, 4.5, -5.5);
    scene.add(rimLight);

    // Showcase Turntable Plinth + Contact Shadow Plane (zero Z-fighting)
    const turntableTex = createTurntableTexture(initialTwilight, maxAnisotropy);
    const turntableMat = new THREE.MeshStandardMaterial({
      map: turntableTex,
      roughness: 0.38,
      metalness: 0.42,
    });
    const turntableMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(3.35, 3.55, 0.14, 64),
      turntableMat
    );
    turntableMesh.position.y = -0.07;
    turntableMesh.receiveShadow = true;
    scene.add(turntableMesh);

    const contactShadowTex = createContactShadowTexture();
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });
    const contactShadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 5.6),
      contactShadowMat
    );
    contactShadowMesh.rotation.x = -Math.PI / 2;
    contactShadowMesh.position.y = 0.008;
    scene.add(contactShadowMesh);

    // Build subject 3D group
    let subjectGroup: THREE.Group;
    paintMaterialsRef.current = [];
    windowMaterialsRef.current = [];

    if (isCar) {
      const swatch =
        CAR_FINISH_SWATCHES.find((s) => s.id === getDefaultCarFinish(item)) ??
        CAR_FINISH_SWATCHES[0];
      const built = buildVehicleModel(item, swatch.hex);
      subjectGroup = built.group;
      paintMaterialsRef.current = built.paintMaterials;
    } else {
      const built = buildRealEstateModel(item, maxAnisotropy);
      subjectGroup = built.group;
      windowMaterialsRef.current = built.windowMaterials;
    }
    scene.add(subjectGroup);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Animation & Paced Rendering Loop (follows threejs SKILL pacing rules)
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let lastTime = performance.now();
    let lastUiDeg = -1;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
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
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const updateAngleHud = () => {
      const rawDeg = Math.round(
        ((THREE.MathUtils.radToDeg(controls.getAzimuthalAngle()) % 360) + 360) % 360
      );
      if (rawDeg !== lastUiDeg) {
        lastUiDeg = rawDeg;
        setAzimuthDeg(rawDeg);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const delta = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        const refs = sceneRefs.current;
        if (refs && refs.transitionActive) {
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            _targetCameraPos.x,
            7,
            delta
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            _targetCameraPos.y,
            7,
            delta
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            _targetCameraPos.z,
            7,
            delta
          );
          controls.target.lerp(_targetControlsFocus, 1 - Math.exp(-7 * delta));
          if (camera.position.distanceTo(_targetCameraPos) < 0.03) {
            refs.transitionActive = false;
          }
        }

        controls.update();
        updateAngleHud();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (disposed) return;
          const keepLooping =
            (!isSoftwareGl && isSpinningRef.current) ||
            Boolean(sceneRefs.current?.transitionActive);
          if (renderDirty || keepLooping) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    sceneRefs.current = {
      scene,
      camera,
      controls,
      keyLight,
      hemiLight,
      rimLight,
      requestRender,
      transitionActive: false,
    };

    const handleControlStart = () => {
      if (sceneRefs.current) {
        sceneRefs.current.transitionActive = false;
      }
    };
    const handleControlChange = () => {
      updateAngleHud();
      requestRender();
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const w = Math.max(entry.contentRect.width, 200);
      const h = Math.max(entry.contentRect.height, 200);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    requestRender();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      controls.dispose();

      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });

      turntableTex.dispose();
      contactShadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      paintMaterialsRef.current = [];
      windowMaterialsRef.current = [];
      sceneRefs.current = null;
    };
  }, [item.id, isCar, webglFallback]);

  const applyCameraPreset = (preset: CameraPreset) => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const focusY = isCar ? 0.65 : 0.8;
    _targetControlsFocus.set(0, focusY, 0);

    if (preset === 'hero') {
      _targetCameraPos.set(4.5, 2.35, 5.1);
    } else if (preset === 'profile') {
      _targetCameraPos.set(0, 1.35, 6.2);
    } else {
      _targetCameraPos.set(0.01, 6.8, 1.6);
    }

    refs.transitionActive = true;
    refs.requestRender();
  };

  if (webglFallback) {
    return (
      <div
        dir={dir}
        className="relative w-full aspect-[16/10] sm:aspect-[16/9] bg-[#101318] overflow-hidden select-none"
      >
        <div
          className="w-full h-full transition-transform duration-200 ease-out"
          style={{
            transform: `perspective(1100px) rotateY(${(fallbackAngle - 180) * 0.08}deg) scale(1.04)`,
          }}
        >
          <ResilientImage
            src={item.image}
            alt={item.imageAlt}
            division={item.division}
            fallbackLabel={item.title}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/35" />
        <div className="absolute top-3 start-3 px-3 py-1.5 rounded-md bg-[#121417]/90 border border-white/15 text-[11px] font-medium text-[#F7F7F4]">
          {t.catalog.view3d.fallbackNotice}
        </div>
        <div className="absolute bottom-3 inset-x-4 flex items-center gap-3 px-4 py-2.5 rounded-lg bg-[#121417]/90 border border-white/15 text-xs text-[#F7F7F4]">
          <span className="font-mono tabular-nums text-[#F2B766] shrink-0">{fallbackAngle}°</span>
          <input
            type="range"
            min={0}
            max={359}
            value={fallbackAngle}
            onChange={(e) => setFallbackAngle(Number(e.target.value))}
            aria-label={t.catalog.view3d.fallbackNotice}
            className="w-full accent-[#D69E56] cursor-pointer"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      dir={dir}
      className="relative w-full h-[320px] sm:h-[380px] bg-[#101319] overflow-hidden select-none"
    >
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal Top-Start Orientation Hint (zero pulsing dots, no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-3 start-3 flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#121417]/88 border border-white/15 text-[11px] font-medium text-[#F7F7F4]">
        <span>{t.catalog.view3d.interactiveHint}</span>
        <span aria-hidden="true" className="text-white/35">
          ·
        </span>
        <span dir="ltr" className="font-mono tabular-nums text-[#F2B766]">
          {azimuthDeg}°
        </span>
      </div>

      {/* Collapsible Bottom Control Dock */}
      <div className="absolute bottom-3 inset-x-3 flex flex-col items-center pointer-events-none">
        <button
          type="button"
          onClick={() => setControlsCollapsed((prev) => !prev)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#121417]/90 hover:bg-[#1E2228] border border-white/15 text-[11px] font-medium text-[#E2E5EA] transition-colors cursor-pointer whitespace-nowrap"
        >
          {controlsCollapsed ? (
            <>
              <ChevronUp className="w-3 h-3 text-[#F2B766]" aria-hidden="true" />
              <span>{t.catalog.view3d.showControls}</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3 h-3 text-[#F2B766]" aria-hidden="true" />
              <span>{t.catalog.view3d.hideControls}</span>
            </>
          )}
        </button>

        {!controlsCollapsed && (
          <div className="pointer-events-auto max-w-full overflow-x-auto rounded-lg bg-[#121417]/92 border border-white/15 px-3 py-2 flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#F7F7F4] shadow-xl">
            {/* 360° Turntable Play / Pause */}
            <button
              type="button"
              onClick={() => setIsSpinning((prev) => !prev)}
              aria-pressed={isSpinning}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSpinning
                  ? 'bg-[#D69E56] text-[#121417]'
                  : 'bg-[#1E2228] text-[#F7F7F4] hover:bg-[#2A2E37] border border-white/10'
              }`}
            >
              {isSpinning ? (
                <Pause className="w-3 h-3 shrink-0" aria-hidden="true" />
              ) : (
                <Play className="w-3 h-3 shrink-0" aria-hidden="true" />
              )}
              <span>{isSpinning ? t.catalog.view3d.spinOn : t.catalog.view3d.spinPaused}</span>
            </button>

            <span aria-hidden="true" className="h-4 w-px bg-white/15" />

            {/* Camera Angle Presets */}
            <div className="inline-flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => applyCameraPreset('hero')}
                className="px-2 py-1.5 min-h-[32px] rounded bg-[#1E2228] hover:bg-[#2A2E37] text-[#E2E5EA] font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.catalog.view3d.presetHero}
              </button>
              <button
                type="button"
                onClick={() => applyCameraPreset('profile')}
                className="px-2 py-1.5 min-h-[32px] rounded bg-[#1E2228] hover:bg-[#2A2E37] text-[#E2E5EA] font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.catalog.view3d.presetProfile}
              </button>
              <button
                type="button"
                onClick={() => applyCameraPreset('top')}
                className="px-2 py-1.5 min-h-[32px] rounded bg-[#1E2228] hover:bg-[#2A2E37] text-[#E2E5EA] font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.catalog.view3d.presetTop}
              </button>
              <button
                type="button"
                onClick={() => applyCameraPreset('hero')}
                aria-label={t.catalog.view3d.presetReset}
                title={t.catalog.view3d.presetReset}
                className="w-8 h-8 inline-flex items-center justify-center rounded bg-[#1E2228] hover:bg-[#2A2E37] text-[#E2E5EA] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <span aria-hidden="true" className="h-4 w-px bg-white/15" />

            {/* Vehicle Finish Swatches OR Real Estate Studio Lighting Switch */}
            {isCar ? (
              <div className="inline-flex items-center gap-1.5 shrink-0">
                {CAR_FINISH_SWATCHES.map((swatch) => {
                  const active = selectedFinish === swatch.id;
                  const label =
                    swatch.id === 'obsidian'
                      ? t.catalog.view3d.finishObsidian
                      : swatch.id === 'pearl'
                        ? t.catalog.view3d.finishPearl
                        : swatch.id === 'champagne'
                          ? t.catalog.view3d.finishChampagne
                          : t.catalog.view3d.finishGraphite;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() => setSelectedFinish(swatch.id)}
                      aria-label={label}
                      title={label}
                      aria-pressed={active}
                      className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                        active
                          ? 'border-[#F2B766] scale-110'
                          : 'border-white/35 hover:border-white/75'
                      }`}
                      style={{ backgroundColor: swatch.swatchCss }}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="inline-flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setLightingMode('daylight')}
                  aria-pressed={lightingMode === 'daylight'}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] rounded font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    lightingMode === 'daylight'
                      ? 'bg-[#D69E56] text-[#121417] font-semibold'
                      : 'bg-[#1E2228] text-[#E2E5EA] hover:bg-[#2A2E37]'
                  }`}
                >
                  <Sun className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{t.catalog.view3d.lightingDay}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightingMode('twilight')}
                  aria-pressed={lightingMode === 'twilight'}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] rounded font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    lightingMode === 'twilight'
                      ? 'bg-[#D69E56] text-[#121417] font-semibold'
                      : 'bg-[#1E2228] text-[#E2E5EA] hover:bg-[#2A2E37]'
                  }`}
                >
                  <Moon className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{t.catalog.view3d.lightingTwilight}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
