/** Resolve public asset URLs under Vite BASE_URL (GitHub Pages project path). */
export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalized = path.replace(/^\//, '');
  return `${base}${normalized}`;
}
