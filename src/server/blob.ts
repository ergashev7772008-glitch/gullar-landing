// Private documents. Compare ETags at the origin so parallel edits cannot silently collide.
import {get, head, BlobNotFoundError, put, BlobPreconditionFailedError} from '@vercel/blob';
import {BOUQUET_CATALOG, type BouquetProduct, type FlowerOrder, type OrderStatus} from '../data/catalog.ts';
import type {BotSessionRecord} from './db.ts';

export const configured = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
async function read<T>(name: string, initial: T) {
  const file = await get('shop/v1/' + name + '.json', {access: 'private', useCache: false});
  if (!file) return {value: initial, etag: undefined};
  if (file.statusCode !== 200) throw new Error('Ma’lumotni o‘qib bo‘lmadi.');
  return {value: await new Response(file.stream).json() as T, etag: file.blob.etag};
}

async function change<T>(name: string, initial: T, update: (value: T) => T | undefined) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const pathname = 'shop/v1/' + name + '.json';
    let etag: string | undefined;
    try {
      etag = (await head(pathname)).etag;
    } catch (error) {
      if (!(error instanceof BlobNotFoundError)) throw error;
    }
    const {value} = await read(name, initial);
    const next = update(value);
    if (next === undefined) return undefined;
    try {
      await put('shop/v1/' + name + '.json', JSON.stringify(next), {
        access: 'private', addRandomSuffix: false, contentType: 'application/json',
        ...(etag ? {ifMatch: etag} : {allowOverwrite: false}),
      });
      return next;
    } catch (error) {
      if (!(error instanceof BlobPreconditionFailedError) &&
          !(error instanceof Error && !etag && /already exists/i.test(error.message))) throw error;
    }
  }
  throw new Error('Bir vaqtda boshqa tahrir saqlandi. Qayta urinib ko‘ring.');
}

export async function getCatalogFromDb() { return (await read('catalog', BOUQUET_CATALOG)).value; }
export async function createProductInDb(product: BouquetProduct) {
  await change('catalog', BOUQUET_CATALOG, rows => [...rows.filter(p => p.id !== product.id), product]);
  return product;
}
export async function saveCatalogProduct(product: BouquetProduct, original: BouquetProduct) {
  return Boolean(await change('catalog', BOUQUET_CATALOG, rows => {
    if (JSON.stringify(rows.find(p => p.id === product.id)) !== JSON.stringify(original)) return undefined;
    return rows.map(p => p.id === product.id ? product : p);
  }));
}
export async function updateProductDiscountInDb(id: string, discountPercent: number) {
  const rows = await change('catalog', BOUQUET_CATALOG, rows => rows.some(p => p.id === id)
    ? rows.map(p => p.id === id ? {...p, discountPercent: Math.min(90, Math.max(0, Math.round(discountPercent)))} : p) : undefined);
  return rows?.find(p => p.id === id) || null;
}
export async function deleteProductFromDb(id: string) {
  return Boolean(await change('catalog', BOUQUET_CATALOG, rows => rows.some(p => p.id === id) ? rows.filter(p => p.id !== id) : undefined));
}
export async function getNextOrderNumber() {
  const number = await change('order-number', 1041, n => n + 1);
  return 'SF-' + number;
}
export async function getOrdersFromDb() { return (await read<FlowerOrder[]>('orders', [])).value; }
export async function insertOrderToDb(order: FlowerOrder) {
  await change<FlowerOrder[]>('orders', [], rows => [order, ...rows.filter(o => o.id !== order.id)]);
}
export async function updateOrderStatusInDb(id: string, status: OrderStatus) {
  const rows = await change<FlowerOrder[]>('orders', [], rows => rows.some(o => o.id === id)
    ? rows.map(o => o.id === id ? {...o, status} : o) : undefined);
  return rows?.find(o => o.id === id) || null;
}
export async function getSetting(key: string) { return (await read<string | null>('settings/' + encodeURIComponent(key), null)).value; }
export async function setSetting(key: string, value: string) { await change('settings/' + encodeURIComponent(key), '', () => value); }
export async function getBotSession(id: number) { return (await read<BotSessionRecord | null>('sessions/' + id, null)).value; }
export async function setBotSession(id: number, session: BotSessionRecord) { await change<BotSessionRecord | null>('sessions/' + id, null, () => session); }
export async function clearBotSession(id: number) { await change<BotSessionRecord | null>('sessions/' + id, null, () => null); }
export async function upsertTelegramUser(id: number, firstName?: string, username?: string) {
  await change<{firstName?: string; username?: string}>('users/' + id, {}, () => ({firstName, username}));
}
export async function getDbStats() {
  return {engine: 'Vercel Blob', connected: true, bouquetsCount: (await getCatalogFromDb()).length};
}
