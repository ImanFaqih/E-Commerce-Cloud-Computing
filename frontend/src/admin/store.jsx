import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { adminApi } from '../lib/adminApi.js';

/** Path ke gambar di folder public/images atau asset langsung */
export const img = (file) => {
  if (!file) return '/images/ayam-bakar.png';
  if (file.startsWith('/') || file.startsWith('http')) return file;
  return `${import.meta.env.BASE_URL}images/${file}`;
};

export const formatRp = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

/** Harga yang dilihat pelanggan = harga normal dikurangi diskon */
export const finalPrice = (item) => {
  if (!item) return 0;
  const base = Number(item.basePrice ?? item.price ?? 0);
  const disc = Number(item.discount ?? item.discount_percent ?? 0);
  return Math.round((base * (100 - disc)) / 100);
};

export function normalizeProduct(p) {
  if (!p) return null;
  const base = Number(p.basePrice ?? p.base_price ?? p.price ?? 0);
  const disc = Number(p.discount ?? p.discount_percent ?? 0);
  const final = disc > 0 ? Math.round((base * (100 - disc)) / 100) : (p.price ? Number(p.price) : base);
  const photoName = p.photo || (p.image ? p.image.split('/').pop() : '') || (p.images?.[0] ? p.images[0].split('/').pop() : 'ayam-bakar.png');
  return {
    id: p.id,
    name: p.name || 'Menu',
    category: p.category || p.categoryName || p.category_name || 'Umum',
    categoryName: p.categoryName || p.category || 'Umum',
    description: p.description || '',
    basePrice: base,
    discount: disc,
    price: final,
    stock: Number(p.stock ?? 0),
    sold: Number(p.sold ?? 0),
    rating: Number(p.rating ?? 5.0),
    photo: photoName,
    image: p.image || p.images?.[0] || '/assets/menu-ayam.png',
    images: p.images || [p.image || '/assets/menu-ayam.png'],
    status: p.status || 'active',
  };
}

export function normalizeOrder(o) {
  if (!o) return null;
  const custName = typeof o.customer === 'object' ? (o.customer?.name || 'Pelanggan') : String(o.customer || 'Pelanggan');
  const custAddr = typeof o.customer === 'object' ? (o.customer?.address || 'Ambil di Resto') : (o.detail?.address || 'Ambil di Resto');
  const items = o.items || o.detail?.items || [];
  const total = Number(o.total ?? o.total_amount ?? 0);
  
  // Mapping status terpadu
  let status = 'Baru';
  const rawShip = (o.shippingStatus || '').toLowerCase();
  const rawKitchen = (o.kitchenStatus || '').toLowerCase();
  const rawStatus = (o.status || '').toLowerCase();

  if (rawShip === 'delivered' || rawStatus === 'selesai') {
    status = 'Selesai';
  } else if (rawShip === 'shipped' || rawStatus === 'diantar' || rawKitchen === 'siap') {
    status = 'Diantar';
  } else if (rawShip === 'processing' || rawStatus === 'dimasak' || rawKitchen === 'dimasak') {
    status = 'Dimasak';
  } else if (rawShip === 'cancelled' || rawStatus === 'batal' || rawStatus === 'dibatalkan') {
    status = 'Dibatalkan';
  } else {
    status = 'Baru';
  }

  return {
    id: o.id,
    orderNumber: o.orderNumber || o.order_number || String(o.id),
    customer: custName,
    time: o.time || (o.date ? o.date.split(',')[1]?.trim() : '12:00'),
    menus: items.length || o.menus || 1,
    portions: items.reduce((s, i) => s + (Number(i.qty) || 1), 0) || o.portions || 1,
    status: status,
    total: total,
    photo: o.photo || (items[0]?.photo ? items[0].photo.split('/').pop() : 'ayam-bakar.png'),
    detail: o.detail || {
      date: o.date || 'Hari ini',
      address: custAddr,
      payment: o.paymentMethod || o.payment || 'GoPay / Midtrans · Lunas',
      note: o.notes || o.note || 'Tidak ada catatan tambahan.',
      items: items.map((it) => ({
        name: it.name || it.product_name || 'Menu',
        qty: Number(it.qty || 1),
        price: Number(it.price || 0),
        photo: it.photo ? it.photo.split('/').pop() : 'ayam-bakar.png',
      })),
    },
  };
}

const initialMenu = [];

const initialOrders = [];

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [menu, setMenu] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({ revenue: 0, growth: '0%', ordersToday: 0, active: 0 });

  // Sinkronisasi data dari backend database MySQL
  useEffect(() => {
    adminApi.getProducts().then((res) => {
      if (res.success && Array.isArray(res.data)) {
        setMenu(res.data.map(normalizeProduct).filter(Boolean));
      }
    });
    adminApi.getOrders().then((res) => {
      if (res.success && Array.isArray(res.data)) {
        setOrders(res.data.map(normalizeOrder).filter(Boolean));
      }
    });
    adminApi.getDashboard().then((res) => {
      if (res.success && res.data?.stats) {
        setStats({
          revenue: Number(res.data.stats.totalRevenue || 0),
          growth: '+12,8%',
          ordersToday: Number(res.data.stats.totalOrders || 0),
          active: Number(res.data.recentOrders?.length || 0),
        });
      }
    });
  }, []);

  const value = useMemo(
    () => ({
      menu,
      orders,
      stats,
      addMenu: async (item) => {
        const res = await adminApi.addProduct(item);
        const newItem = (res?.success && res?.data) ? { ...item, id: res.data.id ?? item.id } : item;
        setMenu((m) => [newItem, ...m]);
        return res;
      },
      updateMenu: (id, patch) => {
        setMenu((m) => m.map((x) => (x.id === id ? { ...x, ...patch } : x)));
        adminApi.updateProduct(id, patch);
      },
      updateStocks: (stocks) => {
        setMenu((m) => m.map((x) => (x.id in stocks ? { ...x, stock: stocks[x.id] } : x)));
        Object.entries(stocks).forEach(([id, st]) => {
          adminApi.updateProduct(id, { stock: st });
        });
      },
      acceptOrder: (id) => {
        setOrders((o) => o.map((x) => (x.id === id ? { ...x, status: 'Dimasak' } : x)));
        adminApi.updateOrderStatus(id, 'Dimasak');
      },
      updateOrderStatus: (id, newStatus) => {
        setOrders((o) => o.map((x) => (x.id === id ? { ...x, status: newStatus } : x)));
        adminApi.updateOrderStatus(id, newStatus);
      },
      deleteMenu: async (id) => {
        setMenu((m) => m.filter((x) => Number(x.id) !== Number(id)));
        await adminApi.deleteProduct(id);
      },
    }),
    [menu, orders, stats]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);
