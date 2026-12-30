import './style.css';
import {
  FALLBACK_YOUTUBE_DATA,
  FAQ_ITEMS,
  HERO_CYCLING_WORDS,
  OFFICIAL_ACCOUNTS,
  SOCIAL_PLATFORM_STATS,
  loadYoutubeData,
  type EpisodeItem,
  type YoutubeFeedData,
} from './data/site';
import { initHackerPortrait, type PortraitController, type PortraitMode } from './portrait';

let currentFeed: YoutubeFeedData = FALLBACK_YOUTUBE_DATA;
let activeCategory = 'Semua';
let activeDeckIndex = 0;
let activeFrameKey: string | null = null;

let wordIndex = 0;
let wordIntervalId: number | null = null;
let wordSwapTimeoutId: number | null = null;
let toastTimeoutId: number | null = null;
let portraitController: PortraitController | null = null;
let statsAnimated = false;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isMotionReduced(): boolean {
  return document.body.classList.contains('reduce-motion');
}

function formatCompactId(value: number, plus = false): string {
  const suffix = plus ? '+' : '';
  if (value >= 1_000_000) {
    const scaled = (value / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
    return `${scaled} Jt${suffix}`;
  }
  if (value >= 1_000) {
    const scaled = (value / 1_000)
      .toFixed(1)
      .replace(/\.0$/, '')
      .replace('.', ',');
    return `${scaled} Rb${suffix}`;
  }
  return `${Math.round(value)}${suffix}`;
}

function runFastPreloader(): void {
  const preloader = document.getElementById('site-preloader');
  const fill = document.getElementById('preloader-bar-fill');
  const pctEl = document.getElementById('preloader-pct');

  if (!preloader) {
    document.body.classList.remove('is-loading');
    return;
  }

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || isMotionReduced()) {
    preloader.classList.add('is-done');
    document.body.classList.remove('is-loading');
    window.setTimeout(() => preloader.remove(), 50);
    return;
  }

  const start = performance.now();
  const duration = 620;
  let finished = false;

  const complete = (): void => {
    if (finished) {
      return;
    }
    finished = true;
    if (fill) {
      fill.style.width = '100%';
    }
    if (pctEl) {
      pctEl.textContent = '100%';
    }
    document.body.classList.remove('is-loading');
    preloader.classList.add('is-done');
    window.setTimeout(() => preloader.remove(), 520);
  };

  const step = (now: number): void => {
    if (finished) {
      return;
    }
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    const pct = Math.round(eased * 100);
    if (fill) {
      fill.style.width = `${pct}%`;
    }
    if (pctEl) {
      pctEl.textContent = `${pct}%`;
    }
    if (t < 1) {
      window.requestAnimationFrame(step);
    } else {
      window.setTimeout(complete, 80);
    }
  };

  window.requestAnimationFrame(step);
  window.setTimeout(complete, 1250);
}

function playTriangleSvg(): string {
  return `<svg class="play-triangle" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5.5v13l11-6.5-11-6.5z"/></svg>`;
}

function platformIconSvg(platform: string): string {
  const key = platform.toLowerCase();
  if (key.includes('youtube')) {
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15.3V8.7l5.7 3.3-5.7 3.3z"/></svg>`;
  }
  if (key.includes('instagram')) {
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`;
  }
  if (key.includes('tiktok')) {
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.2 3h-3.1v12.4a2.6 2.6 0 1 1-1.8-2.5V9.7a5.7 5.7 0 1 0 4.9 5.6V9.2a7.3 7.3 0 0 0 4.3 1.4V7.5c-1.1 0-2.2-.6-2.9-1.7z"/></svg>`;
  }
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.3v2.3H7.5v3.2h2.7V21h3.3z"/></svg>`;
}

