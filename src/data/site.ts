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
  localVideo?: string;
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

export interface PlatformStat {
  key: 'youtube' | 'instagram' | 'facebook';
  platform: string;
  views: string;
  viewsCount: number;
  followers: string;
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

// Angka terverifikasi per 30 Des 2026 (YouTube dicek langsung, IG & FB dari insight resmi kreator)
export const SOCIAL_PLATFORM_STATS: {
  asOf: string;
  igViews: number;
  igViewsFormatted: string;
  igFollowersFormatted: string;
  fbViews: number;
  fbViewsFormatted: string;
  fbFollowersFormatted: string;
} = {
  asOf: '30 Des 2026',
  igViews: 7190659,
  igViewsFormatted: '7,2 Jt',
  igFollowersFormatted: '2.348 pengikut',
  fbViews: 4400794,
  fbViewsFormatted: '4,4 Jt',
  fbFollowersFormatted: '9,8 Rb pengikut',
};

export const OFFICIAL_ACCOUNTS: OfficialAccount[] = [
  {
    platform: 'YouTube',
    handle: '@mfzanID',
    url: 'https://www.youtube.com/@mfzanID',
    note: 'Channel utama',
  },
  {
    platform: 'Instagram',
    handle: 'mfzan.id',
    url: 'https://www.instagram.com/mfzan.id/',
    note: 'Reels & DM',
  },
  {
    platform: 'Facebook',
    handle: 'Mfzan ID',
    url: 'https://web.facebook.com/mfzanID',
    note: 'Halaman resmi',
  },
  {
    platform: 'TikTok',
    handle: '@mfzanID',
    url: 'https://www.tiktok.com/@mfzanID',
    note: 'Video pendek',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Ceritanya kisah nyata atau fiksi?',
    answer:
      'Tokoh sama ceritanya fiksi, tapi cara kerja dan strategi yang dipakai memang ada di dunia nyata.',
  },
  {
    question: 'Animasinya dibikin pakai apa?',
    answer:
      'Dibikin pakai Remotion dan Three.js, dibantu AI yang ngikutin catatan brief Markdown soal cerita, aturan, dan kamera.',
  },
  {
    question: 'Kenapa baru dua episode yang tampil di sini?',
    answer:
      'Dua video lama dengan gaya awal memang sengaja nggak dimasukin. Mulai dari episode nanas dan alpukat ini, episode baru di YouTube @mfzanID nanti nyusul ke sini.',
  },
  {
    question: 'Kalau mau kontak atau nanya sesuatu lewat mana?',
    answer:
      'Langsung DM ke Instagram mfzan.id atau akun resmi lain di atas. Selain empat akun itu bukan milik Diky.',
  },
];

export const FALLBACK_YOUTUBE_DATA: YoutubeFeedData = {
  channelHandle: '@mfzanID',
  channelUrl: 'https://www.youtube.com/@mfzanID',
  subscriberCount: 6000,
  subscriberFormatted: '6 Rb',
  seriesViewsCount: 7734000,
  seriesViewsFormatted: '7,7 Jt+',
  episodeCount: 2,
  updatedAt: '30 Des 2026',
  blacklistedIds: ['18Ddhgt3TNI', 'hte6JoyX55o'],
  episodes: [
    {
      id: 'Ma17oV9Jt0o',
      code: 'EP 01',
      title: 'Ngupas Nanas, Kok Minta Dibayar Pakai Kepalanya?',
      hook: 'Upahnya kepala nanas?',
      category: 'Perkebunan',
      views: 7000000,
      viewsFormatted: '7 Jt di YouTube',
      publishedAt: 'Des 2026',
      thumbnail: './media/ep001.jpg',
    },
    {
      id: 'DQs3kY4GMfU',
      code: 'EP 02',
      title: 'Baru Petik Dua Alpukat, Kok Udah Mau Pulang?',
      hook: 'Petik dua doang?!',
      category: 'Perkebunan',
      views: 734000,
      viewsFormatted: '734 Rb di YouTube',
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
