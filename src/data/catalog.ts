export type BouquetCategory =
  | 'Barchasi'
  | 'Savatdagi gullar'
  | 'Buketlar'
  | 'Atirgullar'
  | 'Qutichadagi gullar'
  | "Sovg'ali to'plam";

export interface BouquetSizeOption {
  id: string;
  label: string;
  stemCount: string;
  price: number;
  originalPrice?: number;
  discountLabel?: string;
}

export interface BouquetProduct {
  id: string;
  name: string;
  category: Exclude<BouquetCategory, 'Barchasi'>;
  subtitle: string;
  description: string;
  image: string;
  gallery?: string[];
  deliveryTime: string;
  featured?: boolean;
  discountPercent?: number;
  palette: Array<{ name: string; hex: string }>;
  sizes: BouquetSizeOption[];
}

export interface CustomFlowerStem {
  id: string;
  name: string;
  origin: string;
  pricePerStem: number;
  swatchHex: string;
}

export interface CustomWrappingOption {
  id: string;
  name: string;
  material: string;
  price: number;
  swatchHex: string;
}

export interface DeliveryOption {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  eta: string;
}

export type OrderStatus =
  | 'Qabul qilindi'
  | 'Florist tayyorlamoqda'
  | "Kuryer yo'lda"
  | 'Yetkazib berildi';

export interface OrderItemRecord {
  productId: string;
  name: string;
  variantLabel: string;
  quantity: number;
  unitPrice: number;
  image?: string;
}

export interface FlowerOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  recipientName?: string;
  recipientPhone?: string;
  isSurprise: boolean;
  district: string;
  address: string;
  deliverySlot: string;
  deliveryMethodId: string;
  deliveryMethodTitle: string;
  deliveryPrice: number;
  paymentMethod: 'Naqd (Kuryerga)' | 'Click / Payme';
  cardMessage: string;
  telegramUsername?: string;
  telegramChatId?: number;
  items: OrderItemRecord[];
  subtotal: number;
  total: number;
}

export const CATEGORIES: BouquetCategory[] = [
  'Barchasi',
  'Savatdagi gullar',
  'Buketlar',
  'Atirgullar',
  'Qutichadagi gullar',
  "Sovg'ali to'plam",
];