function closeActivePlayer(restoreFocus = false): void {
  if (!activeFrameKey) {
    return;
  }
  const prevKey = activeFrameKey;
  activeFrameKey = null;

  const frame = document.querySelector<HTMLElement>(`[data-frame-key="${CSS.escape(prevKey)}"]`);
  if (!frame) {
    return;
  }

  const embedLayer = frame.querySelector('.video-embed-layer');
  if (embedLayer) {
    const nativeVid = embedLayer.querySelector('video');
    if (nativeVid) {
      nativeVid.pause();
    }
    embedLayer.remove();
  }

  const posterBtn = frame.querySelector<HTMLButtonElement>('.video-poster-btn');
  if (posterBtn) {
    posterBtn.hidden = false;
    if (restoreFocus) {
      posterBtn.focus();
    }
  }

  const parentCard = frame.closest<HTMLElement>('.deck-card, .episode-card');
  if (parentCard) {
    parentCard.classList.remove('is-playing');
  }
}

function openVideoInFrame(frame: HTMLElement): void {
  const frameKey = frame.dataset.frameKey;
  const videoId = frame.dataset.videoId;
  const localVideo = (frame.dataset.localVideo || '').trim();
  const videoTitle = frame.dataset.videoTitle || 'Video pendek mfzanID';
  const posterSrc = frame.dataset.posterSrc || '';

  if (!frameKey || (!videoId && !localVideo)) {
    return;
  }

  if (activeFrameKey === frameKey) {
    return;
  }

  closeActivePlayer(false);
  activeFrameKey = frameKey;

  const posterBtn = frame.querySelector<HTMLButtonElement>('.video-poster-btn');
  if (posterBtn) {
    posterBtn.hidden = true;
  }

  const parentCard = frame.closest<HTMLElement>('.deck-card, .episode-card');
  if (parentCard) {
    parentCard.classList.add('is-playing');
  }

  const layer = document.createElement('div');
  layer.className = 'video-embed-layer';

  if (localVideo) {
    const video = document.createElement('video');
    video.className = 'video-native-el';
    video.src = localVideo;
    if (posterSrc) {
      video.poster = posterSrc;
    }
    video.controls = true;
    video.playsInline = true;
    video.autoplay = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    layer.appendChild(video);
    void video.play().catch(() => {
      // Browser may require explicit tap if policy blocks sound
    });
  } else {
    const iframe = document.createElement('iframe');
    iframe.className = 'video-iframe';
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId || '')}?autoplay=1&playsinline=1&rel=0`;
    iframe.title = videoTitle;
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allowFullscreen = true;
    layer.appendChild(iframe);
  }

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'video-close-btn';
  closeBtn.setAttribute('aria-label', `Tutup video ${videoTitle}`);
  closeBtn.textContent = '× Tutup';
  closeBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    closeActivePlayer(true);
  });

  layer.appendChild(closeBtn);
  frame.appendChild(layer);
}

function renderVideoFrame(
  ep: EpisodeItem,
  scope: 'hero' | 'grid',
  playButtonVariant: 'yellow' | 'paper',
): string {
  const frameKey = `${scope}-${ep.id}`;
  const circleClass =
    playButtonVariant === 'yellow' ? 'play-circle play-circle-yellow' : 'play-circle';

  return `
    <div
      class="video-frame"
      data-frame-key="${escapeHtml(frameKey)}"
      data-video-id="${escapeHtml(ep.id)}"
      data-local-video="${escapeHtml(ep.localVideo || '')}"
      data-poster-src="${escapeHtml(ep.thumbnail)}"
      data-video-title="${escapeHtml(ep.title)}"
    >
      <button
        type="button"
        class="video-poster-btn"
        aria-label="Putar ${escapeHtml(ep.code)}: ${escapeHtml(ep.title)}"
      >
        <img
          src="${escapeHtml(ep.thumbnail)}"
          alt="${escapeHtml(ep.title)}"
          class="video-poster-img"
          loading="${scope === 'hero' ? 'eager' : 'lazy'}"
        />
        <span class="${circleClass}" aria-hidden="true">
          ${playTriangleSvg()}
        </span>
      </button>
    </div>
  `;
}

function renderHeroDeck(data: YoutubeFeedData): void {
  const tabsEl = document.getElementById('deck-tabs');
  const stageEl = document.getElementById('hero-deck-stage');
  if (!tabsEl || !stageEl || data.episodes.length === 0) {
    return;
  }

  if (activeDeckIndex >= data.episodes.length) {
    activeDeckIndex = 0;
  }

  if (activeFrameKey && activeFrameKey.startsWith('hero-')) {
    closeActivePlayer(false);
  }

  const featured = data.episodes.slice(0, Math.min(4, data.episodes.length));
  const currentEp = featured[activeDeckIndex] || featured[0];

  tabsEl.innerHTML = featured
    .map((ep, idx) => {
      const isActive = idx === activeDeckIndex;
      return `
        <button
          type="button"
          class="deck-tab${isActive ? ' is-active' : ''}"
          role="tab"
          aria-selected="${isActive ? 'true' : 'false'}"
          data-deck-index="${idx}"
        >
          ${escapeHtml(ep.code)}
        </button>
      `;
    })
    .join('');

  stageEl.innerHTML = `
    <article class="deck-card" id="hero-tilt-card">
      ${renderVideoFrame(currentEp, 'hero', 'yellow')}
      <div class="deck-caption">
        <p class="deck-caption-title">${escapeHtml(currentEp.title)}</p>
        <span class="deck-views-text">${escapeHtml(currentEp.viewsFormatted)}</span>
      </div>
    </article>
  `;

  bindDeckTilt();
}

function bindDeckTilt(): void {
  const card = document.getElementById('hero-tilt-card');
  if (!card) {
    return;
  }

  card.addEventListener('pointermove', (event) => {
    if (isMotionReduced() || card.classList.contains('is-playing') || event.pointerType === 'touch') {
      return;
    }
    const rect = card.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.setProperty('--rx', `${(-py * 6).toFixed(2)}deg`);
    card.style.setProperty('--ry', `${(px * 7).toFixed(2)}deg`);
  });

  card.addEventListener('pointerleave', () => {
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
  });
}

function getCategoryCounts(episodes: EpisodeItem[]): Array<{ label: string; count: number }> {
  const counts = new Map<string, number>();
  for (const ep of episodes) {
    counts.set(ep.category, (counts.get(ep.category) ?? 0) + 1);
  }
  const items: Array<{ label: string; count: number }> = [
    { label: 'Semua', count: episodes.length },
  ];
  for (const [label, count] of counts.entries()) {
    items.push({ label, count });
  }
  return items;
}

function renderCategoryFilters(data: YoutubeFeedData): void {
  const bar = document.getElementById('category-filters');
  if (!bar) {
    return;
  }

  const categories = getCategoryCounts(data.episodes);
  if (categories.length <= 2) {
    bar.hidden = true;
    bar.innerHTML = '';
    activeCategory = 'Semua';
    return;
  }

  bar.hidden = false;
  if (!categories.some((cat) => cat.label === activeCategory)) {
    activeCategory = 'Semua';
  }

  bar.innerHTML = categories
    .map((cat) => {
      const isActive = cat.label === activeCategory;
      return `
        <button
          type="button"
          class="filter-pill${isActive ? ' is-active' : ''}"
          data-filter-category="${escapeHtml(cat.label)}"
          aria-pressed="${isActive ? 'true' : 'false'}"
        >
          ${escapeHtml(cat.label)} (${cat.count})
        </button>
      `;
    })
    .join('');
}

function renderUpcomingSlot(channelUrl: string): string {
  return `
    <aside class="upcoming-slot" aria-label="Info episode berikutnya">
      <div>
        <h3 class="upcoming-title">Episode berikutnya</h3>
        <p class="upcoming-desc">
          Episode baru yang tayang di YouTube @mfzanID nanti nyusul ke daftar ini.
        </p>
      </div>
      <a
        href="${escapeHtml(channelUrl)}"
        target="_blank"
        rel="noopener noreferrer"
        class="upcoming-link"
      >
        Lihat YouTube @mfzanID ↗
      </a>
    </aside>
  `;
}

function renderEpisodeGrid(data: YoutubeFeedData): void {
  const grid = document.getElementById('episode-grid');
  if (!grid) {
    return;
  }

  if (activeFrameKey && activeFrameKey.startsWith('grid-')) {
    closeActivePlayer(false);
  }

  const visibleEpisodes =
    activeCategory === 'Semua'
      ? data.episodes
      : data.episodes.filter((ep) => ep.category === activeCategory);

  const cardsHtml = visibleEpisodes
    .map(
      (ep) => `
        <article class="episode-card">
          ${renderVideoFrame(ep, 'grid', 'paper')}
          <div class="episode-body">
            <div class="episode-meta">
              <span class="episode-code">${escapeHtml(ep.code)} · ${escapeHtml(ep.category)}</span>
              <span>${escapeHtml(ep.viewsFormatted)}</span>
            </div>
            <h3 class="episode-title">${escapeHtml(ep.title)}</h3>
          </div>
        </article>
      `,
    )
    .join('');

  const shouldShowUpcoming = data.episodes.length < 3 && activeCategory === 'Semua';
  grid.innerHTML = shouldShowUpcoming
    ? `${cardsHtml}${renderUpcomingSlot(data.channelUrl)}`
    : cardsHtml;
}

function getCombinedTotalViews(data: YoutubeFeedData): number {
  return data.seriesViewsCount + SOCIAL_PLATFORM_STATS.igViews + SOCIAL_PLATFORM_STATS.fbViews;
}

function updateStatsAndChannelLinks(data: YoutubeFeedData): void {
  const totalEl = document.getElementById('stat-total-views');
  if (totalEl) {
    totalEl.textContent = formatCompactId(getCombinedTotalViews(data), true);
  }

  const ytViewsEl = document.getElementById('stat-yt-views');
  if (ytViewsEl) {
    ytViewsEl.textContent = data.seriesViewsFormatted;
  }

  const ytSubsEl = document.getElementById('stat-yt-subs');
  if (ytSubsEl) {
    ytSubsEl.textContent = `YouTube · ${data.subscriberFormatted} subscriber`;
  }

  const igViewsEl = document.getElementById('stat-ig-views');
  if (igViewsEl) {
    igViewsEl.textContent = SOCIAL_PLATFORM_STATS.igViewsFormatted;
  }

  const igSubsEl = document.getElementById('stat-ig-subs');
  if (igSubsEl) {
    igSubsEl.textContent = `Instagram · ${SOCIAL_PLATFORM_STATS.igFollowersFormatted}`;
  }

  const fbViewsEl = document.getElementById('stat-fb-views');
  if (fbViewsEl) {
    fbViewsEl.textContent = SOCIAL_PLATFORM_STATS.fbViewsFormatted;
  }

  const fbSubsEl = document.getElementById('stat-fb-subs');
  if (fbSubsEl) {
    fbSubsEl.textContent = `Facebook · ${SOCIAL_PLATFORM_STATS.fbFollowersFormatted}`;
  }

  const footnoteEl = document.getElementById('stat-footnote');
  if (footnoteEl) {
    footnoteEl.textContent = `Data ${data.episodeCount} episode terbaru per ${data.updatedAt}.`;
  }

  document.querySelectorAll<HTMLAnchorElement>('[data-channel-link]').forEach((anchor) => {
    anchor.href = data.channelUrl;
  });
}

function setupStatsCountUp(): void {
  const strip = document.querySelector<HTMLElement>('.stats-strip');
  if (!strip) {
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries[0]?.isIntersecting || statsAnimated || isMotionReduced()) {
        return;
      }
      statsAnimated = true;
      observer.disconnect();

      const totalEl = document.getElementById('stat-total-views');
      const ytEl = document.getElementById('stat-yt-views');
      const igEl = document.getElementById('stat-ig-views');
      const fbEl = document.getElementById('stat-fb-views');

      const totalTarget = getCombinedTotalViews(currentFeed);
      const ytTarget = currentFeed.seriesViewsCount;
      const igTarget = SOCIAL_PLATFORM_STATS.igViews;
      const fbTarget = SOCIAL_PLATFORM_STATS.fbViews;

      const start = performance.now();
      const duration = 760;

      const tick = (now: number): void => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        if (totalEl) {
          totalEl.textContent =
            t < 1 ? formatCompactId(totalTarget * eased, true) : formatCompactId(totalTarget, true);
        }
        if (ytEl) {
          ytEl.textContent =
            t < 1 ? formatCompactId(ytTarget * eased, true) : currentFeed.seriesViewsFormatted;
        }
        if (igEl) {
          igEl.textContent =
            t < 1 ? formatCompactId(igTarget * eased, false) : SOCIAL_PLATFORM_STATS.igViewsFormatted;
        }
        if (fbEl) {
          fbEl.textContent =
            t < 1 ? formatCompactId(fbTarget * eased, false) : SOCIAL_PLATFORM_STATS.fbViewsFormatted;
        }
        if (t < 1) {
          window.requestAnimationFrame(tick);
        }
      };
      window.requestAnimationFrame(tick);
    },
    { threshold: 0.25 },
  );
  observer.observe(strip);
}

function renderOfficialAccounts(): void {
  const list = document.getElementById('official-accounts-list');
  if (!list) {
    return;
  }

  list.innerHTML = OFFICIAL_ACCOUNTS.map(
    (acc) => `
      <div class="account-row">
        <span class="account-platform">
          ${platformIconSvg(acc.platform)}
          <span>${escapeHtml(acc.platform)}</span>
        </span>
        <div class="account-identity">
          <span class="account-handle">${escapeHtml(acc.handle)}</span>
          <span class="account-note">${escapeHtml(acc.note)}</span>
        </div>
        <div class="account-actions">
          <button
            type="button"
            class="account-copy-btn"
            data-copy-handle="${escapeHtml(acc.handle)}"
            data-copy-platform="${escapeHtml(acc.platform)}"
          >
            Salin
          </button>
          <a
            href="${escapeHtml(acc.url)}"
            target="_blank"
            rel="noopener noreferrer"
            class="account-visit"
          >
            Buka ↗
          </a>
        </div>
      </div>
    `,
  ).join('');
}

function renderFaq(): void {
  const list = document.getElementById('faq-list');
  if (!list) {
    return;
  }

  list.innerHTML = FAQ_ITEMS.map(
    (item, idx) => `
      <details class="faq-item"${idx === 0 ? ' open' : ''}>
        <summary class="faq-question">
          <span>${escapeHtml(item.question)}</span>
          <span class="faq-plus" aria-hidden="true">+</span>
        </summary>
        <div class="faq-answer">
          <p>${escapeHtml(item.answer)}</p>
        </div>
      </details>
    `,
  ).join('');
}

function renderFooterLinks(): void {
  const nav = document.getElementById('footer-links');
  if (!nav) {
    return;
  }

  const accountLinks = OFFICIAL_ACCOUNTS.map(
    (acc) =>
      `<a href="${escapeHtml(acc.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(acc.platform)}</a>`,
  );
  accountLinks.push(`<a href="#kreator">Diky Muhamad Fauzan</a>`);

  nav.innerHTML = accountLinks.join('<span class="footer-dot" aria-hidden="true">·</span>');
}

