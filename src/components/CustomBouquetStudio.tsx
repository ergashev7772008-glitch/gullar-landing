import {Check, Minus, Plus} from 'lucide-react';
import {useMemo, useState} from 'react';
import {
  formatSom,
  type CustomFlowerStem,
  type CustomWrappingOption,
} from '../data/catalog';

interface CustomBouquetStudioProps {
  stems: CustomFlowerStem[];
  wrappings: CustomWrappingOption[];
  onAddCustomBouquet: (payload: {
    name: string;
    variantLabel: string;
    unitPrice: number;
    image: string;
  }) => void;
}

export function CustomBouquetStudio({
  stems,
  wrappings,
  onAddCustomBouquet,
}: CustomBouquetStudioProps) {
  const [stemCounts, setStemCounts] = useState<Record<string, number>>({
    'stem-rose-blush': 5,
    'stem-peony': 3,
    'stem-eucalyptus': 3,
  });
  const [wrappingId, setWrappingId] = useState<string>(wrappings[0]?.id || 'wrap-linen');
  const [addedFeedback, setAddedFeedback] = useState(false);

  const selectedWrapping =
    wrappings.find((w) => w.id === wrappingId) || wrappings[0];

  const {totalStems, stemsCost, summaryParts, activeSwatches} = useMemo(() => {
    let count = 0;
    let cost = 0;
    const parts: string[] = [];
    const swatches: Array<{name: string; hex: string}> = [];

    for (const stem of stems) {
      const qty = stemCounts[stem.id] || 0;
      if (qty > 0) {
        count += qty;
        cost += qty * stem.pricePerStem;
        parts.push(`${qty}× ${stem.name.split(' (')[0]}`);
        swatches.push({name: stem.name, hex: stem.swatchHex});
      }
    }
    return {
      totalStems: count,
      stemsCost: cost,
      summaryParts: parts,
      activeSwatches: swatches,
    };
  }, [stems, stemCounts]);

  const totalPrice = stemsCost + (selectedWrapping?.price || 0);

  const adjustStem = (id: string, delta: number) => {
    setStemCounts((prev) => {
      const next = Math.max(0, Math.min(35, (prev[id] || 0) + delta));
      return {...prev, [id]: next};
    });
  };

  const handleAdd = () => {
    if (totalStems === 0 || !selectedWrapping) return;
    onAddCustomBouquet({
      name: 'Mualliflik Buketi (Shaxsiy tanlov)',
      variantLabel: `${totalStems} dona gul · ${selectedWrapping.name}`,
      unitPrice: totalPrice,
      image: '/src/assets/images/hero_floral_atelier_1796546181315.jpg',
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1600);
  };

  return (
    <section className="taste-enter mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="taste-surface max-w-2xl rounded-2xl px-5 py-4">
        <p className="text-[13px] font-medium text-[#D95204]">
          Shaxsiy floristika · O‘z didingizga mos tarkib
        </p>
        <h1 className="font-display text-balance mt-1 text-3xl font-semibold tracking-tight text-[#241C19] sm:text-4xl">
          O‘z Buketingizni Yig‘ing
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#6E5E56]">
          Gul navlari va sonini tanlang, mos o‘ram qog‘ozini belgilang — floristlarimiz
          buketingizni yig‘ib berishadi.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="taste-surface rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-[#241C19]">
              01. Gullar va ko‘katlarni tanlang
            </h2>

            <div className="mt-4 divide-y divide-[#EADFD3]">
              {stems.map((stem) => {
                const qty = stemCounts[stem.id] || 0;
                return (
                  <div
                    key={stem.id}
                    className="flex items-center justify-between gap-4 py-3.5 first:pt-1 last:pb-1"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="h-6 w-6 shrink-0 rounded-full border border-[#EADFD3]"
                        style={{backgroundColor: stem.swatchHex}}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#241C19]">
                          {stem.name}
                        </p>
                        <p className="tabular-nums text-[13px] text-[#6E5E56]">
                          {stem.origin} · {formatSom(stem.pricePerStem)} / dona
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center rounded-xl border border-[#EADFD3] bg-white">
                      <button
                        type="button"
                        onClick={() => adjustStem(stem.id, -1)}
                        aria-label={`${stem.name} sonini kamaytirish`}
                        className="taste-btn flex min-h-[44px] min-w-[44px] items-center justify-center rounded-l-xl text-[#241C19] hover:bg-[#F4EDE4]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="tabular-nums w-8 text-center text-sm font-semibold text-[#241C19]">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustStem(stem.id, 1)}
                        aria-label={`${stem.name} sonini ko‘paytirish`}
                        className="taste-btn flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-xl text-[#241C19] hover:bg-[#F4EDE4]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="taste-surface rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-[#241C19]">
              02. O‘ram qog‘ozi va lenta
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {wrappings.map((wrap) => {
                const isSelected = wrap.id === wrappingId;
                return (
                  <button
                    key={wrap.id}
                    type="button"
                    onClick={() => setWrappingId(wrap.id)}
                    className={`taste-btn flex min-h-[76px] flex-col justify-between rounded-xl border p-3.5 text-left ${
                      isSelected
                        ? 'border-[#DF1B62] bg-[#FCE7EF]/75'
                        : 'border-[#EADFD3] bg-[#F4EDE4]/75 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#EADFD3]"
                        style={{backgroundColor: wrap.swatchHex}}
                        aria-hidden="true"
                      />
                      <span className="text-[13px] font-semibold text-[#241C19]">
                        {wrap.name}
                      </span>
                    </div>
                    <span className="tabular-nums mt-2 text-[13px] text-[#6E5E56]">
                      {formatSom(wrap.price)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="taste-surface sticky top-20 rounded-2xl p-6">
            <p className="text-[13px] font-medium text-[#D95204]">
              Jonli tarkib va rang uyg‘unligi
            </p>
            <h2 className="font-display mt-1 text-2xl font-semibold text-[#241C19]">
              Sizning Buketingiz
            </h2>

            <div className="mt-5">
              <p className="text-[13px] text-[#6E5E56]">Tanlangan rang palitrasi</p>
              <div className="mt-2 flex h-9 overflow-hidden rounded-xl border border-[#EADFD3]">
                {activeSwatches.length > 0 ? (
                  activeSwatches.map((sw) => (
                    <div
                      key={sw.name}
                      title={sw.name}
                      className="flex-1 transition-all duration-200"
                      style={{backgroundColor: sw.hex}}
                    />
                  ))
                ) : (
                  <div className="flex flex-1 items-center justify-center bg-[#F4EDE4] text-[13px] text-[#6E5E56]">
                    Kamida 1 dona gul tanlang
                  </div>
                )}
                {selectedWrapping && (
                  <div
                    title={selectedWrapping.name}
                    className="w-12 border-l border-white/40"
                    style={{backgroundColor: selectedWrapping.swatchHex}}
                  />
                )}
              </div>
            </div>

            <div className="mt-5 space-y-2.5 border-y border-[#EADFD3] py-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#6E5E56]">Jami gullar soni</span>
                <span className="tabular-nums font-medium text-[#241C19]">
                  {totalStems} dona
                </span>
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="shrink-0 text-[#6E5E56]">Tarkibi</span>
                <span className="text-right text-[13px] leading-relaxed text-[#241C19]">
                  {summaryParts.length > 0 ? summaryParts.join(', ') : 'Hali tanlanmagan'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#6E5E56]">O‘ram</span>
                <span className="text-right text-[13px] font-medium text-[#241C19]">
                  {selectedWrapping?.name}
                </span>
              </div>
            </div>

            <div className="mt-5 flex items-baseline justify-between">
              <span className="text-sm text-[#6E5E56]">Umumiy narx</span>
              <span className="tabular-nums text-2xl font-semibold text-[#241C19]">
                {formatSom(totalStems > 0 ? totalPrice : 0)}
              </span>
            </div>

            <button
              type="button"
              disabled={totalStems === 0}
              onClick={handleAdd}
              className={`taste-btn mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-medium text-white ${
                totalStems === 0
                  ? 'cursor-not-allowed bg-[#EADFD3] text-[#6E5E56]'
                  : addedFeedback
                  ? 'bg-[#D95204]'
                  : 'bg-[#DF1B62] hover:bg-[#C01453]'
              }`}
            >
              {addedFeedback ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Savatga qo‘shildi</span>
                </>
              ) : (
                <span>Mualliflik buketini savatga qo‘shish</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
