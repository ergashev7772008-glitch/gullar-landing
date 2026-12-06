import {
  Bell,
  CheckCircle2,
  Lock,
  Percent,
  Plus,
  ShieldCheck,
  Trash2,
  Truck,
  XCircle,
} from 'lucide-react';
import {useState} from 'react';
import {
  CATEGORIES,
  formatSom,
  type BouquetProduct,
  type FlowerOrder,
  type OrderStatus,
} from '../data/catalog';

interface AdminPanelProps {
  products: BouquetProduct[];
  orders: FlowerOrder[];
  onProductCreated: (product: BouquetProduct) => void;
  onProductUpdated: (product: BouquetProduct) => void;
  onProductDeleted: (productId: string) => void;
  onAdvanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => Promise<void>;
  onBackToShop: () => void;
}

type AdminSection = 'orders' | 'add-product' | 'discounts' | 'notifications';

const PRESET_IMAGES = [
  '/assets/aistudio/IMAGE_2026-12-06_15_10_19_86db761b.jpg',
  '/assets/aistudio/IMAGE_2026-12-06_15_08_13_e73f3ca2.jpg',
  '/assets/aistudio/IMAGE_2026-12-06_15_08_15_fb759334.jpg',
  '/assets/aistudio/IMAGE_2026-12-06_15_08_19_42c122f6.jpg',
  '/assets/aistudio/IMAGE_2026-12-06_15_09_31_c26ce092.jpg',
  '/assets/aistudio/IMAGE_2026-12-06_15_09_43_c26ce092.jpg',
  '/assets/aistudio/IMAGE_2026-12-06_15_34_33_5efacddb.jpg',
  '/assets/aistudio/IMAGE_2026-12-06_15_35_13_2b82b1f1.jpg',
];

