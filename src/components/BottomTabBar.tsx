import {Flower2, ShoppingBag} from 'lucide-react';
import type {MiniAppTab} from './MiniAppHeader';

interface BottomTabBarProps {
  activeTab: MiniAppTab;
  onSelectTab: (tab: MiniAppTab) => void;
  cartCount: number;
}

export function BottomTabBar({
  activeTab,
  onSelectTab,
  cartCount,
}: BottomTabBarProps) {
  const tabs: Array<{
    id: MiniAppTab;
    label: string;
    icon: typeof Flower2;
  }> = [
    {id: 'catalog', label: 'Katalog', icon: Flower2},
    {
      id: 'cart',
      label: cartCount > 0 ? `Savat (${cartCount})` : 'Savat',
      icon: ShoppingBag,
    },
  ];

  return (
    <nav
      aria-label="Mini App menyusi"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#EADFD3] bg-[#FBF8F3]/96 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
    >
      <div className="mx-auto grid h-[60px] max-w-5xl grid-cols-2 items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[48px] flex-col items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DF1B62] ${
                isActive ? 'text-[#DF1B62]' : 'text-[#6E5E56] hover:text-[#241C19]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2px] w-10 rounded-full bg-[#DF1B62]"
                />
              )}
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2.2 : 1.8} aria-hidden="true" />
              <span className="mt-1 text-[11px] font-medium tracking-tight whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
