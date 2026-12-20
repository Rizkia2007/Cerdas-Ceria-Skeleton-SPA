import { beforeEach, describe, expect, it } from 'vitest';
import {
  STATUS_OPTIONS,
  createRegistration,
  deleteRegistration,
  getRegistrations,
  getStats,
  statusKey,
  updateStatus,
} from '../adminApi.js';

// Penyimpanan palsu supaya tes jalan di Node (tanpa browser)
function createMemoryStorage() {
  let data = {};
  return {
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
    },
    removeItem: (key) => {
      delete data[key];
    },
    clear: () => {
      data = {};
    },
  };
}

const contoh = (overrides = {}) => ({
  namaOrtu: 'Ibu Desi',
  whatsapp: '081234567890',
  email: '',
  alamat: 'Jl. Contoh No. 1, Malang',
  namaAnak: 'Aca',
  usia: '5',
  paket: 'Paket Lengkap',
  jadwal: '16.00–18.00',
  catatan: '',
  ...overrides,
});

// Dipakai agar id (Date.now) tidak bentrok antar pendaftaran di tes yang sama
const tick = () => new Promise((resolve) => setTimeout(resolve, 2));

beforeEach(() => {
  globalThis.localStorage = createMemoryStorage();
  globalThis.sessionStorage = createMemoryStorage();
});

describe('kontrak data adminApi', () => {
  it('menyediakan empat status yang diizinkan', () => {
    expect(STATUS_OPTIONS).toEqual(['Baru', 'Sudah dihubungi', 'Sudah bayar', 'Batal']);
  });

  it('statusKey mengubah nama status menjadi kunci kelas CSS', () => {
    expect(statusKey('Sudah bayar')).toBe('sudah-bayar');
    expect(statusKey('Baru')).toBe('baru');
  });
});

describe('createRegistration', () => {
  it('menyimpan pendaftaran dengan status awal "Baru"', async () => {
    const item = await createRegistration(contoh());
    expect(item.status).toBe('Baru');
    expect(item.id).toBeTruthy();
    expect(item.createdAt).toBeTruthy();
  });

  it('menampilkan pendaftaran terbaru di atas', async () => {
    await createRegistration(contoh({ namaAnak: 'Pertama' }));
    await tick();
    await createRegistration(contoh({ namaAnak: 'Kedua' }));

    const list = await getRegistrations();
    expect(list.map((r) => r.namaAnak)).toEqual(['Kedua', 'Pertama']);
  });
});

describe('getRegistrations', () => {
  it('mencari berdasarkan nama anak, orang tua, WhatsApp, atau paket', async () => {
    await createRegistration(contoh({ namaAnak: 'Aca', paket: 'Kelas Baca' }));
    await tick();
    await createRegistration(contoh({ namaAnak: 'Budi', paket: 'Kelas Hitung' }));

    expect(await getRegistrations({ search: 'budi' })).toHaveLength(1);
    expect(await getRegistrations({ search: 'kelas baca' })).toHaveLength(1);
    expect(await getRegistrations({ search: '0812' })).toHaveLength(2);
    expect(await getRegistrations({ search: 'tidak-ada' })).toHaveLength(0);
  });

  it('menyaring berdasarkan status, "Semua" berarti tanpa filter', async () => {
    const a = await createRegistration(contoh());
    await tick();
    await createRegistration(contoh({ namaAnak: 'Budi' }));
    await updateStatus(a.id, 'Sudah bayar');

    expect(await getRegistrations({ status: 'Semua' })).toHaveLength(2);
    expect(await getRegistrations({ status: 'Sudah bayar' })).toHaveLength(1);
    expect(await getRegistrations({ status: 'Baru' })).toHaveLength(1);
  });
});

describe('updateStatus', () => {
  it('mengubah status dan mengembalikan pendaftaran yang diubah', async () => {
    const item = await createRegistration(contoh());
    const updated = await updateStatus(item.id, 'Sudah dihubungi');
    expect(updated.status).toBe('Sudah dihubungi');
  });

  it('menolak status yang tidak dikenal', async () => {
    const item = await createRegistration(contoh());
    await expect(updateStatus(item.id, 'Ngawur')).rejects.toThrow('Status tidak dikenal');
  });

  it('gagal bila id tidak ditemukan', async () => {
    await expect(updateStatus('tidak-ada', 'Batal')).rejects.toThrow('tidak ditemukan');
  });
});

describe('deleteRegistration', () => {
  it('menghapus pendaftaran yang dipilih saja', async () => {
    const a = await createRegistration(contoh({ namaAnak: 'Aca' }));
    await tick();
    await createRegistration(contoh({ namaAnak: 'Budi' }));

    await deleteRegistration(a.id);
    const list = await getRegistrations();
    expect(list).toHaveLength(1);
    expect(list[0].namaAnak).toBe('Budi');
  });
});

describe('getStats', () => {
  it('menghitung total dan jumlah per status', async () => {
    const a = await createRegistration(contoh());
    await tick();
    const b = await createRegistration(contoh({ namaAnak: 'Budi' }));
    await tick();
    await createRegistration(contoh({ namaAnak: 'Cici' }));
    await updateStatus(a.id, 'Sudah bayar');
    await updateStatus(b.id, 'Batal');

    expect(await getStats()).toEqual({
      total: 3,
      baru: 1,
      sudahDihubungi: 0,
      sudahBayar: 1,
      batal: 1,
    });
  });
});
