import React, { useState, useEffect } from "react";
import { BrowserRouter } from "react-router-dom";
import Login from "../components/Login.jsx";
import AdminApp from "./App.jsx";
import { StoreProvider } from "./store.jsx";
import "./styles.css";

class AdminErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("AdminPanel Crash Intercepted:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] p-4 font-sans text-[#131B2E]">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#006591] mb-4">
              <span className="text-2xl font-black">MF</span>
            </div>
            <h2 className="text-lg font-black text-slate-900">Sinkronisasi Panel Admin</h2>
            <p className="mt-2 text-xs text-slate-500 leading-relaxed">
              Sedang memperbarui struktur data dengan database MySQL. Silakan muat ulang tampilan untuk menyinkronkan kembali.
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem("tokoku_products");
                    localStorage.removeItem("tokoku_orders");
                  } catch (e) {}
                  window.location.reload();
                }}
                className="flex-1 rounded-xl bg-[#006591] py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#005175] transition"
              >
                Muat Ulang Panel
              </button>
              {this.props.onBackToStore && (
                <button
                  type="button"
                  onClick={this.props.onBackToStore}
                  className="rounded-xl bg-slate-100 py-2.5 px-4 text-xs font-bold text-slate-700 hover:bg-slate-200 transition"
                >
                  Kembali ke Toko
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function AdminPortal({ onNavigateToStore }) {
  const [adminUser, setAdminUser] = useState(() => {
    try {
      const stored = localStorage.getItem("tokoku_admin_user");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.role === "admin") return parsed;
      }
    } catch {}
    return null;
  });

  const handleLoginSuccess = (user) => {
    setAdminUser(user);
    try {
      localStorage.setItem("tokoku_admin_user", JSON.stringify(user));
    } catch {}
  };

  const handleLogout = () => {
    localStorage.removeItem("tokoku_admin_user");
    localStorage.removeItem("tokoku_admin_token");
    localStorage.removeItem("tokoku_token");
    setAdminUser(null);
  };

  const handleBackToStore = () => {
    if (onNavigateToStore) {
      onNavigateToStore();
    } else {
      window.location.href = "/";
    }
  };

  if (!adminUser) {
    return (
      <Login
        onLogin={(user) => {
          if (user?.role === "admin") {
            handleLoginSuccess(user);
          } else if (user) {
            try {
              localStorage.setItem("tokoku_current_user", JSON.stringify(user));
            } catch {}
            handleBackToStore();
          }
        }}
      />
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#F8FAFC]">
      <AdminErrorBoundary onBackToStore={handleBackToStore}>
        <BrowserRouter basename="/admin">
          <StoreProvider>
            <AdminApp
              onBackToStore={handleBackToStore}
              onLogout={handleLogout}
              currentUser={adminUser}
            />
          </StoreProvider>
        </BrowserRouter>
      </AdminErrorBoundary>
    </div>
  );
}
