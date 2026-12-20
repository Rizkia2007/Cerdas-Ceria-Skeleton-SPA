import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  formatPhone,
  initials,
  timeAgo,
  whatsappLink,
  whatsappMessage,
} from '../adminHelpers.js';

describe('initials', () => {
  it('mengambil huruf pertama dari dua kata pertama', () => {
    expect(initials('Aca Ya')).toBe('AY');
    expect(initials('budi santoso wijaya')).toBe('BS');
  });

  it('memberi "?" bila nama kosong', () => {
    expect(initials('')).toBe('?');
    expect(initials(undefined)).toBe('?');
  });
});

describe('formatPhone', () => {
  it('mengelompokkan nomor berawalan 08 per empat angka', () => {
    expect(formatPhone('081345678289')).toBe('0813 4567 8289');
  });

  it('menjaga awalan +62', () => {
    expect(formatPhone('+6281234567890')).toBe('+62 812 3456 7890');
  });

  it('mengabaikan spasi dan tanda hubung', () => {
    expect(formatPhone('0812-3456-7890')).toBe('0812 3456 7890');
  });
});

describe('whatsappLink', () => {
  it('mengubah 08xx menjadi 628xx', () => {
    expect(whatsappLink('081234567890')).toBe('https://wa.me/6281234567890');
  });

  it('menambahkan teks yang sudah di-encode', () => {
    expect(whatsappLink('081234567890', 'Halo kak')).toBe(
      'https://wa.me/6281234567890?text=Halo%20kak',
    );
  });
});

describe('whatsappMessage', () => {
  it('memuat nama orang tua, nama anak, paket, dan jadwal', () => {
    const text = whatsappMessage({
      namaOrtu: 'Ibu Desi',
      namaAnak: 'Aca',
      paket: 'Paket Lengkap',
      jadwal: '16.00–18.00',
    });
    expect(text).toContain('Ibu Desi');
    expect(text).toContain('Aca');
    expect(text).toContain('Paket Lengkap');
    expect(text).toContain('16.00–18.00');
  });
});

describe('timeAgo', () => {
  afterEach(() => vi.useRealTimers());

  it('menampilkan teks relatif sesuai selisih waktu', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-20T12:00:00Z'));
    const ago = (ms) => new Date(Date.now() - ms).toISOString();

    expect(timeAgo(ago(10 * 1000))).toBe('Baru saja');
    expect(timeAgo(ago(5 * 60 * 1000))).toBe('5 menit lalu');
    expect(timeAgo(ago(3 * 3600 * 1000))).toBe('3 jam lalu');
    expect(timeAgo(ago(30 * 3600 * 1000))).toBe('Kemarin');
    expect(timeAgo(ago(4 * 86400 * 1000))).toBe('4 hari lalu');
  });
});
