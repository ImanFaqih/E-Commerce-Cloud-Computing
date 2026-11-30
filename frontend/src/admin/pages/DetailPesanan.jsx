import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  IconArrowLeft,
  IconReceipt,
  IconClock,
  IconUser,
  IconMapPin,
  IconCreditCard,
  IconNotes,
  IconChefHat,
  IconCheck,
  IconTruckDelivery,
} from '@tabler/icons-react';
import Photo from '../components/Photo.jsx';
import { formatRp, useStore } from '../store.jsx';

export default function DetailPesanan() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { orders, acceptOrder, updateOrderStatus } = useStore();
  const order = orders.find((o) => String(o.id) === String(id) || o.orderNumber === id);

  if (!order) {
    return <Navigate to="/pesanan" replace />;
  }

  const detail = order.detail || {
    date: order.date || 'Hari ini',
    address: typeof order.customer === 'object' ? order.customer.address : 'Alamat Pengantaran',
    payment: order.paymentMethod || 'GoPay / Midtrans · Lunas',
    note: order.notes || 'Tidak ada catatan tambahan.',
    items: order.items || [],
  };

  const isNew = order.status === 'Baru';
  const isCooking = order.status === 'Dimasak';
  const isDelivering = order.status === 'Diantar';
  const isCompleted = order.status === 'Selesai';

  const itemsList = Array.isArray(detail.items) ? detail.items : [];
  const total = itemsList.reduce((sum, i) => sum + (Number(i.qty) || 1) * (Number(i.price) || 0), 0);

  // Stepper progress 1..4
  const currentStep = isNew ? 1 : isCooking ? 2 : isDelivering ? 3 : 4;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Back Button & Top Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/pesanan"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-[#006591] bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs transition"
        >
          <IconArrowLeft size={16} />
          <span>Kembali ke Daftar Pesanan</span>
        </Link>

        <span
          className={`px-3 py-1 rounded-full text-xs font-bold ${
            isNew
              ? 'bg-amber-100 text-amber-800 border border-amber-200 animate-pulse'
              : isCooking
              ? 'bg-blue-100 text-blue-800 border border-blue-200'
              : isDelivering
              ? 'bg-purple-100 text-purple-800 border border-purple-200'
              : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
          }`}
        >
          Status: {order.status}
        </span>
      </div>

      {/* Stepper Progress Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div className="grid grid-cols-4 gap-2">
          {[
            { step: 1, label: '1. Pesanan Baru', desc: 'Menunggu konfirmasi', icon: IconReceipt },
            { step: 2, label: '2. Dimasak', desc: 'Dapur menyiapkan', icon: IconChefHat },
            { step: 3, label: '3. Diantar', desc: 'Dalam perjalanan', icon: IconTruckDelivery },
            { step: 4, label: '4. Selesai', desc: 'Diterima pelanggan', icon: IconCheck },
          ].map((st) => {
            const isPassed = currentStep >= st.step;
            const isCurrent = currentStep === st.step;
            const StIcon = st.icon;

            return (
              <div
                key={st.step}
                className={`flex flex-col items-center text-center p-2.5 rounded-xl transition ${
                  isCurrent
                    ? 'bg-blue-50/80 border-2 border-[#006591]'
                    : isPassed
                    ? 'bg-emerald-50/60 border border-emerald-200'
                    : 'bg-slate-50 border border-slate-100 opacity-60'
                }`}
              >
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full mb-1.5 ${
                    isPassed
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  <StIcon size={16} />
                </div>
                <span className="text-xs font-extrabold text-slate-800">{st.label}</span>
                <span className="text-[10px] text-slate-500 hidden sm:block mt-0.5">{st.desc}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Header Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">#{order.id}</h1>
            <span className="text-xs text-slate-500 font-medium bg-slate-100 px-2.5 py-1 rounded-lg">
              {detail.date}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Pesanan masuk atas nama <strong>{typeof order.customer === 'object' ? order.customer.name : order.customer}</strong>
          </p>
        </div>

        {/* Action Button */}
        <div>
          {isNew && (
            <button
              type="button"
              onClick={() => updateOrderStatus(order.id, 'Dimasak')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-sm shadow-md transition active:scale-95"
            >
              <IconChefHat size={18} />
              <span>Terima &amp; Masak di Dapur</span>
            </button>
          )}
          {isCooking && (
            <button
              type="button"
              onClick={() => updateOrderStatus(order.id, 'Diantar')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm shadow-md transition active:scale-95"
            >
              <IconTruckDelivery size={18} />
              <span>Masakan Siap — Kirim ke Pelanggan</span>
            </button>
          )}
          {isDelivering && (
            <button
              type="button"
              onClick={() => updateOrderStatus(order.id, 'Selesai')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-md transition active:scale-95"
            >
              <IconCheck size={18} />
              <span>Tandai Selesai (Diterima)</span>
            </button>
          )}
          {isCompleted && (
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-xs">
              <IconCheck size={16} className="text-emerald-600" />
              <span>Pesanan Telah Selesai &amp; Lunas</span>
            </div>
          )}
        </div>
      </div>

      {/* 2-Column Layout (7 cols Left / 5 cols Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (Items Breakdown) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Status Alert Banner */}
          <div
            className={`p-4 rounded-2xl border ${
              isNew
                ? 'bg-amber-50 border-amber-200 text-amber-950'
                : isCooking
                ? 'bg-blue-50 border-blue-200 text-blue-950'
                : isDelivering
                ? 'bg-purple-50 border-purple-200 text-purple-950'
                : 'bg-emerald-50 border-emerald-200 text-emerald-950'
            }`}
          >
            <p className="font-extrabold text-sm flex items-center gap-2">
              {isNew && '🔔 Pesanan Baru Masuk!'}
              {isCooking && '🍳 Pesanan Sedang Dimasak di Dapur'}
              {isDelivering && '🛵 Pesanan Sedang Diantar Kurir'}
              {isCompleted && '🎉 Pesanan Selesai'}
            </p>
            <p className="text-xs mt-1 opacity-90 leading-relaxed">
              {isNew && 'Periksa pesanan, lalu klik tombol "Terima & Masak di Dapur" untuk meneruskan ke koki.'}
              {isCooking && 'Dapur sedang memasak pesanan ini. Setelah masakan matang & dikemas, klik "Masakan Siap — Kirim ke Pelanggan".'}
              {isDelivering && 'Makanan sedang diantar oleh kurir ke alamat pengantaran. Klik "Tandai Selesai" jika pesanan sudah sampai.'}
              {isCompleted && 'Pesanan telah tuntas dan uang pembayaran telah tercatat ke dalam pembukuan omzet toko.'}
            </p>
          </div>

          {/* Items Table Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-slate-900 text-sm">Rincian Menu Dipesan</h2>
              <span className="text-xs text-slate-500 font-medium">
                {itemsList.length} Menu
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {itemsList.map((item, idx) => (
                <div key={item.name || idx} className="p-4 sm:p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <Photo
                      file={item.photo}
                      size={52}
                      className="rounded-xl border border-slate-100 shrink-0"
                    />
                    <div>
                      <p className="font-bold text-slate-900 text-sm">{item.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.qty} Porsi × {formatRp(item.price)}
                      </p>
                    </div>
                  </div>

                  <span className="font-extrabold text-slate-900 text-sm shrink-0">
                    {formatRp(item.qty * item.price)}
                  </span>
                </div>
              ))}
            </div>

            {/* Total Calculation Footer */}
            <div className="bg-slate-50/70 p-5 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal Menu</span>
                <span className="font-semibold text-slate-800">{formatRp(total)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Biaya Pengantaran / Kemasan</span>
                <span className="font-semibold text-slate-800">{formatRp(order.total - total > 0 ? order.total - total : 0)}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm">
                <span className="font-bold text-slate-900">Total Pembayaran</span>
                <span className="text-lg font-black text-[#006591]">{formatRp(order.total)}</span>
              </div>
            </div>
          </div>

          {/* Customer Note */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
              <IconNotes size={16} />
              <span>Catatan Khusus Pelanggan</span>
            </div>
            <p className="text-xs font-medium text-slate-800 bg-amber-50/60 p-3.5 rounded-xl border border-amber-200/60 italic">
              "{detail.note || 'Tidak ada catatan tambahan.'}"
            </p>
          </div>
        </div>

        {/* Right Column (Customer & Delivery Info) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-5">
            <h2 className="font-bold text-slate-900 text-sm pb-3 border-b border-slate-100">
              Informasi Pelanggan & Pengantaran
            </h2>

            {/* Customer Name */}
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#006591] shrink-0">
                <IconUser size={18} />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Nama Pelanggan
                </span>
                <p className="font-bold text-slate-900 text-sm mt-0.5">
                  {typeof order.customer === 'object' ? order.customer.name : order.customer}
                </p>
              </div>
            </div>

            {/* Delivery Address */}
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 shrink-0">
                <IconMapPin size={18} />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Alamat Pengantaran
                </span>
                <p className="text-xs text-slate-700 mt-0.5 leading-relaxed font-medium">
                  {detail.address}
                </p>
              </div>
            </div>

            {/* Payment Info */}
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-purple-700 shrink-0">
                <IconCreditCard size={18} />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Metode Pembayaran
                </span>
                <p className="text-xs font-bold text-emerald-700 mt-0.5">
                  ✓ {detail.payment}
                </p>
              </div>
            </div>
          </div>

          {/* Quick Action Box */}
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
            <h3 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
              Bantuan Pengelolaan
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Jika pesanan sudah siap dikirim atau diambil, hubungi kurir resto atau informasikan
              pelanggan melalui aplikasi.
            </p>
            <button
              type="button"
              onClick={() => navigate('/pesanan')}
              className="w-full py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
            >
              Selesai & Tutup Detail
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
