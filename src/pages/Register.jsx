import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Banknote,
  Check,
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  Info,
  X,
} from 'lucide-react';
import { createRegistration } from '../utils/adminApi.js';
import './register.css';
import './registerTweaks.css';
import './registerModal.css';

const packages = [
  {
    name: 'Kelas Membaca',
    description: 'Belajar membaca dengan cara yang menyenangkan',
    price: 'Rp. 150.000',
    features: [
      'Mengenal huruf dan bunyinya',
      'Membaca suku kata dan kata',
      'Latihan Membaca Rutin',
      'Melatih kelancaran membaca',
    ],
  },
  {
    name: 'Kelas Menulis',
    description: 'Melatih kemampuan menulis anak',
    price: 'Rp. 150.000',
    features: [
      'Mengenal bentuk huruf',
      'Latihan menulis rutin',
      'Menulis kata dan kalimat',
      'Melatih kerapihan tulisan',
    ],
  },
  {
    name: 'Kelas Berhitung',
    description: 'Belajar berhitung dasar sampai lancar',
    price: 'Rp. 150.000',
    features: [
      'Mengenal angka dan bilangan',
      'Belajar berbagai perhitungan',
      'Latihan soal secara rutin',
      'Melatih kelancaran berhitung',
    ],
  },
  {
    name: 'Paket Lengkap',
    description: 'Satu paket baca, tulis, hitung',
    price: 'Rp. 350.000',
    features: [
      'Belajar baca, tulis, hitung',
      'Materi dan latihan beragam',
      'Latihan rutin tiap pertemuan',
      'Belajar lengkap dan terarah',
    ],
  },
];

const schedules = ['15.00–17.00', '16.00–18.00', '17.00–19.00'];

const emptyForm = {
  namaOrtu: '',
  whatsapp: '',
  email: '',
  alamat: '',
  namaAnak: '',
  usia: '',
  catatan: '',
};

// Urutan field = urutan di layar (dipakai untuk fokus ke error pertama)
const fieldOrder = [
  'namaOrtu',
  'whatsapp',
  'email',
  'alamat',
  'namaAnak',
  'usia',
  'catatan',
];
const requiredFields = ['namaOrtu', 'whatsapp', 'alamat', 'namaAnak', 'usia'];

/* ============================================================
   VALIDASI
   Setiap validator mengembalikan:
   - null                         -> isian sudah benar
   - { level: 'error', text }     -> ada yang salah (merah)
   - { level: 'progress', text }  -> belum selesai, lanjutkan mengetik (kuning)
   Keduanya menahan pendaftaran sampai diperbaiki.
   ============================================================ */
const err = (text) => ({ level: 'error', text });
const wip = (text) => ({ level: 'progress', text });

// Rapikan nomor WA: buang spasi, strip, kurung, titik
const cleanPhone = (v) => v.replace(/[\s\-().]/g, '');

// Tampilan nomor: 0812 3456 7890 / +62 812 3456 7890
function formatPhone(v) {
  const p = cleanPhone(v);
  if (/^0\d+$/.test(p)) return p.replace(/(\d{4})(?=\d)/g, '$1 ');
  if (/^\+62\d+$/.test(p)) {
    const rest = p
      .slice(3)
      .replace(/^(\d{3})(\d{4})?(\d+)?$/, (m, a, b, c) =>
        [a, b, c].filter(Boolean).join(' '),
      );
    return `+62 ${rest}`;
  }
  return v;
}

