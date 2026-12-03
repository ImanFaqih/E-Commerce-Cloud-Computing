import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  IconArrowLeft,
  IconCheck,
  IconAlertCircle,
  IconPhoto,
  IconLoader2,
  IconUpload,
  IconX,
} from '@tabler/icons-react';
import Stepper from '../components/Stepper.jsx';
import { formatRp, useStore } from '../store.jsx';
import { adminApi } from '../../lib/adminApi.js';

export default function TambahMenu() {
  const navigate = useNavigate();
  const { addMenu } = useStore();
  const fileInputRef = useRef(null);

  // --- Form State ---
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState(0);
  const [stock, setStock] = useState(0);

  // Foto: satu link terpadu dari hasil upload
  const [imageUrl, setImageUrl] = useState('');       // URL final yang dikirim ke backend
  const [imagePreview, setImagePreview] = useState(''); // Preview di UI (blobURL atau URL)
  const [uploading, setUploading] = useState(false);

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

  const selectedCatName = categories.find((c) => String(c.id) === String(categoryId))?.name || '';

  // --- Upload file ke backend ---
  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validasi tipe di sisi client
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setError('Format foto tidak valid. Gunakan JPG, PNG, atau WEBP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Ukuran foto maksimal 5 MB.');
      return;
    }

    // Tampilkan preview lokal segera (blob URL)
    const blobUrl = URL.createObjectURL(file);
    setImagePreview(blobUrl);
    setError('');
    setUploading(true);

    try {
      // Coba upload ke server PHP terlebih dahulu
      const formData = new FormData();
      formData.append('image', file);

      const res = await fetch('/api/upload/image', {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(5000), // timeout 5 detik
      });
      const json = await res.json();

      if (json.success && json.data?.url) {
        // Berhasil upload ke server
        setImageUrl(json.data.url);
      } else {
        // Server merespon tapi ada error — fallback ke Base64
        await convertToBase64AndSet(file, blobUrl);
      }
    } catch {
      // Server offline / timeout — simpan sebagai Base64 di localStorage
      await convertToBase64AndSet(file, blobUrl);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Konversi file ke Base64 (untuk mode offline / tanpa server)
  const convertToBase64AndSet = (file, blobUrl) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = e.target.result; // data:image/jpeg;base64,...
        setImageUrl(base64);
        setImagePreview(blobUrl); // tetap pakai blobUrl untuk preview cepat
        resolve();
      };
      reader.onerror = () => {
        setError('Gagal membaca file foto.');
        setImagePreview('');
        resolve();
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoveImage = () => {
    setImageUrl('');
    setImagePreview('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // --- Simpan Menu ---
  const handleSave = async () => {
    setError('');
    if (!name.trim()) { setError('Nama menu wajib diisi.'); return; }
    if (!categoryId) { setError('Kategori menu wajib dipilih.'); return; }
    if (!price || price <= 0) { setError('Harga menu harus lebih dari Rp 0.'); return; }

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
    } catch {
      setError('Gagal menyimpan menu. Coba lagi.');
      setSaving(false);
    }
  };

  // Preview gambar yang ditampilkan di kartu live preview
  const previewSrc = imagePreview || imageUrl || '';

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

          {/* ===== UPLOAD FOTO MENU (SATU LINK DARI UPLOAD) ===== */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <IconPhoto size={14} /> Foto Menu (opsional)
            </label>

            {/* Drop zone / tombol pilih file */}
            {!imagePreview ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-300 rounded-xl py-8 cursor-pointer hover:border-[#006591] hover:bg-blue-50/30 transition"
              >
                {uploading ? (
                  <>
                    <IconLoader2 size={28} className="text-[#006591] animate-spin" />
                    <span className="text-xs text-slate-500">Mengupload gambar...</span>
                  </>
                ) : (
                  <>
                    <IconUpload size={28} className="text-slate-400" />
                    <span className="text-xs font-bold text-slate-600">Klik untuk pilih &amp; upload foto</span>
                    <span className="text-[11px] text-slate-400">JPG, PNG, WEBP · Maks 5 MB</span>
                  </>
                )}
              </div>
            ) : (
              /* Preview gambar yang sudah dipilih */
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src={imagePreview}
                  alt="Preview foto menu"
                  className="w-full h-48 object-cover"
                  onError={() => setImagePreview('')}
                />
                {/* Overlay saat masih uploading */}
                {uploading && (
                  <div className="absolute inset-0 bg-white/70 flex items-center justify-center gap-2">
                    <IconLoader2 size={20} className="text-[#006591] animate-spin" />
                    <span className="text-xs font-bold text-[#006591]">Mengupload...</span>
                  </div>
                )}
                {/* Tombol hapus */}
                {!uploading && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="absolute top-2 right-2 p-1 bg-rose-600 text-white rounded-full shadow hover:bg-rose-700 transition"
                    title="Hapus foto"
                  >
                    <IconX size={14} />
                  </button>
                )}
                {/* Badge sukses */}
                {!uploading && imageUrl && (
                  <span className="absolute bottom-2 left-2 bg-green-600 text-white text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                    <IconCheck size={11} /> Upload berhasil
                  </span>
                )}
              </div>
            )}

            {/* Input file tersembunyi */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Link hasil upload + tombol ganti foto */}
            {!uploading && imageUrl && !imageUrl.startsWith('data:') && (
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
                <span className="text-[11px] font-bold text-slate-500 shrink-0">Link:</span>
                <input
                  type="text"
                  readOnly
                  value={imageUrl}
                  className="w-full bg-transparent text-[11px] font-mono text-slate-700 focus:outline-hidden"
                />
              </div>
            )}

            {imagePreview && !uploading && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-[11px] font-bold text-[#006591] hover:underline"
              >
                Ganti foto lain
              </button>
            )}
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
              disabled={saving || uploading}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold transition disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || uploading}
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
                {previewSrc ? (
                  <img
                    src={previewSrc}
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
