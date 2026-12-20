/**
 * adminApi.js
 * ------------------------------------------------------------------
 * SATU-SATUNYA pintu data untuk tampilan (form pendaftaran + halaman admin).
 *
 * SEKARANG : data dibaca/disimpan di browser (localStorage), lewat
 *            registrations.js dan auth.js.
 * NANTI    : Tata mengganti ISI tiap fungsi di bawah dengan fetch() ke
 *            API PHP. Nama fungsi, parameter, dan bentuk datanya TIDAK
 *            berubah, jadi tampilan tidak perlu disentuh.
 *
 * Semua fungsi (kecuali isLoggedIn) mengembalikan Promise, supaya
 * perilakunya sama persis seperti memanggil server.
 *
 * ------------------------------------------------------------------
 * BENTUK DATA "Registration" (kontrak dengan database)
 *
 *   id          string   id pendaftaran
 *   createdAt   string   waktu daftar, format ISO (contoh 2026-12-10T08:55:00.000Z)
 *   namaOrtu    string   nama orang tua            -> kolom nama_ortu
 *   whatsapp    string   nomor WA, hanya angka     -> kolom whatsapp
 *   email       string   boleh kosong ''           -> kolom email
 *   alamat      string                             -> kolom alamat
 *   namaAnak    string                             -> kolom nama_anak
 *   usia        string   '4' sampai '8'            -> kolom usia
 *   paket       string   contoh 'Paket Lengkap'    -> kolom paket
 *   jadwal      string   contoh '16.00–18.00'      -> kolom jadwal
 *   catatan     string   boleh kosong ''           -> kolom catatan
 *   status      string   salah satu STATUS_OPTIONS -> kolom status
 *
 * STATUS_OPTIONS: 'Baru' | 'Sudah dihubungi' | 'Sudah bayar' | 'Batal'
 * ------------------------------------------------------------------
 */
import {
  STATUS_OPTIONS,
  addRegistration,
  deleteRegistration as removeFromStore,
  getRegistrations as readStore,
  updateStatus as writeStatus,
} from './registrations.js';
import {
  isLoggedIn as checkSession,
  login as checkLogin,
  logout as clearSession,
} from './auth.js';

export { STATUS_OPTIONS };

/** Nama status -> potongan nama kelas CSS. 'Sudah bayar' -> 'sudah-bayar' */
export function statusKey(status) {
  return String(status).replace(/\s+/g, '-').toLowerCase();
}

/* ------------------------------ AKUN ADMIN ------------------------------ */

/** Tata: POST login.php  { username, password }  ->  true / false */
export async function login(username, password) {
  return checkLogin(username, password);
}

/** Tata: POST logout.php */
export async function logout() {
  clearSession();
}

/** Apakah admin sedang login? (sengaja sinkron, dipakai untuk menjaga halaman) */
export function isLoggedIn() {
  return checkSession();
}

/* ------------------------------ PENDAFTARAN ----------------------------- */

/**
 * Tata: POST register.php
 * Dipanggil oleh form pendaftaran. Status awal selalu 'Baru'.
 * Kalau server gagal, lempar Error supaya form menampilkan pesan gagal.
 */
export async function createRegistration(data) {
  return addRegistration(data);
}

/**
 * Tata: GET registrations.php?search=...&status=...
 * Mengembalikan daftar pendaftar, TERBARU di atas.
 *   search : cocokkan nama anak, nama orang tua, WhatsApp, atau paket
 *   status : 'Semua' (atau kosong) = tanpa filter, atau salah satu STATUS_OPTIONS
 */
export async function getRegistrations({ search = '', status = 'Semua' } = {}) {
  const keyword = search.trim().toLowerCase();

  return readStore().filter((item) => {
    const matchSearch =
      !keyword ||
      [item.namaAnak, item.namaOrtu, item.whatsapp, item.paket]
        .join(' ')
        .toLowerCase()
        .includes(keyword);
    const matchStatus = !status || status === 'Semua' || item.status === status;
    return matchSearch && matchStatus;
  });
}

/**
 * Tata: GET stats.php
 * Jumlah pendaftar untuk kartu di Dashboard.
 *   { total, baru, sudahDihubungi, sudahBayar, batal }
 */
export async function getStats() {
  const list = readStore();
  const count = (status) => list.filter((item) => item.status === status).length;

  return {
    total: list.length,
    baru: count('Baru'),
    sudahDihubungi: count('Sudah dihubungi'),
    sudahBayar: count('Sudah bayar'),
    batal: count('Batal'),
  };
}

/**
 * Tata: POST update-status.php  { id, status }
 * Mengembalikan pendaftaran yang sudah diubah.
 */
export async function updateStatus(id, status) {
  if (!STATUS_OPTIONS.includes(status)) {
    throw new Error(`Status tidak dikenal: ${status}`);
  }
  const list = writeStatus(id, status);
  const updated = list.find((item) => item.id === id);
  if (!updated) throw new Error('Pendaftaran tidak ditemukan.');
  return updated;
}

/** Tata: POST delete.php  { id } */
export async function deleteRegistration(id) {
  removeFromStore(id);
}
