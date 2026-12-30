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

export interface TopicCardItem {
  id: string;
  category: 'Pertanian' | 'Peternakan' | 'Perikanan' | 'Perkebunan';
  question: string;
  clue: string;
  reveal: string;
  tag: string;
}

export interface WorkflowStep {
  code: string;
  label: string;
  title: string;
  summary: string;
  previewTitle: string;
  previewLines: string[];
}

export const HERO_CYCLING_WORDS: string[] = [
  'pertanian.',
  'peternakan.',
  'perikanan.',
  'perkebunan.',
];

export const MARQUEE_ITEMS: string[] = [
  'PERTANIAN',
  'PETERNAKAN',
  'PERIKANAN',
  'PERKEBUNAN',
  'NGUPAS NANAS',
  'PETIK ALPUKAT',
  'REMOTION + THREE.JS',
  '@MFZANID',
];

export const TOPIC_CARDS: TopicCardItem[] = [
  {
    id: 'sapi',
    category: 'Peternakan',
    question: 'Buat apa orang membeli kotoran sapi?',
    clue: 'Dianggap limbah, tapi kok malah ada pasarnya?',
    reveal:
      'Di lapangan, kotoran ternak diolah lagi jadi pupuk kompos, media tanam, sampai biogas. Yang kelihatan remeh sering jadi bahan baku usaha lain.',
    tag: 'Dari bio @mfzanID',
  },
  {
    id: 'sawah',
    category: 'Pertanian',
    question: 'Kenapa ada petani yang sengaja menenggelamkan sawahnya?',
    clue: 'Bukannya bikin gagal panen? Ternyata ada hitungannya.',
    reveal:
      'Penggenangan terukur sering dipakai buat nekan gulma, hama tanah, dan jaga kestabilan air di fase tanam tertentu.',
    tag: 'Dari bio @mfzanID',
  },
  {
    id: 'murah',
    category: 'Perkebunan',
    question: 'Kok bisa jual murah tapi untungnya lebih besar?',
    clue: 'Harga turun, tapi margin malah aman.',
    reveal:
      'Biasanya main di rantai pasok, pemanfaatan sisa panen (kayak kasus kepala nanas di EP 01), atau perputaran stok yang lebih cepat.',
    tag: 'Dari bio @mfzanID',
  },
  {
    id: 'kolam',
    category: 'Perikanan',
    question: 'Kenapa kolam ikan justru ada yang sengaja dibikin keruh?',
    clue: 'Bening belum tentu selalu paling cocok buat budidaya.',
    reveal:
      'Di sistem tertentu kayak bioflok atau kolam pakan alami, warna air jadi tanda mikroba dan plankton lagi jalan bantu kualitas air.',
    tag: 'Topik perikanan',
  },
];

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    code: '01',
    label: 'Fakta',
    title: 'Cari pola nyata di lapangan',
    summary:
      'Mulai dari satu pertanyaan bikin penasaran soal pertanian, peternakan, perikanan, atau perkebunan yang cara kerjanya beneran ada.',
    previewTitle: 'catatan_ide.txt',
    previewLines: [
      'topik   : perkebunan / nanas',
      'hook    : upah ngupas kok minta kepalanya?',
      'fakta   : mahkota nanas bisa jadi bibit tanam ulang',
      'format  : cerita fiksi singkat 9:16',
    ],
  },
  {
    code: '02',
    label: 'Brief .md',
    title: 'Pisah aturan lewat dokumen Markdown',
    summary:
      'Aturan naskah, fokus topik, gaya karakter, sampai sudut kamera dipisah per file .md supaya arahnya nggak ngelantur pas produksi.',
    previewTitle: 'briefs/',
    previewLines: [
      '├── aturan.md      (batas gaya & larangan)',
      '├── cerita.md      (alur hook -> twist -> fakta)',
      '├── karakter.md    (ekspresi & proporsi 3D)',
      '└── kamera.md      (framing vertical 1080x1920)',
    ],
  },
  {
    code: '03',
    label: 'Kode 3D',
    title: 'Susun adegan di Remotion + Three.js',
    summary:
      'Scene 3D, gerak karakter, sama timing kamera dibangun lewat kode Remotion dan Three.js. AI bantu eksekusi ngikutin brief, revisinya tetap dipegang sendiri.',
    previewTitle: 'SceneKebun.tsx',
    previewLines: [
      '<ThreeCanvas width={1080} height={1920}>',
      '  <Kamera framing="close-up" frame={frame} />',
      '  <Karakter ekspresi="heran" pos={[0, 0, 0]} />',
      '</ThreeCanvas>',
    ],
  },
  {
    code: '04',
    label: 'Render',
    title: 'Cek ulang lalu rilis ke @mfzanID',
    summary:
      'Setelah timing, suara, dan teks pas, video dirender jadi Shorts/Reels dan diupload ke empat akun resmi mfzanID.',
    previewTitle: 'rilis_kanal.log',
    previewLines: [
      'render  : 1080x1920 · 60fps · selesai',
      'rilis   : YouTube @mfzanID (utama)',
      'mirror  : Instagram · TikTok · Facebook',
      'web     : sinkron otomatis tiap 3 jam',
    ],
  },
];

export const OFFICIAL_ACCOUNTS: OfficialAccount[] = [
  {
    platform: 'YouTube',
    handle: '@mfzanID',
    url: 'https://www.youtube.com/@mfzanID',
    note: 'Tempat rilis episode baru',
  },
  {
    platform: 'Instagram',
    handle: 'mfzanID',
    url: 'https://www.instagram.com/mfzanid/',
    note: 'Reels dan DM kalau mau sapa',
  },
  {
    platform: 'TikTok',
    handle: '@mfzanID',
    url: 'https://www.tiktok.com/@mfzanID',
    note: 'Upload video pendek',
  },
  {
    platform: 'Facebook',
    handle: 'mfzan ID',
    url: 'https://web.facebook.com/mfzanID',
    note: 'Halaman Facebook resmi',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Ceritanya kisah nyata atau fiksi?',
    answer:
      'Tokoh sama ceritanya fiksi biar enak diikuti, tapi cara kerja dan strategi di baliknya memang ada di dunia nyata.',
  },
  {
    question: 'Animasinya bikin pakai apa?',
    answer:
      'Dibikin pakai Remotion dan Three.js, dibantu AI yang ngikutin catatan brief Markdown soal cerita, aturan, dan kamera.',
  },
  {
    question: 'Kenapa baru dua episode yang muncul di sini?',
    answer:
      'Dua video lama dengan gaya awal memang sengaja nggak dimasukin. Mulai dari episode nanas dan alpukat ini, video baru di YouTube @mfzanID bakal masuk otomatis.',
  },
  {
    question: 'Kalau mau kontak atau nanya sesuatu ke mana?',
    answer:
      'Langsung chat lewat Instagram mfzanID atau akun resmi lain di atas. Di luar empat akun itu bukan punya Diky.',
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
