import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  MapPin,
  PackageCheck,
  Truck,
} from 'lucide-react';
import {useEffect, useState} from 'react';
import {
  formatSom,
  type DeliveryOption,
  type FlowerOrder,
  type OrderStatus,
} from '../data/catalog';

interface OrdersAndDeliveryViewProps {
  deliveryOptions: DeliveryOption[];
  orders: FlowerOrder[];
  onAdvanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => Promise<void>;
}

interface BotStatusInfo {
  configured: boolean;
  botUsername: string | null;
  miniAppUrl: string;
  isPrivateDevUrl?: boolean;
  database?: {
    engine: string;
    fileName: string;
    ordersCount: number;
    bouquetsCount: number;
    usersCount: number;
  };
  botFatherCommands: string[];
}

const ORDER_STEPS: Array<{status: OrderStatus; label: string; desc: string}> = [
  {status: 'Qabul qilindi', label: 'Qabul qilindi', desc: 'Buyurtma tasdiqlandi'},
  {status: 'Florist tayyorlamoqda', label: 'Floristda', desc: 'Yangi gullar yig‘ilmoqda'},
  {status: "Kuryer yo'lda", label: 'Yo‘lda', desc: 'Maxsus gul transportida'},
  {status: 'Yetkazib berildi', label: 'Yetkazildi', desc: 'Oluvchiga topshirildi'},
];

