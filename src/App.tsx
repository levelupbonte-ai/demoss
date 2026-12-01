import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initHeroCanvas } from './webgl/heroCanvas';
import { initSpecsCanvas } from './webgl/specsCanvas';

gsap.registerPlugin(ScrollTrigger);

type ProductLine = 'carne-seca' | 'kool-aid';
type PouchFlavorId = 'spicy-red' | 'classic' | 'verde';
type JarFlavorId = 'cherry' | 'orange' | 'grape' | 'blue-raspberry';
type PouchPackLabel = 'Single Pouch' | 'Duo Pack' | 'Party 4-Pack';
type JarPackLabel = 'Single Jar' | '3-Jar Pack' | '6-Flavor Box';

interface BagItem {
  line: ProductLine;
  flavorId: PouchFlavorId | JarFlavorId;
  flavorName: string;
  pack: string;
  price: number;
  qty: number;
  thumb: string;
}

interface CatalogProduct {
  id: string;
  line: ProductLine;
  flavorId: PouchFlavorId | JarFlavorId;
  name: string;
  note: string;
  pack: string;
  price: number;
  thumb: string;
}

interface ShowcaseStage {
  src: string;
  alt: string;
  title: string;
  sub: string;
  bg: string;
  isWide: boolean;
  item: Omit<BagItem, 'qty'>;
}

interface UserProfile {
  name: string;
  contact: string;
  signedInAt: string;
}

interface OrderRecord {
  id: string;
  createdAt: string;
  customerName: string;
  items: BagItem[];
  total: number;
  stepIndex: number;
  eta: string;
}

type MenuView = 'main' | 'signin' | 'orders';

const USER_STORAGE_KEY = 'antojos_user_v1';
const ORDERS_STORAGE_KEY = 'antojos_orders_v1';
const BAG_STORAGE_KEY = 'antojos_bag_v1';

const ORDER_STEPS = [
  'Order Received',
  'Preparing Batch',
  'Ready in Hollister',
  'Completed',
];

const BRAND_LOGO = '/assets/aistudio/antojos-locos-logo.png?v=2';
const POUCH_DUO_IMG = '/assets/aistudio/carne-seca-duo.png?v=2';
const JAR_COLLECTION_IMG =
  '/assets/aistudio/Kool-Aid_Flavor_Jar_Collection-1_e18d3206.png';
const JAR_VIDEO_SRC =
  '/assets/aistudio/gemini_generated_video_599ec359_ab11dd26.mp4';

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStoredJson<T>(key: string, value: T | null): void {
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage write restrictions in sandboxed frames
  }
}

const POUCH_META: Record<
  PouchFlavorId,
  {
    name: string;
    dot: string;
    src: string;
    alt: string;
    heat: string;
  }
> = {
  'spicy-red': {
    name: 'Spicy Red',
    dot: '#D62822',
    src: '/assets/aistudio/carne-seca-spicy-red.png?v=2',
    alt: 'Antojos Locos Spicy Red Chile Carne Seca pouch',
    heat: 'Bold red-chile heat',
  },
  classic: {
    name: 'Classic Dark',
    dot: '#7A2018',
    src: '/assets/aistudio/carne-seca-classic.png?v=2',
    alt: 'Antojos Locos Classic Dark spiced Carne Seca pouch',
    heat: 'Smoky savory spice',
  },
  verde: {
    name: 'Chile Verde',
    dot: '#22A83B',
    src: '/assets/aistudio/carne-seca-verde.png?v=2',
    alt: 'Antojos Locos Chile Verde lime Carne Seca pouch',
    heat: 'Zesty jalapeño lime',
  },
};

const JAR_META: Record<
  JarFlavorId,
  {
    name: string;
    dot: string;
    src: string;
    alt: string;
    yieldLabel: string;
  }
> = {
  cherry: {
    name: 'Cherry',
    dot: '#D91E2A',
    src: '/assets/aistudio/Kool-Aid_Cherry_Drink_Mix_Jar_ad089cf1.png',
    alt: 'Kool-Aid Cherry Pineapples Jar',
    yieldLabel: 'Sweet & juicy · Ice cold',
  },
  orange: {
    name: 'Orange',
    dot: '#F96B00',
    src: '/assets/aistudio/Kool-Aid_Orange_Unsweetened_Drink_Mix_Jar_7d90f429.png',
    alt: 'Kool-Aid Orange Pineapples Jar',
    yieldLabel: 'Zesty citrus · Ice cold',
  },
  grape: {
    name: 'Grape',
    dot: '#7B1FA2',
    src: '/assets/aistudio/Grape_Kool-Aid_Drink_Mix_Jar_6282220f.png',
    alt: 'Kool-Aid Grape Pineapples Jar',
    yieldLabel: 'Bold grape · Ice cold',
  },
  'blue-raspberry': {
    name: 'Blue Raspberry',
    dot: '#0077E6',
    src: '/assets/aistudio/Blue_Raspberry_Kool-Aid_Jar_clean.png?v=2',
    alt: 'Kool-Aid Blue Raspberry Pineapples Jar',
    yieldLabel: 'Tart berry · Ice cold',
  },
};

const POUCH_PACKS: {
  pack: PouchPackLabel;
  price: number;
  scale: number;
  isDuo?: boolean;
}[] = [
  { pack: 'Single Pouch', price: 14, scale: 0.94 },
  { pack: 'Duo Pack', price: 26, scale: 1.0, isDuo: true },
  { pack: 'Party 4-Pack', price: 48, scale: 1.05 },
];

const JAR_PACKS: {
  pack: JarPackLabel;
  price: number;
  scale: number;
  isCollection?: boolean;
}[] = [
  { pack: 'Single Jar', price: 5, scale: 0.94 },
  { pack: '3-Jar Pack', price: 13, scale: 1.0 },
  { pack: '6-Flavor Box', price: 24, scale: 1.04, isCollection: true },
];

const POUCH_SHOWCASE: ShowcaseStage[] = [
  {
    src: POUCH_META['spicy-red'].src,
    alt: POUCH_META['spicy-red'].alt,
    title: 'Spicy Red Carne Seca',
    sub: 'Signature fiery red-chile beef jerky handcrafted in small batches',
    bg: 'radial-gradient(circle at 54% 40%, #c9201c 0%, #630c0b 54%, #1c0405 100%)',
    isWide: false,
    item: {
      line: 'carne-seca',
      flavorId: 'spicy-red',
      flavorName: 'Spicy Red',
      pack: 'Single Pouch',
      price: 14,
      thumb: POUCH_META['spicy-red'].src,
    },
  },
  {
    src: POUCH_META.classic.src,
    alt: POUCH_META.classic.alt,
    title: 'Classic Dark',
    sub: 'Deep smoky seasoning and slow-dried crunch in every strip',
    bg: 'radial-gradient(circle at 54% 40%, #7d251b 0%, #3d110d 54%, #160606 100%)',
    isWide: false,
    item: {
      line: 'carne-seca',
      flavorId: 'classic',
      flavorName: 'Classic Dark',
      pack: 'Single Pouch',
      price: 14,
      thumb: POUCH_META.classic.src,
    },
  },
  {
    src: POUCH_META.verde.src,
    alt: POUCH_META.verde.alt,
    title: 'Chile Verde',
    sub: 'Tangy jalapeño-lime crust sealed fresh in matte pouches',
    bg: 'radial-gradient(circle at 54% 40%, #24a840 0%, #0e521e 54%, #051c0a 100%)',
    isWide: false,
    item: {
      line: 'carne-seca',
      flavorId: 'verde',
      flavorName: 'Chile Verde',
      pack: 'Single Pouch',
      price: 14,
      thumb: POUCH_META.verde.src,
    },
  },
  {
    src: POUCH_DUO_IMG,
    alt: 'Antojos Locos Carne Seca Duo Pack',
    title: 'Carne Seca Duo Pack',
    sub: 'Classic Dark and Chile Verde paired together for double the flavor',
    bg: 'radial-gradient(circle at 50% 42%, #3a1917 0%, #190c0c 60%, #0b0708 100%)',
    isWide: true,
    item: {
      line: 'carne-seca',
      flavorId: 'classic',
      flavorName: 'Classic Dark + Chile Verde',
      pack: 'Duo Pack',
      price: 26,
      thumb: POUCH_DUO_IMG,
    },
  },
];

const JAR_SHOWCASE: ShowcaseStage[] = [
  {
    src: JAR_META.cherry.src,
    alt: JAR_META.cherry.alt,
    title: 'Cherry Classic',
    sub: 'Sweet, juicy, ice-cold orchard cherry crafted to crave',
    bg: 'radial-gradient(circle at 54% 40%, #d41c2c 0%, #6d0b16 54%, #1e0408 100%)',
    isWide: false,
    item: {
      line: 'kool-aid',
      flavorId: 'cherry',
      flavorName: 'Cherry',
      pack: 'Single Jar',
      price: 5,
      thumb: JAR_META.cherry.src,
    },
  },
  {
    src: JAR_META['blue-raspberry'].src,
    alt: JAR_META['blue-raspberry'].alt,
    title: 'Blue Raspberry',
    sub: 'Electric berry rush chilled for maximum crisp refreshment',
    bg: 'radial-gradient(circle at 54% 40%, #0d8cf0 0%, #053e82 54%, #03132b 100%)',
    isWide: false,
    item: {
      line: 'kool-aid',
      flavorId: 'blue-raspberry',
      flavorName: 'Blue Raspberry',
      pack: 'Single Jar',
      price: 5,
      thumb: JAR_META['blue-raspberry'].src,
    },
  },
  {
    src: JAR_META.orange.src,
    alt: JAR_META.orange.alt,
    title: 'Sunburst Orange',
    sub: 'Bright, zesty citrus refreshment sealed ice cold',
    bg: 'radial-gradient(circle at 54% 40%, #f77614 0%, #993700 54%, #2b0d00 100%)',
    isWide: false,
    item: {
      line: 'kool-aid',
      flavorId: 'orange',
      flavorName: 'Orange',
      pack: 'Single Jar',
      price: 5,
      thumb: JAR_META.orange.src,
    },
  },
  {
    src: JAR_COLLECTION_IMG,
    alt: 'Six-flavor Kool-Aid Pineapples jar collection',
    title: 'Six-Flavor Box',
    sub: 'Cherry, Grape, Blue Raspberry, Orange, Strawberry Lemonade & Lemonade',
    bg: 'radial-gradient(circle at 50% 42%, #2a2833 0%, #14131a 60%, #0a0a0e 100%)',
    isWide: true,
    item: {
      line: 'kool-aid',
      flavorId: 'cherry',
      flavorName: 'All 6 Flavors',
      pack: '6-Flavor Box',
      price: 24,
      thumb: JAR_COLLECTION_IMG,
    },
  },
];