function setupPortraitStudio(): void {
  const canvas = document.getElementById('hacker-portrait-canvas') as HTMLCanvasElement | null;
  const btnCode = document.getElementById('portrait-mode-code');
  const btnScan = document.getElementById('portrait-mode-scan');
  const btnScramble = document.getElementById('portrait-scramble-btn');
  const hintEl = document.getElementById('portrait-hint');

  if (!canvas) {
    return;
  }

  const syncModeButtons = (mode: PortraitMode): void => {
    if (btnCode) {
      const isCode = mode === 'code';
      btnCode.classList.toggle('is-active', isCode);
      btnCode.setAttribute('aria-pressed', isCode ? 'true' : 'false');
    }
    if (btnScan) {
      const isPhoto = mode === 'photo';
      btnScan.classList.toggle('is-active', isPhoto);
      btnScan.setAttribute('aria-pressed', isPhoto ? 'true' : 'false');
      btnScan.textContent = isPhoto ? 'Foto Asli' : 'Scan Foto';
    }
    if (hintEl) {
      hintEl.hidden = mode === 'photo';
    }
  };

  portraitController = initHackerPortrait({
    canvas,
    imageSrc: './media/diky-cutout.png',
    onModeChange: syncModeButtons,
  });

  btnCode?.addEventListener('click', () => {
    portraitController?.setMode('code');
  });

  btnScan?.addEventListener('click', () => {
    portraitController?.toggleScan();
  });

  btnScramble?.addEventListener('click', () => {
    portraitController?.scramble();
  });
}

