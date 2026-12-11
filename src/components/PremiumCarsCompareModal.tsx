import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Award,
  CarFront,
  Check,
  Copy,
  CreditCard,
  Fuel,
  Gauge,
  MapPin,
  Plus,
  RotateCcw,
  Scale,
  Settings2,
  ShieldCheck,
  Timer,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CatalogItem, PREMIUM_CARS_CONTACT } from '../data/enterpriseData';
import { useCurrency } from '../currency/CurrencyContext';
import { useLanguage } from '../i18n/LanguageContext';
import { CarBookingTarget } from '../utils/carBookingTypes';
import { formatCurrencyFromInr, formatEstimateRange } from '../utils/currency';
import {
  ComparableVehicle,
  DEFAULT_COMPARED_VEHICLE_IDS,
  VEHICLE_COMPARE_PRESETS,
  computeComparisonLeaders,
} from '../utils/vehicleCompareCatalog';
import { CurrencyToggle } from './CurrencyToggle';
import { ResilientImage } from './ResilientImage';
import { PREMIUM_CARS_COMPARE_COPY } from './premiumCarsCompareCopy';

export const MAX_COMPARED_VEHICLES = 4;

interface PremiumCarsCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  allVehicles: ComparableVehicle[];
  selectedIds: string[];
  onChangeSelectedIds: (nextIds: string[]) => void;
  onBookCar: (target: CarBookingTarget) => void;
  onInquireVehicle: (item: CatalogItem) => void;
}