export function OrdersAndDeliveryView({
  deliveryOptions,
  orders,
  onAdvanceOrderStatus,
}: OrdersAndDeliveryViewProps) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [showBotSetup, setShowBotSetup] = useState(true);
  const [botStatus, setBotStatus] = useState<BotStatusInfo | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [savingUrl, setSavingUrl] = useState(false);
  const [urlFeedback, setUrlFeedback] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/bot/status')
      .then((res) => res.json())
      .then((data: BotStatusInfo) => {
        setBotStatus(data);
        if (!data.isPrivateDevUrl) {
          setCustomUrlInput(data.miniAppUrl);
        }
      })
      .catch(() => {});
  }, []);

  const activeOrder =
    orders.find((o) => o.id === selectedOrderId) || orders[0] || null;

  const currentStepIndex = activeOrder
    ? ORDER_STEPS.findIndex((s) => s.status === activeOrder.status)
    : -1;

  const nextStatus =
    activeOrder && currentStepIndex >= 0 && currentStepIndex < ORDER_STEPS.length - 1
      ? ORDER_STEPS[currentStepIndex + 1].status
      : null;

  const handleAdvance = async () => {
    if (!activeOrder || !nextStatus) return;
    setUpdatingId(activeOrder.id);
    try {
      await onAdvanceOrderStatus(activeOrder.id, nextStatus);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCopy = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleSaveMiniAppUrl = async () => {
    setUrlFeedback(null);
    setSavingUrl(true);
    try {
      const res = await fetch('/api/bot/miniapp-url', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({url: customUrlInput}),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        miniAppUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setUrlFeedback(data.error || 'Havolani ulashda xatolik yuz berdi.');
        return;
      }
      setBotStatus((prev) =>
        prev
          ? {
              ...prev,
              miniAppUrl: data.miniAppUrl || customUrlInput,
              isPrivateDevUrl: false,
            }
          : prev
      );
      setUrlFeedback('Mini App havolasi @sof1aflowers_bot ga muvaffaqiyatli ulandi.');
    } catch {
      setUrlFeedback('Serverga ulanishda xatolik.');
    } finally {
      setSavingUrl(false);
    }
  };

  return (
    <section className="taste-enter mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="taste-surface max-w-xl rounded-2xl px-5 py-4">
        <p className="text-[13px] font-medium text-[#D95204]">
          SOFIA FLOWERS · Ish vaqti: 10:00 – 00:00
        </p>
        <h1 className="font-display text-balance mt-1 text-3xl font-semibold tracking-tight text-[#241C19] sm:text-4xl">
          Buyurtmalar va Yetkazib Berish
        </h1>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="taste-surface rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EADFD3] pb-4">
              <div>
                <p className="text-[13px] text-[#6E5E56]">Faol buyurtma holati</p>
                <h2 className="font-display mt-0.5 text-2xl font-semibold text-[#241C19]">
                  {activeOrder ? `Buyurtma #${activeOrder.orderNumber}` : 'Buyurtmalar'}
                </h2>
              </div>

              {orders.length > 1 && (
                <select
                  aria-label="Buyurtmani tanlash"
                  value={activeOrder?.id || ''}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-[#EADFD3] bg-white px-3 py-1.5 text-[13px] font-medium text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                >
                  {orders.map((ord) => (
                    <option key={ord.id} value={ord.id}>
                      #{ord.orderNumber} · {ord.customerName}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {!activeOrder ? (
              <p className="py-8 text-center text-sm text-[#6E5E56]">
                Hozircha buyurtmalar mavjud emas.
              </p>
            ) : (
              <>
                <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {ORDER_STEPS.map((step, idx) => {
                    const isCompleted = idx <= currentStepIndex;
                    const isCurrent = idx === currentStepIndex;
                    return (
                      <div
                        key={step.status}
                        className={`rounded-xl border p-3 transition-colors ${
                          isCurrent
                            ? 'border-[#DF1B62] bg-[#FCE7EF]/75'
                            : isCompleted
                            ? 'border-[#EADFD3] bg-[#F4EDE4]/85'
                            : 'border-[#EADFD3]/70 bg-white/75 opacity-70'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2
                            className={`h-4 w-4 shrink-0 ${
                              isCurrent
                                ? 'text-[#DF1B62]'
                                : isCompleted
                                ? 'text-[#D95204]'
                                : 'text-[#6E5E56]'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="text-[13px] font-semibold text-[#241C19]">
                            {step.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-snug text-[#6E5E56]">
                          {step.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl bg-[#F4EDE4]/90 p-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[13px] text-[#6E5E56]">Buyurtmachi va Manzil</p>
                    <p className="mt-1 text-sm font-medium text-[#241C19]">
                      {activeOrder.customerName} · {activeOrder.customerPhone}
                    </p>
                    <p className="mt-0.5 text-[13px] text-[#6E5E56]">
                      {activeOrder.district}, {activeOrder.address}
                    </p>
                    {activeOrder.isSurprise && activeOrder.recipientName && (
                      <p className="mt-1.5 text-[13px] font-medium text-[#DF1B62]">
                        Syurpriz oluvchi: {activeOrder.recipientName} ({activeOrder.recipientPhone})
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="text-[13px] text-[#6E5E56]">Yetkazish va To‘lov</p>
                    <p className="mt-1 text-sm font-medium text-[#241C19]">
                      {activeOrder.deliveryMethodTitle}
                    </p>
                    <p className="mt-0.5 text-[13px] text-[#6E5E56]">
                      {activeOrder.deliverySlot} · {activeOrder.paymentMethod}
                    </p>
                    <p className="tabular-nums mt-1.5 text-sm font-semibold text-[#241C19]">
                      Jami: {formatSom(activeOrder.total)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-[13px] text-[#6E5E56]">
                    Tarkibi:{' '}
                    <span className="font-medium text-[#241C19]">
                      {activeOrder.items
                        .map((i) => `${i.name} (${i.quantity}×)`)
                        .join(', ')}
                    </span>
                  </div>

                  {nextStatus ? (
                    <button
                      type="button"
                      disabled={updatingId === activeOrder.id}
                      onClick={handleAdvance}
                      className="taste-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DF1B62] bg-white px-4 py-2 text-[13px] font-medium text-[#DF1B62] hover:bg-[#DF1B62] hover:text-white disabled:opacity-50"
                    >
                      <PackageCheck className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {updatingId === activeOrder.id
                          ? 'Yangilanmoqda...'
                          : `Keyingi bosqich: ${nextStatus}`}
                      </span>
                    </button>
                  ) : (
                    <span className="text-[13px] font-medium text-[#D95204]">
                      Buyurtma yetkazib berildi
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="space-y-3">
            {deliveryOptions.map((opt) => (
              <div
                key={opt.id}
                className="taste-surface flex items-start justify-between gap-4 rounded-2xl p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF0E4] text-[#D95204]">
                    {opt.id === 'pickup' ? (
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Truck className="h-4 w-4" aria-hidden="true" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#241C19]">{opt.title}</p>
                    <p className="mt-0.5 text-[13px] text-[#6E5E56]">{opt.subtitle}</p>
                    <p className="mt-1 inline-flex items-center gap-1 text-[13px] font-medium text-[#DF1B62]">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{opt.eta}</span>
                    </p>
                  </div>
                </div>
                <span className="tabular-nums whitespace-nowrap text-sm font-semibold text-[#241C19]">
                  {opt.price === 0 ? 'Bepul' : formatSom(opt.price)}
                </span>
              </div>
            ))}
          </div>

          <div className="taste-surface rounded-2xl">
            <button
              type="button"
              onClick={() => setShowBotSetup((v) => !v)}
              className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-left text-[13px] font-semibold text-[#241C19]"
            >
              <span>
                Telegram Bot ulash sozlamalari{' '}
                {botStatus?.configured && botStatus.botUsername
                  ? `(@${botStatus.botUsername})`
                  : ''}
              </span>
              {showBotSetup ? (
                <ChevronUp className="h-4 w-4 text-[#6E5E56]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#6E5E56]" />
              )}
            </button>

            {showBotSetup && (
              <div className="space-y-3 border-t border-[#EADFD3] p-4">
                <div>
                  <p className="text-xs text-[#6E5E56]">
                    @BotFather da Mini App (WebApp) havolasi:
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-2 rounded-xl border border-[#EADFD3] bg-white px-3 py-2">
                    <code className="truncate text-xs text-[#241C19]">
                      {botStatus?.miniAppUrl || window.location.origin}
                    </code>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy('url', botStatus?.miniAppUrl || window.location.origin)
                      }
                      className="taste-btn inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[#DF1B62] hover:bg-[#FCE7EF]"
                    >
                      {copiedKey === 'url' ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Nusxalandi</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Nusxalash</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                {botStatus?.database && (
                  <div className="rounded-xl border border-[#EADFD3] bg-[#F4EDE4]/85 p-3 text-xs text-[#6E5E56]">
                    <p className="font-semibold text-[#241C19]">
                      Mahalliy ma‘lumotlar bazasi: {botStatus.database.fileName}
                    </p>
                    <p className="tabular-nums mt-0.5">
                      {botStatus.database.bouquetsCount} ta buket ·{' '}
                      {botStatus.database.ordersCount} ta buyurtma ·{' '}
                      {botStatus.database.usersCount} ta Telegram foydalanuvchi
                    </p>
                  </div>
                )}
                {botStatus?.isPrivateDevUrl && (
                  <p className="rounded-xl border border-[#D95204]/30 bg-[#FFF0E4] p-2.5 text-xs leading-relaxed text-[#241C19]">
                    Hozirgi <code className="font-medium">ais-dev-*</code> manzil faqat
                    Google hisobingiz uchun yopiq ko‘rinishda ochiladi, shu sabab Telegram
                    ichida <strong>403 xatosi</strong> chiqadi. Ochiq{' '}
                    <code className="font-medium">https://</code> havolangizni quyiga
                    kiriting:
                  </p>
                )}

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#6E5E56]">
                    Ommaviy Mini App HTTPS havolasini botga ulash:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={customUrlInput}
                      onChange={(e) => setCustomUrlInput(e.target.value)}
                      placeholder="https://sizning-havolangiz.trycloudflare.com"
                      className="min-h-[44px] flex-1 rounded-xl border border-[#EADFD3] bg-white px-3 text-xs text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={savingUrl || !customUrlInput.trim()}
                      onClick={handleSaveMiniAppUrl}
                      className="taste-btn min-h-[44px] whitespace-nowrap rounded-xl bg-[#DF1B62] px-3.5 text-xs font-medium text-white hover:bg-[#C01453] disabled:opacity-50"
                    >
                      {savingUrl ? 'Ulanmoqda...' : 'Botga ulash'}
                    </button>
                  </div>
                  {urlFeedback && (
                    <p className="text-xs font-medium text-[#DF1B62]">{urlFeedback}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