function setupMobileMenu(): void {
  const btn = document.getElementById('mobile-menu-btn');
  const label = document.getElementById('mobile-menu-label');
  const drawer = document.getElementById('mobile-drawer');
  const header = document.getElementById('site-header');
  if (!btn || !drawer) {
    return;
  }

  const setOpen = (open: boolean): void => {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
    if (label) {
      label.textContent = open ? 'Tutup' : 'Menu';
    }
    drawer.hidden = !open;
    if (open && header) {
      header.classList.remove('is-hidden');
    }
  };

  btn.addEventListener('click', () => {
    setOpen(drawer.hidden);
  });

  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      setOpen(false);
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !drawer.hidden) {
      setOpen(false);
      btn.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 780 && !drawer.hidden) {
      setOpen(false);
    }
  });
}

function setupScrollChrome(): void {
  const header = document.getElementById('site-header');
  const drawer = document.getElementById('mobile-drawer');
  const progressBar = document.getElementById('scroll-progress');
  const navEl = document.getElementById('site-nav');
  const navSlider = document.getElementById('nav-slider');
  const heroDeckShell = document.getElementById('hero-deck-shell');
  const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-nav-link]'));
  const sectionIds = navLinks
    .map((el) => el.dataset.navLink || '')
    .filter((id): id is string => Boolean(id));

  let lastScrollY = window.scrollY;

  const moveNavSlider = (activeLink: HTMLAnchorElement | null): void => {
    if (!navSlider || !navEl) {
      return;
    }
    if (!activeLink || window.innerWidth <= 780) {
      navSlider.classList.remove('is-ready');
      return;
    }
    const navRect = navEl.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    navSlider.style.width = `${linkRect.width}px`;
    navSlider.style.transform = `translateX(${linkRect.left - navRect.left}px)`;
    navSlider.classList.add('is-ready');
  };

  const updateScroll = (): void => {
    const currentY = window.scrollY;
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const pct = Math.max(0, Math.min(100, (currentY / maxScroll) * 100));

    if (progressBar) {
      progressBar.style.width = `${pct.toFixed(1)}%`;
    }

    if (header) {
      const drawerOpen = drawer && !drawer.hidden;
      const delta = currentY - lastScrollY;
      if (currentY < 110 || drawerOpen) {
        header.classList.remove('is-hidden');
      } else if (delta > 8) {
        header.classList.add('is-hidden');
      } else if (delta < -6) {
        header.classList.remove('is-hidden');
      }
    }
    lastScrollY = currentY;

    if (heroDeckShell && !isMotionReduced() && !activeFrameKey?.startsWith('hero-')) {
      const progress = Math.max(0, Math.min(1, currentY / 520));
      const scale = 1 - progress * 0.06;
      const shiftY = progress * 16;
      heroDeckShell.style.setProperty('--hero-scale', scale.toFixed(4));
      heroDeckShell.style.setProperty('--hero-shift', `${shiftY.toFixed(1)}px`);
    } else if (heroDeckShell) {
      heroDeckShell.style.setProperty('--hero-scale', '1');
      heroDeckShell.style.setProperty('--hero-shift', '0px');
    }

    let currentId = '';
    const offset = currentY + 190;
    for (const id of sectionIds) {
      const section = document.getElementById(id);
      if (section && section.offsetTop <= offset) {
        currentId = id;
      }
    }
    let activeLink: HTMLAnchorElement | null = null;
    for (const link of navLinks) {
      const match = link.dataset.navLink === currentId;
      link.classList.toggle('is-current', match);
      if (match) {
        activeLink = link;
      }
    }
    moveNavSlider(activeLink);
  };

  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('resize', updateScroll, { passive: true });
  updateScroll();
}

