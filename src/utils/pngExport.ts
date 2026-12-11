import { toBlob } from 'html-to-image';

export function getLandscapeCanvasSize(buildCount: number): {
  width: number;
  height: number;
} {
  if (buildCount <= 1) {
    return { width: 1520, height: 640 };
  }
  if (buildCount === 2) {
    return { width: 1840, height: 700 };
  }
  return { width: 1920, height: 820 };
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

  const blob = await toBlob(node, {
    width: options.width,
    height: options.height,
    pixelRatio: options.pixelRatio ?? 1.5,
    backgroundColor: options.backgroundColor ?? '#090d16',
    cacheBust: false,
    skipFonts: true,
  });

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
