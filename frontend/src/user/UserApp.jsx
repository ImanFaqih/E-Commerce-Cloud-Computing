import { useState, useEffect } from "react";
import Login from "../components/Login.jsx";
import Dashboard from "../components/Dashboard.jsx";
import Explorer from "../components/Explorer.jsx";
import Keranjang from "../components/Keranjang.jsx";
import Akun from "../components/Akun.jsx";

const DEFAULT_CART = [];

export default function UserApp() {
  const [page, setPage] = useState("dashboard"); // "login" | "dashboard" | "explorer" | "cart" | "account"
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const stored = localStorage.getItem("tokoku_current_user");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.role === "admin") {
          // Jika akun yang tersimpan adalah admin, pindahkan ke sesi admin
          localStorage.setItem("tokoku_admin_user", JSON.stringify(parsed));
          localStorage.removeItem("tokoku_current_user");
          window.location.href = "/admin";
          return null;
        }
        return parsed;
      }
    } catch {}
    return {
      id: 2,
      name: "Budi Santoso",
      email: "budi.santoso@email.com",
      role: "customer",
    };
  });

  useEffect(() => {
    if (currentUser?.role === "admin") {
      localStorage.setItem("tokoku_admin_user", JSON.stringify(currentUser));
      localStorage.removeItem("tokoku_current_user");
      window.location.href = "/admin";
    }
  }, [currentUser]);

  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem("tokoku_cart");
      return saved ? JSON.parse(saved) : DEFAULT_CART;
    } catch {
      return DEFAULT_CART;
    }
  });

  // Sinkronisasi cart ke localStorage
  useEffect(() => {
    try {
      localStorage.setItem("tokoku_cart", JSON.stringify(cartItems));
    } catch (e) {
      console.warn("Gagal simpan cart ke storage", e);
    }
  }, [cartItems]);

  const handleAddToCart = (product) => {
    setCartItems((prev) => {
      const prodId = product.id;
      const existing = prev.find(
        (item) => item.id === prodId || item.nama === product.name
      );
      if (existing) {
        return prev.map((item) =>
          item.id === prodId || item.nama === product.name
            ? { ...item, qty: (item.qty || 1) + 1 }
            : item
        );
      }
      const newItem = {
        id: prodId || Date.now(),
        nama: product.name,
        catatan: product.description || "Pesanan menu lezat",
        harga: Number(product.price || product.basePrice || 25000),
        hargaCoret:
          product.basePrice && product.discount
            ? Number(product.basePrice)
            : null,
        diskon: product.discount ? `-${product.discount}%` : null,
        qty: 1,
        max: Number(product.stock) || 50,
        stok: `Sisa ${product.stock || 10} porsi`,
        img: product.image || product.images?.[0] || "/assets/menu-ayam.png",
        pilih: true,
      };
      return [...prev, newItem];
    });
  };

  const cartCount = cartItems.length;

  const handleLogin = (user) => {
    if (user?.role === "admin") {
      localStorage.setItem("tokoku_admin_user", JSON.stringify(user));
      localStorage.removeItem("tokoku_current_user");
      window.location.href = "/admin";
      return;
    }
    if (user) {
      setCurrentUser(user);
      try {
        localStorage.setItem("tokoku_current_user", JSON.stringify(user));
      } catch {}
    }
    setPage("dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("tokoku_token");
    localStorage.removeItem("tokoku_current_user");
    setCurrentUser(null);
    setPage("login");
  };

  if (currentUser?.role === "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900 text-white font-sans">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-sky-400 border-t-transparent mx-auto mb-3" />
          <p className="text-sm font-bold">Mengarahkan ke Portal Administrator...</p>
        </div>
      </div>
    );
  }

  if (page === "login") {
    return <Login onLogin={handleLogin} />;
  }

  if (page === "explorer") {
    return (
      <Explorer
        currentUser={currentUser}
        cartCount={cartCount}
        onAddToCart={handleAddToCart}
        onBackToDashboard={() => setPage("dashboard")}
        onOpenCart={() => setPage("cart")}
        onOpenAccount={() => setPage("account")}
        onLogout={handleLogout}
      />
    );
  }

  if (page === "cart") {
    return (
      <Keranjang
        currentUser={currentUser}
        items={cartItems}
        setItems={setCartItems}
        onBackToDashboard={() => setPage("dashboard")}
        onOpenExplorer={() => setPage("explorer")}
        onOpenAccount={() => setPage("account")}
        onLogout={handleLogout}
      />
    );
  }

  if (page === "account") {
    return (
      <Akun
        currentUser={currentUser}
        cartCount={cartCount}
        onBackToDashboard={() => setPage("dashboard")}
        onOpenExplorer={() => setPage("explorer")}
        onOpenCart={() => setPage("cart")}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <Dashboard
      currentUser={currentUser}
      cartCount={cartCount}
      onAddToCart={handleAddToCart}
      onLogout={handleLogout}
      onOpenExplorer={() => setPage("explorer")}
      onOpenCart={() => setPage("cart")}
      onOpenAccount={() => setPage("account")}
    />
  );
}
