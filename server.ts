import {productImage} from './src/server/product-image.ts';
import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import {fileURLToPath} from 'url';
import {
  CUSTOM_STEMS,
  CUSTOM_WRAPPINGS,
  DELIVERY_OPTIONS,
  DELIVERY_SLOTS,
  TASHKENT_DISTRICTS,
  formatSom, storefrontProduct,
  type FlowerOrder,
  type OrderItemRecord,
  type OrderStatus,
} from './src/data/catalog.ts';
import {randomUUID} from 'node:crypto';
import {requireAdmin, editedProduct} from './src/server/admin.ts';
import * as redis from './src/server/redis.ts';
import * as blob from './src/server/blob.ts';
const cloud = redis.configured ? redis : blob.configured ? blob : redis;
const storage = process.env.VERCEL ? cloud : await import('./src/server/db.ts');
const {clearBotSession, createProductInDb, deleteProductFromDb, getBotSession, getCatalogFromDb, getDbStats, getNextOrderNumber, getOrdersFromDb, getSetting, insertOrderToDb, setBotSession, setSetting, updateOrderStatusInDb, updateProductDiscountInDb, upsertTelegramUser, saveCatalogProduct} = storage;


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const TELEGRAM_BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const TELEGRAM_ADMIN_CHAT_ID = (process.env.TELEGRAM_ADMIN_CHAT_ID || '').trim();
const ENV_APP_URL = (
  process.env.PUBLIC_APP_URL ||
  process.env.APP_URL ||
  `http://localhost:${PORT}`
).replace(/\/$/, '');

function isPublicHttpsUrl(url: string): boolean {
  return (
    url.startsWith('https://') &&
    !url.includes('ais-dev-') &&
    !url.includes('localhost') &&
    !url.includes('127.0.0.1')
  );
}

async function getActiveMiniAppUrl(): Promise<string> {
  const saved = await getSetting('miniapp_url');
  if (saved && isPublicHttpsUrl(saved)) {
    return saved;
  }
  return ENV_APP_URL;
}

async function syncTelegramMenuButton(): Promise<void> {
  if (!TELEGRAM_BOT_TOKEN) return;
  const activeUrl = await getActiveMiniAppUrl();
  if (isPublicHttpsUrl(activeUrl)) {
    await telegramApiCall('setChatMenuButton', {
      menu_button: {
        type: 'web_app',
        text: '🌸 SOFIA FLOWERS',
        web_app: {url: activeUrl},
      },
    });
  } else {
    await telegramApiCall('setChatMenuButton', {
      menu_button: {type: 'commands'},
    });
  }
}

const VALID_STATUSES: OrderStatus[] = [
  'Qabul qilindi',
  'Florist tayyorlamoqda',
  "Kuryer yo'lda",
  'Yetkazib berildi',
];