export const BOUQUET_CATALOG: BouquetProduct[] = [
  {
    id: 'gigant-gortenziya-atirgul',
    name: '«Gortenziya & Atirgul» Gigant Buket',
    category: 'Buketlar',
    subtitle: 'Pushti, oq va moviy gortenziya · Fuksiya atirgul',
    description:
      'Pushti, oppoq va osmonrang gortenziyalar hamda yorqin fuksiya atirgullaridan yig‘ilgan ulkan mualliflik buketi. Nafis pushti qadoq va lenta bilan bezatilgan — 50% chegirmada.',
    image: '/assets/aistudio/IMAGE_2026-12-06_15_10_19_86db761b.jpg',
    gallery: [
      '/assets/aistudio/IMAGE_2026-12-06_15_10_19_86db761b.jpg',
      '/assets/aistudio/IMAGE_2026-12-06_15_10_22_adf86fd6.jpg',
    ],
    deliveryTime: '50–70 daq',
    featured: true,
    palette: [
      { name: 'Moviy', hex: '#90C3E4' },
      { name: 'Mayin pushti', hex: '#F1BCCC' },
      { name: 'Marvarid oq', hex: '#FFFCF6' },
      { name: 'Yorqin fuksiya', hex: '#C92678' },
    ],
    sizes: [
      {
        id: 'giant-std',
        label: 'Gigant buket',
        stemCount: 'Gortenziya va atirgullar',
        price: 1250000,
        originalPrice: 2500000,
        discountLabel: '-50%',
      },
    ],
  },
  {
    id: 'sofia-fuksiya-savat',
    name: '«SOFIA» Fuksiya va Oq Savat',
    category: 'Savatdagi gullar',
    subtitle: 'Fuksiya atirgul · Oq gortenziya · Xrizantema',
    description:
      'Yorqin fuksiya atirgullar, oppoq gortenziyalar va pompon xrizantemalardan to‘qilgan katta hashamatli gul savati. SOFIA FLOWERS atlas lentasi bilan bezatilgan.',
    image: '/assets/aistudio/IMAGE_2026-12-06_15_08_13_e73f3ca2.jpg',
    gallery: [
      '/assets/aistudio/IMAGE_2026-12-06_15_08_13_e73f3ca2.jpg',
      '/assets/aistudio/IMAGE_2026-12-06_15_08_06_ff5b8f78.jpg',
      '/assets/aistudio/IMAGE_2026-12-06_15_08_10_51adb53e.jpg',
    ],
    deliveryTime: '50–70 daq',
    featured: true,
    palette: [
      { name: 'Yorqin fuksiya', hex: '#C92678' },
      { name: 'Marvarid oq', hex: '#FFFCF6' },
      { name: 'Mayin pushti', hex: '#F1BCCC' },
    ],
    sizes: [
      {
        id: 'basket-std',
        label: 'Savat kompozitsiya',
        stemCount: 'Katta to‘qima savat',
        price: 990000,
      },
    ],
  },
  {
    id: 'nozik-pushti-savat',
    name: '«Nozik Pushti» Gul Savati',
    category: 'Savatdagi gullar',
    subtitle: 'Pushti atirgul · Kustovoy atirgul · Gortenziya',
    description:
      'Yumshoq pushti va krem tusdagi bog‘ atirgullari, oq gortenziya hamda mayin xrizantemalardan yig‘ilgan nafis sovg‘a savati.',
    image: '/assets/aistudio/IMAGE_2026-12-06_15_08_15_fb759334.jpg',
    gallery: [
      '/assets/aistudio/IMAGE_2026-12-06_15_08_15_fb759334.jpg',
      '/assets/aistudio/IMAGE_2026-12-06_15_08_10_51adb53e.jpg',
      '/assets/aistudio/IMAGE_2026-12-06_15_08_06_ff5b8f78.jpg',
    ],
    deliveryTime: '50–70 daq',
    featured: true,
    palette: [
      { name: 'Mayin pushti', hex: '#F1BCCC' },
      { name: 'Marvarid oq', hex: '#FFFCF6' },
      { name: 'Shaftoli krem', hex: '#F8D9BA' },
    ],
    sizes: [
      {
        id: 'basket-std',
        label: 'Savat kompozitsiya',
        stemCount: 'Katta to‘qima savat',
        price: 990000,
      },
    ],
  },
  {
    id: 'oq-marvarid-savat',
    name: '«Oq Marvarid» Gul Savati',
    category: 'Savatdagi gullar',
    subtitle: 'Oq Ekvador atirguli · Gortenziya · Xrizantema',
    description:
      'Oppoq Ekvador atirgullari, sershox gortenziya, pompon xrizantemalar va och krem pion atirgullardan yig‘ilgan sokin oq savat.',
    image: '/assets/aistudio/IMAGE_2026-12-06_15_08_19_42c122f6.jpg',
    gallery: [
      '/assets/aistudio/IMAGE_2026-12-06_15_08_19_42c122f6.jpg',
      '/assets/aistudio/IMAGE_2026-12-06_15_08_06_ff5b8f78.jpg',
    ],
    deliveryTime: '50–70 daq',
    palette: [
      { name: 'Marvarid oq', hex: '#FFFCF6' },
      { name: 'Krem ipak', hex: '#F3E8CB' },
      { name: 'Iliq asal', hex: '#E9C890' },
    ],
    sizes: [
      {
        id: 'basket-std',
        label: 'Savat kompozitsiya',
        stemCount: 'Katta to‘qima savat',
        price: 990000,
      },
    ],
  },
  {
    id: 'qishki-yoqut-savat',
    name: '«Qishki Yoqut» Gul Savati',
    category: 'Savatdagi gullar',
    subtitle: 'Yoqut atirgul · Oq xrizantema · Sariq ranunkulus',
    description:
      'To‘q yoqut tusdagi atirgullar, oppoq pompon xrizantemalar, gortenziya va yorqin sariq bog‘ atirgullaridan yig‘ilgan bayramona savat.',
    image: '/assets/aistudio/IMAGE_2026-12-06_15_09_50_9881df22.jpg',
    gallery: [
      '/assets/aistudio/IMAGE_2026-12-06_15_09_50_9881df22.jpg',
      '/assets/aistudio/IMAGE_2026-12-06_15_09_48_9a9aa973.jpg',
      '/assets/aistudio/IMAGE_2026-12-06_15_09_31_c26ce092.jpg',
      '/assets/aistudio/IMAGE_2026-12-06_15_09_43_c26ce092.jpg',
    ],
    deliveryTime: '50–70 daq',
    featured: true,
    palette: [
      { name: 'Yoqut qizil', hex: '#9B203B' },
      { name: 'Marvarid oq', hex: '#FFFCF6' },
      { name: 'Oltin sariq', hex: '#E8BA42' },
    ],
    sizes: [
      {
        id: 'basket-std',
        label: 'Savat kompozitsiya',
        stemCount: 'Katta to‘qima savat',
        price: 990000,
      },
    ],
  },
  {
    id: 'yoqut-xrizantema-quti',
    name: '«Yoqut & Oq» Pushti Quti',
    category: 'Qutichadagi gullar',
    subtitle: 'To‘q yoqut atirgullar · Oq xrizantema · Pushti lenta',
    description:
      'Yorqin pushti quti ichida to‘q yoqut tusdagi baxmal atirgullar va oppoq pompon xrizantemalardan yig‘ilgan nafis sovg‘a kompozitsiyasi.',
    image: '/assets/aistudio/IMAGE_2026-12-06_15_34_33_5efacddb.jpg',
    gallery: [
      '/assets/aistudio/IMAGE_2026-12-06_15_34_33_5efacddb.jpg',
    ],
    deliveryTime: '45–60 daq',
    featured: true,
    palette: [
      { name: 'Yoqut qizil', hex: '#9B203B' },
      { name: 'Marvarid oq', hex: '#FFFCF6' },
      { name: 'Mayin pushti', hex: '#F1BCCC' },
    ],
    sizes: [
      {
        id: 'box-std',
        label: 'Qutidagi kompozitsiya',
        stemCount: 'Atirgul va oq xrizantema',
        price: 350000,
      },
    ],
  },
  {
    id: 'liliya-xrizantema-quti',
    name: '«Liliya & Iris» Mayin Quti',
    category: 'Qutichadagi gullar',
    subtitle: 'Oq va pushti liliya · Iris · Xrizantema · Evkalipt',
    description:
      'Mayin pushti qutida oq va yoqut liliyalar, binafsha iris, fransuz atirguli, pompon xrizantemalar hamda kumush evkaliptdan yig‘ilgan mualliflik kompozitsiyasi.',
    image: '/assets/aistudio/IMAGE_2026-12-06_15_34_36_83abcabc.jpg',
    gallery: [
      '/assets/aistudio/IMAGE_2026-12-06_15_34_36_83abcabc.jpg',
    ],
    deliveryTime: '45–60 daq',
    featured: true,
    palette: [
      { name: 'Mayin pushti', hex: '#F1BCCC' },
      { name: 'Marvarid oq', hex: '#FFFCF6' },
      { name: 'Liloviy', hex: '#AF91C9' },
      { name: 'Yashil', hex: '#547953' },
    ],
    sizes: [
      {
        id: 'box-std',
        label: 'Qutidagi kompozitsiya',
        stemCount: 'Liliya, iris va atirgullar',
        price: 350000,
      },
    ],
  },
  {
    id: 'osmon-pushti-buket',
    name: '«Osmon & Pushti» Buket',
    category: 'Buketlar',
    subtitle: 'Oq-pushti fransuz atirgul · Havorang va oq xrizantema',
    description:
      'Pushti hoshiyali fransuz atirgullari, sireneviy kustovoy atirgullar, oppoq va mayin havorang xrizantemalardan yig‘ilgan nafis dumaloq buket.',
    image: '/assets/aistudio/IMAGE_2026-12-06_15_35_13_2b82b1f1.jpg',
    gallery: [
      '/assets/aistudio/IMAGE_2026-12-06_15_35_13_2b82b1f1.jpg',
    ],
    deliveryTime: '45–60 daq',
    featured: true,
    palette: [
      { name: 'Mayin pushti', hex: '#F1BCCC' },
      { name: 'Moviy', hex: '#90C3E4' },
      { name: 'Marvarid oq', hex: '#FFFCF6' },
    ],
    sizes: [
      {
        id: 'bouquet-std',
        label: 'Dumaloq buket',
        stemCount: 'Atirgul va xrizantema',
        price: 300000,
      },
    ],
  },
  {
    id: 'moviy-krem-buket',
    name: '«Moviy & Krem» Buket',
    category: 'Buketlar',
    subtitle: 'Moviy xrizantema · Shaftoli krem atirgul · Kustovoy',
    description:
      'Yorqin osmonrang pompon xrizantemalar, iliq shaftoli-krem atirgullar va mayin pushti pion kustovoylardan tayyorlangan o‘ziga xos buket.',
    image: '/assets/aistudio/IMAGE_2026-12-06_15_35_15_8688fa13.jpg',
    gallery: [
      '/assets/aistudio/IMAGE_2026-12-06_15_35_15_8688fa13.jpg',
    ],
    deliveryTime: '45–60 daq',
    featured: true,
    palette: [
      { name: 'Moviy', hex: '#90C3E4' },
      { name: 'Shaftoli krem', hex: '#F8D9BA' },
      { name: 'Mayin pushti', hex: '#F1BCCC' },
    ],
    sizes: [
      {
        id: 'bouquet-std',
        label: 'Dumaloq buket',
        stemCount: 'Xrizantema va atirgul',
        price: 300000,
      },
    ],
  },
  {
    id: 'shabnam-pushti-buket',
    name: '«Shabnam Pushti» Buket',
    category: 'Buketlar',
    subtitle: 'Fransuz atirgul · Oq xrizantema · Mayin kustovoy',
    description:
      'Pushti hoshiyali nafis fransuz atirgullari, oppoq pompon xrizantemalar va mayda kukun-pushti bog‘ atirgullaridan yig‘ilgan romantik buket.',
    image: '/assets/aistudio/IMAGE_2026-12-06_15_35_18_7260ebc8.jpg',
    gallery: [
      '/assets/aistudio/IMAGE_2026-12-06_15_35_18_7260ebc8.jpg',
    ],
    deliveryTime: '45–60 daq',
    palette: [
      { name: 'Mayin pushti', hex: '#F1BCCC' },
      { name: 'Marvarid oq', hex: '#FFFCF6' },
    ],
    sizes: [
      {
        id: 'bouquet-std',
        label: 'Dumaloq buket',
        stemCount: 'Fransuz atirgul va xrizantema',
        price: 300000,
      },
    ],
  },
  {
    id: 'fuksiya-yalpiz-buket',
    name: '«Fuksiya & Yalpiz» Buket',
    category: 'Buketlar',
    subtitle: 'Fuksiya atirgul · Yalpiz xrizantema · Liloviy kustovoy',
    description:
      'Boy fuksiya bog‘ atirgullari, och yalpiz-havorang pompon xrizantemalar, krem atirgul hamda liloviy kustovoy atirgullar uyg‘unligi.',
    image: '/assets/aistudio/IMAGE_2026-12-06_15_35_42_7a6995a5.jpg',
    gallery: [
      '/assets/aistudio/IMAGE_2026-12-06_15_35_42_7a6995a5.jpg',
    ],
    deliveryTime: '45–60 daq',
    featured: true,
    palette: [
      { name: 'Yorqin fuksiya', hex: '#C92678' },
      { name: 'Yalpiz', hex: '#A6D9C4' },
      { name: 'Liloviy', hex: '#AF91C9' },
      { name: 'Shaftoli krem', hex: '#F8D9BA' },
    ],
    sizes: [
      {
        id: 'bouquet-std',
        label: 'Dumaloq buket',
        stemCount: 'Atirgul va xrizantema',
        price: 300000,
      },
    ],
  },
  {
    id: 'sapfir-krem-buket',
    name: '«Sapfir & Krem» Buket',
    category: 'Buketlar',
    subtitle: 'To‘q moviy xrizantema · Krem atirgul · Oq kustovoy',
    description:
      'To‘q sapfir-moviy xrizantemalar, qaymoqrang atirgullar va oppoq kustovoy pion atirgullaridan yig‘ilgan zamonaviy mualliflik buketi.',
    image: '/assets/aistudio/IMAGE_2026-12-06_15_35_46_a0e73c59.jpg',
    gallery: [
      '/assets/aistudio/IMAGE_2026-12-06_15_35_46_a0e73c59.jpg',
    ],
    deliveryTime: '45–60 daq',
    palette: [
      { name: 'Sapfir moviy', hex: '#315EA7' },
      { name: 'Krem ipak', hex: '#F3E8CB' },
      { name: 'Marvarid oq', hex: '#FFFCF6' },
    ],
    sizes: [
      {
        id: 'bouquet-std',
        label: 'Dumaloq buket',
        stemCount: 'Moviy xrizantema va atirgul',
        price: 300000,
      },
    ],
  },
  {
    id: 'fuksiya-atirgul-dasta',
    name: '«Fuksiya» Atirgullar Dastasi',
    category: 'Atirgullar',
    subtitle: 'Yorqin fuksiya atirgullar · Yashil ruskus barglari',
    description:
      'Boy fuksiya tusdagi sara Ekvador atirgullari va yangi ruskus ko‘katlaridan erkin bog‘lab yig‘ilgan hashamatli dasta.',
    image: '/assets/aistudio/IMAGE_2026-12-06_15_43_27_375e8f30.jpg',
    gallery: [
      '/assets/aistudio/IMAGE_2026-12-06_15_43_27_375e8f30.jpg',
    ],
    deliveryTime: '45–60 daq',
    featured: true,
    palette: [
      { name: 'Yorqin fuksiya', hex: '#C92678' },
      { name: 'Yashil', hex: '#547953' },
    ],
    sizes: [
      {
        id: 'roses-std',
        label: 'Atirgullar dastasi',
        stemCount: 'Katta atirgul dastasi',
        price: 750000,
      },
    ],
  },
  {
    id: 'jumiliya-atirgul-dasta',
    name: '«Jumiliya» Oq-Pushti Atirgullar',
    category: 'Atirgullar',
    subtitle: 'Oq-pushti ikki rangli atirgullar · Ruskus',
    description:
      'Oq va pushti hoshiyali nozik «Jumiliya» atirgullari hamda yashil ruskus barglaridan yig‘ilgan nafis dasta.',
    image: '/assets/aistudio/IMAGE_2026-12-06_15_43_30_20d5a0b5.jpg',
    gallery: [
      '/assets/aistudio/IMAGE_2026-12-06_15_43_30_20d5a0b5.jpg',
    ],
    deliveryTime: '45–60 daq',
    featured: true,
    palette: [
      { name: 'Mayin pushti', hex: '#F1BCCC' },
      { name: 'Marvarid oq', hex: '#FFFCF6' },
      { name: 'Yashil', hex: '#547953' },
    ],
    sizes: [
      {
        id: 'roses-std',
        label: 'Atirgullar dastasi',
        stemCount: 'Katta atirgul dastasi',
        price: 750000,
      },
    ],
  },
];

