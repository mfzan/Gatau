export interface EpisodeItem {
  id: string;
  code: string;
  title: string;
  hook: string;
  category: string;
  views: number;
  viewsFormatted: string;
  publishedAt: string;
  thumbnail: string;
}

export interface YoutubeFeedData {
  channelHandle: string;
  channelUrl: string;
  subscriberCount: number;
  subscriberFormatted: string;
  seriesViewsCount: number;
  seriesViewsFormatted: string;
  episodeCount: number;
  updatedAt: string;
  blacklistedIds: string[];
  episodes: EpisodeItem[];
}

export interface OfficialAccount {
  platform: string;
  handle: string;
  url: string;
  note: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const HERO_CYCLING_WORDS: string[] = [
  'pertanian.',
  'peternakan.',
  'perikanan.',
  'perkebunan.',
];

export const OFFICIAL_ACCOUNTS: OfficialAccount[] = [
  {
    platform: 'YouTube',
    handle: '@mfzanID',
    url: 'https://www.youtube.com/@mfzanID',
    note: 'Channel utama rilis episode baru',
  },
  {
    platform: 'Instagram',
    handle: 'mfzanID',
    url: 'https://www.instagram.com/mfzanid/',
    note: 'Reels dan info singkat',
  },
  {
    platform: 'TikTok',
    handle: '@mfzanID',
    url: 'https://www.tiktok.com/@mfzanID',
    note: 'Arsip video vertikal',
  },
  {
    platform: 'Facebook',
    handle: 'mfzan ID',
    url: 'https://web.facebook.com/mfzanID',
    note: 'Halaman resmi Facebook',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Apakah tokoh dan ceritanya kisah nyata?',
    answer:
      'Tokoh dan jalan ceritanya fiksi supaya ringan diikuti, tapi cara kerja, hitungan, dan strategi di balik ceritanya memang dipakai di dunia nyata.',
  },
  {
    question: 'Animasinya dibuat pakai aplikasi apa?',
    answer:
      'Bukan dari generator video mentah. Adegannya disusun berbasis kode memakai Remotion dan Three.js, dibantu AI yang bekerja mengikuti dokumen brief naskah, aturan visual, dan arah kamera.',
  },
  {
    question: 'Kenapa baru dua episode yang tampil di halaman ini?',
    answer:
      'Dua video percobaan awal dengan gaya visual lama sengaja dipensiunkan. Mulai dari episode nanas dan alpukat ini, setiap rilis baru di YouTube @mfzanID akan otomatis masuk ke halaman ini.',
  },
  {
    question: 'Kalau mau ngobrol atau ajak kerja sama lewat mana?',
    answer:
      'Langsung sapa lewat pesan di Instagram mfzanID atau akun resmi lain yang tertulis di halaman ini. Selain empat akun tersebut bukan akun milik Diky.',
  },
];

export const FALLBACK_YOUTUBE_DATA: YoutubeFeedData = {
  channelHandle: '@mfzanID',
  channelUrl: 'https://www.youtube.com/@mfzanID',
  subscriberCount: 3190,
  subscriberFormatted: '3,19 Rb+',
  seriesViewsCount: 3604900,
  seriesViewsFormatted: '3,6 Jt+',
  episodeCount: 2,
  updatedAt: '28 Des 2026',
  blacklistedIds: ['18Ddhgt3TNI', 'hte6JoyX55o'],
  episodes: [
    {
      id: 'Ma17oV9Jt0o',
      code: 'EP 01',
      title: 'Ngupas Nanas, Kok Minta Dibayar Pakai Kepalanya?',
      hook: 'Upahnya kepala nanas?',
      category: 'Perkebunan',
      views: 3600000,
      viewsFormatted: '3,6 Jt tayangan',
      publishedAt: 'Des 2026',
      thumbnail: './media/ep001.jpg',
    },
    {
      id: 'DQs3kY4GMfU',
      code: 'EP 02',
      title: 'Baru Petik Dua Alpukat, Kok Udah Mau Pulang?',
      hook: 'Petik dua doang?!',
      category: 'Perkebunan',
      views: 4900,
      viewsFormatted: '4,9 Rb tayangan',
      publishedAt: 'Des 2026',
      thumbnail: './media/ep002.jpg',
    },
  ],
};

export async function loadYoutubeData(): Promise<YoutubeFeedData> {
  try {
    const response = await fetch('./data/youtube.json', { cache: 'no-cache' });
    if (!response.ok) {
      return FALLBACK_YOUTUBE_DATA;
    }
    const data = (await response.json()) as Partial<YoutubeFeedData>;
    if (!data || !Array.isArray(data.episodes) || data.episodes.length === 0) {
      return FALLBACK_YOUTUBE_DATA;
    }
    return {
      ...FALLBACK_YOUTUBE_DATA,
      ...data,
      episodes: data.episodes,
    };
  } catch {
    return FALLBACK_YOUTUBE_DATA;
  }
}
