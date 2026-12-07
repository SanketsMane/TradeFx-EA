import { ProductSlug } from './catalog';

/**
 * Where each product's downloadable files live, relative to RELEASES_DIR.
 *
 * Files are served from a server directory (NOT the repo) because they are
 * binaries and deploy.sh hard-resets the git tree. A product with no entry —
 * or whose files are not on disk yet — simply exposes no downloads.
 */
export interface ProductRelease {
  version: string;
  /** Folder under RELEASES_DIR holding this product's files, e.g. "investor/v1.11". */
  dir: string;
  /** The compiled EA filename inside `dir`. */
  eaFile: string;
  /** Subfolder of `dir` holding the .set preset files. */
  presetsSubdir: string;
  /** Optional member guide PDF filename inside `dir` (shown as a download when present). */
  guideFile?: string;
  /** Optional preset filename to flag as the recommended starter preset. */
  recommendedPreset?: string;
}

export const RELEASES: Partial<Record<ProductSlug, ProductRelease>> = {
  investor: {
    version: '1.11',
    dir: 'investor/v1.11',
    eaFile: 'SanketsGold.ex5',
    presetsSubdir: 'presets',
    guideFile: 'TradeFx-Member-Guide.pdf',
    recommendedPreset: 'SanketsGold_1000_Growth_1.5pct.set',
  },
};

/**
 * A readable label for a preset filename:
 *   SanketsGold_1000_Standard.set      -> "$1,000 · Standard"
 *   SanketsGold_10000_Auto.set         -> "$10,000 · Auto"
 *   SanketsGold_1000_Growth_1.5pct.set -> "$1,000 · Growth 1.5pct"
 */
export function presetLabel(filename: string): string {
  const stem = filename.replace(/\.set$/i, '').replace(/^SanketsGold_/i, '');
  const parts = stem.split('_');
  const first = parts[0];
  if (/^\d+$/.test(first)) {
    const size = Number(first).toLocaleString('en-US');
    const rest = parts.slice(1).join(' ');
    return rest ? `$${size} · ${rest}` : `$${size}`;
  }
  return stem.replace(/_/g, ' ');
}
