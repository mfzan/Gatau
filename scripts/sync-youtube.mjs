import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.resolve(__dirname, '../public/data/youtube.json');

const BLACKLISTED_IDS = ['18Ddhgt3TNI', 'hte6JoyX55o'];
const LOCAL_THUMBNAILS = {
  Ma17oV9Jt0o: './media/ep001.jpg',
  DQs3kY4GMfU: './media/ep002.jpg',
};
const CURATED_HOOKS = {
  Ma17oV9Jt0o: 'Upahnya kepala nanas?',
  DQs3kY4GMfU: 'Petik dua doang?!',
};
const CURATED_CATEGORIES = {
  Ma17oV9Jt0o: 'Perkebunan',
  DQs3kY4GMfU: 'Perkebunan',
};

const ID_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const EXTRA_DASHES = new RegExp(
  `[${String.fromCodePoint(8211)}${String.fromCodePoint(8212)}]`,
  'g',
);

function sanitizeText(input) {
  return String(input || '')
    .replace(/#[\p{L}\p{N}_]+/gu, ' ')
    .replace(EXTRA_DASHES, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatCompactId(value, { plus = false, subDecimals = false } = {}) {
  const num = Number(value) || 0;
  const suffix = plus ? '+' : '';

  if (num >= 1_000_000_000) {
    const scaled = (num / 1_000_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
    return `${scaled} M${suffix}`;
  }

  if (num >= 1_000_000) {
    const decimals = num >= 100_000_000 ? 0 : 1;
    const scaled = (num / 1_000_000)
      .toFixed(decimals)
      .replace(/\.0+$/, '')
      .replace(/(\.\d*[1-9])0+$/, '$1')
      .replace('.', ',');
    return `${scaled} Jt${suffix}`;
  }

  if (num >= 1_000) {
    const decimals = num >= 100_000 ? 0 : subDecimals && num < 10_000 ? 2 : 1;
    const scaled = (num / 1_000)
      .toFixed(decimals)
      .replace(/\.0+$/, '')
      .replace(/(\.\d*[1-9])0+$/, '$1')
      .replace('.', ',');
    return `${scaled} Rb${suffix}`;
  }

  return `${num}${suffix}`;
}

function toWibParts(dateInput) {
  const base = dateInput ? new Date(dateInput) : new Date();
  const safe = Number.isNaN(base.getTime()) ? new Date() : base;
  const wib = new Date(safe.getTime() + 7 * 60 * 60 * 1000);
  return {
    day: wib.getUTCDate(),
    month: ID_MONTHS[wib.getUTCMonth()],
    year: wib.getUTCFullYear(),
  };
}

function formatFullDateId(dateInput) {
  const { day, month, year } = toWibParts(dateInput);
  return `${day} ${month} ${year}`;
}

function formatMonthYearId(dateInput) {
  const { month, year } = toWibParts(dateInput);
  return `${month} ${year}`;
}

function inferCategory(text) {
  const lower = text.toLowerCase();
  if (/(ayam|sapi|kambing|domba|ternak|telur|bebek|susu|kandang)/.test(lower)) {
    return 'Peternakan';
  }
  if (/(ikan|lele|nila|udang|tambak|kolam|nelayan|gurame|empang)/.test(lower)) {
    return 'Perikanan';
  }
  if (/(nanas|alpukat|sawit|kopi|kakao|teh|kebun|kelapa|pisang|mangga|durian|karet|tebu)/.test(lower)) {
    return 'Perkebunan';
  }
  return 'Pertanian';
}

function deriveHook(title) {
  if (!title) {
    return 'Cerita baru';
  }
  const parts = title.split(',').map((part) => part.trim()).filter(Boolean);
  const candidate = parts.length > 1 ? parts[parts.length - 1] : title;
  if (candidate.length <= 36) {
    return candidate;
  }
  return `${candidate.slice(0, 33).trimEnd()}...`;
}

function pickThumbnail(videoId, thumbnails, existingThumb) {
  if (LOCAL_THUMBNAILS[videoId]) {
    return LOCAL_THUMBNAILS[videoId];
  }
  if (existingThumb && existingThumb.startsWith('./media/')) {
    return existingThumb;
  }
  return (
    thumbnails?.maxres?.url ||
    thumbnails?.standard?.url ||
    thumbnails?.high?.url ||
    thumbnails?.medium?.url ||
    thumbnails?.default?.url ||
    `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
  );
}

async function readExistingFeed() {
  try {
    const raw = await readFile(OUTPUT_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function fetchYoutubeJson(endpoint, params) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  }

  const response = await fetch(url);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`YouTube API ${endpoint} gagal (${response.status}): ${body.slice(0, 240)}`);
  }
  return response.json();
}

async function main() {
  const apiKey = (process.env.YOUTUBE_API_KEY || '').trim();
  const handleClean = (process.env.YOUTUBE_HANDLE || 'mfzanID').trim().replace(/^@/, '');

  if (!apiKey) {
    console.log(
      '[sync-youtube] YOUTUBE_API_KEY tidak ditemukan. Melewati sinkronisasi dan mempertahankan public/data/youtube.json.',
    );
    process.exit(0);
  }

  const existingFeed = await readExistingFeed();
  const existingById = new Map(
    Array.isArray(existingFeed?.episodes)
      ? existingFeed.episodes.map((ep) => [ep.id, ep])
      : [],
  );

  const blacklistSet = new Set([
    ...BLACKLISTED_IDS,
    ...(Array.isArray(existingFeed?.blacklistedIds) ? existingFeed.blacklistedIds : []),
  ]);

  const channelData = await fetchYoutubeJson('channels', {
    part: 'snippet,statistics,contentDetails',
    forHandle: handleClean,
    key: apiKey,
  });

  const channel = channelData?.items?.[0];
  if (!channel) {
    throw new Error(`Channel YouTube untuk handle @${handleClean} tidak ditemukan.`);
  }

  const subscriberCount = Number(channel?.statistics?.subscriberCount || 0);
  const uploadsPlaylistId = channel?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploadsPlaylistId) {
    throw new Error(`Playlist uploads tidak ditemukan untuk @${handleClean}.`);
  }

  const videoIds = [];
  let pageToken = '';
  do {
    const playlistData = await fetchYoutubeJson('playlistItems', {
      part: 'contentDetails',
      playlistId: uploadsPlaylistId,
      maxResults: 50,
      pageToken: pageToken || undefined,
      key: apiKey,
    });

    for (const item of playlistData?.items || []) {
      const vid = item?.contentDetails?.videoId;
      if (vid && !blacklistSet.has(vid) && !videoIds.includes(vid)) {
        videoIds.push(vid);
      }
    }

    pageToken = playlistData?.nextPageToken || '';
  } while (pageToken && videoIds.length < 200);

  const rawVideos = [];
  for (let i = 0; i < videoIds.length; i += 50) {
    const chunk = videoIds.slice(i, i + 50);
    const videosData = await fetchYoutubeJson('videos', {
      part: 'snippet,statistics',
      id: chunk.join(','),
      key: apiKey,
    });
    for (const item of videosData?.items || []) {
      if (item?.id && !blacklistSet.has(item.id)) {
        rawVideos.push(item);
      }
    }
  }

  rawVideos.sort((a, b) => {
    const timeA = new Date(a?.snippet?.publishedAt || 0).getTime();
    const timeB = new Date(b?.snippet?.publishedAt || 0).getTime();
    return timeA - timeB;
  });

  const episodes = rawVideos.map((video, index) => {
    const id = video.id;
    const prev = existingById.get(id);
    const code = `EP ${String(index + 1).padStart(2, '0')}`;
    const cleanedTitle = sanitizeText(video?.snippet?.title) || prev?.title || code;
    const descriptionText = sanitizeText(video?.snippet?.description);
    const views = Number(video?.statistics?.viewCount || prev?.views || 0);
    const category =
      CURATED_CATEGORIES[id] ||
      prev?.category ||
      inferCategory(`${cleanedTitle} ${descriptionText}`);
    const hook = CURATED_HOOKS[id] || prev?.hook || deriveHook(cleanedTitle);

    const episode = {
      id,
      code,
      title: cleanedTitle,
      hook,
      category,
      views,
      viewsFormatted: `${formatCompactId(views)} tayangan`,
      publishedAt: formatMonthYearId(video?.snippet?.publishedAt),
      thumbnail: pickThumbnail(id, video?.snippet?.thumbnails, prev?.thumbnail),
    };
    if (prev?.localVideo) {
      episode.localVideo = prev.localVideo;
    }
    return episode;
  });

  const seriesViewsCount = episodes.reduce((sum, ep) => sum + (Number(ep.views) || 0), 0);

  const nextFeed = {
    channelHandle: `@${handleClean}`,
    channelUrl: `https://www.youtube.com/@${handleClean}`,
    subscriberCount,
    subscriberFormatted: formatCompactId(subscriberCount, { plus: true, subDecimals: true }),
    seriesViewsCount,
    seriesViewsFormatted: formatCompactId(seriesViewsCount, { plus: true }),
    episodeCount: episodes.length,
    updatedAt: formatFullDateId(new Date()),
    blacklistedIds: Array.from(blacklistSet),
    episodes,
  };

  await writeFile(OUTPUT_PATH, `${JSON.stringify(nextFeed, null, 2)}\n`, 'utf8');
  console.log(
    `[sync-youtube] Berhasil memperbarui ${episodes.length} episode (@${handleClean}) ke public/data/youtube.json.`,
  );
}

main().catch((error) => {
  console.error('[sync-youtube] Gagal menjalankan sinkronisasi:', error.message || error);
  process.exit(1);
});