async function telegramApiCall(method: string, body?: Record<string, unknown>): Promise<unknown> {
  if (!TELEGRAM_BOT_TOKEN) return null;
  try {
    const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/${method}`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = (await response.json()) as {ok: boolean; result?: unknown};
    return data.ok ? data.result : null;
  } catch (error) {
    console.error('Telegram API xatoligi:', error);
    return null;
  }
}

interface BotReplyPayload {
  text: string;
  buttons: Array<Array<{text: string; actionType: 'webapp' | 'callback' | 'url'; value: string}>>;
}

async function buildBotReply(command: string, orders: FlowerOrder[]): Promise<BotReplyPayload> {
  const normalized = command.trim().toLowerCase();
  const catalog = (await getCatalogFromDb()).map(storefrontProduct);
  const activeUrl = await getActiveMiniAppUrl();
  const hasPublic = isPublicHttpsUrl(activeUrl);
  const webAppRow: Array<{text: string; actionType: 'webapp' | 'callback'; value: string}> =
    hasPublic
      ? [{text: '🌸 Mini-Ilovani Ochish', actionType: 'webapp', value: activeUrl}]
      : [{text: '🌸 Gullar Katalogi', actionType: 'callback', value: 'catalog'}];

  if (normalized === '/katalog' || normalized === 'catalog' || normalized.includes('katalog')) {
    if (catalog.length === 0) {
      return {
        text: [
          '🌸 SOFIA FLOWERS — Gullar Katalogi',
          '',
          'Yangi gullar va buketlar ro‘yxati hozir yangilanmoqda. Tez orada rasmlari va narxlari bilan shu yerda qo‘shiladi!',
        ].join('\n'),
        buttons: hasPublic ? [webAppRow] : [],
      };
    }

    return {
      text: [
        '🌸 SOFIA FLOWERS — Yangi Gullar Katalogi',
        '',
        'Rasmini ko‘rish va buyurtma berish uchun buketni tanlang:',
      ].join('\n'),
      buttons: [
        ...catalog.map((item) => {
          const firstSize = item.sizes[0];
          const discountSuffix =
            firstSize?.originalPrice && firstSize.originalPrice > firstSize.price
              ? ` (${firstSize.discountLabel || '-50%'})`
              : '';
          return [
            {
              text: `${item.name} · ${formatSom(firstSize?.price || 0)}${discountSuffix}`,
              actionType: 'callback' as const,
              value: `view:${item.id}`,
            },
          ];
        }),
        ...(hasPublic
          ? [[{text: '✨ Mini-Ilovada ochish', actionType: 'webapp' as const, value: activeUrl}]]
          : []),
      ],
    };
  }

  if (normalized === '/yetkazib' || normalized.includes('yetkazib') || normalized === 'delivery_info') {
    return {
      text: [
        '🚚 Tezkor va Ehtiyotkor Yetkazib Berish',
        '',
        '• Toshkent bo‘ylab standart kuryer: 25 000 so‘m (50–70 daq)',
        '• Tezkor ekspress kuryer: 45 000 so‘m (30–40 daq)',
        '• Atelyedan olib ketish (10:00 – 00:00): Bepul',
        '',
        '🎁 600 000 so‘mdan yuqori buyurtmalarga yetkazib berish bepul.',
      ].join('\n'),
      buttons: [
        webAppRow,
        [{text: '📦 Buyurtma holati', actionType: 'callback', value: 'orders'}],
      ],
    };
  }

  if (normalized === '/buyurtmalar' || normalized.includes('buyurtma') || normalized === 'orders') {
    const latest = orders[0];
    if (!latest) {
      return {
        text: '📦 Sizda hozircha faol buyurtmalar yo‘q. Quyidan buket tanlang:',
        buttons: [webAppRow],
      };
    }
    return {
      text: [
        `📦 So‘nggi buyurtma: #${latest.orderNumber}`,
        `Holat: ${latest.status}`,
        `Manzil: ${latest.district}, ${latest.address}`,
        `Vaqt: ${latest.deliverySlot}`,
        `Jami: ${formatSom(latest.total)}`,
      ].join('\n'),
      buttons: [
        [{text: '🌸 Gullar Katalogi', actionType: 'callback', value: 'catalog'}],
        ...(hasPublic
          ? [[{text: '📍 Mini-Ilovada kuzatish', actionType: 'webapp' as const, value: activeUrl}]]
          : []),
      ],
    };
  }

  return {
    text: [
      '🌿 Assalomu alaykum! "SOFIA FLOWERS" gul do‘konining rasmiy Telegram botiga xush kelibsiz.',
      '',
      'Ko‘zga yoqimli ranglar uyg‘unligidagi yangi gullar va mualliflik buketlarini shu yerning o‘zida tanlab buyurtma qilishingiz mumkin.',
    ].join('\n'),
    buttons: [
      webAppRow,
      [
        {text: '🌷 Barcha buketlar', actionType: 'callback', value: 'catalog'},
        {text: '🚚 Yetkazib berish', actionType: 'callback', value: 'delivery_info'},
      ],
      [{text: '📦 Buyurtmamni tekshirish', actionType: 'callback', value: 'orders'}],
    ],
  };
}

function toTelegramReplyMarkup(buttons: BotReplyPayload['buttons']) {
  return {
    inline_keyboard: buttons.map((row) =>
      row.map((btn) => {
        if (btn.actionType === 'webapp') {
          return {text: btn.text, web_app: {url: btn.value}};
        }
        if (btn.actionType === 'url') {
          return {text: btn.text, url: btn.value};
        }
        return {text: btn.text, callback_data: btn.value};
      })
    ),
  };
}