function setupRevealObserver(): void {
  if (isMotionReduced() || typeof IntersectionObserver === 'undefined') {
    return;
  }
  document.documentElement.classList.add('js-reveal');
  const nodes = document.querySelectorAll<HTMLElement>('.reveal-up');
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.1 },
  );
  nodes.forEach((node) => observer.observe(node));
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

function showToast(message: string): void {
  const toast = document.getElementById('copy-toast');
  if (!toast) {
    return;
  }

  toast.textContent = message;
  toast.hidden = false;

  if (toastTimeoutId !== null) {
    window.clearTimeout(toastTimeoutId);
  }
  toastTimeoutId = window.setTimeout(() => {
    toast.hidden = true;
    toastTimeoutId = null;
  }, 2400);
}

function stepHeroWord(): void {
  if (isMotionReduced() || HERO_CYCLING_WORDS.length <= 1) {
    return;
  }

  const wordEl = document.getElementById('hero-cycling-word');
  if (!wordEl) {
    return;
  }

  wordIndex = (wordIndex + 1) % HERO_CYCLING_WORDS.length;
  const nextWord = HERO_CYCLING_WORDS[wordIndex];

  wordEl.classList.add('is-out');
  wordSwapTimeoutId = window.setTimeout(() => {
    wordEl.textContent = nextWord;
    wordEl.classList.remove('is-out');
    wordEl.classList.add('is-in');
    void wordEl.offsetWidth;
    wordEl.classList.remove('is-in');
    wordSwapTimeoutId = null;
  }, 210);
}

