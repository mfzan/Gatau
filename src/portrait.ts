export type PortraitMode = 'code' | 'photo';

interface GlyphParticle {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseChar: string;
  char: string;
  color: string;
  bright: number;
  isAccent: boolean;
  phase: number;
}

interface RainDrop {
  x: number;
  y: number;
  speed: number;
  len: number;
  chars: string[];
}

export interface PortraitController {
  setMode: (mode: PortraitMode) => void;
  toggleScan: () => PortraitMode;
  scramble: () => void;
  setReducedMotion: (reduced: boolean) => void;
  getParticleCount: () => number;
  destroy: () => void;
}

const CODE_CHARS = '01{}[]/<>+=:;MFZAN#@%*';
const HIGH_CHARS = ['#', '%', '@', 'M', 'Z', '0', '1'];
const MID_CHARS = ['{', '}', '/', '<', '>', 'F', 'N', '+'];
const LOW_CHARS = [':', '.', '-', ';', '=', '*'];

function pickCharForLum(lum: number, seed: number): string {
  if (lum > 0.68) {
    return HIGH_CHARS[seed % HIGH_CHARS.length];
  }
  if (lum > 0.36) {
    return MID_CHARS[seed % MID_CHARS.length];
  }
  return LOW_CHARS[seed % LOW_CHARS.length];
}

function pickColorForLum(lum: number, seed: number): { color: string; isAccent: boolean } {
  if (lum > 0.84) {
    return seed % 5 === 0
      ? { color: '#F2C230', isAccent: true }
      : { color: '#F3F7F4', isAccent: false };
  }
  if (lum > 0.64) {
    return { color: '#B7E4C7', isAccent: false };
  }
  if (lum > 0.44) {
    return { color: '#52B788', isAccent: false };
  }
  if (lum > 0.24) {
    return { color: '#2D6A4F', isAccent: false };
  }
  return { color: '#1F4B38', isAccent: false };
}

