import {createHash, timingSafeEqual} from 'node:crypto';
import type {RequestHandler} from 'express';
import type {BouquetProduct} from '../data/catalog.ts';

const digest = (value: string) => createHash('sha256').update(value).digest();
export const requireAdmin: RequestHandler = (req, res, next) => {
  const configuredPassword = process.env.ADMIN_PASSWORD;
  const expected = configuredPassword
    ? digest('Bearer ' + encodeURIComponent(configuredPassword))
    : Buffer.from('fba47dcb29f977705aa822ed4f6486222a26703e58edf5a2732101d7fcb8187d', 'hex');
  if (!timingSafeEqual(digest(req.headers.authorization || ''), expected)) {
    res.status(401).json({error: 'Admin paroli xato.'});
    return;
  }
  res.set('Cache-Control', 'no-store');
  next();
};

export function editedProduct(current: BouquetProduct, edit: BouquetProduct): BouquetProduct | null {
  const validText = (v: unknown, limit: number) => typeof v === 'string' && v.trim().length > 0 && v.length <= limit;
  if (!edit || !validText(edit.name, 160) || !validText(edit.subtitle, 400) || !validText(edit.description, 3000) ||
      !Array.isArray(edit.palette) || edit.palette.length < 1 || edit.palette.length > 12 ||
      !edit.palette.every(c => c && validText(c.name, 80) && /^#[0-9a-f]{6}$/i.test(c.hex)) ||
      !Array.isArray(edit.sizes) || edit.sizes.length !== current.sizes.length) return null;
  if (!current.sizes.every((s, i) => edit.sizes[i]?.id === s.id &&
      Number.isSafeInteger(edit.sizes[i].price) && edit.sizes[i].price > 0)) return null;
  return {...current, name: edit.name.trim(), subtitle: edit.subtitle.trim(), description: edit.description.trim(),
    palette: edit.palette.map(c => ({name: c.name.trim(), hex: c.hex})),
    sizes: current.sizes.map((s, i) => ({...s, price: edit.sizes[i].price}))};
}
