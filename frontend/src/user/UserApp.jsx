import { useState, useEffect } from "react";
import Login from "../components/Login.jsx";
import Dashboard from "../components/Dashboard.jsx";
import Explorer from "../components/Explorer.jsx";
import Keranjang from "../components/Keranjang.jsx";
import Akun from "../components/Akun.jsx";
import DetailMenu from "../components/DetailMenu.jsx";
import UserBottomNav from "../components/UserBottomNav.jsx";

const DEFAULT_CART = [];

export default function UserApp() {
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
    return null;
  });
  const [page, setPage] = useState(() => (currentUser ? "dashboard" : "login")); // "login" | "dashboard" | "explorer" | "detail" | "cart" | "account"
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [previousPage, setPreviousPage] = useState("dashboard");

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

  const handleAddToCart = (product, qtyToAdd = 1) => {
    const addCount = Math.max(1, Number(qtyToAdd) || 1);
    setCartItems((prev) => {
      const prodId = product.id;
      const existing = prev.find(
        (item) => item.id === prodId || item.nama === product.name
      );
      if (existing) {
        return prev.map((item) =>
          item.id === prodId || item.nama === product.name
            ? { ...item, qty: (item.qty || 1) + addCount }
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
        qty: addCount,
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

  if (!currentUser || page === "login") {
    return <Login onLogin={handleLogin} />;
  }

  const handleOpenDetail = (product) => {
    setSelectedProduct(product);
    setPreviousPage(page === "explorer" ? "explorer" : "dashboard");
    setPage("detail");
  };

  const renderPage = () => {
    if (page === "detail" && selectedProduct) {
      return (
        <DetailMenu
          item={selectedProduct}
          cartCount={cartCount}
          onBack={() => setPage(previousPage)}
          onAddToCart={handleAddToCart}
          onOpenCart={() => setPage("cart")}
        />
      );
    }

    if (page === "explorer") {
      return (
        <Explorer
          currentUser={currentUser}
          cartCount={cartCount}
          onAddToCart={handleAddToCart}
          onOpenDetail={handleOpenDetail}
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
        onOpenDetail={handleOpenDetail}
        onLogout={handleLogout}
        onOpenExplorer={() => setPage("explorer")}
        onOpenCart={() => setPage("cart")}
        onOpenAccount={() => setPage("account")}
      />
    );
  };

  return (
    <>
      {renderPage()}
      <UserBottomNav
        activePage={page}
        previousPage={previousPage}
        cartCount={cartCount}
        onNavigate={(nextPage) => setPage(nextPage)}
      />
    </>
  );
}
