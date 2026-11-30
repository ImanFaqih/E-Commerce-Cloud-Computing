import { useState, useEffect } from "react";
import UserApp from "./user/UserApp.jsx";
import AdminPortal from "./admin/AdminPortal.jsx";

export default function App() {
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname);

  useEffect(() => {
    // Bersihkan cache produk/kategori/pesanan dummy lama agar 100% murni dari database MySQL
    try {
      localStorage.removeItem("tokoku_products");
      localStorage.removeItem("tokoku_categories");
      localStorage.removeItem("tokoku_orders");
    } catch {}

    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
    };

    window.addEventListener("popstate", handleLocationChange);
    return () => {
      window.removeEventListener("popstate", handleLocationChange);
    };
  }, []);

  const navigateTo = (path) => {
    window.history.pushState(null, "", path);
    setCurrentPath(path);
  };

  const isAdminRoute = currentPath.startsWith("/admin");

  if (isAdminRoute) {
    return <AdminPortal onNavigateToStore={() => navigateTo("/")} />;
  }

  return <UserApp />;
}