export function PremiumCarsCompareModal({
  isOpen,
  onClose,
  allVehicles,
  selectedIds,
  onChangeSelectedIds,
  onBookCar,
  onInquireVehicle,
}: PremiumCarsCompareModalProps) {
  const { language, t } = useLanguage();
  const { currency } = useCurrency();
  const prefersReducedMotion = useReducedMotion();
  const copy = PREMIUM_CARS_COMPARE_COPY[language] ?? PREMIUM_CARS_COMPARE_COPY.en;
  const dir = language === 'ar' ? 'rtl' : 'ltr';

  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const vehicleMap = useMemo(() => {
    const map = new Map<string, ComparableVehicle>();
    for (const v of allVehicles) {
      map.set(v.id, v);
    }
    return map;
  }, [allVehicles]);

  const selectedVehicles = useMemo(
    () =>
      selectedIds
        .map((id) => vehicleMap.get(id))
        .filter((v): v is ComparableVehicle => Boolean(v))
        .slice(0, MAX_COMPARED_VEHICLES),
    [selectedIds, vehicleMap]
  );

  const selectedIdSet = useMemo(
    () => new Set(selectedVehicles.map((v) => v.id)),
    [selectedVehicles]
  );

  const groupedVehicles = useMemo(() => {
    const uploaded: ComparableVehicle[] = [];
    const showroom: ComparableVehicle[] = [];
    const catalog: ComparableVehicle[] = [];
    for (const v of allVehicles) {
      if (v.source === 'uploaded') uploaded.push(v);
      else if (v.source === 'showroom') showroom.push(v);
      else catalog.push(v);
    }
    return { uploaded, showroom, catalog };
  }, [allVehicles]);

  const leaders = useMemo(
    () => computeComparisonLeaders(selectedVehicles),
    [selectedVehicles]
  );

  const canAddMore =
    selectedVehicles.length < MAX_COMPARED_VEHICLES &&
    selectedVehicles.length < allVehicles.length;

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 40);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [isOpen, onClose]);

  const handleSwapVehicle = (slotIndex: number, nextId: string) => {
    if (!nextId) return;
    const next = [...selectedVehicles.map((v) => v.id)];
    const existingIdx = next.indexOf(nextId);
    if (existingIdx !== -1 && existingIdx !== slotIndex) {
      const currentAtSlot = next[slotIndex];
      next[slotIndex] = nextId;
      next[existingIdx] = currentAtSlot;
    } else {
      next[slotIndex] = nextId;
    }
    onChangeSelectedIds(next);
  };

  const handleAddVehicle = (nextId: string) => {
    if (!nextId || selectedIdSet.has(nextId)) return;
    const next = [...selectedVehicles.map((v) => v.id), nextId].slice(0, MAX_COMPARED_VEHICLES);
    onChangeSelectedIds(next);
  };

  const handleRemoveVehicle = (targetId: string) => {
    onChangeSelectedIds(selectedVehicles.map((v) => v.id).filter((id) => id !== targetId));
  };

  const handleResetDefault = () => {
    setOnlyDifferences(false);
    const validDefaults = DEFAULT_COMPARED_VEHICLE_IDS.filter((id) => vehicleMap.has(id));
    onChangeSelectedIds(
      validDefaults.length > 0 ? validDefaults : allVehicles.slice(0, 3).map((v) => v.id)
    );
  };

  const handleApplyPreset = (presetIds: string[]) => {
    const valid = presetIds.filter((id) => vehicleMap.has(id)).slice(0, MAX_COMPARED_VEHICLES);
    if (valid.length > 0) {
      onChangeSelectedIds(valid);
    }
  };

  const formatVehiclePrice = (vehicle: ComparableVehicle) => {
    if (vehicle.priceMaxInr && vehicle.priceMaxInr > vehicle.priceInr) {
      return formatEstimateRange(
        { minInr: vehicle.priceInr, maxInr: vehicle.priceMaxInr },
        currency
      );
    }
    return formatCurrencyFromInr(vehicle.priceInr, currency);
  };

  const handleCopySummary = () => {
    if (selectedVehicles.length === 0) return;
    const lines: string[] = [
      `Mahi Group — Premium Cars Comparison (${currency})`,
      `Desk: ${PREMIUM_CARS_CONTACT.name} (${PREMIUM_CARS_CONTACT.phoneDisplay})`,
      '------------------------------------------------------------',
    ];
    for (const v of selectedVehicles) {
      lines.push(
        `${v.title} [${v.referenceCode}]`,
        `  Price: ${formatVehiclePrice(v)}`,
        `  Horsepower: ${v.horsepower} hp (${v.torqueLabel})`,
        `  Transmission: ${v.transmission}`,
        `  Seating: ${v.seatingCapacity} Seats (${v.seatingLayout})`,
        `  Engine: ${v.engine} · ${v.fuelType} · ${v.drivetrain}`,
        `  Status: ${v.availability} · ${v.mileage}`,
        ''
      );
    }
    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {});
    setCopiedSummary(true);
    window.setTimeout(() => setCopiedSummary(false), 2000);
  };

  const sourceLabel = (src: ComparableVehicle['source']) => {
    if (src === 'showroom') return copy.sourceShowroom;
    if (src === 'uploaded') return copy.sourceUploaded;
    return copy.sourceCatalog;
  };

  const isRowDifferent = (values: string[]) => {
    if (!onlyDifferences || selectedVehicles.length < 2) return true;
    return new Set(values.map((val) => val.trim().toLowerCase())).size > 1;
  };

  const showPricingRow = isRowDifferent(selectedVehicles.map((v) => String(v.priceInr)));
  const showHpRow = isRowDifferent(selectedVehicles.map((v) => String(v.horsepower)));
  const showTransmissionRow = isRowDifferent(selectedVehicles.map((v) => v.transmission));
  const showSeatingRow = isRowDifferent(
    selectedVehicles.map((v) => `${v.seatingCapacity}-${v.seatingLayout}`)
  );

  const showEngineRow = isRowDifferent(selectedVehicles.map((v) => v.engine));
  const showSprintRow = isRowDifferent(selectedVehicles.map((v) => v.zeroToHundred));
  const showFuelDriveRow = isRowDifferent(
    selectedVehicles.map((v) => `${v.fuelType}|${v.drivetrain}`)
  );
  const showBodyYearRow = isRowDifferent(selectedVehicles.map((v) => `${v.bodyStyle}|${v.year}`));
  const showOdometerRow = isRowDifferent(
    selectedVehicles.map((v) => `${v.mileage}|${v.availability}`)
  );
  const showLocationRow = isRowDifferent(selectedVehicles.map((v) => v.location));

  const anyTechnicalVisible =
    showEngineRow ||
    showSprintRow ||
    showFuelDriveRow ||
    showBodyYearRow ||
    showOdometerRow ||
    showLocationRow;

  const totalCols = selectedVehicles.length + (canAddMore ? 1 : 0) + 1;

  const isPresetActive = (presetIds: string[]) => {
    const valid = presetIds.filter((id) => vehicleMap.has(id));
    if (valid.length !== selectedVehicles.length) return false;
    return valid.every((id, idx) => selectedVehicles[idx]?.id === id);
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="premium-cars-compare-title"
          dir={dir}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] flex items-center justify-center p-2.5 sm:p-5 bg-black/75 backdrop-blur-[3px] print:hidden"
        >
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, y: 16, scale: 0.985 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 10, scale: 0.99 }
            }
            transition={{
              duration: prefersReducedMotion ? 0 : 0.24,
              ease: [0.22, 1, 0.36, 1],
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[1220px] max-h-[92vh] flex flex-col rounded-xl bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] shadow-2xl overflow-hidden"
          >
            {/* Header Bar */}
            <header className="px-4 sm:px-6 py-4 bg-[#FAF9F5] dark:bg-[#121519] border-b border-[#E3E2DC] dark:border-[#2A2E35] space-y-3 shrink-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.11em] text-[#9A5B13] dark:text-[#F2B766]">
                    <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{copy.kicker}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums normal-case tracking-normal">
                      {selectedVehicles.length}/{MAX_COMPARED_VEHICLES} {copy.countSuffix}
                    </span>
                  </div>
                  <h2
                    id="premium-cars-compare-title"
                    className="font-display text-lg sm:text-2xl font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight"
                  >
                    {copy.title}
                  </h2>
                  <p className="text-xs text-[#525866] dark:text-[#B4BCC8] max-w-2xl leading-relaxed">
                    {copy.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <CurrencyToggle layoutId="premium-cars-compare-currency" compact />

                  {selectedVehicles.length >= 2 && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={onlyDifferences}
                      onClick={() => setOnlyDifferences((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                        onlyDifferences
                          ? 'bg-[#FAF7F0] dark:bg-[#24201A] text-[#9A5B13] dark:text-[#F2B766] border-[#9A5B13] dark:border-[#D69E56]'
                          : 'bg-white dark:bg-[#1E2228] text-[#4B515C] dark:text-[#CBD1DB] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                      }`}
                    >
                      <Check
                        className={`w-3.5 h-3.5 transition-opacity ${
                          onlyDifferences ? 'opacity-100' : 'opacity-35'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{copy.onlyDiffs}</span>
                    </button>
                  )}

                  {selectedVehicles.length > 0 && (
                    <button
                      type="button"
                      onClick={handleCopySummary}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#1E2228] text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                    >
                      {copiedSummary ? (
                        <>
                          <Check
                            className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D]"
                            aria-hidden="true"
                          />
                          <span className="text-[#1E6B43] dark:text-[#5BD68D]">{copy.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy
                            className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]"
                            aria-hidden="true"
                          />
                          <span className="hidden sm:inline">{copy.copySummary}</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleResetDefault}
                    title={copy.reset}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#1E2228] text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white hover:border-[#9A5B13] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{copy.reset}</span>
                  </button>

                  <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={onClose}
                    aria-label={copy.close}
                    className="w-10 h-10 inline-flex items-center justify-center rounded-md text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white hover:bg-[#EBEAE4] dark:hover:bg-[#22262E] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Quick Preset Match Strip */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E8E6DF] dark:border-[#232730]">
                <span className="text-[11px] font-medium text-[#525866] dark:text-[#A8AFB9] me-1">
                  {copy.presetsLabel}
                </span>
                {VEHICLE_COMPARE_PRESETS.map((preset) => {
                  const active = isPresetActive(preset.vehicleIds);
                  const label =
                    language === 'hi'
                      ? preset.labelHi
                      : language === 'ar'
                        ? preset.labelAr
                        : preset.labelEn;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleApplyPreset(preset.vehicleIds)}
                      className={`px-2.5 py-1 min-h-[30px] text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#121417] text-[#F7F7F4] border-[#121417] dark:bg-[#D69E56] dark:text-[#121417] dark:border-[#D69E56]'
                          : 'bg-white dark:bg-[#191D23] text-[#4B515C] dark:text-[#CBD1DB] border-[#DCDAD2] dark:border-[#2E343E] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </header>

            {/* Scrollable Comparison Body */}
            {selectedVehicles.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-4 bg-[#FAF9F5]/40 dark:bg-[#121519]/40">
                <CarFront
                  className="w-10 h-10 text-[#9A5B13] dark:text-[#F2B766]"
                  aria-hidden="true"
                />
                <div className="space-y-1 max-w-md">
                  <h3 className="font-display text-lg font-bold text-[#121417] dark:text-[#F7F7F4]">
                    {copy.emptyTitle}
                  </h3>
                  <p className="text-xs text-[#525866] dark:text-[#B4BCC8]">
                    {copy.emptySubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetDefault}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-md text-xs font-semibold text-white bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:text-[#121417] dark:hover:bg-[#E5B06B] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.loadDefault}</span>
                </button>
              </div>
            ) : (
              <div className="flex-1 overflow-auto">
                <table className="w-full min-w-[740px] border-collapse text-start text-xs">
                  {/* Sticky Vehicle Cards Header Row */}
                  <thead className="sticky top-0 z-20 bg-white dark:bg-[#16191D] border-b border-[#E3E2DC] dark:border-[#2A2E35] shadow-xs">
                    <tr>
                      <th
                        scope="col"
                        className="w-44 sm:w-48 p-4 text-start align-bottom font-semibold text-[#525866] dark:text-[#A8AFB9] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]"
                      >
                        <div className="text-[11px] uppercase tracking-[0.08em] text-[#9A5B13] dark:text-[#F2B766] font-semibold">
                          {copy.rowVehicle}
                        </div>
                        <div className="text-[11px] font-normal text-[#6B7280] dark:text-[#8E95A2] mt-1">
                          {allVehicles.length} {copy.countSuffix}
                        </div>
                      </th>

                      {selectedVehicles.map((vehicle, slotIdx) => (
                        <th
                          key={vehicle.id}
                          scope="col"
                          className="p-3.5 sm:p-4 text-start align-top min-w-[215px] w-[240px] border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="text-[11px] font-mono tabular-nums text-[#9A5B13] dark:text-[#F2B766] font-semibold truncate">
                              {vehicle.referenceCode}
                              <span
                                aria-hidden="true"
                                className="mx-1.5 text-[#9CA3AF] dark:text-[#5C6470]"
                              >
                                ·
                              </span>
                              <span className="font-sans font-medium text-[#525866] dark:text-[#A8AFB9]">
                                {sourceLabel(vehicle.source)}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveVehicle(vehicle.id)}
                              aria-label={`${copy.removeAria}: ${vehicle.title}`}
                              className="w-6 h-6 inline-flex items-center justify-center rounded text-[#6B7280] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-white hover:bg-[#EBEAE4] dark:hover:bg-[#22262E] transition-colors shrink-0 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="relative w-full aspect-[16/10] rounded-md overflow-hidden bg-[#EBEAE4] dark:bg-[#1E2228] border border-[#E3E2DC] dark:border-[#2A2E35] mb-2.5">
                            <ResilientImage
                              src={vehicle.image}
                              alt={vehicle.imageAlt}
                              division="premium-cars"
                              fallbackLabel={vehicle.shortTitle}
                              className="w-full h-full object-cover"
                            />
                          </div>

                          <div className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4] leading-snug line-clamp-2 min-h-[2.4rem]">
                            {vehicle.shortTitle}
                          </div>
                          <div className="text-[11px] font-normal text-[#525866] dark:text-[#A8AFB9] mt-0.5 truncate">
                            <span className="font-mono tabular-nums">{vehicle.year}</span>
                            <span aria-hidden="true" className="mx-1">
                              ·
                            </span>
                            <span>{vehicle.bodyStyle}</span>
                          </div>

                          {/* Inline Swap Selector */}
                          <div className="mt-2.5">
                            <label className="sr-only" htmlFor={`swap-vehicle-${slotIdx}`}>
                              {copy.swapAria} {slotIdx + 1}
                            </label>
                            <select
                              id={`swap-vehicle-${slotIdx}`}
                              value={vehicle.id}
                              onChange={(e) => handleSwapVehicle(slotIdx, e.target.value)}
                              className="w-full px-2.5 py-1.5 min-h-[32px] text-[11px] font-medium rounded-md bg-[#FAF9F5] dark:bg-[#121519] text-[#121417] dark:text-[#E5E8ED] border border-[#DCDAD2] dark:border-[#303640] hover:border-[#9A5B13] dark:hover:border-[#D69E56] focus:outline-none focus:border-[#9A5B13] cursor-pointer"
                            >
                              {groupedVehicles.uploaded.length > 0 && (
                                <optgroup label={copy.groupUploaded}>
                                  {groupedVehicles.uploaded.map((opt) => (
                                    <option key={opt.id} value={opt.id}>
                                      {opt.year} {opt.shortTitle} ({opt.horsepower} hp)
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                              <optgroup label={copy.groupShowroom}>
                                {groupedVehicles.showroom.map((opt) => (
                                  <option key={opt.id} value={opt.id}>
                                    {opt.year} {opt.shortTitle} ({opt.horsepower} hp)
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup label={copy.groupCatalog}>
                                {groupedVehicles.catalog.map((opt) => (
                                  <option key={opt.id} value={opt.id}>
                                    {opt.year} {opt.shortTitle} ({opt.horsepower} hp)
                                  </option>
                                ))}
                              </optgroup>
                            </select>
                          </div>
                        </th>
                      ))}

                      {canAddMore && (
                        <th
                          scope="col"
                          className="p-3.5 sm:p-4 text-start align-middle min-w-[205px] w-[220px] bg-[#FAF9F5]/65 dark:bg-[#121519]/65 border-s border-[#E3E2DC] dark:border-[#2A2E35]"
                        >
                          <div className="h-full min-h-[190px] flex flex-col items-center justify-center text-center p-4 rounded-lg border border-dashed border-[#CFCBC0] dark:border-[#343A46] space-y-2.5">
                            <div className="w-9 h-9 rounded-md bg-[#F2F1EC] dark:bg-[#1E2228] flex items-center justify-center text-[#9A5B13] dark:text-[#F2B766]">
                              <Plus className="w-4 h-4" aria-hidden="true" />
                            </div>
                            <div className="space-y-0.5">
                              <div className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                                {copy.addSlotTitle}
                              </div>
                              <div className="text-[11px] font-normal text-[#525866] dark:text-[#A8AFB9]">
                                {copy.addSlotSubtitle}
                              </div>
                            </div>
                            <label className="sr-only" htmlFor="add-compare-vehicle-select">
                              {copy.addSlotTitle}
                            </label>
                            <select
                              id="add-compare-vehicle-select"
                              value=""
                              onChange={(e) => handleAddVehicle(e.target.value)}
                              className="w-full px-2.5 py-2 min-h-[34px] text-[11px] font-medium rounded-md bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] focus:outline-none focus:border-[#9A5B13] cursor-pointer"
                            >
                              <option value="" disabled>
                                {copy.selectPlaceholder}
                              </option>
                              {groupedVehicles.uploaded.some((v) => !selectedIdSet.has(v.id)) && (
                                <optgroup label={copy.groupUploaded}>
                                  {groupedVehicles.uploaded
                                    .filter((v) => !selectedIdSet.has(v.id))
                                    .map((opt) => (
                                      <option key={opt.id} value={opt.id}>
                                        {opt.year} {opt.shortTitle} · {opt.horsepower} hp
                                      </option>
                                    ))}
                                </optgroup>
                              )}
                              {groupedVehicles.showroom.some((v) => !selectedIdSet.has(v.id)) && (
                                <optgroup label={copy.groupShowroom}>
                                  {groupedVehicles.showroom
                                    .filter((v) => !selectedIdSet.has(v.id))
                                    .map((opt) => (
                                      <option key={opt.id} value={opt.id}>
                                        {opt.year} {opt.shortTitle} · {opt.horsepower} hp
                                      </option>
                                    ))}
                                </optgroup>
                              )}
                              {groupedVehicles.catalog.some((v) => !selectedIdSet.has(v.id)) && (
                                <optgroup label={copy.groupCatalog}>
                                  {groupedVehicles.catalog
                                    .filter((v) => !selectedIdSet.has(v.id))
                                    .map((opt) => (
                                      <option key={opt.id} value={opt.id}>
                                        {opt.year} {opt.shortTitle} · {opt.horsepower} hp
                                      </option>
                                    ))}
                                </optgroup>
                              )}
                            </select>
                          </div>
                        </th>
                      )}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E3E2DC] dark:divide-[#2A2E35]">
                    {/* Section 1: Core Requested Comparison Metrics */}
                    <tr className="bg-[#F2F1EC] dark:bg-[#101318]">
                      <th
                        colSpan={totalCols}
                        className="px-4 py-2 text-start text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9A5B13] dark:text-[#F2B766]"
                      >
                        {copy.sectionCore}
                      </th>
                    </tr>

                    {/* 1. Pricing Row */}
                    {showPricingRow && (
                      <tr className="bg-[#FAF7F0]/70 dark:bg-[#1A1813]/75">
                        <th
                          scope="row"
                          className="p-4 text-start align-top font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]"
                        >
                          <div className="inline-flex items-center gap-2">
                            <CreditCard
                              className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                              aria-hidden="true"
                            />
                            <span>{copy.rowPricing}</span>
                          </div>
                          <div className="text-[10px] font-mono font-normal text-[#6B7280] dark:text-[#8E95A2] mt-1">
                            {currency}
                          </div>
                        </th>
                        {selectedVehicles.map((v) => {
                          const isLowest = leaders.lowestPriceIds.has(v.id);
                          const deltaInr =
                            leaders.lowestPriceInr !== null ? v.priceInr - leaders.lowestPriceInr : 0;
                          return (
                            <td
                              key={`${v.id}-price`}
                              className="p-4 align-top border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                            >
                              <div
                                dir="ltr"
                                className="font-mono text-base font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums leading-tight"
                              >
                                {formatVehiclePrice(v)}
                              </div>
                              <div className="text-[11px] mt-1 font-medium">
                                {isLowest ? (
                                  <span className="inline-flex items-center gap-1 text-[#1E6B43] dark:text-[#5BD68D]">
                                    <Award className="w-3 h-3 shrink-0" aria-hidden="true" />
                                    <span>{copy.lowestPrice}</span>
                                  </span>
                                ) : selectedVehicles.length >= 2 && deltaInr > 0 ? (
                                  <span className="font-mono tabular-nums text-[#525866] dark:text-[#A8AFB9]">
                                    +{formatCurrencyFromInr(deltaInr, currency)}{' '}
                                    <span className="font-sans">{copy.vsLowestSuffix}</span>
                                  </span>
                                ) : (
                                  <span className="text-[#525866] dark:text-[#A8AFB9]">
                                    {t.currency.units[v.priceUnitKey]}
                                  </span>
                                )}
                              </div>
                              <div className="mt-2 pt-2 border-t border-[#E8E4D8] dark:border-[#2A2E35] space-y-0.5 text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                                <div className="flex items-center justify-between gap-2">
                                  <span>{copy.rentalPrefix}</span>
                                  <span dir="ltr" className="font-mono tabular-nums font-medium text-[#121417] dark:text-[#DCE0E8]">
                                    {formatCurrencyFromInr(v.dailyRentalInr, currency)} {copy.perDay}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <span>{copy.tokenHoldPrefix}</span>
                                  <span dir="ltr" className="font-mono tabular-nums font-medium text-[#9A5B13] dark:text-[#F2B766]">
                                    {formatCurrencyFromInr(v.tokenHoldInr, currency)}
                                  </span>
                                </div>
                              </div>
                            </td>
                          );
                        })}
                        {canAddMore && (
                          <td className="p-4 bg-[#FAF9F5]/40 dark:bg-[#121519]/40 border-s border-[#E3E2DC] dark:border-[#2A2E35]" />
                        )}
                      </tr>
                    )}

                    {/* 2. Horsepower Row (with smooth scaleX comparative bar — zero inline styles) */}
                    {showHpRow && (
                      <tr>
                        <th
                          scope="row"
                          className="p-4 text-start align-top font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]"
                        >
                          <div className="inline-flex items-center gap-2">
                            <Gauge
                              className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                              aria-hidden="true"
                            />
                            <span>{copy.rowHorsepower}</span>
                          </div>
                        </th>
                        {selectedVehicles.map((v) => {
                          const ratio =
                            leaders.highestHp > 0
                              ? Math.max(0.12, Math.min(1, v.horsepower / leaders.highestHp))
                              : 0.5;
                          const isLeader = leaders.highestHpIds.has(v.id);
                          return (
                            <td
                              key={`${v.id}-hp`}
                              className="p-4 align-top border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                            >
                              <div className="flex items-baseline justify-between gap-2">
                                <span
                                  dir="ltr"
                                  className="font-mono text-base font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums"
                                >
                                  {v.horsepower} <span className="text-xs font-semibold text-[#525866] dark:text-[#A8AFB9]">hp</span>
                                </span>
                                {isLeader && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E6B43] dark:text-[#5BD68D]">
                                    <Award className="w-3 h-3 shrink-0" aria-hidden="true" />
                                    <span>{copy.highestHp}</span>
                                  </span>
                                )}
                              </div>

                              {/* Proportional Bar via Framer Motion scaleX */}
                              <div
                                aria-hidden="true"
                                className="mt-2 h-2 w-full rounded-sm bg-[#EBEAE4] dark:bg-[#242933] overflow-hidden"
                              >
                                <motion.div
                                  initial={prefersReducedMotion ? { scaleX: ratio } : { scaleX: 0 }}
                                  animate={{ scaleX: ratio }}
                                  transition={{
                                    duration: prefersReducedMotion ? 0 : 0.42,
                                    ease: [0.22, 1, 0.36, 1],
                                  }}
                                  className={`h-full w-full origin-left rtl:origin-right rounded-sm ${
                                    isLeader
                                      ? 'bg-[#1E6B43] dark:bg-[#5BD68D]'
                                      : 'bg-[#9A5B13] dark:bg-[#D69E56]'
                                  }`}
                                />
                              </div>

                              <div className="mt-1.5 text-[11px] text-[#525866] dark:text-[#A8AFB9] flex flex-wrap items-center gap-x-1.5 tabular-nums">
                                <span>{copy.torquePrefix}</span>
                                <span dir="ltr" className="font-mono font-medium text-[#121417] dark:text-[#DCE0E8]">
                                  {v.torqueLabel}
                                </span>
                              </div>
                            </td>
                          );
                        })}
                        {canAddMore && (
                          <td className="p-4 bg-[#FAF9F5]/40 dark:bg-[#121519]/40 border-s border-[#E3E2DC] dark:border-[#2A2E35]" />
                        )}
                      </tr>
                    )}

                    {/* 3. Transmission Row */}
                    {showTransmissionRow && (
                      <tr>
                        <th
                          scope="row"
                          className="p-4 text-start align-top font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]"
                        >
                          <div className="inline-flex items-center gap-2">
                            <Settings2
                              className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                              aria-hidden="true"
                            />
                            <span>{copy.rowTransmission}</span>
                          </div>
                        </th>
                        {selectedVehicles.map((v) => (
                          <td
                            key={`${v.id}-trans`}
                            className="p-4 align-top border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                          >
                            <div className="text-xs sm:text-[13px] font-semibold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                              {v.transmission}
                            </div>
                            <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9] mt-1">
                              {v.transmissionType}
                            </div>
                          </td>
                        ))}
                        {canAddMore && (
                          <td className="p-4 bg-[#FAF9F5]/40 dark:bg-[#121519]/40 border-s border-[#E3E2DC] dark:border-[#2A2E35]" />
                        )}
                      </tr>
                    )}

                    {/* 4. Seating Capacity Row (with minimal 7-slot visual seat blocks) */}
                    {showSeatingRow && (
                      <tr>
                        <th
                          scope="row"
                          className="p-4 text-start align-top font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]"
                        >
                          <div className="inline-flex items-center gap-2">
                            <Users
                              className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                              aria-hidden="true"
                            />
                            <span>{copy.rowSeating}</span>
                          </div>
                        </th>
                        {selectedVehicles.map((v) => {
                          const isMost = leaders.maxSeatingIds.has(v.id);
                          const slotCount = Math.max(7, v.seatingCapacity);
                          return (
                            <td
                              key={`${v.id}-seats`}
                              className="p-4 align-top border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                            >
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-mono text-base font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                                  {v.seatingCapacity}{' '}
                                  <span className="font-sans text-xs font-semibold text-[#525866] dark:text-[#A8AFB9]">
                                    {copy.seatsUnit}
                                  </span>
                                </span>
                                {isMost && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E6B43] dark:text-[#5BD68D]">
                                    <Award className="w-3 h-3 shrink-0" aria-hidden="true" />
                                    <span>{copy.mostSeats}</span>
                                  </span>
                                )}
                              </div>

                              {/* Clean discrete seat count blocks */}
                              <div
                                aria-hidden="true"
                                className="mt-2 flex items-center gap-1"
                              >
                                {Array.from({ length: slotCount }).map((_, idx) => {
                                  const filled = idx < v.seatingCapacity;
                                  return (
                                    <span
                                      key={`${v.id}-seat-block-${idx}`}
                                      className={`h-2 flex-1 rounded-[2px] transition-colors ${
                                        filled
                                          ? isMost
                                            ? 'bg-[#1E6B43] dark:bg-[#5BD68D]'
                                            : 'bg-[#121417] dark:bg-[#D69E56]'
                                          : 'bg-[#EBEAE4] dark:bg-[#242933]'
                                      }`}
                                    />
                                  );
                                })}
                              </div>

                              <div className="mt-1.5 text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                                {v.seatingLayout}
                              </div>
                            </td>
                          );
                        })}
                        {canAddMore && (
                          <td className="p-4 bg-[#FAF9F5]/40 dark:bg-[#121519]/40 border-s border-[#E3E2DC] dark:border-[#2A2E35]" />
                        )}
                      </tr>
                    )}

                    {/* Section 2: Powertrain, Provenance & Highlights */}
                    <tr className="bg-[#F2F1EC] dark:bg-[#101318]">
                      <th
                        colSpan={totalCols}
                        className="px-4 py-2 text-start text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9A5B13] dark:text-[#F2B766]"
                      >
                        {copy.sectionTechnical}
                      </th>
                    </tr>

                    {!anyTechnicalVisible && onlyDifferences && (
                      <tr>
                        <td
                          colSpan={totalCols}
                          className="px-4 py-5 text-center text-xs text-[#525866] dark:text-[#A8AFB9]"
                        >
                          {copy.noDiffsNote}
                        </td>
                      </tr>
                    )}

                    {showEngineRow && (
                      <tr>
                        <th
                          scope="row"
                          className="p-3.5 px-4 text-start font-semibold text-[#525866] dark:text-[#B4BCC8] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]"
                        >
                          {copy.rowEngine}
                        </th>
                        {selectedVehicles.map((v) => (
                          <td
                            key={`${v.id}-engine`}
                            className="p-3.5 px-4 font-medium text-[#121417] dark:text-[#F7F7F4] border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                          >
                            {v.engine}
                          </td>
                        ))}
                        {canAddMore && (
                          <td className="p-3.5 px-4 bg-[#FAF9F5]/40 dark:bg-[#121519]/40 border-s border-[#E3E2DC] dark:border-[#2A2E35]" />
                        )}
                      </tr>
                    )}

                    {showSprintRow && (
                      <tr>
                        <th
                          scope="row"
                          className="p-3.5 px-4 text-start font-semibold text-[#525866] dark:text-[#B4BCC8] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Timer className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                            <span>{copy.rowSprint}</span>
                          </span>
                        </th>
                        {selectedVehicles.map((v) => {
                          const isFastest = leaders.fastestZeroToHundredIds.has(v.id);
                          return (
                            <td
                              key={`${v.id}-sprint`}
                              className="p-3.5 px-4 border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  dir="ltr"
                                  className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] tabular-nums"
                                >
                                  {v.zeroToHundred}
                                </span>
                                {isFastest && (
                                  <span className="text-[11px] font-semibold text-[#1E6B43] dark:text-[#5BD68D]">
                                    · {copy.fastestSprint}
                                  </span>
                                )}
                              </div>
                            </td>
                          );
                        })}
                        {canAddMore && (
                          <td className="p-3.5 px-4 bg-[#FAF9F5]/40 dark:bg-[#121519]/40 border-s border-[#E3E2DC] dark:border-[#2A2E35]" />
                        )}
                      </tr>
                    )}

                    {showFuelDriveRow && (
                      <tr>
                        <th
                          scope="row"
                          className="p-3.5 px-4 text-start font-semibold text-[#525866] dark:text-[#B4BCC8] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Fuel className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                            <span>{copy.rowFuelDrive}</span>
                          </span>
                        </th>
                        {selectedVehicles.map((v) => (
                          <td
                            key={`${v.id}-fuel`}
                            className="p-3.5 px-4 text-[#121417] dark:text-[#E2E5EA] border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                          >
                            <span>{v.fuelType}</span>
                            <span aria-hidden="true" className="mx-1.5 text-[#9A5B13] dark:text-[#D69E56]">
                              ·
                            </span>
                            <span className="text-[#525866] dark:text-[#B4BCC8]">{v.drivetrain}</span>
                          </td>
                        ))}
                        {canAddMore && (
                          <td className="p-3.5 px-4 bg-[#FAF9F5]/40 dark:bg-[#121519]/40 border-s border-[#E3E2DC] dark:border-[#2A2E35]" />
                        )}
                      </tr>
                    )}

                    {showBodyYearRow && (
                      <tr>
                        <th
                          scope="row"
                          className="p-3.5 px-4 text-start font-semibold text-[#525866] dark:text-[#B4BCC8] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]"
                        >
                          {copy.rowBodyYear}
                        </th>
                        {selectedVehicles.map((v) => (
                          <td
                            key={`${v.id}-body`}
                            className="p-3.5 px-4 text-[#121417] dark:text-[#E2E5EA] border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                          >
                            <span className="font-mono tabular-nums font-semibold">{v.year}</span>
                            <span aria-hidden="true" className="mx-1.5 text-[#9A5B13] dark:text-[#D69E56]">
                              ·
                            </span>
                            <span>{v.bodyStyle}</span>
                          </td>
                        ))}
                        {canAddMore && (
                          <td className="p-3.5 px-4 bg-[#FAF9F5]/40 dark:bg-[#121519]/40 border-s border-[#E3E2DC] dark:border-[#2A2E35]" />
                        )}
                      </tr>
                    )}

                    {showOdometerRow && (
                      <tr>
                        <th
                          scope="row"
                          className="p-3.5 px-4 text-start font-semibold text-[#525866] dark:text-[#B4BCC8] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]"
                        >
                          {copy.rowOdometer}
                        </th>
                        {selectedVehicles.map((v) => (
                          <td
                            key={`${v.id}-odo`}
                            className="p-3.5 px-4 border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                          >
                            <div className="font-mono tabular-nums font-medium text-[#121417] dark:text-[#F7F7F4]">
                              {v.mileage}
                            </div>
                            <div
                              className={`text-[11px] font-medium mt-0.5 ${
                                v.soldOut
                                  ? 'text-[#B42318] dark:text-[#F87171]'
                                  : 'text-[#1E6B43] dark:text-[#5BD68D]'
                              }`}
                            >
                              {v.availability}
                            </div>
                          </td>
                        ))}
                        {canAddMore && (
                          <td className="p-3.5 px-4 bg-[#FAF9F5]/40 dark:bg-[#121519]/40 border-s border-[#E3E2DC] dark:border-[#2A2E35]" />
                        )}
                      </tr>
                    )}

                    {showLocationRow && (
                      <tr>
                        <th
                          scope="row"
                          className="p-3.5 px-4 text-start font-semibold text-[#525866] dark:text-[#B4BCC8] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                            <span>{copy.rowLocation}</span>
                          </span>
                        </th>
                        {selectedVehicles.map((v) => (
                          <td
                            key={`${v.id}-loc`}
                            className="p-3.5 px-4 text-[#4B515C] dark:text-[#CBD1DB] border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                          >
                            {v.location}
                          </td>
                        ))}
                        {canAddMore && (
                          <td className="p-3.5 px-4 bg-[#FAF9F5]/40 dark:bg-[#121519]/40 border-s border-[#E3E2DC] dark:border-[#2A2E35]" />
                        )}
                      </tr>
                    )}

                    {/* Verified Highlights */}
                    <tr>
                      <th
                        scope="row"
                        className="p-3.5 px-4 text-start align-top font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#FAF9F5] dark:bg-[#121519] border-e border-[#E3E2DC] dark:border-[#2A2E35]"
                      >
                        {copy.rowHighlights}
                      </th>
                      {selectedVehicles.map((v) => (
                        <td
                          key={`${v.id}-hl`}
                          className="p-3.5 px-4 align-top border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                        >
                          <ul className="space-y-1.5">
                            {v.highlights.map((hl) => (
                              <li
                                key={hl}
                                className="flex items-start gap-1.5 text-[11px] text-[#4B515C] dark:text-[#DCE0E8] leading-relaxed"
                              >
                                <Check
                                  className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>{hl}</span>
                              </li>
                            ))}
                          </ul>
                        </td>
                      ))}
                      {canAddMore && (
                        <td className="p-3.5 px-4 bg-[#FAF9F5]/40 dark:bg-[#121519]/40 border-s border-[#E3E2DC] dark:border-[#2A2E35]" />
                      )}
                    </tr>

                    {/* Action Buttons Row */}
                    <tr className="bg-[#FAF9F5] dark:bg-[#121519]">
                      <th
                        scope="row"
                        className="p-4 text-start align-middle font-semibold text-[#525866] dark:text-[#B4BCC8] border-e border-[#E3E2DC] dark:border-[#2A2E35]"
                      >
                        {copy.rowActions}
                      </th>
                      {selectedVehicles.map((v) => (
                        <td
                          key={`${v.id}-cta`}
                          className="p-4 align-top border-e last:border-e-0 border-[#E3E2DC] dark:border-[#2A2E35]"
                        >
                          <div className="flex flex-col gap-2">
                            {v.soldOut ? (
                              <div className="text-[11px] font-medium text-[#9A5B13] dark:text-[#F2B766] py-1">
                                {copy.soldOutNote}
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onBookCar(v.bookingTarget);
                                }}
                                className="dark-keep-bg dark-keep-text w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] text-[11px] font-semibold text-white bg-[#9A5B13] hover:bg-[#7E490D] rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                              >
                                <CreditCard
                                  className="w-3.5 h-3.5 text-[#FCE3B8] shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{copy.bookNow}</span>
                              </button>
                            )}
                            {v.catalogItem && (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onInquireVehicle(v.catalogItem!);
                                }}
                                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                              >
                                <span>{copy.requestQuote}</span>
                                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                      ))}
                      {canAddMore && (
                        <td className="p-4 bg-[#FAF9F5]/40 dark:bg-[#121519]/40 border-s border-[#E3E2DC] dark:border-[#2A2E35]" />
                      )}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* Subtle Footer Assurance Strip */}
            <footer className="px-4 sm:px-6 py-2.5 bg-[#FAF9F5] dark:bg-[#121519] border-t border-[#E3E2DC] dark:border-[#2A2E35] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#525866] dark:text-[#A8AFB9] shrink-0">
              <div className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                  aria-hidden="true"
                />
                <span>{copy.advisorNote}</span>
              </div>
              <a
                href={PREMIUM_CARS_CONTACT.phoneHref}
                className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors tabular-nums"
              >
                {PREMIUM_CARS_CONTACT.name} · {PREMIUM_CARS_CONTACT.phoneDisplay}
              </a>
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
