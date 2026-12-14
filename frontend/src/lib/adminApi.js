// adminApi.js - Connection layer between Frontend and Backend API

export const BASE_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");

// Initial Seed Data (Mirrors MySQL Seeder in backend)
const INITIAL_STATS = {
  totalRevenue: 28450000,
  totalOrders: 142,
  totalProducts: 24,
  totalUsers: 58,
};

const INITIAL_CATEGORIES = [];

const INITIAL_PRODUCTS = [];

const INITIAL_ORDERS = [];

const INITIAL_USERS = [
  {
    id: 1,
    name: "Super Admin TokoKu",
    email: "admin@ecommerce.com",
    role: "admin",
    phone: "081234567890",
    address: "Kantor Pusat TokoKu, Cloud Center Lt. 8",
    createdAt: "2026-11-01",
  },
  {
    id: 2,
    name: "Budi Santoso",
    email: "budi.santoso@email.com",
    role: "customer",
    phone: "081234567890",
    address: "Jl. Sudirman No. 45, Jakarta Pusat",
    createdAt: "2026-11-10",
  },
  {
    id: 3,
    name: "Siti Rahma",
    email: "siti.rahma@email.com",
    role: "customer",
    phone: "085712348899",
    address: "Komplek Melati Indah B4/12, Bandung",
    createdAt: "2026-11-14",
  },
  {
    id: 4,
    name: "Ahmad Fauzi",
    email: "ahmad.fauzi@email.com",
    role: "customer",
    phone: "081399887766",
    address: "Jl. Diponegoro No. 18, Surabaya",
    createdAt: "2026-11-18",
  },
  {
    id: 5,
    name: "Dewi Lestari",
    email: "dewi.lestari@email.com",
    role: "customer",
    phone: "082155667788",
    address: "Apartemen Senopati Tower B-14, Jakarta",
    createdAt: "2026-11-19",
  },
];

// Helper for persistent local storage
const getStorage = (key, defaultVal) => {
  try {
    const raw = localStorage.getItem(`tokoku_${key}`);
    return raw ? JSON.parse(raw) : defaultVal;
  } catch {
    return defaultVal;
  }
};

const setStorage = (key, val) => {
  try {
    localStorage.setItem(`tokoku_${key}`, JSON.stringify(val));
  } catch (e) {
    console.warn("Storage write error", e);
  }
};

// State caches
let productsCache = getStorage("products", INITIAL_PRODUCTS);
let categoriesCache = getStorage("categories", INITIAL_CATEGORIES);
let ordersCache = getStorage("orders", INITIAL_ORDERS);
let usersCache = getStorage("users", INITIAL_USERS);

