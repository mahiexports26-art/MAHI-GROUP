import { useEffect, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useTheme } from '../theme/ThemeContext';

interface BackdropScene {
  src: string;
  alt: string;
  motionClass: string;
}

const BACKDROP_SCENES: BackdropScene[] = [
  {
    src: '/src/assets/images/moving_cars_expressway_convoy_1795887545980.jpg',
    alt: 'Moving executive luxury sedans and SUVs on illuminated expressway',
    motionClass: 'animate-kenburns-slow',
  },
  {
    src: '/src/assets/images/moving_realestate_commercial_skyline_1795887546316.jpg',
    alt: 'Commercial corporate towers and landscaped real estate plaza',
    motionClass: 'animate-kenburns-reverse',
  },
  {
    src: '/src/assets/images/moving_export_delivery_trucks_1795887547280.jpg',
    alt: 'Refrigerated cold-chain export delivery trucks moving toward airport freighter hub',
    motionClass: 'animate-kenburns-slow',
  },
  {
    src: '/src/assets/images/moving_cars_coastal_highway_1795887546529.jpg',
    alt: 'Luxury saloon and grand tourer cruising coastal highway overpass',
    motionClass: 'animate-kenburns-reverse',
  },
  {
    src: '/src/assets/images/moving_realestate_luxury_villas_1795887547131.jpg',
    alt: 'Gated luxury residential villas and palm avenue real estate estate',
    motionClass: 'animate-kenburns-slow',
  },
  {
    src: '/src/assets/images/moving_export_goods_port_cargo_1795887547915.jpg',
    alt: 'Export shipping containers and palletized fresh goods delivery hub',
    motionClass: 'animate-kenburns-reverse',
  },
  {
    src: '/src/assets/images/realestate_devanahalli_highway_land_1795721366769.jpg',
    alt: 'North Bangalore commercial corridor land development backdrop',
    motionClass: 'animate-kenburns-slow',
  },
  {
    src: '/src/assets/images/flight_cargo_widebody_freighter_1795721598776.jpg',
    alt: 'Wide-body international air freight logistics backdrop',
    motionClass: 'animate-kenburns-reverse',
  },
  {
    src: '/src/assets/images/car_luxury_suv_fleet_row_1795529448622.jpg',
    alt: 'Executive luxury SUV fleet gallery backdrop',
    motionClass: 'animate-kenburns-slow',
  },
];

export function PremiumMovingBackdrop() {
  const prefersReducedMotion = useReducedMotion();
  const { isDark } = useTheme();
  const [activeIndex, setActiveIndex] = useState(0);
  const { scrollYProgress } = useScroll();
  const parallaxY = useTransform(scrollYProgress, [0, 1], ['0%', '-6%']);

  useEffect(() => {
    if (prefersReducedMotion) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % BACKDROP_SCENES.length);
    }, 5200);

    return () => window.clearInterval(timer);
  }, [prefersReducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden print:hidden"
    >
      <motion.div
        style={prefersReducedMotion ? undefined : { y: parallaxY }}
        className="absolute -inset-y-14 inset-x-0"
      >
        {BACKDROP_SCENES.map((scene, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={scene.src}
              className={`absolute inset-0 transition-opacity duration-[1600ms] ease-out ${
                isActive ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <img
                src={scene.src}
                alt=""
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover ${
                  prefersReducedMotion ? '' : scene.motionClass
                }`}
              />
            </div>
          );
        })}
      </motion.div>

      {/* Editorial Veils cross-fading smoothly between Light and Dark themes */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isDark ? 'opacity-0' : 'opacity-100'
        }`}
        style={{
          background:
            'radial-gradient(circle at 18% 12%, rgba(154, 91, 19, 0.05) 0%, rgba(247, 247, 244, 0.68) 48%, rgba(247, 247, 244, 0.86) 100%)',
        }}
      />
      <div
        className={`absolute inset-0 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isDark ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 18% 12%, rgba(214, 158, 86, 0.12) 0%, rgba(11, 13, 16, 0.72) 45%, rgba(11, 13, 16, 0.92) 100%)',
        }}
      />

      {/* Subtle Dark Mode Ambient Gold Sheen */}
      {!prefersReducedMotion && (
        <div
          className={`absolute inset-0 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isDark ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <motion.div
            aria-hidden="true"
            animate={{ opacity: [0.22, 0.45, 0.22] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 65% 45% at 80% 18%, rgba(214, 158, 86, 0.14) 0%, transparent 70%)',
            }}
          />
        </div>
      )}
    </div>
  );
}
