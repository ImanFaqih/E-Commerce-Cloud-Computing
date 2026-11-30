import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  IconArrowLeft,
  IconCheck,
  IconAlertCircle,
  IconPhoto,
  IconLoader2,
} from '@tabler/icons-react';
import Stepper from '../components/Stepper.jsx';
import { formatRp, useStore } from '../store.jsx';
import { adminApi } from '../../lib/adminApi.js';

export default function TambahMenu() {
  const navigate = useNavigate();
  const { addMenu } = useStore();

  // --- Form State (semua kosong dari awal) ---
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState(0);
  const [stock, setStock] = useState(0);
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // --- Kategori dari Database ---
  const [categories, setCategories] = useState([]);
  const [loadingCats, setLoadingCats] = useState(true);

  useEffect(() => {
    setLoadingCats(true);
    adminApi.getCategories().then((res) => {
      if (res.success && Array.isArray(res.data)) {
        setCategories(res.data);
      }
      setLoadingCats(false);
    }).catch(() => setLoadingCats(false));
  }, []);

  // Nama kategori terpilih untuk live preview
  const selectedCatName = categories.find((c) => String(c.id) === String(categoryId))?.name || '';

  const handleSave = async () => {
    setError('');
    if (!name.trim()) {
      setError('Nama menu wajib diisi.');
      return;
    }
    if (!categoryId) {
      setError('Kategori menu wajib dipilih.');
      return;
    }
    if (!price || price <= 0) {
      setError('Harga menu harus lebih dari Rp 0.');
      return;
    }

    setSaving(true);
    try {
      await addMenu({
        name: name.trim(),
        categoryId: Number(categoryId),
        description: description.trim(),
        basePrice: price,
        price: price,
        stock: stock,
        image: imageUrl.trim() || '/assets/menu-ayam.png',
        discount: 0,
      });
      navigate('/menu/tersimpan');
    } catch (e) {
      setError('Gagal menyimpan menu. Coba lagi.');
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Backlink */}
      <Link
        to="/menu"
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-[#006591] bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs transition"
      >
        <IconArrowLeft size={16} />
        <span>Kembali ke Kelola Menu</span>
      </Link>

      {/* Header Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs">
        <h1 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
          Tambah Menu Baru
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          Lengkapi data menu untuk diterbitkan ke katalog pelanggan TokoKu Food.
        </p>
      </div>

      {/* 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Column (Left) */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-5">
          <h2 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
            Form Informasi Menu
          </h2>

          {/* Error Banner */}
          {error && (
            <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
              <IconAlertCircle size={16} className="text-rose-600 shrink-0" />
              <p className="text-xs text-rose-700 font-bold">{error}</p>
            </div>
          )}

          {/* Nama Menu */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">
              Nama Menu <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(''); }}
              placeholder="Contoh: Ayam Bakar Madu Spesial"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-hidden focus:border-[#006591] focus:bg-white transition"
            />
          </div>

          {/* Kategori Dropdown */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">
              Kategori Menu <span className="text-rose-500">*</span>
            </label>
            {loadingCats ? (
              <div className="flex items-center gap-2 text-xs text-slate-400 py-2.5 px-4 bg-slate-50 border border-slate-200 rounded-xl">
                <IconLoader2 size={14} className="animate-spin" />
                Memuat kategori...
              </div>
            ) : (
              <select
                value={categoryId}
                onChange={(e) => { setCategoryId(e.target.value); setError(''); }}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-hidden focus:border-[#006591] focus:bg-white transition appearance-none cursor-pointer"
              >
                <option value="">-- Pilih Kategori --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            )}
            {categories.length === 0 && !loadingCats && (
              <p className="text-[11px] text-amber-600 font-semibold">
                Belum ada kategori. Tambahkan kategori terlebih dahulu di menu Kelola Kategori.
              </p>
            )}
          </div>

          {/* Deskripsi */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">Deskripsi Singkat</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan cita rasa, bumbu, atau porsi menu..."
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-hidden focus:border-[#006591] focus:bg-white transition resize-none"
            />
          </div>

          {/* URL Gambar */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block flex items-center gap-1.5">
              <IconPhoto size={14} /> URL Foto Menu (opsional)
            </label>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://... atau kosongkan untuk pakai foto default"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-hidden focus:border-[#006591] focus:bg-white transition"
            />
            <span className="text-[11px] text-slate-400 block">
              Kosongkan jika belum punya foto — akan pakai gambar default.
            </span>
          </div>

          {/* Steppers Harga & Stok */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Harga Normal (Rp) <span className="text-rose-500">*</span>
              </label>
              <Stepper
                label="harga"
                value={price}
                onDec={() => setPrice((p) => Math.max(0, p - 1000))}
                onInc={() => setPrice((p) => p + 1000)}
                disableDec={price <= 0}
                unit="Rp"
              />
              <span className="text-[11px] text-slate-400 block">Kelipatan Rp 1.000</span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">Stok Awal (Porsi)</label>
              <Stepper
                label="stok"
                value={stock}
                onDec={() => setStock((s) => Math.max(0, s - 1))}
                onInc={() => setStock((s) => s + 1)}
                disableDec={stock <= 0}
                unit="porsi"
              />
              <span className="text-[11px] text-slate-400 block">Jumlah porsi siap masak</span>
            </div>
          </div>

          {/* Buttons */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/menu')}
              disabled={saving}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold transition disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#006591] hover:bg-[#005175] text-white text-xs font-extrabold shadow-sm transition active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {saving ? (
                <IconLoader2 size={16} className="animate-spin" />
              ) : (
                <IconCheck size={16} />
              )}
              <span>{saving ? 'Menyimpan...' : 'Simpan & Publikasikan Menu'}</span>
            </button>
          </div>
        </div>

        {/* Live Card Preview (Right) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Pratinjau Tampilan Menu (Live Preview)
            </h3>
            <p className="text-xs text-slate-400">
              Beginilah tampilan kartu menu yang akan dilihat pelanggan:
            </p>

            <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs max-w-sm mx-auto">
              {/* Preview Image */}
              <div className="relative h-44 w-full bg-slate-100 overflow-hidden flex items-center justify-center">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt="Foto preview"
                    className="h-full w-full object-cover"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-slate-300">
                    <IconPhoto size={40} />
                    <span className="text-xs">Belum ada foto</span>
                  </div>
                )}
                <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-white/90 text-slate-800 shadow-2xs">
                  Stok: {stock} porsi
                </span>
              </div>

              <div className="p-4 space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  {selectedCatName || 'Pilih Kategori'}
                </span>
                <h4 className="font-extrabold text-slate-900 text-base">
                  {name.trim() || 'Nama Menu Baru'}
                </h4>
                <p className="text-xs text-slate-500 line-clamp-2">
                  {description.trim() || 'Deskripsi menu belum diisi.'}
                </p>
                <div className="pt-2 text-lg font-black text-[#006591]">
                  {price > 0 ? formatRp(price) : 'Rp 0'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
