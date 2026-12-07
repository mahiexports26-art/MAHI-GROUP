import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import QRCode from 'qrcode';
import { useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Crosshair,
  Download,
  FileText,
  Moon,
  Move,
  Pause,
  Play,
  QrCode,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Scan,
  SlidersHorizontal,
  Smartphone,
  Sun,
  SwitchCamera,
  X,
} from 'lucide-react';
import { CatalogItem } from '../data/enterpriseData';
import { useCurrency } from '../currency/CurrencyContext';
import { useLanguage } from '../i18n/LanguageContext';
import { formatEstimateRange } from '../utils/currency';
import {
  CAR_FINISH_SWATCHES,
  CarFinishId,
  EstateLightingMode,
  buildRealEstateModel,
  buildVehicleModel,
  detectSoftwareWebGL,
  getDefaultCarFinish,
  getRealEstateArchetype,
  getVehicleArchetype,
} from './CatalogItem3DViewport';

export interface CatalogArViewerModalProps {
  item: CatalogItem | null;
  onClose: () => void;
  onInspectSpecs?: (item: CatalogItem) => void;
  onInquireItem?: (item: CatalogItem) => void;
}

type BackdropMode = 'camera' | 'driveway' | 'courtyard' | 'studio';
type CameraState = 'idle' | 'requesting' | 'live' | 'denied' | 'unsupported';
type InteractionMode = 'rotate' | 'move' | 'place';

interface XRSystemLike {
  isSessionSupported: (mode: string) => Promise<boolean>;
  requestSession: (mode: string, options?: Record<string, unknown>) => Promise<XRSession>;
}

const SCALE_PRESETS: { id: 'tabletop' | 'room' | 'full'; value: number }[] = [
  { id: 'tabletop', value: 0.48 },
  { id: 'room', value: 0.9 },
  { id: 'full', value: 1.32 },
];

function getPhysicalFootprintLabel(
  item: CatalogItem,
  scaleMultiplier: number,
  language: 'en' | 'hi' | 'ar'
): string {
  if (item.division === 'premium-cars') {
    const archetype = getVehicleArchetype(item);
    const dims: Record<typeof archetype, [number, number]> = {
      sedan: [5.2, 1.95],
      suv: [5.15, 2.05],
      coupe: [4.65, 1.98],
      carrier: [8.4, 2.45],
    };
    const [len, wid] = dims[archetype];
    const scaledL = (len * scaleMultiplier).toFixed(1);
    const scaledW = (wid * scaleMultiplier).toFixed(1);
    return `${scaledL}m × ${scaledW}m`;
  }
  const archetype = getRealEstateArchetype(item);
  const ratio = Math.max(25, Math.round(120 / Math.max(0.25, scaleMultiplier)));
  const unitLabel =
    archetype === 'villa'
      ? language === 'hi'
        ? 'विला मॉडल'
        : language === 'ar'
          ? 'نموذج فيلا'
          : 'Villa Scale'
      : archetype === 'commercial-tower'
        ? language === 'hi'
          ? 'टावर मॉडल'
          : language === 'ar'
            ? 'نموذج برج'
            : 'Tower Scale'
        : archetype === 'logistics'
          ? language === 'hi'
            ? 'लॉजिस्टिक्स मॉडल'
            : language === 'ar'
              ? 'نموذج لوجستي'
              : 'Park Scale'
          : language === 'hi'
            ? 'साइट मॉडल'
            : language === 'ar'
              ? 'نموذج أرض'
              : 'Plot Scale';
  return `1:${ratio} · ${unitLabel}`;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, size * 0.06, cx, cy, size * 0.48);
    grad.addColorStop(0, 'rgba(6, 8, 12, 0.56)');
    grad.addColorStop(0.45, 'rgba(6, 8, 12, 0.30)');
    grad.addColorStop(0.75, 'rgba(6, 8, 12, 0.08)');
    grad.addColorStop(1, 'rgba(6, 8, 12, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createReticleGroup(): THREE.Group {
  const group = new THREE.Group();

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 0.985, 64),
    new THREE.MeshBasicMaterial({
      color: 0xd69e56,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  outerRing.rotation.x = -Math.PI / 2;
  group.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.645, 48),
    new THREE.MeshBasicMaterial({
      color: 0xf2c98a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  innerRing.rotation.x = -Math.PI / 2;
  group.add(innerRing);

  const centerDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.055, 24),
    new THREE.MeshBasicMaterial({
      color: 0xf2c98a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    })
  );
  centerDot.rotation.x = -Math.PI / 2;
  group.add(centerDot);

  // Subtle 4-axis crosshair ticks
  const tickGeo = new THREE.PlaneGeometry(0.03, 0.22);
  const tickMat = new THREE.MeshBasicMaterial({
    color: 0xf2c98a,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const offsets: [number, number, number][] = [
    [0, 1.04, 0],
    [0, -1.04, 0],
    [1.04, 0, Math.PI / 2],
    [-1.04, 0, Math.PI / 2],
  ];
  offsets.forEach(([x, z, rot]) => {
    const tick = new THREE.Mesh(tickGeo, tickMat);
    tick.rotation.x = -Math.PI / 2;
    tick.rotation.z = rot;
    tick.position.set(x, 0.001, z);
    group.add(tick);
  });

  group.position.y = 0.005;
  return group;
}

function disposeThreeObject(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((node) => {
    if (node instanceof THREE.Mesh || node instanceof THREE.Line || node instanceof THREE.Points) {
      if (node.geometry) geometries.add(node.geometry);
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      mats.forEach((mat) => {
        if (!mat) return;
        materials.add(mat);
        const record = mat as unknown as Record<string, unknown>;
        Object.values(record).forEach((val) => {
          if (val instanceof THREE.Texture) {
            textures.add(val);
          }
        });
      });
    }
  });

  textures.forEach((tex) => tex.dispose());
  materials.forEach((mat) => mat.dispose());
  geometries.forEach((geo) => geo.dispose());
}

function drawSimulatedBackdropToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  mode: Exclude<BackdropMode, 'camera'>
): void {
  const horizonY = height * 0.56;

  // Sky / upper wall gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  if (mode === 'driveway') {
    skyGrad.addColorStop(0, '#1C222B');
    skyGrad.addColorStop(0.55, '#2C333F');
    skyGrad.addColorStop(1, '#4A463F');
  } else if (mode === 'courtyard') {
    skyGrad.addColorStop(0, '#2B3A4A');
    skyGrad.addColorStop(0.6, '#5A6772');
    skyGrad.addColorStop(1, '#9E978B');
  } else {
    skyGrad.addColorStop(0, '#090B0E');
    skyGrad.addColorStop(0.6, '#13171E');
    skyGrad.addColorStop(1, '#1F232B');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, horizonY);

  // Ground plane gradient
  const floorGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  if (mode === 'driveway') {
    floorGrad.addColorStop(0, '#30343B');
    floorGrad.addColorStop(0.45, '#23272E');
    floorGrad.addColorStop(1, '#14171C');
  } else if (mode === 'courtyard') {
    floorGrad.addColorStop(0, '#8A8377');
    floorGrad.addColorStop(0.45, '#686259');
    floorGrad.addColorStop(1, '#3D3934');
  } else {
    floorGrad.addColorStop(0, '#1B1F26');
    floorGrad.addColorStop(0.5, '#12151B');
    floorGrad.addColorStop(1, '#090B0E');
  }
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, horizonY, width, height - horizonY);

  // Subtle architectural perspective grid on the floor
  ctx.save();
  ctx.strokeStyle =
    mode === 'courtyard'
      ? 'rgba(255, 248, 234, 0.14)'
      : mode === 'driveway'
        ? 'rgba(214, 158, 86, 0.12)'
        : 'rgba(214, 158, 86, 0.16)';
  ctx.lineWidth = 1;

  const vpX = width / 2;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(vpX + i * (width * 0.04), horizonY);
    ctx.lineTo(vpX + i * (width * 0.24), height);
    ctx.stroke();
  }
  for (let r = 1; r <= 7; r++) {
    const t = Math.pow(r / 7, 1.9);
    const y = horizonY + t * (height - horizonY);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Soft warm radial spotlight pool near center floor
  const spotGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.67,
    width * 0.02,
    width * 0.5,
    height * 0.67,
    width * 0.36
  );
  spotGrad.addColorStop(0, 'rgba(214, 158, 86, 0.18)');
  spotGrad.addColorStop(1, 'rgba(214, 158, 86, 0)');
  ctx.fillStyle = spotGrad;
  ctx.fillRect(0, horizonY, width, height - horizonY);
  ctx.restore();
}

