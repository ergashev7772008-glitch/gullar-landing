import {useEffect, useMemo, useRef, useState} from 'react';
import pinterestBackdrop from './assets/images/pinterest_backdrop.jpg';
import {AdminPanel} from './components/AdminPanel';
import {BottomTabBar} from './components/BottomTabBar';
import {CartCheckoutView, type CartItem} from './components/CartCheckoutView';
import {CatalogSection} from './components/CatalogSection';
import {MiniAppHeader, type MiniAppTab} from './components/MiniAppHeader';
import {
  BOUQUET_CATALOG, storefrontProduct,
  DELIVERY_OPTIONS,
  DELIVERY_SLOTS,
  TASHKENT_DISTRICTS,
  formatSom,
  type BouquetProduct,
  type BouquetSizeOption,
  type FlowerOrder,
  type OrderStatus,
} from './data/catalog';

export default function App() {
  const [activeTab, setActiveTab] = useState<MiniAppTab>('catalog');
  const [auth, setAuth] = useState('');
  const revision = useRef(0);
  const [products, setProducts] = useState<BouquetProduct[]>(BOUQUET_CATALOG);
  const [orders, setOrders] = useState<FlowerOrder[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);

  const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;

  useEffect(() => {
    const webApp = window.Telegram?.WebApp;
    if (webApp) {
      webApp.ready();
      webApp.expand();
      webApp.setHeaderColor?.('#FBF8F3');
      webApp.setBackgroundColor?.('#FBF8F3');
    }

    let mounted = true;
    let refreshing = false;
    async function refresh() {
      if (refreshing || document.hidden) return;
      refreshing = true;
      const requestRevision = revision.current;
      try {
        const response = await fetch('/api/products', {cache: 'no-store'});
        if (response.ok) {
          const data = await response.json();
          if (mounted && requestRevision === revision.current && Array.isArray(data.catalog)) setProducts(data.catalog);
        }
        if (auth) {
          const res = await fetch('/api/orders', {headers: {Authorization: auth}, cache: 'no-store'});
          if (mounted && res.ok) setOrders((await res.json()).orders);
        }
      } catch { /* Keep the last catalog during network interruptions. */ }
      finally { refreshing = false; }
    }
    void refresh();
    const timer = window.setInterval(refresh, 10000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      mounted = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [auth]);

  const catalog = useMemo(() => products.map(storefrontProduct), [products]);
  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  // Sync native Telegram MainButton when running inside Telegram client
  useEffect(() => {
    const mainBtn = window.Telegram?.WebApp?.MainButton;
    if (!mainBtn) return;

    if (activeTab !== 'cart' && cartCount > 0) {
      mainBtn.color = '#DF1B62';
      mainBtn.textColor = '#FFFFFF';
      mainBtn.text = `Savat (${cartCount}) · ${formatSom(cartSubtotal)}`;
      const openCart = () => setActiveTab('cart');
      mainBtn.onClick(openCart);
      mainBtn.show();
      return () => {
        mainBtn.offClick(openCart);
        mainBtn.hide();
      };
    }

    mainBtn.hide();
    return undefined;
  }, [activeTab, cartCount, cartSubtotal]);

  const handleSelectTab = (tab: MiniAppTab) => {
    if (tab !== 'admin') { setAuth(''); setOrders([]); }
    setActiveTab(tab);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleAddToCart = (
    product: BouquetProduct,
    size: BouquetSizeOption,
    quantity: number
  ) => {
    const cartKey = `${product.id}::${size.id}`;
    setCart((prev) => {
      const existing = prev.find((it) => it.cartKey === cartKey);
      if (existing) {
        return prev.map((it) =>
          it.cartKey === cartKey ? {...it, quantity: it.quantity + quantity} : it
        );
      }
      return [
        ...prev,
        {
          cartKey,
          productId: product.id,
          name: product.name,
          variantLabel: `${size.label} (${size.stemCount})`,
          quantity,
          unitPrice: size.price,
          image: product.image,
        },
      ];
    });
  };

  const handleAddCustomBouquet = (payload: {
    name: string;
    variantLabel: string;
    unitPrice: number;
    image: string;
  }) => {
    const cartKey = `custom::${Date.now()}`;
    setCart((prev) => [
      ...prev,
      {
        cartKey,
        productId: 'custom-bouquet',
        name: payload.name,
        variantLabel: payload.variantLabel,
        quantity: 1,
        unitPrice: payload.unitPrice,
        image: payload.image,
      },
    ]);
  };

  const handleUpdateQuantity = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey
            ? {...item, quantity: item.quantity + delta}
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (cartKey: string) => {
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
  };

  const handleAdvanceOrderStatus = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json', Authorization: auth},
        body: JSON.stringify({status: nextStatus}),
      });
      if (res.ok) {
        const data = (await res.json()) as {order?: FlowerOrder};
        if (data.order) {
          setOrders((prev) =>
            prev.map((o) => (o.id === orderId ? data.order! : o))
          );
          return;
        }
      }
      window.alert('Buyurtma holati saqlanmadi.');
    } catch { window.alert('Serverga ulanishda xato.'); }
  };

  return (
    <div className="relative min-h-screen bg-[#FBF8F3] text-[#241C19]">
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        <img
          src={pinterestBackdrop}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-100"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#FBF8F3]/22 via-transparent to-[#FBF8F3]/28" />
      </div>

      <div className="relative z-10">
        <MiniAppHeader
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          cartCount={cartCount}
        />

        <main className={activeTab === 'admin' ? 'pb-10' : 'pb-24'}>
          {activeTab === 'catalog' && (
            <CatalogSection
              products={catalog}
              telegramUserFirstName={tgUser?.first_name}
              onAddToCart={handleAddToCart}
            />
          )}

          {activeTab === 'admin' && (
            <AdminPanel auth={auth} onUnlock={setAuth}
              products={products}
              orders={orders}
              onProductCreated={(product) => { revision.current++; setProducts(prev => [...prev.filter(p => p.id !== product.id), product]); }}
              onProductUpdated={(updated) => { revision.current++;
                setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
              }}
              onProductDeleted={(productId) => { revision.current++;
                setProducts((prev) => prev.filter((p) => p.id !== productId));
              }}
              onAdvanceOrderStatus={handleAdvanceOrderStatus}
              onBackToShop={() => handleSelectTab('catalog')}
            />
          )}

          {activeTab === 'cart' && (
            <CartCheckoutView
              items={cart}
              deliveryOptions={DELIVERY_OPTIONS}
              districts={TASHKENT_DISTRICTS}
              deliverySlots={DELIVERY_SLOTS}
              initialCustomerName={
                tgUser ? [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') : ''
              }
              initialTelegramUsername={tgUser?.username ? `@${tgUser.username}` : undefined}
              initialTelegramChatId={tgUser?.id}
              onUpdateQuantity={handleUpdateQuantity}
              onRemoveItem={handleRemoveItem}
              onClearCart={() => setCart([])}
              onOrderCreated={(newOrder) => setOrders((prev) => [newOrder, ...prev])}
              onGoToCatalog={() => handleSelectTab('catalog')}
            />
          )}
        </main>

        {activeTab !== 'admin' && (
          <BottomTabBar
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            cartCount={cartCount}
          />
        )}
      </div>
    </div>
  );
}