async function sendTelegramPhoto(
  chatId: number,
  relativeImagePath: string,
  caption: string,
  replyMarkup: ReturnType<typeof toTelegramReplyMarkup>
): Promise<void> {
  if (!TELEGRAM_BOT_TOKEN) return;
  try {
    const cleanRel = relativeImagePath.replace(/^\/+/, '');
    const candidatePaths = [
      path.resolve(__dirname, 'public', cleanRel),
      path.resolve(__dirname, cleanRel),
      path.resolve(__dirname, 'dist', cleanRel),
    ];
    const fullPath = candidatePaths.find((p) => fs.existsSync(p));
    if (!fullPath) {
      await telegramApiCall('sendMessage', {
        chat_id: chatId,
        text: caption,
        reply_markup: replyMarkup,
      });
      return;
    }
    const imgBuffer = fs.readFileSync(fullPath);
    const form = new FormData();
    form.append('chat_id', String(chatId));
    form.append('caption', caption);
    form.append('reply_markup', JSON.stringify(replyMarkup));
    form.append('photo', new Blob([imgBuffer], {type: 'image/jpeg'}), 'bouquet.jpg');
    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`, {
      method: 'POST',
      body: form,
    });
  } catch (error) {
    console.error('sendPhoto xatosi:', error);
  }
}

async function handleTelegramUpdate(update: Record<string, unknown>): Promise<void> {
  const orders = await getOrdersFromDb();
  const catalog = (await getCatalogFromDb()).map(storefrontProduct);
  const message = update.message as
    | {chat?: {id: number}; from?: {first_name?: string; username?: string}; text?: string}
    | undefined;
  const callback = update.callback_query as
    | {
        id: string;
        data?: string;
        from?: {first_name?: string; username?: string};
        message?: {chat?: {id: number}};
      }
    | undefined;

  if (message?.chat?.id && message.text) {
    const chatId = message.chat.id;
    const text = message.text.trim();
    await upsertTelegramUser(chatId, message.from?.first_name, message.from?.username);

    if (text.startsWith('/')) {
      await clearBotSession(chatId);
      const reply = await buildBotReply(text, orders);
      await telegramApiCall('sendMessage', {
        chat_id: chatId,
        text: reply.text,
        reply_markup: toTelegramReplyMarkup(reply.buttons),
      });
      return;
    }

    const pending = await getBotSession(chatId);
    if (pending) {
      if (pending.step === 'phone') {
        await setBotSession(chatId, {
          ...pending,
          phone: text,
          step: 'address',
        });
        await telegramApiCall('sendMessage', {
          chat_id: chatId,
          text: '📍 Yetkazib berish manzilini yozing (tuman, ko‘cha, uy raqami):',
        });
        return;
      }

      if (pending.step === 'address') {
        const product = catalog.find((p) => p.id === pending.productId);
        const size = product?.sizes.find((s) => s.id === pending.sizeId) || product?.sizes[0];
        await clearBotSession(chatId);

        if (product && size) {
          const deliveryPrice = size.price >= 600000 ? 0 : 25000;
          const total = size.price + deliveryPrice;
          const orderNumber = await getNextOrderNumber();
          const newOrder: FlowerOrder = {
            id: `ord-${randomUUID()}`,
            orderNumber,
            createdAt: new Date().toISOString(),
            status: 'Qabul qilindi',
            customerName: message.from?.first_name || 'Telegram Mijoz',
            customerPhone: pending.phone || '',
            isSurprise: false,
            district: 'Toshkent shahri',
            address: text.slice(0, 200),
            deliverySlot: 'Eng yaqin vaqt (45–60 daq)',
            deliveryMethodId: 'standard-center',
            deliveryMethodTitle: 'Toshkent shahar bo‘ylab kuryer',
            deliveryPrice,
            paymentMethod: 'Naqd (Kuryerga)',
            cardMessage: '',
            telegramUsername: message.from?.username ? `@${message.from.username}` : undefined,
            telegramChatId: chatId,
            items: [
              {
                productId: product.id,
                name: product.name,
                variantLabel: `${size.label} (${size.stemCount})`,
                quantity: 1,
                unitPrice: size.price,
                image: product.image,
              },
            ],
            subtotal: size.price,
            total,
          };
          await insertOrderToDb(newOrder);
          const recipient = await getSetting('notify_recipient') || TELEGRAM_ADMIN_CHAT_ID;
          if (recipient) await telegramApiCall('sendMessage', {chat_id: recipient, text: '🌸 Yangi buyurtma #' + newOrder.orderNumber + '\n' + newOrder.items.map(i => i.name + ' × ' + i.quantity).join('\n')});

          await telegramApiCall('sendMessage', {
            chat_id: chatId,
            text: [
              `✅ Buyurtmangiz #${orderNumber} qabul qilindi!`,
              '',
              `🌸 ${product.name} (${size.label})`,
              `📍 Manzil: ${newOrder.address}`,
              `📞 Telefon: ${newOrder.customerPhone}`,
              `💳 Jami: ${formatSom(total)}`,
              '',
              'Floristlarimiz gullarni tayyorlashni boshlashdi.',
            ].join('\n'),
            reply_markup: toTelegramReplyMarkup([
              [{text: '🌷 Yana buket ko‘rish', actionType: 'callback', value: 'catalog'}],
            ]),
          });
          return;
        }
      }
    }

    const reply = await buildBotReply(text, orders);
    await telegramApiCall('sendMessage', {
      chat_id: chatId,
      text: reply.text,
      reply_markup: toTelegramReplyMarkup(reply.buttons),
    });
  } else if (callback?.message?.chat?.id && callback.data) {
    const chatId = callback.message.chat.id;
    const data = callback.data;
    await upsertTelegramUser(chatId, callback.from?.first_name, callback.from?.username);
    await telegramApiCall('answerCallbackQuery', {callback_query_id: callback.id});

    if (data.startsWith('view:')) {
      const productId = data.slice(5);
      const product = catalog.find((p) => p.id === productId);
      if (product) {
        const firstSize = product.sizes[0];
        const priceNote =
          firstSize?.originalPrice && firstSize.originalPrice > firstSize.price
            ? `🏷 Aksiya ${firstSize.discountLabel || '-50%'}: ${formatSom(firstSize.originalPrice)} o‘rniga ${formatSom(firstSize.price)}`
            : '';
        const caption = [
          `🌸 ${product.name}`,
          `${product.subtitle} · ${product.deliveryTime}`,
          ...(priceNote ? ['', priceNote] : []),
          '',
          product.description,
          '',
          'Buyurtma berish uchun o‘lchamni tanlang:',
        ].join('\n');
        const markup = toTelegramReplyMarkup([
          ...product.sizes.map((s) => [
            {
              text: `🛒 ${s.label} (${s.stemCount}) — ${formatSom(s.price)}`,
              actionType: 'callback' as const,
              value: `pick:${product.id}:${s.id}`,
            },
          ]),
          [{text: '⬅️ Katalogga qaytish', actionType: 'callback' as const, value: 'catalog'}],
        ]);
        await sendTelegramPhoto(chatId, product.image, caption, markup);
        return;
      }
    }

    if (data.startsWith('pick:')) {
      const [, productId, sizeId] = data.split(':');
      const product = catalog.find((p) => p.id === productId);
      const size = product?.sizes.find((s) => s.id === sizeId);
      if (product && size) {
        await setBotSession(chatId, {productId, sizeId, step: 'phone'});
        await telegramApiCall('sendMessage', {
          chat_id: chatId,
          text: [
            `🌷 Tanlandi: ${product.name} (${size.label}) — ${formatSom(size.price)}`,
            '',
            '📞 Telefon raqamingizni yuboring (masalan: +998 90 123 45 67):',
          ].join('\n'),
        });
        return;
      }
    }

    const reply = await buildBotReply(data, orders);
    await telegramApiCall('sendMessage', {
      chat_id: chatId,
      text: reply.text,
      reply_markup: toTelegramReplyMarkup(reply.buttons),
    });
  }
}