const POUCH_CATALOG: CatalogProduct[] = [
  {
    id: 'pouch-spicy-red',
    line: 'carne-seca',
    flavorId: 'spicy-red',
    name: 'Spicy Red Pouch',
    note: 'Bold red-chile heat',
    pack: 'Single Pouch',
    price: 14,
    thumb: POUCH_META['spicy-red'].src,
  },
  {
    id: 'pouch-classic',
    line: 'carne-seca',
    flavorId: 'classic',
    name: 'Classic Dark Pouch',
    note: 'Smoky savory spice',
    pack: 'Single Pouch',
    price: 14,
    thumb: POUCH_META.classic.src,
  },
  {
    id: 'pouch-verde',
    line: 'carne-seca',
    flavorId: 'verde',
    name: 'Chile Verde Pouch',
    note: 'Zesty jalapeño lime',
    pack: 'Single Pouch',
    price: 14,
    thumb: POUCH_META.verde.src,
  },
  {
    id: 'pouch-duo',
    line: 'carne-seca',
    flavorId: 'classic',
    name: 'Carne Seca Duo Pack',
    note: 'Classic Dark + Chile Verde',
    pack: 'Duo Pack',
    price: 26,
    thumb: POUCH_DUO_IMG,
  },
];

const JAR_CATALOG: CatalogProduct[] = [
  {
    id: 'jar-cherry',
    line: 'kool-aid',
    flavorId: 'cherry',
    name: 'Cherry Jar',
    note: 'Sweet & juicy · Ice cold',
    pack: 'Single Jar',
    price: 5,
    thumb: JAR_META.cherry.src,
  },
  {
    id: 'jar-orange',
    line: 'kool-aid',
    flavorId: 'orange',
    name: 'Orange Jar',
    note: 'Zesty citrus · Ice cold',
    pack: 'Single Jar',
    price: 5,
    thumb: JAR_META.orange.src,
  },
  {
    id: 'jar-grape',
    line: 'kool-aid',
    flavorId: 'grape',
    name: 'Grape Jar',
    note: 'Bold grape · Ice cold',
    pack: 'Single Jar',
    price: 5,
    thumb: JAR_META.grape.src,
  },
  {
    id: 'jar-blue-raspberry',
    line: 'kool-aid',
    flavorId: 'blue-raspberry',
    name: 'Blue Raspberry Jar',
    note: 'Tart berry · Ice cold',
    pack: 'Single Jar',
    price: 5,
    thumb: JAR_META['blue-raspberry'].src,
  },
];