export const CUSTOM_STEMS: CustomFlowerStem[] = [
  {
    id: 'stem-rose-blush',
    name: "Bog' atirguli (Pushti)",
    origin: 'Ekvador',
    pricePerStem: 32000,
    swatchHex: '#E8BFC2',
  },
  {
    id: 'stem-rose-damask',
    name: "Baxmal atirgul (To'q qizil)",
    origin: 'Ekvador',
    pricePerStem: 35000,
    swatchHex: '#7A2330',
  },
  {
    id: 'stem-peony',
    name: 'Pion (Krem-pushti)',
    origin: 'Gollandiya',
    pricePerStem: 55000,
    swatchHex: '#F0D0D4',
  },
  {
    id: 'stem-tulip',
    name: "Lola (O'rik rang)",
    origin: 'Gollandiya',
    pricePerStem: 22000,
    swatchHex: '#F0BE99',
  },
  {
    id: 'stem-ranunculus',
    name: 'Ranunkulus (Fil suyagi)',
    origin: 'Italiya',
    pricePerStem: 38000,
    swatchHex: '#F5EFE2',
  },
  {
    id: 'stem-eucalyptus',
    name: 'Kumush evkalipt shoxi',
    origin: 'Gretsiya',
    pricePerStem: 18000,
    swatchHex: '#6E8578',
  },
];