let pollingOffset = 0;
async function startTelegramPollingIfConfigured(): Promise<void> {
  if (!TELEGRAM_BOT_TOKEN) return;
  const me = (await telegramApiCall('getMe')) as {username?: string} | null;
  if (!me) {
    console.warn('TELEGRAM_BOT_TOKEN noto‘g‘ri yoki Telegram API javob bermadi.');
    return;
  }
  console.log(`Telegram Bot faollashtirildi: @${me.username || 'bot'}`);

  // Remove any stale webhook so long-polling receives all updates cleanly
  await telegramApiCall('deleteWebhook', {drop_pending_updates: false});

  await telegramApiCall('setMyCommands', {
    commands: [
      {command: 'start', description: 'SOFIA FLOWERS botini boshlash'},
      {command: 'katalog', description: 'Yangi gullar va buketlar katalogi'},
      {command: 'yetkazib', description: 'Yetkazib berish shartlari'},
      {command: 'buyurtmalar', description: 'Buyurtma holatini tekshirish'},
    ],
  });

  await syncTelegramMenuButton();

  const poll = async () => {
    try {
      const response = await fetch(
        `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getUpdates?offset=${pollingOffset}&timeout=25`
      );
      const data = (await response.json()) as {
        ok: boolean;
        result?: Array<Record<string, unknown> & {update_id: number}>;
      };
      if (data.ok && Array.isArray(data.result)) {
        for (const upd of data.result) {
          pollingOffset = Math.max(pollingOffset, upd.update_id + 1);
          await handleTelegramUpdate(upd);
        }
      }
    } catch {
      // Ignore transient network errors during polling
    } finally {
      setTimeout(poll, 1500);
    }
  };
  void poll();
}