function startWordCycling(): void {
  stopWordCycling();
  if (isMotionReduced()) {
    return;
  }
  wordIntervalId = window.setInterval(stepHeroWord, 2500);
}

function stopWordCycling(): void {
  if (wordIntervalId !== null) {
    window.clearInterval(wordIntervalId);
    wordIntervalId = null;
  }
  if (wordSwapTimeoutId !== null) {
    window.clearTimeout(wordSwapTimeoutId);
    wordSwapTimeoutId = null;
  }
  const wordEl = document.getElementById('hero-cycling-word');
  if (wordEl) {
    wordEl.classList.remove('is-out', 'is-in');
    wordEl.textContent = HERO_CYCLING_WORDS[wordIndex] || 'pertanian.';
  }
}

function setupMotionToggle(): void {
  const btn = document.getElementById('motion-toggle');
  const label = document.getElementById('motion-toggle-text');
  if (!btn || !label) {
    return;
  }

  const applyState = (reduced: boolean): void => {
    document.body.classList.toggle('reduce-motion', reduced);
    btn.setAttribute('aria-pressed', reduced ? 'true' : 'false');
    label.textContent = reduced ? 'Gerak: Mati' : 'Gerak: Aktif';
    portraitController?.setReducedMotion(reduced);
    if (reduced) {
      stopWordCycling();
    } else {
      startWordCycling();
    }
  };

  btn.addEventListener('click', () => {
    applyState(!isMotionReduced());
  });
}

