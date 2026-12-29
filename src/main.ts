import './style.css';
import {
  FALLBACK_YOUTUBE_DATA,
  FAQ_ITEMS,
  HERO_CYCLING_WORDS,
  OFFICIAL_ACCOUNTS,
  loadYoutubeData,
  type EpisodeItem,
  type YoutubeFeedData,
} from './data/site';

let currentFeed: YoutubeFeedData = FALLBACK_YOUTUBE_DATA;
let activeCategory = 'Semua';
let activeFrameKey: string | null = null;

let wordIndex = 0;
let wordIntervalId: number | null = null;
let wordSwapTimeoutId: number | null = null;
let toastTimeoutId: number | null = null;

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
    embedLayer.remove();
  }

  const posterBtn = frame.querySelector<HTMLButtonElement>('.video-poster-btn');
  if (posterBtn) {
    posterBtn.hidden = false;
    if (restoreFocus) {
      posterBtn.focus();
    }
  }

  const parentCard = frame.closest<HTMLElement>('.showcase-card, .episode-card');
  if (parentCard) {
    parentCard.classList.remove('is-playing');
  }

  const heroGrid = document.getElementById('hero-showcase-grid');
  if (heroGrid && !heroGrid.querySelector('.showcase-card.is-playing')) {
    heroGrid.classList.remove('has-playing');
  }
}

