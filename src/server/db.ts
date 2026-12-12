import fs from 'fs';
import {DatabaseSync} from 'node:sqlite';
import path from 'path';
import {fileURLToPath} from 'url';
import {
  BOUQUET_CATALOG,
  type BouquetProduct,
  type FlowerOrder,
  type OrderItemRecord,
  type OrderStatus,
} from '../data/catalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '..', '..', 'data');
export const DB_FILE_PATH = path.join(DATA_DIR, 'sofia_flowers.db');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, {recursive: true});
}

const db = new DatabaseSync(DB_FILE_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS bouquets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    subtitle TEXT NOT NULL,
    description TEXT NOT NULL,
    image TEXT NOT NULL,
    gallery_json TEXT,
    delivery_time TEXT NOT NULL,
    featured INTEGER NOT NULL DEFAULT 0,
    palette_json TEXT NOT NULL,
    sizes_json TEXT NOT NULL,
    discount_percent INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_number TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL,
    status TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    recipient_name TEXT,
    recipient_phone TEXT,
    is_surprise INTEGER NOT NULL DEFAULT 0,
    district TEXT NOT NULL,
    address TEXT NOT NULL,
    delivery_slot TEXT NOT NULL,
    delivery_method_id TEXT NOT NULL,
    delivery_method_title TEXT NOT NULL,
    delivery_price INTEGER NOT NULL,
    payment_method TEXT NOT NULL,
    card_message TEXT NOT NULL DEFAULT '',
    telegram_username TEXT,
    telegram_chat_id INTEGER,
    subtotal INTEGER NOT NULL,
    total INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id TEXT NOT NULL,
    name TEXT NOT NULL,
    variant_label TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price INTEGER NOT NULL,
    image TEXT
  );

  CREATE TABLE IF NOT EXISTS telegram_users (
    chat_id INTEGER PRIMARY KEY,
    first_name TEXT,
    username TEXT,
    first_seen_at TEXT NOT NULL,
    last_seen_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bot_sessions (
    chat_id INTEGER PRIMARY KEY,
    product_id TEXT NOT NULL,
    size_id TEXT NOT NULL,
    step TEXT NOT NULL,
    phone TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`);

function ensureGalleryColumn(): void {
  const cols = db.prepare('PRAGMA table_info(bouquets)').all() as Array<{name: string}>;
  if (!cols.some(c => c.name === 'discount_percent')) db.exec('ALTER TABLE bouquets ADD COLUMN discount_percent INTEGER NOT NULL DEFAULT 0');
  if (!cols.some((c) => c.name === 'gallery_json')) {
    db.exec('ALTER TABLE bouquets ADD COLUMN gallery_json TEXT;');
  }
}

function syncCatalogData(): void {
  ensureGalleryColumn();

  if (getSetting('catalog_palette_v2')) return;
  const legacyIds = [
    'blush-peony-atelier',
    'velvet-damask-roses',
    'spring-apricot-tulips',
    'sage-hatbox-orchid',
    'meadow-chamomile-sage',
    'signature-atelier-bouquet',
  ];
  const placeholders = legacyIds.map(() => '?').join(', ');
  db.prepare(`DELETE FROM bouquets WHERE id IN (${placeholders})`).run(...legacyIds);

  if (BOUQUET_CATALOG.length > 0) {
    const upsertBouquet = db.prepare(`
      INSERT INTO bouquets (
        id, name, category, subtitle, description, image, gallery_json,
        delivery_time, featured, palette_json, sizes_json, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO NOTHING
    `);

    // Upgrade only the original seed colors, preserving customized palettes.
    const oldPalettes: Record<string, string> = {
      "gigant-gortenziya-atirgul": "[{\"name\":\"Yorqin fuksiya\",\"hex\":\"#DF1B62\"},{\"name\":\"Mayin pushti\",\"hex\":\"#FCE7EF\"},{\"name\":\"Marvarid oq\",\"hex\":\"#FBF8F3\"}]",
      "sofia-fuksiya-savat": "[{\"name\":\"Yorqin fuksiya\",\"hex\":\"#DF1B62\"},{\"name\":\"Marvarid oq\",\"hex\":\"#FBF8F3\"},{\"name\":\"Mayin pushti\",\"hex\":\"#FCE7EF\"}]",
      "nozik-pushti-savat": "[{\"name\":\"Mayin pushti\",\"hex\":\"#DF1B62\"},{\"name\":\"Marvarid oq\",\"hex\":\"#FBF8F3\"},{\"name\":\"Shaftoli krem\",\"hex\":\"#F4EDE4\"}]",
      "oq-marvarid-savat": "[{\"name\":\"Marvarid oq\",\"hex\":\"#FBF8F3\"},{\"name\":\"Krem ipak\",\"hex\":\"#F4EDE4\"},{\"name\":\"Iliq asal\",\"hex\":\"#FFF0E4\"}]",
      "qishki-yoqut-savat": "[{\"name\":\"Yoqut qizil\",\"hex\":\"#DF1B62\"},{\"name\":\"Marvarid oq\",\"hex\":\"#FBF8F3\"},{\"name\":\"Oltin sariq\",\"hex\":\"#D95204\"}]",
      "yoqut-xrizantema-quti": "[{\"name\":\"Yoqut qizil\",\"hex\":\"#DF1B62\"},{\"name\":\"Marvarid oq\",\"hex\":\"#FBF8F3\"},{\"name\":\"Mayin pushti\",\"hex\":\"#FCE7EF\"}]",
      "liliya-xrizantema-quti": "[{\"name\":\"Mayin pushti\",\"hex\":\"#FCE7EF\"},{\"name\":\"Marvarid oq\",\"hex\":\"#FBF8F3\"},{\"name\":\"Yorqin fuksiya\",\"hex\":\"#DF1B62\"}]",
      "osmon-pushti-buket": "[{\"name\":\"Mayin pushti\",\"hex\":\"#FCE7EF\"},{\"name\":\"Yorqin fuksiya\",\"hex\":\"#DF1B62\"},{\"name\":\"Marvarid oq\",\"hex\":\"#FBF8F3\"}]",
      "moviy-krem-buket": "[{\"name\":\"Shaftoli krem\",\"hex\":\"#FFF0E4\"},{\"name\":\"Marvarid oq\",\"hex\":\"#FBF8F3\"},{\"name\":\"Mayin pushti\",\"hex\":\"#FCE7EF\"}]",
      "shabnam-pushti-buket": "[{\"name\":\"Yorqin fuksiya\",\"hex\":\"#DF1B62\"},{\"name\":\"Mayin pushti\",\"hex\":\"#FCE7EF\"},{\"name\":\"Marvarid oq\",\"hex\":\"#FBF8F3\"}]",
      "fuksiya-yalpiz-buket": "[{\"name\":\"Yorqin fuksiya\",\"hex\":\"#DF1B62\"},{\"name\":\"Mayin pushti\",\"hex\":\"#FCE7EF\"},{\"name\":\"Shaftoli krem\",\"hex\":\"#FFF0E4\"}]",
      "sapfir-krem-buket": "[{\"name\":\"Shaftoli krem\",\"hex\":\"#FFF0E4\"},{\"name\":\"Marvarid oq\",\"hex\":\"#FBF8F3\"},{\"name\":\"Krem ipak\",\"hex\":\"#F4EDE4\"}]",
      "fuksiya-atirgul-dasta": "[{\"name\":\"Yorqin fuksiya\",\"hex\":\"#DF1B62\"},{\"name\":\"Mayin pushti\",\"hex\":\"#FCE7EF\"},{\"name\":\"Marvarid oq\",\"hex\":\"#FBF8F3\"}]",
      "jumiliya-atirgul-dasta": "[{\"name\":\"Mayin pushti\",\"hex\":\"#FCE7EF\"},{\"name\":\"Marvarid oq\",\"hex\":\"#FBF8F3\"},{\"name\":\"Yorqin fuksiya\",\"hex\":\"#DF1B62\"}]"
};
    const migrateColors = db.prepare('UPDATE bouquets SET palette_json=? WHERE id=? AND palette_json=?');
    const needsPaletteMigration = !getSetting('catalog_palette_v2');
    BOUQUET_CATALOG.forEach((b, idx) => {
      if (needsPaletteMigration) migrateColors.run(JSON.stringify(b.palette), b.id, oldPalettes[b.id]);
      upsertBouquet.run(
        b.id,
        b.name,
        b.category,
        b.subtitle,
        b.description,
        b.image,
        JSON.stringify(b.gallery || [b.image]),
        b.deliveryTime,
        b.featured ? 1 : 0,
        JSON.stringify(b.palette),
        JSON.stringify(b.sizes),
        idx
      );
    });
    if (needsPaletteMigration) setSetting('catalog_palette_v2', '1');
  }
}

export function getCatalogFromDb(): BouquetProduct[] {
  const rows = db
    .prepare('SELECT * FROM bouquets ORDER BY sort_order ASC')
    .all() as Array<{
    id: string;
    name: string;
    category: BouquetProduct['category'];
    subtitle: string;
    description: string;
    image: string;
    gallery_json: string | null;
    delivery_time: string;
    featured: number;
    palette_json: string;
    sizes_json: string;
    discount_percent?: number;
  }>;

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    subtitle: row.subtitle,
    description: row.description,
    image: row.image,
    gallery: row.gallery_json
      ? (JSON.parse(row.gallery_json) as string[])
      : [row.image],
    deliveryTime: row.delivery_time,
    featured: row.featured === 1,
    discountPercent: row.discount_percent || 0,
    palette: JSON.parse(row.palette_json) as BouquetProduct['palette'],
    sizes: JSON.parse(row.sizes_json) as BouquetProduct['sizes'],
  }));
}

export function createProductInDb(product: BouquetProduct): BouquetProduct {
  const maxOrderRow = db
    .prepare('SELECT COALESCE(MAX(sort_order), -1) as max_order FROM bouquets')
    .get() as { max_order: number };
  const nextOrder = (maxOrderRow?.max_order ?? -1) + 1;

  db.prepare(`
    INSERT INTO bouquets (
      id, name, category, subtitle, description, image, gallery_json,
      delivery_time, featured, palette_json, sizes_json, discount_percent, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    product.id,
    product.name,
    product.category,
    product.subtitle,
    product.description,
    product.image,
    JSON.stringify(product.gallery || [product.image]),
    product.deliveryTime,
    product.featured ? 1 : 0,
    JSON.stringify(product.palette),
    JSON.stringify(product.sizes),
    product.discountPercent || 0,
    nextOrder
  );

  return product;
}

export function updateProductDiscountInDb(
  id: string,
  discountPercent: number
): BouquetProduct | null {
  const clamped = Math.max(0, Math.min(90, Math.round(discountPercent)));
  const info = db
    .prepare('UPDATE bouquets SET discount_percent = ? WHERE id = ?')
    .run(clamped, id);
  if (info.changes === 0) return null;
  const all = getCatalogFromDb();
  return all.find((p) => p.id === id) || null;
}

export function deleteProductFromDb(id: string): boolean {
  const info = db.prepare('DELETE FROM bouquets WHERE id = ?').run(id);
  return info.changes > 0;
}

export function getOrdersFromDb(): FlowerOrder[] {
  const orderRows = db
    .prepare('SELECT * FROM orders ORDER BY created_at DESC')
    .all() as Array<{
    id: string;
    order_number: string;
    created_at: string;
    status: OrderStatus;
    customer_name: string;
    customer_phone: string;
    recipient_name: string | null;
    recipient_phone: string | null;
    is_surprise: number;
    district: string;
    address: string;
    delivery_slot: string;
    delivery_method_id: string;
    delivery_method_title: string;
    delivery_price: number;
    payment_method: FlowerOrder['paymentMethod'];
    card_message: string;
    telegram_username: string | null;
    telegram_chat_id: number | null;
    subtotal: number;
    total: number;
  }>;

  const selectItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');

  return orderRows.map((row) => {
    const itemRows = selectItems.all(row.id) as Array<{
      product_id: string;
      name: string;
      variant_label: string;
      quantity: number;
      unit_price: number;
      image: string | null;
    }>;

    const items: OrderItemRecord[] = itemRows.map((it) => ({
      productId: it.product_id,
      name: it.name,
      variantLabel: it.variant_label,
      quantity: it.quantity,
      unitPrice: it.unit_price,
      image: it.image || undefined,
    }));

    return {
      id: row.id,
      orderNumber: row.order_number,
      createdAt: row.created_at,
      status: row.status,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      recipientName: row.recipient_name || undefined,
      recipientPhone: row.recipient_phone || undefined,
      isSurprise: row.is_surprise === 1,
      district: row.district,
      address: row.address,
      deliverySlot: row.delivery_slot,
      deliveryMethodId: row.delivery_method_id,
      deliveryMethodTitle: row.delivery_method_title,
      deliveryPrice: row.delivery_price,
      paymentMethod: row.payment_method,
      cardMessage: row.card_message,
      telegramUsername: row.telegram_username || undefined,
      telegramChatId: row.telegram_chat_id ?? undefined,
      items,
      subtotal: row.subtotal,
      total: row.total,
    };
  });
}

export function getNextOrderNumber(): string {
  const row = db
    .prepare('SELECT COUNT(*) as cnt FROM orders')
    .get() as {cnt: number};
  return `SF-${1041 + row.cnt + 1}`;
}

export function insertOrderToDb(order: FlowerOrder): void {
  const insertOrder = db.prepare(`
    INSERT INTO orders (
      id, order_number, created_at, status, customer_name, customer_phone,
      recipient_name, recipient_phone, is_surprise, district, address,
      delivery_slot, delivery_method_id, delivery_method_title, delivery_price,
      payment_method, card_message, telegram_username, telegram_chat_id,
      subtotal, total
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertItem = db.prepare(`
    INSERT INTO order_items (
      order_id, product_id, name, variant_label, quantity, unit_price, image
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  db.exec('BEGIN');
  try {
    insertOrder.run(
      order.id,
      order.orderNumber,
      order.createdAt,
      order.status,
      order.customerName,
      order.customerPhone,
      order.recipientName ?? null,
      order.recipientPhone ?? null,
      order.isSurprise ? 1 : 0,
      order.district,
      order.address,
      order.deliverySlot,
      order.deliveryMethodId,
      order.deliveryMethodTitle,
      order.deliveryPrice,
      order.paymentMethod,
      order.cardMessage,
      order.telegramUsername ?? null,
      order.telegramChatId ?? null,
      order.subtotal,
      order.total
    );

    for (const it of order.items) {
      insertItem.run(
        order.id,
        it.productId,
        it.name,
        it.variantLabel,
        it.quantity,
        it.unitPrice,
        it.image ?? null
      );
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function updateOrderStatusInDb(
  orderId: string,
  nextStatus: OrderStatus
): FlowerOrder | null {
  const result = db
    .prepare('UPDATE orders SET status = ? WHERE id = ?')
    .run(nextStatus, orderId);

  if (result.changes === 0) return null;
  const all = getOrdersFromDb();
  return all.find((o) => o.id === orderId) || null;
}

export function upsertTelegramUser(
  chatId: number,
  firstName?: string,
  username?: string
): void {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO telegram_users (chat_id, first_name, username, first_seen_at, last_seen_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(chat_id) DO UPDATE SET
      first_name = COALESCE(excluded.first_name, telegram_users.first_name),
      username = COALESCE(excluded.username, telegram_users.username),
      last_seen_at = excluded.last_seen_at
  `).run(chatId, firstName ?? null, username ?? null, now, now);
}

export interface BotSessionRecord {
  productId: string;
  sizeId: string;
  step: 'phone' | 'address';
  phone?: string;
}

export function getBotSession(chatId: number): BotSessionRecord | null {
  const row = db
    .prepare('SELECT product_id, size_id, step, phone FROM bot_sessions WHERE chat_id = ?')
    .get(chatId) as
    | {product_id: string; size_id: string; step: 'phone' | 'address'; phone: string | null}
    | undefined;
  if (!row) return null;
  return {
    productId: row.product_id,
    sizeId: row.size_id,
    step: row.step,
    phone: row.phone ?? undefined,
  };
}

export function setBotSession(chatId: number, session: BotSessionRecord): void {
  db.prepare(`
    INSERT INTO bot_sessions (chat_id, product_id, size_id, step, phone, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(chat_id) DO UPDATE SET
      product_id = excluded.product_id,
      size_id = excluded.size_id,
      step = excluded.step,
      phone = excluded.phone,
      updated_at = excluded.updated_at
  `).run(
    chatId,
    session.productId,
    session.sizeId,
    session.step,
    session.phone ?? null,
    new Date().toISOString()
  );
}

export function clearBotSession(chatId: number): void {
  db.prepare('DELETE FROM bot_sessions WHERE chat_id = ?').run(chatId);
}

export function getSetting(key: string): string | null {
  const row = db
    .prepare('SELECT value FROM app_settings WHERE key = ?')
    .get(key) as {value: string} | undefined;
  return row ? row.value : null;
}

export function setSetting(key: string, value: string): void {
  db.prepare(`
    INSERT INTO app_settings (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      value = excluded.value,
      updated_at = excluded.updated_at
  `).run(key, value, new Date().toISOString());
}

export function getDbStats() {
  const ordersRow = db.prepare('SELECT COUNT(*) as cnt FROM orders').get() as {cnt: number};
  const bouquetsRow = db.prepare('SELECT COUNT(*) as cnt FROM bouquets').get() as {cnt: number};
  const usersRow = db
    .prepare('SELECT COUNT(*) as cnt FROM telegram_users')
    .get() as {cnt: number};

  return {
    engine: 'SQLite (mahalliy fayl)',
    fileName: 'data/sofia_flowers.db',
    ordersCount: ordersRow.cnt,
    bouquetsCount: bouquetsRow.cnt,
    usersCount: usersRow.cnt,
  };
}

export function saveCatalogProduct(p: BouquetProduct, _original: BouquetProduct) {
  return Boolean(db.prepare('UPDATE bouquets SET image=?, gallery_json=?, name=?, subtitle=?, description=?, palette_json=?, sizes_json=? WHERE id=?')
    .run(p.image, JSON.stringify(p.gallery || [p.image]), p.name, p.subtitle, p.description, JSON.stringify(p.palette), JSON.stringify(p.sizes), p.id).changes);
}

db.exec('BEGIN');
try {
  syncCatalogData();
  db.exec('COMMIT');
} catch (error) {
  db.exec('ROLLBACK');
  throw error;
}
