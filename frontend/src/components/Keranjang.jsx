import { useState } from "react";
import {
  IconArrowLeft,
  IconChevronDown,
  IconChevronRight,
  IconHome,
  IconMapPin,
  IconMinus,
  IconNotes,
  IconPencil,
  IconPlus,
  IconShoppingBag,
  IconTag,
  IconTicket,
  IconTools,
  IconTrash,
  IconUser,
  IconX,
  IconAlertTriangle,
  IconCircleCheck,
  IconInfoCircle,
  IconRefresh,
  IconReceipt,
} from "@tabler/icons-react";
import { adminApi } from "../lib/adminApi.js";

const VOUCHERS = [
  { kode: "MAKANPUAS", minBelanja: 50000, diskon: 15000, freeOngkir: true, label: "Hemat Rp 15.000 + Gratis Ongkir · Min. Rp 50.000" },
  { kode: "HEMAT10", minBelanja: 75000, diskon: 10000, freeOngkir: false, label: "Hemat Rp 10.000 · Min. Rp 75.000" },
  { kode: "MAKAN5000", minBelanja: 30000, diskon: 5000, freeOngkir: false, label: "Hemat Rp 5.000 · Min. Rp 30.000" },
];
const DEFAULT_ADDRESSES = [
  { id: 1, label: "Kantor", detail: "Jl. Sudirman No. 45, Jakarta Pusat" },
  { id: 2, label: "Rumah", detail: "Jl. Melati No. 12, Jakarta Selatan" },
  { id: 3, label: "Kost", detail: "Jl. Kenanga No. 8, Jakarta Barat" },
];
const PAYMENT_METHODS = [
  { name: "GoPay / Midtrans", note: "E-wallet · Pembayaran instan" },
  { name: "TokoKu Pay", note: "Dompet TokoKu · Bebas biaya admin" },
  { name: "QRIS", note: "Scan QR semua e-wallet & m-banking" },
  { name: "BCA Virtual Account", note: "Transfer otomatis virtual account" },
  { name: "Kartu Debit Mandiri", note: "Debit online · Verifikasi aman" },
  { name: "COD / Tunai", note: "Bayar tunai saat pesanan tiba" },
];
const ONGKIR = 10000;
const LAYANAN = 2000;

const ADDONS = [
  { id: 101, nama: "Es Teh Manis", desk: "Segar melati", harga: 5000, img: "/assets/cat-kopi.png" },
  { id: 102, nama: "Kerupuk Putih", desk: "Garing renyah", harga: 3000, img: "/assets/cat-paket.png" },
];

const rp = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");