function bindDelegatedEvents(): void {
  document.addEventListener('click', async (event) => {
    const target = event.target as HTMLElement | null;
    if (!target) {
      return;
    }

    const posterBtn = target.closest<HTMLButtonElement>('.video-poster-btn');
    if (posterBtn) {
      const frame = posterBtn.closest<HTMLElement>('.video-frame');
      if (frame) {
        openVideoInFrame(frame);
      }
      return;
    }

    const deckTab = target.closest<HTMLButtonElement>('[data-deck-index]');
    if (deckTab) {
      const nextIdx = Number(deckTab.dataset.deckIndex || '0');
      if (!Number.isNaN(nextIdx) && nextIdx !== activeDeckIndex) {
        activeDeckIndex = nextIdx;
        renderHeroDeck(currentFeed);
      }
      return;
    }

    const filterBtn = target.closest<HTMLButtonElement>('[data-filter-category]');
    if (filterBtn) {
      const nextCat = filterBtn.dataset.filterCategory;
      if (nextCat && nextCat !== activeCategory) {
        activeCategory = nextCat;
        renderCategoryFilters(currentFeed);
        renderEpisodeGrid(currentFeed);
      }
      return;
    }

    const copyBtn = target.closest<HTMLButtonElement>('[data-copy-handle]');
    if (copyBtn) {
      const handle = copyBtn.dataset.copyHandle || '';
      const platform = copyBtn.dataset.copyPlatform || 'akun';
      if (!handle) {
        return;
      }
      const copied = await copyTextToClipboard(handle);
      if (copied) {
        copyBtn.textContent = 'Tersalin';
        copyBtn.classList.add('is-copied');
        showToast(`${platform} (${handle}) disalin.`);
        window.setTimeout(() => {
          copyBtn.textContent = 'Salin';
          copyBtn.classList.remove('is-copied');
        }, 1800);
      } else {
        showToast(`${platform}: ${handle}`);
      }
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && activeFrameKey) {
      closeActivePlayer(true);
    }
  });

  const deckNextBtn = document.getElementById('deck-next-btn');
  deckNextBtn?.addEventListener('click', () => {
    const count = Math.min(4, currentFeed.episodes.length);
    if (count <= 1) {
      return;
    }
    activeDeckIndex = (activeDeckIndex + 1) % count;
    renderHeroDeck(currentFeed);
  });

  const heroWatchBtn = document.getElementById('hero-watch-btn');
  heroWatchBtn?.addEventListener('click', () => {
    const heroFrame = document.querySelector<HTMLElement>('#hero-deck-stage .video-frame');
    if (heroFrame) {
      openVideoInFrame(heroFrame);
      heroFrame.scrollIntoView({
        behavior: isMotionReduced() ? 'auto' : 'smooth',
        block: 'center',
      });
    }
  });
}

function episodesSignature(data: YoutubeFeedData): string {
  return data.episodes
    .map((ep) => `${ep.id}:${ep.viewsFormatted}:${ep.title}:${ep.localVideo || ''}`)
    .join('|');
}

async function init(): Promise<void> {
  runFastPreloader();
  updateStatsAndChannelLinks(currentFeed);
  renderHeroDeck(currentFeed);
  renderCategoryFilters(currentFeed);
  renderEpisodeGrid(currentFeed);
  renderOfficialAccounts();
  renderFaq();
  renderFooterLinks();
  setupMobileMenu();
  setupPortraitStudio();
  setupScrollChrome();
  setupRevealObserver();
  setupStatsCountUp();
  setupMotionToggle();
  bindDelegatedEvents();
  startWordCycling();

  const liveData = await loadYoutubeData();
  const changed = episodesSignature(liveData) !== episodesSignature(currentFeed);
  currentFeed = liveData;
  updateStatsAndChannelLinks(currentFeed);

  if (changed && !activeFrameKey) {
    renderHeroDeck(currentFeed);
    renderCategoryFilters(currentFeed);
    renderEpisodeGrid(currentFeed);
  }
}

void init();
