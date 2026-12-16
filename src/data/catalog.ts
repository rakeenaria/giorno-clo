export interface DecalZone {
  src: string;
  /** Normalized 3D object-space bounds [xMin, xMax, yMin, yMax] */
  rect: [number, number, number, number];
}

export interface Garment3DConfig {
  modelUrl: string;
  baseColor: string;
  initialRotationY: number;
  frontDecal: DecalZone;
  backDecal: DecalZone;
  cuffLeftDecal?: DecalZone;
  cuffRightDecal?: DecalZone;
}

export interface ArchiveItem {
  id: string;
  name: string;
  status: string;
  image: string;
  alternateImage: string;
  model3d: Garment3DConfig;
}

export const ARCHIVE_ITEMS: ArchiveItem[] = [
  {
    id: 'game-over-boxy-tee',
    name: 'Game Over Boxy Tee',
    status: 'SOLD OUT',
    image: '/images/tee-game-over.webp',
    alternateImage: '/images/tee-game-over-back.webp',
    model3d: {
      modelUrl: '/models/boxy-tee.glb',
      baseColor: '#f7f7f5',
      initialRotationY: -0.18,
      frontDecal: {
        src: '/textures/gameover-front.png',
        rect: [-0.39, 0.39, -0.18, 0.49],
      },
      backDecal: {
        src: '/textures/gameover-back.png',
        rect: [0.06, 0.42, -0.74, -0.57],
      },
    },
  },
  {
    id: 'card-edition-long-sleeve',
    name: 'Card Edition Long Sleeve',
    status: 'SOLD OUT',
    image: '/images/tee-card-edition.webp',
    alternateImage: '/images/tee-card-edition-front.webp',
    model3d: {
      modelUrl: '/models/long-sleeve.glb',
      baseColor: '#f7f7f5',
      // Start showing iconic Joker back print first
      initialRotationY: Math.PI + 0.18,
      frontDecal: {
        src: '/textures/card-front-hem.png',
        rect: [-0.01, 0.39, -0.62, -0.53],
      },
      backDecal: {
        src: '/textures/card-back.png',
        rect: [-0.44, 0.44, -0.68, 0.56],
      },
      cuffLeftDecal: {
        src: '/textures/card-cuff-left.png',
        rect: [-0.88, -0.70, -0.79, -0.66],
      },
      cuffRightDecal: {
        src: '/textures/card-cuff-right.png',
        rect: [0.70, 0.88, -0.79, -0.66],
      },
    },
  },
  {
    id: 'still-special-boxy-tee',
    name: 'Still Special Boxy Tee',
    status: 'SOLD OUT',
    image: '/images/tee-still-special.webp',
    alternateImage: '/images/tee-still-special-back.webp',
    model3d: {
      modelUrl: '/models/boxy-tee.glb',
      baseColor: '#482610',
      initialRotationY: -0.18,
      frontDecal: {
        src: '/textures/special-front.png',
        rect: [-0.42, 0.42, -0.25, 0.43],
      },
      backDecal: {
        src: '/textures/special-back.png',
        rect: [0.08, 0.42, -0.68, -0.61],
      },
    },
  },
];

export const LOOKBOOK_PHOTOS: { id: string; src: string; alt: string }[] = [
  { id: 'lb-1', src: '/images/lookbook-01.webp', alt: 'Giorno lookbook 01' },
  { id: 'lb-2', src: '/images/lookbook-02.webp', alt: 'Giorno lookbook 02' },
  { id: 'lb-3', src: '/images/lookbook-03.webp', alt: 'Giorno lookbook 03' },
  { id: 'lb-4', src: '/images/lookbook-04.webp', alt: 'Giorno lookbook 04' },
  { id: 'lb-5', src: '/images/lookbook-05.webp', alt: 'Giorno lookbook 05' },
  { id: 'lb-6', src: '/images/lookbook-06.webp', alt: 'Giorno lookbook 06' },
  { id: 'lb-7', src: '/images/lookbook-07.webp', alt: 'Giorno lookbook 07' },
  { id: 'lb-8', src: '/images/lookbook-08.webp', alt: 'Giorno lookbook 08' },
  { id: 'lb-9', src: '/images/lookbook-09.webp', alt: 'Giorno lookbook 09' },
];