export async function createAppServer(serverless = false) {
  const app = express();
  // All API routes use this wrapper, including remote storage failures.
  function route(handler: express.RequestHandler): express.RequestHandler {
    return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
  }
  app.use(express.json({limit: '1mb'}));

  // Allow Telegram WebView & auto-capture public HTTPS host if deployed or tunneled
  app.use(async (req, res, next) => {
    res.removeHeader('X-Frame-Options');
    const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim();
    const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http')
      .split(',')[0]
      .trim();
    const isTunnelHost =
      hostHeader.endsWith('.trycloudflare.com') ||
      hostHeader.endsWith('.ngrok-free.app') ||
      hostHeader.endsWith('.ngrok.io') ||
      hostHeader.endsWith('.loca.lt');
    const proto = isTunnelHost ? 'https' : rawProto;

    if (!serverless && hostHeader && !hostHeader.includes('ais-dev-') && !hostHeader.includes('localhost')) {
      const candidate = `${proto}://${hostHeader}`;
      if (isPublicHttpsUrl(candidate) && !await getSetting('miniapp_url')) {
        await setSetting('miniapp_url', candidate);
        void syncTelegramMenuButton();
      }
    }
    next();
  });

  app.post('/api/admin/login', requireAdmin, (_req, res) => res.json({ok: true}));
  app.get('/api/admin/recipient', requireAdmin, route(async (_req, res) => {
    res.json({recipient: await getSetting('notify_recipient') || TELEGRAM_ADMIN_CHAT_ID, botConfigured: Boolean(TELEGRAM_BOT_TOKEN)});
  }));
  app.put('/api/admin/recipient', requireAdmin, route(async (req, res) => {
    const value = req.body?.recipient;
    if (typeof value !== 'string' || (value && !/^(-?\d{1,20}|@[A-Za-z0-9_]{5,32})$/.test(value)))
      return res.status(400).json({error: 'Telegram Chat ID yoki kanal nomini tekshiring.'});
    if (value && TELEGRAM_BOT_TOKEN && !await telegramApiCall('getChat', {chat_id: value}))
      return res.status(400).json({error: 'Bot bu chatni topmadi. Botda /start ni bosing va raqamli Chat ID kiriting.'});
    await setSetting('notify_recipient', value);
    res.json({recipient: value});
  }));
  app.use('/api', (req, res, next) => {
    if (serverless && !cloud.configured && !['GET', 'HEAD'].includes(req.method))
      return res.status(503).json({error: 'Saqlash uchun hostingda doimiy bazani ulang.'});
    next();
  });
  app.patch('/api/admin/products/:id', requireAdmin, route(async (req, res) => {
    const original = (await getCatalogFromDb()).find(p => p.id === req.params.id);
    if (!original) return res.status(404).json({error: 'Buket topilmadi.'});
    if (JSON.stringify(original) !== JSON.stringify(req.body?.original))
      return res.status(409).json({error: 'Buket yangilangan. Panelni qayta oching.'});
    const edit = req.body?.product;
    if (edit && edit.image !== original.image) {
      try { edit.image = await productImage(edit.image); }
      catch { return res.status(400).json({error: 'Rasm manzilini tekshiring.'}); }
    }
    const product = editedProduct(original, edit);
    if (!product) return res.status(400).json({error: 'Buket ma’lumotlarini tekshiring.'});
    if (!await saveCatalogProduct(product, original)) return res.status(409).json({error: 'Buket yangilangan.'});
    return res.json({product});
  }));
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.get('/api/health', route(async (_req, res) => {
    res.json({ok: true, database: await getDbStats()});
  }));

  app.get('/api/products', route(async (_req, res) => {
    res.json({
      catalog: await getCatalogFromDb(),
      customStems: CUSTOM_STEMS,
      customWrappings: CUSTOM_WRAPPINGS,
      deliveryOptions: DELIVERY_OPTIONS,
      districts: TASHKENT_DISTRICTS,
      deliverySlots: DELIVERY_SLOTS,
    });
  }));

  app.post('/api/products', requireAdmin, route(async (req, res) => {
    const body = req.body as {
      name?: string;
      category?: string;
      subtitle?: string;
      description?: string;
      image?: string;
      price?: number;
      stemCount?: string;
      deliveryTime?: string;
      discountPercent?: number;
    };

    if (!body.name || !body.price || Number(body.price) <= 0) {
      res.status(400).json({error: 'Mahsulot nomi va narxi majburiy'});
      return;
    }

    const id = `prod-${randomUUID()}`;
    let image: string;
    try { image = await productImage(body.image?.trim() || ''); }
    catch { return res.status(400).json({error: 'Ochilgan rasmning HTTPS manzilini kiriting.'}); }
    const priceNum = Math.round(Number(body.price));
    const discountPercent = Math.max(0, Math.min(90, Math.round(Number(body.discountPercent || 0))));

    const newProduct = await createProductInDb({
      id,
      name: body.name.trim(),
      category: (body.category as any) || 'Atirgullar',
      subtitle: body.subtitle?.trim() || '',
      description: body.description?.trim() || '',
      image,
      gallery: [image],
      deliveryTime: body.deliveryTime?.trim() || '',
      featured: true,
      discountPercent,
      palette: [],
      sizes: [
        {
          id: 'standard',
          label: 'Standart',
          stemCount: body.stemCount?.trim() || '',
          price: priceNum,
        },
      ],
    });

    res.status(201).json({product: newProduct});
  }));

  app.patch('/api/products/:id/discount', requireAdmin, route(async (req, res) => {
    const {discountPercent} = req.body as {discountPercent?: number};
    const updated = await updateProductDiscountInDb(req.params.id, Number(discountPercent || 0));
    if (!updated) {
      res.status(404).json({error: 'Mahsulot topilmadi'});
      return;
    }
    res.json({product: updated});
  }));

  app.delete('/api/products/:id', requireAdmin, route(async (req, res) => {
    const deleted = await deleteProductFromDb(req.params.id);
    if (!deleted) {
      res.status(404).json({error: 'Mahsulot topilmadi'});
      return;
    }
    res.json({ok: true});
  }));

  app.get('/api/orders', requireAdmin, route(async (_req, res) => {
    const orders = await getOrdersFromDb();
    res.json({orders});
  }));

  app.post('/api/orders', route(async (req, res) => {
    const body = req.body as Partial<FlowerOrder> & {items?: OrderItemRecord[]};

    const customerName = String(body.customerName || '').trim();
    const customerPhone = String(body.customerPhone || '').trim();
    const district = String(body.district || '').trim();
    const address = String(body.address || '').trim();
    const deliverySlot = String(body.deliverySlot || DELIVERY_SLOTS[0]).trim();
    const deliveryMethodId = String(body.deliveryMethodId || 'standard-center').trim();
    const paymentMethod =
      body.paymentMethod === 'Click / Payme'
        ? body.paymentMethod
        : 'Naqd (Kuryerga)';
    const items = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !customerPhone || !address || items.length === 0) {
      res.status(400).json({
        error: "Iltimos, ism, telefon raqami, yetkazib berish manzili va kamida bitta buketni kiriting.",
      });
      return;
    }

    const sanitizedItems: OrderItemRecord[] = items
      .filter((item) => item && item.name && Number(item.quantity) > 0 && Number(item.unitPrice) > 0)
      .map((item) => ({
        productId: String(item.productId || 'custom'),
        name: String(item.name).slice(0, 120),
        variantLabel: String(item.variantLabel || 'Standart').slice(0, 120),
        quantity: Math.min(50, Math.max(1, Math.round(Number(item.quantity)))),
        unitPrice: Math.round(Number(item.unitPrice)),
        image: item.image ? String(item.image) : undefined,
      }));

    if (sanitizedItems.length === 0) {
      res.status(400).json({error: "Savatdagi mahsulot ma'lumotlari noto‘g‘ri."});
      return;
    }

    const subtotal = sanitizedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const deliveryOption =
      DELIVERY_OPTIONS.find((opt) => opt.id === deliveryMethodId) || DELIVERY_OPTIONS[0];
    const qualifiesFreeDelivery = subtotal >= 600000 && deliveryOption.id === 'standard-center';
    const deliveryPrice = qualifiesFreeDelivery ? 0 : deliveryOption.price;
    const total = subtotal + deliveryPrice;

    const orderNumber = await getNextOrderNumber();

    const newOrder: FlowerOrder = {
      id: `ord-${randomUUID()}`,
      orderNumber,
      createdAt: new Date().toISOString(),
      status: 'Qabul qilindi',
      customerName: customerName.slice(0, 80),
      customerPhone: customerPhone.slice(0, 40),
      recipientName: body.recipientName ? String(body.recipientName).trim().slice(0, 80) : undefined,
      recipientPhone: body.recipientPhone ? String(body.recipientPhone).trim().slice(0, 40) : undefined,
      isSurprise: Boolean(body.isSurprise),
      district: district || TASHKENT_DISTRICTS[0],
      address: address.slice(0, 200),
      deliverySlot,
      deliveryMethodId: deliveryOption.id,
      deliveryMethodTitle: deliveryOption.title,
      deliveryPrice,
      paymentMethod,
      cardMessage: String(body.cardMessage || '').trim().slice(0, 280),
      telegramUsername: body.telegramUsername
        ? String(body.telegramUsername).trim().slice(0, 60)
        : undefined,
      telegramChatId:
        typeof body.telegramChatId === 'number' && Number.isFinite(body.telegramChatId)
          ? body.telegramChatId
          : undefined,
      items: sanitizedItems,
      subtotal,
      total,
    };

    await insertOrderToDb(newOrder);

    // Send live Telegram notifications if bot token is configured
    const summaryLines = [
      `🌸 Yangi buyurtma #${newOrder.orderNumber}`,
      `Mijoz: ${newOrder.customerName} (${newOrder.customerPhone})`,
      `Manzil: ${newOrder.district}, ${newOrder.address}`,
      `Yetkazish: ${newOrder.deliveryMethodTitle} · ${newOrder.deliverySlot}`,
      '',
      ...newOrder.items.map(
        (it) => `• ${it.name} (${it.variantLabel}) × ${it.quantity} — ${formatSom(it.unitPrice * it.quantity)}`
      ),
      '',
      `Jami to‘lov: ${formatSom(newOrder.total)} (${newOrder.paymentMethod})`,
    ];
    if (newOrder.cardMessage) {
      summaryLines.push(`💌 Tabriknoma: "${newOrder.cardMessage}"`);
    }

    const recipient = await getSetting('notify_recipient') || TELEGRAM_ADMIN_CHAT_ID;
    if (TELEGRAM_BOT_TOKEN && recipient) {
      await telegramApiCall('sendMessage', {
        chat_id: recipient,
        text: summaryLines.join('\n'),
      });
    }
    if (TELEGRAM_BOT_TOKEN && newOrder.telegramChatId) {
      await telegramApiCall('sendMessage', {
        chat_id: newOrder.telegramChatId,
        text: `✅ Buyurtmangiz #${newOrder.orderNumber} qabul qilindi!\nFloristlarimiz gullarni tayyorlashni boshlashdi.\n\nJami: ${formatSom(newOrder.total)}`,
      });
    }

    res.status(201).json({order: newOrder});
  }));

  app.patch('/api/orders/:id/status', requireAdmin, route(async (req, res) => {
    const {id} = req.params;
    const nextStatus = req.body?.status as OrderStatus;
    if (!VALID_STATUSES.includes(nextStatus)) {
      res.status(400).json({error: "Noto‘g‘ri buyurtma holati."});
      return;
    }

    const updatedOrder = await updateOrderStatusInDb(id, nextStatus);
    if (!updatedOrder) {
      res.status(404).json({error: 'Buyurtma topilmadi.'});
      return;
    }

    if (TELEGRAM_BOT_TOKEN && updatedOrder.telegramChatId) {
      await telegramApiCall('sendMessage', {
        chat_id: updatedOrder.telegramChatId,
        text: `🌿 Buyurtma #${updatedOrder.orderNumber} holati yangilandi:\nYangi holat: ${nextStatus}`,
      });
    }

    res.json({order: updatedOrder});
  }));

  app.get('/api/bot/status', requireAdmin, route(async (_req, res) => {
    let botUsername: string | null = null;
    if (TELEGRAM_BOT_TOKEN) {
      const me = (await telegramApiCall('getMe')) as {username?: string} | null;
      botUsername = me?.username || null;
    }
    const activeUrl = await getActiveMiniAppUrl();
    res.json({
      configured: Boolean(TELEGRAM_BOT_TOKEN && botUsername),
      botUsername,
      miniAppUrl: activeUrl,
      isPrivateDevUrl: !isPublicHttpsUrl(activeUrl),
      webhookUrl: `${activeUrl}/api/telegram/webhook`,
      database: await getDbStats(),
      botFatherCommands: [
        'start - Gul do‘koni va Mini-ilovani ochish',
        'katalog - Yangi buketlar katalogi',
        'yetkazib - Yetkazib berish shartlari va narxlari',
        'buyurtmalar - Faol buyurtma holatini tekshirish',
      ],
    });
  }));

  app.post('/api/bot/miniapp-url', requireAdmin, route(async (req, res) => {
    const rawUrl = String(req.body?.url || '').trim().replace(/\/$/, '');
    if (!isPublicHttpsUrl(rawUrl)) {
      res.status(400).json({
        error:
          "Iltimos, hamma uchun ochiq HTTPS havola kiriting (masalan, Deploy qilingan Cloud Run yoki ngrok/cloudflare https havolasi; ais-dev-* va localhost ishlamaydi).",
      });
      return;
    }
    await setSetting('miniapp_url', rawUrl);
    await syncTelegramMenuButton();
    res.json({ok: true, miniAppUrl: rawUrl});
  }));

  app.post('/api/bot/simulate', requireAdmin, route(async (req, res) => {
    const command = String(req.body?.command || '/start');
    const orders = await getOrdersFromDb();
    const reply = await buildBotReply(command, orders);
    res.json({reply});
  }));

  app.post('/api/telegram/webhook', route(async (req, res) => {
    if (process.env.VERCEL && (!process.env.TELEGRAM_WEBHOOK_SECRET ||
        req.get('X-Telegram-Bot-Api-Secret-Token') !== process.env.TELEGRAM_WEBHOOK_SECRET))
      return res.sendStatus(403);
    if (req.body && typeof req.body === 'object') {
      await handleTelegramUpdate(req.body as Record<string, unknown>);
    }
    res.json({ok: true});
  }));

  app.use('/api', ((err, _req, res, _next) => {
    res.status(503).json({error: 'Saqlash xizmati bilan aloqa yo‘q. Keyinroq qayta urinib ko‘ring.'});
  }) as express.ErrorRequestHandler);
  if (serverless) return app;
  const httpServer = http.createServer(app);

  if (!IS_PROD) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : {server: httpServer},
        watch: process.env.DISABLE_HMR === 'true' ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', async (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SOFIA FLOWERS serveri http://localhost:${PORT} portida ishga tushdi`);
    void startTelegramPollingIfConfigured();
  });
  return app;
}

if (!process.env.VERCEL) void createAppServer();
