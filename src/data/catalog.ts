export interface ArchiveItem {
  id: string;
  name: string;
  status: string;
  image: string;
  alternateImage: string;
}

export const ARCHIVE_ITEMS: ArchiveItem[] = [
  {
    id: 'game-over-boxy-tee',
    name: 'Game Over Boxy Tee',
    status: 'SOLD OUT',
    image: '/images/tee-game-over.webp',
    alternateImage: '/images/tee-game-over-back.webp',
  },
  {
    id: 'card-edition-long-sleeve',
    name: 'Card Edition Long Sleeve',
    status: 'SOLD OUT',
    image: '/images/tee-card-edition.webp',
    alternateImage: '/images/tee-card-edition-front.webp',
  },
  {
    id: 'still-special-boxy-tee',
    name: 'Still Special Boxy Tee',
    status: 'SOLD OUT',
    image: '/images/tee-still-special.webp',
    alternateImage: '/images/tee-still-special-back.webp',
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
  { id: 'lb-10', src: '/images/lookbook-10.webp', alt: 'Giorno lookbook 10' },
  { id: 'lb-11', src: '/images/lookbook-11.webp', alt: 'Giorno lookbook 11' },
];
