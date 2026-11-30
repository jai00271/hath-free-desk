import type { DemoClip, StoreState } from './types';

export const STORE_NAME = "Anjali's Patchwork & Home Counter";
export const DEFAULT_UPI_ID = 'yourshop@upi';

export const DEMO_CLIPS: DemoClip[] = [
  {
    id: 'clip-counter-banter',
    label: 'Counter+Banter',
    shortLabel: 'Counter + Banter',
    transcript:
      'Haan Ritu ji ka bill bana do, do patchwork bag teen sau pachas wale... arey Kiran, woh blue waala thaan peeche rakh de... aur aadha kilo kacha cotton bhi jod do.',
  },
  {
    id: 'clip-voice-undo',
    label: 'Voice Undo',
    shortLabel: 'Voice Undo',
    transcript: 'Ruko, do nahi ek patchwork bag karo',
  },
  {
    id: 'clip-draft-sku',
    label: 'New Draft SKU',
    shortLabel: 'New Draft SKU',
    transcript:
      'Naya item save karo, indigo sling bag char sau rupaye, paanch piece, photo baad mein daalungi.',
  },
];

// Lightweight inline SVG-compatible sample product visual tag (used by 1-tap Sample Photo Publish).
export const SAMPLE_PRODUCT_PHOTO_URI = 'sample://indigo-sling-bag';

export function createSeedState(): StoreState {
  return {
    storeName: STORE_NAME,
    upiId: DEFAULT_UPI_ID,
    catalog: [
      {
        id: 'item-patchwork-tote',
        name: 'Patchwork Tote',
        pricePaise: 35000,
        stock: 8,
        unit: 'pc',
        aliases: [
          'patchwork tote bag',
          'patchwork tote',
          'patchwork bag',
          'tote bag',
          'tote',
        ],
      },
      {
        id: 'item-blue-zip-pouch',
        name: 'Blue Zip Pouch',
        pricePaise: 18000,
        stock: 6,
        unit: 'pc',
        aliases: ['blue zip pouch', 'zip pouch', 'blue pouch', 'pouch'],
      },
      {
        id: 'item-cotton-filling',
        name: 'Cotton Filling',
        pricePaise: 24000,
        stock: 5,
        unit: 'kg',
        aliases: ['cotton filling', 'cotton', 'rui'],
      },
      {
        id: 'item-cushion-cover',
        name: 'Block-Print Cushion Cover',
        pricePaise: 28000,
        stock: 10,
        unit: 'pc',
        aliases: ['block print cushion cover', 'cushion cover', 'cushion'],
      },
      {
        id: 'item-kantha-runner',
        name: 'Kantha Table Runner',
        pricePaise: 45000,
        stock: 4,
        unit: 'pc',
        aliases: ['kantha table runner', 'table runner', 'kantha runner', 'runner'],
      },
      {
        id: 'item-jute-bangle-box',
        name: 'Jute Bangle Box',
        pricePaise: 22000,
        stock: 7,
        unit: 'pc',
        aliases: ['jute bangle box', 'bangle box', 'jute box'],
      },
    ],
    draftSkus: [],
    memoryRules: [
      {
        id: 'mem-meena-regular',
        phrase: 'Meena ji ka regular',
        itemId: 'item-blue-zip-pouch',
        itemName: 'Blue Zip Pouch',
      },
      {
        id: 'mem-chota-bag',
        phrase: 'chota bag',
        itemId: 'item-patchwork-tote',
        itemName: 'Patchwork Tote',
      },
      {
        id: 'mem-kacha-cotton',
        phrase: 'kacha cotton',
        itemId: 'item-cotton-filling',
        itemName: 'Cotton Filling',
      },
    ],
    queue: [
      {
        id: 'queue-meena',
        customerName: 'Meena ji',
        summaryAmountLabel: 'Rs 880.00 Baaki',
        badgeType: 'baaki',
        durationLabel: '0:10',
        receivedLabel: '2m ago',
        transcript:
          'Bhaiya, do patchwork tote bag rakh dena aur Meena ji ka regular wala pouch bhi. Paisa shaam ko UPI kar dungi.',
        processed: false,
      },
      {
        id: 'queue-ritu',
        customerName: 'Ritu ji',
        summaryAmountLabel: 'Rs 180.00 Paid',
        badgeType: 'paid',
        durationLabel: '0:05',
        receivedLabel: '5m ago',
        transcript:
          'Didi, ek blue zip pouch bhej do, paise abhi UPI kar diye.',
        processed: false,
      },
    ],
    todayPaidPaise: 0,
    todayBaakiPaise: 0,
    confirmedBillIds: [],
  };
}