function openVideoInFrame(frame: HTMLElement): void {
  const frameKey = frame.dataset.frameKey;
  const videoId = frame.dataset.videoId;
  const videoTitle = frame.dataset.videoTitle || 'Video pendek mfzanID';
  if (!frameKey || !videoId) {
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

  const parentCard = frame.closest<HTMLElement>('.showcase-card, .episode-card');
  if (parentCard) {
    parentCard.classList.add('is-playing');
  }

  const heroGrid = frame.closest<HTMLElement>('#hero-showcase-grid');
  if (heroGrid) {
    heroGrid.classList.add('has-playing');
  }

  const layer = document.createElement('div');
  layer.className = 'video-embed-layer';

  const iframe = document.createElement('iframe');
  iframe.className = 'video-iframe';
  iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&playsinline=1&rel=0`;
  iframe.title = videoTitle;
  iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.allowFullscreen = true;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'video-close-btn';
  closeBtn.setAttribute('aria-label', `Tutup video ${videoTitle}`);
  closeBtn.textContent = '× Tutup';
  closeBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    closeActivePlayer(true);
  });

  layer.appendChild(iframe);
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
    playButtonVariant === 'yellow' ? 'play-circle play-circle-yellow' : 'play-circle play-circle-paper';

  return `
    <div
      class="video-frame"
      data-frame-key="${escapeHtml(frameKey)}"
      data-video-id="${escapeHtml(ep.id)}"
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

function renderHeroShowcase(data: YoutubeFeedData): void {
  const container = document.getElementById('hero-showcase-grid');
  if (!container) {
    return;
  }

  const featured = data.episodes.slice(0, 2);
  container.innerHTML = featured
    .map((ep, idx) => {
      const tiltClass = idx % 2 === 0 ? 'tilt-left' : 'tilt-right';
      return `
        <article class="showcase-card ${tiltClass}">
          ${renderVideoFrame(ep, 'hero', 'yellow')}
          <div class="showcase-caption">
            <span class="episode-badge">${escapeHtml(ep.code)}</span>
            <span class="showcase-hook">${escapeHtml(ep.hook || ep.title)}</span>
          </div>
        </article>
      `;
    })
    .join('');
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
          <span>${escapeHtml(cat.label)}</span>
          <span class="filter-count">${cat.count}</span>
        </button>
      `;
    })
    .join('');
}

function renderUpcomingSlot(channelUrl: string): string {
  return `
    <aside class="upcoming-card" aria-label="Info episode berikutnya">
      <div class="upcoming-top">
        <span class="upcoming-icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 21V11"/>
            <path d="M12 11C12 7 8.5 4.5 4.5 5c0 4 2.5 7 7.5 6z"/>
            <path d="M12 13c0-3.5 3-6 7-5.5 0 3.5-2.5 6.5-7 5.5z"/>
          </svg>
        </span>
        <span class="upcoming-tag">Episode berikutnya</span>
        <h3 class="upcoming-title">Cerita baru menyusul otomatis.</h3>
        <p class="upcoming-desc">
          Begitu video pendek baru rilis di YouTube @mfzanID, halaman ini ikut memperbarui daftar
          episode beserta jumlah tayangannya tanpa perlu nunggu lama.
        </p>
      </div>
      <a
        href="${escapeHtml(channelUrl)}"
        target="_blank"
        rel="noopener noreferrer"
        class="upcoming-link"
      >
        <span>Pantau YouTube @mfzanID</span>
        <span aria-hidden="true">↗</span>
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
              <span class="episode-meta-left">
                <span class="episode-badge">${escapeHtml(ep.code)}</span>
                <span class="episode-cat">${escapeHtml(ep.category)}</span>
              </span>
              <span class="episode-views">${escapeHtml(ep.viewsFormatted)}</span>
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

function updateStatsAndChannelLinks(data: YoutubeFeedData): void {
  const viewsEl = document.getElementById('stat-series-views');
  if (viewsEl) {
    viewsEl.textContent = data.seriesViewsFormatted;
  }

  const subsEl = document.getElementById('stat-subscribers');
  if (subsEl) {
    subsEl.textContent = data.subscriberFormatted;
  }

  const footnoteEl = document.getElementById('stat-footnote');
  if (footnoteEl) {
    footnoteEl.textContent = `Data YouTube ${data.channelHandle}, tercatat hingga ${data.updatedAt}.`;
  }

  document.querySelectorAll<HTMLAnchorElement>('[data-channel-link]').forEach((anchor) => {
    anchor.href = data.channelUrl;
  });
}

function renderOfficialAccounts(): void {
  const grid = document.getElementById('official-accounts-grid');
  if (!grid) {
    return;
  }

  grid.innerHTML = OFFICIAL_ACCOUNTS.map(
    (acc) => `
      <article class="account-card">
        <div class="account-top">
          <div class="account-platform-row">
            <span class="account-icon">${platformIconSvg(acc.platform)}</span>
            <span class="account-platform">${escapeHtml(acc.platform)}</span>
          </div>
          <div class="account-handle">${escapeHtml(acc.handle)}</div>
          <p class="account-note">${escapeHtml(acc.note)}</p>
        </div>
        <div class="account-actions">
          <a
            href="${escapeHtml(acc.url)}"
            target="_blank"
            rel="noopener noreferrer"
            class="account-visit"
          >
            Buka akun ↗
          </a>
          <button
            type="button"
            class="account-copy-btn"
            data-copy-handle="${escapeHtml(acc.handle)}"
            data-copy-platform="${escapeHtml(acc.platform)}"
          >
            Salin
          </button>
        </div>
      </article>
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
          <span class="faq-plus" aria-hidden="true"><span class="faq-plus-glyph">+</span></span>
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

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below if clipboard API is restricted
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
  }, 200);
}

function startWordCycling(): void {
  stopWordCycling();
  if (isMotionReduced()) {
    return;
  }
  wordIntervalId = window.setInterval(stepHeroWord, 2600);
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
        showToast(`Handle ${platform} (${handle}) berhasil disalin.`);
        window.setTimeout(() => {
          copyBtn.textContent = 'Salin';
          copyBtn.classList.remove('is-copied');
        }, 1800);
      } else {
        showToast(`Handle ${platform}: ${handle}`);
      }
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && activeFrameKey) {
      closeActivePlayer(true);
    }
  });

  const heroWatchBtn = document.getElementById('hero-watch-btn');
  if (heroWatchBtn) {
    heroWatchBtn.addEventListener('click', () => {
      if (activeCategory !== 'Semua') {
        activeCategory = 'Semua';
        renderCategoryFilters(currentFeed);
        renderEpisodeGrid(currentFeed);
      }

      const firstEp = currentFeed.episodes[0];
      const targetFrame = firstEp
        ? document.querySelector<HTMLElement>(
            `[data-frame-key="${CSS.escape(`grid-${firstEp.id}`)}"]`,
          )
        : null;

      if (targetFrame) {
        openVideoInFrame(targetFrame);
        const scrollTarget = targetFrame.closest<HTMLElement>('.episode-card') ?? targetFrame;
        scrollTarget.scrollIntoView({
          behavior: isMotionReduced() ? 'auto' : 'smooth',
          block: 'center',
        });
        return;
      }

      const ceritaSection = document.getElementById('cerita');
      if (ceritaSection) {
        ceritaSection.scrollIntoView({
          behavior: isMotionReduced() ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    });
  }
}

function episodesSignature(data: YoutubeFeedData): string {
  return data.episodes.map((ep) => `${ep.id}:${ep.viewsFormatted}:${ep.title}`).join('|');
}

async function init(): Promise<void> {
  updateStatsAndChannelLinks(currentFeed);
  renderHeroShowcase(currentFeed);
  renderCategoryFilters(currentFeed);
  renderEpisodeGrid(currentFeed);
  renderOfficialAccounts();
  renderFaq();
  renderFooterLinks();
  setupMotionToggle();
  bindDelegatedEvents();
  startWordCycling();

  const liveData = await loadYoutubeData();
  const changed = episodesSignature(liveData) !== episodesSignature(currentFeed);
  currentFeed = liveData;
  updateStatsAndChannelLinks(currentFeed);

  if (changed && !activeFrameKey) {
    renderHeroShowcase(currentFeed);
    renderCategoryFilters(currentFeed);
    renderEpisodeGrid(currentFeed);
  }
}

void init();