const ROUTE_TO_SECTION: Record<string, string> = {
  '/': 'hero',
  '/carne-seca': 'hero',
  '/kool-aid': 'hero',
  '/showcase': 'showcase',
  '/collection': 'craft',
  '/shop': 'order',
  '/contact': 'contact',
};

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [activeLine, setActiveLine] = useState<ProductLine>('carne-seca');
  const [pouchFlavor, setPouchFlavor] = useState<PouchFlavorId>('spicy-red');
  const [pouchPack, setPouchPack] = useState<PouchPackLabel>('Single Pouch');
  const [jarFlavor, setJarFlavor] = useState<JarFlavorId>('cherry');
  const [jarPack, setJarPack] = useState<JarPackLabel>('3-Jar Pack');

  const [activeStage, setActiveStage] = useState<number>(0);
  const [captionBlur, setCaptionBlur] = useState<boolean>(false);
  const [splitPct, setSplitPct] = useState<number>(50);
  const [splitAnimate, setSplitAnimate] = useState<boolean>(false);
  const [bag, setBag] = useState<BagItem[]>(() =>
    readStoredJson<BagItem[]>(BAG_STORAGE_KEY, [])
  );
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [checkedOut, setCheckedOut] = useState<boolean>(false);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);

  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [menuView, setMenuView] = useState<MenuView>('main');
  const [user, setUser] = useState<UserProfile | null>(() =>
    readStoredJson<UserProfile | null>(USER_STORAGE_KEY, null)
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    readStoredJson<OrderRecord[]>(ORDERS_STORAGE_KEY, [])
  );
  const [signInName, setSignInName] = useState<string>('');
  const [signInContact, setSignInContact] = useState<string>('');
  const [signInError, setSignInError] = useState<string>('');

  const [videoMuted, setVideoMuted] = useState<boolean>(true);
  const [videoPaused, setVideoPaused] = useState<boolean>(false);

  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const specsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const tiltWrapRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const showcaseRef = useRef<HTMLElement | null>(null);
  const frameRefs = useRef<(HTMLElement | null)[]>([]);
  const bentoGridRef = useRef<HTMLDivElement | null>(null);
  const compWrapRef = useRef<HTMLDivElement | null>(null);
  const jarVideoRef = useRef<HTMLVideoElement | null>(null);
  const lenisRef = useRef<InstanceType<typeof Lenis> | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const stageIdxRef = useRef<number>(0);
  const stageTimerRef = useRef<number | null>(null);
  const checkoutTimerRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const isPouchLine = activeLine === 'carne-seca';
  const activeFlavorAttr = isPouchLine ? pouchFlavor : jarFlavor;
  const activeShowcaseStages = isPouchLine ? POUCH_SHOWCASE : JAR_SHOWCASE;
  const currentStage = activeShowcaseStages[activeStage] ?? activeShowcaseStages[0];

  const scrollToSectionId = (sectionId: string, instant = false) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    if (lenisRef.current && !instant) {
      lenisRef.current.scrollTo(target, { offset: 0 });
    } else {
      target.scrollIntoView({ behavior: instant ? 'auto' : 'smooth' });
    }
  };

  const navigateTo = (
    e: { preventDefault: () => void },
    path: string,
    sectionId: string,
    nextLine?: ProductLine
  ) => {
    e.preventDefault();
    if (nextLine && nextLine !== activeLine) {
      setActiveLine(nextLine);
      stageIdxRef.current = 0;
      setActiveStage(0);
      if (window.innerWidth > 768) {
        frameRefs.current.forEach((frame, i) => {
          if (!frame) return;
          frame.style.clipPath =
            i === 0 ? 'inset(0 0 0 0%)' : 'inset(0 0 0 100%)';
        });
      }
    }
    if (window.location.pathname !== path || window.location.hash) {
      window.history.pushState({ sectionId, line: nextLine }, '', path);
    }
    scrollToSectionId(sectionId);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-flavor', activeFlavorAttr);
    document.documentElement.setAttribute('data-line', activeLine);
  }, [activeFlavorAttr, activeLine]);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const cleanupHeroGl = initHeroCanvas(heroCanvasRef.current);
    const cleanupSpecsGl = initSpecsCanvas(specsCanvasRef.current);

    let lenis: InstanceType<typeof Lenis> | null = null;
    let lenisTicker: ((time: number) => void) | null = null;
    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 1.05,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenisRef.current = lenis;
      lenis.on('scroll', ScrollTrigger.update);
      lenisTicker = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(lenisTicker);
      gsap.ticker.lagSmoothing(0);
    }

    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname || '/');
    }

    if (window.location.pathname === '/kool-aid') {
      setActiveLine('kool-aid');
    } else if (window.location.pathname === '/carne-seca') {
      setActiveLine('carne-seca');
    }

    const initialSection = ROUTE_TO_SECTION[window.location.pathname];
    if (initialSection && initialSection !== 'hero') {
      window.setTimeout(() => scrollToSectionId(initialSection), 120);
    }

    const onPopState = () => {
      if (window.location.pathname === '/kool-aid') {
        setActiveLine('kool-aid');
      } else if (window.location.pathname === '/carne-seca') {
        setActiveLine('carne-seca');
      }
      const sec = ROUTE_TO_SECTION[window.location.pathname] || 'hero';
      scrollToSectionId(sec);
    };
    window.addEventListener('popstate', onPopState);

    let targetRotX = 0;
    let targetRotY = 0;
    let curRotX = 0;
    let curRotY = 0;
    let velX = 0;
    let velY = 0;
    let tiltTicker: (() => void) | null = null;

    const heroStage = heroStageRef.current;
    const onHeroMove = (e: PointerEvent) => {
      if (!heroStage) return;
      const rect = heroStage.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetRotY = nx * 14;
      targetRotX = -ny * 10;
    };
    const onHeroLeave = () => {
      targetRotX = 0;
      targetRotY = 0;
    };

    if (heroStage && tiltWrapRef.current && !prefersReduced) {
      heroStage.addEventListener('pointermove', onHeroMove);
      heroStage.addEventListener('pointerleave', onHeroLeave);
      tiltTicker = () => {
        const ax = (targetRotX - curRotX) * 0.08;
        const ay = (targetRotY - curRotY) * 0.08;
        velX = (velX + ax) * 0.82;
        velY = (velY + ay) * 0.82;
        curRotX += velX;
        curRotY += velY;
        if (tiltWrapRef.current) {
          tiltWrapRef.current.style.transform = `rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg)`;
        }
        if (shadowRef.current) {
          shadowRef.current.style.transform = `translateX(${(-curRotY * 1.4).toFixed(1)}px) scale(${1 - Math.abs(curRotX) * 0.01})`;
        }
      };
      gsap.ticker.add(tiltTicker);
    }

    const mm = gsap.matchMedia();

    if (!prefersReduced) {
      mm.add('(min-width: 769px)', () => {
        const frames = frameRefs.current.filter(
          (el): el is HTMLElement => el !== null
        );
        if (showcaseRef.current && frames.length === 4) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: showcaseRef.current,
              start: 'top top',
              end: '+=280%',
              pin: true,
              scrub: 0.65,
              onUpdate: (self: { progress: number }) => {
                const t = self.progress * 3.5;
                let nextIdx = 0;
                if (t >= 3.07) nextIdx = 3;
                else if (t >= 2.02) nextIdx = 2;
                else if (t >= 0.97) nextIdx = 1;

                if (nextIdx !== stageIdxRef.current) {
                  stageIdxRef.current = nextIdx;
                  setCaptionBlur(true);
                  if (stageTimerRef.current !== null) {
                    window.clearTimeout(stageTimerRef.current);
                  }
                  stageTimerRef.current = window.setTimeout(() => {
                    stageTimerRef.current = null;
                    setActiveStage(nextIdx);
                    setCaptionBlur(false);
                  }, 100);
                }
              },
            },
          });

          const wipeStarts = [0.25, 1.3, 2.35];
          frames.forEach((frame, i) => {
            if (i === 0) return;
            tl.fromTo(
              frame,
              { clipPath: 'inset(0 0 0 100%)' },
              { clipPath: 'inset(0 0 0 0%)', ease: 'none', duration: 0.8 },
              wipeStarts[i - 1]
            );
          });
          tl.set({}, {}, 3.5);
        }
      });

      mm.add('all', () => {
        if (bentoGridRef.current) {
          gsap.from('.reveal-tile', {
            y: 28,
            scale: 0.96,
            opacity: 0,
            duration: 0.65,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: bentoGridRef.current,
              start: 'top 84%',
              once: true,
            },
          });
        }
      });
    }

    return () => {
      if (stageTimerRef.current !== null) {
        window.clearTimeout(stageTimerRef.current);
        stageTimerRef.current = null;
      }
      if (checkoutTimerRef.current !== null) {
        window.clearTimeout(checkoutTimerRef.current);
        checkoutTimerRef.current = null;
      }
      cleanupHeroGl();
      cleanupSpecsGl();
      mm.revert();
      if (tiltTicker) gsap.ticker.remove(tiltTicker);
      if (lenisTicker) gsap.ticker.remove(lenisTicker);
      lenis?.destroy();
      lenisRef.current = null;
      window.removeEventListener('popstate', onPopState);
      heroStage?.removeEventListener('pointermove', onHeroMove);
      heroStage?.removeEventListener('pointerleave', onHeroLeave);
    };
  }, []);

  useEffect(() => {
    writeStoredJson(BAG_STORAGE_KEY, bag);
  }, [bag]);

  useEffect(() => {
    writeStoredJson(USER_STORAGE_KEY, user);
  }, [user]);

  useEffect(() => {
    writeStoredJson(ORDERS_STORAGE_KEY, orders);
  }, [orders]);

  useEffect(() => {
    if (jarVideoRef.current) {
      jarVideoRef.current.muted = videoMuted;
    }
  }, [videoMuted, activeLine]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (drawerOpen) setDrawerOpen(false);
        if (menuOpen) setMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, menuOpen]);

  const selectStage = (idx: number) => {
    const wrapped =
      ((idx % activeShowcaseStages.length) + activeShowcaseStages.length) %
      activeShowcaseStages.length;
    stageIdxRef.current = wrapped;
    setCaptionBlur(true);
    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
    }
    stageTimerRef.current = window.setTimeout(() => {
      stageTimerRef.current = null;
      setActiveStage(wrapped);
      setCaptionBlur(false);
    }, 90);
    if (window.innerWidth > 768) {
      frameRefs.current.forEach((frame, i) => {
        if (!frame) return;
        frame.style.clipPath =
          i <= wrapped ? 'inset(0 0 0 0%)' : 'inset(0 0 0 100%)';
      });
    }
  };

  const handleShowcaseTouchStart = (e: {
    touches: { [index: number]: { clientX: number; clientY: number } };
  }) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
  };

  const handleShowcaseTouchEnd = (e: {
    changedTouches: { [index: number]: { clientX: number; clientY: number } };
  }) => {
    const touch = e.changedTouches[0];
    if (
      !touch ||
      touchStartXRef.current === null ||
      touchStartYRef.current === null
    ) {
      return;
    }
    const dx = touch.clientX - touchStartXRef.current;
    const dy = touch.clientY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      selectStage(stageIdxRef.current + (dx < 0 ? 1 : -1));
    }
  };

  const updateSplit = (pct: number, animate: boolean) => {
    const clamped = Math.max(0, Math.min(100, pct));
    setSplitAnimate(animate);
    setSplitPct(clamped);
  };

  const handleCompPointerDown = (e: {
    currentTarget: HTMLDivElement;
    pointerId: number;
    clientX: number;
  }) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerMove = (e: {
    currentTarget: HTMLDivElement;
    clientX: number;
  }) => {
    if (!isDraggingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerUp = () => {
    isDraggingRef.current = false;
  };

  const cancelPendingCheckout = () => {
    if (checkoutTimerRef.current !== null) {
      window.clearTimeout(checkoutTimerRef.current);
      checkoutTimerRef.current = null;
      setCheckedOut(false);
    }
  };

  const pushItemToBag = (itemToAdd: Omit<BagItem, 'qty'>) => {
    cancelPendingCheckout();
    setBag((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.line === itemToAdd.line &&
          item.flavorId === itemToAdd.flavorId &&
          item.pack === itemToAdd.pack
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { ...itemToAdd, qty: 1 }];
    });
    setDrawerOpen(true);
  };

  const activePouchPackMeta =
    POUCH_PACKS.find((p) => p.pack === pouchPack) ?? POUCH_PACKS[0];
  const activeJarPackMeta =
    JAR_PACKS.find((p) => p.pack === jarPack) ?? JAR_PACKS[1];

  const currentPrice = isPouchLine
    ? activePouchPackMeta.price
    : activeJarPackMeta.price;
  const currentScale = isPouchLine
    ? activePouchPackMeta.scale
    : activeJarPackMeta.scale;

  const isWidePreview = isPouchLine
    ? Boolean(activePouchPackMeta.isDuo)
    : Boolean(activeJarPackMeta.isCollection);

  const activeHeroImg = isPouchLine
    ? POUCH_META[pouchFlavor].src
    : JAR_META[jarFlavor].src;
  const activeHeroAlt = isPouchLine
    ? POUCH_META[pouchFlavor].alt
    : JAR_META[jarFlavor].alt;

  const activeOrderImg = isPouchLine
    ? activePouchPackMeta.isDuo
      ? POUCH_DUO_IMG
      : POUCH_META[pouchFlavor].src
    : activeJarPackMeta.isCollection
      ? JAR_COLLECTION_IMG
      : JAR_META[jarFlavor].src;

  const activeOrderAlt = isPouchLine
    ? activePouchPackMeta.isDuo
      ? 'Antojos Locos Carne Seca Duo Pack'
      : POUCH_META[pouchFlavor].alt
    : activeJarPackMeta.isCollection
      ? 'Kool-Aid 6-Flavor Jar Box'
      : JAR_META[jarFlavor].alt;

  const addConfiguredToBag = () => {
    const newItem: Omit<BagItem, 'qty'> = isPouchLine
      ? {
          line: 'carne-seca',
          flavorId: pouchFlavor,
          flavorName: activePouchPackMeta.isDuo
            ? 'Classic Dark + Chile Verde'
            : POUCH_META[pouchFlavor].name,
          pack: pouchPack,
          price: activePouchPackMeta.price,
          thumb: activePouchPackMeta.isDuo
            ? POUCH_DUO_IMG
            : POUCH_META[pouchFlavor].src,
        }
      : {
          line: 'kool-aid',
          flavorId: jarFlavor,
          flavorName: activeJarPackMeta.isCollection
            ? 'All 6 Flavors'
            : JAR_META[jarFlavor].name,
          pack: jarPack,
          price: activeJarPackMeta.price,
          thumb: activeJarPackMeta.isCollection
            ? JAR_COLLECTION_IMG
            : JAR_META[jarFlavor].src,
        };
    pushItemToBag(newItem);
  };

  const selectCatalogCard = (product: CatalogProduct) => {
    if (product.line === 'carne-seca') {
      setActiveLine('carne-seca');
      setPouchFlavor(product.flavorId as PouchFlavorId);
      setPouchPack(product.pack as PouchPackLabel);
    } else {
      setActiveLine('kool-aid');
      setJarFlavor(product.flavorId as JarFlavorId);
      setJarPack(product.pack as JarPackLabel);
    }
    scrollToSectionId('order');
  };

  const updateBagQty = (idx: number, delta: number) => {
    cancelPendingCheckout();
    setBag((prev) => {
      const next = [...prev];
      const updatedQty = next[idx].qty + delta;
      if (updatedQty <= 0) {
        next.splice(idx, 1);
      } else {
        next[idx] = { ...next[idx], qty: updatedQty };
      }
      return next;
    });
  };

  const openMenuTo = (view: MenuView = 'main') => {
    setDrawerOpen(false);
    setMenuView(view);
    setSignInError('');
    setMenuOpen(true);
  };

  const handleSignInSubmit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const cleanName = signInName.trim();
    const cleanContact = signInContact.trim();
    if (!cleanName || !cleanContact) {
      setSignInError('Please enter your name and email or phone.');
      return;
    }
    const profile: UserProfile = {
      name: cleanName,
      contact: cleanContact,
      signedInAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };
    setUser(profile);
    setSignInName('');
    setSignInContact('');
    setSignInError('');
    setMenuView('orders');
  };

  const handleSignOut = () => {
    setUser(null);
    setMenuView('main');
  };

  const toggleVideoPlay = () => {
    const video = jarVideoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play();
      setVideoPaused(false);
    } else {
      video.pause();
      setVideoPaused(true);
    }
  };

  const toggleVideoMute = () => {
    const video = jarVideoRef.current;
    const nextMuted = !videoMuted;
    setVideoMuted(nextMuted);
    if (video) {
      video.muted = nextMuted;
      if (video.paused) {
        void video.play();
        setVideoPaused(false);
      }
    }
  };

  const handleCheckout = () => {
    if (checkedOut || bag.length === 0) return;
    if (checkoutTimerRef.current !== null) {
      window.clearTimeout(checkoutTimerRef.current);
    }
    const orderTotal = bag.reduce((sum, item) => sum + item.price * item.qty, 0);
    const newOrderId = `AL-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: OrderRecord = {
      id: newOrderId,
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }),
      customerName: user?.name ?? 'Guest Customer',
      items: bag.map((item) => ({ ...item })),
      total: orderTotal,
      stepIndex: 1,
      eta: 'Ready today · Hollister, CA',
    };
    setOrders((prev) => [newOrder, ...prev]);
    setLastOrderId(newOrderId);
    setCheckedOut(true);
    checkoutTimerRef.current = window.setTimeout(() => {
      checkoutTimerRef.current = null;
      setBag([]);
      setCheckedOut(false);
    }, 900);
  };

  const reorderItems = (order: OrderRecord) => {
    setBag((prev) => {
      const next = [...prev];
      order.items.forEach((orderItem) => {
        const idx = next.findIndex(
          (i) =>
            i.line === orderItem.line &&
            i.flavorId === orderItem.flavorId &&
            i.pack === orderItem.pack
        );
        if (idx >= 0) {
          next[idx] = { ...next[idx], qty: next[idx].qty + orderItem.qty };
        } else {
          next.push({ ...orderItem });
        }
      });
      return next;
    });
    setMenuOpen(false);
    setDrawerOpen(true);
  };

  const totalQty = bag.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = bag.reduce((sum, item) => sum + item.price * item.qty, 0);

  const primaryShelfProducts = isPouchLine ? POUCH_CATALOG : JAR_CATALOG;
  const crossSellProducts = isPouchLine ? JAR_CATALOG : POUCH_CATALOG;

  return (
    <>
      <div className="grain-overlay" aria-hidden="true" />

      <header className="site-header" id="site-header">
        <div className="header-inner">
          <div className="header-left">
            <button
              type="button"
              className="icon-btn menu-trigger-btn"
              id="menu-trigger"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => openMenuTo('main')}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <line
                  x1="3"
                  y1="6"
                  x2="21"
                  y2="6"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <line
                  x1="3"
                  y1="12"
                  x2="21"
                  y2="12"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <line
                  x1="3"
                  y1="18"
                  x2="21"
                  y2="18"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            <a
              href="/"
              className="brand-lockup"
              aria-label="Antojos Locos Home"
              onClick={(e) => navigateTo(e, '/', 'hero')}
            >
              <img
                src={BRAND_LOGO}
                alt="Antojos Locos"
                className="brand-logo-img"
                referrerPolicy="no-referrer"
                width={48}
                height={52}
              />
              <span className="brand-wordmark">Antojos Locos</span>
            </a>
          </div>

          <nav className="header-links" aria-label="Primary">
            <a
              href="/carne-seca"
              className={`nav-link nav-link-line${isPouchLine ? ' is-active' : ''}`}
              onClick={(e) => navigateTo(e, '/carne-seca', 'hero', 'carne-seca')}
            >
              Carne Seca
            </a>
            <a
              href="/kool-aid"
              className={`nav-link nav-link-line${!isPouchLine ? ' is-active' : ''}`}
              onClick={(e) => navigateTo(e, '/kool-aid', 'hero', 'kool-aid')}
            >
              Kool-Aid Jars
            </a>
            <a
              href="/collection"
              className="nav-link nav-link-secondary"
              onClick={(e) => navigateTo(e, '/collection', 'craft')}
            >
              Collection
            </a>
            <a
              href="/shop"
              className="nav-link nav-link-secondary"
              onClick={(e) => navigateTo(e, '/shop', 'order')}
            >
              Shop
            </a>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn account-trigger-desktop"
              aria-label={user ? `Account (${user.name})` : 'Sign in & Orders'}
              title={user ? `${user.name} · Orders` : 'Sign in & Orders'}
              onClick={() => openMenuTo(user ? 'orders' : 'signin')}
            >
              {user ? (
                <span className="account-initial">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              ) : (
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="12"
                    cy="8"
                    r="4"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <path
                    d="M4.5 20C5.7 16.6 8.5 14.5 12 14.5C15.5 14.5 18.3 16.6 19.5 20"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </button>
            <button
              type="button"
              className="icon-btn theme-toggle"
              id="theme-toggle"
              aria-label="Toggle color theme"
              title="Switch light or dark theme"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              <svg
                id="theme-icon-sun"
                width="19"
                height="19"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="128" cy="128" r="56" stroke="currentColor" strokeWidth="18" />
                <line x1="128" y1="24" x2="128" y2="44" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="128" y1="212" x2="128" y2="232" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="24" y1="128" x2="44" y2="128" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="212" y1="128" x2="232" y2="128" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="54" y1="54" x2="68" y2="68" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="188" y1="188" x2="202" y2="202" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="54" y1="202" x2="68" y2="188" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="188" y1="68" x2="202" y2="54" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
              </svg>
              <svg
                id="theme-icon-moon"
                width="19"
                height="19"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M210.69 158.18A96.78 96.78 0 0 1 192 160 96.11 96.11 0 0 1 96 64a96.78 96.78 0 0 1 1.82-18.69A96.04 96.04 0 1 0 210.69 158.18Z"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              type="button"
              className="icon-btn bag-trigger"
              id="bag-trigger"
              aria-label="Open order bag"
              onClick={() => setDrawerOpen(true)}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="32"
                  y="72"
                  width="192"
                  height="144"
                  rx="16"
                  stroke="currentColor"
                  strokeWidth="18"
                />
                <path
                  d="M88 72V64a40 40 0 0 1 80 0v8"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
              </svg>
              <span className="bag-count" id="bag-count">
                {totalQty}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* SECTION 1: Dedicated Product-Line Hero */}
        <section id="hero" className="hero">
          <canvas
            ref={heroCanvasRef}
            id="hero-gl-canvas"
            className="hero-canvas"
            aria-hidden="true"
          />

          <div className="container hero-grid">
            <div className="hero-copy">
              <h1 className="hero-title">
                {isPouchLine
                  ? 'Handcrafted Carne Seca.'
                  : 'Sweet. Juicy. Ice cold.'}
              </h1>
              <p className="hero-sub">
                {isPouchLine
                  ? 'Small-batch spiced beef jerky sealed fresh in Hollister, California — fiery Spicy Red, smoky Classic Dark, and zesty Chile Verde.'
                  : '9 delicious flavors of Kool-Aid Pineapples made to crave in Hollister, California. Real flavor, real good, real Kool-Aid.'}
              </p>

              <div className="hero-actions">
                <a
                  href="/shop"
                  className="btn btn-primary magnetic-btn"
                  onClick={(e) => navigateTo(e, '/shop', 'order')}
                >
                  {isPouchLine ? 'Shop Carne Seca' : 'Shop Kool-Aid Jars'}
                </a>
                <a
                  href="/showcase"
                  className="btn btn-ghost"
                  onClick={(e) => navigateTo(e, '/showcase', 'showcase')}
                >
                  Explore Flavors
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 256 256"
                    fill="none"
                    aria-hidden="true"
                  >
                    <line
                      x1="64"
                      y1="64"
                      x2="192"
                      y2="192"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                    />
                    <polyline
                      points="88 192 192 192 192 88"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>
              </div>
            </div>

            <div className="hero-stage" ref={heroStageRef} id="hero-stage">
              <div
                className="flask-tilt-wrap"
                ref={tiltWrapRef}
                id="flask-tilt-wrap"
              >
                <img
                  src={activeHeroImg}
                  alt={activeHeroAlt}
                  className="flask-hero-img"
                  id="hero-flask-img"
                  data-flavor={activeFlavorAttr}
                  width={900}
                  height={1200}
                />
              </div>
              <div className="flask-shadow" ref={shadowRef} aria-hidden="true" />

              {isPouchLine ? (
                <div
                  className="hero-swatches"
                  role="radiogroup"
                  aria-label="Select Carne Seca pouch flavor"
                >
                  {(Object.keys(POUCH_META) as PouchFlavorId[]).map((key) => {
                    const meta = POUCH_META[key];
                    const isActive = pouchFlavor === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="radio"
                        className={`swatch-btn${isActive ? ' is-active' : ''}`}
                        aria-checked={isActive}
                        aria-label={`${meta.name} Carne Seca`}
                        onClick={() => setPouchFlavor(key)}
                      >
                        <span
                          className="swatch-dot"
                          style={{ background: meta.dot }}
                        />
                        <span className="swatch-label">{meta.name}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div
                  className="hero-swatches"
                  role="radiogroup"
                  aria-label="Select Kool-Aid jar flavor"
                >
                  {(Object.keys(JAR_META) as JarFlavorId[]).map((key) => {
                    const meta = JAR_META[key];
                    const isActive = jarFlavor === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="radio"
                        className={`swatch-btn${isActive ? ' is-active' : ''}`}
                        aria-checked={isActive}
                        aria-label={`${meta.name} Kool-Aid Jar`}
                        onClick={() => setJarFlavor(key)}
                      >
                        <span
                          className="swatch-dot"
                          style={{ background: meta.dot }}
                        />
                        <span className="swatch-label">{meta.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* SECTION 2: Pinned 4-Stage Dedicated Showcase with Live Price + Quick Add */}
        <section id="showcase" ref={showcaseRef} className="showcase-pin">
          <div
            className="showcase-viewport"
            id="showcase-viewport"
            onTouchStart={handleShowcaseTouchStart}
            onTouchEnd={handleShowcaseTouchEnd}
          >
            <div className="showcase-frames" id="showcase-frames">
              {activeShowcaseStages.map((stage, i) => (
                <figure
                  key={i}
                  ref={(el: HTMLElement | null) => {
                    frameRefs.current[i] = el;
                  }}
                  className={`showcase-frame${i === 0 ? ' is-first' : ''}${activeStage === i ? ' is-active' : ''}`}
                  style={{ background: stage.bg }}
                  data-index={i}
                >
                  <img
                    src={stage.src}
                    alt={stage.alt}
                    referrerPolicy="no-referrer"
                    className={`showcase-img${stage.isWide ? ' is-wide' : ''}`}
                  />
                </figure>
              ))}
            </div>

            <div className="showcase-hud">
              <div
                className={`showcase-caption${captionBlur ? ' is-blurring' : ''}`}
                id="showcase-caption"
              >
                <h2 className="caption-title" id="caption-title">
                  {currentStage.title}
                </h2>
                <p className="caption-sub" id="caption-sub">
                  {currentStage.sub}
                </p>
              </div>

              <div className="showcase-controls">
                <div className="showcase-buy">
                  <span className="showcase-price">
                    ${currentStage.item.price}
                  </span>
                  <button
                    type="button"
                    className="showcase-add-btn"
                    onClick={() => pushItemToBag(currentStage.item)}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 256 256"
                      fill="none"
                      aria-hidden="true"
                    >
                      <rect
                        x="32"
                        y="72"
                        width="192"
                        height="144"
                        rx="16"
                        stroke="currentColor"
                        strokeWidth="22"
                      />
                      <path
                        d="M88 72V64a40 40 0 0 1 80 0v8"
                        stroke="currentColor"
                        strokeWidth="22"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span>Add to Bag</span>
                  </button>
                </div>

                <div
                  className="showcase-dots"
                  role="tablist"
                  aria-label="Showcase flavors"
                >
                  {activeShowcaseStages.map((stage, i) => (
                    <button
                      key={i}
                      type="button"
                      role="tab"
                      aria-selected={activeStage === i}
                      className={`stage-dot${activeStage === i ? ' is-active' : ''}`}
                      aria-label={stage.title}
                      onClick={() => selectStage(i)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Hosted Commercial Film exclusively inside Kool-Aid Jars view */}
        {!isPouchLine && (
          <section id="jar-film" className="jar-video-section">
            <div className="container">
              <div className="jar-video-header">
                <span className="catalog-eyebrow">Studio Commercial</span>
                <h2 className="section-title">Pure Cherry Flavor Experience.</h2>
                <p className="section-sub">
                  An explosion of ice-cold orchard cherry freshness sealed inside every Antojos Locos Kool-Aid jar.
                </p>
              </div>

              <div className="jar-video-card">
                <div className="jar-video-stage">
                  <video
                    ref={jarVideoRef}
                    src={JAR_VIDEO_SRC}
                    autoPlay
                    muted={videoMuted}
                    loop
                    playsInline
                    preload="metadata"
                    className="jar-video-el"
                    onClick={toggleVideoPlay}
                  />
                  <div className="jar-video-controls">
                    <button
                      type="button"
                      className="video-ctrl-btn"
                      aria-label={videoPaused ? 'Play video' : 'Pause video'}
                      onClick={toggleVideoPlay}
                    >
                      {videoPaused ? (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.86-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
                        </svg>
                      ) : (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <rect x="6" y="4" width="4" height="16" rx="1.2" />
                          <rect x="14" y="4" width="4" height="16" rx="1.2" />
                        </svg>
                      )}
                    </button>
                    <button
                      type="button"
                      className="video-ctrl-btn video-ctrl-sound"
                      aria-label={videoMuted ? 'Unmute video sound' : 'Mute video sound'}
                      onClick={toggleVideoMute}
                    >
                      {videoMuted ? (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M11 5 6 9H2v6h4l5 4V5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                          <line x1="22" y1="9" x2="16" y2="15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                          <line x1="16" y1="9" x2="22" y2="15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      ) : (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M11 5 6 9H2v6h4l5 4V5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                          <path d="M15.5 8.5a5 5 0 0 1 0 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                          <path d="M18.8 5.5a9 9 0 0 1 0 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      )}
                      <span>{videoMuted ? 'Sound Off' : 'Sound On'}</span>
                    </button>
                  </div>
                </div>

                <div className="jar-video-bar">
                  <div className="jar-video-meta">
                    <span className="jar-video-product">Kool-Aid Cherry Jar</span>
                    <span className="jar-video-sep" aria-hidden="true">·</span>
                    <span className="jar-video-detail">Ice-cold wide-mouth jar · $5</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() =>
                      pushItemToBag({
                        line: 'kool-aid',
                        flavorId: 'cherry',
                        flavorName: 'Cherry',
                        pack: 'Single Jar',
                        price: 5,
                        thumb: JAR_META.cherry.src,
                      })
                    }
                  >
                    Add Cherry Jar — $5
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 3: Dedicated Flavor Comparison Slider */}
        <section id="thermal" className="thermal-section">
          <div className="container thermal-grid">
            <div
              className="comparison-wrap"
              ref={compWrapRef}
              id="comparison-wrap"
              onPointerDown={handleCompPointerDown}
              onPointerMove={handleCompPointerMove}
              onPointerUp={handleCompPointerUp}
              onPointerCancel={handleCompPointerUp}
            >
              <div
                className={`comparison-layer ${
                  isPouchLine ? 'comparison-pouch-right' : 'comparison-hot'
                }`}
              >
                <img
                  src={
                    isPouchLine
                      ? POUCH_META['spicy-red'].src
                      : JAR_META.orange.src
                  }
                  alt={
                    isPouchLine
                      ? POUCH_META['spicy-red'].alt
                      : JAR_META.orange.alt
                  }
                  className="comparison-img"
                />
              </div>

              <div
                className={`comparison-layer ${
                  isPouchLine ? 'comparison-pouch-left' : 'comparison-cold'
                }`}
                id="comparison-cold"
                style={{
                  clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
                  transition: splitAnimate
                    ? 'clip-path 380ms var(--ease-out)'
                    : 'none',
                }}
              >
                <img
                  src={
                    isPouchLine
                      ? POUCH_META.verde.src
                      : JAR_META['blue-raspberry'].src
                  }
                  alt={
                    isPouchLine
                      ? POUCH_META.verde.alt
                      : JAR_META['blue-raspberry'].alt
                  }
                  className="comparison-img"
                />
              </div>

              <div
                className={`comparison-handle${
                  splitPct <= 2 || splitPct >= 98 ? ' is-edge' : ''
                }`}
                id="comparison-handle"
                role="slider"
                tabIndex={0}
                aria-label={
                  isPouchLine
                    ? 'Compare Chile Verde and Spicy Red Carne Seca pouches'
                    : 'Compare Blue Raspberry and Orange Kool-Aid jars'
                }
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(splitPct)}
                style={{
                  left: `clamp(22px, ${splitPct}%, calc(100% - 22px))`,
                  transition: splitAnimate
                    ? 'left 380ms var(--ease-out)'
                    : 'none',
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') updateSplit(splitPct - 8, true);
                  if (e.key === 'ArrowRight') updateSplit(splitPct + 8, true);
                }}
              >
                <div className="handle-line" />
                <div className="handle-knob" aria-hidden="true">
                  <span className="grip-bar" />
                  <span className="grip-bar" />
                  <span className="grip-bar" />
                </div>
              </div>

              <span className="comparison-badge comparison-badge-left">
                <span
                  className="comparison-badge-dot"
                  style={{
                    background: isPouchLine ? '#22A83B' : '#0077E6',
                  }}
                />
                {isPouchLine ? 'Chile Verde' : 'Blue Raspberry'}
              </span>
              <span className="comparison-badge comparison-badge-right">
                <span
                  className="comparison-badge-dot"
                  style={{
                    background: isPouchLine ? '#D62822' : '#F96B00',
                  }}
                />
                {isPouchLine ? 'Spicy Red' : 'Sunburst Orange'}
              </span>
            </div>

            <div className="thermal-copy">
              <h2 className="section-title">
                {isPouchLine
                  ? 'Zesty verde or fiery red.'
                  : 'Cool berry or zesty citrus.'}
              </h2>
              <p className="section-sub">
                {isPouchLine
                  ? 'Slide to compare our two boldest Carne Seca recipes — tangy jalapeño-lime Verde and signature Spicy Red chile, sealed fresh in every pouch.'
                  : 'Slide between ice-cold Blue Raspberry and sunlit Orange Kool-Aid Pineapples — sweet, juicy, and made to crave.'}
              </p>

              <div
                className="segmented-control"
                role="tablist"
                aria-label="Flavor comparison"
              >
                <button
                  type="button"
                  role="tab"
                  className={`seg-btn${splitPct >= 98 ? ' is-active' : ''}`}
                  aria-selected={splitPct >= 98}
                  onClick={() => updateSplit(100, true)}
                >
                  {isPouchLine ? 'Chile Verde' : 'Blue Raspberry'}
                </button>
                <button
                  type="button"
                  role="tab"
                  className={`seg-btn${splitPct <= 2 ? ' is-active' : ''}`}
                  aria-selected={splitPct <= 2}
                  onClick={() => updateSplit(0, true)}
                >
                  {isPouchLine ? 'Spicy Red' : 'Sunburst Orange'}
                </button>
              </div>

              <div className="thermal-metrics">
                <div className="metric-item">
                  <span className="metric-value">
                    {isPouchLine ? '100%' : '9'}
                  </span>
                  <span className="metric-label">
                    {isPouchLine ? 'Hand-seasoned beef' : 'Signature jar flavors'}
                  </span>
                </div>
                <div className="metric-item">
                  <span className="metric-value">
                    {isPouchLine ? '3' : 'Ice Cold'}
                  </span>
                  <span className="metric-label">
                    {isPouchLine ? 'Signature spices' : 'Served fresh daily'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: Dedicated 3-Tile Editorial Bento */}
        <section id="craft" className="bento-section">
          <div className="container">
            <div className="section-header-stack">
              <h2 className="section-title">
                {isPouchLine
                  ? 'Small-batch craft.'
                  : 'Made for every craving.'}
              </h2>
            </div>

            <div className="bento-grid" ref={bentoGridRef}>
              <article
                className="bento-tile bento-tall reveal-tile"
                onClick={(e) => navigateTo(e, '/shop', 'order')}
              >
                <img
                  src={isPouchLine ? POUCH_DUO_IMG : JAR_META.grape.src}
                  alt={
                    isPouchLine
                      ? 'Antojos Locos Carne Seca Duo Pack'
                      : JAR_META.grape.alt
                  }
                  className="bento-img"
                />
                <div className="bento-footer">
                  <h3 className="bento-title">
                    {isPouchLine ? 'Carne Seca Duo Pack' : 'Bold Grape Classic'}
                  </h3>
                  <p className="bento-sub">
                    {isPouchLine
                      ? 'Classic Dark and Chile Verde sealed fresh together'
                      : 'Deep sweet grape flavor chilled for maximum refreshment'}
                  </p>
                </div>
              </article>

              <article
                className="bento-tile bento-top reveal-tile"
                onClick={(e) => navigateTo(e, '/shop', 'order')}
              >
                <img
                  src={isPouchLine ? POUCH_META.classic.src : JAR_COLLECTION_IMG}
                  alt={
                    isPouchLine
                      ? POUCH_META.classic.alt
                      : 'Six-flavor Kool-Aid Pineapples jar collection'
                  }
                  className="bento-img"
                />
                <div className="bento-footer">
                  <h3 className="bento-title">
                    {isPouchLine ? 'Classic Dark Spice' : '6-Flavor Lineup'}
                  </h3>
                  <p className="bento-sub">
                    {isPouchLine
                      ? 'Rich savory marinade slow-dried to perfection'
                      : 'Six iconic flavors packed in one curated box'}
                  </p>
                </div>
              </article>

              <article className="bento-tile bento-bottom reveal-tile">
                <canvas
                  ref={specsCanvasRef}
                  id="specs-gl-canvas"
                  className="specs-canvas"
                  aria-hidden="true"
                />
                <div className="bento-footer bento-footer-specs">
                  <div>
                    <h3 className="bento-title">
                      {isPouchLine ? 'Resealable Pouch' : 'Wide-Mouth Jar'}
                    </h3>
                    <p className="bento-sub">
                      {isPouchLine
                        ? 'Locks in bold spice & crunch'
                        : 'Sealed cold for maximum flavor'}
                    </p>
                  </div>
                  <span className="spec-origin">Hollister, California</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SECTION 5: Dedicated Product Configurator */}
        <section id="order" className="order-section">
          <div className="container order-grid">
            <div className="order-preview" id="order-preview">
              <div className="order-plinth" aria-hidden="true" />
              <img
                src={activeOrderImg}
                alt={activeOrderAlt}
                className={`order-flask-img${
                  isWidePreview ? ' is-collection' : ''
                }`}
                id="order-flask-img"
                data-flavor={activeFlavorAttr}
                width={isWidePreview ? 1200 : 900}
                height={isWidePreview ? 900 : 1200}
                style={{ transform: `scale(${currentScale})` }}
              />
            </div>

            <div className="order-panel">
              <h2 className="section-title">
                {isPouchLine ? 'Carne Seca Pouch' : 'Kool-Aid Jar'}
              </h2>
              <p className="order-price" id="order-price">
                ${currentPrice}
              </p>

              <div className="config-group">
                <span className="config-label">Flavor</span>
                <div className="option-row" id="order-finish-row">
                  {isPouchLine
                    ? (Object.keys(POUCH_META) as PouchFlavorId[]).map((key) => {
                        const meta = POUCH_META[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            className={`pill-option${
                              pouchFlavor === key ? ' is-active' : ''
                            }`}
                            onClick={() => setPouchFlavor(key)}
                          >
                            <span
                              className="dot"
                              style={{ background: meta.dot }}
                            />
                            {meta.name}
                          </button>
                        );
                      })
                    : (Object.keys(JAR_META) as JarFlavorId[]).map((key) => {
                        const meta = JAR_META[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            className={`pill-option${
                              jarFlavor === key ? ' is-active' : ''
                            }`}
                            onClick={() => setJarFlavor(key)}
                          >
                            <span
                              className="dot"
                              style={{ background: meta.dot }}
                            />
                            {meta.name}
                          </button>
                        );
                      })}
                </div>
              </div>

              <div className="config-group">
                <span className="config-label">Pack Size</span>
                <div className="option-row" id="order-size-row">
                  {isPouchLine
                    ? POUCH_PACKS.map((opt) => (
                        <button
                          key={opt.pack}
                          type="button"
                          className={`pill-option${
                            pouchPack === opt.pack ? ' is-active' : ''
                          }`}
                          onClick={() => setPouchPack(opt.pack)}
                        >
                          {opt.pack}
                        </button>
                      ))
                    : JAR_PACKS.map((opt) => (
                        <button
                          key={opt.pack}
                          type="button"
                          className={`pill-option${
                            jarPack === opt.pack ? ' is-active' : ''
                          }`}
                          onClick={() => setJarPack(opt.pack)}
                        >
                          {opt.pack}
                        </button>
                      ))}
                </div>
              </div>

              <div className="spec-list">
                {isPouchLine ? (
                  <>
                    <div className="spec-row">
                      <span className="spec-key">Profile</span>
                      <span className="spec-val">
                        {activePouchPackMeta.isDuo
                          ? 'Classic Dark + Chile Verde'
                          : POUCH_META[pouchFlavor].heat}
                      </span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">Packaging</span>
                      <span className="spec-val">
                        Matte resealable freshness pouch
                      </span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">Crafted In</span>
                      <span className="spec-val">Hollister, California</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="spec-row">
                      <span className="spec-key">Profile</span>
                      <span className="spec-val">
                        {activeJarPackMeta.isCollection
                          ? '6 full-size flavor jars'
                          : JAR_META[jarFlavor].yieldLabel}
                      </span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">Packaging</span>
                      <span className="spec-val">
                        Sealed wide-mouth freshness jar
                      </span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">Crafted In</span>
                      <span className="spec-val">Hollister, California</span>
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                className="btn btn-primary btn-full magnetic-btn"
                id="add-to-bag-btn"
                onClick={addConfiguredToBag}
              >
                <span className="btn-label" id="add-to-bag-label">
                  Add to Bag - ${currentPrice}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 6: Product Shelves (More from Current Line + Cross-Sell Other Line) */}
        <section className="catalog-section" aria-label="Shop all products">
          <div className="container">
            <div className="catalog-block">
              <div className="catalog-header">
                <div>
                  <span className="catalog-eyebrow">
                    {isPouchLine ? 'Carne Seca Lineup' : 'Kool-Aid Jar Lineup'}
                  </span>
                  <h2 className="catalog-title">
                    {isPouchLine
                      ? 'More Carne Seca flavors'
                      : 'More Kool-Aid flavors'}
                  </h2>
                </div>
              </div>

              <div className="catalog-grid">
                {primaryShelfProducts.map((product) => (
                  <article key={product.id} className="product-card">
                    <div
                      className="product-card-media"
                      onClick={() => selectCatalogCard(product)}
                    >
                      <img
                        src={product.thumb}
                        alt={product.name}
                        className="product-card-img"
                      />
                    </div>
                    <div className="product-card-body">
                      <div className="product-card-top">
                        <h3 className="product-card-name">{product.name}</h3>
                        <span className="product-card-price">
                          ${product.price}
                        </span>
                      </div>
                      <p className="product-card-note">{product.note}</p>
                      <button
                        type="button"
                        className="product-card-btn"
                        onClick={() =>
                          pushItemToBag({
                            line: product.line,
                            flavorId: product.flavorId,
                            flavorName: product.name,
                            pack: product.pack,
                            price: product.price,
                            thumb: product.thumb,
                          })
                        }
                      >
                        Add to Bag
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="catalog-block">
              <div className="catalog-header">
                <div>
                  <span className="catalog-eyebrow">
                    Also by Antojos Locos
                  </span>
                  <h2 className="catalog-title">
                    {isPouchLine
                      ? 'Pair with Kool-Aid Pineapples Jars'
                      : 'Pair with Carne Seca Pouches'}
                  </h2>
                </div>

                <a
                  href={isPouchLine ? '/kool-aid' : '/carne-seca'}
                  className="catalog-switch-link"
                  onClick={(e) =>
                    navigateTo(
                      e,
                      isPouchLine ? '/kool-aid' : '/carne-seca',
                      'hero',
                      isPouchLine ? 'kool-aid' : 'carne-seca'
                    )
                  }
                >
                  <span>
                    {isPouchLine
                      ? 'Explore Kool-Aid Jars'
                      : 'Explore Carne Seca'}
                  </span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M5 12H19M13 6L19 12L13 18"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>
              </div>

              <div className="catalog-grid">
                {crossSellProducts.map((product) => (
                  <article key={product.id} className="product-card">
                    <div
                      className="product-card-media"
                      onClick={() => selectCatalogCard(product)}
                    >
                      <img
                        src={product.thumb}
                        alt={product.name}
                        className="product-card-img"
                      />
                    </div>
                    <div className="product-card-body">
                      <div className="product-card-top">
                        <h3 className="product-card-name">{product.name}</h3>
                        <span className="product-card-price">
                          ${product.price}
                        </span>
                      </div>
                      <p className="product-card-note">{product.note}</p>
                      <button
                        type="button"
                        className="product-card-btn"
                        onClick={() =>
                          pushItemToBag({
                            line: product.line,
                            flavorId: product.flavorId,
                            flavorName: product.name,
                            pack: product.pack,
                            price: product.price,
                            thumb: product.thumb,
                          })
                        }
                      >
                        Add to Bag
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer" id="contact">
        <div className="container">
          <div className="footer-top">
            <div className="footer-col">
              <a
                href="/"
                className="footer-brand-row"
                aria-label="Antojos Locos Home"
                onClick={(e) => navigateTo(e, '/', 'hero')}
              >
                <img
                  src={BRAND_LOGO}
                  alt="Antojos Locos"
                  className="footer-logo-img"
                  width={54}
                  height={58}
                />
                <span className="footer-brand-name">Antojos Locos</span>
              </a>
              <p className="footer-desc">
                Small-batch spiced Carne Seca pouches and ice-cold Kool-Aid
                Pineapples jars, handcrafted fresh in California.
              </p>
            </div>

            <div className="footer-col">
              <span className="footer-heading">Collections</span>
              <nav className="footer-nav-col" aria-label="Footer navigation">
                <a
                  href="/carne-seca"
                  className="footer-nav-link"
                  onClick={(e) =>
                    navigateTo(e, '/carne-seca', 'hero', 'carne-seca')
                  }
                >
                  Carne Seca Pouches
                </a>
                <a
                  href="/kool-aid"
                  className="footer-nav-link"
                  onClick={(e) => navigateTo(e, '/kool-aid', 'hero', 'kool-aid')}
                >
                  Kool-Aid Pineapples Jars
                </a>
                <a
                  href="/shop"
                  className="footer-nav-link"
                  onClick={(e) => navigateTo(e, '/shop', 'order')}
                >
                  Shop Online
                </a>
              </nav>
            </div>

            <div className="footer-col">
              <span className="footer-heading">Store Info</span>
              <a
                href="https://www.google.com/maps/search/?api=1&query=Hollister%2C+CA"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-link-row"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M12 21C15.5 17.4 19 14.1764 19 10.2C19 6.22355 15.866 3 12 3C8.13401 3 5 6.22355 5 10.2C5 14.1764 8.5 17.4 12 21Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx="12"
                    cy="10"
                    r="2.5"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                </svg>
                <span>Hollister, California</span>
              </a>
              <span className="footer-info-line">
                Small-batch production · Sealed fresh
              </span>
              <span className="footer-info-line">
                Local pickup &amp; direct online orders
              </span>
            </div>

            <div className="footer-col">
              <span className="footer-heading">Follow</span>
              <a
                href="https://www.instagram.com/antojoslocos._/"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-ig-icon-btn"
                aria-label="Instagram @antojoslocos._"
                title="Instagram"
              >
                <svg
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect
                    x="2.5"
                    y="2.5"
                    width="19"
                    height="19"
                    rx="5"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <circle
                    cx="12"
                    cy="12"
                    r="4.2"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <circle cx="17.4" cy="6.6" r="1.2" fill="currentColor" />
                </svg>
              </a>
            </div>
          </div>

          <div className="footer-inner">
            <span>© 2026 Antojos Locos. All rights reserved.</span>
            <span>
              Hollister, California ·{' '}
              <a
                href="https://levelup-ecosystem.com/?ref=site"
                target="_blank"
                rel="noopener"
                style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: '3px' }}
              >
                <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'inline', verticalAlign: '-1px', marginRight: '5px' }}><path fill="currentColor" d="M12 2l2.9 6.9L22 12l-7.1 3.1L12 22l-2.9-6.9L2 12l7.1-3.1z" /></svg>
                Made with LevelUp
              </a>
            </span>
          </div>
        </div>
      </footer>

      {/* Slide-Over Order Bag Drawer (Supports Both Pouches & Jars Together) */}
      <div
        className="drawer-backdrop"
        id="drawer-backdrop"
        hidden={!drawerOpen}
        onClick={() => setDrawerOpen(false)}
      />
      <aside
        className="bag-drawer"
        id="bag-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        hidden={!drawerOpen}
      >
        <div className="drawer-header">
          <h2 id="drawer-title" className="drawer-title">
            Bag
          </h2>
          <button
            type="button"
            className="icon-btn"
            id="drawer-close"
            aria-label="Close bag"
            onClick={() => setDrawerOpen(false)}
          >
            <svg
              width="19"
              height="19"
              viewBox="0 0 256 256"
              fill="none"
              aria-hidden="true"
            >
              <line
                x1="200"
                y1="56"
                x2="56"
                y2="200"
                stroke="currentColor"
                strokeWidth="20"
                strokeLinecap="round"
              />
              <line
                x1="200"
                y1="200"
                x2="56"
                y2="56"
                stroke="currentColor"
                strokeWidth="20"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="drawer-body" id="drawer-body">
          <div className="drawer-empty" id="drawer-empty" hidden={bag.length > 0}>
            {lastOrderId ? (
              <div className="order-confirm-box">
                <p className="order-confirm-title">Order #{lastOrderId} Confirmed</p>
                <p className="order-confirm-sub">
                  Your order is now preparing fresh in Hollister, California.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setDrawerOpen(false);
                    openMenuTo('orders');
                  }}
                >
                  Track Your Order
                </button>
              </div>
            ) : (
              <>
                <p>Your bag is empty.</p>
                <a
                  href="/shop"
                  className="btn btn-primary btn-sm"
                  id="drawer-empty-cta"
                  onClick={(e) => {
                    setDrawerOpen(false);
                    navigateTo(e, '/shop', 'order');
                  }}
                >
                  Shop Now
                </a>
              </>
            )}
          </div>

          <div className="drawer-items" id="drawer-items" hidden={bag.length === 0}>
            {bag.map((item, idx) => (
              <div
                key={`${item.line}-${item.flavorId}-${item.pack}`}
                className="bag-item"
              >
                <img
                  src={item.thumb}
                  alt={item.flavorName}
                  referrerPolicy="no-referrer"
                  className="bag-item-thumb"
                />
                <div className="bag-item-info">
                  <div className="bag-item-name">
                    {item.line === 'carne-seca'
                      ? 'Carne Seca'
                      : 'Kool-Aid Jar'}
                  </div>
                  <div className="bag-item-meta">
                    {item.flavorName} · {item.pack} (${item.price})
                  </div>
                  <div className="bag-qty-row">
                    <button
                      type="button"
                      className="qty-btn"
                      aria-label="Decrease quantity"
                      onClick={() => updateBagQty(idx, -1)}
                    >
                      -
                    </button>
                    <span className="bag-qty">{item.qty}</span>
                    <button
                      type="button"
                      className="qty-btn"
                      aria-label="Increase quantity"
                      onClick={() => updateBagQty(idx, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="drawer-footer" id="drawer-footer" hidden={bag.length === 0}>
          <div className="drawer-total-row">
            <span>Total</span>
            <span className="drawer-total" id="drawer-total">
              ${totalPrice}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-full"
            id="checkout-btn"
            disabled={checkedOut}
            onClick={handleCheckout}
          >
            {checkedOut ? 'Order Confirmed' : 'Place Order'}
          </button>
        </div>
      </aside>

      {/* Amazon-Style Left Slide-Out Navigation, Account & Order Tracking Drawer */}
      <div
        className="drawer-backdrop"
        id="nav-drawer-backdrop"
        hidden={!menuOpen}
        onClick={() => setMenuOpen(false)}
      />
      <aside
        className="nav-drawer"
        id="nav-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Store menu and account"
        hidden={!menuOpen}
      >
        <div className="nav-drawer-banner">
          <button
            type="button"
            className="nav-account-trigger"
            onClick={() => setMenuView('signin')}
          >
            <span className="nav-avatar" aria-hidden="true">
              {user ? (
                user.name.charAt(0).toUpperCase()
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2" />
                  <path
                    d="M4.5 20C5.7 16.6 8.5 14.5 12 14.5C15.5 14.5 18.3 16.6 19.5 20"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </span>
            <span className="nav-account-copy">
              <span className="nav-account-greeting">
                {user ? `Hello, ${user.name}` : 'Hello, Sign in'}
              </span>
              <span className="nav-account-sub">
                {user ? user.contact : 'Track orders & manage bag'}
              </span>
            </span>
          </button>

          <button
            type="button"
            className="nav-close-btn"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          >
            <svg width="18" height="18" viewBox="0 0 256 256" fill="none" aria-hidden="true">
              <line x1="200" y1="56" x2="56" y2="200" stroke="currentColor" strokeWidth="22" strokeLinecap="round" />
              <line x1="200" y1="200" x2="56" y2="56" stroke="currentColor" strokeWidth="22" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="nav-drawer-body">
          {menuView === 'main' && (
            <>
              <div className="nav-section">
                <div className="nav-section-title">Your Account</div>
                <button
                  type="button"
                  className="nav-row"
                  onClick={() => setMenuView('signin')}
                >
                  <span className="nav-row-label">
                    {user ? 'Account & Profile' : 'Sign In'}
                  </span>
                  <span className="nav-row-meta">
                    {user ? 'Signed in' : 'Connect'}
                  </span>
                </button>
                <button
                  type="button"
                  className="nav-row"
                  onClick={() => setMenuView('orders')}
                >
                  <span className="nav-row-label">Your Orders &amp; Tracking</span>
                  <span className="nav-row-meta">
                    {orders.length > 0 ? `${orders.length} order${orders.length > 1 ? 's' : ''}` : 'View status'}
                  </span>
                </button>
                <button
                  type="button"
                  className="nav-row"
                  onClick={() => {
                    setMenuOpen(false);
                    setDrawerOpen(true);
                  }}
                >
                  <span className="nav-row-label">Your Bag</span>
                  <span className="nav-row-meta">
                    {totalQty > 0 ? `${totalQty} · $${totalPrice}` : 'Empty'}
                  </span>
                </button>
              </div>

              <div className="nav-section">
                <div className="nav-section-title">Shop by Product</div>

                <button
                  type="button"
                  className={`nav-row nav-row-dept${isPouchLine ? ' is-current' : ''}`}
                  onClick={(e) => {
                    setMenuOpen(false);
                    navigateTo(e, '/carne-seca', 'hero', 'carne-seca');
                  }}
                >
                  <span className="nav-row-label">Carne Seca Pouches</span>
                  <span className="nav-row-chevron" aria-hidden="true">›</span>
                </button>
                <div className="nav-sublist">
                  {POUCH_CATALOG.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      className="nav-subrow"
                      onClick={() => {
                        setMenuOpen(false);
                        selectCatalogCard(product);
                      }}
                    >
                      <span>{product.name}</span>
                      <span className="nav-subprice">${product.price}</span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className={`nav-row nav-row-dept${!isPouchLine ? ' is-current' : ''}`}
                  onClick={(e) => {
                    setMenuOpen(false);
                    navigateTo(e, '/kool-aid', 'hero', 'kool-aid');
                  }}
                >
                  <span className="nav-row-label">Kool-Aid Pineapples Jars</span>
                  <span className="nav-row-chevron" aria-hidden="true">›</span>
                </button>
                <div className="nav-sublist">
                  {JAR_CATALOG.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      className="nav-subrow"
                      onClick={() => {
                        setMenuOpen(false);
                        selectCatalogCard(product);
                      }}
                    >
                      <span>{product.name}</span>
                      <span className="nav-subprice">${product.price}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    className="nav-subrow"
                    onClick={(e) => {
                      setMenuOpen(false);
                      navigateTo(e, '/kool-aid', 'jar-film', 'kool-aid');
                      window.setTimeout(() => scrollToSectionId('jar-film'), 120);
                    }}
                  >
                    <span>Watch Cherry Jar Film</span>
                    <span className="nav-subprice">Video</span>
                  </button>
                </div>
              </div>

              <div className="nav-section">
                <div className="nav-section-title">Explore Store</div>
                <button
                  type="button"
                  className="nav-row"
                  onClick={(e) => {
                    setMenuOpen(false);
                    navigateTo(e, '/showcase', 'showcase');
                  }}
                >
                  <span className="nav-row-label">Flavor Showcase</span>
                  <span className="nav-row-chevron" aria-hidden="true">›</span>
                </button>
                <button
                  type="button"
                  className="nav-row"
                  onClick={(e) => {
                    setMenuOpen(false);
                    navigateTo(e, '/collection', 'craft');
                  }}
                >
                  <span className="nav-row-label">Craft &amp; Collection</span>
                  <span className="nav-row-chevron" aria-hidden="true">›</span>
                </button>
                <button
                  type="button"
                  className="nav-row"
                  onClick={(e) => {
                    setMenuOpen(false);
                    navigateTo(e, '/shop', 'order');
                  }}
                >
                  <span className="nav-row-label">Custom Order Builder</span>
                  <span className="nav-row-chevron" aria-hidden="true">›</span>
                </button>
              </div>

              <div className="nav-section">
                <div className="nav-section-title">Store &amp; Settings</div>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=Hollister%2C+CA"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nav-row"
                >
                  <span className="nav-row-label">Hollister, California</span>
                  <span className="nav-row-meta">Map</span>
                </a>
                <a
                  href="https://www.instagram.com/antojoslocos._/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nav-row"
                >
                  <span className="nav-row-label">Instagram @antojoslocos._</span>
                  <span className="nav-row-meta">Open</span>
                </a>
                <button
                  type="button"
                  className="nav-row"
                  onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                >
                  <span className="nav-row-label">Appearance</span>
                  <span className="nav-row-meta">
                    {theme === 'light' ? 'Light' : 'Dark'}
                  </span>
                </button>
              </div>
            </>
          )}

          {menuView === 'signin' && (
            <div className="nav-subview">
              <button
                type="button"
                className="nav-back-btn"
                onClick={() => setMenuView('main')}
              >
                <span aria-hidden="true">←</span>
                <span>Main Menu</span>
              </button>

              {user ? (
                <div className="account-card">
                  <h3 className="nav-subview-title">{user.name}</h3>
                  <p className="nav-subview-desc">{user.contact}</p>
                  <p className="nav-subview-meta">
                    Member since {user.signedInAt} · {orders.length} order{orders.length === 1 ? '' : 's'}
                  </p>
                  <div className="account-card-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-full"
                      onClick={() => setMenuView('orders')}
                    >
                      View Your Orders
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-full"
                      onClick={handleSignOut}
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              ) : (
                <form className="signin-form" onSubmit={handleSignInSubmit}>
                  <h3 className="nav-subview-title">Sign in</h3>
                  <p className="nav-subview-desc">
                    Sign in to track your Carne Seca and Kool-Aid orders and keep your bag saved.
                  </p>

                  <label className="signin-field">
                    <span>Full Name</span>
                    <input
                      type="text"
                      value={signInName}
                      onChange={(e) => setSignInName(e.target.value)}
                      placeholder="Your name"
                      autoComplete="name"
                    />
                  </label>

                  <label className="signin-field">
                    <span>Email or Phone</span>
                    <input
                      type="text"
                      value={signInContact}
                      onChange={(e) => setSignInContact(e.target.value)}
                      placeholder="you@example.com or (209) ..."
                      autoComplete="email"
                    />
                  </label>

                  {signInError && <p className="signin-error">{signInError}</p>}

                  <button type="submit" className="btn btn-primary btn-full">
                    Continue
                  </button>
                </form>
              )}
            </div>
          )}

          {menuView === 'orders' && (
            <div className="nav-subview">
              <button
                type="button"
                className="nav-back-btn"
                onClick={() => setMenuView('main')}
              >
                <span aria-hidden="true">←</span>
                <span>Main Menu</span>
              </button>

              <div className="orders-head">
                <h3 className="nav-subview-title">Your Orders</h3>
                <p className="nav-subview-desc">
                  Live preparation status for every Antojos Locos order.
                </p>
              </div>

              {orders.length === 0 ? (
                <div className="orders-empty">
                  <p>No orders placed yet.</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={(e) => {
                      setMenuOpen(false);
                      navigateTo(e, '/shop', 'order');
                    }}
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                <div className="orders-list">
                  {orders.map((order) => (
                    <article key={order.id} className="order-track-card">
                      <div className="order-track-top">
                        <div>
                          <div className="order-track-id">Order #{order.id}</div>
                          <div className="order-track-date">
                            {order.createdAt} · {order.customerName}
                          </div>
                        </div>
                        <div className="order-track-total">${order.total}</div>
                      </div>

                      <div className="order-progress">
                        <div className="order-progress-label">
                          {ORDER_STEPS[order.stepIndex] ?? ORDER_STEPS[1]}
                        </div>
                        <div className="order-progress-eta">{order.eta}</div>
                        <div className="order-steps-bar" aria-label="Order progress">
                          {ORDER_STEPS.map((step, stepIdx) => (
                            <div
                              key={step}
                              className={`order-step-seg${
                                stepIdx <= order.stepIndex ? ' is-done' : ''
                              }`}
                            />
                          ))}
                        </div>
                        <div className="order-steps-labels">
                          <span>Received</span>
                          <span>Preparing</span>
                          <span>Ready</span>
                          <span>Done</span>
                        </div>
                      </div>

                      <div className="order-track-items">
                        {order.items.map((item) => (
                          <div
                            key={`${order.id}-${item.line}-${item.flavorId}-${item.pack}`}
                            className="order-track-item"
                          >
                            <img
                              src={item.thumb}
                              alt={item.flavorName}
                              referrerPolicy="no-referrer"
                              className="order-track-thumb"
                            />
                            <div className="order-track-item-info">
                              <span className="order-track-item-name">
                                {item.qty}× {item.flavorName}
                              </span>
                              <span className="order-track-item-pack">
                                {item.pack} · ${item.price * item.qty}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        className="product-card-btn"
                        onClick={() => reorderItems(order)}
                      >
                        Buy Again
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
