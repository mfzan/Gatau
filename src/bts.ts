import { WORKFLOW_STEPS } from './data/site';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderSceneVisual(index: number): string {
  if (index === 0) {
    return `
      <div class="bts-scene bts-scene-research">
        <div class="bts-doc-card">
          <div class="bts-doc-bar">
            <span class="bts-doc-chip">RISET LAPANGAN</span>
            <span class="bts-doc-meta">CATATAN #01</span>
          </div>
          <p class="bts-doc-q">"Ngupas nanas, kok minta dibayar pakai kepalanya?"</p>
          <div class="bts-doc-lines">
            <div class="bts-highlight-line">
              <span class="bts-hl-sweep"></span>
              <span>Fakta: mahkota nanas bisa ditanam ulang jadi bibit baru.</span>
            </div>
            <div class="bts-plain-line">Pola: nilai sisa panen lebih tinggi dari upah harian.</div>
            <div class="bts-plain-line">Format: cerita fiksi singkat 9:16, ending tetap masuk akal.</div>
          </div>
        </div>
      </div>
    `;
  }

  if (index === 1) {
    return `
      <div class="bts-scene bts-scene-brief">
        <div class="bts-folder-stack">
          <div class="bts-md-file is-focus">
            <span class="bts-md-badge">.MD</span>
            <div>
              <strong>aturan.md</strong>
              <span>Batas gaya bahasa, dilarang mengarang fakta</span>
            </div>
            <span class="bts-md-status">AKTIF</span>
          </div>
          <div class="bts-md-file">
            <span class="bts-md-badge">.MD</span>
            <div>
              <strong>cerita.md</strong>
              <span>Hook 3 detik awal -> twist -> penjelasan singkat</span>
            </div>
            <span class="bts-md-status">SIAP</span>
          </div>
          <div class="bts-md-file">
            <span class="bts-md-badge">.MD</span>
            <div>
              <strong>kamera.md</strong>
              <span>Framing 1080x1920, pacing potong cepat</span>
            </div>
            <span class="bts-md-status">SIAP</span>
          </div>
          <div class="bts-scan-bar" aria-hidden="true"></div>
        </div>
      </div>
    `;
  }

  if (index === 2) {
    return `
      <div class="bts-scene bts-scene-timeline">
        <div class="bts-viewport-bar">
          <span class="bts-rec-pill"><span class="bts-rec-dot"></span>REC · 60 FPS</span>
          <span class="bts-vp-meta">REMOTION + THREE.JS · 1080×1920</span>
        </div>
        <div class="bts-viewport-box">
          <div class="bts-bracket bts-b-tl"></div>
          <div class="bts-bracket bts-b-tr"></div>
          <div class="bts-bracket bts-b-bl"></div>
          <div class="bts-bracket bts-b-br"></div>
          <div class="bts-scene-code">
            <code>&lt;ThreeCanvas&gt;</code>
            <code>  &lt;Kamera shot="close-up" /&gt;</code>
            <code>  &lt;Karakter ekspresi="heran" /&gt;</code>
            <code>&lt;/ThreeCanvas&gt;</code>
          </div>
        </div>
        <div class="bts-timeline">
          <div class="bts-playhead" aria-hidden="true"></div>
          <div class="bts-track">
            <span class="bts-track-name">3D</span>
            <span class="bts-clip bts-clip-green" style="left:4%;width:44%">SceneKebun</span>
            <span class="bts-clip bts-clip-green" style="left:52%;width:42%">CloseUp</span>
          </div>
          <div class="bts-track">
            <span class="bts-track-name">CAM</span>
            <span class="bts-clip bts-clip-yellow" style="left:10%;width:32%">ZoomIn</span>
            <span class="bts-clip bts-clip-yellow" style="left:48%;width:38%">PanLeft</span>
          </div>
          <div class="bts-track">
            <span class="bts-track-name">VO</span>
            <span class="bts-clip bts-clip-soft" style="left:2%;width:90%">Narasi + SFX</span>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="bts-scene bts-scene-release">
      <div class="bts-phone-mock">
        <div class="bts-phone-notch" aria-hidden="true"></div>
        <div class="bts-phone-screen">
          <img src="./media/ep001.jpg" alt="Pratinjau Shorts mfzanID" class="bts-phone-thumb" />
          <div class="bts-phone-overlay">
            <span class="bts-phone-tag">@mfzanID</span>
            <strong>EP 01 · 3,6 Jt+</strong>
          </div>
        </div>
      </div>
      <div class="bts-release-badges">
        <span class="bts-rel-pill">YouTube Shorts</span>
        <span class="bts-rel-pill">Instagram Reels</span>
        <span class="bts-rel-pill">TikTok</span>
        <span class="bts-rel-pill">Facebook</span>
      </div>
    </div>
  `;
}

export function initBtsScrollytelling(): void {
  const stageEl = document.getElementById('bts-visual-stage');
  const progressFill = document.getElementById('bts-progress-fill');
  const stepCounter = document.getElementById('bts-step-counter');
  const mobileTabs = document.getElementById('bts-mobile-tabs');
  const stepsList = document.getElementById('bts-steps-list');

  if (!stageEl || !stepsList) {
    return;
  }

  let activeIndex = 0;
  let manualLockUntil = 0;

  stepsList.innerHTML = WORKFLOW_STEPS.map(
    (step, idx) => `
      <article
        class="bts-step-card${idx === 0 ? ' is-active' : ''}"
        data-bts-step="${idx}"
        tabindex="0"
      >
        <div class="bts-step-head">
          <span class="bts-step-num">${escapeHtml(step.code)}</span>
          <span class="bts-step-label">${escapeHtml(step.label)}</span>
        </div>
        <h3 class="bts-step-title">${escapeHtml(step.title)}</h3>
        <p class="bts-step-summary">${escapeHtml(step.summary)}</p>
        <div class="bts-step-file">
          <span class="bts-step-file-dot" aria-hidden="true"></span>
          <span>${escapeHtml(step.previewTitle)}</span>
        </div>
      </article>
    `,
  ).join('');

  if (mobileTabs) {
    mobileTabs.innerHTML = WORKFLOW_STEPS.map(
      (step, idx) => `
        <button
          type="button"
          class="bts-mob-tab${idx === 0 ? ' is-active' : ''}"
          data-bts-pick="${idx}"
          aria-pressed="${idx === 0 ? 'true' : 'false'}"
        >
          <span>${escapeHtml(step.code)}</span>
          <span>${escapeHtml(step.label)}</span>
        </button>
      `,
    ).join('');
  }

  const applyActiveStep = (nextIdx: number): void => {
    const safeIdx = Math.max(0, Math.min(WORKFLOW_STEPS.length - 1, nextIdx));
    activeIndex = safeIdx;

    stageEl.innerHTML = renderSceneVisual(safeIdx);

    if (progressFill) {
      const pct = ((safeIdx + 1) / WORKFLOW_STEPS.length) * 100;
      progressFill.style.width = `${pct}%`;
    }

    if (stepCounter) {
      stepCounter.textContent = `${WORKFLOW_STEPS[safeIdx].code} / 0${WORKFLOW_STEPS.length}`;
    }

    stepsList.querySelectorAll<HTMLElement>('[data-bts-step]').forEach((card, idx) => {
      card.classList.toggle('is-active', idx === safeIdx);
    });

    mobileTabs?.querySelectorAll<HTMLButtonElement>('[data-bts-pick]').forEach((btn, idx) => {
      const active = idx === safeIdx;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  };

  applyActiveStep(0);

  // Click / keyboard selection
  stepsList.addEventListener('click', (event) => {
    const card = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-bts-step]');
    if (!card) {
      return;
    }
    const idx = Number(card.dataset.btsStep || '0');
    if (!Number.isNaN(idx)) {
      manualLockUntil = Date.now() + 900;
      applyActiveStep(idx);
    }
  });

  stepsList.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }
    const card = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-bts-step]');
    if (!card) {
      return;
    }
    event.preventDefault();
    const idx = Number(card.dataset.btsStep || '0');
    if (!Number.isNaN(idx)) {
      manualLockUntil = Date.now() + 900;
      applyActiveStep(idx);
    }
  });

  mobileTabs?.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-bts-pick]');
    if (!btn) {
      return;
    }
    const idx = Number(btn.dataset.btsPick || '0');
    if (!Number.isNaN(idx)) {
      manualLockUntil = Date.now() + 900;
      applyActiveStep(idx);
    }
  });

  // Scroll-driven step switching on desktop (on mobile users tap the crisp 4 tabs or cards)
  const stepCards = Array.from(stepsList.querySelectorAll<HTMLElement>('[data-bts-step]'));
  const observer = new IntersectionObserver(
    (entries) => {
      if (Date.now() < manualLockUntil || window.innerWidth <= 980) {
        return;
      }
      let bestIdx = activeIndex;
      let bestRatio = 0;
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio > bestRatio) {
          const idx = Number((entry.target as HTMLElement).dataset.btsStep || '0');
          if (!Number.isNaN(idx)) {
            bestRatio = entry.intersectionRatio;
            bestIdx = idx;
          }
        }
      }
      if (bestRatio > 0 && bestIdx !== activeIndex) {
        applyActiveStep(bestIdx);
      }
    },
    {
      rootMargin: '-28% 0px -38% 0px',
      threshold: [0.25, 0.5, 0.75],
    },
  );

  stepCards.forEach((card) => observer.observe(card));
}
