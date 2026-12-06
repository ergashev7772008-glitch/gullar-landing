import {useEffect, useMemo, useState} from 'react';
import swingLakeBackdrop from './assets/images/swing_lake_backdrop_1796549517881.jpg';
import {AdminPanel} from './components/AdminPanel';
import {BottomTabBar} from './components/BottomTabBar';
import {CartCheckoutView, type CartItem} from './components/CartCheckoutView';
import {CatalogSection} from './components/CatalogSection';
import {MiniAppHeader, type MiniAppTab} from './components/MiniAppHeader';
import {
  BOUQUET_CATALOG,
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
  const [activeTab, setActiveTab] = useState<MiniAppTab>(() =>
    window.location.pathname === '/admin' || window.location.hash === '#admin'
      ? 'admin'
      : 'catalog'
  );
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

    fetch('/api/products')
      .then((res) => res.json())
      .then((data: {catalog?: BouquetProduct[]}) => {
        if (Array.isArray(data.catalog)) {
          setProducts(data.catalog);
        }
      })
      .catch(() => {});

    fetch('/api/orders')
      .then((res) => res.json())
      .then((data: {orders?: FlowerOrder[]}) => {
        if (Array.isArray(data.orders)) {
          setOrders(data.orders);
        }
      })
      .catch(() => {});
  }, []);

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
        headers: {'Content-Type': 'application/json'},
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
    } catch {
      // Fallback to local state update when backend is unreachable
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? {...o, status: nextStatus} : o))
    );
  };

  return (
    <div className="relative min-h-screen bg-[#FBF8F3] text-[#241C19]">
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        <img
          src={swingLakeBackdrop}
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
              products={products}
              telegramUserFirstName={tgUser?.first_name}
              onAddToCart={handleAddToCart}
            />
          )}

          {activeTab === 'admin' && (
            <AdminPanel
              products={products}
              orders={orders}
              onProductCreated={(product) => setProducts((prev) => [...prev, product])}
              onProductUpdated={(updated) =>
                setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
              }
              onProductDeleted={(productId) =>
                setProducts((prev) => prev.filter((p) => p.id !== productId))
              }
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