export function initHackerPortrait(options: {
  canvas: HTMLCanvasElement;
  imageSrc: string;
  onReady?: (particleCount: number) => void;
  onModeChange?: (mode: PortraitMode) => void;
}): PortraitController {
  const { canvas, imageSrc, onReady, onModeChange } = options;
  const ctx = canvas.getContext('2d');

  let particles: GlyphParticle[] = [];
  let rainDrops: RainDrop[] = [];
  let img: HTMLImageElement | null = null;
  let imgReady = false;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let fontSize = 8;

  let drawRect = { x: 0, y: 0, w: 0, h: 0 };

  let mode: PortraitMode = 'code';
  let scanProgress = 0;
  let targetScan = 0;
  let reducedMotion = document.body.classList.contains('reduce-motion');
  let isVisible = true;
  let hasIntroAssembled = false;
  let rafId: number | null = null;
  let frameTick = 0;

  const pointer = {
    x: -9999,
    y: -9999,
    active: false,
  };

  function setupRain(): void {
    const colWidth = 18;
    const count = Math.max(12, Math.floor(width / colWidth));
    rainDrops = Array.from({ length: count }, (_, idx) => {
      const len = 5 + (idx % 7);
      return {
        x: idx * colWidth + 6,
        y: Math.random() * height,
        speed: 0.45 + (idx % 5) * 0.18,
        len,
        chars: Array.from(
          { length: len },
          (__, cIdx) => CODE_CHARS[(idx * 7 + cIdx * 3) % CODE_CHARS.length],
        ),
      };
    });
  }

  function buildParticles(scatter: boolean): void {
    if (!img || !imgReady || width <= 0 || height <= 0) {
      return;
    }

    const padX = Math.max(14, Math.floor(width * 0.08));
    const padTop = Math.max(16, Math.floor(height * 0.06));
    const availW = width - padX * 2;
    const availH = height - padTop;

    const imgRatio = img.naturalWidth / img.naturalHeight;
    let drawH = availH;
    let drawW = drawH * imgRatio;
    if (drawW > availW) {
      drawW = availW;
      drawH = drawW / imgRatio;
    }

    const offsetX = (width - drawW) / 2;
    const offsetY = height - drawH;
    drawRect = { x: offsetX, y: offsetY, w: drawW, h: drawH };

    const cols = width < 380 ? 44 : 58;
    const cellW = drawW / cols;
    const cellH = cellW * 1.18;
    const rows = Math.max(24, Math.floor(drawH / cellH));
    fontSize = Math.max(7, Math.min(11, Math.round(cellW * 1.38)));

    const offscreen = document.createElement('canvas');
    offscreen.width = cols;
    offscreen.height = rows;
    const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
    if (!offCtx) {
      return;
    }

    offCtx.clearRect(0, 0, cols, rows);
    offCtx.drawImage(img, 0, 0, cols, rows);
    const pixels = offCtx.getImageData(0, 0, cols, rows).data;

    const nextParticles: GlyphParticle[] = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const idx = (r * cols + c) * 4;
        const alpha = pixels[idx + 3];
        if (alpha < 55) {
          continue;
        }
        const red = pixels[idx];
        const green = pixels[idx + 1];
        const blue = pixels[idx + 2];

        const rawLum = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;
        const isHeadZone = r / rows < 0.38;
        const headBoost = isHeadZone && rawLum > 0.22 ? 0.16 : 0;
        const contrastLum = Math.max(0.08, Math.min(1, (rawLum - 0.1) * 1.28 + headBoost));

        const homeX = offsetX + (c + 0.5) * cellW;
        const homeY = offsetY + (r + 0.5) * (drawH / rows);
        const seed = r * 31 + c * 17;
        const baseChar = pickCharForLum(contrastLum, seed);
        const { color, isAccent } = pickColorForLum(contrastLum, seed);

        const angle = ((seed % 360) * Math.PI) / 180;
        const spread = scatter ? 90 + (seed % 140) : 0;

        nextParticles.push({
          homeX,
          homeY,
          x: scatter ? homeX + Math.cos(angle) * spread : homeX,
          y: scatter ? homeY + Math.sin(angle) * spread : homeY,
          vx: 0,
          vy: 0,
          baseChar,
          char: baseChar,
          color,
          bright: contrastLum,
          isAccent,
          phase: (seed % 100) / 100,
        });
      }
    }

    particles = nextParticles;
    onReady?.(particles.length);
  }

  function resize(): void {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) {
      return;
    }
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.round(rect.width);
    height = Math.round(rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    setupRain();
    buildParticles(!hasIntroAssembled && !reducedMotion);
    if (reducedMotion) {
      drawFrame();
    }
  }

  function applyImpulse(cx: number, cy: number, radius: number, power: number): void {
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const dx = p.x - cx;
      const dy = p.y - cy;
      const distSq = dx * dx + dy * dy;
      if (distSq < radius * radius && distSq > 0.01) {
        const dist = Math.sqrt(distSq);
        const force = (1 - dist / radius) * power;
        p.vx += (dx / dist) * force;
        p.vy += (dy / dist) * force;
        p.char = CODE_CHARS[(i + frameTick) % CODE_CHARS.length];
      }
    }
  }

  function scramble(): void {
    mode = 'code';
    targetScan = 0;
    onModeChange?.('code');

    if (reducedMotion) {
      scanProgress = 0;
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x = p.homeX;
        p.y = p.homeY;
        p.vx = 0;
        p.vy = 0;
      }
      drawFrame();
      return;
    }

    const cx = width * 0.5;
    const cy = height * 0.5;
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const angle = Math.atan2(p.homeY - cy, p.homeX - cx) + (Math.random() - 0.5) * 1.4;
      const speed = 10 + Math.random() * 18;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.char = CODE_CHARS[(i + frameTick) % CODE_CHARS.length];
    }
  }

  function drawFrame(): void {
    if (!ctx || width <= 0 || height <= 0) {
      return;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Match dark studio surface seamlessly (frameless look)
    ctx.fillStyle = '#0D120F';
    ctx.fillRect(0, 0, width, height);

    // Subtle radial spotlight behind Diky's portrait
    const glow = ctx.createRadialGradient(
      width * 0.5,
      height * 0.44,
      10,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.62,
    );
    glow.addColorStop(0, 'rgba(45, 106, 79, 0.22)');
    glow.addColorStop(1, 'rgba(13, 18, 15, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Faint background matrix code rain
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < rainDrops.length; i += 1) {
      const drop = rainDrops[i];
      if (!reducedMotion) {
        drop.y += drop.speed;
        if (drop.y - drop.len * 14 > height) {
          drop.y = -20;
        }
      }
      for (let k = 0; k < drop.len; k += 1) {
        const cy = drop.y - k * 14;
        if (cy < -10 || cy > height + 10) {
          continue;
        }
        const alpha = k === 0 ? 0.22 : Math.max(0.03, 0.12 - k * 0.014);
        ctx.fillStyle = k === 0 ? `rgba(242, 194, 48, ${alpha})` : `rgba(82, 183, 136, ${alpha})`;
        ctx.fillText(drop.chars[k], drop.x, cy);
      }
    }

    // Smooth scan reveal transition
    if (reducedMotion) {
      scanProgress = targetScan;
    } else {
      scanProgress += (targetScan - scanProgress) * 0.085;
      if (Math.abs(targetScan - scanProgress) < 0.002) {
        scanProgress = targetScan;
      }
    }

    const scanY = scanProgress * height;

    // Draw real photo clipped above the laser scanline
    if (img && imgReady && scanProgress > 0.005) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, scanY);
      ctx.clip();
      ctx.drawImage(img, drawRect.x, drawRect.y, drawRect.w, drawRect.h);
      ctx.restore();
    }

    // Draw interactive ASCII glyph particles below the laser scanline (or everywhere in code mode)
    ctx.font = `700 ${fontSize}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const repelRadius = width < 380 ? 58 : 74;
    const repelRadiusSq = repelRadius * repelRadius;

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];

      if (!reducedMotion) {
        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < repelRadiusSq && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const push = ((repelRadius - dist) / repelRadius) * 2.45;
            p.vx += (dx / dist) * push;
            p.vy += (dy / dist) * push;
            if ((frameTick + i) % 3 === 0) {
              p.char = CODE_CHARS[(i + frameTick) % CODE_CHARS.length];
            }
          }
        }

        // Spring back to home coordinate
        const ax = (p.homeX - p.x) * 0.11;
        const ay = (p.homeY - p.y) * 0.11;
        p.vx = (p.vx + ax) * 0.78;
        p.vy = (p.vy + ay) * 0.78;
        p.x += p.vx;
        p.y += p.vy;

        // Subtle live terminal shimmer
        if (frameTick % 14 === i % 14) {
          const speed = Math.abs(p.vx) + Math.abs(p.vy);
          if (speed > 0.4) {
            p.char = CODE_CHARS[(i + frameTick) % CODE_CHARS.length];
          } else if (Math.random() < 0.08) {
            p.char = CODE_CHARS[(i + frameTick) % CODE_CHARS.length];
          } else {
            p.char = p.baseChar;
          }
        }
      }

      if (scanProgress > 0.005 && p.y < scanY - 2) {
        continue;
      }

      const displacement = Math.abs(p.x - p.homeX) + Math.abs(p.y - p.homeY);
      if (displacement > 5) {
        ctx.fillStyle = '#F2C230';
      } else {
        ctx.fillStyle = p.color;
      }

      ctx.fillText(p.char, p.x, p.y);
    }

    // Glowing scanner beam when scanning or in photo reveal
    if (scanProgress > 0.01 && scanProgress < 0.99) {
      const beamGrad = ctx.createLinearGradient(0, scanY - 18, 0, scanY + 18);
      beamGrad.addColorStop(0, 'rgba(242, 194, 48, 0)');
      beamGrad.addColorStop(0.5, 'rgba(242, 194, 48, 0.42)');
      beamGrad.addColorStop(1, 'rgba(82, 183, 136, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(0, scanY - 18, width, 36);

      ctx.fillStyle = '#F2C230';
      ctx.fillRect(0, scanY - 1, width, 2);
    }

    ctx.restore();
  }

  function loop(): void {
    if (!isVisible || reducedMotion) {
      rafId = null;
      return;
    }
    frameTick += 1;
    drawFrame();
    rafId = window.requestAnimationFrame(loop);
  }

  function ensureRunning(): void {
    if (reducedMotion || !isVisible) {
      drawFrame();
      return;
    }
    if (rafId === null) {
      rafId = window.requestAnimationFrame(loop);
    }
  }

  function updatePointerCoords(clientX: number, clientY: number): void {
    const rect = canvas.getBoundingClientRect();
    pointer.x = clientX - rect.left;
    pointer.y = clientY - rect.top;
    pointer.active = true;
  }

  const handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') {
      return;
    }
    updatePointerCoords(event.clientX, event.clientY);
  };

  const handlePointerDown = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') {
      return;
    }
    updatePointerCoords(event.clientX, event.clientY);
    if (!reducedMotion && mode === 'code') {
      applyImpulse(pointer.x, pointer.y, 96, 11);
    }
  };

  const handlePointerLeave = (): void => {
    pointer.active = false;
    pointer.x = -9999;
    pointer.y = -9999;
  };

  const handleTouchStart = (event: TouchEvent): void => {
    const touch = event.touches[0];
    if (!touch) {
      return;
    }
    if (event.cancelable) {
      event.preventDefault();
    }
    updatePointerCoords(touch.clientX, touch.clientY);
    if (!reducedMotion && mode === 'code') {
      applyImpulse(pointer.x, pointer.y, 92, 10);
    }
  };

  const handleTouchMove = (event: TouchEvent): void => {
    const touch = event.touches[0];
    if (!touch) {
      return;
    }
    if (event.cancelable) {
      event.preventDefault();
    }
    updatePointerCoords(touch.clientX, touch.clientY);
  };

  const handleTouchEnd = (): void => {
    pointer.active = false;
    pointer.x = -9999;
    pointer.y = -9999;
  };

  const handleContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
  };

  canvas.addEventListener('pointermove', handlePointerMove, { passive: true });
  canvas.addEventListener('pointerdown', handlePointerDown, { passive: true });
  canvas.addEventListener('pointerleave', handlePointerLeave);
  canvas.addEventListener('pointercancel', handlePointerLeave);
  canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
  canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
  canvas.addEventListener('touchend', handleTouchEnd);
  canvas.addEventListener('touchcancel', handleTouchEnd);
  canvas.addEventListener('contextmenu', handleContextMenu);

  const resizeObserver = new ResizeObserver(() => {
    resize();
  });
  resizeObserver.observe(canvas);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      isVisible = Boolean(entry?.isIntersecting);
      if (isVisible) {
        if (!hasIntroAssembled && imgReady && !reducedMotion) {
          hasIntroAssembled = true;
          buildParticles(true);
        }
        ensureRunning();
      }
    },
    { threshold: 0.12 },
  );
  intersectionObserver.observe(canvas);

  img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    imgReady = true;
    resize();
    if (isVisible && !hasIntroAssembled && !reducedMotion) {
      hasIntroAssembled = true;
      buildParticles(true);
    }
    ensureRunning();
  };
  img.src = imageSrc;

  return {
    setMode(nextMode: PortraitMode): void {
      mode = nextMode;
      targetScan = nextMode === 'photo' ? 1 : 0;
      onModeChange?.(mode);
      ensureRunning();
      if (reducedMotion) {
        drawFrame();
      }
    },
    toggleScan(): PortraitMode {
      const next: PortraitMode = mode === 'code' ? 'photo' : 'code';
      mode = next;
      targetScan = next === 'photo' ? 1 : 0;
      onModeChange?.(mode);
      ensureRunning();
      if (reducedMotion) {
        drawFrame();
      }
      return next;
    },
    scramble,
    setReducedMotion(reduced: boolean): void {
      reducedMotion = reduced;
      if (reduced) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          p.x = p.homeX;
          p.y = p.homeY;
          p.vx = 0;
          p.vy = 0;
          p.char = p.baseChar;
        }
        drawFrame();
      } else {
        ensureRunning();
      }
    },
    getParticleCount(): number {
      return particles.length;
    },
    destroy(): void {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('pointercancel', handlePointerLeave);
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleTouchEnd);
      canvas.removeEventListener('touchcancel', handleTouchEnd);
      canvas.removeEventListener('contextmenu', handleContextMenu);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
    },
  };
}