export const adminApi = {
  // Test connection to backend server
  async checkBackendHealth() {
    try {
      const res = await fetch(`${BASE_URL}/products?limit=1`, {
        signal: AbortSignal.timeout(2000),
      });
      return { online: res.ok, status: res.status };
    } catch {
      return { online: false, status: "offline" };
    }
  },

  // Auth: Login
  async login(email, password) {
    const cleanEmail = (email || "").trim();
    if (!cleanEmail || !password) {
      return { success: false, message: "Email dan kata sandi wajib diisi." };
    }

    try {
      const res = await fetch(`${BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password }),
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data?.token) {
          localStorage.setItem("tokoku_token", json.data.token);
        }
        return { success: true, user: json.data?.user };
      }
      if (res.status !== 503) {
        const errJson = await res.json().catch(() => ({}));
        return {
          success: false,
          message: errJson.message || "Email atau kata sandi tidak sesuai.",
        };
      }
    } catch (e) {
      console.info("Backend offline or error, checking local users");
    }

    // Local / Demo Login verification (hanya saat backend offline)
    const foundUser = usersCache.find(
      (u) => u.email.toLowerCase() === cleanEmail.toLowerCase()
    );
    if (
      (cleanEmail.toLowerCase() === "admin@ecommerce.com" ||
        (foundUser && foundUser.role === "admin")) &&
      password === "Admin123!"
    ) {
      return {
        success: true,
        user: foundUser || {
          id: 1,
          name: "Super Admin TokoKu",
          email: "admin@ecommerce.com",
          role: "admin",
        },
      };
    }
    if (foundUser && (password === "Customer123!" || foundUser.password === password)) {
      return { success: true, user: foundUser };
    }
    return { success: false, message: "Email atau kata sandi tidak sesuai." };
  },

  // Auth: Register
  async register(name, email, password, phone = "") {
    try {
      const res = await fetch(`${BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, phone }),
        signal: AbortSignal.timeout(3500),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data?.token) {
          localStorage.setItem("tokoku_token", json.data.token);
        }
        return { success: true, user: json.data?.user, message: json.message };
      } else {
        const errJson = await res.json().catch(() => ({}));
        return { success: false, message: errJson.message || "Pendaftaran gagal." };
      }
    } catch (e) {
      console.info("Backend offline or error, saving to local users");
    }

    // Local fallback
    const newId = Date.now();
    const newUser = {
      id: newId,
      name: name || "User Baru",
      email: email,
      role: "customer",
      phone: phone || "081234567890",
      created_at: new Date().toISOString(),
    };
    usersCache = [...usersCache, newUser];
    setStorage("users", usersCache);
    return { success: true, user: newUser, message: "Akun berhasil dibuat (mode offline/lokal)!" };
  },

  // 1. Dashboard Stats
  async getDashboard() {
    try {
      const token = localStorage.getItem("tokoku_token");
      const res = await fetch(`${BASE_URL}/admin/dashboard`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal: AbortSignal.timeout(2500),
      });
      if (res.ok) {
        const json = await res.json();
        return { success: true, data: json.data, source: "backend" };
      }
    } catch (e) {
      // Offline fallback
    }

    // Calculate dynamic stats from local state
    const totalRev = ordersCache
      .filter((o) => o.paymentStatus === "paid")
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    const lowStock = productsCache.filter((p) => Number(p.stock) <= 6);
    const topProducts = [...productsCache]
      .sort((a, b) => (b.sold || 0) - (a.sold || 0))
      .slice(0, 4);

    return {
      success: true,
      source: "local",
      data: {
        stats: {
          totalRevenue: totalRev || INITIAL_STATS.totalRevenue,
          totalOrders: ordersCache.length,
          totalProducts: productsCache.length,
          totalUsers: usersCache.length,
        },
        ordersByStatus: [
          { status: "pending", count: ordersCache.filter((o) => o.shippingStatus === "pending").length },
          { status: "processing", count: ordersCache.filter((o) => o.shippingStatus === "processing").length },
          { status: "shipped", count: ordersCache.filter((o) => o.shippingStatus === "shipped").length },
          { status: "delivered", count: ordersCache.filter((o) => o.shippingStatus === "delivered").length },
          { status: "cancelled", count: ordersCache.filter((o) => o.shippingStatus === "cancelled").length },
        ],
        recentOrders: ordersCache.slice(0, 5),
        lowStockProducts: lowStock,
        topProducts,
      },
    };
  },

  // 2. Products Management (CRUD)
  async getProducts(params = {}) {
    try {
      const query = new URLSearchParams();
      if (params.limit) query.set("limit", params.limit);
      else query.set("limit", "50");
      if (params.categoryId) query.set("category_id", params.categoryId);
      if (params.category) query.set("category", params.category);
      if (params.search) query.set("search", params.search);

      const res = await fetch(`${BASE_URL}/products?${query.toString()}`, {
        signal: AbortSignal.timeout(2500),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data?.products) {
          if (!params.categoryId && !params.category && !params.search) {
            productsCache = json.data.products;
            setStorage("products", productsCache);
          }
          return { success: true, data: json.data.products, source: "backend" };
        }
      }
    } catch (e) {}

    let filtered = [...productsCache];
    if (params.categoryId) {
      filtered = filtered.filter((p) => Number(p.categoryId) === Number(params.categoryId));
    }
    if (params.search) {
      const s = params.search.toLowerCase();
      filtered = filtered.filter((p) => p.name.toLowerCase().includes(s));
    }

    return { success: true, data: filtered, source: "local" };
  },

  async addProduct(newProduct) {
    try {
      const token = localStorage.getItem("tokoku_token");
      const res = await fetch(`${BASE_URL}/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(newProduct),
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data?.product) {
          productsCache.unshift(json.data.product);
          setStorage("products", productsCache);
          return { success: true, product: json.data.product };
        }
      }
    } catch (e) {}

    const cat = categoriesCache.find((c) => c.id === Number(newProduct.categoryId));
    const created = {
      id: Date.now(),
      name: newProduct.name,
      slug: newProduct.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      categoryId: Number(newProduct.categoryId) || 1,
      categoryName: cat ? cat.name : "Umum",
      price: Number(newProduct.price) || 0,
      stock: Number(newProduct.stock) || 0,
      sold: 0,
      images: [newProduct.image || "/assets/menu-ayam.png"],
      description: newProduct.description || "",
      status: "active",
    };
    productsCache = [created, ...productsCache];
    setStorage("products", productsCache);
    return { success: true, product: created };
  },

  async updateProduct(id, updatedFields) {
    try {
      const token = localStorage.getItem("tokoku_token");
      await fetch(`${BASE_URL}/products/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(updatedFields),
        signal: AbortSignal.timeout(3000),
      });
    } catch (e) {}

    productsCache = productsCache.map((p) =>
      p.id === id ? { ...p, ...updatedFields } : p
    );
    setStorage("products", productsCache);
    return { success: true };
  },

  async deleteProduct(id) {
    try {
      const token = localStorage.getItem("tokoku_token");
      const res = await fetch(`${BASE_URL}/products/${id}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) {
        console.warn("[adminApi] deleteProduct status:", res.status);
      }
    } catch (e) {
      console.warn("[adminApi] deleteProduct error:", e);
    }

    productsCache = productsCache.filter((p) => Number(p.id) !== Number(id));
    setStorage("products", productsCache);
    return { success: true };
  },

  // 3. Categories Management (CRUD)
  async getCategories() {
    try {
      const res = await fetch(`${BASE_URL}/categories`, {
        signal: AbortSignal.timeout(2500),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data?.categories?.length) {
          categoriesCache = json.data.categories;
          setStorage("categories", categoriesCache);
          return { success: true, data: categoriesCache, source: "backend" };
        }
      }
    } catch (e) {}

    return { success: true, data: categoriesCache, source: "local" };
  },

  async addCategory(newCat) {
    try {
      const token = localStorage.getItem("tokoku_token");
      await fetch(`${BASE_URL}/categories`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(newCat),
        signal: AbortSignal.timeout(3000),
      });
    } catch (e) {}

    const created = {
      id: Date.now(),
      name: newCat.name,
      slug: newCat.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      description: newCat.description || "",
      productCount: 0,
    };
    categoriesCache = [...categoriesCache, created];
    setStorage("categories", categoriesCache);
    return { success: true, category: created };
  },

  async deleteCategory(id) {
    try {
      const token = localStorage.getItem("tokoku_token");
      await fetch(`${BASE_URL}/categories/${id}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal: AbortSignal.timeout(3000),
      });
    } catch (e) {}

    categoriesCache = categoriesCache.filter((c) => Number(c.id) !== Number(id));
    setStorage("categories", categoriesCache);
    return { success: true };
  },

  // 4. Orders Management
  async getOrders() {
    try {
      const token = localStorage.getItem("tokoku_token");
      const res = await fetch(`${BASE_URL}/admin/orders?limit=50`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal: AbortSignal.timeout(2500),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data?.orders?.length) {
          ordersCache = json.data.orders;
          setStorage("orders", ordersCache);
          return { success: true, data: ordersCache, source: "backend" };
        }
      }
    } catch (e) {}

    return { success: true, data: ordersCache, source: "local" };
  },

  async getUserOrders(userId) {
    try {
      const token = localStorage.getItem("tokoku_token");
      const url = userId ? `${BASE_URL}/orders?user_id=${userId}` : `${BASE_URL}/orders`;
      const res = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal: AbortSignal.timeout(2500),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data?.orders) {
          return { success: true, data: json.data.orders, source: "backend" };
        }
      }
    } catch (e) {}

    const local = ordersCache.filter((ord) => {
      if (!userId) return true;
      const uid = ord.customer?.id || ord.user_id || ord.userId;
      return String(uid) === String(userId);
    });
    return { success: true, data: local, source: "local" };
  },

  async updateOrderStatus(orderId, newStatus) {
    try {
      const token = localStorage.getItem("tokoku_token");
      await fetch(`${BASE_URL}/admin/orders/${orderId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: newStatus }),
        signal: AbortSignal.timeout(3000),
      });
    } catch (e) {}

    ordersCache = ordersCache.map((ord) =>
      ord.id === orderId || ord.orderNumber === orderId || String(ord.id) === String(orderId)
        ? { ...ord, status: newStatus, shippingStatus: newStatus, kitchenStatus: newStatus }
        : ord
    );
    setStorage("orders", ordersCache);
    return { success: true };
  },

  // 5. Users Management
  async getUsers() {
    try {
      const token = localStorage.getItem("tokoku_token");
      const res = await fetch(`${BASE_URL}/admin/users?limit=50`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal: AbortSignal.timeout(2500),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data?.users?.length) {
          usersCache = json.data.users;
          setStorage("users", usersCache);
          return { success: true, data: usersCache, source: "backend" };
        }
      }
    } catch (e) {}

    return { success: true, data: usersCache, source: "local" };
  },

  async updateUserRole(userId, newRole) {
    try {
      const token = localStorage.getItem("tokoku_token");
      await fetch(`${BASE_URL}/admin/users/${userId}/role`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ role: newRole }),
        signal: AbortSignal.timeout(3000),
      });
    } catch (e) {}

    usersCache = usersCache.map((u) =>
      u.id === userId ? { ...u, role: newRole } : u
    );
    setStorage("users", usersCache);
    return { success: true };
  },

  async deleteUser(userId) {
    try {
      const token = localStorage.getItem("tokoku_token");
      await fetch(`${BASE_URL}/admin/users/${userId}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal: AbortSignal.timeout(3000),
      });
    } catch (e) {}

    usersCache = usersCache.filter((u) => Number(u.id) !== Number(userId));
    setStorage("users", usersCache);
    return { success: true };
  },

  // 6. Checkout / Order Creation (Customer)
  async createOrder(orderData) {
    try {
      const token = localStorage.getItem("tokoku_token");
      const res = await fetch(`${BASE_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(orderData),
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const json = await res.json();
        return { success: true, data: json.data, source: "backend", message: json.message };
      }
    } catch (e) {
      console.info("Backend offline or error creating order, fallback to local storage");
    }

    // Fallback: simpan di local ordersCache
    const newId = Date.now();
    const orderNumber = `TKF-${Math.floor(10000 + Math.random() * 90000)}`;
    const newOrder = {
      id: newId,
      orderNumber,
      customer: {
        id: orderData.userId || 2,
        name: orderData.customerName || "Budi Santoso",
        email: orderData.customerEmail || "budi.santoso@email.com",
        phone: orderData.customerPhone || "081234567890",
        address: orderData.address || "Jl. Sudirman No. 45, Jakarta",
      },
      items: (orderData.items || []).map((it) => ({
        name: it.name,
        qty: it.qty || 1,
        price: it.price,
      })),
      total: orderData.totalAmount || 0,
      paymentStatus: "paid",
      paymentMethod: orderData.paymentMethod || "GoPay / Midtrans",
      shippingStatus: "pending",
      kitchenStatus: "Baru",
      date: new Date().toLocaleString("id-ID"),
    };

    ordersCache = [newOrder, ...ordersCache];
    setStorage("orders", ordersCache);
    return {
      success: true,
      data: {
        orderId: newId,
        orderNumber,
        totalAmount: orderData.totalAmount,
      },
      source: "local",
      message: "Pesanan berhasil dibuat (mode offline/lokal)!",
    };
  },
};
