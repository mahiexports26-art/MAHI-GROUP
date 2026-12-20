import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  BellRing,
  Calendar,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  CreditCard,
  Edit3,
  Film,
  Fuel,
  Gauge,
  ImagePlus,
  Link2,
  MapPin,
  MessageSquare,
  Palette,
  Pause,
  Phone,
  Play,
  Plus,
  Scale,
  Settings2,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
  CatalogItem,
  DivisionId,
  PREMIUM_CARS_CONTACT,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { useCurrency } from '../currency/CurrencyContext';
import { formatCurrencyFromInr } from '../utils/currency';
import { CurrencyToggle } from './CurrencyToggle';
import { ResilientImage } from './ResilientImage';
import {
  STOCK_ALERTS_EVENT,
  VehicleAlertTarget,
  VehicleStockAlertModal,
  VehicleStockAlertRecord,
  loadVehicleStockAlerts,
} from './VehicleStockAlertModal';
import {
  ShowroomVideoOverride,
  StoredVehicleSaleRecord,
  VehicleBodyStyle,
  VehicleFuelType,
  VehicleSalesStatus,
  VehicleTransmission,
  deleteShowroomVideoOverride,
  deleteUserVehicleSale,
  formatFileSize,
  formatVideoDuration,
  loadShowroomVideoOverrides,
  loadUserVehicleSales,
  parseSafeVideoUrl,
  readVideoDuration,
  saveShowroomVideoOverride,
  saveUserVehicleSale,
} from '../utils/vehicleSalesStore';

import { CarBookingTarget } from '../utils/carBookingTypes';
import {
  ComparableVehicle,
  SHOWROOM_SEED_VEHICLES,
  vehicleSaleRecordToComparable,
} from '../utils/vehicleCompareCatalog';
import { PREMIUM_CARS_COMPARE_COPY } from './premiumCarsCompareCopy';
import { PREMIUM_CARS_PRICE_ALERT_COPY } from './premiumCarsPriceAlertCopy';
import { PriceDropAlertButtonBadge } from './PriceDropAlertButtonBadge';

export interface VehicleSalesSectionProps {
  onInquireVehicle: (item: CatalogItem) => void;
  onBookVehicle?: (target: CarBookingTarget) => void;
  onOpenLiveChat?: (division: DivisionId) => void;
  comparedVehicleIds?: string[];
  onToggleCompareVehicle?: (vehicleId: string) => void;
  onOpenVehicleCompare?: (presetIds?: string[]) => void;
  onUploadedVehiclesChange?: (vehicles: ComparableVehicle[]) => void;
  onOpenPriceDropAlerts?: (presetVehicleId?: string) => void;
  hasActivePriceAlert?: boolean;
  newPriceReductionCount?: number;
}

const MAX_VIDEO_BYTES = 120 * 1024 * 1024; // 120 MB
const MAX_PHOTO_BYTES = 15 * 1024 * 1024; // 15 MB per image
const MAX_PHOTOS_PER_LISTING = 8;

const BODY_STYLES: VehicleBodyStyle[] = [
  'Luxury SUV',
  'Executive Sedan',
  'Performance Coupe',
  'Luxury MPV',
  'Imported CBU',
];
const FUEL_TYPES: VehicleFuelType[] = ['Petrol', 'Diesel', 'Hybrid', 'Electric'];
const TRANSMISSIONS: VehicleTransmission[] = ['Automatic', 'PDK / DCT', 'Manual'];
const STATUS_OPTIONS: VehicleSalesStatus[] = [
  'in-showroom',
  'ready-delivery',
  'import-bay',
  'reserved',
  'sold',
];

const SHOWROOM_SEED_LISTINGS: StoredVehicleSaleRecord[] = SHOWROOM_SEED_VEHICLES;

interface DraftPhoto {
  id: string;
  blob: Blob;
  previewUrl: string;
  name: string;
}

interface HydratedListing {
  record: StoredVehicleSaleRecord;
  photoUrls: string[];
  coverUrl: string;
  videoObjectUrl: string | null;
  videoFileName?: string;
  videoDurationSec?: number;
  videoExternalUrl?: string;
  hasCustomVideo: boolean;
}

const REEL_SLIDE_MS = 4200;