const STATUS_BADGE: Record<OrderStatus, string> = {
  'Qabul qilindi': 'bg-amber-100 text-amber-800 border-amber-200',
  'Yig‘ilmoqda': 'bg-blue-100 text-blue-800 border-blue-200',
  'Yo‘lda': 'bg-purple-100 text-purple-800 border-purple-200',
  'Topshirildi': 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

const NEXT_STATUS: Partial<Record<OrderStatus, {label: string; next: OrderStatus}>> = {
  'Qabul qilindi': {label: 'Qabul qilish (Yig‘ishga o‘tkazish)', next: 'Yig‘ilmoqda'},
  'Yig‘ilmoqda': {label: 'Kuryerga berish (Yo‘lda)', next: 'Yo‘lda'},
  'Yo‘lda': {label: 'Topshirildi deb belgilash', next: 'Topshirildi'},
};

export function AdminPanel({
  products,
  orders,
  onProductCreated,
  onProductUpdated,
  onProductDeleted,
  onAdvanceOrderStatus,
  onBackToShop,
}: AdminPanelProps) {
  const [isUnlocked, setIsUnlocked] = useState<boolean>(
    () => sessionStorage.getItem('sofia_admin_unlocked') === '1'
  );
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [section, setSection] = useState<AdminSection>('orders');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Add product form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[1] || 'Atirgullar');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stemCount, setStemCount] = useState('15 dona');
  const [image, setImage] = useState(PRESET_IMAGES[0]);
  const [discountPercent, setDiscountPercent] = useState('0');
  const [submitting, setSubmitting] = useState(false);

  // Discount editing state
  const [discountDrafts, setDiscountDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  // Notification recipient state
  const [notifyRecipient, setNotifyRecipient] = useState<string>(
    () => localStorage.getItem('sofia_notify_recipient') || ''
  );

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price || Number(price) <= 0) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          name: name.trim(),
          category,
          subtitle: subtitle.trim(),
          description: description.trim(),
          price: Number(price),
          stemCount: stemCount.trim(),
          image: image.trim(),
          discountPercent: Number(discountPercent || 0),
        }),
      });
      const data = (await res.json()) as {product?: BouquetProduct; error?: string};
      if (res.ok && data.product) {
        onProductCreated(data.product);
        setName('');
        setSubtitle('');
        setDescription('');
        setPrice('');
        setDiscountPercent('0');
        showToast(`"${data.product.name}" katalogga qo‘shildi!`);
        setSection('discounts');
      } else {
        showToast(data.error || 'Xatolik yuz berdi');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveDiscount = async (productId: string, pct: number) => {
    const clamped = Math.max(0, Math.min(90, Math.round(pct)));
    setBusyId(productId);
    try {
      const res = await fetch(`/api/products/${productId}/discount`, {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({discountPercent: clamped}),
      });
      if (res.ok) {
        const data = (await res.json()) as {product?: BouquetProduct};
        if (data.product) {
          onProductUpdated(data.product);
          showToast(
            clamped > 0
              ? `${data.product.name} uchun ${clamped}% skidka qo‘yildi`
              : `${data.product.name} skidkasi olib tashlandi`
          );
          return;
        }
      }
    } catch {
      // Fallback to local update
    } finally {
      setBusyId(null);
    }

    const existing = products.find((p) => p.id === productId);
    if (existing) {
      onProductUpdated({...existing, discountPercent: clamped});
      showToast(
        clamped > 0
          ? `${existing.name} uchun ${clamped}% skidka qo‘yildi`
          : `${existing.name} skidkasi olib tashlandi`
      );
    }
  };

  const handleDeleteProduct = async (productId: string, productName: string) => {
    setBusyId(productId);
    try {
      const res = await fetch(`/api/products/${productId}`, {method: 'DELETE'});
      if (res.ok) {
        onProductDeleted(productId);
        showToast(`"${productName}" o‘chirildi`);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcodeInput.trim() === 'admin 1234') {
      sessionStorage.setItem('sofia_admin_unlocked', '1');
      setIsUnlocked(true);
      setAuthError(null);
    } else {
      setAuthError('Kod noto‘g‘ri. Qaytadan urinib ko‘ring.');
    }
  };

  if (!isUnlocked) {
    return (
      <section className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="taste-surface rounded-2xl p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DF1B62]/10 text-[#DF1B62]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-xl font-semibold text-[#241C19]">
            Admin Panelga kirish
          </h1>
          <p className="mt-1 text-xs text-[#6E5E56]">
            Davom etish uchun maxsus kodni kiriting
          </p>
          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <input
              type="password"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder="Kodni kiriting..."
              autoFocus
              className="w-full rounded-xl border border-[#EADFD3] bg-white px-4 py-2.5 text-center text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
            />
            {authError && (
              <p className="text-xs font-medium text-red-600">{authError}</p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onBackToShop}
                className="taste-btn flex-1 rounded-xl border border-[#EADFD3] bg-white px-4 py-2.5 text-sm font-medium text-[#241C19] hover:bg-[#F4EDE4]"
              >
                Orqaga
              </button>
              <button
                type="submit"
                className="taste-btn flex-1 rounded-xl bg-[#DF1B62] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C01453]"
              >
                Kirish
              </button>
            </div>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="taste-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EADFD3] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DF1B62]/10 text-[#DF1B62]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-semibold text-[#241C19] sm:text-2xl">
                Admin Panel
              </h1>
              <p className="text-xs text-[#6E5E56]">
                Zakazlarni qabul qilish, yangi mahsulot qo‘shish va skidka boshqaruvi
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToShop}
            className="taste-btn rounded-xl border border-[#EADFD3] bg-white px-4 py-2 text-sm font-medium text-[#241C19] hover:bg-[#F4EDE4]"
          >
            Do‘konga qaytish
          </button>
        </div>

        {statusMessage && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => setSection('orders')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold sm:text-sm transition-colors ${
              section === 'orders'
                ? 'bg-[#DF1B62] text-white'
                : 'border border-[#EADFD3] bg-white text-[#241C19] hover:bg-[#F4EDE4]'
            }`}
          >
            <Truck className="h-4 w-4" />
            <span>Zakazlar ({orders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('add-product')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold sm:text-sm transition-colors ${
              section === 'add-product'
                ? 'bg-[#DF1B62] text-white'
                : 'border border-[#EADFD3] bg-white text-[#241C19] hover:bg-[#F4EDE4]'
            }`}
          >
            <Plus className="h-4 w-4" />
            <span>Yangi mahsulot</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('discounts')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold sm:text-sm transition-colors ${
              section === 'discounts'
                ? 'bg-[#DF1B62] text-white'
                : 'border border-[#EADFD3] bg-white text-[#241C19] hover:bg-[#F4EDE4]'
            }`}
          >
            <Percent className="h-4 w-4" />
            <span>Skidka ({products.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('notifications')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold sm:text-sm transition-colors ${
              section === 'notifications'
                ? 'bg-[#DF1B62] text-white'
                : 'border border-[#EADFD3] bg-white text-[#241C19] hover:bg-[#F4EDE4]'
            }`}
          >
            <Bell className="h-4 w-4" />
            <span>Bildirishnoma</span>
          </button>
        </div>

        {/* 1. ORDERS SECTION */}
        {section === 'orders' && (
          <div className="mt-6 space-y-4">
            {orders.length === 0 ? (
              <div className="rounded-2xl border border-[#EADFD3] bg-white/70 p-8 text-center">
                <Truck className="mx-auto h-8 w-8 text-[#6E5E56]" />
                <p className="mt-2 text-sm font-medium text-[#241C19]">
                  Hozircha yangi zakazlar yo‘q
                </p>
              </div>
            ) : (
              orders.map((order) => {
                const nextAction = NEXT_STATUS[order.status];
                const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcodeInput.trim() === 'admin 1234') {
      sessionStorage.setItem('sofia_admin_unlocked', '1');
      setIsUnlocked(true);
      setAuthError(null);
    } else {
      setAuthError('Kod noto‘g‘ri. Qaytadan urinib ko‘ring.');
    }
  };

  if (!isUnlocked) {
    return (
      <section className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="taste-surface rounded-2xl p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DF1B62]/10 text-[#DF1B62]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-xl font-semibold text-[#241C19]">
            Admin Panelga kirish
          </h1>
          <p className="mt-1 text-xs text-[#6E5E56]">
            Davom etish uchun maxsus kodni kiriting
          </p>
          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <input
              type="password"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder="Kodni kiriting..."
              autoFocus
              className="w-full rounded-xl border border-[#EADFD3] bg-white px-4 py-2.5 text-center text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
            />
            {authError && (
              <p className="text-xs font-medium text-red-600">{authError}</p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onBackToShop}
                className="taste-btn flex-1 rounded-xl border border-[#EADFD3] bg-white px-4 py-2.5 text-sm font-medium text-[#241C19] hover:bg-[#F4EDE4]"
              >
                Orqaga
              </button>
              <button
                type="submit"
                className="taste-btn flex-1 rounded-xl bg-[#DF1B62] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C01453]"
              >
                Kirish
              </button>
            </div>
          </form>
        </div>
      </section>
    );
  }

  return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-[#EADFD3] bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#241C19]">
                            {order.orderNumber}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[order.status]}`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#241C19]">
                          {order.customerName} · {order.customerPhone}
                        </p>
                        <p className="text-xs text-[#6E5E56]">
                          {order.district}, {order.address} · {order.deliverySlot}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-bold text-[#DF1B62] tabular-nums">
                          {formatSom(order.total)}
                        </p>
                        <p className="text-xs text-[#6E5E56]">{order.createdAt}</p>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1 border-t border-[#F4EDE4] pt-2.5 text-xs text-[#6E5E56]">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>
                            {item.name} ({item.variantLabel}) × {item.quantity}
                          </span>
                          <span className="tabular-nums font-medium text-[#241C19]">
                            {formatSom(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {nextAction && (
                      <div className="mt-3 flex justify-end border-t border-[#F4EDE4] pt-3">
                        <button
                          type="button"
                          onClick={() => onAdvanceOrderStatus(order.id, nextAction.next)}
                          className="taste-btn rounded-xl bg-[#DF1B62] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C01453]"
                        >
                          {nextAction.label}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* 2. ADD PRODUCT SECTION */}
        {section === 'add-product' && (
          <form onSubmit={handleCreateProduct} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E5E56]">
                  Mahsulot nomi *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masalan: Pushti Pion Buketi"
                  className="w-full rounded-xl border border-[#EADFD3] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E5E56]">
                  Kategoriya
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-[#EADFD3] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                >
                  {CATEGORIES.filter((c) => c !== 'Barchasi').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E5E56]">
                  Narxi (so‘m) *
                </label>
                <input
                  type="number"
                  required
                  min={1000}
                  step={1000}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="450000"
                  className="w-full rounded-xl border border-[#EADFD3] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E5E56]">
                  Skidka (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-[#EADFD3] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E5E56]">
                  Qisqa sarlavha
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Yangi mualliflik guldastasi"
                  className="w-full rounded-xl border border-[#EADFD3] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E5E56]">
                  Gullar soni
                </label>
                <input
                  type="text"
                  value={stemCount}
                  onChange={(e) => setStemCount(e.target.value)}
                  placeholder="15 dona"
                  className="w-full rounded-xl border border-[#EADFD3] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#6E5E56]">
                Tavsif
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Guldasta tarkibi va o‘rami haqida..."
                className="w-full rounded-xl border border-[#EADFD3] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#6E5E56]">
                Rasm tanlang yoki URL kiriting
              </label>
              <input
                type="text"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                className="mb-2 w-full rounded-xl border border-[#EADFD3] bg-white px-3.5 py-2 text-xs text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
              />
              <div className="flex gap-2 overflow-x-auto pb-1">
                {PRESET_IMAGES.map((imgUrl) => (
                  <button
                    key={imgUrl}
                    type="button"
                    onClick={() => setImage(imgUrl)}
                    className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 ${
                      image === imgUrl ? 'border-[#DF1B62]' : 'border-transparent'
                    }`}
                  >
                    <img src={imgUrl} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="taste-btn w-full rounded-xl bg-[#DF1B62] px-5 py-3 text-sm font-semibold text-white hover:bg-[#C01453] disabled:opacity-60"
            >
              {submitting ? 'Saqlanmoqda...' : 'Mahsulotni qo‘shish'}
            </button>
          </form>
        )}

        {/* 3. DISCOUNTS SECTION */}
        {section === 'discounts' && (
          <div className="mt-6 space-y-3">
            {products.map((product) => {
              const currentPct = product.discountPercent || 0;
              const draft = discountDrafts[product.id] ?? String(currentPct);
              const basePrice = product.sizes[0]?.price || 0;
              const discountedPrice =
                currentPct > 0 ? Math.round(basePrice * (1 - currentPct / 100)) : basePrice;

              const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcodeInput.trim() === 'admin 1234') {
      sessionStorage.setItem('sofia_admin_unlocked', '1');
      setIsUnlocked(true);
      setAuthError(null);
    } else {
      setAuthError('Kod noto‘g‘ri. Qaytadan urinib ko‘ring.');
    }
  };

  if (!isUnlocked) {
    return (
      <section className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="taste-surface rounded-2xl p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DF1B62]/10 text-[#DF1B62]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-xl font-semibold text-[#241C19]">
            Admin Panelga kirish
          </h1>
          <p className="mt-1 text-xs text-[#6E5E56]">
            Davom etish uchun maxsus kodni kiriting
          </p>
          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <input
              type="password"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder="Kodni kiriting..."
              autoFocus
              className="w-full rounded-xl border border-[#EADFD3] bg-white px-4 py-2.5 text-center text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
            />
            {authError && (
              <p className="text-xs font-medium text-red-600">{authError}</p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onBackToShop}
                className="taste-btn flex-1 rounded-xl border border-[#EADFD3] bg-white px-4 py-2.5 text-sm font-medium text-[#241C19] hover:bg-[#F4EDE4]"
              >
                Orqaga
              </button>
              <button
                type="submit"
                className="taste-btn flex-1 rounded-xl bg-[#DF1B62] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C01453]"
              >
                Kirish
              </button>
            </div>
          </form>
        </div>
      </section>
    );
  }

  return (
                <div
                  key={product.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EADFD3] bg-white p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-14 w-14 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-sm text-[#241C19]">
                        {product.name}
                      </p>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-[#DF1B62] tabular-nums">
                          {formatSom(discountedPrice)}
                        </span>
                        {currentPct > 0 && (
                          <span className="text-[#6E5E56] line-through tabular-nums">
                            {formatSom(basePrice)}
                          </span>
                        )}
                        {currentPct > 0 && (
                          <span className="rounded-full bg-[#DF1B62]/10 px-2 py-0.5 font-semibold text-[#DF1B62]">
                            -{currentPct}%
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={90}
                      value={draft}
                      onChange={(e) =>
                        setDiscountDrafts((prev) => ({
                          ...prev,
                          [product.id]: e.target.value,
                        }))
                      }
                      className="w-16 rounded-lg border border-[#EADFD3] px-2 py-1.5 text-center text-sm font-medium text-[#241C19]"
                    />
                    <span className="text-xs text-[#6E5E56]">%</span>
                    <button
                      type="button"
                      disabled={busyId === product.id}
                      onClick={() => handleSaveDiscount(product.id, Number(draft || 0))}
                      className="taste-btn rounded-xl bg-[#241C19] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#3A2E2A]"
                    >
                      Saqlash
                    </button>
                    {currentPct > 0 && (
                      <button
                        type="button"
                        disabled={busyId === product.id}
                        onClick={() => handleSaveDiscount(product.id, 0)}
                        title="Skidkani olib tashlash"
                        className="rounded-xl border border-[#EADFD3] p-1.5 text-[#6E5E56] hover:text-[#DF1B62]"
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === product.id}
                      onClick={() => handleDeleteProduct(product.id, product.name)}
                      title="Mahsulotni o‘chirish"
                      className="rounded-xl border border-[#EADFD3] p-1.5 text-[#6E5E56] hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 4. NOTIFICATIONS SECTION */}
        {section === 'notifications' && (
          <div className="mt-6 rounded-2xl border border-[#EADFD3] bg-white p-5">
            <h2 className="text-sm font-semibold text-[#241C19]">
              Yangi zakaz bildirishnomasi (Uvedomleniye)
            </h2>
            <p className="mt-1 text-xs text-[#6E5E56]">
              Yangi buyurtma tushganda xabar yuboriladigan mas’ul shaxsning Telegram
              username yoki Chat ID sini kiriting.
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={notifyRecipient}
                onChange={(e) => setNotifyRecipient(e.target.value)}
                placeholder="@username yoki Telegram Chat ID"
                className="flex-1 rounded-xl border border-[#EADFD3] bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#DF1B62] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem('sofia_notify_recipient', notifyRecipient.trim());
                  showToast(
                    notifyRecipient.trim()
                      ? `Bildirishnoma qabul qiluvchi saqlandi: ${notifyRecipient.trim()}`
                      : 'Bildirishnoma qabul qiluvchi tozalandi'
                  );
                }}
                className="taste-btn rounded-xl bg-[#DF1B62] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C01453]"
              >
                Saqlash
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
