import { useRef, useState } from 'react';
import {
  ArrowUpRight,
  MessageCircle,
  MessageSquare,
  Pause,
  Phone,
  Plane,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DivisionId,
  FLIGHT_TRANSPORT_GALLERY,
  OPERATION_VIDEOS,
  PREMIUM_CARS_CONTACT,
  VideoReel,
} from '../data/enterpriseData';
import { InquiryDivision } from './ConsultationDesk';
import { useLanguage } from '../i18n/LanguageContext';
import { ResilientImage } from './ResilientImage';

interface MediaReelsSectionProps {
  onInquireCategory: (division: InquiryDivision) => void;
  onOpenLiveChat?: (division: DivisionId) => void;
}

function VideoReelCard({
  reel,
  onInquire,
  onOpenLiveChat,
}: {
  reel: VideoReel;
  onInquire: (division: InquiryDivision) => void;
  onOpenLiveChat?: (division: DivisionId) => void;
}) {
  const { t } = useLanguage();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [hasVideoError, setHasVideoError] = useState(false);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  };

  return (
    <article className="bg-white border border-[#E3E2DC] rounded-lg overflow-hidden flex flex-col justify-between">
      <div>
        <div className="relative aspect-[16/9] bg-[#121417] overflow-hidden">
          {hasVideoError ? (
            <ResilientImage
              src={reel.posterSrc}
              alt={reel.title}
              division={reel.inquiryTarget}
              fallbackLabel={reel.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <video
              ref={videoRef}
              src={reel.videoSrc}
              poster={reel.posterSrc}
              muted={isMuted}
              playsInline
              loop
              preload="metadata"
              controls
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onError={() => setHasVideoError(true)}
              className="w-full h-full object-cover"
            />
          )}

          {!hasVideoError && (
            <div className="absolute top-3 right-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? `Pause ${reel.title}` : `Play ${reel.title}`}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md bg-black/75 text-white hover:bg-black transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md bg-black/75 text-white hover:bg-black transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          )}
        </div>

        <div className="p-6">
          <div className="flex items-center gap-2 text-xs text-[#525866] mb-2">
            <span className="font-medium text-[#9A5B13]">{reel.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{reel.duration} Reel</span>
          </div>

          <h3 className="font-display text-lg font-semibold text-[#121417] leading-snug mb-2">
            {reel.title}
          </h3>
          <p className="text-sm text-[#4B515C] leading-relaxed">{reel.description}</p>

          {reel.galleryImages && reel.galleryImages.length > 0 && (
            <div className="mt-5 pt-4 border-t border-[#EBEAE4]">
              <div className="text-xs font-medium text-[#525866] mb-2.5">
                {reel.galleryTitle || 'Featured Highlights'}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {reel.galleryImages.map((img) => (
                  <div key={img.src} className="space-y-1">
                    <div className="aspect-[4/3] rounded-md overflow-hidden border border-[#E3E2DC] bg-[#EBEAE4]">
                      <ResilientImage
                        src={img.src}
                        alt={img.alt}
                        division={reel.inquiryTarget}
                        fallbackLabel={img.label}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="text-[11px] font-medium text-[#121417] truncate">
                      {img.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {reel.inquiryTarget === 'premium-cars' && (
            <div className="mt-4 pt-3 border-t border-[#EBEAE4] space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[#525866]">
                  Contact:{' '}
                  <span className="font-semibold text-[#121417]">{PREMIUM_CARS_CONTACT.name}</span>
                </span>
                <a
                  href={PREMIUM_CARS_CONTACT.phoneHref}
                  className="inline-flex items-center gap-1.5 font-mono font-medium text-[#121417] hover:text-[#9A5B13] transition-colors tabular-nums"
                >
                  <Phone className="w-3 h-3 text-[#9A5B13]" aria-hidden="true" />
                  <span>{PREMIUM_CARS_CONTACT.phoneDisplay}</span>
                </a>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <a
                  href={`mailto:${PREMIUM_CARS_CONTACT.email}`}
                  className="font-mono text-[#525866] hover:text-[#121417] transition-colors"
                >
                  {PREMIUM_CARS_CONTACT.email}
                </a>
                <div className="flex flex-wrap items-center gap-1.5">
                  <a
                    href={PREMIUM_CARS_CONTACT.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dark-keep-bg dark-keep-text inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#126032] hover:bg-[#0D4A26] text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{t.teamDirectory.whatsappAction}</span>
                  </a>
                  {onOpenLiveChat && (
                    <button
                      type="button"
                      onClick={() => onOpenLiveChat('premium-cars')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#FAF7F0] border border-[#9A5B13]/45 hover:border-[#9A5B13] text-[#121417] text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <MessageSquare className="w-3 h-3 text-[#9A5B13] shrink-0" aria-hidden="true" />
                      <span>{t.footer.liveChat}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="px-6 py-4 bg-[#FAFAF8] border-t border-[#EBEAE4] flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={togglePlay}
          className="text-xs font-semibold text-[#121417] hover:text-[#9A5B13] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
        >
          {isPlaying ? t.media.pauseReel : t.media.playReel}
        </button>

        <button
          type="button"
          onClick={() => onInquire(reel.inquiryTarget)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#272B30] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
        >
          <span>{reel.actionLabel}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </article>
  );
}

type VideoCategoryFilter = 'all' | 'Premium Cars' | 'Exports' | 'Manpower';

const VIDEO_FILTERS: { id: VideoCategoryFilter; label: string }[] = [
  { id: 'all', label: 'All Videos' },
  { id: 'Premium Cars', label: 'Premium Cars' },
  { id: 'Exports', label: 'Exports' },
  { id: 'Manpower', label: 'Manpower' },
];

export function MediaReelsSection({ onInquireCategory, onOpenLiveChat }: MediaReelsSectionProps) {
  const [activeCategory, setActiveCategory] = useState<VideoCategoryFilter>('all');
  const { t } = useLanguage();

  const visibleVideos =
    activeCategory === 'all'
      ? OPERATION_VIDEOS
      : OPERATION_VIDEOS.filter((video) => video.category === activeCategory);

  const filterLabel = (id: VideoCategoryFilter): string => {
    switch (id) {
      case 'all':
        return t.media.allVideos;
      case 'Premium Cars':
        return t.catalog.filters['premium-cars'];
      case 'Exports':
        return t.catalog.filters.exports;
      case 'Manpower':
        return t.catalog.filters.manpower;
    }
  };

  return (
    <section
      id="media"
      className="py-7 sm:py-9 bg-white border-t border-[#E3E2DC] print:hidden"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#9A5B13] tracking-wide mb-2">
              {t.media.kicker}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#121417] text-balance">
              {t.media.headline}
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter Mahi Group videos by category"
            className="inline-flex items-center gap-1 p-1 bg-[#EBEAE4] rounded-lg overflow-x-auto self-start lg:self-auto"
          >
            {VIDEO_FILTERS.map((filter) => {
              const active = activeCategory === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(filter.id)}
                  className={`px-3.5 py-2 min-h-[36px] text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    active
                      ? 'bg-white text-[#121417] shadow-xs'
                      : 'text-[#525866] hover:text-[#121417]'
                  }`}
                >
                  {filterLabel(filter.id)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleVideos.map((reel) => (
            <VideoReelCard
              key={reel.id}
              reel={reel}
              onInquire={onInquireCategory}
              onOpenLiveChat={onOpenLiveChat}
            />
          ))}
        </div>

        {/* Air Cargo & Flight Transportation Showcase */}
        <div className="mt-9 pt-8 border-t border-[#E3E2DC]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#9A5B13] tracking-wide mb-2">
                <Plane className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.media.flightKicker}</span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#121417] text-balance">
                {t.media.flightHeadline}
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#525866] max-w-md leading-relaxed">
              {t.media.flightDescription}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FLIGHT_TRANSPORT_GALLERY.map((item) => (
              <article
                key={item.id}
                className="bg-[#FCFBF8] border border-[#E3E2DC] rounded-lg overflow-hidden flex flex-col justify-between transition-colors duration-150 hover:border-[#B9B7AE]"
              >
                <div>
                  <div className="aspect-[4/3] bg-[#EBEAE4] overflow-hidden">
                    <ResilientImage
                      src={item.image}
                      alt={item.imageAlt}
                      division={item.inquiryTarget}
                      fallbackLabel={item.title}
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                    />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="font-mono text-[11px] font-medium text-[#9A5B13]">
                      {item.corridor}
                    </div>
                    <h4 className="font-display text-base font-semibold text-[#121417] leading-snug">
                      {item.title}
                    </h4>
                    <p className="text-xs text-[#4B515C] leading-relaxed">{item.description}</p>
                  </div>
                </div>

                <div className="px-4 py-3 bg-[#F7F7F4] border-t border-[#EBEAE4]">
                  <button
                    type="button"
                    onClick={() => onInquireCategory(item.inquiryTarget)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#121417] hover:text-[#9A5B13] transition-colors cursor-pointer"
                  >
                    <span>{item.actionLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
