import {MapPin, Phone, ShieldCheck, ShoppingBag} from 'lucide-react';

export type MiniAppTab = 'catalog' | 'cart' | 'admin';

interface MiniAppHeaderProps {
  activeTab: MiniAppTab;
  onSelectTab: (tab: MiniAppTab) => void;
  cartCount: number;
}

export function MiniAppHeader({
  activeTab,
  onSelectTab,
  cartCount,
}: MiniAppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#EADFD3] bg-[#FBF8F3]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-baseline gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onSelectTab('catalog')}
            className="font-display text-xl font-semibold tracking-wider text-[#241C19] whitespace-nowrap shrink-0 sm:text-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DF1B62] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF8F3] rounded-sm"
          >
            SOFIA FLOWERS
          </button>
          <span className="hidden text-xs font-medium text-[#6E5E56] sm:inline whitespace-nowrap">
            10:00 – 00:00
          </span>
          <a
            href="https://maps.app.goo.gl/ydCEmGbWzZY5w9Sy7"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-[#DF1B62] hover:underline whitespace-nowrap"
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Manzil</span>
          </a>
          <a
            href="tel:+998930700909"
            className="hidden md:inline-flex items-center gap-1 text-xs font-medium text-[#241C19] hover:text-[#DF1B62] whitespace-nowrap"
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>+998 93 070 09 09</span>
          </a>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('admin')}
            className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'admin'
                ? 'border-[#241C19] bg-[#241C19] text-white'
                : 'border-[#EADFD3] bg-white/80 text-[#6E5E56] hover:text-[#241C19]'
            }`}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Admin</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('cart')}
            className={`taste-btn inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DF1B62] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF8F3] ${
              activeTab === 'cart'
                ? 'bg-[#D95204] text-white'
                : 'bg-[#DF1B62] text-white hover:bg-[#C01453]'
            }`}
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>Savat</span>
            <span className="tabular-nums font-semibold">({cartCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