export function VehicleSalesSection({
  onInquireVehicle,
  onBookVehicle,
  onOpenLiveChat,
  comparedVehicleIds = [],
  onToggleCompareVehicle,
  onOpenVehicleCompare,
  onUploadedVehiclesChange,
  onOpenPriceDropAlerts,
  hasActivePriceAlert = false,
  newPriceReductionCount = 0,
}: VehicleSalesSectionProps) {
  const { language } = useLanguage();
  const compareCopy = PREMIUM_CARS_COMPARE_COPY[language] ?? PREMIUM_CARS_COMPARE_COPY.en;
  const priceAlertCopy =
    PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en;
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const { currency } = useCurrency();
  const prefersReducedMotion = useReducedMotion();

  // Stored records
  const [userRecords, setUserRecords] = useState<StoredVehicleSaleRecord[]>([]);
  const [videoOverrides, setVideoOverrides] = useState<Record<string, ShowroomVideoOverride>>({});
  const [activeId, setActiveId] = useState<string>(SHOWROOM_SEED_LISTINGS[0].id);
  const [filterMode, setFilterMode] = useState<'all' | 'video' | 'uploaded' | 'showroom'>('all');
  const [sortMode, setSortMode] = useState<'newest' | 'price-asc' | 'price-desc'>('newest');
  const [stageTab, setStageTab] = useState<'video' | 'photos'>('video');
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  // Built-in showcase reel playback for showroom vehicles without a custom MP4
  const [reelPlaying, setReelPlaying] = useState(false);
  const [reelSlideIdx, setReelSlideIdx] = useState(0);
  const [reelProgress, setReelProgress] = useState(0);

  // Upload form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [make, setMake] = useState('');
  const [year, setYear] = useState('2024');
  const [bodyStyle, setBodyStyle] = useState<VehicleBodyStyle>('Luxury SUV');
  const [priceInrInput, setPriceInrInput] = useState('');
  const [status, setStatus] = useState<VehicleSalesStatus>('in-showroom');
  const [mileage, setMileage] = useState('');
  const [fuelType, setFuelType] = useState<VehicleFuelType>('Petrol');
  const [transmission, setTransmission] = useState<VehicleTransmission>('Automatic');
  const [engineSpec, setEngineSpec] = useState('');
  const [exteriorColor, setExteriorColor] = useState('');
  const [interiorTrim, setInteriorTrim] = useState('');
  const [location, setLocation] = useState('Bangalore Showroom · KA-01');
  const [description, setDescription] = useState('');
  const [highlightsInput, setHighlightsInput] = useState('');
  const [contactName, setContactName] = useState(PREMIUM_CARS_CONTACT.name);
  const [contactPhone, setContactPhone] = useState(PREMIUM_CARS_CONTACT.phoneDisplay);

  // Draft uploaded media in the left column
  const [draftVideoBlob, setDraftVideoBlob] = useState<Blob | null>(null);
  const [draftVideoPreviewUrl, setDraftVideoPreviewUrl] = useState<string | null>(null);
  const [draftVideoName, setDraftVideoName] = useState<string>('');
  const [draftVideoDuration, setDraftVideoDuration] = useState<number | undefined>(undefined);
  const [draftVideoUrl, setDraftVideoUrl] = useState('');
  const [draftPhotos, setDraftPhotos] = useState<DraftPhoto[]>([]);
  const [draftCoverIdx, setDraftCoverIdx] = useState(0);
  const [videoDragActive, setVideoDragActive] = useState(false);
  const [photoDragActive, setPhotoDragActive] = useState(false);

  // Inline feedback states (zero window.alert / window.confirm)
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [quickVideoNotice, setQuickVideoNotice] = useState<string | null>(null);

  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const quickAttachVideoRef = useRef<HTMLInputElement | null>(null);
  const uploadFormTopRef = useRef<HTMLDivElement | null>(null);

  const copy = useMemo(() => {
    if (language === 'hi') {
      return {
        eyebrow: 'प्रीमियम ऑटोमोटिव · वाहन बिक्री डेस्क',
        heading: 'वाहन बिक्री अपलोड, वीडियो एवं कार विवरण',
        subtext:
          'नई लग्ज़री या एग्जीक्यूटिव कार की पूरी जानकारी, वॉकअराउंड वीडियो और गैलरी फ़ोटो अपलोड करें। अपलोड किए गए वीडियो और विवरण तुरंत दाईं ओर शोकेस में लाइव दिखते हैं।',
        uploadColTitle: 'कार विवरण एवं वीडियो अपलोड करें',
        editColTitle: 'वाहन लिस्टिंग संपादित करें',
        uploadColSub: 'आपके ब्राउज़र में सुरक्षित रूप से सहेजा जाता है (वीडियो 120MB तक)',
        videoTab: 'वॉकअराउंड वीडियो',
        photosTab: 'फ़ोटो गैलरी',
        publishBtn: 'वाहन लिस्टिंग प्रकाशित करें',
        updateBtn: 'बदलाव सहेजें',
        cancelEdit: 'रद्द करें',
        resetForm: 'फ़ॉर्म साफ़ करें',
        titleLabel: 'वाहन मॉडल / शीर्षक *',
        makeLabel: 'ब्रांड / मेक *',
        yearLabel: 'वर्ष *',
        bodyLabel: 'बॉडी स्टाइल',
        priceLabel: 'माँगी गई कीमत (INR ₹) *',
        statusLabel: 'उपलब्धता स्थिति',
        mileageLabel: 'ओडोमीटर / माइलेज',
        fuelLabel: 'ईंधन प्रकार',
        transLabel: 'ट्रांसमिशन',
        engineLabel: 'इंजन / पावरट्रेन',
        exteriorLabel: 'बाहरी रंग',
        interiorLabel: 'इंटीरियर ट्रिम',
        locationLabel: 'स्थान / RTO',
        highlightsLabel: 'मुख्य विशेषताएँ (नई लाइन या कॉमा से अलग)',
        descLabel: 'विस्तृत विवरण एवं स्थिति नोट्स',
        sellerLabel: 'संपर्क व्यक्ति',
        phoneLabel: 'संपर्क फ़ोन',
        videoUploadLabel: 'वॉकअराउंड वीडियो अपलोड (MP4 / WebM / MOV)',
        videoDropHint: 'वीडियो यहाँ ड्रॉप करें या फ़ाइल चुनें (अधिकतम 120 MB)',
        videoUrlLabel: 'या YouTube / डायरेक्ट MP4 लिंक डालें',
        photoUploadLabel: 'कार फ़ोटो गैलरी (अधिकतम 8 फ़ोटो)',
        photoDropHint: 'फ़ोटो ड्रॉप करें या चुनें · कवर चुनने के लिए क्लिक करें',
        coverTag: 'कवर',
        filterAll: 'सभी',
        filterVideo: 'वीडियो सहित',
        filterUploaded: 'आपके अपलोड',
        filterShowroom: 'शोरूम',
        sortNewest: 'नवीनतम पहले',
        sortPriceAsc: 'कीमत: कम से अधिक',
        sortPriceDesc: 'कीमत: अधिक से कम',
        attachVideo: 'वीडियो अपलोड करें',
        replaceVideo: 'वीडियो बदलें',
        removeVideo: 'कस्टम वीडियो हटाएँ',
        inquireBtn: 'पूछताछ / टेस्ट ड्राइव बुक करें',
        copySummary: 'विवरण कॉपी करें',
        copied: 'कॉपी हो गया',
        editBtn: 'संपादित करें',
        deleteBtn: 'हटाएँ',
        confirmDelete: 'पुष्टि करें?',
        inventoryHeading: 'सक्रिय वाहन बिक्री सूची',
        showroomReelHint: 'शोरूम HD रील · इस कार का अपना MP4 जोड़ने के लिए "वीडियो अपलोड करें" दबाएँ',
        uploadedBadge: 'अपलोडेड',
        customVideoTag: 'कस्टम वीडियो',
        reelTag: 'HD रील',
        specsHeading: 'सत्यापित कार विवरण',
        highlightsHeading: 'निरीक्षण एवं मुख्य विशेषताएँ',
        notesHeading: 'विक्रेता नोट्स एवं इतिहास',
        statusLabels: {
          'in-showroom': 'शोरूम में उपलब्ध',
          'ready-delivery': 'डिलीवरी हेतु तैयार',
          'import-bay': 'CBU इम्पोर्ट बे',
          reserved: 'आरक्षित',
          sold: 'बिक चुका',
        },
        specLabels: {
          year: 'मॉडल वर्ष',
          mileage: 'माइलेज',
          fuel: 'ईंधन',
          transmission: 'ट्रांसमिशन',
          engine: 'इंजन',
          body: 'बॉडी स्टाइल',
          colors: 'रंग / इंटीरियर',
          location: 'स्थान / RTO',
        },
      };
    }
    if (language === 'ar') {
      return {
        eyebrow: 'السيارات الفاخرة · مكتب مبيعات المركبات',
        heading: 'رفع تفاصيل السيارات، الفيديو ومعرض المبيعات',
        subtext:
          'أضف تفاصيل السيارة ومقطع فيديو الاستعراض وصور المعرض مباشرة في عمود المبيعات. تظهر القوائم ومقاطع الفيديو فوراً في قسم العرض المجاور.',
        uploadColTitle: 'رفع تفاصيل السيارة والفيديو',
        editColTitle: 'تعديل إعلان المركبة',
        uploadColSub: 'يُحفظ محلياً في المتصفح (الفيديو حتى 120 ميجابايت)',
        videoTab: 'فيديو الاستعراض',
        photosTab: 'معرض الصور',
        publishBtn: 'نشر إعلان السيارة',
        updateBtn: 'حفظ التعديلات',
        cancelEdit: 'إلغاء',
        resetForm: 'مسح النموذج',
        titleLabel: 'طراز / عنوان السيارة *',
        makeLabel: 'العلامة التجارية *',
        yearLabel: 'السنة *',
        bodyLabel: 'نوع الهيكل',
        priceLabel: 'السعر المطلوب (INR ₹) *',
        statusLabel: 'حالة التوفر',
        mileageLabel: 'المسافة المقطوعة',
        fuelLabel: 'نوع الوقود',
        transLabel: 'ناقل الحركة',
        engineLabel: 'المحرك / القوة',
        exteriorLabel: 'اللون الخارجي',
        interiorLabel: 'المقصورة الداخلية',
        locationLabel: 'الموقع / التسجيل',
        highlightsLabel: 'أبرز المزايا (مفصولة بفاصلة أو سطر جديد)',
        descLabel: 'الوصف التفصيلي وحالة السيارة',
        sellerLabel: 'اسم المسؤول / البائع',
        phoneLabel: 'هاتف التواصل',
        videoUploadLabel: 'رفع فيديو استعراض السيارة (MP4 / WebM / MOV)',
        videoDropHint: 'اسحب الفيديو هنا أو اختر ملفاً (الحد الأقصى 120 ميجابايت)',
        videoUrlLabel: 'أو أضف رابط YouTube / MP4 مباشر',
        photoUploadLabel: 'صور السيارة (حتى 8 صور)',
        photoDropHint: 'اسحب الصور هنا أو اخترها · انقر لتحديد صورة الغلاف',
        coverTag: 'غلاف',
        filterAll: 'الكل',
        filterVideo: 'مع فيديو',
        filterUploaded: 'المرفوعة',
        filterShowroom: 'المعرض',
        sortNewest: 'الأحدث أولاً',
        sortPriceAsc: 'السعر: من الأقل',
        sortPriceDesc: 'السعر: من الأعلى',
        attachVideo: 'رفع فيديو',
        replaceVideo: 'استبدال الفيديو',
        removeVideo: 'إزالة الفيديو',
        inquireBtn: 'استفسار / حجز معاينة',
        copySummary: 'نسخ الملخص',
        copied: 'تم النسخ',
        editBtn: 'تعديل',
        deleteBtn: 'حذف',
        confirmDelete: 'تأكيد؟',
        inventoryHeading: 'قائمة مبيعات المركبات النشطة',
        showroomReelHint: 'عرض المعرض · اضغط "رفع فيديو" لإرفاق مقطع MP4 حقيقي لهذه السيارة',
        uploadedBadge: 'مرفوع',
        customVideoTag: 'فيديو مرفوع',
        reelTag: 'عرض HD',
        specsHeading: 'مواصفات وتفاصيل السيارة',
        highlightsHeading: 'أبرز نقاط الفحص والمزايا',
        notesHeading: 'ملاحظات البائع والسجل',
        statusLabels: {
          'in-showroom': 'متوفرة في المعرض',
          'ready-delivery': 'جاهزة للتسليم',
          'import-bay': 'استيراد CBU',
          reserved: 'محجوزة',
          sold: 'مباعة',
        },
        specLabels: {
          year: 'سنة الصنع',
          mileage: 'العداد',
          fuel: 'الوقود',
          transmission: 'ناقل الحركة',
          engine: 'المحرك',
          body: 'الهيكل',
          colors: 'الخارجي / الداخلي',
          location: 'الموقع / التسجيل',
        },
      };
    }
    return {
      eyebrow: 'Premium Automotive · Vehicle Sales Desk',
      heading: 'Vehicle Sales Upload, Video Walkarounds & Car Details',
      subtext:
        'Upload car specifications, HD walkaround videos, and photo galleries in the sales column. Every published vehicle appears immediately in the interactive video and car details showcase.',
      uploadColTitle: 'Upload Vehicle for Sale',
      editColTitle: 'Edit Vehicle Listing',
      uploadColSub: 'Stored persistently in your browser via IndexedDB (videos up to 120 MB)',
      videoTab: 'Walkaround Video',
      photosTab: 'Photo Gallery',
      publishBtn: 'Publish Vehicle Listing',
      updateBtn: 'Save Listing Changes',
      cancelEdit: 'Cancel',
      resetForm: 'Clear',
      titleLabel: 'Vehicle Title / Model *',
      makeLabel: 'Make / Brand *',
      yearLabel: 'Year *',
      bodyLabel: 'Body Style',
      priceLabel: 'Asking Price (INR ₹) *',
      statusLabel: 'Sale Status',
      mileageLabel: 'Mileage / Odometer',
      fuelLabel: 'Fuel Type',
      transLabel: 'Transmission',
      engineLabel: 'Engine / Powertrain',
      exteriorLabel: 'Exterior Color',
      interiorLabel: 'Interior Trim',
      locationLabel: 'Location / RTO',
      highlightsLabel: 'Inspection Highlights (comma or line separated)',
      descLabel: 'Detailed Condition & Seller Notes',
      sellerLabel: 'Sales Contact Name',
      phoneLabel: 'Contact Phone',
      videoUploadLabel: 'Walkaround Video Upload (MP4 / WebM / MOV)',
      videoDropHint: 'Drop video here or browse file (up to 120 MB)',
      videoUrlLabel: 'Or paste YouTube / direct MP4 video URL',
      photoUploadLabel: 'Car Photo Gallery (up to 8 photos)',
      photoDropHint: 'Drop images or click to upload · Click a thumb to set cover',
      coverTag: 'Cover',
      filterAll: 'All',
      filterVideo: 'With Video',
      filterUploaded: 'Uploaded',
      filterShowroom: 'Showroom',
      sortNewest: 'Newest',
      sortPriceAsc: 'Price: Low–High',
      sortPriceDesc: 'Price: High–Low',
      attachVideo: 'Upload Video',
      replaceVideo: 'Replace Video',
      removeVideo: 'Remove Video',
      inquireBtn: 'Inquire / Book Viewing',
      copySummary: 'Copy Summary',
      copied: 'Copied',
      editBtn: 'Edit',
      deleteBtn: 'Delete',
      confirmDelete: 'Confirm?',
      inventoryHeading: 'Active Vehicle Sales Queue',
      showroomReelHint: 'Showroom HD reel · Use "Upload Video" to attach a real MP4 walkaround',
      uploadedBadge: 'Uploaded',
      customVideoTag: 'Video',
      reelTag: 'HD Reel',
      specsHeading: 'Car Details & Specifications',
      highlightsHeading: 'Inspection & Equipment Highlights',
      notesHeading: 'Condition & Seller Notes',
      statusLabels: {
        'in-showroom': 'In Showroom',
        'ready-delivery': 'Ready for Delivery',
        'import-bay': 'CBU Import Bay',
        reserved: 'Reserved',
        sold: 'Sold',
      },
      specLabels: {
        year: 'Model Year',
        mileage: 'Odometer',
        fuel: 'Fuel Type',
        transmission: 'Transmission',
        engine: 'Powertrain',
        body: 'Body Style',
        colors: 'Exterior / Interior',
        location: 'Location / RTO',
      },
    };
  }, [language]);

  // Initial load from IndexedDB
  useEffect(() => {
    let active = true;
    Promise.all([loadUserVehicleSales(), loadShowroomVideoOverrides()]).then(
      ([storedListings, storedOverrides]) => {
        if (!active) return;
        setUserRecords(storedListings);
        setVideoOverrides(storedOverrides);
        if (storedListings.length > 0) {
          setActiveId(storedListings[0].id);
        }
      }
    );
    return () => {
      active = false;
    };
  }, []);

  // Hydrate Object URLs for uploaded photo/video blobs & revoke cleanly on update/unmount
  const [hydratedMap, setHydratedMap] = useState<Record<string, HydratedListing>>({});
  const [alertTarget, setAlertTarget] = useState<VehicleAlertTarget | null>(null);
  const [savedAlerts, setSavedAlerts] = useState<Record<string, VehicleStockAlertRecord>>(() =>
    loadVehicleStockAlerts()
  );

  useEffect(() => {
    const syncAlerts = () => setSavedAlerts(loadVehicleStockAlerts());
    window.addEventListener(STOCK_ALERTS_EVENT, syncAlerts);
    window.addEventListener('storage', syncAlerts);
    return () => {
      window.removeEventListener(STOCK_ALERTS_EVENT, syncAlerts);
      window.removeEventListener('storage', syncAlerts);
    };
  }, []);

  useEffect(() => {
    const createdUrls: string[] = [];
    const nextMap: Record<string, HydratedListing> = {};

    const combined = [...userRecords, ...SHOWROOM_SEED_LISTINGS];
    combined.forEach((record) => {
      let photoUrls: string[] = [];
      if (record.photoBlobs && record.photoBlobs.length > 0) {
        photoUrls = record.photoBlobs.map((blob) => {
          const url = URL.createObjectURL(blob);
          createdUrls.push(url);
          return url;
        });
      } else if (record.staticPhotoUrls && record.staticPhotoUrls.length > 0) {
        photoUrls = record.staticPhotoUrls;
      } else {
        photoUrls = ['/src/assets/images/car_luxury_saloon_white_1795528037352.jpg'];
      }

      const safeCoverIdx =
        record.coverIndex !== undefined &&
        record.coverIndex >= 0 &&
        record.coverIndex < photoUrls.length
          ? record.coverIndex
          : 0;

      const override = !record.isUserUploaded ? videoOverrides[record.id] : undefined;
      const effectiveVideoBlob = override ? override.videoBlob : record.videoBlob;
      const effectiveExternalUrl = override
        ? override.videoExternalUrl
        : record.videoExternalUrl;
      const effectiveVideoName = override ? override.videoFileName : record.videoFileName;
      const effectiveVideoDur = override ? override.videoDurationSec : record.videoDurationSec;

      let videoObjectUrl: string | null = null;
      if (effectiveVideoBlob) {
        videoObjectUrl = URL.createObjectURL(effectiveVideoBlob);
        createdUrls.push(videoObjectUrl);
      }

      const parsedExt = effectiveExternalUrl ? parseSafeVideoUrl(effectiveExternalUrl) : null;
      const hasCustomVideo = Boolean(videoObjectUrl || parsedExt);

      nextMap[record.id] = {
        record,
        photoUrls,
        coverUrl: photoUrls[safeCoverIdx],
        videoObjectUrl,
        videoFileName: effectiveVideoName,
        videoDurationSec: effectiveVideoDur,
        videoExternalUrl: effectiveExternalUrl,
        hasCustomVideo,
      };
    });

    setHydratedMap(nextMap);

    return () => {
      createdUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [userRecords, videoOverrides]);

  // Revoke draft media URLs on unmount
  useEffect(() => {
    return () => {
      if (draftVideoPreviewUrl) URL.revokeObjectURL(draftVideoPreviewUrl);
    };
  }, [draftVideoPreviewUrl]);

  const draftPhotosRef = useRef<DraftPhoto[]>([]);
  draftPhotosRef.current = draftPhotos;
  useEffect(() => {
    return () => {
      draftPhotosRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, []);

  const allHydrated = useMemo(() => {
    const combined = [...userRecords, ...SHOWROOM_SEED_LISTINGS];
    return combined
      .map((rec) => hydratedMap[rec.id])
      .filter((entry): entry is HydratedListing => Boolean(entry));
  }, [userRecords, hydratedMap]);

  useEffect(() => {
    if (!onUploadedVehiclesChange) return;
    const uploaded = userRecords
      .map((rec) => hydratedMap[rec.id])
      .filter((entry): entry is HydratedListing => Boolean(entry))
      .map((entry) => vehicleSaleRecordToComparable(entry.record, entry.coverUrl));
    onUploadedVehiclesChange(uploaded);
  }, [userRecords, hydratedMap, onUploadedVehiclesChange]);

  const filteredListings = useMemo(() => {
    const subset = allHydrated.filter((entry) => {
      if (filterMode === 'video') return entry.hasCustomVideo;
      if (filterMode === 'uploaded') return entry.record.isUserUploaded;
      if (filterMode === 'showroom') return !entry.record.isUserUploaded;
      return true;
    });
    return [...subset].sort((a, b) => {
      if (sortMode === 'price-asc') return a.record.priceInr - b.record.priceInr;
      if (sortMode === 'price-desc') return b.record.priceInr - a.record.priceInr;
      return b.record.createdAt - a.record.createdAt;
    });
  }, [allHydrated, filterMode, sortMode]);

  const activeListing = useMemo(() => {
    return (
      filteredListings.find((entry) => entry.record.id === activeId) ??
      hydratedMap[activeId] ??
      filteredListings[0] ??
      allHydrated[0] ??
      null
    );
  }, [filteredListings, hydratedMap, activeId, allHydrated]);

  const parsedActiveExternalVideo = useMemo(() => {
    if (!activeListing?.videoExternalUrl) return null;
    return parseSafeVideoUrl(activeListing.videoExternalUrl);
  }, [activeListing]);

  // Reset stage slide when switching active vehicle
  useEffect(() => {
    setActivePhotoIdx(0);
    setReelSlideIdx(0);
    setReelProgress(0);
    setReelPlaying(false);
    setConfirmDeleteId(null);
  }, [activeListing?.record.id]);

  // Showroom interactive HD reel playback timer (when no custom MP4 is attached)
  useEffect(() => {
    if (
      !reelPlaying ||
      !activeListing ||
      activeListing.hasCustomVideo ||
      stageTab !== 'video' ||
      activeListing.photoUrls.length === 0
    ) {
      return;
    }

    const slideCount = activeListing.photoUrls.length;
    const stepMs = 80;
    const increment = (stepMs / REEL_SLIDE_MS) * 100;

    const timer = window.setInterval(() => {
      setReelProgress((prev) => {
        const next = prev + increment;
        if (next >= 100) {
          setReelSlideIdx((idx) => (idx + 1) % slideCount);
          return 0;
        }
        return next;
      });
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [reelPlaying, activeListing, stageTab]);

  const customVideoCount = useMemo(
    () => allHydrated.filter((entry) => entry.hasCustomVideo).length,
    [allHydrated]
  );

  // Handlers for draft video upload
  const acceptDraftVideoFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('video/')) {
        setFormError(
          language === 'hi'
            ? 'कृपया वैध वीडियो फ़ाइल (MP4, WebM या MOV) चुनें।'
            : language === 'ar'
              ? 'يرجى اختيار ملف فيديو صالح (MP4 أو WebM أو MOV).'
              : 'Please select a valid video file (MP4, WebM, or MOV).'
        );
        return;
      }
      if (file.size > MAX_VIDEO_BYTES) {
        setFormError(
          language === 'hi'
            ? 'वीडियो का आकार 120 MB से कम होना चाहिए।'
            : language === 'ar'
              ? 'يجب أن يكون حجم الفيديو أقل من 120 ميجابايت.'
              : 'Video file must be under 120 MB for browser storage.'
        );
        return;
      }
      setFormError(null);
      if (draftVideoPreviewUrl) URL.revokeObjectURL(draftVideoPreviewUrl);
      const preview = URL.createObjectURL(file);
      setDraftVideoBlob(file);
      setDraftVideoPreviewUrl(preview);
      setDraftVideoName(file.name);
      const duration = await readVideoDuration(file);
      setDraftVideoDuration(duration);
    },
    [draftVideoPreviewUrl, language]
  );

  const clearDraftVideo = () => {
    if (draftVideoPreviewUrl) URL.revokeObjectURL(draftVideoPreviewUrl);
    setDraftVideoBlob(null);
    setDraftVideoPreviewUrl(null);
    setDraftVideoName('');
    setDraftVideoDuration(undefined);
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  // Handlers for draft photo uploads
  const acceptDraftPhotoFiles = useCallback(
    (files: FileList | File[]) => {
      const incoming = Array.from(files);
      const valid: DraftPhoto[] = [];
      let skippedMsg: string | null = null;

      for (const file of incoming) {
        if (!file.type.startsWith('image/')) {
          skippedMsg = 'Only JPEG, PNG, or WebP images are supported.';
          continue;
        }
        if (file.size > MAX_PHOTO_BYTES) {
          skippedMsg = 'Each photo must be under 15 MB.';
          continue;
        }
        if (draftPhotos.length + valid.length >= MAX_PHOTOS_PER_LISTING) {
          skippedMsg = `Maximum ${MAX_PHOTOS_PER_LISTING} photos per listing.`;
          break;
        }
        valid.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          blob: file,
          previewUrl: URL.createObjectURL(file),
          name: file.name,
        });
      }

      if (skippedMsg) setFormError(skippedMsg);
      else setFormError(null);

      if (valid.length > 0) {
        setDraftPhotos((prev) => [...prev, ...valid]);
      }
    },
    [draftPhotos.length]
  );

  const removeDraftPhoto = (idx: number) => {
    setDraftPhotos((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      const next = prev.filter((_, i) => i !== idx);
      setDraftCoverIdx((cur) => (cur >= next.length ? Math.max(0, next.length - 1) : cur));
      return next;
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setMake('');
    setYear('2024');
    setBodyStyle('Luxury SUV');
    setPriceInrInput('');
    setStatus('in-showroom');
    setMileage('');
    setFuelType('Petrol');
    setTransmission('Automatic');
    setEngineSpec('');
    setExteriorColor('');
    setInteriorTrim('');
    setLocation('Bangalore Showroom · KA-01');
    setDescription('');
    setHighlightsInput('');
    setContactName(PREMIUM_CARS_CONTACT.name);
    setContactPhone(PREMIUM_CARS_CONTACT.phoneDisplay);
    setDraftVideoUrl('');
    clearDraftVideo();
    setDraftPhotos((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      return [];
    });
    setDraftCoverIdx(0);
    setFormError(null);
    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  const handleStartEdit = (record: StoredVehicleSaleRecord) => {
    resetForm();
    setEditingId(record.id);
    setTitle(record.title);
    setMake(record.make);
    setYear(String(record.year));
    setBodyStyle(record.bodyStyle);
    setPriceInrInput(String(record.priceInr));
    setStatus(record.status);
    setMileage(record.mileage);
    setFuelType(record.fuelType);
    setTransmission(record.transmission);
    setEngineSpec(record.engineSpec);
    setExteriorColor(record.exteriorColor);
    setInteriorTrim(record.interiorTrim);
    setLocation(record.location);
    setDescription(record.description);
    setHighlightsInput(record.highlights.join('\n'));
    setContactName(record.contactName);
    setContactPhone(record.contactPhone);
    setDraftVideoUrl(record.videoExternalUrl ?? '');
    if (record.videoBlob) {
      setDraftVideoBlob(record.videoBlob);
      setDraftVideoPreviewUrl(URL.createObjectURL(record.videoBlob));
      setDraftVideoName(record.videoFileName || 'walkaround-video.mp4');
      setDraftVideoDuration(record.videoDurationSec);
    }
    if (record.photoBlobs && record.photoBlobs.length > 0) {
      setDraftPhotos(
        record.photoBlobs.map((blob, i) => ({
          id: `edit-${record.id}-${i}`,
          blob,
          previewUrl: URL.createObjectURL(blob),
          name: `photo-${i + 1}.jpg`,
        }))
      );
      setDraftCoverIdx(record.coverIndex ?? 0);
    }
    uploadFormTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const cleanTitle = title.trim();
    const cleanMake = make.trim();
    const parsedYear = Number(year);
    const numericPrice = Number(priceInrInput.replace(/[^0-9.]/g, ''));

    if (!cleanTitle || !cleanMake) {
      setFormError(
        language === 'hi'
          ? 'कृपया वाहन का नाम और ब्रांड दर्ज करें।'
          : language === 'ar'
            ? 'يرجى إدخال عنوان السيارة والعلامة التجارية.'
            : 'Please enter both the vehicle title/model and make.'
      );
      return;
    }
    if (!Number.isFinite(parsedYear) || parsedYear < 1980 || parsedYear > 2028) {
      setFormError('Please enter a valid model year (1980–2028).');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setFormError(
        language === 'hi'
          ? 'कृपया मान्य कीमत (INR) दर्ज करें।'
          : language === 'ar'
            ? 'يرجى إدخال سعر مطلوب صالح.'
            : 'Please enter a valid asking price in INR.'
      );
      return;
    }
    if (draftVideoUrl.trim() && !parseSafeVideoUrl(draftVideoUrl)) {
      setFormError(
        language === 'hi'
          ? 'अमान्य वीडियो लिंक। कृपया मान्य YouTube या .mp4/.webm URL दें।'
          : language === 'ar'
            ? 'رابط فيديو غير صالح. استخدم رابط YouTube أو .mp4/.webm.'
            : 'Invalid video URL. Use a valid https:// YouTube link or direct .mp4 / .webm file URL.'
      );
      return;
    }

    setIsSaving(true);
    const existing = editingId ? userRecords.find((r) => r.id === editingId) : undefined;
    const recordId = existing ? existing.id : `vs-user-${Date.now()}`;
    const refCode = existing
      ? existing.referenceCode
      : `MAHI-VS-${Math.floor(200 + Math.random() * 799)}`;

    const parsedHighlights = highlightsInput
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);

    const record: StoredVehicleSaleRecord = {
      id: recordId,
      referenceCode: refCode,
      title: cleanTitle,
      make: cleanMake,
      year: Math.round(parsedYear),
      bodyStyle,
      priceInr: Math.round(numericPrice),
      status,
      mileage: mileage.trim() || '0 km (Delivery Miles)',
      fuelType,
      transmission,
      engineSpec: engineSpec.trim() || `${fuelType} · ${transmission}`,
      exteriorColor: exteriorColor.trim() || 'Factory Finish',
      interiorTrim: interiorTrim.trim() || 'Executive Leather',
      location: location.trim() || 'Bangalore, India',
      description:
        description.trim() ||
        `${parsedYear} ${cleanMake} ${cleanTitle} offered through the Mahi Premium Automotive sales desk with verified documentation and enclosed delivery support.`,
      highlights:
        parsedHighlights.length > 0
          ? parsedHighlights
          : [
              '180-point inspection checklist scheduled',
              'Verified service & ownership dossier',
              'Pan-India RTO & enclosed carrier options',
            ],
      contactName: contactName.trim() || PREMIUM_CARS_CONTACT.name,
      contactPhone: contactPhone.trim() || PREMIUM_CARS_CONTACT.phoneDisplay,
      createdAt: existing ? existing.createdAt : Date.now(),
      isUserUploaded: true,
      photoBlobs: draftPhotos.map((p) => p.blob),
      coverIndex: draftCoverIdx,
      videoBlob: draftVideoBlob,
      videoFileName: draftVideoName || undefined,
      videoDurationSec: draftVideoDuration,
      videoExternalUrl: draftVideoUrl.trim() || undefined,
    };

    await saveUserVehicleSale(record);
    setUserRecords((prev) => {
      const others = prev.filter((item) => item.id !== record.id);
      return [record, ...others].sort((a, b) => b.createdAt - a.createdAt);
    });
    setActiveId(record.id);
    setStageTab(record.videoBlob || record.videoExternalUrl ? 'video' : 'photos');
    setFilterMode('all');
    setIsSaving(false);

    const msg = existing
      ? language === 'hi'
        ? `"${record.title}" सफलतापूर्वक अपडेट हो गया।`
        : language === 'ar'
          ? `تم تحديث "${record.title}" بنجاح.`
          : `Updated "${record.title}" in Vehicle Sales showcase.`
      : language === 'hi'
        ? `"${record.title}" प्रकाशित हो गया और अब वीडियो व विवरण सेक्शन में लाइव है।`
        : language === 'ar'
          ? `تم نشر "${record.title}" وهو معروض الآن مع الفيديو والتفاصيل.`
          : `Published "${record.title}" (${record.referenceCode}) to the Vehicle Sales showcase.`;

    resetForm();
    setFormSuccess(msg);
    window.setTimeout(() => setFormSuccess(null), 4500);
  };

  // Quick attach a walkaround video directly to ANY active car (including pre-loaded showroom cars!)
  const handleQuickAttachVideo = async (file: File) => {
    if (!activeListing) return;
    if (!file.type.startsWith('video/')) {
      setQuickVideoNotice('Please pick a valid MP4, WebM, or MOV video file.');
      window.setTimeout(() => setQuickVideoNotice(null), 3200);
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setQuickVideoNotice('Video must be under 120 MB.');
      window.setTimeout(() => setQuickVideoNotice(null), 3200);
      return;
    }

    const dur = await readVideoDuration(file);
    const rec = activeListing.record;

    if (rec.isUserUploaded) {
      const updated: StoredVehicleSaleRecord = {
        ...rec,
        videoBlob: file,
        videoFileName: file.name,
        videoDurationSec: dur,
      };
      await saveUserVehicleSale(updated);
      setUserRecords((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } else {
      const override: ShowroomVideoOverride = {
        id: rec.id,
        videoBlob: file,
        videoFileName: file.name,
        videoDurationSec: dur,
        updatedAt: Date.now(),
      };
      await saveShowroomVideoOverride(override);
      setVideoOverrides((prev) => ({ ...prev, [rec.id]: override }));
    }

    setStageTab('video');
    setQuickVideoNotice(
      language === 'hi'
        ? `वीडियो "${file.name}" संलग्न और सहेजा गया।`
        : language === 'ar'
          ? `تم إرفاق الفيديو "${file.name}" وحفظه.`
          : `Walkaround video attached (${formatFileSize(file.size)}).`
    );
    window.setTimeout(() => setQuickVideoNotice(null), 3200);
  };

  const handleRemoveCustomVideo = async (listing: HydratedListing) => {
    const rec = listing.record;
    if (rec.isUserUploaded) {
      const updated: StoredVehicleSaleRecord = {
        ...rec,
        videoBlob: null,
        videoFileName: undefined,
        videoDurationSec: undefined,
        videoExternalUrl: undefined,
      };
      await saveUserVehicleSale(updated);
      setUserRecords((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } else {
      await deleteShowroomVideoOverride(rec.id);
      setVideoOverrides((prev) => {
        const next = { ...prev };
        delete next[rec.id];
        return next;
      });
    }
  };

  const handleDeleteListing = async (id: string) => {
    await deleteUserVehicleSale(id);
    setUserRecords((prev) => prev.filter((r) => r.id !== id));
    setConfirmDeleteId(null);
    if (editingId === id) resetForm();
    if (activeId === id) {
      const fallback = SHOWROOM_SEED_LISTINGS[0].id;
      setActiveId(fallback);
    }
  };

  const handleInquireActive = (listing: HydratedListing) => {
    const rec = listing.record;
    const priceLabel = formatCurrencyFromInr(rec.priceInr, currency);
    const catalogPayload: CatalogItem = {
      id: rec.id,
      division: 'premium-cars',
      divisionLabel: 'Premium Cars · Sales Desk',
      title: `${rec.year} ${rec.title}`,
      subtitle: `${rec.bodyStyle} · ${rec.mileage} · ${rec.fuelType}`,
      priceOrRate: `${priceLabel} (Asking)`,
      availability: copy.statusLabels[rec.status],
      locationOrScope: rec.location,
      referenceCode: rec.referenceCode,
      image: listing.coverUrl,
      imageAlt: `${rec.year} ${rec.title}`,
      specs: [
        { label: 'Model Year', value: String(rec.year) },
        { label: 'Odometer', value: rec.mileage },
        { label: 'Powertrain', value: rec.engineSpec },
        { label: 'Location', value: rec.location },
      ],
      highlights: rec.highlights,
      actionLabel: copy.inquireBtn,
      estimateRangeInr: {
        minInr: rec.priceInr,
        maxInr: rec.priceInr,
        unitKey: 'outrightValue',
      },
    };
    onInquireVehicle(catalogPayload);
  };

  const handleCopySummary = (listing: HydratedListing) => {
    const rec = listing.record;
    const text = [
      `MAHI PREMIUM AUTOMOTIVE — ${rec.referenceCode}`,
      `${rec.year} ${rec.title} (${rec.make})`,
      `Price: ${formatCurrencyFromInr(rec.priceInr, currency)} | Status: ${copy.statusLabels[rec.status]}`,
      `Specs: ${rec.mileage} · ${rec.fuelType} · ${rec.transmission} · ${rec.engineSpec}`,
      `Colors: ${rec.exteriorColor} / ${rec.interiorTrim}`,
      `Location: ${rec.location}`,
      `Contact: ${rec.contactName} (${rec.contactPhone})`,
    ].join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(rec.id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const liveDraftPriceNum = Number(priceInrInput.replace(/[^0-9.]/g, ''));
  const showLiveDraftPrice = Number.isFinite(liveDraftPriceNum) && liveDraftPriceNum > 0;

  const statusTone = (st: VehicleSalesStatus) => {
    if (st === 'in-showroom' || st === 'ready-delivery') {
      return 'text-[#1E6B43] dark:text-[#5BD68D]';
    }
    if (st === 'import-bay' || st === 'reserved') {
      return 'text-[#9A5B13] dark:text-[#F2C98A]';
    }
    return 'text-[#6B7280] dark:text-[#9CA3AF]';
  };

  const inputBaseClass =
    'w-full px-3 py-2 min-h-[38px] text-xs rounded-md bg-[#FAFAF8] dark:bg-[#121519] text-[#121417] dark:text-[#F7F7F4] border border-[#D9D8D0] dark:border-[#323842] placeholder:text-[#8E95A2] focus:outline-none focus:border-[#9A5B13] dark:focus:border-[#D69E56] focus:ring-1 focus:ring-[#9A5B13] dark:focus:ring-[#D69E56] transition-colors';

  return (
    <section
      id="vehicle-sales"
      dir={dir}
      className="py-16 sm:py-20 bg-[#F2F1EC]/75 dark:bg-[#0E1116] border-t border-b border-[#E3E2DC] dark:border-[#232730] transition-colors duration-[460ms]"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        {/* Editorial Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A5B13] dark:text-[#F2C98A]">
              <Car className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{copy.eyebrow}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#121417] dark:text-[#F7F7F4]">
              {copy.heading}
            </h2>
            <p className="text-sm text-[#525866] dark:text-[#B4BCC8] leading-relaxed">
              {copy.subtext}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#525866] dark:text-[#B4BCC8]">
            <div className="inline-flex items-center gap-2 font-mono tabular-nums text-[#121417] dark:text-[#F7F7F4] font-semibold">
              <span>{allHydrated.length}</span>
              <span className="font-sans font-normal text-[#525866] dark:text-[#B4BCC8]">
                {language === 'hi' ? 'सूचीबद्ध वाहन' : language === 'ar' ? 'مركبات معروضة' : 'Listed'}
              </span>
              <span aria-hidden="true" className="text-[#9A5B13] dark:text-[#D69E56]">
                ·
              </span>
              <span>{customVideoCount}</span>
              <span className="font-sans font-normal text-[#525866] dark:text-[#B4BCC8]">
                {language === 'hi'
                  ? 'अपलोड वीडियो'
                  : language === 'ar'
                    ? 'فيديو مرفوع'
                    : 'Videos'}
              </span>
            </div>
            <a
              href={PREMIUM_CARS_CONTACT.phoneHref}
              className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2C98A] transition-colors tabular-nums"
            >
              <Phone className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A]" aria-hidden="true" />
              <span>{PREMIUM_CARS_CONTACT.phoneDisplay}</span>
            </a>
            {onOpenVehicleCompare && (
              <button
                type="button"
                onClick={() => onOpenVehicleCompare()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-md bg-[#FAF7F0] dark:bg-[#221E17] border border-[#9A5B13]/55 dark:border-[#D69E56]/65 hover:border-[#9A5B13] dark:hover:border-[#F2B766] text-xs font-semibold text-[#9A5B13] dark:text-[#F2C98A] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{compareCopy.triggerLabel}</span>
                {comparedVehicleIds.length > 0 && (
                  <span className="font-mono tabular-nums text-[11px]">
                    ({comparedVehicleIds.length})
                  </span>
                )}
              </button>
            )}
            {onOpenPriceDropAlerts && (
              <button
                type="button"
                onClick={() => onOpenPriceDropAlerts()}
                aria-label={
                  newPriceReductionCount > 0
                    ? `${
                        hasActivePriceAlert
                          ? priceAlertCopy.triggerActiveLabel
                          : priceAlertCopy.triggerLabel
                      } — ${priceAlertCopy.priceDropBadgeAria(newPriceReductionCount)}`
                    : undefined
                }
                className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-md border text-xs font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  newPriceReductionCount > 0
                    ? 'text-[#B42318] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#2A1517] border-[#DC2626]/65 dark:border-[#F87171]/60 shadow-[0_0_16px_-4px_rgba(220,38,38,0.4)] dark:shadow-[0_0_18px_-4px_rgba(248,113,113,0.42)]'
                    : hasActivePriceAlert
                      ? 'text-[#1E6B43] dark:text-[#5BD68D] bg-[#F0F9F4] dark:bg-[#13261C] border-[#1E6B43]/55'
                      : 'text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#16191D] border-[#D9D8D0] dark:border-[#323842] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                }`}
              >
                {hasActivePriceAlert ? (
                  <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Bell
                    className={`w-3.5 h-3.5 shrink-0 ${
                      newPriceReductionCount > 0
                        ? 'text-[#DC2626] dark:text-[#FCA5A5]'
                        : 'text-[#9A5B13] dark:text-[#F2C98A]'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span>
                  {hasActivePriceAlert
                    ? priceAlertCopy.triggerActiveLabel
                    : priceAlertCopy.triggerLabel}
                </span>
                <PriceDropAlertButtonBadge count={newPriceReductionCount} />
              </button>
            )}
            {onOpenLiveChat && (
              <button
                type="button"
                onClick={() => onOpenLiveChat('premium-cars')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#323842] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors cursor-pointer whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A]" aria-hidden="true" />
                <span>{PREMIUM_CARS_CONTACT.name}</span>
              </button>
            )}
          </div>
        </div>

        {/* Two-Column Vehicle Sales Layout: Left = Upload Column, Right = Video & Car Details Section */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
          {/* LEFT COLUMN: VEHICLE SALES UPLOAD FORM */}
          <div
            ref={uploadFormTopRef}
            className="xl:col-span-5 bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-xl shadow-xs overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAFAF8] dark:bg-[#121519] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display text-base font-bold text-[#121417] dark:text-[#F7F7F4] flex items-center gap-2">
                  <Upload className="w-4 h-4 text-[#9A5B13] dark:text-[#F2C98A] shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {editingId ? copy.editColTitle : copy.uploadColTitle}
                  </span>
                </h3>
                <p className="text-[11px] text-[#525866] dark:text-[#A8AFB9] mt-0.5">
                  {copy.uploadColSub}
                </p>
              </div>
              {(editingId || title || make || draftVideoBlob || draftPhotos.length > 0) && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-[11px] font-semibold text-[#525866] dark:text-[#B4BCC8] hover:text-[#9A5B13] dark:hover:text-[#F2C98A] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {editingId ? copy.cancelEdit : copy.resetForm}
                </button>
              )}
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="text-xs text-[#B42318] dark:text-[#F87171] bg-[#FEF2F2] dark:bg-[#2A1517] border border-[#FCA5A5]/60 dark:border-[#7F1D1D] rounded-md px-3 py-2 flex items-center justify-between gap-2"
                >
                  <span>{formError}</span>
                  <button
                    type="button"
                    onClick={() => setFormError(null)}
                    className="shrink-0 cursor-pointer"
                    aria-label="Dismiss error"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {formSuccess && (
                <div
                  role="status"
                  className="text-xs text-[#1E6B43] dark:text-[#5BD68D] bg-[#F0FDF4] dark:bg-[#10261A] border border-[#86EFAC]/60 dark:border-[#1E6B43] rounded-md px-3 py-2 flex items-center gap-2"
                >
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{formSuccess}</span>
                </div>
              )}

              {/* Walkaround Video Upload Dropzone */}
              <div className="space-y-2">
                <label className="text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] flex items-center gap-1.5">
                  <Video className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A]" aria-hidden="true" />
                  <span>{copy.videoUploadLabel}</span>
                </label>

                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void acceptDraftVideoFile(file);
                  }}
                />

                {draftVideoPreviewUrl && draftVideoBlob ? (
                  <div className="rounded-lg border border-[#9A5B13]/50 dark:border-[#D69E56]/55 bg-[#0E1014] overflow-hidden">
                    <video
                      src={draftVideoPreviewUrl}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full max-h-44 object-contain bg-black"
                    />
                    <div className="px-3 py-2 flex items-center justify-between gap-2 text-[11px] bg-[#16191D] text-[#E5E7EB]">
                      <div className="min-w-0 truncate font-mono tabular-nums">
                        <span className="font-sans font-medium text-white truncate">
                          {draftVideoName}
                        </span>
                        <span className="mx-1.5 text-[#8E95A2]">·</span>
                        <span>{formatFileSize(draftVideoBlob.size)}</span>
                        {draftVideoDuration !== undefined && (
                          <>
                            <span className="mx-1.5 text-[#8E95A2]">·</span>
                            <span>{formatVideoDuration(draftVideoDuration)}</span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={clearDraftVideo}
                        className="inline-flex items-center gap-1 text-[#F87171] hover:text-white shrink-0 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setVideoDragActive(true);
                    }}
                    onDragLeave={() => setVideoDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setVideoDragActive(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) void acceptDraftVideoFile(file);
                    }}
                    className={`w-full rounded-lg border border-dashed px-4 py-4 text-center transition-colors cursor-pointer ${
                      videoDragActive
                        ? 'border-[#9A5B13] dark:border-[#D69E56] bg-[#FAF7F0] dark:bg-[#221D15]'
                        : 'border-[#CBC9BF] dark:border-[#3A414D] bg-[#FAFAF8] dark:bg-[#121519] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                    }`}
                  >
                    <Film className="w-5 h-5 text-[#9A5B13] dark:text-[#F2C98A] mx-auto mb-1.5" aria-hidden="true" />
                    <span className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      {copy.videoDropHint}
                    </span>
                  </button>
                )}

                <div className="relative">
                  <Link2
                    className="w-3.5 h-3.5 text-[#8E95A2] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="url"
                    value={draftVideoUrl}
                    onChange={(e) => setDraftVideoUrl(e.target.value)}
                    placeholder={copy.videoUrlLabel}
                    className={`${inputBaseClass} ps-8`}
                  />
                </div>
              </div>

              {/* Car Photos Multi-Upload */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] flex items-center gap-1.5">
                    <ImagePlus className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A]" aria-hidden="true" />
                    <span>{copy.photoUploadLabel}</span>
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-[#525866] dark:text-[#A8AFB9]">
                    {draftPhotos.length}/{MAX_PHOTOS_PER_LISTING}
                  </span>
                </div>

                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      acceptDraftPhotoFiles(e.target.files);
                      e.target.value = '';
                    }
                  }}
                />

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setPhotoDragActive(true);
                  }}
                  onDragLeave={() => setPhotoDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setPhotoDragActive(false);
                    if (e.dataTransfer.files?.length) {
                      acceptDraftPhotoFiles(e.dataTransfer.files);
                    }
                  }}
                  className={`rounded-lg border border-dashed p-3 transition-colors ${
                    photoDragActive
                      ? 'border-[#9A5B13] dark:border-[#D69E56] bg-[#FAF7F0] dark:bg-[#221D15]'
                      : 'border-[#CBC9BF] dark:border-[#3A414D] bg-[#FAFAF8] dark:bg-[#121519]'
                  }`}
                >
                  {draftPhotos.length > 0 && (
                    <div className="grid grid-cols-4 gap-2 mb-2.5">
                      {draftPhotos.map((photo, idx) => {
                        const isCover = idx === draftCoverIdx;
                        return (
                          <div
                            key={photo.id}
                            className={`relative group aspect-[4/3] rounded overflow-hidden border-2 ${
                              isCover
                                ? 'border-[#9A5B13] dark:border-[#D69E56]'
                                : 'border-transparent'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setDraftCoverIdx(idx)}
                              title="Set as cover photo"
                              className="w-full h-full block cursor-pointer"
                            >
                              <img
                                src={photo.previewUrl}
                                alt={photo.name}
                                className="w-full h-full object-cover"
                              />
                            </button>
                            {isCover && (
                              <span className="dark-keep-bg dark-keep-text absolute bottom-0.5 start-0.5 px-1 py-0.2 rounded bg-[#121417]/88 text-[#F2C98A] text-[9px] font-semibold leading-tight">
                                {copy.coverTag}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => removeDraftPhoto(idx)}
                              aria-label="Remove photo"
                              className="dark-keep-bg dark-keep-text absolute top-0.5 end-0.5 w-4.5 h-4.5 rounded bg-black/75 text-white inline-flex items-center justify-center opacity-85 hover:opacity-100 cursor-pointer"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {draftPhotos.length < MAX_PHOTOS_PER_LISTING && (
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="w-full py-1.5 text-[11px] font-medium text-[#525866] dark:text-[#B4BCC8] hover:text-[#9A5B13] dark:hover:text-[#F2C98A] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{copy.photoDropHint}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Core Vehicle Identity */}
              <div className="space-y-3 pt-1 border-t border-[#EBEAE4] dark:border-[#262B33]">
                <div>
                  <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                    {copy.titleLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Mercedes-Maybach S680 4MATIC"
                    className={inputBaseClass}
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                      {copy.makeLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={make}
                      onChange={(e) => setMake(e.target.value)}
                      placeholder="Mercedes-Benz"
                      className={inputBaseClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                      {copy.yearLabel}
                    </label>
                    <input
                      type="number"
                      required
                      min={1980}
                      max={2028}
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      className={`${inputBaseClass} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                      {copy.bodyLabel}
                    </label>
                    <select
                      value={bodyStyle}
                      onChange={(e) => setBodyStyle(e.target.value as VehicleBodyStyle)}
                      className={inputBaseClass}
                    >
                      {BODY_STYLES.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4]">
                        {copy.priceLabel}
                      </label>
                      {showLiveDraftPrice && (
                        <span
                          dir="ltr"
                          className="text-[10px] font-mono font-semibold text-[#9A5B13] dark:text-[#F2C98A] tabular-nums"
                        >
                          {formatCurrencyFromInr(liveDraftPriceNum, currency)}
                        </span>
                      )}
                    </div>
                    <input
                      type="number"
                      required
                      min={100000}
                      step={50000}
                      value={priceInrInput}
                      onChange={(e) => setPriceInrInput(e.target.value)}
                      placeholder="32500000"
                      className={`${inputBaseClass} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                      {copy.statusLabel}
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as VehicleSalesStatus)}
                      className={inputBaseClass}
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {copy.statusLabels[st]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Technical Specifications */}
              <div className="space-y-3 pt-1 border-t border-[#EBEAE4] dark:border-[#262B33]">
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                      {copy.mileageLabel}
                    </label>
                    <input
                      type="text"
                      value={mileage}
                      onChange={(e) => setMileage(e.target.value)}
                      placeholder="4,500 km"
                      className={inputBaseClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                      {copy.fuelLabel}
                    </label>
                    <select
                      value={fuelType}
                      onChange={(e) => setFuelType(e.target.value as VehicleFuelType)}
                      className={inputBaseClass}
                    >
                      {FUEL_TYPES.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                      {copy.transLabel}
                    </label>
                    <select
                      value={transmission}
                      onChange={(e) => setTransmission(e.target.value as VehicleTransmission)}
                      className={inputBaseClass}
                    >
                      {TRANSMISSIONS.map((tr) => (
                        <option key={tr} value={tr}>
                          {tr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                      {copy.engineLabel}
                    </label>
                    <input
                      type="text"
                      value={engineSpec}
                      onChange={(e) => setEngineSpec(e.target.value)}
                      placeholder="4.0L Bi-Turbo V8 · 577 hp"
                      className={inputBaseClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                      {copy.locationLabel}
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Bangalore · KA-01"
                      className={inputBaseClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                      {copy.exteriorLabel}
                    </label>
                    <input
                      type="text"
                      value={exteriorColor}
                      onChange={(e) => setExteriorColor(e.target.value)}
                      placeholder="Obsidian Black"
                      className={inputBaseClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                      {copy.interiorLabel}
                    </label>
                    <input
                      type="text"
                      value={interiorTrim}
                      onChange={(e) => setInteriorTrim(e.target.value)}
                      placeholder="Saddle Brown Leather"
                      className={inputBaseClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                    {copy.highlightsLabel}
                  </label>
                  <textarea
                    rows={2}
                    value={highlightsInput}
                    onChange={(e) => setHighlightsInput(e.target.value)}
                    placeholder="180-point QC passed, Full PPF wrap, Single owner, Service history verified"
                    className={`${inputBaseClass} resize-none`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                    {copy.descLabel}
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Condition dossier, import clearance status, bespoke options..."
                    className={`${inputBaseClass} resize-none`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                      {copy.sellerLabel}
                    </label>
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      className={inputBaseClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                      {copy.phoneLabel}
                    </label>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      className={`${inputBaseClass} font-mono tabular-nums`}
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{editingId ? copy.updateBtn : copy.publishBtn}</span>
              </button>
            </form>
          </div>

          {/* RIGHT COLUMN: VIDEO WALKAROUND & CAR DETAILS SECTION */}
          <div className="xl:col-span-7 space-y-5">
            {/* Toolbar: Filter Tabs + Sort + Currency Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Filter vehicle sales"
                className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E8E6DF] dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#2A2E35]"
              >
                {(
                  [
                    { id: 'all', label: copy.filterAll },
                    { id: 'video', label: copy.filterVideo },
                    { id: 'uploaded', label: copy.filterUploaded },
                    { id: 'showroom', label: copy.filterShowroom },
                  ] as const
                ).map((tab) => {
                  const active = filterMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFilterMode(tab.id)}
                      className={`px-3 py-1.5 min-h-[32px] text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-[#252A33] text-[#121417] dark:text-[#F7F7F4] shadow-xs'
                          : 'text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5">
                <select
                  aria-label="Sort vehicle listings"
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as typeof sortMode)}
                  className="px-2.5 py-1.5 min-h-[34px] text-[11px] font-semibold rounded-md bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] border border-[#D9D8D0] dark:border-[#2A2E35] cursor-pointer"
                >
                  <option value="newest">{copy.sortNewest}</option>
                  <option value="price-asc">{copy.sortPriceAsc}</option>
                  <option value="price-desc">{copy.sortPriceDesc}</option>
                </select>
                <CurrencyToggle layoutId="vehicle-sales-currency" compact />
              </div>
            </div>

            {/* Hidden input for quick-attaching a walkaround video to the active car */}
            <input
              ref={quickAttachVideoRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime,video/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleQuickAttachVideo(file);
                e.target.value = '';
              }}
            />

            {/* Featured Video & Car Details Card */}
            {activeListing ? (
              <article className="bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-xl overflow-hidden shadow-xs">
                {/* Media Mode Bar */}
                <div className="px-4 sm:px-5 py-2.5 bg-[#FAFAF8] dark:bg-[#121519] border-b border-[#E3E2DC] dark:border-[#2A2E35] flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#EBEAE4] dark:bg-[#1B1F26] border border-[#D9D8D0]/60 dark:border-[#2E3440]">
                    <button
                      type="button"
                      onClick={() => setStageTab('video')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[30px] text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        stageTab === 'video'
                          ? 'bg-white dark:bg-[#272D37] text-[#121417] dark:text-[#F7F7F4] shadow-xs'
                          : 'text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white'
                      }`}
                    >
                      <Video className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A]" aria-hidden="true" />
                      <span>{copy.videoTab}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStageTab('photos')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[30px] text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        stageTab === 'photos'
                          ? 'bg-white dark:bg-[#272D37] text-[#121417] dark:text-[#F7F7F4] shadow-xs'
                          : 'text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white'
                      }`}
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A]" aria-hidden="true" />
                      <span className="tabular-nums">
                        {copy.photosTab} ({activeListing.photoUrls.length})
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => quickAttachVideoRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[30px] text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2C98A] bg-[#FAF7F0] dark:bg-[#1E1A13] hover:bg-[#9A5B13] hover:text-white dark:hover:bg-[#D69E56] dark:hover:text-[#121417] border border-[#9A5B13]/45 dark:border-[#D69E56]/50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Upload className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>
                        {activeListing.hasCustomVideo ? copy.replaceVideo : copy.attachVideo}
                      </span>
                    </button>
                    {activeListing.hasCustomVideo && (
                      <button
                        type="button"
                        onClick={() => void handleRemoveCustomVideo(activeListing)}
                        title={copy.removeVideo}
                        aria-label={copy.removeVideo}
                        className="w-7.5 h-7.5 inline-flex items-center justify-center rounded-md text-[#525866] dark:text-[#A8AFB9] hover:text-[#B42318] dark:hover:text-[#F87171] hover:bg-[#EBEAE4] dark:hover:bg-[#22262E] transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {quickVideoNotice && (
                  <div
                    role="status"
                    className="px-4 py-2 text-[11px] font-medium text-[#1E6B43] dark:text-[#5BD68D] bg-[#F0FDF4] dark:bg-[#10261A] border-b border-[#86EFAC]/50 dark:border-[#1E6B43]/60"
                  >
                    {quickVideoNotice}
                  </div>
                )}

                {/* 16:9 Primary Video / Photo Theater */}
                <div className="dark-keep-bg dark-keep-text relative aspect-[16/9] bg-[#0B0D10] overflow-hidden">
                  {stageTab === 'video' ? (
                    activeListing.videoObjectUrl ? (
                      <video
                        key={activeListing.videoObjectUrl}
                        src={activeListing.videoObjectUrl}
                        poster={activeListing.coverUrl}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-contain bg-black"
                      />
                    ) : parsedActiveExternalVideo?.kind === 'youtube' ? (
                      <iframe
                        key={parsedActiveExternalVideo.embedUrl}
                        src={parsedActiveExternalVideo.embedUrl}
                        title={`${activeListing.record.title} walkaround video`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        referrerPolicy="strict-origin-when-cross-origin"
                        className="w-full h-full border-0"
                      />
                    ) : parsedActiveExternalVideo?.kind === 'direct' ? (
                      <video
                        key={parsedActiveExternalVideo.src}
                        src={parsedActiveExternalVideo.src}
                        poster={activeListing.coverUrl}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-contain bg-black"
                      />
                    ) : (
                      /* Interactive Multi-Angle Showroom HD Video Reel (when no raw MP4 uploaded yet) */
                      <div className="relative w-full h-full">
                        {activeListing.photoUrls.map((url, idx) => {
                          const isCurrent = idx === reelSlideIdx % activeListing.photoUrls.length;
                          return (
                            <div
                              key={`${activeListing.record.id}-reel-${idx}`}
                              className={`absolute inset-0 transition-opacity duration-700 ${
                                isCurrent ? 'opacity-100' : 'opacity-0 pointer-events-none'
                              }`}
                            >
                              <ResilientImage
                                src={url}
                                alt={`${activeListing.record.title} angle ${idx + 1}`}
                                division="premium-cars"
                                fallbackLabel={activeListing.record.title}
                                className={`w-full h-full object-cover transition-transform duration-[4200ms] ease-linear ${
                                  isCurrent && reelPlaying && !prefersReducedMotion
                                    ? idx % 2 === 0
                                      ? 'scale-110 translate-x-2'
                                      : 'scale-110 -translate-x-2'
                                    : 'scale-100'
                                }`}
                              />
                            </div>
                          );
                        })}

                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/30 pointer-events-none"
                        />

                        {/* Center play trigger overlay when paused */}
                        {!reelPlaying && (
                          <button
                            type="button"
                            onClick={() => setReelPlaying(true)}
                            aria-label={`Play showcase reel — ${activeListing.record.title}`}
                            className="absolute inset-0 flex items-center justify-center group cursor-pointer"
                          >
                            <span className="w-16 h-16 rounded-full bg-[#121417]/82 group-hover:bg-[#D69E56] border border-[#F2C98A]/70 text-[#F2C98A] group-hover:text-[#121417] inline-flex items-center justify-center transition-all shadow-2xl group-hover:scale-105">
                              <Play className="w-7 h-7 ms-0.5 fill-current" aria-hidden="true" />
                            </span>
                          </button>
                        )}

                        {/* Bottom Reel Transport Controls */}
                        <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4 space-y-2 z-10">
                          <div className="flex items-center gap-1.5">
                            {activeListing.photoUrls.map((_, idx) => {
                              const activeIdx = reelSlideIdx % activeListing.photoUrls.length;
                              const fillPct =
                                idx < activeIdx ? 100 : idx === activeIdx ? reelProgress : 0;
                              return (
                                <button
                                  key={`bar-${idx}`}
                                  type="button"
                                  aria-label={`Jump to angle ${idx + 1}`}
                                  onClick={() => {
                                    setReelSlideIdx(idx);
                                    setReelProgress(0);
                                  }}
                                  className="flex-1 h-1.5 rounded-full bg-white/25 overflow-hidden cursor-pointer"
                                >
                                  <span
                                    className="block h-full bg-[#D69E56] transition-[width] duration-75"
                                    style={{ width: `${fillPct}%` }}
                                  />
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex items-center justify-between gap-3 text-[11px] text-[#E5E7EB]">
                            <div className="flex items-center gap-2 min-w-0">
                              <button
                                type="button"
                                onClick={() => setReelPlaying((p) => !p)}
                                className="w-7 h-7 rounded-md bg-white/14 hover:bg-white/24 inline-flex items-center justify-center text-white shrink-0 cursor-pointer"
                                aria-label={reelPlaying ? 'Pause reel' : 'Play reel'}
                              >
                                {reelPlaying ? (
                                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : (
                                  <Play className="w-3.5 h-3.5 ms-0.5" aria-hidden="true" />
                                )}
                              </button>
                              <span className="truncate text-[#E5E7EB]/90">
                                {copy.showroomReelHint}
                              </span>
                            </div>
                            <span className="font-mono tabular-nums text-[#F2C98A] shrink-0">
                              0{(reelSlideIdx % activeListing.photoUrls.length) + 1}/0
                              {activeListing.photoUrls.length}
                            </span>
                          </div>
                        </div>
                      </div>
                    )
                  ) : (
                    /* Photo Gallery Viewer */
                    <div className="relative w-full h-full">
                      <ResilientImage
                        src={
                          activeListing.photoUrls[
                            activePhotoIdx % activeListing.photoUrls.length
                          ]
                        }
                        alt={`${activeListing.record.title} photo ${activePhotoIdx + 1}`}
                        division="premium-cars"
                        fallbackLabel={activeListing.record.title}
                        className="w-full h-full object-cover"
                      />
                      {activeListing.photoUrls.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setActivePhotoIdx(
                                (i) =>
                                  (i - 1 + activeListing.photoUrls.length) %
                                  activeListing.photoUrls.length
                              )
                            }
                            aria-label="Previous photo"
                            className="absolute start-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/65 hover:bg-black/85 text-white border border-white/20 inline-flex items-center justify-center cursor-pointer"
                          >
                            <ChevronLeft className="w-4.5 h-4.5 rtl:rotate-180" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setActivePhotoIdx((i) => (i + 1) % activeListing.photoUrls.length)
                            }
                            aria-label="Next photo"
                            className="absolute end-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/65 hover:bg-black/85 text-white border border-white/20 inline-flex items-center justify-center cursor-pointer"
                          >
                            <ChevronRight className="w-4.5 h-4.5 rtl:rotate-180" />
                          </button>
                        </>
                      )}
                      <div className="absolute bottom-3 end-3 px-2.5 py-1 rounded bg-black/72 text-[11px] font-mono tabular-nums text-white border border-white/15">
                        {activePhotoIdx + 1} / {activeListing.photoUrls.length}
                      </div>
                    </div>
                  )}
                </div>

                {/* Thumbnail Strip when viewing photos and multiple exist */}
                {stageTab === 'photos' && activeListing.photoUrls.length > 1 && (
                  <div className="px-4 py-2.5 bg-[#FAFAF8] dark:bg-[#121519] border-b border-[#E3E2DC] dark:border-[#2A2E35] flex items-center gap-2 overflow-x-auto">
                    {activeListing.photoUrls.map((url, idx) => (
                      <button
                        key={`thumb-${idx}`}
                        type="button"
                        onClick={() => setActivePhotoIdx(idx)}
                        className={`w-16 h-11 rounded overflow-hidden shrink-0 border-2 transition-opacity cursor-pointer ${
                          idx === activePhotoIdx
                            ? 'border-[#9A5B13] dark:border-[#D69E56] opacity-100'
                            : 'border-transparent opacity-65 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={url}
                          alt={`Thumbnail ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}

                {/* Car Details Dossier Body */}
                <div className="p-5 sm:p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                        <span className="font-mono tabular-nums text-[#525866] dark:text-[#A8AFB9]">
                          {activeListing.record.referenceCode}
                        </span>
                        <span aria-hidden="true" className="text-[#8E95A2]">
                          ·
                        </span>
                        <span className="font-semibold text-[#9A5B13] dark:text-[#F2C98A]">
                          {activeListing.record.make}
                        </span>
                        <span aria-hidden="true" className="text-[#8E95A2]">
                          ·
                        </span>
                        <span className={`font-semibold ${statusTone(activeListing.record.status)}`}>
                          {copy.statusLabels[activeListing.record.status]}
                        </span>
                        {activeListing.record.isUserUploaded && (
                          <>
                            <span aria-hidden="true" className="text-[#8E95A2]">
                              ·
                            </span>
                            <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                              {copy.uploadedBadge}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                        {activeListing.record.year} {activeListing.record.title}
                      </h3>
                    </div>

                    <div className="sm:text-end shrink-0">
                      <div
                        dir="ltr"
                        className="font-mono text-xl sm:text-2xl font-bold text-[#9A5B13] dark:text-[#F2C98A] tabular-nums"
                      >
                        {formatCurrencyFromInr(activeListing.record.priceInr, currency)}
                      </div>
                      {currency !== 'INR' && (
                        <div
                          dir="ltr"
                          className="text-[11px] font-mono text-[#525866] dark:text-[#A8AFB9] tabular-nums"
                        >
                          Base {formatCurrencyFromInr(activeListing.record.priceInr, 'INR')}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 8-Cell Crisp Technical Car Details Grid */}
                  <div>
                    <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#525866] dark:text-[#A8AFB9] mb-2.5">
                      {copy.specsHeading}
                    </h4>
                    <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {[
                        {
                          label: copy.specLabels.year,
                          value: String(activeListing.record.year),
                          Icon: Calendar,
                        },
                        {
                          label: copy.specLabels.mileage,
                          value: activeListing.record.mileage,
                          Icon: Gauge,
                        },
                        {
                          label: copy.specLabels.fuel,
                          value: activeListing.record.fuelType,
                          Icon: Fuel,
                        },
                        {
                          label: copy.specLabels.transmission,
                          value: activeListing.record.transmission,
                          Icon: Settings2,
                        },
                        {
                          label: copy.specLabels.engine,
                          value: activeListing.record.engineSpec,
                          Icon: ShieldCheck,
                        },
                        {
                          label: copy.specLabels.body,
                          value: activeListing.record.bodyStyle,
                          Icon: Car,
                        },
                        {
                          label: copy.specLabels.colors,
                          value: `${activeListing.record.exteriorColor} / ${activeListing.record.interiorTrim}`,
                          Icon: Palette,
                        },
                        {
                          label: copy.specLabels.location,
                          value: activeListing.record.location,
                          Icon: MapPin,
                        },
                      ].map(({ label, value, Icon }) => (
                        <div
                          key={label}
                          className="rounded-lg bg-[#FAFAF8] dark:bg-[#121519] border border-[#EBEAE4] dark:border-[#262B33] p-2.5 min-w-0"
                        >
                          <dt className="flex items-center gap-1 text-[10px] text-[#525866] dark:text-[#A8AFB9] mb-0.5 truncate">
                            <Icon className="w-3 h-3 text-[#9A5B13] dark:text-[#F2C98A] shrink-0" aria-hidden="true" />
                            <span className="truncate">{label}</span>
                          </dt>
                          <dd className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] leading-snug break-words tabular-nums">
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  {/* Condition Notes & Verified Highlights */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-3 border-t border-[#EBEAE4] dark:border-[#262B33]">
                    <div className="md:col-span-6 space-y-1.5">
                      <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#525866] dark:text-[#A8AFB9]">
                        {copy.notesHeading}
                      </h4>
                      <p className="text-xs text-[#4B515C] dark:text-[#CBD1DB] leading-relaxed">
                        {activeListing.record.description}
                      </p>
                      <p className="text-[11px] text-[#525866] dark:text-[#A8AFB9] pt-1 font-mono tabular-nums">
                        {activeListing.record.contactName} · {activeListing.record.contactPhone}
                      </p>
                    </div>
                    <div className="md:col-span-6 space-y-1.5">
                      <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#525866] dark:text-[#A8AFB9]">
                        {copy.highlightsHeading}
                      </h4>
                      <ul className="space-y-1.5">
                        {activeListing.record.highlights.map((hl) => (
                          <li
                            key={hl}
                            className="flex items-start gap-2 text-xs text-[#4B515C] dark:text-[#DCE0E8]"
                          >
                            <Check
                              className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{hl}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Primary Action Row */}
                  <div className="pt-4 border-t border-[#EBEAE4] dark:border-[#262B33] flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {activeListing.record.status === 'sold' ? (
                        <button
                          type="button"
                          onClick={() =>
                            setAlertTarget({
                              id: activeListing.record.id,
                              referenceCode: activeListing.record.referenceCode,
                              title: activeListing.record.title,
                              subtitle: `${activeListing.record.year} ${activeListing.record.make} · ${activeListing.record.bodyStyle} · ${activeListing.record.location}`,
                              image: activeListing.coverUrl,
                              imageAlt: activeListing.record.title,
                              priceLabel: formatCurrencyFromInr(
                                activeListing.record.priceInr,
                                currency
                              ),
                            })
                          }
                          className={`dark-keep-bg dark-keep-text inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[38px] text-xs font-semibold text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                            savedAlerts[activeListing.record.id]
                              ? 'bg-[#145C36] hover:bg-[#0F492A]'
                              : 'bg-[#9A5B13] hover:bg-[#7F4A0E]'
                          }`}
                        >
                          {savedAlerts[activeListing.record.id] ? (
                            <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <Bell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            {savedAlerts[activeListing.record.id]
                              ? language === 'hi'
                                ? 'अलर्ट सक्रिय · प्रबंधित करें'
                                : language === 'ar'
                                  ? 'التنبيه نشط · إدارة'
                                  : 'Alert Active · Manage'
                              : language === 'hi'
                                ? 'उपलब्ध होने पर सूचित करें'
                                : language === 'ar'
                                  ? 'أبلغني عند التوفر'
                                  : 'Notify me when available'}
                          </span>
                        </button>
                      ) : (
                        <>
                          {onBookVehicle && (
                            <button
                              type="button"
                              onClick={() => {
                                const rec = activeListing.record;
                                const estimatedDaily = Math.min(
                                  Math.max(Math.round((rec.priceInr * 0.0032) / 1000) * 1000, 18_000),
                                  120_000
                                );
                                onBookVehicle({
                                  id: rec.id,
                                  referenceCode: rec.referenceCode,
                                  title: `${rec.year} ${rec.title}`,
                                  subtitle: `${rec.make} · ${rec.bodyStyle} · ${rec.location}`,
                                  location: rec.location,
                                  image: activeListing.coverUrl,
                                  imageAlt: rec.title,
                                  vehiclePriceInr: rec.priceInr,
                                  dailyRentalInr: estimatedDaily,
                                  isRentalPackage: false,
                                });
                              }}
                              className="dark-keep-bg dark-keep-text inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[38px] text-xs font-semibold text-white bg-[#9A5B13] hover:bg-[#7E490D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                            >
                              <CreditCard className="w-3.5 h-3.5 text-[#FCE3B8] shrink-0" aria-hidden="true" />
                              <span>
                                {language === 'hi'
                                  ? 'बुक करें (कार्ड / UPI)'
                                  : language === 'ar'
                                    ? 'احجز الآن (بطاقة / UPI)'
                                    : 'Book Now · Card / UPI'}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleInquireActive(activeListing)}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[38px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#272B30] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>{copy.inquireBtn}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </button>
                        </>
                      )}

                      <a
                        href={PREMIUM_CARS_CONTACT.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="dark-keep-bg dark-keep-text inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[38px] text-xs font-semibold text-white bg-[#126032] hover:bg-[#0D4A26] rounded-md transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>WhatsApp</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </a>

                      <button
                        type="button"
                        onClick={() => handleCopySummary(activeListing)}
                        className="inline-flex items-center gap-1.5 px-3 py-2.5 min-h-[38px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#FAFAF8] dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copiedId === activeListing.record.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D]" />
                            <span>{copy.copied}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A]" />
                            <span>{copy.copySummary}</span>
                          </>
                        )}
                      </button>

                      {onToggleCompareVehicle && (
                        <button
                          type="button"
                          onClick={() => onToggleCompareVehicle(activeListing.record.id)}
                          aria-pressed={comparedVehicleIds.includes(activeListing.record.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2.5 min-h-[38px] text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            comparedVehicleIds.includes(activeListing.record.id)
                              ? 'bg-[#FAF7F0] dark:bg-[#24201A] text-[#9A5B13] dark:text-[#F2C98A] border-[#9A5B13] dark:border-[#D69E56]'
                              : 'bg-[#FAFAF8] dark:bg-[#1E2228] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                          }`}
                        >
                          {comparedVehicleIds.includes(activeListing.record.id) ? (
                            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <Scale className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A] shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            {comparedVehicleIds.includes(activeListing.record.id)
                              ? compareCopy.addedLabel
                              : compareCopy.addLabel}
                          </span>
                        </button>
                      )}
                    </div>

                    {activeListing.record.isUserUploaded && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(activeListing.record)}
                          className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[36px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A]" />
                          <span>{copy.editBtn}</span>
                        </button>

                        {confirmDeleteId === activeListing.record.id ? (
                          <button
                            type="button"
                            onClick={() => void handleDeleteListing(activeListing.record.id)}
                            className="dark-keep-bg dark-keep-text inline-flex items-center gap-1 px-2.5 py-2 min-h-[36px] text-xs font-semibold text-white bg-[#B42318] hover:bg-[#912018] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{copy.confirmDelete}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(activeListing.record.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[36px] text-xs font-semibold text-[#B42318] dark:text-[#F87171] bg-white dark:bg-[#1E2228] border border-[#FCA5A5]/60 dark:border-[#7F1D1D] hover:bg-[#FEF2F2] dark:hover:bg-[#2A1517] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{copy.deleteBtn}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ) : (
              <div className="bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-xl p-10 text-center space-y-2">
                <Film className="w-7 h-7 text-[#9A5B13] dark:text-[#F2C98A] mx-auto" />
                <p className="text-sm font-semibold text-[#121417] dark:text-[#F7F7F4]">
                  {language === 'hi'
                    ? 'इस फ़िल्टर में कोई वाहन नहीं मिला।'
                    : language === 'ar'
                      ? 'لا توجد مركبات مطابقة لهذا الفلتر.'
                      : 'No vehicle listings match this filter yet.'}
                </p>
                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className="text-xs font-semibold text-[#9A5B13] dark:text-[#F2C98A] underline underline-offset-4 cursor-pointer"
                >
                  {copy.filterAll}
                </button>
              </div>
            )}

            {/* Selectable Vehicle Sales Inventory Queue */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                  {copy.inventoryHeading}
                </h4>
                <span className="text-[11px] font-mono tabular-nums text-[#525866] dark:text-[#A8AFB9]">
                  {filteredListings.length}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredListings.map((entry) => {
                  const rec = entry.record;
                  const isSelected = activeListing?.record.id === rec.id;
                  const isCompared = comparedVehicleIds.includes(rec.id);
                  return (
                    <div
                      key={rec.id}
                      className={`relative flex items-stretch gap-3 p-2.5 rounded-lg border transition-all ${
                        isSelected
                          ? 'bg-[#FAF7F0] dark:bg-[#1D1B17] border-[#9A5B13] dark:border-[#D69E56] shadow-xs'
                          : 'bg-white dark:bg-[#16191D] border-[#E3E2DC] dark:border-[#2A2E35] hover:border-[#9A5B13]/60 dark:hover:border-[#D69E56]/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveId(rec.id);
                          setStageTab('video');
                        }}
                        className="text-start flex items-stretch gap-3 flex-1 min-w-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-md"
                      >
                        <div className="relative w-24 h-18 rounded-md overflow-hidden bg-[#121417] shrink-0">
                          <ResilientImage
                            src={entry.coverUrl}
                            alt={rec.title}
                            division="premium-cars"
                            fallbackLabel={rec.title}
                            className="w-full h-full object-cover"
                          />
                          <span className="dark-keep-bg dark-keep-text absolute bottom-1 start-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/78 text-[9px] font-semibold text-[#F2C98A]">
                            <Play className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                            <span>
                              {entry.hasCustomVideo
                                ? entry.videoDurationSec
                                  ? formatVideoDuration(entry.videoDurationSec)
                                  : copy.customVideoTag
                                : copy.reelTag}
                            </span>
                          </span>
                        </div>

                        <div className="min-w-0 flex-1 flex flex-col justify-between py-0.5">
                          <div className="pe-6">
                            <div className="flex items-center gap-1.5 text-[10px] text-[#525866] dark:text-[#A8AFB9] truncate">
                              <span className="font-mono tabular-nums">{rec.year}</span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{rec.make}</span>
                              {rec.isUserUploaded && (
                                <Star
                                  className="w-2.5 h-2.5 text-[#9A5B13] dark:text-[#F2C98A] fill-current shrink-0"
                                  aria-label={copy.uploadedBadge}
                                />
                              )}
                            </div>
                            <div className="text-xs font-bold text-[#121417] dark:text-[#F7F7F4] truncate leading-snug">
                              {rec.title}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-[#525866] dark:text-[#A8AFB9] truncate">
                              {rec.mileage} · {rec.fuelType}
                            </span>
                            <span
                              dir="ltr"
                              className="font-mono font-bold text-[#9A5B13] dark:text-[#F2C98A] tabular-nums shrink-0"
                            >
                              {formatCurrencyFromInr(rec.priceInr, currency)}
                            </span>
                          </div>
                        </div>
                      </button>

                      {onToggleCompareVehicle && (
                        <button
                          type="button"
                          onClick={() => onToggleCompareVehicle(rec.id)}
                          aria-pressed={isCompared}
                          aria-label={`${isCompared ? compareCopy.addedLabel : compareCopy.addLabel} — ${rec.title}`}
                          title={isCompared ? compareCopy.addedLabel : compareCopy.addLabel}
                          className={`absolute top-2 end-2 w-6 h-6 inline-flex items-center justify-center rounded border transition-colors cursor-pointer ${
                            isCompared
                              ? 'bg-[#9A5B13] text-white border-[#9A5B13] dark:bg-[#D69E56] dark:text-[#121417] dark:border-[#D69E56]'
                              : 'bg-[#FAF9F5] dark:bg-[#1E2228] text-[#525866] dark:text-[#A8AFB9] border-[#DCDAD2] dark:border-[#343942] hover:border-[#9A5B13] hover:text-[#9A5B13]'
                          }`}
                        >
                          {isCompared ? (
                            <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
                          ) : (
                            <Scale className="w-3 h-3" aria-hidden="true" />
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
      <VehicleStockAlertModal vehicle={alertTarget} onClose={() => setAlertTarget(null)} />
    </section>
  );
}
