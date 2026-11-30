import { useState, useEffect } from "react";
import {
  IconArrowLeft,
  IconChevronDown,
  IconChevronRight,
  IconChefHat,
  IconCircleCheck,
  IconCreditCard,
  IconCrown,
  IconFileText,
  IconHeart,
  IconHelpCircle,
  IconHome,
  IconLogout,
  IconMail,
  IconMapPin,
  IconMessageDots,
  IconMotorbike,
  IconNavigation,
  IconPencil,
  IconPhone,
  IconShieldLock,
  IconShoppingBag,
  IconStarFilled,
  IconTicket,
  IconTools,
  IconTruckDelivery,
  IconUser,
  IconLayoutDashboard,
  IconX,
  IconPlus,
} from "@tabler/icons-react";
import { adminApi } from "../lib/adminApi.js";

export default function Akun({
  onBackToDashboard,
  onOpenExplorer,
  onOpenCart,
  onOpenAdmin,
  onLogout,
  currentUser,
  cartCount = 0,
}) {
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyFilter, setHistoryFilter] = useState("all"); // 'all' | 'dapur' | 'dimasak' | 'diantar' | 'selesai'
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);

  const [userName, setUserName] = useState(currentUser?.name || "Budi Santoso");
  const [userEmail] = useState(currentUser?.email || "budi.santoso@email.com");
  const [userPhone, setUserPhone] = useState(currentUser?.phone || "+62 812-3456-7890");
  const isAdmin = currentUser?.role === "admin";

  // Alamat tersimpan
  const [addresses, setAddresses] = useState(() => {
    try {
      const saved = localStorage.getItem("tokoku_addresses");
      return saved
        ? JSON.parse(saved)
        : [
            { id: 1, label: "Rumah (Utama)", text: "Jl. Sudirman No. 45, Jakarta Selatan", isDefault: true },
            { id: 2, label: "Kantor", text: "Gedung Cyber 2 Lantai 15, Jl. HR Rasuna Said, Jakarta Selatan", isDefault: false },
          ];
    } catch {
      return [{ id: 1, label: "Rumah (Utama)", text: "Jl. Sudirman No. 45, Jakarta Selatan", isDefault: true }];
    }
  });

  const [newLabel, setNewLabel] = useState("");
  const [newText, setNewText] = useState("");

  // Daftar Pesanan
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  const loadUserOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await adminApi.getUserOrders(currentUser?.id);
      if (res.success && res.data) {
        setOrders(res.data);
      }
    } catch (e) {
      console.warn("Gagal muat pesanan akun", e);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    loadUserOrders();
  }, [currentUser?.id]);

  // Hitung jumlah status pesanan
  const dapurCount = orders.filter(
    (o) => (o.kitchenStatus === "Baru" || o.shippingStatus === "pending")
  ).length;

  const masakCount = orders.filter(
    (o) => (o.kitchenStatus === "Dimasak" || o.shippingStatus === "processing")
  ).length;

  const antarCount = orders.filter(
    (o) => (o.kitchenStatus === "Diantar" || o.shippingStatus === "shipped")
  ).length;

  const selesaiCount = orders.filter(
    (o) => (o.kitchenStatus === "Selesai" || o.shippingStatus === "delivered")
  ).length;

  // Pesanan aktif terbaru (prioritas yang masih proses antar/masak/baru, atau pesanan terakhir)
  const activeOrder =
    orders.find(
      (o) => o.shippingStatus !== "delivered" && o.kitchenStatus !== "Selesai"
    ) || orders[0] || null;

  // Filter riwayat
  const filteredOrders = orders.filter((o) => {
    if (historyFilter === "all") return true;
    if (historyFilter === "dapur") return o.kitchenStatus === "Baru" || o.shippingStatus === "pending";
    if (historyFilter === "dimasak") return o.kitchenStatus === "Dimasak" || o.shippingStatus === "processing";
    if (historyFilter === "diantar") return o.kitchenStatus === "Diantar" || o.shippingStatus === "shipped";
    if (historyFilter === "selesai") return o.kitchenStatus === "Selesai" || o.shippingStatus === "delivered";
    return true;
  });

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const updated = {
      ...currentUser,
      name: userName,
      phone: userPhone,
    };
    try {
      localStorage.setItem("tokoku_current_user", JSON.stringify(updated));
    } catch {}
    setShowEditProfileModal(false);
  };

  const handleAddAddress = (e) => {
    e.preventDefault();
    if (!newLabel.trim() || !newText.trim()) return;
    const newAddr = {
      id: Date.now(),
      label: newLabel.trim(),
      text: newText.trim(),
      isDefault: addresses.length === 0,
    };
    const nextAddrs = [...addresses, newAddr];
    setAddresses(nextAddrs);
    try {
      localStorage.setItem("tokoku_addresses", JSON.stringify(nextAddrs));
    } catch {}
    setNewLabel("");
    setNewText("");
  };

  const defaultAddress = addresses.find((a) => a.isDefault) || addresses[0];

  return (
    <div className="min-h-screen bg-[#FAF8FF] text-[#131B2E] font-sans antialiased">
      {/* ── Header ── */}
      <header className="fixed inset-x-0 top-0 z-20 bg-white/95 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2">
            <button
              onClick={onBackToDashboard}
              aria-label="Kembali"
              className="flex size-9 items-center justify-center rounded-xl bg-[#F2F3FF] text-[#006591] transition hover:bg-[#EAEDFF]"
            >
              <IconArrowLeft size={18} />
            </button>
            <div className="flex flex-col">
              <span className="text-base font-extrabold tracking-tight text-[#006591]">
                Toko<span className="text-[#0EA5E9]">Ku</span> Food
              </span>
              <button
                type="button"
                onClick={() => setShowAddressModal(true)}
                className="flex items-center gap-0.5 py-0.5 text-xs text-[#3E4850]"
              >
                <span className="font-medium">Antar ke:</span>
                <span className="max-w-[140px] truncate font-bold text-[#131B2E]">
                  {defaultAddress?.text || "Pilih Alamat"}
                </span>
                <IconChevronDown size={10} className="text-[#0EA5E9]" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenCart}
              className="relative flex size-11 items-center justify-center text-[#3E4850] transition hover:text-[#0EA5E9]"
              aria-label="Keranjang"
            >
              <IconShoppingBag size={20} />
              {cartCount > 0 && (
                <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#BB0112] px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </button>

            <div className="flex size-8 items-center justify-center rounded-full bg-[#006591] text-sm font-bold text-white shadow-sm ring-2 ring-[#0EA5E9]/30">
              {userName.charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="mx-auto max-w-3xl pb-24 pt-20 px-4">
        {/* ── Profil Card ── */}
        <section className="relative overflow-hidden rounded-2xl bg-white p-4 shadow-sm border border-[#E2E7FF]/60">
          <div className="absolute -right-8 -top-8 size-28 rounded-full bg-[#C9E6FF]/40 blur-2xl pointer-events-none" />

          <div className="relative flex items-center gap-3.5">
            <div className="relative shrink-0">
              <div className="size-16 overflow-hidden rounded-full bg-gradient-to-tr from-[#0EA5E9] to-[#006591] p-0.5 shadow-sm">
                <div className="flex h-full w-full items-center justify-center rounded-full bg-[#006591] text-xl font-extrabold text-white">
                  {userName.charAt(0).toUpperCase()}
                </div>
              </div>
              <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-[#006E2F] text-white shadow">
                <IconCircleCheck size={12} stroke={3} />
              </span>
            </div>

            <div className="flex flex-1 flex-col items-start min-w-0">
              <h1 className="text-base font-bold text-[#131B2E] tracking-tight truncate">
                {userName}
              </h1>
              <span
                className={`mt-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-wide ${
                  isAdmin ? "bg-purple-100 text-purple-900" : "bg-[#C9E6FF] text-[#001E2F]"
                }`}
              >
                {isAdmin ? <IconShieldLock size={11} className="text-purple-700" /> : <IconCrown size={11} className="text-[#006591]" />}
                {isAdmin ? "ADMINISTRATOR" : "VIP MEMBER"}
              </span>
              <p className="mt-1 flex items-center gap-1 text-[11px] text-[#6E7881] truncate">
                <IconPhone size={11} /> {userPhone}
              </p>
              <p className="flex items-center gap-1 text-[11px] text-[#6E7881] truncate">
                <IconMail size={11} /> {userEmail}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowEditProfileModal(true)}
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#EAEDFF] text-[#006591] transition hover:bg-[#C9E6FF]"
              aria-label="Edit profil"
            >
              <IconPencil size={15} />
            </button>
          </div>

          <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 px-0.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#131B2E]">
              <span className="text-[#0EA5E9]">
                <IconTicket size={16} />
              </span>
              <span>3 Voucher Diskon Siap Dipakai</span>
            </div>
            <button
              onClick={() => alert("Kupon aktif: MAKANPUAS (Diskon Rp 15.000 + Gratis Ongkir)")}
              className="flex items-center gap-0.5 text-xs font-semibold text-[#006591] hover:underline"
            >
              Lihat <IconChevronRight size={12} />
            </button>
          </div>
        </section>

        {/* ── CARD AKSES PANEL ADMIN E-COMMERCE (Hanya jika admin) ── */}
        {isAdmin && (
          <section className="mt-3.5">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#006591] to-[#008AC6] p-4 text-white shadow-md">
              <div className="absolute -right-6 -bottom-6 size-24 rounded-full bg-white/10 blur-xl pointer-events-none" />
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur-md text-white shadow-inner">
                    <IconLayoutDashboard size={22} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-extrabold text-white">Panel Admin E-Commerce</h2>
                      <span className="rounded-md bg-emerald-400/20 px-1.5 py-0.2 text-[9px] font-bold text-emerald-200 uppercase tracking-wide">
                        Terhubung
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-white/80">
                      Kelola Produk, Stok, Kategori, Pesanan Masuk &amp; Pelanggan
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2 pt-2 border-t border-white/15">
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white py-2 text-xs font-extrabold text-[#006591] shadow-sm transition hover:bg-[#F2F3FF] active:scale-[0.99]"
                >
                  <IconShieldLock size={15} />
                  Buka Panel Admin
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ── Pesanan Aktif ── */}
        <section className="mt-3.5">
          {activeOrder ? (
            <div className="flex flex-col gap-2 rounded-2xl bg-gradient-to-r from-[#C9E6FF]/80 to-white p-3.5 shadow-sm border border-[#0EA5E9]/20">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-[#006E2F] shadow-sm">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00B351] opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-[#006E2F]" />
                  </span>
                  PESANAN AKTIF
                </span>
                <span className="text-xs font-semibold text-[#6E7881]">
                  No. #{activeOrder.orderNumber || activeOrder.order_number || activeOrder.id}
                </span>
              </div>

              <div className="mt-1 flex items-center gap-3">
                <div className="size-12 shrink-0 overflow-hidden rounded-xl bg-[#EAEDFF] border border-white">
                  <img
                    src={activeOrder.items?.[0]?.image || "/assets/menu-ayam.png"}
                    alt="Menu Pesanan"
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      e.target.src = "/assets/menu-ayam.png";
                    }}
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-xs font-bold text-[#131B2E]">
                    {activeOrder.items?.[0]?.name || "Pesanan Menu Lezat"}
                    {activeOrder.items?.length > 1 ? ` (+${activeOrder.items.length - 1} menu lain)` : ""}
                  </h2>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#3E4850] truncate">
                    <IconMotorbike size={14} className="text-[#0EA5E9]" />
                    <span className="font-medium text-[#006591]">
                      Status: {activeOrder.kitchenStatus || activeOrder.shippingStatus || "Diproses Resto"} •
                    </span>
                    <b className="font-bold">
                      Rp {Number(activeOrder.total || activeOrder.total_amount || 0).toLocaleString("id-ID")}
                    </b>
                  </p>
                </div>
              </div>

              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(activeOrder)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#006591] py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#005175]"
                >
                  <IconNavigation size={14} />
                  Lihat Detail &amp; Lacak Pesanan
                </button>
                <button
                  type="button"
                  onClick={() => alert(`Menghubungi Driver TokoKu untuk pesanan #${activeOrder.orderNumber || activeOrder.id}...`)}
                  className="flex size-9 items-center justify-center rounded-xl bg-white text-[#006591] shadow-sm hover:bg-[#F2F3FF]"
                  aria-label="Hubungi driver"
                >
                  <IconMessageDots size={18} />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white p-5 text-center shadow-sm border border-[#E2E7FF]/60">
              <div className="flex size-12 items-center justify-center rounded-full bg-[#F2F3FF] text-[#006591] mb-2">
                <IconShoppingBag size={22} />
              </div>
              <h3 className="text-xs font-bold text-[#131B2E]">Belum Ada Pesanan Aktif</h3>
              <p className="mt-0.5 text-[11px] text-[#6E7881]">
                Yuk nikmati menu kuliner favoritmu dengan harga promo hari ini!
              </p>
              <button
                type="button"
                onClick={onOpenExplorer}
                className="mt-3 rounded-xl bg-[#0EA5E9] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#0284C7] transition"
              >
                Jelajahi Menu Makanan
              </button>
            </div>
          )}
        </section>

        {/* ── Status Pesanan Kuliner Saya ── */}
        <section className="mt-3.5 rounded-2xl bg-white p-3.5 shadow-sm border border-[#E2E7FF]/60">
          <div className="flex items-center justify-between pb-2.5">
            <h2 className="text-xs font-bold text-[#131B2E]">
              Pesanan Kuliner Saya
            </h2>
            <button
              onClick={() => {
                setHistoryFilter("all");
                setShowHistoryModal(true);
              }}
              className="flex items-center gap-0.5 text-xs font-semibold text-[#006591] hover:underline"
            >
              Riwayat ({orders.length}) <IconChevronRight size={12} />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[
              {
                label: "Dapur",
                filter: "dapur",
                count: dapurCount,
                sub: `${dapurCount} pesanan`,
                badge: dapurCount > 0 ? dapurCount : null,
                Icon: IconChefHat,
                subColor: "text-[#6E7881]",
              },
              {
                label: "Dimasak",
                filter: "dimasak",
                count: masakCount,
                sub: `${masakCount} proses`,
                badge: masakCount > 0 ? masakCount : null,
                Icon: IconTools,
                subColor: "text-[#B45309]",
              },
              {
                label: "Diantar",
                filter: "diantar",
                count: antarCount,
                sub: `${antarCount} jalan`,
                badge: antarCount > 0 ? antarCount : null,
                Icon: IconTruckDelivery,
                subColor: "text-[#006591]",
              },
              {
                label: "Selesai",
                filter: "selesai",
                count: selesaiCount,
                sub: `${selesaiCount} selesai`,
                badge: selesaiCount > 0 ? selesaiCount : null,
                badgeColor: "bg-[#006E2F]",
                Icon: IconStarFilled,
                subColor: "text-[#3E4850]",
              },
            ].map((step, idx) => (
              <div
                key={idx}
                onClick={() => {
                  setHistoryFilter(step.filter);
                  setShowHistoryModal(true);
                }}
                className="flex flex-col items-center justify-center rounded-xl bg-[#FAF8FF] py-2.5 px-1 text-center transition hover:bg-[#F2F3FF] cursor-pointer"
              >
                <div className="relative flex size-10 items-center justify-center rounded-full bg-[#E2E7FF] text-[#006591]">
                  <step.Icon size={18} />
                  {step.badge && (
                    <span
                      className={`absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full text-[9px] font-bold text-white shadow-sm ${
                        step.badgeColor || "bg-[#BB0112]"
                      }`}
                    >
                      {step.badge}
                    </span>
                  )}
                </div>
                <span className="mt-1.5 text-xs font-semibold text-[#131B2E]">
                  {step.label}
                </span>
                <span className={`text-[10px] font-bold ${step.subColor}`}>
                  {step.sub}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* ── Aktivitas & Preferensi ── */}
        <section className="mt-3.5 rounded-2xl bg-white p-2 shadow-sm border border-[#E2E7FF]/60">
          <h3 className="px-3 pt-2 text-[10px] font-extrabold uppercase tracking-wider text-[#6E7881]">
            Aktivitas &amp; Preferensi
          </h3>

          <div className="mt-1 flex flex-col">
            {[
              ...(isAdmin ? [{
                title: "Panel Admin & Manajemen Toko",
                desc: "Katalog Produk, Kategori, Pesanan & Pelanggan",
                pill: "Admin",
                Icon: IconLayoutDashboard,
                onClick: onOpenAdmin,
              }] : []),
              {
                title: "Daftar Alamat Tersimpan",
                desc: `${addresses.length} Alamat pengantaran tersimpan`,
                Icon: IconMapPin,
                onClick: () => setShowAddressModal(true),
              },
              {
                title: "Riwayat Transaksi Lengkap",
                desc: `${orders.length} Transaksi kuliner tercatat`,
                Icon: IconHeart,
                onClick: () => {
                  setHistoryFilter("all");
                  setShowHistoryModal(true);
                },
              },
              {
                title: "Metode Pembayaran & E-Wallet",
                desc: "TokoKu Pay, GoPay, QRIS, Transfer Bank",
                Icon: IconCreditCard,
                onClick: () => alert("Metode Pembayaran: Mendukung QRIS, GoPay, OVO, dan Virtual Account!"),
              },
              {
                title: "Voucher & Kupon Saya",
                desc: "Kupon MAKANPUAS aktif",
                pill: "Hemat",
                Icon: IconTicket,
                onClick: () => alert("Kupon Aktif: MAKANPUAS (Diskon Rp 15.000)"),
              },
            ].map((row, idx) => (
              <div
                key={idx}
                onClick={row.onClick}
                className="flex items-center gap-3 rounded-xl p-2.5 transition hover:bg-[#F2F3FF] cursor-pointer"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#F2F3FF] text-[#006591]">
                  <row.Icon size={18} />
                </div>
                <div className="flex flex-1 items-center justify-between min-w-0 pr-1">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#131B2E]">
                      {row.title}
                    </p>
                    <p className="truncate text-[11px] text-[#6E7881]">
                      {row.desc}
                    </p>
                  </div>
                  {row.pill && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-800 shrink-0 ml-2">
                      {row.pill}
                    </span>
                  )}
                </div>
                <IconChevronRight size={14} className="text-[#6E7881]" />
              </div>
            ))}
          </div>
        </section>

        {/* ── Pusat Bantuan & Keamanan ── */}
        <section className="mt-3.5 rounded-2xl bg-white p-2 shadow-sm border border-[#E2E7FF]/60">
          <h3 className="px-3 pt-2 text-[10px] font-extrabold uppercase tracking-wider text-[#6E7881]">
            Pusat Bantuan &amp; Keamanan
          </h3>

          <div className="mt-1 flex flex-col">
            {[
              {
                title: "Pusat Bantuan & Layanan CS",
                desc: "Respon 24 Jam via WhatsApp Customer Support",
                Icon: IconHelpCircle,
                onClick: () => alert("Customer Service WhatsApp TokoKu: +62 812-3456-7890"),
              },
              {
                title: "Pengaturan Akun & Edit Profil",
                desc: "Nama, Nomor Telepon, Alamat Email",
                Icon: IconShieldLock,
                onClick: () => setShowEditProfileModal(true),
              },
              {
                title: "Tentang TokoKu E-Commerce Cloud",
                desc: "Versi Full-Stack v2.4 (React + PHP MySQL)",
                Icon: IconFileText,
                onClick: () => alert("TokoKu E-Commerce Cloud Platform - Didukung oleh MySQL tokoku_db & React Vite"),
              },
            ].map((row, idx) => (
              <div
                key={idx}
                onClick={row.onClick}
                className="flex items-center gap-3 rounded-xl p-2.5 transition hover:bg-[#F2F3FF] cursor-pointer"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#F2F3FF] text-[#006591]">
                  <row.Icon size={18} />
                </div>
                <div className="flex flex-1 flex-col min-w-0">
                  <p className="truncate text-xs font-bold text-[#131B2E]">
                    {row.title}
                  </p>
                  <p className="truncate text-[11px] text-[#6E7881]">
                    {row.desc}
                  </p>
                </div>
                <IconChevronRight size={14} className="text-[#6E7881]" />
              </div>
            ))}
          </div>
        </section>

        {/* ── Tombol Keluar ── */}
        <section className="mt-5 pb-6">
          <button
            type="button"
            onClick={() => setShowLogoutDialog(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3 px-4 font-bold text-xs text-[#BB0112] shadow-sm border border-[#E2E7FF]/60 transition hover:bg-rose-50/50 active:scale-[0.99]"
          >
            <IconLogout size={16} />
            Keluar dari Akun
          </button>
        </section>
      </main>

      {/* ── MODAL: RIWAYAT PESANAN LENGKAP ── */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in">
          <div className="flex h-full max-h-[85vh] w-full max-w-lg flex-col rounded-2xl bg-white shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <div className="flex items-center gap-2">
                <div className="flex size-9 items-center justify-center rounded-xl bg-[#F2F3FF] text-[#006591]">
                  <IconHeart size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#131B2E]">Riwayat Pesanan Anda</h3>
                  <p className="text-[11px] text-[#6E7881]">Total {orders.length} transaksi kuliner</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                <IconX size={16} />
              </button>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-1 overflow-x-auto border-b border-slate-100 bg-[#FAF8FF] px-3 py-2 text-xs font-semibold">
              {[
                { id: "all", label: "Semua" },
                { id: "dapur", label: "Dapur" },
                { id: "dimasak", label: "Dimasak" },
                { id: "diantar", label: "Diantar" },
                { id: "selesai", label: "Selesai" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setHistoryFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    historyFilter === tab.id
                      ? "bg-[#006591] text-white shadow-sm"
                      : "bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Order List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {filteredOrders.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Tidak ada pesanan dengan status ini.
                </div>
              ) : (
                filteredOrders.map((ord) => (
                  <div
                    key={ord.id || ord.orderNumber}
                    onClick={() => setSelectedOrder(ord)}
                    className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-[#0EA5E9] cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-[#006591]">
                        #{ord.orderNumber || ord.order_number || ord.id}
                      </span>
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#006591]">
                        {ord.kitchenStatus || ord.shippingStatus || "Baru"}
                      </span>
                    </div>

                    <div className="text-xs text-slate-700">
                      {ord.items && ord.items.length > 0 ? (
                        <div className="space-y-1">
                          {ord.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-[11px]">
                              <span>{item.qty}x {item.name}</span>
                              <span className="font-semibold">
                                Rp {Number(item.price * item.qty).toLocaleString("id-ID")}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-500">Pesanan Menu Makanan</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                      <span className="text-[11px] text-slate-400">
                        {ord.date || ord.created_at || "Baru saja"}
                      </span>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-500">Total: </span>
                        <span className="font-extrabold text-[#0EA5E9]">
                          Rp {Number(ord.total || ord.total_amount || 0).toLocaleString("id-ID")}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: DETAIL PESANAN & TRACKING ── */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-extrabold text-[#131B2E]">
                  Detail Pesanan #{selectedOrder.orderNumber || selectedOrder.order_number || selectedOrder.id}
                </h3>
                <p className="text-[10px] text-[#6E7881]">
                  Metode: {selectedOrder.paymentMethod || "GoPay / QRIS"} • Status: {selectedOrder.kitchenStatus || selectedOrder.shippingStatus || "Diproses"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="flex size-7 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                <IconX size={14} />
              </button>
            </div>

            <div className="mt-3 max-h-60 overflow-y-auto space-y-2 pr-1">
              {(selectedOrder.items || []).map((it, idx) => (
                <div key={idx} className="flex justify-between items-center rounded-lg bg-slate-50 p-2 text-xs">
                  <div>
                    <p className="font-bold text-slate-800">{it.name}</p>
                    <p className="text-[10px] text-slate-400">Qty: {it.qty}x</p>
                  </div>
                  <span className="font-extrabold text-[#006591]">
                    Rp {Number(it.price * it.qty).toLocaleString("id-ID")}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3 rounded-xl bg-[#F2F3FF] p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Alamat Antar:</span>
                <span className="font-semibold text-slate-800 text-right max-w-[200px] truncate">
                  {selectedOrder.address || defaultAddress?.text || "Jl. Sudirman No. 45"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Pembayaran:</span>
                <span className="font-extrabold text-[#0EA5E9]">
                  Rp {Number(selectedOrder.total || selectedOrder.total_amount || 0).toLocaleString("id-ID")}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedOrder(null)}
              className="mt-4 w-full rounded-xl bg-[#006591] py-2.5 text-xs font-bold text-white shadow hover:bg-[#005175] transition"
            >
              Tutup Detail
            </button>
          </div>
        </div>
      )}

      {/* ── MODAL: DAFTAR ALAMAT TERSIMPAN ── */}
      {showAddressModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <IconMapPin size={18} className="text-[#0EA5E9]" />
                <h3 className="text-sm font-bold text-[#131B2E]">Alamat Pengantaran</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddressModal(false)}
                className="flex size-7 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                <IconX size={14} />
              </button>
            </div>

            <div className="mt-3 max-h-52 overflow-y-auto space-y-2">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  onClick={() => {
                    const updated = addresses.map((a) => ({ ...a, isDefault: a.id === addr.id }));
                    setAddresses(updated);
                    try {
                      localStorage.setItem("tokoku_addresses", JSON.stringify(updated));
                    } catch {}
                  }}
                  className={`flex flex-col rounded-xl p-3 text-xs border transition cursor-pointer ${
                    addr.isDefault
                      ? "border-[#0EA5E9] bg-sky-50/50"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-800">{addr.label}</span>
                    {addr.isDefault && (
                      <span className="rounded bg-[#0EA5E9] px-1.5 py-0.5 text-[9px] font-bold text-white">
                        Alamat Utama
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">{addr.text}</p>
                </div>
              ))}
            </div>

            {/* Tambah Alamat Form */}
            <form onSubmit={handleAddAddress} className="mt-3 pt-3 border-t border-slate-100 space-y-2">
              <p className="text-[11px] font-bold text-slate-700">Tambah Alamat Baru</p>
              <input
                type="text"
                placeholder="Label (Contoh: Kost / Apartemen)"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="w-full rounded-xl bg-slate-50 px-3 py-2 text-xs border border-slate-200 outline-none focus:border-[#0EA5E9]"
              />
              <textarea
                placeholder="Alamat lengkap pengantaran..."
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                rows={2}
                className="w-full rounded-xl bg-slate-50 px-3 py-2 text-xs border border-slate-200 outline-none focus:border-[#0EA5E9]"
              />
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#006591] py-2 text-xs font-bold text-white shadow hover:bg-[#005175] transition"
              >
                <IconPlus size={14} /> Tambah Alamat
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: EDIT PROFIL ── */}
      {showEditProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-[#131B2E]">Edit Informasi Profil</h3>
              <button
                type="button"
                onClick={() => setShowEditProfileModal(false)}
                className="flex size-7 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                <IconX size={14} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="mt-3 space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700">Nama Lengkap</label>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-slate-50 px-3 py-2 text-xs border border-slate-200 outline-none focus:border-[#0EA5E9]"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700">Nomor Telepon / WhatsApp</label>
                <input
                  type="text"
                  value={userPhone}
                  onChange={(e) => setUserPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-slate-50 px-3 py-2 text-xs border border-slate-200 outline-none focus:border-[#0EA5E9]"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditProfileModal(false)}
                  className="flex-1 rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-[#006591] py-2.5 text-xs font-bold text-white shadow hover:bg-[#005175]"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal Dialog Konfirmasi Keluar ── */}
      {showLogoutDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <h4 className="text-base font-bold text-[#131B2E]">
              Keluar dari akun?
            </h4>
            <p className="mt-1.5 text-xs text-[#6E7881]">
              Kamu perlu masuk lagi untuk melacak pesanan dan menikmati promo.
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowLogoutDialog(false)}
                className="flex-1 rounded-xl bg-[#EAEDFF] py-2.5 text-xs font-bold text-[#3E4850] transition hover:bg-[#E2E7FF]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutDialog(false);
                  onLogout();
                }}
                className="flex-1 rounded-xl bg-[#BB0112] py-2.5 text-xs font-bold text-white shadow transition hover:bg-red-700"
              >
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Bottom Nav ── */}
      <nav className="fixed inset-x-0 bottom-0 z-20 bg-white/95 shadow-[0_-2px_10px_rgba(0,0,0,0.04)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-around px-2">
          <button
            onClick={onBackToDashboard}
            className="flex h-12 w-16 flex-col items-center justify-center gap-0.5 text-xs text-[#3E4850] transition hover:text-[#0EA5E9]"
          >
            <IconHome size={18} />
            Beranda
          </button>

          <button
            onClick={onOpenExplorer}
            className="flex h-12 w-16 flex-col items-center justify-center gap-0.5 text-xs text-[#3E4850] transition hover:text-[#0EA5E9]"
          >
            <IconTools size={18} />
            Kategori
          </button>

          <button
            onClick={onOpenCart}
            className="relative flex h-12 w-16 flex-col items-center justify-center gap-0.5 text-xs text-[#3E4850] transition hover:text-[#0EA5E9]"
          >
            <span className="relative">
              <IconShoppingBag size={18} />
              {cartCount > 0 && (
                <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#BB0112] px-1 text-[9px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </span>
            Keranjang
          </button>

          <button className="flex h-12 w-16 flex-col items-center justify-center gap-0.5 text-xs text-[#0EA5E9] font-bold">
            <IconUser size={18} />
            Akun
          </button>
        </div>
      </nav>
    </div>
  );
}