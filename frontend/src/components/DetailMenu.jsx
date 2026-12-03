import { useState } from "react";
import {
  IconArrowLeft,
  IconCheck,
  IconShoppingBag,
  IconStarFilled,
} from "@tabler/icons-react";

export default function DetailMenu({
  item,
  cartCount = 0,
  onBack,
  onAddToCart,
  onOpenCart,
}) {
  const maxStock = Math.max(0, Number(item?.stock ?? item?.rawStock ?? 0));
  const isOut = maxStock <= 0;
  const [qty, setQty] = useState(1);
  const [showAddedModal, setShowAddedModal] = useState(false);

  if (!item) return null;

  const priceNum = Number(item.price ?? item.rawPrice ?? item.basePrice ?? 0);
  const baseNum = Number(item.basePrice ?? priceNum);
  const discount = Number(item.discount ?? 0);
  const hasDiscount = discount > 0 && baseNum > priceNum;
  const imgSrc =
    item.image || item.src || item.images?.[0] || "/assets/menu-ayam.png";

  const handleAdd = () => {
    if (isOut || !onAddToCart) return;
    onAddToCart(
      {
        id: item.id,
        name: item.name,
        price: priceNum,
        basePrice: baseNum,
        discount,
        stock: maxStock,
        image: imgSrc,
        description: item.description || "",
      },
      qty
    );
    setShowAddedModal(true);
  };

  return (
    <div className="min-h-screen bg-[#FAF8FF] text-[#131B2E] pb-28">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white/90 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 text-xs font-bold text-[#006591] hover:underline"
          >
            <IconArrowLeft size={16} />
            <span>Kembali</span>
          </button>
          <h1 className="text-sm font-bold text-[#131B2E]">Detail Menu</h1>
          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Lihat keranjang"
            className="relative flex size-9 items-center justify-center rounded-full bg-[#F2F3FF] text-[#006591]"
          >
            <IconShoppingBag size={18} />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#BB0112] px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-4 pt-4">
        {/* Foto Produk */}
        <div className="relative overflow-hidden rounded-2xl bg-[#EAEDFF] shadow-sm">
          <img
            src={imgSrc}
            alt={item.name}
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = "/assets/menu-ayam.png";
            }}
            className={`h-64 w-full object-cover sm:h-80 ${
              isOut ? "grayscale" : ""
            }`}
          />
          {hasDiscount && (
            <span className="absolute left-3 top-3 rounded-lg bg-[#BB0112] px-2.5 py-1 text-xs font-bold text-white shadow">
              -{discount}%
            </span>
          )}
          {isOut && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#131B2E]/35 backdrop-blur-[1px]">
              <span className="rounded-lg bg-[#BB0112] px-4 py-1.5 text-sm font-bold uppercase tracking-wider text-white shadow">
                STOK HABIS
              </span>
            </div>
          )}
        </div>

        {/* Kartu Informasi Produk */}
        <div className="rounded-2xl border border-[#E2E7FF]/70 bg-white p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-[#F2F3FF] px-2.5 py-1 text-[11px] font-bold text-[#006591]">
              {item.categoryName || item.category || "TokoKu Food Official"}
            </span>
            <span className="flex items-center gap-1 text-xs font-bold text-[#131B2E]">
              <IconStarFilled size={13} className="text-[#F59E0B]" />
              {item.rating || "4.8"}
              <span className="font-normal text-[#6E7881]">
                · Terjual {item.sold ?? 0}
              </span>
            </span>
          </div>

          <div>
            <h2 className="text-xl font-bold leading-snug text-[#131B2E]">
              {item.name}
            </h2>
            <p className="mt-0.5 text-xs text-[#6E7881]">
              TokoKu Food Official · Dikemas higienis
            </p>
          </div>

          <div className="flex items-baseline gap-2 pt-1">
            <span className="text-2xl font-extrabold text-[#006591]">
              Rp {priceNum.toLocaleString("id-ID")}
            </span>
            {hasDiscount && (
              <span className="text-sm text-[#6E7881] line-through">
                Rp {baseNum.toLocaleString("id-ID")}
              </span>
            )}
          </div>

          <p className="text-xs leading-relaxed text-[#3E4850]">
            {item.description ||
              "Menu pilihan dimasak fresh dengan bahan berkualitas setelah pesanan diterima."}
          </p>

          <div className="flex items-center justify-between border-t border-[#E2E7FF]/60 pt-3 text-xs">
            <span className="text-[#6E7881]">Stok dapur:</span>
            <span
              className={`font-bold ${
                isOut ? "text-[#BB0112]" : "text-[#006E2F]"
              }`}
            >
              {isOut ? "Habis" : `${maxStock} porsi`}
            </span>
          </div>
        </div>

        {/* Pengatur Jumlah Porsi */}
        <div className="flex items-center justify-between rounded-2xl border border-[#E2E7FF]/70 bg-white px-5 py-3.5 shadow-sm">
          <span className="text-sm font-bold text-[#131B2E]">Jumlah porsi</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Kurangi"
              disabled={isOut || qty <= 1}
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F2F3FF] text-base font-bold text-[#006591] disabled:opacity-40"
            >
              −
            </button>
            <span className="min-w-[24px] text-center text-base font-bold text-[#131B2E]">
              {qty}
            </span>
            <button
              type="button"
              aria-label="Tambah"
              disabled={isOut || qty >= maxStock}
              onClick={() => setQty((q) => Math.min(maxStock, q + 1))}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F2F3FF] text-base font-bold text-[#006591] disabled:opacity-40"
            >
              +
            </button>
          </div>
        </div>

        {/* Tombol Tambah ke Keranjang */}
        <button
          type="button"
          disabled={isOut}
          onClick={handleAdd}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#006591] text-sm font-bold text-white shadow-md transition hover:bg-[#005175] disabled:bg-slate-300 disabled:text-slate-500"
        >
          {isOut
            ? "Stok Sedang Habis"
            : `Tambahkan ke keranjang · Rp ${(priceNum * qty).toLocaleString(
                "id-ID"
              )}`}
        </button>

        <p className="text-center text-[11px] text-[#6E7881]">
          Menu disiapkan setelah pesanan diterima · Harga dalam rupiah
        </p>
      </main>

      {/* Dialog Konfirmasi (dari Menu Baru/Dialog.jsx) */}
      {showAddedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <IconCheck size={18} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#131B2E]">
                  Informasi keranjang
                </h3>
                <p className="text-xs text-[#6E7881]">
                  {qty}× {item.name} ditambahkan ke keranjang
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowAddedModal(false);
                  if (onOpenCart) onOpenCart();
                }}
                className="h-10 w-full rounded-xl bg-[#006591] text-xs font-bold text-white hover:bg-[#005175]"
              >
                Lihat keranjang
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddedModal(false);
                  if (onBack) onBack();
                }}
                className="h-10 w-full rounded-xl bg-[#F2F3FF] text-xs font-bold text-[#006591] hover:bg-[#E2E7FF]"
              >
                Lanjut belanja
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