export function CatalogArViewerModal({
  item,
  onClose,
  onInspectSpecs,
  onInquireItem,
}: CatalogArViewerModalProps) {
  const { language, t } = useLanguage();
  const { currency } = useCurrency();
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const prefersReducedMotion = useReducedMotion();

  const defaultFallbackBackdrop: Exclude<BackdropMode, 'camera'> =
    item?.division === 'real-estate' ? 'courtyard' : 'driveway';

  const [backdropMode, setBackdropMode] = useState<BackdropMode>('camera');
  const [cameraState, setCameraState] = useState<CameraState>('idle');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('rotate');
  const [isPlaced, setIsPlaced] = useState(true);
  const [scale, setScale] = useState(0.9);
  const [rotationDeg, setRotationDeg] = useState(32);
  const [autoSpin, setAutoSpin] = useState(false);
  const [brightness, setBrightness] = useState(1.1);
  const [carFinish, setCarFinish] = useState<CarFinishId>('obsidian');
  const [estateLighting, setEstateLighting] = useState<EstateLightingMode>('daylight');
  const [controlsExpanded, setControlsExpanded] = useState(false);
  const [showQrPopover, setShowQrPopover] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [snapshotNotice, setSnapshotNotice] = useState<string | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [webxrSupported, setWebxrSupported] = useState(false);
  const [webxrActive, setWebxrActive] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Mutable Three.js scene references shared with RAF loop (zero React re-renders per frame)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const anchorGroupRef = useRef<THREE.Group | null>(null);
  const modelRootRef = useRef<THREE.Group | null>(null);
  const reticleRef = useRef<THREE.Group | null>(null);
  const paintMaterialsRef = useRef<THREE.MeshPhysicalMaterial[]>([]);
  const windowMaterialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const lightsRef = useRef<{
    key: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
    hemi: THREE.HemisphereLight;
  } | null>(null);
  const baseScaleRef = useRef(1);
  const xrSessionRef = useRef<XRSession | null>(null);
  const dropBounceRef = useRef(0);

  // Live synced refs for animation loop & pointer gestures
  const scaleRef = useRef(scale);
  const rotationRadRef = useRef(THREE.MathUtils.degToRad(rotationDeg));
  const autoSpinRef = useRef(autoSpin);
  const brightnessRef = useRef(brightness);
  const interactionModeRef = useRef(interactionMode);
  const isPlacedRef = useRef(isPlaced);
  const anchorPosRef = useRef(new THREE.Vector3(0, 0, 0));
  const reticlePosRef = useRef(new THREE.Vector3(0, 0, 0));
  const reducedMotionRef = useRef(Boolean(prefersReducedMotion));

  // Active pointers for smooth drag & two-finger pinch-to-scale
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const lastPinchDistRef = useRef<number | null>(null);
  const lastDragPosRef = useRef<{ x: number; y: number } | null>(null);
  const raycasterRef = useRef(new THREE.Raycaster());
  const groundPlaneRef = useRef(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0));
  const hitPointRef = useRef(new THREE.Vector3());
  const ndcRef = useRef(new THREE.Vector2());

  useEffect(() => {
    scaleRef.current = scale;
  }, [scale]);

  useEffect(() => {
    rotationRadRef.current = THREE.MathUtils.degToRad(rotationDeg);
  }, [rotationDeg]);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    brightnessRef.current = brightness;
    if (rendererRef.current) {
      rendererRef.current.toneMappingExposure = brightness;
    }
  }, [brightness]);

  useEffect(() => {
    interactionModeRef.current = interactionMode;
  }, [interactionMode]);

  useEffect(() => {
    isPlacedRef.current = isPlaced;
  }, [isPlaced]);

  useEffect(() => {
    reducedMotionRef.current = Boolean(prefersReducedMotion);
  }, [prefersReducedMotion]);

  const copy = useMemo(() => {
    if (language === 'hi') {
      return {
        arBadge: 'ऑगमेंटेड रियलिटी',
        liveCamera: 'लाइव कैमरा',
        retryCamera: 'कैमरा चालू करें',
        cameraLoading: 'कैमरा शुरू हो रहा है...',
        cameraFallbackHint: 'कैमरा अनुपलब्ध — वर्चुअल स्पेस में प्रीव्यू चालू है',
        switchCamera: 'कैमरा बदलें',
        webxrLaunch: 'नेटिव WebXR',
        webxrExit: 'WebXR बंद करें',
        snapshot: 'फ़ोटो सहेजें',
        snapshotSaved: 'AR स्नैपशॉट PNG डाउनलोड हो गया',
        sendToPhone: 'फ़ोन पर देखें',
        qrTitle: 'मोबाइल कैमरे में खोलें',
        qrHint: 'अपने फ़ोन कैमरे से स्कैन करें और इस मॉडल को सीधे अपने स्थान पर रखें।',
        copyLink: 'AR लिंक कॉपी करें',
        copied: 'लिंक कॉपी हो गया',
        rotate: 'घुमाएँ',
        move: 'खिसकाएँ',
        place: 'स्थान चुनें',
        tapToPlacePrompt: 'मॉडल रखने के लिए सतह पर टैप या क्लिक करें',
        dragHint: 'घुमाने के लिए ड्रैग करें · स्केल के लिए पिंच या स्क्रॉल करें',
        moveHint: 'मॉडल को फ़्लोर पर खिसकाने के लिए ड्रैग करें',
        tabletop: 'टेबलटॉप',
        room: 'स्टैंडर्ड',
        full: 'फुल व्यू',
        reset: 'रीसेट',
        fineControls: 'कंट्रोल',
        scaleLabel: 'आकार (स्केल)',
        rotationLabel: 'रोटेशन कोण',
        ambientLabel: 'रोशनी मिलान',
        backdropLabel: 'पृष्ठभूमि मोड',
        driveway: 'ड्राइववे',
        courtyard: 'आंगन',
        studio: 'स्टूडियो',
        daylight: 'दिन',
        twilight: 'शाम',
        finishLabel: 'पेंट फ़िनिश',
        specs: 'विवरण',
        inquire: 'कोटेशन माँगें',
        close: 'AR व्यूअर बंद करें',
        autoTurn: 'ऑटो-टर्न',
        webglUnavailable: 'इस ब्राउज़र में 3D WebGL उपलब्ध नहीं है।',
        finishNames: {
          obsidian: 'ओब्सीडियन ब्लैक',
          pearl: 'पर्ल व्हाइट',
          champagne: 'शैम्पेन गोल्ड',
          graphite: 'ग्रेफ़ाइट ग्रे',
        },
      };
    }
    if (language === 'ar') {
      return {
        arBadge: 'الواقع المعزز AR',
        liveCamera: 'الكاميرا المباشرة',
        retryCamera: 'تفعيل الكاميرا',
        cameraLoading: 'جارٍ تشغيل الكاميرا...',
        cameraFallbackHint: 'الكاميرا غير متاحة — تم التبديل إلى بيئة المعاينة',
        switchCamera: 'تبديل الكاميرا',
        webxrLaunch: 'WebXR أصلي',
        webxrExit: 'إنهاء WebXR',
        snapshot: 'التقاط صورة',
        snapshotSaved: 'تم حفظ لقطة AR بصيغة PNG',
        sendToPhone: 'عرض على الهاتف',
        qrTitle: 'افتح على كاميرا الهاتف',
        qrHint: 'امسح الرمز بهاتفك لمعاينة هذا العنصر في مساحتك الفعلية.',
        copyLink: 'نسخ رابط AR',
        copied: 'تم النسخ',
        rotate: 'تدوير',
        move: 'تحريك',
        place: 'تثبيت',
        tapToPlacePrompt: 'انقر على السطح لتثبيت المجسم في المكان المطلوب',
        dragHint: 'اسحب للتدوير · كبّر بالإصبعين أو عجلة الفأرة',
        moveHint: 'اسحب لتحريك المجسم على مستوى الأرضية',
        tabletop: 'طاولة',
        room: 'قياسي',
        full: 'حجم كامل',
        reset: 'إعادة ضبط',
        fineControls: 'التحكم',
        scaleLabel: 'المقياس',
        rotationLabel: 'زاوية الدوران',
        ambientLabel: 'مطابقة الإضاءة',
        backdropLabel: 'الخلفية',
        driveway: 'ممر سيارات',
        courtyard: 'فناء معماري',
        studio: 'استوديو',
        daylight: 'نهاري',
        twilight: 'مسائي',
        finishLabel: 'لون الطلاء',
        specs: 'المواصفات',
        inquire: 'طلب عرض سعر',
        close: 'إغلاق الواقع المعزز',
        autoTurn: 'دوران تلقائي',
        webglUnavailable: 'ميزة WebGL ثلاثية الأبعاد غير متوفرة في هذا المتصفح.',
        finishNames: {
          obsidian: 'أسود أوبسيديان',
          pearl: 'أبيض لؤلؤي',
          champagne: 'ذهبي شامبين',
          graphite: 'رمادي غرافيت',
        },
      };
    }
    return {
      arBadge: 'Augmented Reality',
      liveCamera: 'Live Camera',
      retryCamera: 'Enable Camera',
      cameraLoading: 'Initializing camera...',
      cameraFallbackHint: 'Camera unavailable — interactive space preview active',
      switchCamera: 'Flip Camera',
      webxrLaunch: 'Native WebXR',
      webxrExit: 'Exit WebXR',
      snapshot: 'Snapshot',
      snapshotSaved: 'AR snapshot PNG downloaded',
      sendToPhone: 'Phone AR',
      qrTitle: 'Open on Mobile Camera',
      qrHint: 'Scan with your smartphone camera to place this asset in your physical space.',
      copyLink: 'Copy AR Link',
      copied: 'Copied',
      rotate: 'Rotate',
      move: 'Move',
      place: 'Tap to Place',
      tapToPlacePrompt: 'Tap or click on the surface to anchor the model',
      dragHint: 'Drag to rotate · Pinch or scroll to resize',
      moveHint: 'Drag across the ground plane to reposition',
      tabletop: 'Tabletop',
      room: 'Standard',
      full: 'Full Scale',
      reset: 'Reset',
      fineControls: 'Tune',
      scaleLabel: 'Scale',
      rotationLabel: 'Rotation',
      ambientLabel: 'Light Match',
      backdropLabel: 'Environment',
      driveway: 'Driveway',
      courtyard: 'Courtyard',
      studio: 'Studio',
      daylight: 'Daylight',
      twilight: 'Twilight',
      finishLabel: 'Exterior Finish',
      specs: 'Specs',
      inquire: 'Request Quote',
      close: 'Close AR viewer',
      autoTurn: 'Auto-turn',
      webglUnavailable: 'WebGL 3D rendering is unavailable on this browser.',
      finishNames: {
        obsidian: 'Obsidian Black',
        pearl: 'Pearl White',
        champagne: 'Champagne Gold',
        graphite: 'Graphite Grey',
      },
    };
  }, [language]);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCameraStream = useCallback(
    async (requestedFacing: 'environment' | 'user', fallback: Exclude<BackdropMode, 'camera'>) => {
      stopCameraStream();
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        setCameraState('unsupported');
        setBackdropMode(fallback);
        return;
      }

      setCameraState('requesting');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: requestedFacing },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {
            // Autoplay muted playsInline usually resolves immediately
          });
        }
        setCameraState('live');
        setBackdropMode('camera');
      } catch {
        setCameraState('denied');
        setBackdropMode(fallback);
      }
    },
    [stopCameraStream]
  );

  // Reset modal state & attempt camera when a new item opens
  useEffect(() => {
    if (!item) {
      stopCameraStream();
      return;
    }

    const fallback: Exclude<BackdropMode, 'camera'> =
      item.division === 'real-estate' ? 'courtyard' : 'driveway';

    setCarFinish(getDefaultCarFinish(item));
    setEstateLighting('daylight');
    setScale(0.9);
    setRotationDeg(item.division === 'premium-cars' ? 32 : 38);
    setAutoSpin(false);
    setBrightness(1.1);
    setInteractionMode('rotate');
    setIsPlaced(true);
    setControlsExpanded(false);
    setShowQrPopover(false);
    setHasInteracted(false);
    setWebglError(false);
    setSnapshotNotice(null);
    anchorPosRef.current.set(0, 0, 0);
    reticlePosRef.current.set(0, 0, 0);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Check WebXR immersive-ar availability
    const xr = (navigator as unknown as { xr?: XRSystemLike }).xr;
    if (xr && typeof xr.isSessionSupported === 'function') {
      xr.isSessionSupported('immersive-ar')
        .then((supported) => setWebxrSupported(Boolean(supported)))
        .catch(() => setWebxrSupported(false));
    } else {
      setWebxrSupported(false);
    }

    // Attempt live rear camera passthrough immediately on modal launch
    void startCameraStream('environment', fallback);
    setFacingMode('environment');

    return () => {
      document.body.style.overflow = prevOverflow;
      stopCameraStream();
      if (xrSessionRef.current) {
        xrSessionRef.current.end().catch(() => {});
        xrSessionRef.current = null;
        setWebxrActive(false);
      }
    };
  }, [item, startCameraStream, stopCameraStream]);

  // Attach live stream to video element if mode flips back to camera
  useEffect(() => {
    if (backdropMode === 'camera' && streamRef.current && videoRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.play().catch(() => {});
      }
    }
  }, [backdropMode]);

  // Keyboard Escape handler
  useEffect(() => {
    if (!item) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showQrPopover) {
          setShowQrPopover(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, showQrPopover, onClose]);

  // Generate QR code URL for mobile handoff
  const arDeepLinkUrl = useMemo(() => {
    if (!item || typeof window === 'undefined') return '';
    const url = new URL(window.location.href);
    url.searchParams.set('ar', item.id);
    return url.toString();
  }, [item]);

  useEffect(() => {
    if (!showQrPopover || !arDeepLinkUrl) return;
    let active = true;
    QRCode.toDataURL(arDeepLinkUrl, {
      width: 240,
      margin: 1,
      color: {
        dark: '#121417',
        light: '#FFFFFF',
      },
    })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [showQrPopover, arDeepLinkUrl]);

  // Update car paint finish live without rebuilding scene
  useEffect(() => {
    const swatch = CAR_FINISH_SWATCHES.find((s) => s.id === carFinish);
    if (!swatch) return;
    paintMaterialsRef.current.forEach((mat) => {
      mat.color.setHex(swatch.hex);
      mat.roughness = carFinish === 'pearl' ? 0.16 : 0.2;
      mat.metalness = carFinish === 'pearl' ? 0.42 : 0.8;
      mat.needsUpdate = true;
    });
  }, [carFinish]);

  // Update real estate daylight/twilight lighting live
  useEffect(() => {
    const lights = lightsRef.current;
    if (!lights || !item || item.division !== 'real-estate') return;
    if (estateLighting === 'twilight') {
      lights.key.color.setHex(0xffb878);
      lights.key.intensity = 1.45;
      lights.rim.color.setHex(0x7ca7e8);
      lights.rim.intensity = 1.25;
      lights.hemi.color.setHex(0x6d87b8);
      lights.hemi.groundColor.setHex(0x2a241f);
      lights.hemi.intensity = 0.72;
      windowMaterialsRef.current.forEach((mat) => {
        mat.emissiveIntensity = 1.55;
      });
    } else {
      lights.key.color.setHex(0xfff5e4);
      lights.key.intensity = 2.4;
      lights.rim.color.setHex(0xcfe0ff);
      lights.rim.intensity = 0.9;
      lights.hemi.color.setHex(0xffffff);
      lights.hemi.groundColor.setHex(0x4a453c);
      lights.hemi.intensity = 1.05;
      windowMaterialsRef.current.forEach((mat) => {
        mat.emissiveIntensity = 0.35;
      });
    }
  }, [estateLighting, item]);

  // Initialize transparent Three.js AR scene
  useEffect(() => {
    if (!item || !canvasHostRef.current) return;
    const host = canvasHostRef.current;
    const isSoftware = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isSoftware,
        preserveDrawingBuffer: true,
        powerPreference: isSoftware ? 'default' : 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = Math.max(host.clientWidth, window.innerWidth, 320);
    const height = Math.max(host.clientHeight, window.innerHeight, 320);
    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = brightnessRef.current;
    renderer.setClearColor(0x000000, 0);
    renderer.xr.enabled = true;

    renderer.domElement.className = 'block w-full h-full touch-none select-none';
    host.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();

    // Camera pitched slightly downward to match holding a phone looking at a driveway/tabletop
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.08, 80);
    camera.position.set(0, 2.25, 6.2);
    camera.lookAt(0, 0.48, 0);
    cameraRef.current = camera;

    // RoomEnvironment PBR reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Studio/outdoor balanced lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0x4a453c, 1.05);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff5e4, 2.4);
    key.position.set(5.5, 9.5, 6.5);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xcfe0ff, 0.9);
    rim.position.set(-6, 4.5, -5.5);
    scene.add(rim);

    lightsRef.current = { key, rim, hemi };

    // Anchor group holds grounded model + soft contact shadow
    const anchorGroup = new THREE.Group();
    scene.add(anchorGroup);
    anchorGroupRef.current = anchorGroup;

    const modelRoot = new THREE.Group();
    anchorGroup.add(modelRoot);
    modelRootRef.current = modelRoot;

    const maxAniso = isSoftware ? 1 : Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const initialFinishId = getDefaultCarFinish(item);
    const initialFinishHex =
      CAR_FINISH_SWATCHES.find((s) => s.id === initialFinishId)?.hex ?? 0x16191f;

    paintMaterialsRef.current = [];
    windowMaterialsRef.current = [];

    let builtGroup: THREE.Group;
    if (item.division === 'premium-cars') {
      const built = buildVehicleModel(item, initialFinishHex);
      builtGroup = built.group;
      paintMaterialsRef.current = built.paintMaterials;
    } else {
      const built = buildRealEstateModel(item, maxAniso);
      builtGroup = built.group;
      windowMaterialsRef.current = built.windowMaterials;
    }

    // Normalize bounding box so every archetype fits elegantly on frame and sits flush on y = 0
    builtGroup.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(builtGroup);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const desiredSpan = item.division === 'premium-cars' ? 3.55 : 3.35;
    const normScale = desiredSpan / maxDim;
    baseScaleRef.current = normScale;

    builtGroup.position.set(-center.x, -box.min.y, -center.z);
    modelRoot.add(builtGroup);
    modelRoot.scale.setScalar(normScale);

    // Soft grounded contact shadow underneath the asset
    const shadowTex = createContactShadowTexture();
    const shadowW = Math.max(size.x * normScale * 1.38, 1.8);
    const shadowD = Math.max(size.z * normScale * 1.48, 1.8);
    const shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(shadowW, shadowD),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
      })
    );
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.002;
    anchorGroup.add(shadowMesh);

    // Subtle grounded gold footprint halo under the placed asset
    const footprintRadius = Math.max(shadowW, shadowD) * 0.44;
    const haloRing = new THREE.Mesh(
      new THREE.RingGeometry(footprintRadius * 0.96, footprintRadius, 72),
      new THREE.MeshBasicMaterial({
        color: 0xd69e56,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      })
    );
    haloRing.rotation.x = -Math.PI / 2;
    haloRing.position.y = 0.003;
    anchorGroup.add(haloRing);

    // AR surface placement reticle
    const reticle = createReticleGroup();
    reticle.visible = false;
    scene.add(reticle);
    reticleRef.current = reticle;

    // WebGL context loss guard
    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    const handleContextRestored = () => {
      renderer.toneMappingExposure = brightnessRef.current;
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // ResizeObserver for responsive mobile orientation changes
    const handleResize = () => {
      const nextW = Math.max(host.clientWidth, 1);
      const nextH = Math.max(host.clientHeight, 1);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(host);

    // Animation loop (supports both standard RAF and WebXR setAnimationLoop)
    let lastTime = performance.now();
    let lastFramePaint = 0;
    const minFrameMs = isSoftware ? 66 : 0; // Cap software WebGL around 15fps
    let disposed = false;

    const renderFrame = (now: number) => {
      if (disposed || document.hidden) return;
      if (minFrameMs > 0 && now - lastFramePaint < minFrameMs) return;
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      lastFramePaint = now;

      if (autoSpinRef.current && !reducedMotionRef.current && isPlacedRef.current) {
        rotationRadRef.current = (rotationRadRef.current + dt * 0.42) % (Math.PI * 2);
      }

      // Smoothly interpolate anchor transform
      anchorGroup.visible = isPlacedRef.current;
      const lerpAlpha = reducedMotionRef.current ? 1 : Math.min(1, dt * 11);
      anchorGroup.position.lerp(anchorPosRef.current, lerpAlpha);

      // Gentle landing settle when user drops model onto surface
      if (dropBounceRef.current > 0.001 && !reducedMotionRef.current) {
        dropBounceRef.current *= Math.pow(0.06, dt);
        modelRoot.position.y = dropBounceRef.current * 0.28;
      } else {
        dropBounceRef.current = 0;
        modelRoot.position.y = 0;
      }

      const targetS = scaleRef.current;
      anchorGroup.scale.setScalar(
        THREE.MathUtils.lerp(anchorGroup.scale.x, targetS, lerpAlpha)
      );
      anchorGroup.rotation.y = rotationRadRef.current;

      // Reticle visibility when in Tap-to-Place or Move mode
      const showReticle = interactionModeRef.current === 'place' || !isPlacedRef.current;
      reticle.visible = showReticle;
      if (showReticle) {
        reticle.position.lerp(reticlePosRef.current, lerpAlpha);
        const pulse = reducedMotionRef.current ? 1 : 1 + Math.sin(now * 0.004) * 0.04;
        reticle.scale.setScalar(Math.max(0.55, scaleRef.current * 1.1) * pulse);
      }

      // Subtle halo prominence during move mode
      const haloMat = haloRing.material as THREE.MeshBasicMaterial;
      haloMat.opacity = interactionModeRef.current === 'move' ? 0.65 : 0.22;

      renderer.render(scene, camera);
    };

    renderer.setAnimationLoop(renderFrame);

    return () => {
      disposed = true;
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      disposeThreeObject(scene);
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      rendererRef.current = null;
      cameraRef.current = null;
      anchorGroupRef.current = null;
      modelRootRef.current = null;
      reticleRef.current = null;
      lightsRef.current = null;
      paintMaterialsRef.current = [];
      windowMaterialsRef.current = [];
    };
  }, [item]);

  // Project client pointer coordinates onto the y = 0 AR ground plane
  const projectToGround = useCallback((clientX: number, clientY: number): THREE.Vector3 | null => {
    const host = canvasHostRef.current;
    const camera = cameraRef.current;
    if (!host || !camera) return null;
    const rect = host.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    ndcRef.current.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    raycasterRef.current.setFromCamera(ndcRef.current, camera);
    const hit = raycasterRef.current.ray.intersectPlane(groundPlaneRef.current, hitPointRef.current);
    if (!hit) return null;
    return new THREE.Vector3(
      THREE.MathUtils.clamp(hit.x, -4.5, 4.5),
      0,
      THREE.MathUtils.clamp(hit.z, -5.5, 2.8)
    );
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 2) return;
    setHasInteracted(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      lastPinchDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      lastDragPosRef.current = null;
      return;
    }

    lastDragPosRef.current = { x: e.clientX, y: e.clientY };

    if (interactionMode === 'place') {
      const pt = projectToGround(e.clientX, e.clientY);
      if (pt) {
        reticlePosRef.current.copy(pt);
        anchorPosRef.current.copy(pt);
        dropBounceRef.current = 1;
        setIsPlaced(true);
        setInteractionMode('rotate');
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    // Hover reticle preview in Tap-to-Place mode
    if (interactionMode === 'place' && activePointersRef.current.size === 0) {
      const pt = projectToGround(e.clientX, e.clientY);
      if (pt) reticlePosRef.current.copy(pt);
      return;
    }

    if (!activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two-finger pinch-to-scale
    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (lastPinchDistRef.current !== null && lastPinchDistRef.current > 0) {
        const factor = dist / lastPinchDistRef.current;
        setScale((prev) => Number(THREE.MathUtils.clamp(prev * factor, 0.28, 1.6).toFixed(2)));
      }
      lastPinchDistRef.current = dist;
      return;
    }

    if (!lastDragPosRef.current) {
      lastDragPosRef.current = { x: e.clientX, y: e.clientY };
      return;
    }

    const dx = e.clientX - lastDragPosRef.current.x;
    lastDragPosRef.current = { x: e.clientX, y: e.clientY };

    if (interactionMode === 'move' || e.shiftKey) {
      const pt = projectToGround(e.clientX, e.clientY);
      if (pt) {
        anchorPosRef.current.copy(pt);
        reticlePosRef.current.copy(pt);
      }
    } else if (interactionMode === 'rotate') {
      if (autoSpin) setAutoSpin(false);
      setRotationDeg((prev) => {
        const next = (prev + dx * 0.55) % 360;
        return Math.round(next < 0 ? next + 360 : next);
      });
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      lastPinchDistRef.current = null;
    }
    if (activePointersRef.current.size === 1) {
      const remaining = Array.from(activePointersRef.current.values())[0];
      lastDragPosRef.current = { x: remaining.x, y: remaining.y };
    } else {
      lastDragPosRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    setHasInteracted(true);
    const delta = -e.deltaY * 0.0011;
    setScale((prev) => Number(THREE.MathUtils.clamp(prev + delta, 0.28, 1.6).toFixed(2)));
  };

  const handleSwitchCamera = () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    void startCameraStream(nextFacing, defaultFallbackBackdrop);
  };

  const handleResetPlacement = () => {
    anchorPosRef.current.set(0, 0, 0);
    reticlePosRef.current.set(0, 0, 0);
    dropBounceRef.current = 0.6;
    setIsPlaced(true);
    setScale(0.9);
    setRotationDeg(item?.division === 'premium-cars' ? 32 : 38);
    setBrightness(1.1);
    setInteractionMode('rotate');
    setAutoSpin(false);
  };

  const handleToggleWebXR = async () => {
    const renderer = rendererRef.current;
    const xr = (navigator as unknown as { xr?: XRSystemLike }).xr;
    if (!renderer || !xr) return;

    if (xrSessionRef.current) {
      await xrSessionRef.current.end().catch(() => {});
      xrSessionRef.current = null;
      setWebxrActive(false);
      return;
    }

    try {
      const session = await xr.requestSession('immersive-ar', {
        optionalFeatures: ['hit-test', 'local-floor', 'dom-overlay'],
        domOverlay: stageRef.current ? { root: stageRef.current } : undefined,
      });
      xrSessionRef.current = session;
      setWebxrActive(true);
      session.addEventListener('end', () => {
        xrSessionRef.current = null;
        setWebxrActive(false);
      });
      await renderer.xr.setSession(session);
    } catch {
      setWebxrActive(false);
    }
  };

  const handleCaptureSnapshot = () => {
    if (!item || !rendererRef.current) return;
    const glCanvas = rendererRef.current.domElement;
    const outW = Math.max(glCanvas.width, 1280);
    const outH = Math.max(glCanvas.height, 720);

    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    // 1. Draw camera feed (object-cover) or simulated environment backdrop
    const video = videoRef.current;
    if (backdropMode === 'camera' && cameraState === 'live' && video && video.videoWidth > 0) {
      const vRatio = video.videoWidth / video.videoHeight;
      const cRatio = outW / outH;
      let sx = 0;
      let sy = 0;
      let sw = video.videoWidth;
      let sh = video.videoHeight;
      if (vRatio > cRatio) {
        sw = video.videoHeight * cRatio;
        sx = (video.videoWidth - sw) / 2;
      } else {
        sh = video.videoWidth / cRatio;
        sy = (video.videoHeight - sh) / 2;
      }
      ctx.save();
      if (facingMode === 'user') {
        ctx.translate(outW, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outW, outH);
      ctx.restore();
    } else {
      const mode: Exclude<BackdropMode, 'camera'> =
        backdropMode === 'camera' ? defaultFallbackBackdrop : backdropMode;
      drawSimulatedBackdropToCanvas(ctx, outW, outH, mode);
    }

    // 2. Composite transparent WebGL layer
    ctx.drawImage(glCanvas, 0, 0, outW, outH);

    // 3. Discreet executive reference stamp
    const pad = Math.round(outW * 0.025);
    const stampH = Math.max(46, Math.round(outH * 0.068));
    ctx.fillStyle = 'rgba(11, 13, 16, 0.72)';
    ctx.fillRect(pad, outH - stampH - pad, Math.min(outW - pad * 2, 560), stampH);
    ctx.strokeStyle = 'rgba(214, 158, 86, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad, outH - stampH - pad, Math.min(outW - pad * 2, 560), stampH);

    ctx.fillStyle = '#F2C98A';
    ctx.font = `600 ${Math.max(11, Math.round(stampH * 0.24))}px sans-serif`;
    ctx.fillText(
      `MAHI ENTERPRISES · AR PREVIEW · ${item.referenceCode}`,
      pad + 14,
      outH - stampH - pad + Math.round(stampH * 0.42)
    );
    ctx.fillStyle = '#F7F7F4';
    ctx.font = `600 ${Math.max(13, Math.round(stampH * 0.3))}px sans-serif`;
    ctx.fillText(
      `${item.title} (${getPhysicalFootprintLabel(item, scale, language)})`,
      pad + 14,
      outH - stampH - pad + Math.round(stampH * 0.78)
    );

    const dataUrl = out.toDataURL('image/png');
    const slug = item.id.replace(/[^a-z0-9-]+/gi, '-').toLowerCase();
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `mahi-ar-${slug}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setSnapshotNotice(copy.snapshotSaved);
    window.setTimeout(() => setSnapshotNotice(null), 2600);
  };

  const handleCopyArLink = () => {
    if (!arDeepLinkUrl) return;
    navigator.clipboard?.writeText(arDeepLinkUrl).catch(() => {});
    setLinkCopied(true);
    window.setTimeout(() => setLinkCopied(false), 2000);
  };

  if (!item || typeof document === 'undefined') return null;

  const isCar = item.division === 'premium-cars';
  const footprintLabel = getPhysicalFootprintLabel(item, scale, language);

  const simulatedBgClass =
    backdropMode === 'courtyard'
      ? 'bg-[linear-gradient(180deg,#2B3A4A_0%,#5A6772_38%,#9E978B_56%,#7F786D_56.2%,#5B564E_78%,#36322D_100%)]'
      : backdropMode === 'driveway'
        ? 'bg-[linear-gradient(180deg,#181E27_0%,#2A313D_36%,#4A453D_56%,#2E3239_56.2%,#1F2329_78%,#111419_100%)]'
        : 'bg-[linear-gradient(180deg,#080A0D_0%,#12161D_40%,#1E222A_56%,#191D24_56.2%,#101318_80%,#080A0D_100%)]';

  return createPortal(
    <div
      ref={stageRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${copy.arBadge} — ${item.title}`}
      dir={dir}
      className="dark-keep-bg dark-keep-text fixed inset-0 z-[90] bg-[#0B0D10] text-[#F7F7F4] overflow-hidden select-none print:hidden"
    >
      {/* Layer 1: Live Camera Video OR Simulated Architectural Space Backdrop */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
          backdropMode === 'camera' && cameraState === 'live' ? 'opacity-100' : 'opacity-0 pointer-events-none'
        } ${facingMode === 'user' ? '-scale-x-100' : ''}`}
      />

      {!(backdropMode === 'camera' && cameraState === 'live') && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${simulatedBgClass} transition-colors duration-300`}
        >
          {/* Architectural perspective floor grid for depth grounding */}
          <div
            className="absolute inset-x-0 bottom-0 h-[44%] overflow-hidden opacity-45"
            style={{ perspective: '420px' }}
          >
            <div
              className="w-[160%] h-[220%] -ms-[30%] origin-top"
              style={{
                transform: 'rotateX(68deg)',
                backgroundImage:
                  backdropMode === 'courtyard'
                    ? 'linear-gradient(to right, rgba(255,248,234,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,248,234,0.22) 1px, transparent 1px)'
                    : 'linear-gradient(to right, rgba(214,158,86,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(214,158,86,0.2) 1px, transparent 1px)',
                backgroundSize: '64px 64px',
              }}
            />
          </div>
          {/* Soft floor highlight pool */}
          <div
            className="absolute inset-x-0 bottom-[10%] h-[34%] pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse 46% 58% at 50% 52%, rgba(214, 158, 86, 0.16) 0%, rgba(214, 158, 86, 0) 72%)',
            }}
          />
        </div>
      )}

      {/* Subtle top & bottom gradient scrims for guaranteed HUD legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#090B0E]/75 via-[#090B0E]/30 to-transparent z-[1]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#090B0E]/80 via-[#090B0E]/25 to-transparent z-[1]"
      />

      {/* Discreet corner viewfinder registration marks when live camera or placement mode is active */}
      {(backdropMode === 'camera' || interactionMode === 'place') && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-5 sm:inset-7 z-[1]"
        >
          <span className="absolute top-14 start-0 w-5 h-5 border-t-2 border-s-2 border-[#D69E56]/55" />
          <span className="absolute top-14 end-0 w-5 h-5 border-t-2 border-e-2 border-[#D69E56]/55" />
          <span className="absolute bottom-24 start-0 w-5 h-5 border-b-2 border-s-2 border-[#D69E56]/55" />
          <span className="absolute bottom-24 end-0 w-5 h-5 border-b-2 border-e-2 border-[#D69E56]/55" />
        </div>
      )}

      {/* Layer 2: Interactive Transparent Three.js WebGL Viewport */}
      <div
        ref={canvasHostRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        onWheel={handleWheel}
        className={`absolute inset-0 z-[2] touch-none ${
          interactionMode === 'place'
            ? 'cursor-crosshair'
            : interactionMode === 'move'
              ? 'cursor-grab active:cursor-grabbing'
              : 'cursor-ew-resize'
        }`}
      />

      {webglError && (
        <div className="absolute inset-0 z-[5] flex items-center justify-center p-6">
          <div className="max-w-sm rounded-xl bg-[#121417]/92 border border-white/15 p-6 text-center space-y-3">
            <Scan className="w-8 h-8 text-[#D69E56] mx-auto" aria-hidden="true" />
            <p className="text-sm text-[#E5E7EB]">{copy.webglUnavailable}</p>
          </div>
        </div>
      )}

      {/* Layer 3: Top Floating AR Header Bar */}
      <header className="absolute inset-x-0 top-0 z-[10] px-3 sm:px-5 pt-3 sm:pt-4 flex items-start justify-between gap-3 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2.5 min-w-0 bg-[#121417]/78 backdrop-blur-md border border-white/15 rounded-xl px-3 py-2 max-w-[65vw] sm:max-w-md shadow-lg">
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#D6DCE5] hover:text-white hover:bg-white/12 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
          >
            <X className="w-4.5 h-4.5" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.09em] text-[#F2C98A] font-semibold truncate">
              <Scan className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>{copy.arBadge}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#C8CFD9]">{item.referenceCode}</span>
            </div>
            <h2 className="text-xs sm:text-sm font-semibold text-[#F7F7F4] truncate leading-tight">
              {item.title}
            </h2>
            {item.estimateRangeInr && (
              <div
                dir="ltr"
                className="text-[10px] font-mono tabular-nums text-[#F2C98A] truncate mt-0.5"
              >
                {formatEstimateRange(item.estimateRangeInr, currency)}
                <span className="font-sans text-[#C8CFD9] ms-1">
                  · {t.currency.units[item.estimateRangeInr.unitKey]}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right utility actions */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          {backdropMode === 'camera' && cameraState === 'live' ? (
            <button
              type="button"
              onClick={handleSwitchCamera}
              title={copy.switchCamera}
              aria-label={copy.switchCamera}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-10 text-xs font-semibold text-[#F7F7F4] bg-[#121417]/78 hover:bg-[#1E232B]/92 backdrop-blur-md border border-white/15 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
            >
              <SwitchCamera className="w-4 h-4 text-[#F2C98A] shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">{copy.switchCamera}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void startCameraStream(facingMode, defaultFallbackBackdrop)}
              disabled={cameraState === 'requesting'}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-10 text-xs font-semibold text-[#F7F7F4] bg-[#121417]/78 hover:bg-[#1E232B]/92 backdrop-blur-md border border-[#D69E56]/55 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
            >
              <Camera className="w-4 h-4 text-[#F2C98A] shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">
                {cameraState === 'requesting' ? copy.cameraLoading : copy.retryCamera}
              </span>
            </button>
          )}

          {webxrSupported && (
            <button
              type="button"
              onClick={() => void handleToggleWebXR()}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-10 text-xs font-semibold text-[#121417] bg-[#D69E56] hover:bg-[#E5B06B] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">
                {webxrActive ? copy.webxrExit : copy.webxrLaunch}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowQrPopover((prev) => !prev)}
            aria-expanded={showQrPopover}
            title={copy.sendToPhone}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-10 text-xs font-semibold backdrop-blur-md border rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56] ${
              showQrPopover
                ? 'bg-[#D69E56] text-[#121417] border-[#D69E56]'
                : 'bg-[#121417]/78 hover:bg-[#1E232B]/92 text-[#F7F7F4] border-white/15'
            }`}
          >
            <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden lg:inline">{copy.sendToPhone}</span>
          </button>

          <button
            type="button"
            onClick={handleCaptureSnapshot}
            title={copy.snapshot}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-10 text-xs font-semibold text-[#F7F7F4] bg-[#121417]/78 hover:bg-[#1E232B]/92 backdrop-blur-md border border-white/15 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
          >
            <Download className="w-4 h-4 text-[#F2C98A] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{copy.snapshot}</span>
          </button>
        </div>
      </header>

      {/* Quiet contextual guidance line below header */}
      <div className="pointer-events-none absolute inset-x-0 top-[4.25rem] sm:top-[4.65rem] z-[9] flex flex-col items-center gap-1.5 px-4">
        <div className="text-[11px] font-medium text-[#E5E7EB]/92 bg-[#121417]/68 backdrop-blur-sm border border-white/10 rounded-lg px-3 py-1 tabular-nums text-center">
          {interactionMode === 'place'
            ? copy.tapToPlacePrompt
            : interactionMode === 'move'
              ? copy.moveHint
              : !hasInteracted
                ? `${copy.dragHint} · ${footprintLabel}`
                : `${footprintLabel} · ${Math.round(scale * 100)}%`}
        </div>

        {(cameraState === 'denied' || cameraState === 'unsupported') && backdropMode !== 'camera' && !hasInteracted && (
          <div className="text-[11px] text-[#F2C98A] bg-[#121417]/75 backdrop-blur-sm border border-[#D69E56]/35 rounded-lg px-3 py-1 text-center">
            {copy.cameraFallbackHint}
          </div>
        )}

        {snapshotNotice && (
          <div
            role="status"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#121417] bg-[#F2C98A] rounded-lg px-3.5 py-1.5 shadow-lg"
          >
            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{snapshotNotice}</span>
          </div>
        )}
      </div>

      {/* Send to Phone QR Popover */}
      {showQrPopover && (
        <div
          className="absolute top-16 end-3 sm:end-5 z-[20] w-68 rounded-xl bg-[#121417]/95 backdrop-blur-md border border-white/18 p-4 shadow-2xl space-y-3"
          role="dialog"
          aria-label={copy.qrTitle}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-[#F7F7F4] flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-[#F2C98A]" aria-hidden="true" />
                <span>{copy.qrTitle}</span>
              </h3>
              <p className="text-[11px] text-[#B4BCC8] mt-0.5 leading-snug">{copy.qrHint}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowQrPopover(false)}
              aria-label={copy.close}
              className="w-6 h-6 inline-flex items-center justify-center rounded text-[#B4BCC8] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="bg-white rounded-lg p-2.5 flex items-center justify-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`AR QR code for ${item.title}`}
                className="w-40 h-40 object-contain"
              />
            ) : (
              <div className="w-40 h-40 flex items-center justify-center text-xs text-[#525866]">
                <RefreshCw className="w-4 h-4 animate-spin" />
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleCopyArLink}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#F7F7F4] bg-white/10 hover:bg-white/16 border border-white/15 rounded-lg transition-colors cursor-pointer"
          >
            {linkCopied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#5BD68D]" aria-hidden="true" />
                <span>{copy.copied}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#F2C98A]" aria-hidden="true" />
                <span>{copy.copyLink}</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Layer 4: Compact Bottom Collapsible AR Control Dock */}
      <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-[10] px-3 sm:px-5 pb-3 sm:pb-5 flex justify-center">
        <div className="pointer-events-auto w-full max-w-3xl bg-[#121417]/84 backdrop-blur-md border border-white/15 rounded-2xl shadow-2xl overflow-hidden">
          {/* Expandable Fine Tuning Drawer */}
          {controlsExpanded && (
            <div className="px-4 py-3.5 border-b border-white/12 space-y-3.5 bg-[#0E1014]/60">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {/* Scale Slider */}
                <label className="space-y-1.5 block">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#C8CFD9] font-medium">{copy.scaleLabel}</span>
                    <span className="font-mono tabular-nums text-[#F2C98A]">
                      {Math.round(scale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.28}
                    max={1.6}
                    step={0.02}
                    value={scale}
                    onChange={(e) => setScale(Number(e.target.value))}
                    className="w-full accent-[#D69E56] cursor-pointer"
                  />
                </label>

                {/* Rotation Slider */}
                <label className="space-y-1.5 block">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#C8CFD9] font-medium">{copy.rotationLabel}</span>
                    <span className="font-mono tabular-nums text-[#F2C98A]">{rotationDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={359}
                    step={1}
                    value={rotationDeg}
                    onChange={(e) => {
                      if (autoSpin) setAutoSpin(false);
                      setRotationDeg(Number(e.target.value));
                    }}
                    className="w-full accent-[#D69E56] cursor-pointer"
                  />
                </label>

                {/* Ambient Brightness / Exposure Match */}
                <label className="space-y-1.5 block">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#C8CFD9] font-medium">{copy.ambientLabel}</span>
                    <span className="font-mono tabular-nums text-[#F2C98A]">
                      {Math.round(brightness * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.65}
                    max={1.65}
                    step={0.05}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full accent-[#D69E56] cursor-pointer"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t border-white/10">
                {/* Environment / Backdrop Switcher */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[#A8AFB9] me-1">{copy.backdropLabel}:</span>
                  {(
                    [
                      { id: 'camera', label: copy.liveCamera },
                      { id: 'driveway', label: copy.driveway },
                      { id: 'courtyard', label: copy.courtyard },
                      { id: 'studio', label: copy.studio },
                    ] as const
                  ).map((opt) => {
                    const active = backdropMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if (opt.id === 'camera') {
                            if (cameraState === 'live' && streamRef.current) {
                              setBackdropMode('camera');
                            } else {
                              void startCameraStream(facingMode, defaultFallbackBackdrop);
                            }
                          } else {
                            setBackdropMode(opt.id);
                          }
                        }}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#D69E56] text-[#121417] border-[#D69E56]'
                            : 'bg-white/6 text-[#D6DCE5] border-white/12 hover:bg-white/12'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {/* Auto-spin & Secondary Modal Actions */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAutoSpin((prev) => !prev)}
                    aria-pressed={autoSpin}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      autoSpin
                        ? 'bg-[#D69E56]/20 text-[#F2C98A] border-[#D69E56]/60'
                        : 'bg-white/6 text-[#D6DCE5] border-white/12 hover:bg-white/12'
                    }`}
                  >
                    {autoSpin ? (
                      <Pause className="w-3 h-3 shrink-0" aria-hidden="true" />
                    ) : (
                      <Play className="w-3 h-3 shrink-0" aria-hidden="true" />
                    )}
                    <span>{copy.autoTurn}</span>
                  </button>

                  {onInspectSpecs && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = item;
                        onClose();
                        onInspectSpecs(target);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#F7F7F4] bg-white/8 hover:bg-white/15 border border-white/12 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FileText className="w-3 h-3 text-[#F2C98A] shrink-0" aria-hidden="true" />
                      <span>{copy.specs}</span>
                    </button>
                  )}

                  {onInquireItem && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = item;
                        onClose();
                        onInquireItem(target);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#121417] bg-[#D69E56] hover:bg-[#E5B06B] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{copy.inquire}</span>
                      <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Primary Single-Row Compact Control Bar */}
          <div className="px-3 py-2.5 flex items-center justify-between gap-2 overflow-x-auto">
            {/* Gesture Mode Selector: Rotate | Move | Tap to Place */}
            <div
              role="group"
              aria-label="AR interaction mode"
              className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-white/7 border border-white/10 shrink-0"
            >
              <button
                type="button"
                aria-pressed={interactionMode === 'rotate'}
                onClick={() => setInteractionMode('rotate')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  interactionMode === 'rotate'
                    ? 'bg-[#D69E56] text-[#121417]'
                    : 'text-[#D6DCE5] hover:text-white'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.rotate}</span>
              </button>
              <button
                type="button"
                aria-pressed={interactionMode === 'move'}
                onClick={() => setInteractionMode('move')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  interactionMode === 'move'
                    ? 'bg-[#D69E56] text-[#121417]'
                    : 'text-[#D6DCE5] hover:text-white'
                }`}
              >
                <Move className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.move}</span>
              </button>
              <button
                type="button"
                aria-pressed={interactionMode === 'place'}
                onClick={() => setInteractionMode('place')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  interactionMode === 'place'
                    ? 'bg-[#D69E56] text-[#121417]'
                    : 'text-[#D6DCE5] hover:text-white'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{copy.place}</span>
              </button>
            </div>

            {/* Quick Scale Presets */}
            <div className="hidden md:inline-flex items-center gap-1 shrink-0">
              {SCALE_PRESETS.map((preset) => {
                const isActive = Math.abs(scale - preset.value) < 0.08;
                const label =
                  preset.id === 'tabletop'
                    ? copy.tabletop
                    : preset.id === 'room'
                      ? copy.room
                      : copy.full;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setScale(preset.value)}
                    className={`px-2.5 py-1.5 min-h-[34px] text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-white/16 text-[#F2C98A] border-[#D69E56]/60'
                        : 'bg-transparent text-[#C8CFD9] border-white/12 hover:bg-white/10'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Division-Specific Finish Swatches or Lighting Toggle */}
            {isCar ? (
              <div
                className="inline-flex items-center gap-1.5 shrink-0"
                role="group"
                aria-label={copy.finishLabel}
              >
                {CAR_FINISH_SWATCHES.map((swatch) => {
                  const selected = carFinish === swatch.id;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      title={copy.finishNames[swatch.id]}
                      aria-label={copy.finishNames[swatch.id]}
                      aria-pressed={selected}
                      onClick={() => setCarFinish(swatch.id)}
                      className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer shrink-0 ${
                        selected
                          ? 'border-[#F2C98A] scale-110'
                          : 'border-white/30 hover:border-white/70'
                      }`}
                      style={{ backgroundColor: swatch.swatchCss }}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-white/7 border border-white/10 shrink-0">
                <button
                  type="button"
                  aria-pressed={estateLighting === 'daylight'}
                  onClick={() => setEstateLighting('daylight')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    estateLighting === 'daylight'
                      ? 'bg-white/18 text-[#F2C98A]'
                      : 'text-[#C8CFD9] hover:text-white'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">{copy.daylight}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={estateLighting === 'twilight'}
                  onClick={() => setEstateLighting('twilight')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    estateLighting === 'twilight'
                      ? 'bg-white/18 text-[#F2C98A]'
                      : 'text-[#C8CFD9] hover:text-white'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">{copy.twilight}</span>
                </button>
              </div>
            )}

            {/* Reset & Fine Controls Drawer Toggle */}
            <div className="inline-flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleResetPlacement}
                title={copy.reset}
                aria-label={copy.reset}
                className="w-8.5 h-8.5 inline-flex items-center justify-center rounded-lg text-[#D6DCE5] hover:text-white bg-white/7 hover:bg-white/14 border border-white/12 transition-colors shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-expanded={controlsExpanded}
                onClick={() => setControlsExpanded((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  controlsExpanded
                    ? 'bg-white/16 text-[#F2C98A] border-[#D69E56]/55'
                    : 'bg-white/7 text-[#F7F7F4] border-white/12 hover:bg-white/14'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{copy.fineControls}</span>
                {controlsExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>,
    document.body
  );
}