function validateName(value, label, min) {
  if (!value) return err(`${label} belum diisi.`);
  if (/\d/.test(value)) return err(`${label} tidak boleh berisi angka.`);

  const bad = [...new Set(value.match(/[^\p{L}\s.'-]/gu) || [])];
  if (bad.length) {
    const list = bad
      .slice(0, 3)
      .map((c) => `"${c}"`)
      .join(' ');
    return err(`${label} tidak boleh berisi simbol ${list}.`);
  }

  if (!/^\p{L}/u.test(value)) return err(`${label} harus diawali huruf.`);
  if (/(.)\1{3,}/u.test(value)) {
    return err(`${label} terlihat tidak wajar, periksa kembali penulisannya.`);
  }

  const letters = (value.match(/\p{L}/gu) || []).length;
  if (letters < min) {
    return wip(`${label} terlalu pendek, tambah ${min - letters} huruf lagi.`);
  }
  return null;
}

function validatePhone(value) {
  if (!value) return err('Nomor WhatsApp belum diisi.');

  const phone = cleanPhone(value);
  if (/[^\d+]/.test(phone)) {
    return err('Nomor hanya boleh berisi angka, tanpa huruf atau simbol.');
  }
  if (phone.lastIndexOf('+') > 0) return err('Tanda "+" hanya boleh di awal nomor.');

  if (['+', '+6', '6'].includes(phone)) {
    return wip('Lanjutkan mengetik nomor Anda, contoh: 0812 3456 7890.');
  }
  if (!/^(\+62|62|0)/.test(phone)) {
    return err('Nomor harus diawali 08 atau +62, contoh: 0812 3456 7890.');
  }

  const local = phone.replace(/^(\+62|62|0)/, '');
  if (!local) return wip('Lanjutkan mengetik nomor Anda.');
  if (!local.startsWith('8')) {
    return err('Nomor seluler Indonesia diawali 08, contoh: 0812 3456 7890.');
  }
  if (local.length < 9) {
    return wip(`Nomor masih kurang, tambah minimal ${9 - local.length} angka lagi.`);
  }
  if (local.length > 13) {
    return err(`Nomor terlalu panjang, kelebihan ${local.length - 13} angka.`);
  }
  return null;
}

const emailTypos = {
  'gmial.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmil.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.cmo': 'gmail.com',
  'gmail.coom': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'hotmal.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com',
  'outlok.com': 'outlook.com',
};

function validateEmail(value) {
  if (!value) return null; // opsional
  if (/\s/.test(value)) return err('Email tidak boleh mengandung spasi.');
  if (!value.includes('@')) return wip('Tambahkan tanda @, contoh: nama@email.com.');
  if (value.split('@').length > 2) return err('Email hanya boleh memiliki satu tanda @.');

  const [local, domain] = value.split('@');
  if (!local) return err('Tulis nama email sebelum tanda @.');
  if (!/^[A-Za-z0-9._%+-]+$/.test(local)) {
    return err('Nama email hanya boleh huruf, angka, dan simbol . _ % + -');
  }
  if (!domain) return wip('Lanjutkan dengan domain setelah @, contoh: gmail.com.');
  if (!/^[A-Za-z0-9.-]+$/.test(domain)) {
    return err('Domain email mengandung karakter yang tidak diperbolehkan.');
  }
  if (domain.startsWith('.') || domain.startsWith('-') || domain.includes('..')) {
    return err('Penulisan domain belum benar, periksa tanda titiknya.');
  }
  if (!domain.includes('.')) return wip('Domain belum lengkap, contoh: gmail.com.');
  if (domain.endsWith('.')) return wip('Lengkapi akhiran domain, contoh: .com');

  const tld = domain.split('.').pop();
  if (tld.length < 2) return wip('Akhiran domain terlalu pendek, contoh: .com');

  const fix = emailTypos[domain.toLowerCase()];
  if (fix) return err(`Apakah maksud Anda ${local}@${fix}?`);
  return null;
}

function validateField(name, rawValue) {
  const value = rawValue.trim();

  switch (name) {
    case 'namaOrtu':
      return validateName(value, 'Nama orang tua', 3);

    case 'whatsapp':
      return validatePhone(value);

    case 'email':
      return validateEmail(value);

    case 'alamat': {
      if (!value) return err('Alamat domisili belum diisi.');
      if (!/\p{L}/u.test(value)) {
        return err('Alamat harus berisi huruf, bukan hanya angka atau simbol.');
      }
      if (value.length < 10) {
        return wip(
          `Alamat masih singkat, tambah ${10 - value.length} karakter lagi (nama jalan, nomor, kota).`,
        );
      }
      return null;
    }

    case 'namaAnak':
      return validateName(value, 'Nama anak', 2);

    case 'usia':
      if (!value) return err('Pilih usia anak terlebih dahulu.');
      return null;

    default:
      return null;
  }
}

function validateAll(values) {
  const result = {};
  fieldOrder.forEach((name) => {
    result[name] = validateField(name, values[name]);
  });
  return result;
}

// Pesan di bawah setiap isian (komponen di luar Register supaya tidak dibuat ulang)
function FieldMessage({ name, error }) {
  if (!error) return null;
  const Icon = error.level === 'error' ? AlertCircle : Info;
  return (
    <em
      className={`field-msg field-msg--${error.level}`}
      id={`${name}-msg`}
      aria-live="polite"
    >
      <Icon size={14} aria-hidden="true" />
      {error.text}
    </em>
  );
}

export default function Register() {
  const [values, setValues] = useState(emptyForm);
  // undefined = belum disentuh, null = sudah benar, objek = ada pesan
  const [errors, setErrors] = useState({});
  const [selectedPackage, setSelectedPackage] = useState('Paket Lengkap');
  const [selectedSchedule, setSelectedSchedule] = useState(schedules[0]);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState(null); // data pendaftaran untuk popup
  const formRef = useRef(null);
  const navigate = useNavigate();

  // Dicek setiap kali user mengetik / memilih -> langsung tahu salahnya apa
  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  // Saat keluar dari isian: rapikan tulisan, lalu cek lagi (menangkap isian yang dikosongkan)
  const handleBlur = (e) => {
    const { name } = e.target;
    let value = e.target.value;

    if (name === 'namaOrtu' || name === 'namaAnak') {
      value = value.replace(/\s+/g, ' ').trim();
    } else if (name === 'whatsapp') {
      value = formatPhone(value.trim());
    } else {
      value = value.trim();
    }

    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const found = validateAll(values);
    setErrors(found);
    setSubmitAttempted(true);
    setSubmitError('');

    const firstInvalid = fieldOrder.find((name) => found[name]);
    if (firstInvalid) {
      const el = formRef.current?.elements[firstInvalid];
      el?.focus();
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const registration = {
      namaOrtu: values.namaOrtu.replace(/\s+/g, ' ').trim(),
      whatsapp: cleanPhone(values.whatsapp.trim()),
      email: values.email.trim(),
      alamat: values.alamat.trim(),
      namaAnak: values.namaAnak.replace(/\s+/g, ' ').trim(),
      usia: values.usia,
      paket: selectedPackage,
      jadwal: selectedSchedule,
      catatan: values.catatan.trim(),
    };

    setSubmitting(true);
    try {
      // Dikirim lewat adminApi (nanti ke server). Popup hanya muncul kalau berhasil.
      await createRegistration(registration);
      setSuccess({
        namaOrtu: registration.namaOrtu,
        namaAnak: registration.namaAnak,
        paket: registration.paket,
        jadwal: registration.jadwal,
      });
    } catch {
      setSubmitError(
        'Pendaftaran belum terkirim. Periksa koneksi internet Anda lalu coba lagi.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Tutup popup -> form dikosongkan agar siap dipakai lagi
  const resetForm = () => {
    setSuccess(null);
    setValues(emptyForm);
    setErrors({});
    setSubmitAttempted(false);
    setSubmitError('');
    setSelectedPackage('Paket Lengkap');
    setSelectedSchedule(schedules[0]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goHome = () => {
    setSuccess(null);
    navigate('/');
  };

  // Kelas warna: merah = salah, kuning = belum selesai, hijau = sudah benar
  const stateClass = (name) => {
    const e = errors[name];
    if (e) return e.level === 'error' ? 'has-error' : 'has-progress';
    if (e === null && values[name].trim()) return 'is-valid';
    return '';
  };

  // Helper kecil agar JSX field tidak berulang
  const fieldProps = (name) => ({
    name,
    value: values[name],
    onChange: handleChange,
    onBlur: handleBlur,
    'aria-invalid': errors[name]?.level === 'error' ? true : undefined,
    'aria-describedby': errors[name] ? `${name}-msg` : undefined,
    className: stateClass(name) || undefined,
  });

  const problemCount = fieldOrder.filter((name) => errors[name]).length;
  const doneCount = requiredFields.filter((name) => errors[name] === null).length;
  const notesLength = values.catatan.length;

  return (
    <main className="register-page">
      {/* Banner Pendaftaran */}
      <section className="register-banner">
        <div className="register-character">
          <img
            src="/images/register/hero.png"
            alt="Maskot Cerdas Ceria"
            width="500"
            height="450"
            fetchpriority="high"
          />
        </div>

        <div>
          <span className="register-badge">Yuk, Daftar Sekarang</span>
          <h1>Daftar Kursus Cerdas Ceria</h1>
          <p>
            Yuk, daftarkan si kecil untuk belajar membaca, menulis, dan berhitung dengan
            cara yang menyenangkan
          </p>
        </div>
      </section>

      {/* Form Pendaftaran */}
      <form className="register-card" onSubmit={handleSubmit} noValidate ref={formRef}>
        {/* 01 Data Orang Tua */}
        <div className="form-section">
          <div className="form-section-title">
            <span>01</span>
            <h2>Data Orang Tua</h2>
          </div>

          <div className="form-grid">
            <label>
              <span>
                Nama Lengkap <b>*</b>
              </span>
              <input
                type="text"
                {...fieldProps('namaOrtu')}
                maxLength={60}
                autoComplete="name"
                placeholder="Nama lengkap orang tua"
              />
              <FieldMessage name="namaOrtu" error={errors.namaOrtu} />
            </label>

            <label>
              <span>
                Nomor WhatsApp <b>*</b>
              </span>
              <input
                type="tel"
                {...fieldProps('whatsapp')}
                maxLength={20}
                inputMode="tel"
                autoComplete="tel"
                placeholder="Contoh: 0812 3456 7890"
              />
              <FieldMessage name="whatsapp" error={errors.whatsapp} />
            </label>

            <label>
              <span>
                Email <small>(opsional)</small>
              </span>
              <input
                type="text"
                {...fieldProps('email')}
                maxLength={80}
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck="false"
                placeholder="nama@email.com"
              />
              <FieldMessage name="email" error={errors.email} />
            </label>

            <label>
              <span>
                Alamat Domisili <b>*</b>
              </span>
              <input
                type="text"
                {...fieldProps('alamat')}
                maxLength={150}
                autoComplete="street-address"
                placeholder="Alamat tempat tinggal"
              />
              <FieldMessage name="alamat" error={errors.alamat} />
            </label>
          </div>
        </div>

        {/* 02 Data Anak */}
        <div className="form-section">
          <div className="form-section-title">
            <span>02</span>
            <h2>Data Anak</h2>
          </div>

          <div className="form-grid">
            <label>
              <span>
                Nama Anak <b>*</b>
              </span>
              <input
                type="text"
                {...fieldProps('namaAnak')}
                maxLength={60}
                placeholder="Nama lengkap anak"
              />
              <FieldMessage name="namaAnak" error={errors.namaAnak} />
            </label>

            <label>
              <span>
                Usia <b>*</b>
              </span>
              <div className="select-wrapper">
                <select
                  {...fieldProps('usia')}
                  className={[stateClass('usia'), !values.usia && 'is-placeholder']
                    .filter(Boolean)
                    .join(' ')}
                >
                  <option value="" disabled>
                    Pilih usia anak (4–8 tahun)
                  </option>
                  <option value="4">4 tahun</option>
                  <option value="5">5 tahun</option>
                  <option value="6">6 tahun</option>
                  <option value="7">7 tahun</option>
                  <option value="8">8 tahun</option>
                </select>
                <ChevronDown size={14} />
              </div>
              <FieldMessage name="usia" error={errors.usia} />
            </label>
          </div>
        </div>

        {/* 03 Pilih Kelas / Paket */}
        <div className="form-section">
          <div className="form-section-title">
            <span>03</span>
            <h2>Pilih Kelas / Paket</h2>
          </div>

          <div className="package-grid">
            {packages.map((item) => {
              const isSelected = selectedPackage === item.name;

              return (
                <article
                  key={item.name}
                  className={`package-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => setSelectedPackage(item.name)}
                >
                  <div className="package-radio" aria-hidden="true"></div>

                  <h3>{item.name}</h3>
                  <p>{item.description}</p>

                  <div className="package-price">
                    <strong>{item.price}</strong>
                    <small>/ Bulan</small>
                  </div>

                  <ul>
                    {item.features.map((feature) => (
                      <li key={feature}>
                        <Check />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    className="outline-button"
                    aria-pressed={isSelected}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPackage(item.name);
                    }}
                  >
                    {item.name === 'Paket Lengkap' ? 'Pilih Paket' : 'Pilih Kelas'}
                  </button>
                </article>
              );
            })}
          </div>
        </div>

        {/* 04 Pilih Waktu Belajar */}
        <div className="form-section">
          <div className="form-section-title schedule-title">
            <span>04</span>
            <h2>Pilih Waktu Belajar</h2>
          </div>

          <div className="schedule-grid">
            {schedules.map((schedule) => (
              <label className="schedule-option" key={schedule}>
                <input
                  type="radio"
                  name="schedule"
                  checked={selectedSchedule === schedule}
                  onChange={() => setSelectedSchedule(schedule)}
                />
                <span>{schedule}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Catatan */}
        <div className="form-section">
          <label className="notes-field">
            <span>
              Catatan Tambahan <small>(opsional)</small>
            </span>
            <textarea
              {...fieldProps('catatan')}
              maxLength={300}
              placeholder="Ceritakan kebutuhan atau hal yang perlu kami ketahui tentang anak."
              rows="4"
            ></textarea>
            <small className={`char-count ${notesLength >= 270 ? 'is-near' : ''}`}>
              {notesLength}/300
            </small>
          </label>
        </div>

        {/* Progres isian wajib */}
        <div className="form-progress">
          <div className="form-progress-text">
            <span>Isian wajib terisi benar</span>
            <strong>
              {doneCount} dari {requiredFields.length}
            </strong>
          </div>
          <div
            className="form-progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={requiredFields.length}
            aria-valuenow={doneCount}
          >
            <div
              className="form-progress-bar"
              style={{ width: `${(doneCount / requiredFields.length) * 100}%` }}
            />
          </div>
        </div>

        {submitAttempted && problemCount > 0 && (
          <p className="form-alert" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            Masih ada {problemCount} isian yang perlu diperbaiki. Lihat pesan di bawah
            isian yang ditandai.
          </p>
        )}

        {submitError && (
          <p className="form-alert" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            {submitError}
          </p>
        )}

        {/* Tombol */}
        <button type="submit" className="register-submit" disabled={submitting}>
          {submitting ? 'Mengirim…' : 'Daftar Sekarang →'}
        </button>

        <p className="register-note">
          Pembayaran dilakukan secara tunai di tempat kursus. Setelah mendaftar, tim kami
          akan menghubungi Anda melalui WhatsApp.
        </p>
      </form>

      {success && <SuccessModal data={success} onClose={resetForm} onHome={goHome} />}
    </main>
  );
}

// Apakah masih ada isi di bawah yang belum terlihat?
function hasMoreBelow(el) {
  return !!el && el.scrollHeight - el.scrollTop - el.clientHeight > 8;
}

function SuccessModal({ data, onClose, onHome }) {
  const primaryRef = useRef(null);
  const bodyRef = useRef(null);
  const [canScrollDown, setCanScrollDown] = useState(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const checkScroll = () => setCanScrollDown(hasMoreBelow(bodyRef.current));

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; // kunci scroll halaman di belakang
    primaryRef.current?.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  // Cek petunjuk gulir saat popup tampil dan setiap ukuran layar berubah
  useEffect(() => {
    const el = bodyRef.current;
    const check = () => setCanScrollDown(hasMoreBelow(bodyRef.current));
    check();

    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(check) : null;
    if (el && observer) observer.observe(el);
    window.addEventListener('resize', check);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', check);
    };
  }, []);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        aria-describedby="modal-desc"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close"
          aria-label="Tutup"
          onClick={onClose}
        >
          <X size={20} />
        </button>

        {/* Isi popup: bagian ini yang bisa digulir kalau layar pendek */}
        <div className={`modal-scroll ${canScrollDown ? 'has-more' : ''}`}>
          <div className="modal-body" ref={bodyRef} onScroll={checkScroll}>
            <div className="modal-icon">
              <CheckCircle2 size={56} strokeWidth={2} />
            </div>

            <h2 id="modal-title">Pendaftaran Berhasil!</h2>
            <p id="modal-desc" className="modal-lead">
              Terima kasih, {data.namaOrtu}. Pendaftaran {data.namaAnak} sudah kami
              terima.
            </p>

            <dl className="modal-summary">
              <div>
                <dt>Nama Anak</dt>
                <dd>{data.namaAnak}</dd>
              </div>
              <div>
                <dt>Kelas / Paket</dt>
                <dd>{data.paket}</dd>
              </div>
              <div>
                <dt>Waktu Belajar</dt>
                <dd>{data.jadwal}</dd>
              </div>
            </dl>

            <div className="modal-payment">
              <Banknote size={22} aria-hidden="true" />
              <p>
                <strong>Pembayaran tunai di tempat kursus.</strong> Bayar langsung saat
                datang ke tempat kursus, tidak perlu transfer.
              </p>
            </div>

            <p className="modal-note">
              Tim kami akan menghubungi Anda melalui WhatsApp untuk konfirmasi
              selanjutnya.
            </p>
          </div>

          {/* Petunjuk "masih bisa digulir": hanya muncul kalau ada isi di bawah */}
          {canScrollDown && (
            <button
              type="button"
              className="modal-scroll-hint"
              aria-label="Gulir ke bawah"
              onClick={() => bodyRef.current?.scrollBy({ top: 160, behavior: 'smooth' })}
            >
              <ChevronDown size={18} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Tombol: selalu menempel di bawah kartu */}
        <div className="modal-actions">
          <button
            type="button"
            className="modal-btn modal-btn--primary"
            ref={primaryRef}
            onClick={onHome}
          >
            Kembali ke Beranda
          </button>
          <button type="button" className="modal-btn modal-btn--ghost" onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
