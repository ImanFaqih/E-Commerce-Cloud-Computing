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
  const status = o.kitchenStatus || o.status || (o.shippingStatus === 'shipped' ? 'Diantar' : (o.shippingStatus === 'processing' ? 'Dimasak' : 'Baru'));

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

const initialMenu = [
  {
    id: 'ayam-bakar',
    name: 'Ayam Bakar Madu Komplit',
    category: 'Nasi & Olahan Ayam',
    description: 'Ayam bakar dengan bumbu madu gurih manis, lalapan dan sambal.',
    basePrice: 35000,
    discount: 20,
    stock: 15,
    photo: 'ayam-bakar.png',
  },
  {
    id: 'es-kopi',
    name: 'Es Kopi Susu Gula Aren',
    category: 'Kopi & Minuman',
    description: 'Espresso robusta & arabika dipadu susu creamy dan gula aren murni.',
    basePrice: 18000,
    discount: 0,
    stock: 40,
    photo: 'es-kopi.png',
  },
  {
    id: 'bakso-urat',
    name: 'Bakso Urat Jumbo',
    category: 'Aneka Mie & Bakso',
    description: 'Bakso urat sapi super kenyal disajikan dengan kuah kaldu gurih hangat.',
    basePrice: 25000,
    discount: 0,
    stock: 0,
    photo: 'bakso-urat.png',
  },
];

const initialOrders = [
  {
    id: 'TKF-89215',
    customer: 'Siti Rahma',
    time: '12.42',
    menus: 2,
    portions: 3,
    status: 'Baru',
    total: 64000,
    photo: 'ayam-bakar.png',
    detail: {
      date: '23 Nov 2026, 12.42 · Pesanan Pesan Antar',
      address: 'Jl. Melati No. 12, RT 04/RW 02, Jakarta Selatan',
      payment: 'Pembayaran GoPay · Lunas',
      note: 'Sambal dipisah ya. Kopi less sugar, normal ice.',
      items: [
        { name: 'Ayam Bakar Madu Komplit', qty: 1, price: 28000, photo: 'ayam-bakar.png' },
        { name: 'Es Kopi Susu Gula Aren', qty: 2, price: 18000, photo: 'es-kopi.png' },
      ],
    },
  },
  {
    id: 'TKF-89214',
    customer: 'Budi Santoso',
    time: '12.35',
    menus: 2,
    portions: 3,
    status: 'Diantar',
    total: 64000,
    photo: 'ayam-bakar.png',
    detail: {
      date: '23 Nov 2026, 12.35 · Pesanan Kurir Express',
      address: 'Gedung Wisma Niaga Lt. 5, Jl. Sudirman Kav. 45',
      payment: 'Pembayaran QRIS · Lunas',
      note: 'Tolong titip di resepsionis lantai dasar.',
      items: [
        { name: 'Ayam Bakar Madu Komplit', qty: 2, price: 28000, photo: 'ayam-bakar.png' },
        { name: 'Es Kopi Susu Gula Aren', qty: 1, price: 18000, photo: 'es-kopi.png' },
      ],
    },
  },
  {
    id: 'TKF-89213',
    customer: 'Andi Pratama',
    time: '12.28',
    menus: 1,
    portions: 2,
    status: 'Dimasak',
    total: 50000,
    photo: 'bakso-pesanan.png',
    detail: {
      date: '23 Nov 2026, 12.28 · Pesanan Ambil di Resto',
      address: 'Ambil Sendiri (Takeaway di Resto)',
      payment: 'Pembayaran Mandiri VA · Lunas',
      note: 'Kuah dipisah, banyakin daun bawang dan bawang goreng.',
      items: [
        { name: 'Bakso Urat Jumbo Kuah Kaldu', qty: 2, price: 25000, photo: 'bakso-pesanan.png' },
      ],
    },
  },
];

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [menu, setMenu] = useState(() => initialMenu.map(normalizeProduct).filter(Boolean));
  const [orders, setOrders] = useState(() => initialOrders.map(normalizeOrder).filter(Boolean));
  const [stats, setStats] = useState({ revenue: 2480000, growth: '+12,8%', ordersToday: 48, active: 8 });

  // Sinkronisasi data dari backend database MySQL
  useEffect(() => {
    adminApi.getProducts().then((res) => {
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        setMenu(res.data.map(normalizeProduct).filter(Boolean));
      }
    });
    adminApi.getOrders().then((res) => {
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        setOrders(res.data.map(normalizeOrder).filter(Boolean));
      }
    });
    adminApi.getDashboard().then((res) => {
      if (res.success && res.data?.stats) {
        setStats({
          revenue: Number(res.data.stats.totalRevenue || 2480000),
          growth: '+12,8%',
          ordersToday: Number(res.data.stats.totalOrders || 48),
          active: Number(res.data.recentOrders?.length || 8),
        });
      }
    });
  }, []);

  const value = useMemo(
    () => ({
      menu,
      orders,
      stats,
      addMenu: (item) => {
        setMenu((m) => [item, ...m]);
        adminApi.addProduct(item);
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
    }),
    [menu, orders, stats]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);