export default function Keranjang({
  onBackToDashboard,
  onOpenExplorer,
  onOpenAccount,
  onLogout,
  currentUser,
  items: parentItems,
  setItems: setParentItems,
}) {
  const [localItems, setLocalItems] = useState([]);
  const items = parentItems !== undefined ? parentItems : localItems;
  const setItems = setParentItems !== undefined ? setParentItems : setLocalItems;

  const [addresses] = useState(() => {
    try {
      const saved = localStorage.getItem("tokoku_addresses");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((a, idx) => ({
            id: a.id || idx + 1,
            label: a.label || a.name || "Alamat",
            detail: a.fullAddress || a.detail || a.address || "",
          })).filter((a) => a.detail);
        }
      }
    } catch {}
    return DEFAULT_ADDRESSES;
  });
  const [selectedAddress, setSelectedAddress] = useState(() => addresses[0] || DEFAULT_ADDRESSES[0]);
  const [selectedVoucher, setSelectedVoucher] = useState(VOUCHERS[0]);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0].name);
  const [activeModal, setActiveModal] = useState(null); // "address" | "voucher" | "payment" | null
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState(null);

  // Kalkulasi
  const dipilih = items.filter((i) => i.pilih);
  const subtotal = dipilih.reduce((s, i) => s + (Number(i.harga) || 0) * (Number(i.qty) || 1), 0);
  const kuponOk = Boolean(selectedVoucher && subtotal >= selectedVoucher.minBelanja);
  const diskon = kuponOk ? selectedVoucher.diskon : 0;
  const gratisOngkir = kuponOk && selectedVoucher.freeOngkir;
  const ongkir = gratisOngkir || subtotal === 0 ? 0 : ONGKIR;
  const layanan = subtotal > 0 ? LAYANAN : 0;
  const total = subtotal - diskon + ongkir + layanan;

  const semuaDipilih = items.length > 0 && dipilih.length === items.length;

  // Actions
  const handleTogglePick = (id) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, pilih: !i.pilih } : i))
    );
  };

  const handleToggleSelectAll = () => {
    const target = !semuaDipilih;
    setItems((prev) => prev.map((i) => ({ ...i, pilih: target })));
  };

  const handleQtyChange = (id, delta) => {
    setItems((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        const newQty = (i.qty || 1) + delta;
        if (newQty < 1 || newQty > (i.max || 99)) return i;
        return { ...i, qty: newQty };
      })
    );
  };

  const handleDeleteItem = (id) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleClearAll = () => {
    if (window.confirm("Kosongkan semua item di keranjang?")) {
      setItems([]);
    }
  };

  const handleAddAddon = (addon) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === addon.id);
      if (existing) {
        return prev.map((i) =>
          i.id === addon.id ? { ...i, qty: Math.min((i.qty || 1) + 1, 20) } : i
        );
      }
      return [
        ...prev,
        {
          id: addon.id,
          nama: addon.nama,
          catatan: addon.desk,
          harga: addon.harga,
          qty: 1,
          max: 20,
          stok: "Pelengkap",
          img: addon.img,
          pilih: true,
        },
      ];
    });
  };

  // CHECKOUT REAL KE BACKEND PHP & MYSQL
  const handleCheckout = async () => {
    if (dipilih.length === 0) {
      alert("Pilih minimal satu menu untuk dibeli.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        userId: currentUser?.id || 2,
        customerName: currentUser?.name || "Budi Santoso",
        customerEmail: currentUser?.email || "budi.santoso@email.com",
        customerPhone: currentUser?.phone || "081234567890",
        items: dipilih.map((i) => ({
          id: i.id,
          name: i.nama,
          price: i.harga,
          qty: i.qty || 1,
          notes: i.catatan || "",
        })),
        subtotal,
        discountAmount: diskon,
        shippingFee: ongkir,
        serviceFee: layanan,
        totalAmount: total,
        paymentMethod,
        paymentStatus: "paid",
        notes: `Antar ke (${selectedAddress.label}): ${selectedAddress.detail}`,
      };

      const res = await adminApi.createOrder(payload);

      if (res.success) {
        setOrderResult({
          ...res.data,
          source: res.source,
          itemsCount: dipilih.length,
          totalFormatted: rp(total),
        });
        // Hapus item yang dipesan dari keranjang
        setItems((prev) => prev.filter((i) => !i.pilih));
      } else {
        alert("Gagal memproses pesanan: " + (res.message || "Kesalahan server"));
      }
    } catch (err) {
      alert("Koneksi gagal: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8FF] text-[#131B2E] font-sans antialiased">
      {/* ── Success Modal Checkout ── */}
      {orderResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-[#E2E7FF] text-center">
            <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <IconCircleCheck size={36} />
            </div>

            <h3 className="mt-4 text-lg font-extrabold text-[#131B2E]">
              Pesanan Berhasil Dibuat!
            </h3>
            <p className="mt-1 text-xs text-[#6E7881]">
              Pesanan Anda telah tercatat langsung di database sistem TokoKu.
            </p>

            <div className="mt-4 rounded-xl bg-[#F2F3FF] p-3 text-left text-xs">
              <div className="flex justify-between py-1 border-b border-[#E2E7FF]/60">
                <span className="text-[#6E7881]">No. Pesanan:</span>
                <span className="font-bold text-[#006591]">{orderResult.orderNumber}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E2E7FF]/60">
                <span className="text-[#6E7881]">Total Bayar:</span>
                <span className="font-extrabold text-[#0EA5E9]">{orderResult.totalFormatted}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E2E7FF]/60">
                <span className="text-[#6E7881]">Metode:</span>
                <span className="font-medium text-[#131B2E]">{orderResult.paymentMethod || paymentMethod}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E2E7FF]/60">
                <span className="text-[#6E7881]">Status Dapur:</span>
                <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                  <span className="size-1.5 rounded-full bg-amber-500 animate-ping" />
                  Baru / Diterima Resto
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#6E7881]">Database:</span>
                <span className="font-semibold text-emerald-700">
                  {orderResult.source === "backend" ? "MySQL tokoku_db (Aktif)" : "Local Storage (Demo)"}
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              {onOpenAccount && (
                <button
                  onClick={() => {
                    setOrderResult(null);
                    onOpenAccount();
                  }}
                  className="w-full rounded-xl bg-[#006591] py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#005175] transition"
                >
                  Lacak Pesanan
                </button>
              )}
              <button
                onClick={() => {
                  setOrderResult(null);
                  onBackToDashboard();
                }}
                className="w-full rounded-xl bg-[#F2F3FF] py-2.5 text-xs font-bold text-[#006591] hover:bg-[#E2E7FF] transition"
              >
                Kembali ke Beranda
              </button>
            </div>
          </div>
        </div>
      )}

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
              <img
                src="/logo.jpg"
                alt="My Food Buy And Eat"
                className="h-9 w-auto object-contain object-left"
              />
              <button className="flex items-center gap-0.5 py-0.5 text-xs text-[#3E4850]">
                <span className="font-medium">Antar ke:</span>
                <span className="max-w-[130px] truncate font-bold text-[#131B2E]">
                  Jl. Sudirman No. 45
                </span>
                <IconChevronDown size={10} className="text-[#0EA5E9]" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex size-11 items-center justify-center text-[#0EA5E9]">
              <IconShoppingBag size={20} />
              <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#BB0112] px-1 text-[10px] font-bold text-white">
                {items.length}
              </span>
            </div>

            <button
              onClick={onOpenAccount}
              title="Akun Saya"
              className="flex size-8 items-center justify-center rounded-full bg-[#006591] text-sm font-bold text-white shadow-sm transition hover:ring-2 hover:ring-[#0EA5E9]"
            >
              {currentUser?.name?.charAt(0) || "U"}
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="mx-auto max-w-3xl pb-40 pt-20 px-4">
        {/* Judul + Alamat */}
        <section className="pt-2">
          <div className="flex items-center justify-between">
            <p className="text-base font-bold text-[#131B2E]">
              Keranjang Belanja{" "}
              <span className="text-xs font-semibold text-[#0EA5E9]">
                {items.length} menu
              </span>
            </p>
            {items.length > 0 && (
              <button
                onClick={handleClearAll}
                className="text-xs font-semibold text-[#BB0112] hover:underline"
              >
                Hapus Semua
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setActiveModal("address")}
            className="mt-3 flex w-full items-center justify-between rounded-xl bg-white p-3 text-left shadow-sm border border-[#E2E7FF]/60 transition hover:border-[#0EA5E9]"
          >
            <div className="flex items-center gap-2 text-xs">
              <span className="flex size-7 items-center justify-center rounded-lg bg-[#F2F3FF] text-[#006591]">
                <IconMapPin size={15} />
              </span>
              <div>
                <b className="font-bold text-[#131B2E]">
                  Alamat Pengantaran ({selectedAddress.label}):
                </b>
                <p className="text-[11px] text-[#3E4850]">
                  {selectedAddress.detail}
                </p>
              </div>
            </div>
            <IconChevronRight size={14} className="text-[#6E7881]" />
          </button>
        </section>

        {items.length === 0 ? (
          <div className="mt-12 flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex size-20 items-center justify-center rounded-full bg-[#EAEDFF] text-[#0EA5E9]">
              <IconShoppingBag size={40} />
            </div>
            <h3 className="text-base font-bold text-[#131B2E]">
              Keranjang Belanja Kosong
            </h3>
            <p className="max-w-xs text-xs text-[#6E7881]">
              Yuk pilih makanan atau minuman lezat favoritmu dari katalog menu!
            </p>
            <button
              onClick={onOpenExplorer}
              className="mt-2 rounded-xl bg-[#0EA5E9] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#0284C7] transition"
            >
              Jelajahi Menu
            </button>
          </div>
        ) : (
          <>
            {/* Toko + Pilih Semua */}
            <section className="mt-4 rounded-xl bg-white p-3 shadow-sm border border-[#E2E7FF]/60">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={semuaDipilih}
                    onChange={handleToggleSelectAll}
                    className="size-4.5 rounded border-[#767676] accent-[#0EA5E9]"
                  />
                  <span className="text-xs font-bold text-[#131B2E]">
                    Pilih Semua ({dipilih.length}/{items.length})
                  </span>
                </label>
                <span className="text-[11px] font-semibold text-[#006E2F]">
                  TokoKu Express Ready
                </span>
              </div>
            </section>

            {/* List Menu */}
            <section className="mt-3 flex flex-col gap-3">
              {items.map((it) => (
                <div
                  key={it.id}
                  className={`flex flex-col rounded-xl bg-white p-3 shadow-sm border transition ${
                    it.urgent
                      ? "border-[#F59E0B]/50 bg-amber-50/20"
                      : "border-[#E2E7FF]/60"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={!!it.pilih}
                      onChange={() => handleTogglePick(it.id)}
                      className="mt-1 size-4.5 rounded border-[#767676] accent-[#0EA5E9]"
                    />

                    <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-[#EAEDFF]">
                      <img
                        src={it.img || "/assets/menu-ayam.png"}
                        alt={it.nama}
                        onError={(e) => {
                          e.target.src = "/assets/menu-ayam.png";
                        }}
                        className="h-full w-full object-cover"
                      />
                      {it.diskon && (
                        <span className="absolute left-1 top-1 rounded bg-[#BB0112] px-1 text-[9px] font-bold text-white">
                          {it.diskon}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div>
                        <div className="flex items-center justify-between">
                          <h4 className="truncate text-xs font-bold text-[#131B2E]">
                            {it.nama}
                          </h4>
                          <button
                            onClick={() => handleDeleteItem(it.id)}
                            className="text-[#6E7881] hover:text-[#BB0112]"
                            aria-label="Hapus menu"
                          >
                            <IconTrash size={14} />
                          </button>
                        </div>
                        {it.catatan && (
                          <p className="mt-0.5 truncate text-[11px] text-[#6E7881]">
                            {it.catatan}
                          </p>
                        )}
                      </div>

                      <div className="mt-2 flex items-baseline gap-1.5">
                        <span className="text-xs font-extrabold text-[#0EA5E9]">
                          {rp(it.harga)}
                        </span>
                        {it.hargaCoret && (
                          <span className="text-[10px] text-[#6E7881] line-through">
                            {rp(it.hargaCoret)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Action Bar (Stok & Stepper) */}
                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                    <div>
                      {it.urgent ? (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                          <IconAlertTriangle size={11} />
                          Stok Menipis
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-[#6E7881]">
                          {it.stok || "Stok Siap"}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center rounded-lg border border-[#E2E7FF] bg-[#FAF8FF]">
                        <button
                          type="button"
                          onClick={() => handleQtyChange(it.id, -1)}
                          disabled={(it.qty || 1) <= 1}
                          className="flex size-7 items-center justify-center text-[#3E4850] transition hover:bg-[#EAEDFF] disabled:opacity-30"
                        >
                          <IconMinus size={13} />
                        </button>
                        <span className="w-8 text-center text-xs font-bold text-[#131B2E]">
                          {it.qty || 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQtyChange(it.id, 1)}
                          disabled={(it.qty || 1) >= (it.max || 99)}
                          className="flex size-7 items-center justify-center text-[#3E4850] transition hover:bg-[#EAEDFF] disabled:opacity-30"
                        >
                          <IconPlus size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </section>

            {/* Menu Pelengkap / Add-ons */}
            <section className="mt-5">
              <div className="flex items-center justify-between pb-2">
                <b className="text-xs font-bold text-[#131B2E]">
                  Tambah Menu Pelengkap
                </b>
                <span className="text-[11px] text-[#6E7881]">Makin Mantap</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {ADDONS.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-col justify-between rounded-xl bg-white p-2.5 shadow-sm border border-[#E2E7FF]/60"
                  >
                    <div className="flex items-center gap-2">
                      <img
                        src={a.img}
                        alt={a.nama}
                        onError={(e) => {
                          e.target.src = "/assets/menu-ayam.png";
                        }}
                        className="size-11 rounded-lg object-cover bg-[#EAEDFF]"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#131B2E]">
                          {a.nama}
                        </p>
                        <b className="text-xs font-extrabold text-[#0EA5E9]">
                          {rp(a.harga)}
                        </b>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddAddon(a)}
                      className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg bg-[#C9E6FF] py-1 text-[11px] font-bold text-[#006591] transition hover:bg-[#0EA5E9] hover:text-white"
                    >
                      <IconPlus size={12} />
                      Tambah
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Voucher Diskon */}
            <section className="mt-4">
              <button
                type="button"
                onClick={() => setActiveModal("voucher")}
                className="flex w-full items-center justify-between rounded-xl bg-gradient-to-r from-[#0EA5E9]/15 to-[#006591]/15 p-3 text-left border border-[#0EA5E9]/30 transition hover:border-[#0EA5E9]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-[#0EA5E9] text-white shadow-sm">
                    <IconTicket size={18} />
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-[#006591] px-1.5 py-0.2 text-[10px] font-extrabold text-white">
                        {selectedVoucher ? selectedVoucher.kode : "PILIH VOUCHER"}
                      </span>
                      {selectedVoucher && (
                        <b className="text-xs font-bold text-[#131B2E]">
                          Min. {rp(selectedVoucher.minBelanja)}
                        </b>
                      )}
                    </div>
                    <p className="text-[11px] text-[#3E4850]">
                      {selectedVoucher
                        ? selectedVoucher.label
                        : "Klik untuk memilih voucher promo hemat"}
                    </p>
                  </div>
                </div>
                <IconChevronRight size={14} className="text-[#006591]" />
              </button>
            </section>

            {/* Metode Pembayaran */}
            <section className="mt-4 rounded-xl bg-white p-3.5 shadow-sm border border-[#E2E7FF]/60">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="text-xs font-bold text-[#131B2E]">
                  Metode Pembayaran
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveModal("payment")}
                  className="text-[11px] font-bold text-[#0EA5E9] hover:underline"
                >
                  Lihat Semua
                </button>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                {PAYMENT_METHODS.slice(0, 4).map((m) => {
                  const selected = paymentMethod === m.name;
                  return (
                    <button
                      key={m.name}
                      type="button"
                      onClick={() => setPaymentMethod(m.name)}
                      className={`flex items-center justify-between rounded-lg p-2.5 border text-left transition ${
                        selected
                          ? "border-[#0EA5E9] bg-[#C9E6FF]/20 font-bold text-[#006591]"
                          : "border-slate-200 bg-white text-[#3E4850] hover:bg-slate-50"
                      }`}
                    >
                      <span>{m.name}</span>
                      {selected && <IconCircleCheck size={14} className="text-[#0EA5E9]" />}
                    </button>
                  );
                })}
              </div>
              {!PAYMENT_METHODS.slice(0, 4).some((m) => m.name === paymentMethod) && (
                <p className="mt-2 text-[11px] font-semibold text-[#006591]">
                  Dipilih: {paymentMethod}
                </p>
              )}
            </section>

            {/* Ringkasan Pembayaran */}
            <section className="mt-4 rounded-xl bg-white p-3.5 shadow-sm border border-[#E2E7FF]/60">
              <h3 className="text-xs font-bold text-[#131B2E] pb-2 border-b border-slate-100">
                Ringkasan Pembayaran
              </h3>
              <div className="mt-2.5 flex flex-col gap-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#3E4850]">Subtotal menu ({dipilih.length} item)</span>
                  <b className="font-bold text-[#131B2E]">{rp(subtotal)}</b>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 text-[#3E4850]">
                    Diskon Promo Kupon <IconTag size={12} className="text-[#BB0112]" />
                  </span>
                  <b className="font-bold text-[#BB0112]">−{rp(diskon)}</b>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[#3E4850]">
                    Ongkir Kilat Thermal{" "}
                    {gratisOngkir && (
                      <em className="not-italic rounded bg-emerald-100 px-1 text-[10px] font-bold text-emerald-700">
                        Gratis
                      </em>
                    )}
                  </span>
                  <span>
                    {gratisOngkir && (
                      <s className="mr-1.5 text-[11px] text-[#6E7881]">
                        {rp(ONGKIR)}
                      </s>
                    )}
                    <b
                      className={`font-bold ${
                        ongkir === 0 ? "text-emerald-700" : "text-[#131B2E]"
                      }`}
                    >
                      {rp(ongkir)}
                    </b>
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 text-[#3E4850]">
                    Biaya Layanan &amp; Kemasan Higienis{" "}
                    <IconInfoCircle size={12} className="text-[#6E7881]" />
                  </span>
                  <b className="font-bold text-[#131B2E]">{rp(layanan)}</b>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                <div>
                  <b className="text-xs font-bold text-[#131B2E]">Total Pembayaran</b>
                  <p className="text-[10px] text-[#6E7881]">
                    {!selectedVoucher
                      ? "Tanpa voucher promo."
                      : kuponOk
                      ? `Voucher ${selectedVoucher.kode} aktif.`
                      : `Tambah ${rp(selectedVoucher.minBelanja - subtotal)} lagi untuk kupon ${selectedVoucher.kode}.`}
                  </p>
                </div>
                <strong className="text-base font-extrabold text-[#0EA5E9]">
                  {rp(total)}
                </strong>
              </div>
            </section>
          </>
        )}
      </main>

      {/* ── Fixed Checkout Bar ── */}
      {items.length > 0 && (
        <div className="fixed inset-x-0 bottom-16 z-20 bg-white/95 border-t border-[#E2E7FF]/80 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4">
            <div>
              <p className="text-[11px] text-[#6E7881]">Total Pembayaran:</p>
              <p className="text-base font-extrabold text-[#0EA5E9] leading-tight">
                {rp(total)}
              </p>
              {gratisOngkir && (
                <p className="text-[10px] font-semibold text-[#006E2F]">
                  Gratis ongkir
                </p>
              )}
            </div>
            <button
              type="button"
              disabled={dipilih.length === 0 || isSubmitting}
              onClick={handleCheckout}
              className="flex items-center gap-2 rounded-xl bg-[#0EA5E9] px-5 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-[#0284C7] disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <IconRefresh size={16} className="animate-spin" />
                  Memproses...
                </>
              ) : (
                <>
                  Lanjut Pembayaran ({dipilih.length})
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ── Modal Pilih Alamat ── */}
      {activeModal === "address" && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-[#131B2E]">Pilih Alamat Pengantaran</h3>
              <button type="button" onClick={() => setActiveModal(null)} className="text-[#6E7881] hover:text-[#131B2E]">
                <IconX size={18} />
              </button>
            </div>
            <div className="space-y-2">
              {addresses.map((addr) => {
                const isSelected = selectedAddress.detail === addr.detail;
                return (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setSelectedAddress(addr);
                      setActiveModal(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition ${
                      isSelected ? "border-[#0EA5E9] bg-[#F0F7FF]" : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-[#131B2E]">{addr.label}</p>
                      <p className="text-[11px] text-[#6E7881]">{addr.detail}</p>
                    </div>
                    {isSelected && <IconCircleCheck size={16} className="text-[#0EA5E9]" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Pilih Voucher ── */}
      {activeModal === "voucher" && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-[#131B2E]">Pilih Voucher Promo</h3>
              <button type="button" onClick={() => setActiveModal(null)} className="text-[#6E7881] hover:text-[#131B2E]">
                <IconX size={18} />
              </button>
            </div>
            <div className="space-y-2">
              {VOUCHERS.map((v) => {
                const isSelected = selectedVoucher?.kode === v.kode;
                return (
                  <button
                    key={v.kode}
                    type="button"
                    onClick={() => {
                      setSelectedVoucher(v);
                      setActiveModal(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition ${
                      isSelected ? "border-[#0EA5E9] bg-[#F0F7FF]" : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div>
                      <span className="inline-block rounded bg-[#006591] px-2 py-0.5 text-[10px] font-extrabold text-white">
                        {v.kode}
                      </span>
                      <p className="mt-1 text-[11px] text-[#3E4850]">{v.label}</p>
                    </div>
                    {isSelected && <IconCircleCheck size={16} className="text-[#0EA5E9]" />}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setSelectedVoucher(null);
                  setActiveModal(null);
                }}
                className="w-full rounded-xl bg-[#F2F3FF] py-2.5 text-xs font-bold text-[#006591] hover:bg-[#E2E7FF]"
              >
                Lanjut tanpa voucher
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Pilih Metode Pembayaran ── */}
      {activeModal === "payment" && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-[#131B2E]">Pilih Metode Pembayaran</h3>
              <button type="button" onClick={() => setActiveModal(null)} className="text-[#6E7881] hover:text-[#131B2E]">
                <IconX size={18} />
              </button>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {PAYMENT_METHODS.map((m) => {
                const isSelected = paymentMethod === m.name;
                return (
                  <button
                    key={m.name}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(m.name);
                      setActiveModal(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition ${
                      isSelected ? "border-[#0EA5E9] bg-[#F0F7FF]" : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-[#131B2E]">{m.name}</p>
                      <p className="text-[11px] text-[#6E7881]">{m.note}</p>
                    </div>
                    {isSelected && <IconCircleCheck size={16} className="text-[#0EA5E9]" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
