import {Check, Flower2, Minus, Plus, Search, X} from 'lucide-react';
import {useMemo, useState} from 'react';
import exclamationMascot from '../assets/images/exclamation_3d_mascot_1796551093281.jpg';
import {
  CATEGORIES,
  formatSom,
  type BouquetCategory,
  type BouquetProduct,
  type BouquetSizeOption,
} from '../data/catalog';

interface CatalogSectionProps {
  products: BouquetProduct[];
  telegramUserFirstName?: string;
  onAddToCart: (product: BouquetProduct, size: BouquetSizeOption, quantity: number) => void;
}

export function CatalogSection({
  products,
  telegramUserFirstName,
  onAddToCart,
}: CatalogSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<BouquetCategory>('Barchasi');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const [activeProduct, setActiveProduct] = useState<BouquetProduct | null>(null);
  const [modalSizeId, setModalSizeId] = useState<string>('');
  const [modalQty, setModalQty] = useState<number>(1);
  const [modalImage, setModalImage] = useState<string>('');

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesCategory =
        selectedCategory === 'Barchasi' || item.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      const haystack = [
        item.name,
        item.subtitle,
        item.description,
        ...item.palette.map((p) => p.name),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [products, selectedCategory, searchQuery]);

  const getActiveSize = (product: BouquetProduct): BouquetSizeOption => {
    const sizeId = selectedSizes[product.id];
    return product.sizes.find((s) => s.id === sizeId) || product.sizes[0];
  };

  const handleQuickAdd = (product: BouquetProduct) => {
    const size = getActiveSize(product);
    onAddToCart(product, size, 1);
    setJustAddedId(product.id);
    setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1500);
  };

  const openModal = (product: BouquetProduct) => {
    const currentSize = getActiveSize(product);
    setActiveProduct(product);
    setModalSizeId(currentSize.id);
    setModalQty(1);
    setModalImage(product.image);
  };

  const activeModalSize = activeProduct
    ? activeProduct.sizes.find((s) => s.id === modalSizeId) || activeProduct.sizes[0]
    : null;

  return (
    <section className="taste-enter mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
      <div
        role="note"
        aria-label="Muhim eslatma"
        className="taste-surface mb-6 flex flex-col items-start gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5"
      >
        <div className="shrink-0 overflow-hidden rounded-2xl border border-[#EADFD3] bg-[#FBF8F3] p-1">
          <img
            src={exclamationMascot}
            alt="Muhim eslatma 3D belgisi"
            referrerPolicy="no-referrer"
            className="h-20 w-20 rounded-xl object-cover sm:h-24 sm:w-24"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold tracking-tight text-[#DF1B62]">
            Muhim:
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[#241C19] sm:text-[15px]">
            Gullar tabiiy bo‘lgani sababli tayyor kompozitsiya rasmda ko‘rsatilganidan biroz farq qilishi mumkin. Mijoz so‘roviga ko‘ra, yetkazib berishdan oldin tayyor buket rasmini yuboramiz.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="taste-surface rounded-2xl px-5 py-4">
          <p className="text-[13px] font-medium text-[#D95204]">
            {telegramUserFirstName
              ? `Salom, ${telegramUserFirstName} · Ish vaqti: 10:00 – 00:00`
              : 'Ish vaqti: 10:00 – 00:00 · 600 000 so‘mdan bepul yetkazish'}
          </p>
          <h1 className="font-display text-balance mt-1 text-3xl font-semibold tracking-tight text-[#241C19] sm:text-4xl">
            Gullar va Mualliflik Buketlari
          </h1>
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5E56]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Gul yoki rang bo‘yicha qidirish..."
            aria-label="Gullar katalogidan qidirish"
            className="taste-surface min-h-[44px] w-full rounded-xl pl-10 pr-4 text-sm text-[#241C19] placeholder:text-[#6E5E56]/80 focus:border-[#DF1B62] focus:outline-none focus:ring-2 focus:ring-[#DF1B62]/20"
          />
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Gul toifalari"
        className="taste-surface mt-5 flex items-center gap-1.5 overflow-x-auto rounded-xl p-1.5"
      >
        {CATEGORIES.map((category) => {
          const isActive = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedCategory(category)}
              className={`taste-btn min-h-[44px] rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DF1B62] ${
                isActive
                  ? 'bg-[#DF1B62] text-white'
                  : 'text-[#6E5E56] hover:bg-[#F4EDE4]/70 hover:text-[#241C19]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {products.length === 0 ? (
        <div className="taste-surface mt-8 rounded-2xl p-10 text-center">
          <Flower2 className="mx-auto h-9 w-9 text-[#DF1B62]" aria-hidden="true" />
          <h2 className="font-display mt-3 text-2xl font-semibold text-[#241C19]">
            Yangi mahsulotlar tez orada qo‘shiladi
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#6E5E56]">
            Tayyor buketlar katalogi yangilanmoqda. Siz yuboradigan gullar rasmlari va
            narxlari shu yerda ko‘rinadi.
          </p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="taste-surface mt-8 rounded-2xl p-10 text-center">
          <Flower2 className="mx-auto h-8 w-8 text-[#DF1B62]" aria-hidden="true" />
          <p className="mt-3 text-base font-medium text-[#241C19]">
            So‘rovingiz bo‘yicha buket topilmadi
          </p>
          <p className="mt-1 text-sm text-[#6E5E56]">
            Barcha toifalarni ko‘rish uchun qidiruvni tozalang.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('Barchasi');
              setSearchQuery('');
            }}
            className="taste-btn mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-[#DF1B62] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#C01453]"
          >
            Barcha gullarni ko‘rsatish
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => {
            const activeSize = getActiveSize(product);
            const isAdded = justAddedId === product.id;

            return (
              <article
                key={product.id}
                className="taste-card group flex flex-col overflow-hidden rounded-2xl"
              >
                <button
                  type="button"
                  onClick={() => openModal(product)}
                  className="relative block w-full overflow-hidden bg-[#F4EDE4] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DF1B62]"
                >
                  {!brokenImages[product.id] ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({...prev, [product.id]: true}))
                      }
                      className="taste-photo aspect-[4/3] w-full object-cover"
                    />
                  ) : (
                    <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-[#F4EDE4] p-6 text-center">
                      <Flower2 className="h-9 w-9 text-[#DF1B62]" aria-hidden="true" />
                      <span className="mt-2 text-sm font-medium text-[#241C19]">
                        {product.name}
                      </span>
                    </div>
                  )}
                </button>

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-2 text-[13px] text-[#6E5E56]">
                    <span>
                      {product.category} <span aria-hidden="true">·</span> {product.deliveryTime}
                    </span>
                    <div
                      className="flex items-center gap-1"
                      aria-label={`Rang uyg‘unligi: ${product.palette.map((p) => p.name).join(', ')}`}
                      title={product.palette.map((p) => p.name).join(' · ')}
                    >
                      {product.palette.map((swatch) => (
                        <span
                          key={swatch.name}
                          className="h-3.5 w-3.5 rounded-full border border-[#EADFD3]"
                          style={{backgroundColor: swatch.hex}}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openModal(product)}
                    className="mt-2 text-left focus-visible:outline-none focus-visible:underline"
                  >
                    <h2 className="font-display line-clamp-1 text-2xl font-semibold leading-snug text-[#241C19]">
                      {product.name}
                    </h2>
                  </button>

                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#6E5E56]">
                    {product.subtitle}
                  </p>

                  {product.sizes.length > 1 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {product.sizes.map((size) => {
                        const selected = size.id === activeSize.id;
                        return (
                          <button
                            key={size.id}
                            type="button"
                            onClick={() =>
                              setSelectedSizes((prev) => ({
                                ...prev,
                                [product.id]: size.id,
                              }))
                            }
                            className={`taste-btn min-h-[40px] rounded-lg px-3 py-1.5 text-[13px] font-medium whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DF1B62] ${
                              selected
                                ? 'bg-[#FFF0E4] text-[#D95204] ring-1 ring-[#D95204]/45'
                                : 'bg-[#F4EDE4] text-[#6E5E56] hover:text-[#241C19]'
                            }`}
                          >
                            {size.label}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#EADFD3] pt-4">
                    <div>
                      {activeSize.originalPrice && activeSize.originalPrice > activeSize.price ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="tabular-nums text-xs text-[#6E5E56] line-through">
                            {formatSom(activeSize.originalPrice)}
                          </span>
                          <span className="rounded-md bg-[#FFF0E4] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#D95204]">
                            {activeSize.discountLabel || '-50%'}
                          </span>
                        </div>
                      ) : null}
                      <p
                        className={`tabular-nums text-base font-semibold ${
                          activeSize.originalPrice && activeSize.originalPrice > activeSize.price
                            ? 'text-[#DF1B62]'
                            : 'text-[#241C19]'
                        }`}
                      >
                        {formatSom(activeSize.price)}
                      </p>
                      <p className="text-[13px] text-[#6E5E56]">{activeSize.stemCount}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleQuickAdd(product)}
                      className={`taste-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DF1B62] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF8F3] ${
                        isAdded
                          ? 'bg-[#D95204]'
                          : 'bg-[#DF1B62] hover:bg-[#C01453]'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>Qo‘shildi</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4" aria-hidden="true" />
                          <span>Savatga</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {activeProduct && activeModalSize && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#241C19]/45 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-title"
          onClick={() => setActiveProduct(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl border border-[#EADFD3] bg-[#FBF8F3] sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="flex flex-col bg-[#F4EDE4] md:col-span-6">
                {!brokenImages[activeProduct.id] ? (
                  <img
                    src={modalImage || activeProduct.image}
                    alt={activeProduct.name}
                    referrerPolicy="no-referrer"
                    className="h-72 w-full flex-1 object-cover md:min-h-[320px]"
                  />
                ) : (
                  <div className="flex h-64 w-full flex-1 items-center justify-center md:h-full">
                    <Flower2 className="h-12 w-12 text-[#DF1B62]" aria-hidden="true" />
                  </div>
                )}

                {activeProduct.gallery && activeProduct.gallery.length > 1 && (
                  <div className="flex gap-2 border-t border-[#EADFD3] bg-[#FBF8F3] p-2.5 overflow-x-auto">
                    {activeProduct.gallery.map((imgUrl, idx) => {
                      const activeThumb = (modalImage || activeProduct.image) === imgUrl;
                      return (
                        <button
                          key={imgUrl}
                          type="button"
                          onClick={() => setModalImage(imgUrl)}
                          aria-label={`${activeProduct.name} ${idx + 1}-rasm`}
                          className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                            activeThumb ? 'border-[#DF1B62]' : 'border-[#EADFD3] opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={imgUrl}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-col p-6 md:col-span-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#D95204] font-medium">
                      {activeProduct.category} · {activeProduct.deliveryTime}
                    </p>
                    <h3
                      id="pdp-title"
                      className="font-display mt-1 text-3xl font-semibold text-[#241C19]"
                    >
                      {activeProduct.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveProduct(null)}
                    aria-label="Oynani yopish"
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#6E5E56] hover:bg-[#F4EDE4] hover:text-[#241C19]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#6E5E56]">
                  {activeProduct.description}
                </p>

                <div className="mt-5">
                  <p className="text-xs font-medium text-[#241C19]">Ranglar uyg‘unligi</p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    {activeProduct.palette.map((swatch) => (
                      <div key={swatch.name} className="flex items-center gap-2 text-xs text-[#6E5E56]">
                        <span
                          className="h-4 w-4 rounded-full border border-[#EADFD3]"
                          style={{backgroundColor: swatch.hex}}
                        />
                        <span>{swatch.name}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-xs font-medium text-[#241C19]">Buket o‘lchamini tanlang</p>
                  <div className="mt-2 grid grid-cols-1 gap-2">
                    {activeProduct.sizes.map((size) => {
                      const isSelected = size.id === activeModalSize.id;
                      return (
                        <button
                          key={size.id}
                          type="button"
                          onClick={() => setModalSizeId(size.id)}
                          className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${
                            isSelected
                              ? 'border-[#DF1B62] bg-[#FCE7EF]/60 text-[#241C19]'
                              : 'border-[#EADFD3] bg-[#F4EDE4]/60 text-[#6E5E56] hover:bg-white'
                          }`}
                        >
                          <span>
                            <span className="font-medium text-[#241C19]">{size.label}</span>{' '}
                            <span className="text-xs text-[#6E5E56]">· {size.stemCount}</span>
                          </span>
                          <span className="flex items-center gap-2">
                            {size.originalPrice && size.originalPrice > size.price ? (
                              <>
                                <span className="rounded-md bg-[#FFF0E4] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#D95204]">
                                  {size.discountLabel || '-50%'}
                                </span>
                                <span className="tabular-nums text-xs text-[#6E5E56] line-through">
                                  {formatSom(size.originalPrice)}
                                </span>
                              </>
                            ) : null}
                            <span
                              className={`tabular-nums font-semibold ${
                                size.originalPrice && size.originalPrice > size.price
                                  ? 'text-[#DF1B62]'
                                  : 'text-[#241C19]'
                              }`}
                            >
                              {formatSom(size.price)}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-3 border-t border-[#EADFD3] pt-5">
                  <div className="flex items-center rounded-xl border border-[#EADFD3] bg-white">
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                      aria-label="Soni kamaytirish"
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-l-xl text-[#241C19] hover:bg-[#F4EDE4]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="tabular-nums w-8 text-center text-sm font-semibold">
                      {modalQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => Math.min(20, q + 1))}
                      aria-label="Soni ko‘paytirish"
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-xl text-[#241C19] hover:bg-[#F4EDE4]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(activeProduct, activeModalSize, modalQty);
                      setActiveProduct(null);
                    }}
                    className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[#DF1B62] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#C01453]"
                  >
                    <span className="tabular-nums">
                      Savatga qo‘shish · {formatSom(activeModalSize.price * modalQty)}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
