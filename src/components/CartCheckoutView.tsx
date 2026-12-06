import {CheckCircle2, Flower2, Minus, Plus, Trash2} from 'lucide-react';
import {useState, type FormEvent} from 'react';
import {
  formatSom,
  type DeliveryOption,
  type FlowerOrder,
  type OrderItemRecord,
} from '../data/catalog';

export interface CartItem extends OrderItemRecord {
  cartKey: string;
}

interface CartCheckoutViewProps {
  items: CartItem[];
  deliveryOptions: DeliveryOption[];
  districts: string[];
  deliverySlots: string[];
  initialCustomerName?: string;
  initialTelegramUsername?: string;
  initialTelegramChatId?: number;
  onUpdateQuantity: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onClearCart: () => void;
  onOrderCreated: (order: FlowerOrder) => void;
  onGoToCatalog: () => void;
}

const FREE_DELIVERY_THRESHOLD = 600000;

export function CartCheckoutView({
  items,
  deliveryOptions,
  districts,
  deliverySlots,
  initialCustomerName = '',
  initialTelegramUsername,
  initialTelegramChatId,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
  onGoToCatalog,
}: CartCheckoutViewProps) {
  const [customerName, setCustomerName] = useState(initialCustomerName);
  const [customerPhone, setCustomerPhone] = useState('+998 ');
  const [isSurprise, setIsSurprise] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('+998 ');
  const [district, setDistrict] = useState(districts[0] || 'Mirzo Ulug‘bek tumani');
  const [address, setAddress] = useState('');
  const [deliveryMethodId, setDeliveryMethodId] = useState(
    deliveryOptions[0]?.id || 'standard-center'
  );
  const [deliverySlot, setDeliverySlot] = useState(deliverySlots[0] || '');
  const [cardMessage, setCardMessage] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<
    'Naqd (Kuryerga)' | 'Click / Payme'
  >('Click / Payme');
  const [mapCoords, setMapCoords] = useState<{lat: number; lng: number}>({
    lat: 41.3111,
    lng: 69.2797,
  });
  const [locationPinned, setLocationPinned] = useState(false);
  const [locating, setLocating] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<FlowerOrder | null>(null);

  const subtotal = items.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0);
  const selectedDelivery =
    deliveryOptions.find((d) => d.id === deliveryMethodId) || deliveryOptions[0];
  const qualifiesFree =
    subtotal >= FREE_DELIVERY_THRESHOLD && selectedDelivery?.id === 'standard-center';
  const deliveryCost = items.length === 0 || qualifiesFree ? 0 : selectedDelivery?.price || 0;
  const total = subtotal + deliveryCost;
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const phoneDigits = customerPhone.replace(/\D/g, '');
    if (!/^998\d{9}$/.test(phoneDigits)) {
      setErrorMsg("Iltimos, to‘g‘ri O‘zbekiston telefon raqamini kiriting (+998 XX XXX XX XX).");
      return;
    }

    if (!customerName.trim() || !address.trim()) {
      setErrorMsg("Iltimos, ismingiz va manzilni to‘liq kiriting.");
      return;
    }

    setSubmitting(true);
    try {
      const fullAddress = locationPinned
        ? `${address.trim()} (Karta: ${mapCoords.lat.toFixed(5)}, ${mapCoords.lng.toFixed(5)})`
        : address.trim();

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          customerName,
          customerPhone,
          isSurprise,
          recipientName: isSurprise ? recipientName : undefined,
          recipientPhone: isSurprise ? recipientPhone : undefined,
          district,
          address: fullAddress,
          deliveryMethodId,
          deliverySlot,
          cardMessage,
          paymentMethod,
          telegramUsername: initialTelegramUsername,
          telegramChatId: initialTelegramChatId,
          items: items.map(({cartKey: _omit, ...rest}) => rest),
        }),
      });
      const data = (await response.json()) as {order?: FlowerOrder; error?: string};
      if (!response.ok || !data.order) {
        setErrorMsg(data.error || "Buyurtmani saqlashda xatolik yuz berdi.");
        return;
      }

      onOrderCreated(data.order);
      onClearCart();
      setConfirmedOrder(data.order);
    } catch {
      const fullAddress = locationPinned
        ? `${address.trim()} (Karta: ${mapCoords.lat.toFixed(5)}, ${mapCoords.lng.toFixed(5)})`
        : address.trim();
      const localOrder: FlowerOrder = {
        id: `local-${Date.now()}`,
        orderNumber: `#SF-${Math.floor(1000 + Math.random() * 9000)}`,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        isSurprise,
        recipientName: isSurprise ? recipientName.trim() : undefined,
        recipientPhone: isSurprise ? recipientPhone.trim() : undefined,
        district,
        address: fullAddress,
        deliveryMethodId,
        deliverySlot,
        cardMessage: cardMessage.trim() || undefined,
        paymentMethod,
        items: items.map(({cartKey: _omit, ...rest}) => rest),
        subtotal,
        deliveryCost,
        total,
        status: 'Qabul qilindi',
        createdAt: new Date().toLocaleTimeString('uz-UZ', {hour: '2-digit', minute: '2-digit'}),
      };
      onOrderCreated(localOrder);
      onClearCart();
      setConfirmedOrder(localOrder);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <section className="taste-enter mx-auto max-w-xl px-4 py-8 sm:px-6">
        <div className="taste-surface rounded-2xl p-6 text-center sm:p-8">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[#DF1B62]" aria-hidden="true" />
          <h1 className="font-display mt-3 text-3xl font-semibold text-[#241C19]">
            Buyurtma #{confirmedOrder.orderNumber}
          </h1>
          <p className="mt-2 text-sm text-[#6E5E56]">
            Rahmat, {confirmedOrder.customerName}! SOFIA FLOWERS floristlari
            gullarni tayyorlashga kirishdi.
          </p>

          <div className="mt-6 space-y-2 rounded-xl bg-[#F4EDE4]/90 p-4 text-left text-[13px]">
            <div className="flex justify-between gap-4">
              <span className="text-[#6E5E56]">Manzil</span>
              <span className="text-right font-medium text-[#241C19]">
                {confirmedOrder.district}, {confirmedOrder.address}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#6E5E56]">Yetkazish vaqti</span>
              <span className="font-medium text-[#241C19]">
                {confirmedOrder.deliverySlot}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#6E5E56]">To‘lov usuli</span>
              <span className="font-medium text-[#241C19]">
                {confirmedOrder.paymentMethod}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#EADFD3] pt-2 text-sm font-semibold text-[#241C19]">
              <span>Jami summa</span>
              <span className="tabular-nums">{formatSom(confirmedOrder.total)}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                onGoToCatalog();
              }}
              className="taste-btn min-h-[46px] flex-1 rounded-xl bg-[#DF1B62] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#C01453]"
            >
              Katalogga qaytish
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="taste-enter mx-auto max-w-xl px-4 py-10 sm:px-6">
        <div className="taste-surface rounded-2xl p-10 text-center">
          <Flower2 className="mx-auto h-10 w-10 text-[#DF1B62]" aria-hidden="true" />
          <h1 className="font-display mt-3 text-2xl font-semibold text-[#241C19]">
            Savatingiz hozircha bo‘sh
          </h1>
          <p className="mt-1.5 text-sm text-[#6E5E56]">
            Katalogdan yoqqan buketingizni tanlang yoki o‘zingiz yig‘ing.
          </p>
          <button
            type="button"
            onClick={onGoToCatalog}
            className="taste-btn mt-5 inline-flex min-h-[46px] items-center rounded-xl bg-[#DF1B62] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#C01453]"
          >
            Katalogga o‘tish
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="taste-enter mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="taste-surface max-w-md rounded-2xl px-5 py-4">
        <p className="text-[13px] font-medium text-[#D95204]">
          SOFIA FLOWERS · {items.length} xil mahsulot
        </p>
        <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-[#241C19] sm:text-4xl">
          Savat va Yetkazib Berish
        </h1>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="taste-surface rounded-xl p-4 text-[13px]">
            {remainingForFree > 0 ? (
              <p className="text-[#6E5E56]">
                Bepul yetkazib berish uchun yana{' '}
                <span className="tabular-nums font-semibold text-[#D95204]">
                  {formatSom(remainingForFree)}
                </span>{' '}
                qo‘shing.
              </p>
            ) : (
              <p className="font-medium text-[#DF1B62]">
                Tabriklaymiz! Standart Toshkent kuryeri siz uchun bepul.
              </p>
            )}
          </div>

          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.cartKey}
                className="taste-surface flex items-center gap-3.5 rounded-2xl p-4"
              >
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F4EDE4]">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <Flower2 className="h-5 w-5 text-[#DF1B62]" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#241C19]">
                    {item.name}
                  </p>
                  <p className="truncate text-[13px] text-[#6E5E56]">{item.variantLabel}</p>
                  <p className="tabular-nums mt-1 text-[13px] font-semibold text-[#241C19]">
                    {formatSom(item.unitPrice * item.quantity)}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.cartKey)}
                    aria-label={`${item.name}ni o‘chirish`}
                    className="p-1.5 text-[#6E5E56] hover:text-[#DF1B62]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <div className="flex items-center rounded-lg border border-[#EADFD3] bg-white">
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.cartKey, -1)}
                      aria-label="Kamaytirish"
                      className="taste-btn flex h-9 w-9 items-center justify-center text-[#241C19]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="tabular-nums w-6 text-center text-xs font-semibold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.cartKey, 1)}
                      aria-label="Ko‘paytirish"
                      className="taste-btn flex h-9 w-9 items-center justify-center text-[#241C19]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="taste-surface space-y-2 rounded-2xl p-4 text-[13px] text-[#6E5E56]">
            <div className="flex justify-between">
              <span>Gullar narxi</span>
              <span className="tabular-nums text-[#241C19]">{formatSom(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Yetkazib berish</span>
              <span className="tabular-nums text-[#241C19]">
                {deliveryCost === 0 ? 'Bepul' : formatSom(deliveryCost)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#EADFD3] pt-2 text-sm font-semibold text-[#241C19]">
              <span>Jami to‘lov</span>
              <span className="tabular-nums">{formatSom(total)}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 lg:col-span-7">
          <div className="taste-surface space-y-3.5 rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-[#241C19]">
              Buyurtmachi ma‘lumotlari
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[13px] font-medium text-[#6E5E56]">Ismingiz *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Masalan: Azizbek"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EADFD3] bg-white px-3 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#6E5E56]">
                  Telefon raqamingiz *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EADFD3] bg-white px-3 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-[13px] font-medium text-[#241C19]">
              <input
                type="checkbox"
                checked={isSurprise}
                onChange={(e) => setIsSurprise(e.target.checked)}
                className="h-4 w-4 rounded border-[#EADFD3] accent-[#DF1B62]"
              />
              <span>Boshqa kishiga sovg‘a (Syurpriz yetkazib berish)</span>
            </label>

            {isSurprise && (
              <div className="grid grid-cols-1 gap-3 border-t border-[#EADFD3] pt-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[13px] font-medium text-[#6E5E56]">
                    Qabul qiluvchi ismi
                  </label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="Masalan: Madina"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EADFD3] bg-white px-3 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[#6E5E56]">
                    Qabul qiluvchi telefoni
                  </label>
                  <input
                    type="tel"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="+998 93 000 00 00"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EADFD3] bg-white px-3 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="taste-surface space-y-3.5 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#241C19]">
                Yetkazib berish manzili va vaqti (10:00 – 00:00)
              </h2>
              <span className="rounded-full bg-[#DF1B62]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#DF1B62]">
                Faqat Toshkent shahri
              </span>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#EADFD3] bg-white">
              <iframe
                title="Toshkent xaritasi"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${mapCoords.lng - 0.02}%2C${mapCoords.lat - 0.012}%2C${mapCoords.lng + 0.02}%2C${mapCoords.lat + 0.012}&layer=mapnik&marker=${mapCoords.lat}%2C${mapCoords.lng}`}
                className="h-44 w-full border-0"
                loading="lazy"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EADFD3] bg-[#FBF8F3] px-3 py-2">
                <span className="text-[11px] text-[#6E5E56]">
                  {locationPinned
                    ? `Belgilangan joy: ${mapCoords.lat.toFixed(4)}, ${mapCoords.lng.toFixed(4)}`
                    : 'Xaritada o‘z joyingizni belgilang'}
                </span>
                <button
                  type="button"
                  disabled={locating}
                  onClick={() => {
                    if (!navigator.geolocation) return;
                    setLocating(true);
                    navigator.geolocation.getCurrentPosition(
                      (pos) => {
                        setMapCoords({
                          lat: pos.coords.latitude,
                          lng: pos.coords.longitude,
                        });
                        setLocationPinned(true);
                        setLocating(false);
                      },
                      () => setLocating(false),
                      {enableHighAccuracy: true, timeout: 8000}
                    );
                  }}
                  className="taste-btn rounded-lg bg-[#DF1B62] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#C01453] disabled:opacity-60"
                >
                  {locating ? 'Aniqlanmoqda...' : 'Mening joylashuvimni belgilash'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {deliveryOptions.map((opt) => {
                const active = opt.id === deliveryMethodId;
                const effectivePrice =
                  subtotal >= FREE_DELIVERY_THRESHOLD && opt.id === 'standard-center'
                    ? 0
                    : opt.price;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDeliveryMethodId(opt.id)}
                    className={`taste-btn flex min-h-[48px] items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-[13px] ${
                      active
                        ? 'border-[#DF1B62] bg-[#FCE7EF]/75'
                        : 'border-[#EADFD3] bg-white'
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-[#241C19]">{opt.title}</p>
                      <p className="text-[#6E5E56]">{opt.eta}</p>
                    </div>
                    <span className="tabular-nums font-semibold text-[#241C19]">
                      {effectivePrice === 0 ? 'Bepul' : formatSom(effectivePrice)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[13px] font-medium text-[#6E5E56]">Tuman</label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EADFD3] bg-white px-3 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                >
                  {districts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#6E5E56]">
                  Yetkazish vaqti
                </label>
                <select
                  value={deliverySlot}
                  onChange={(e) => setDeliverySlot(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EADFD3] bg-white px-3 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                >
                  {deliverySlots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#6E5E56]">
                Ko‘cha, uy va xonadon *
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Ko‘cha nomi, uy raqami, mo‘ljal"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EADFD3] bg-white px-3 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#6E5E56]">
                Bepul tabriknoma matni (ixtiyoriy)
              </label>
              <textarea
                rows={2}
                value={cardMessage}
                onChange={(e) => setCardMessage(e.target.value)}
                placeholder="Yurakdan chiqqan iliq tilaklaringiz..."
                className="mt-1 w-full rounded-xl border border-[#EADFD3] bg-white p-3 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
              />
            </div>

            <div>
              <p className="text-[13px] font-medium text-[#6E5E56]">To‘lov turi</p>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(['Click / Payme', 'Naqd (Kuryerga)'] as const).map(
                  (method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`taste-btn min-h-[44px] rounded-xl border px-2 py-1.5 text-xs font-medium ${
                        paymentMethod === method
                          ? 'border-[#D95204] bg-[#D95204] text-white'
                          : 'border-[#EADFD3] bg-white text-[#241C19]'
                      }`}
                    >
                      {method}
                    </button>
                  )
                )}
              </div>
            </div>

            {errorMsg && (
              <p className="rounded-xl border border-[#DF1B62]/40 bg-[#FCE7EF] px-3.5 py-2.5 text-[13px] font-medium text-[#DF1B62]">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="taste-btn flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#DF1B62] px-5 py-3 text-sm font-medium text-white hover:bg-[#C01453] disabled:opacity-60"
            >
              {submitting
                ? 'Buyurtma rasmiylashtirilmoqda...'
                : `Buyurtmani tasdiqlash · ${formatSom(total)}`}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
