import { useEffect } from 'react';

/* ------------------------------ TANGGAL & WAKTU ------------------------------ */

export function formatDay(iso) {
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(iso) {
  return `${formatDay(iso)}, ${formatTime(iso)}`;
}

/** Contoh: "Jumat, 11 Desember 2026" */
export function formatLongDate(date = new Date()) {
  return date.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** "Baru saja", "5 menit lalu", "3 jam lalu", "Kemarin", "4 hari lalu", atau tanggal */
export function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const minute = 60000;
  const hour = 3600000;
  const day = 86400000;

  if (diff < minute) return 'Baru saja';
  if (diff < hour) return `${Math.floor(diff / minute)} menit lalu`;
  if (diff < day) return `${Math.floor(diff / hour)} jam lalu`;
  if (diff < 2 * day) return 'Kemarin';
  if (diff < 7 * day) return `${Math.floor(diff / day)} hari lalu`;
  return formatDay(iso);
}

/* ------------------------------ TEKS & NOMOR ------------------------------ */

/** "Aca Ya" -> "AY" */
export function initials(name) {
  const letters = String(name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] || '')
    .join('')
    .toUpperCase();
  return letters || '?';
}

/** 081345678289 -> 0813 4567 8289 */
export function formatPhone(value) {
  const digits = String(value || '').replace(/[^\d+]/g, '');
  if (/^0\d+$/.test(digits)) return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  if (/^\+62\d+$/.test(digits)) {
    const rest = digits
      .slice(3)
      .replace(/^(\d{3})(\d{4})?(\d+)?$/, (m, a, b, c) =>
        [a, b, c].filter(Boolean).join(' '),
      );
    return `+62 ${rest}`;
  }
  return digits || String(value || '');
}

/** Tautan WhatsApp. Nomor 08xx otomatis diubah menjadi 628xx. */
export function whatsappLink(number, text) {
  let digits = String(number || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  const base = `https://wa.me/${digits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** Pesan awal yang sudah terisi saat admin menekan tombol WhatsApp */
export function whatsappMessage(item) {
  return (
    `Halo Bapak/Ibu ${item.namaOrtu}, kami dari Kursus Calistung Cerdas Ceria. ` +
    `Terima kasih sudah mendaftarkan ${item.namaAnak} untuk ${item.paket} ` +
    `(jadwal ${item.jadwal}). Kami ingin mengonfirmasi pendaftaran tersebut.`
  );
}

/* ------------------------------ UNDUH CSV ------------------------------ */

export function downloadCsv(rows) {
  const header = [
    'Tanggal',
    'Nama Orang Tua',
    'WhatsApp',
    'Email',
    'Alamat',
    'Nama Anak',
    'Usia',
    'Paket',
    'Jadwal',
    'Catatan',
    'Status',
  ];
  const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const lines = rows.map((r) =>
    [
      formatDate(r.createdAt),
      r.namaOrtu,
      r.whatsapp,
      r.email,
      r.alamat,
      r.namaAnak,
      r.usia,
      r.paket,
      r.jadwal,
      r.catatan,
      r.status,
    ]
      .map(escape)
      .join(','),
  );
  const csv = `\uFEFF${[header.map(escape).join(','), ...lines].join('\n')}`;
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'data-pendaftaran-cerdas-ceria.csv';
  link.click();
  URL.revokeObjectURL(url);
}

/* ------------------------------ SEGARKAN DATA ------------------------------ */

/** Dipanggil setelah data berubah (ubah status, hapus) supaya semua bagian ikut diperbarui */
export function notifyAdminChanged() {
  window.dispatchEvent(new Event('admin:changed'));
}

/**
 * Menjalankan callback saat data berubah, saat tab kembali difokuskan,
 * atau saat data berubah dari tab lain. `callback` harus stabil (useCallback).
 */
export function useOnAdminChanged(callback) {
  useEffect(() => {
    window.addEventListener('admin:changed', callback);
    window.addEventListener('focus', callback);
    window.addEventListener('storage', callback);
    return () => {
      window.removeEventListener('admin:changed', callback);
      window.removeEventListener('focus', callback);
      window.removeEventListener('storage', callback);
    };
  }, [callback]);
}
