import { toBlob } from 'html-to-image';

export function getLandscapeCanvasSize(buildCount: number): {
  width: number;
  height: number;
} {
  if (buildCount <= 1) {
    return { width: 1120, height: 760 };
  }
  if (buildCount === 2) {
    return { width: 1320, height: 960 };
  }
  if (buildCount === 3) {
    return { width: 1440, height: 980 };
  }
  return { width: 1660, height: 1160 };
}

function waitForSingleImage(img: HTMLImageElement, timeoutMs: number): Promise<void> {
  if (img.complete && img.naturalWidth > 0) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      img.removeEventListener('load', finish);
      img.removeEventListener('error', finish);
      window.clearTimeout(timer);
      resolve();
    };

    img.addEventListener('load', finish);
    img.addEventListener('error', finish);
    const timer = window.setTimeout(finish, timeoutMs);

    if (img.complete) {
      finish();
    }
  });
}

export async function waitForElementImages(
  container: HTMLElement,
  timeoutMs = 3500
): Promise<void> {
  const firstPass = Array.from(container.querySelectorAll('img'));
  if (firstPass.length === 0) return;

  await Promise.all(firstPass.map((img) => waitForSingleImage(img, timeoutMs)));

  // Only run a quick second pass if any image switched to a fallback URL on error
  const needsRetry = Array.from(container.querySelectorAll('img')).some(
    (img) => !img.complete || img.naturalWidth === 0
  );
  if (needsRetry) {
    await new Promise((r) => window.setTimeout(r, 30));
    const secondPass = Array.from(container.querySelectorAll('img'));
    await Promise.all(secondPass.map((img) => waitForSingleImage(img, timeoutMs)));
  }
}

export async function exportElementToLandscapePng(
  node: HTMLElement,
  options: {
    width: number;
    height: number;
    filename: string;
    pixelRatio?: number;
    backgroundColor?: string;
  }
): Promise<void> {
  await waitForElementImages(node);
  await new Promise<void>((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });

  const captureWidth = options.width;
  const captureHeight = Math.max(options.height, Math.ceil(node.scrollHeight));
  const prevHeight = node.style.height;
  if (captureHeight > options.height) {
    node.style.height = `${captureHeight}px`;
    await new Promise<void>((resolve) => {
      window.requestAnimationFrame(() => resolve());
    });
  }

  let blob: Blob | null = null;
  try {
    blob = await toBlob(node, {
      width: captureWidth,
      height: captureHeight,
      pixelRatio: options.pixelRatio ?? 1.5,
      backgroundColor: options.backgroundColor ?? '#0b0e18',
      cacheBust: false,
      skipFonts: true,
    });
  } finally {
    if (captureHeight > options.height) {
      node.style.height = prevHeight;
    }
  }

  if (!blob) {
    throw new Error('Failed to generate PNG blob.');
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = options.filename;
  link.href = url;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
