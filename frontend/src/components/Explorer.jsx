import { useState, useEffect } from "react";
import {
  IconArrowLeft,
  IconChevronDown,
  IconChevronRight,
  IconFlame,
  IconHome,
  IconMicrophone,
  IconPlus,
  IconSearch,
  IconShoppingBag,
  IconStarFilled,
  IconTools,
  IconUser,
  IconAdjustmentsHorizontal,
  IconCheck,
  IconRefresh,
} from "@tabler/icons-react";
import { adminApi } from "../lib/adminApi.js";

const filterChips = [
  { id: "semua", label: "Semua Menu", icon: "✨" },
  { id: "laris", label: "Paling Laris", icon: "🔥" },
  { id: "cepat", label: "Siap Antar 15 Mnt", icon: "⚡" },
  { id: "promo", label: "Promo Diskon", icon: "🏷️" },
  { id: "halal", label: "Halal Bersertifikat", icon: "🌿" },
];

export default function Explorer({
  onBackToDashboard,
  onOpenCart,
  onOpenAccount,
  onLogout,
  currentUser,
  cartCount = 0,
  onAddToCart,
}) {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeChip, setActiveChip] = useState("semua");
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [toastMessage, setToastMessage] = useState("");

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 2000);
  };

  // Muat data kategori & produk dari Backend API PHP MySQL
  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    Promise.all([
      adminApi.getCategories(),
      adminApi.getProducts({ limit: 50 }),
    ])
      .then(([catRes, prodRes]) => {
        if (!isMounted) return;
        if (catRes.success && catRes.data?.length > 0) {
          const mappedCats = catRes.data.map((c, idx) => ({
            id: c.id,
            name: c.name,
            desc: c.description || "Menu pilihan restoran",
            count: `${c.productCount || 0} Menu`,
            tag: idx === 0 ? "Favorit" : idx === 1 ? "Populer" : null,
            tagColor: idx === 0 ? "bg-[#BB0112]" : "bg-[#0EA5E9]",
            img: c.image || `/assets/cat-${c.slug || "nasi"}.jpg`,
          }));
          setCategories(mappedCats);
        }

        if (prodRes.success && prodRes.data?.length > 0) {
          setProducts(prodRes.data);
        }
      })
      .catch((err) => {
        console.error("Gagal memuat data dari API:", err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Filter Kategori
  const filteredCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.desc.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Filter Menu / Produk
  const filteredProducts = products.filter((p) => {
    // 1. Filter Kategori yang diklik
    if (selectedCategoryId && Number(p.categoryId) !== Number(selectedCategoryId)) {
      return false;
    }

    // 2. Filter Search Keyword
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      const matchName = p.name?.toLowerCase().includes(q);
      const matchDesc = p.description?.toLowerCase().includes(q);
      const matchCat = p.categoryName?.toLowerCase().includes(q);
      if (!matchName && !matchDesc && !matchCat) return false;
    }

    // 3. Filter Chips
    if (activeChip === "laris") return Number(p.sold || 0) > 50;
    if (activeChip === "promo") return Number(p.discount || 0) > 0;
    if (activeChip === "cepat") return Number(p.stock || 0) > 5;
    if (activeChip === "halal") return true;

    return true;
  });

  const handleAdd = (item) => {
    if (onAddToCart) {
      onAddToCart(item);
    }
    showToast(`+1 ${item.name} ditambahkan`);
  };

  const selectedCategoryObj = categories.find((c) => c.id === selectedCategoryId);

  return (
    <div className="min-h-screen bg-[#FAF8FF] text-[#131B2E] font-sans antialiased">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#131B2E]/90 px-4 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition-all animate-bounce">
          {toastMessage}
        </div>
      )}

      {/* ── Header ── */}
      <header className="fixed inset-x-0 top-0 z-20 bg-white/95 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2">
            <button
              onClick={onBackToDashboard}
              aria-label="Kembali ke Dashboard"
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
            <button
              onClick={onOpenCart}
              className="relative flex size-11 items-center justify-center transition hover:text-[#0EA5E9]"
              aria-label="Keranjang"
            >
              <IconShoppingBag size={20} />
              <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#BB0112] px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            </button>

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
      <main className="mx-auto max-w-3xl pb-24 pt-20 px-4">
        {/* Intro */}
        <section className="pt-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#131B2E]">
                Eksplorasi Kuliner
              </h1>
              <p className="text-xs text-[#6E7881]">
                Pilihan menu terhubung langsung ke database MySQL TokoKu
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C9E6FF] px-3 py-1 text-[11px] font-semibold text-[#001E2F]">
              <span className="size-1.5 rounded-full bg-[#006591] animate-pulse" />
              Live MySQL
            </span>
          </div>

          {/* Search Bar */}
          <div className="mt-3 flex items-center gap-2">
            <div className="relative flex flex-1 items-center rounded-xl bg-white px-3.5 py-2.5 shadow-sm border border-[#E2E7FF]/60">
              <IconSearch size={16} className="text-[#6E7881] mr-2 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nasi bakar, ayam, bakso, kopi..."
                className="w-full bg-transparent text-xs text-[#131B2E] outline-none placeholder:text-[#6E7881]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-xs text-[#6E7881] hover:text-[#131B2E]"
                >
                  Clear
                </button>
              )}
            </div>
            {selectedCategoryId && (
              <button
                type="button"
                onClick={() => setSelectedCategoryId(null)}
                className="flex items-center gap-1 rounded-xl bg-[#EAEDFF] px-3 py-2.5 text-xs font-semibold text-[#006591] shadow-sm hover:bg-[#C9E6FF] transition"
              >
                Reset Filter
              </button>
            )}
          </div>
        </section>

        {/* ── Kategori Menu ── */}
        <section className="pt-6">
          <div className="flex items-center justify-between pb-3">
            <div className="flex items-center gap-2">
              <span className="text-[#0EA5E9]">
                <IconTools size={18} />
              </span>
              <h2 className="text-sm font-bold text-[#131B2E]">Kategori Menu</h2>
            </div>
            <span className="text-xs text-[#6E7881]">
              {filteredCategories.length} Kategori Tersedia
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {filteredCategories.map((cat) => {
              const isSelected = selectedCategoryId === cat.id;
              return (
                <div
                  key={cat.id}
                  onClick={() => setSelectedCategoryId(isSelected ? null : cat.id)}
                  className={`group relative flex flex-col overflow-hidden rounded-xl bg-white shadow-sm cursor-pointer transition hover:shadow-md active:scale-[0.98] border ${
                    isSelected
                      ? "border-[#0EA5E9] ring-2 ring-[#0EA5E9]/30"
                      : "border-[#E2E7FF]/50"
                  }`}
                >
                  <div className="relative h-24 w-full overflow-hidden bg-[#EAEDFF]">
                    <img
                      src={cat.img}
                      alt={cat.name}
                      onError={(e) => {
                        e.target.src = "/assets/cat-nasi.jpg";
                      }}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    {isSelected && (
                      <span className="absolute right-2 top-2 rounded-full bg-[#0EA5E9] p-1 text-white shadow">
                        <IconCheck size={12} />
                      </span>
                    )}
                    {cat.tag && !isSelected && (
                      <span
                        className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow ${cat.tagColor}`}
                      >
                        {cat.tag}
                      </span>
                    )}
                    <span className="absolute bottom-2 left-2 rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-[#131B2E] backdrop-blur-sm">
                      {cat.count}
                    </span>
                  </div>
                  <div className="p-2.5">
                    <h3 className="truncate text-xs font-bold text-[#131B2E]">
                      {cat.name}
                    </h3>
                    <p className="truncate text-[11px] text-[#6E7881]">
                      {cat.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredCategories.length === 0 && (
            <p className="py-6 text-center text-xs text-[#6E7881]">
              Kategori tidak ditemukan.
            </p>
          )}
        </section>

        {/* ── Koleksi Menu Real-Time ── */}
        <section className="pt-6">
          <div className="flex items-center justify-between pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#131B2E]">
                {selectedCategoryObj
                  ? `Menu: ${selectedCategoryObj.name}`
                  : "Daftar Menu Restoran"}
              </h2>
              <p className="text-xs text-[#6E7881]">
                {selectedCategoryObj
                  ? "Menampilkan menu khusus kategori pilihan Anda"
                  : "Rekomendasi hidangan segar siap saji"}
              </p>
            </div>
            {selectedCategoryId && (
              <button
                onClick={() => setSelectedCategoryId(null)}
                className="text-xs font-semibold text-[#006591] hover:underline"
              >
                Tampilkan Semua
              </button>
            )}
          </div>

          {/* Chips Filter */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
            {filterChips.map((chip) => {
              const active = activeChip === chip.id;
              return (
                <button
                  key={chip.id}
                  onClick={() => setActiveChip(chip.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition shadow-sm ${
                    active
                      ? "bg-[#0EA5E9] font-bold text-white"
                      : "bg-white text-[#3E4850] hover:bg-[#F2F3FF]"
                  }`}
                >
                  <span>{chip.icon}</span>
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* Loading Indicator */}
          {loading && (
            <div className="flex items-center justify-center py-12 gap-2 text-xs text-[#6E7881]">
              <IconRefresh size={16} className="animate-spin text-[#0EA5E9]" />
              Memuat daftar menu dari backend MySQL...
            </div>
          )}

          {/* Menu Items List */}
          {!loading && (
            <div className="mt-2 flex flex-col gap-3">
              {filteredProducts.map((item) => {
                const priceNum = Number(item.price || item.basePrice || 0);
                const baseNum = Number(item.basePrice || priceNum);
                const discount = Number(item.discount || 0);
                const hasDiscount = discount > 0;
                const imgSrc = item.image || item.images?.[0] || "/assets/menu-ayam.png";
                const isOutOfStock = Number(item.stock) <= 0;

                return (
                  <div
                    key={item.id}
                    className="flex gap-3 rounded-xl bg-white p-3 shadow-sm border border-[#E2E7FF]/50 transition hover:shadow-md"
                  >
                    <div className="relative size-24 shrink-0 overflow-hidden rounded-lg bg-[#EAEDFF]">
                      <img
                        src={imgSrc}
                        alt={item.name}
                        onError={(e) => {
                          e.target.src = "/assets/menu-ayam.png";
                        }}
                        className="h-full w-full object-cover"
                      />
                      {hasDiscount && (
                        <span className="absolute left-1.5 top-1.5 rounded bg-[#BB0112] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          -{discount}%
                        </span>
                      )}
                      {Number(item.sold) > 100 && !hasDiscount && (
                        <span className="absolute left-1.5 top-1.5 rounded bg-[#006591] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Best Seller
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <span
                            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              isOutOfStock
                                ? "bg-red-50 text-red-600"
                                : Number(item.stock) <= 6
                                ? "bg-amber-50 text-amber-700"
                                : "bg-[#6BFF8F]/20 text-[#006E2F]"
                            }`}
                          >
                            <span
                              className={`size-1.5 rounded-full ${
                                isOutOfStock
                                  ? "bg-red-600"
                                  : Number(item.stock) <= 6
                                  ? "bg-amber-600"
                                  : "bg-[#006E2F]"
                              }`}
                            />
                            {isOutOfStock
                              ? "Habis"
                              : `Sisa ${item.stock} porsi`}
                          </span>
                          <span className="flex items-center gap-1 text-[11px] font-bold text-[#131B2E]">
                            <IconStarFilled size={11} className="text-[#F5B301]" />
                            {item.rating || "4.8"}
                            <small className="font-normal text-[#6E7881]">
                              ({item.reviews || item.sold || 0})
                            </small>
                          </span>
                        </div>
                        <h4 className="mt-1 text-xs font-bold text-[#131B2E]">
                          {item.name}
                        </h4>
                        <p className="text-[11px] text-[#6E7881] line-clamp-2">
                          {item.description || "Menu lezat dimasak dengan resep istimewa."}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-sm font-extrabold text-[#0EA5E9]">
                            Rp {priceNum.toLocaleString("id-ID")}
                          </span>
                          {hasDiscount && (
                            <span className="text-[11px] text-[#6E7881] line-through">
                              Rp {baseNum.toLocaleString("id-ID")}
                            </span>
                          )}
                        </div>
                        <button
                          disabled={isOutOfStock}
                          onClick={() => handleAdd(item)}
                          aria-label="Tambah ke keranjang"
                          className="flex size-7 items-center justify-center rounded-lg bg-[#C9E6FF] text-[#006591] transition hover:bg-[#0EA5E9] hover:text-white active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <IconPlus size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredProducts.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center">
                  <p className="text-xs text-[#6E7881]">
                    Tidak ada menu yang sesuai dengan filter atau pencarian Anda.
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      </main>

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
            className="flex h-12 w-16 flex-col items-center justify-center gap-0.5 text-xs text-[#0EA5E9] font-bold"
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
              <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#BB0112] px-1 text-[9px] font-bold text-white">
                {cartCount}
              </span>
            </span>
            Keranjang
          </button>

          <button
            onClick={onOpenAccount}
            className="flex h-12 w-16 flex-col items-center justify-center gap-0.5 text-xs text-[#3E4850] transition hover:text-[#0EA5E9]"
          >
            <IconUser size={18} />
            Akun
          </button>
        </div>
      </nav>
    </div>
  );
}
