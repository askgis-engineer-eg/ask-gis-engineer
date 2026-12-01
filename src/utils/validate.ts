export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
export const num = (s: string): number | null => {
  const v = Number(String(s).trim().replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace('٫', '.').replace(',', '.'));
  return s.trim() !== '' && Number.isFinite(v) ? v : null;
};
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const clean = (s: string, max = 4000) => s.replace(/\u0000/g, '').trim().slice(0, max);