export const CUSTOM_WRAPPINGS: CustomWrappingOption[] = [
  {
    id: 'wrap-linen',
    name: "Tabiiy zig'ir va shalfey lenta",
    material: "Eko-zig'ir mato",
    price: 35000,
    swatchHex: '#D8CFC2',
  },
  {
    id: 'wrap-sage',
    name: "Shalfey tusli mat qog'oz",
    material: 'Koreya mat plyonkasi',
    price: 25000,
    swatchHex: '#94A696',
  },
  {
    id: 'wrap-hatbox',
    name: 'Silindrsimon sovg‘a qutisi',
    material: 'Namlik shimgichli quti',
    price: 85000,
    swatchHex: '#5F7564',
  },
];

export const DELIVERY_OPTIONS: DeliveryOption[] = [
  {
    id: 'standard-center',
    title: 'Toshkent shahar bo‘ylab kuryer',
    subtitle: 'Harorat nazoratli maxsus gul avtomobilida',
    price: 25000,
    eta: '50–70 daqiqa',
  },
  {
    id: 'express-30',
    title: 'Tezkor ekspress yetkazib berish',
    subtitle: 'Buyurtma tasdiqlangach darhol yo‘lga chiqadi',
    price: 45000,
    eta: '30–40 daqiqa',
  },
  {
    id: 'pickup',
    title: 'Atelyedan o‘zingiz olib ketish',
    subtitle: 'Ish vaqti: har kuni 10:00 – 00:00',
    price: 0,
    eta: '25 daqiqada tayyor',
  },
];

export const TASHKENT_DISTRICTS: string[] = [
  'Mirzo Ulug‘bek tumani',
  'Yunusobod tumani',
  'Chilonzor tumani',
  'Mirobod tumani',
  'Shayxontohur tumani',
  'Yakkasaroy tumani',
  'Olmazor tumani',
  'Sergeli tumani',
  'Uchtepa tumani',
];

export const DELIVERY_SLOTS: string[] = [
  'Eng yaqin vaqt (10:00 – 00:00)',
  'Bugun, 12:00 – 15:00',
  'Bugun, 15:00 – 19:00',
  'Bugun, 19:00 – 00:00',
  'Ertaga, 10:00 – 13:00',
];

export function formatSom(amount: number): string {
  return `${amount.toLocaleString('ru-RU').replace(/,/g, ' ')} so'm`;
}

export function storefrontProduct(product: BouquetProduct): BouquetProduct {
  const percent = product.discountPercent || 0;
  if (percent <= 0) return product;
  return {...product, sizes: product.sizes.map(size => ({...size, originalPrice: size.price,
    price: Math.round(size.price * (1 - percent / 100)), discountLabel: '-' + percent + '%'}))};
}
