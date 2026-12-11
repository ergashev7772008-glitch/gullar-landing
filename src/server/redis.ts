// Durable storage for Vercel, using the REST credentials from the Upstash integration.
import {BOUQUET_CATALOG, type BouquetProduct, type FlowerOrder, type OrderStatus} from '../data/catalog.ts';
import type {BotSessionRecord} from './db.ts';

const endpoint = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
export const configured = Boolean(endpoint && token);
const key = (name: string) => 'sofia:v1:' + name;
async function command<T>(...args: (string | number)[]): Promise<T> {
  if (!configured) throw new Error('Doimiy baza ulanmagan.');
  const response = await fetch(endpoint!, {method: 'POST', headers: {Authorization: 'Bearer ' + token,
    'Content-Type': 'application/json'}, body: JSON.stringify(args), cache: 'no-store'});
  if (!response.ok) throw new Error('Bazaga ulanib bo‘lmadi.');
  const data = await response.json();
  if (data.error) throw new Error('Baza so‘rovni bajarmadi.');
  return data.result as T;
}

export async function getCatalogFromDb(): Promise<BouquetProduct[]> {
  const products = new Map(BOUQUET_CATALOG.map(p => [p.id, p]));
  const rows = configured ? await command<string[]>('HGETALL', key('products')) : [];
  for (let i = 0; i < rows.length; i += 2) {
    const product = JSON.parse(rows[i + 1]) as BouquetProduct | null;
    if (product) products.set(rows[i], product);
    else products.delete(rows[i]);
  }
  return [...products.values()];
}
export async function createProductInDb(p: BouquetProduct) {
  await command('HSET', key('products'), p.id, JSON.stringify(p));
  return p;
}
export async function saveCatalogProduct(p: BouquetProduct, original: BouquetProduct) {
  const script = "local old=redis.call('HGET',KEYS[1],ARGV[1]); if old and old~=ARGV[2] then return 0 end; redis.call('HSET',KEYS[1],ARGV[1],ARGV[3]); return 1";
  return Boolean(await command('EVAL', script, 1, key('products'), p.id, JSON.stringify(original), JSON.stringify(p)));
}
export async function deleteProductFromDb(id: string) {
  if (!(await getCatalogFromDb()).some(p => p.id === id)) return false;
  await command('HSET', key('products'), id, 'null');
  return true;
}
export async function updateProductDiscountInDb(id: string, discountPercent: number) {
  const p = (await getCatalogFromDb()).find(p => p.id === id);
  if (!p) return null;
  const updated = {...p, discountPercent: Math.max(0, Math.min(90, Math.round(discountPercent)))};
  return await saveCatalogProduct(updated, p) ? updated : null;
}
export async function getOrdersFromDb(): Promise<FlowerOrder[]> {
  const rows = configured ? await command<string[]>('HVALS', key('orders')) : [];
  return rows.map(row => JSON.parse(row) as FlowerOrder).sort((a,b) => b.createdAt.localeCompare(a.createdAt));
}
export async function getNextOrderNumber() { return 'SF-' + (1041 + await command<number>('INCR', key('orderNumber'))); }
export async function insertOrderToDb(order: FlowerOrder) { await command('HSET', key('orders'), order.id, JSON.stringify(order)); }
export async function updateOrderStatusInDb(id: string, status: OrderStatus) {
  const row = await command<string | null>('HGET', key('orders'), id);
  if (!row) return null;
  const order: FlowerOrder = {...JSON.parse(row), status};
  await insertOrderToDb(order);
  return order;
}
export async function getSetting(name: string) { return configured ? command<string | null>('HGET', key('settings'), name) : null; }
export async function setSetting(name: string, value: string) { await command('HSET', key('settings'), name, value); }
export async function upsertTelegramUser(id: number, firstName?: string, username?: string) {
  await command('HSET', key('users'), id, JSON.stringify({firstName, username}));
}
export async function getBotSession(id: number): Promise<BotSessionRecord | null> {
  const row = await command<string | null>('HGET', key('sessions'), id);
  return row ? JSON.parse(row) : null;
}
export async function setBotSession(id: number, session: BotSessionRecord) { await command('HSET', key('sessions'), id, JSON.stringify(session)); }
export async function clearBotSession(id: number) { await command('HDEL', key('sessions'), id); }
export async function getDbStats() {
  return {engine: 'Redis', connected: configured, bouquetsCount: (await getCatalogFromDb()).length};
}
