import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Ban,
  Banknote,
  Inbox,
  MessageCircle,
  PhoneCall,
  TriangleAlert,
  UserPlus,
  Users,
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout.jsx';
import { getRegistrations, getStats, statusKey } from '../utils/adminApi.js';
import {
  formatLongDate,
  initials,
  timeAgo,
  useOnAdminChanged,
  whatsappLink,
  whatsappMessage,
} from '../utils/adminHelpers.js';
import './admin.css';

const PACKAGES = ['Kelas Membaca', 'Kelas Menulis', 'Kelas Berhitung', 'Paket Lengkap'];

// Penjelasan status, ditampilkan di Dashboard supaya jelas artinya
const STEPS = [
  {
    status: 'Baru',
    tone: 'amber',
    icon: UserPlus,
    label: 'Langkah 1',
    text: 'Orang tua baru mengisi formulir. Admin belum menghubungi.',
  },
  {
    status: 'Sudah dihubungi',
    tone: 'sky',
    icon: PhoneCall,
    label: 'Langkah 2',
    text: 'Admin sudah menghubungi orang tua lewat WhatsApp dan menunggu jawaban.',
  },
  {
    status: 'Sudah bayar',
    tone: 'green',
    icon: Banknote,
    label: 'Langkah 3',
    text: 'Orang tua datang dan membayar tunai di tempat kursus. Anak resmi belajar.',
  },
  {
    status: 'Batal',
    tone: 'red',
    icon: Ban,
    label: 'Kapan saja',
    text: 'Orang tua memutuskan tidak jadi mendaftar. Bisa dipilih di langkah mana pun.',
  },
];

export default function Admin() {
  return (
    <AdminLayout>
      <Dashboard />
    </AdminLayout>
  );
}

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const reqId = useRef(0);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    try {
      const [s, list] = await Promise.all([getStats(), getRegistrations()]);
      if (id !== reqId.current) return;
      setStats(s);
      setRows(list);
      setError('');
    } catch {
      if (id === reqId.current)
        setError('Data belum bisa dimuat. Periksa koneksi lalu coba lagi.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useOnAdminChanged(load);

  const value = (n) => (stats ? n : '–');

  const cards = [
    {
      label: 'Total pendaftar',
      hint: 'Semua pendaftaran yang masuk',
      icon: Users,
      tone: 'blue',
      count: stats?.total,
      to: '/admin/pendaftar',
    },
    {
      label: 'Pendaftar baru',
      hint: 'Belum dihubungi',
      icon: UserPlus,
      tone: 'amber',
      count: stats?.baru,
      to: '/admin/pendaftar?status=Baru',
    },
    {
      label: 'Sudah dihubungi',
      hint: 'Menunggu konfirmasi',
      icon: PhoneCall,
      tone: 'sky',
      count: stats?.sudahDihubungi,
      to: `/admin/pendaftar?status=${encodeURIComponent('Sudah dihubungi')}`,
    },
    {
      label: 'Sudah bayar',
      hint: 'Anak yang sudah resmi belajar',
      icon: Banknote,
      tone: 'green',
      count: stats?.sudahBayar,
      to: `/admin/pendaftar?status=${encodeURIComponent('Sudah bayar')}`,
    },
  ];

  const byPackage = useMemo(() => {
    const counts = new Map(PACKAGES.map((name) => [name, 0]));
    rows.forEach((item) => counts.set(item.paket, (counts.get(item.paket) || 0) + 1));
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [rows]);
  const maxCount = Math.max(1, ...byPackage.map((item) => item.count));

  const recent = rows.slice(0, 5);

  return (
    <>
      <header className="admin-pagehead">
        <div>
          <h1>Dashboard</h1>
          <p>{formatLongDate()}. Ringkasan pendaftaran kursus Cerdas Ceria.</p>
        </div>
      </header>

      {error && (
        <div className="admin-alert" role="alert">
          <TriangleAlert size={18} aria-hidden="true" />
          <span>{error}</span>
          <button type="button" onClick={load}>
            Coba lagi
          </button>
        </div>
      )}

      {/* Kartu angka: klik untuk melihat daftarnya */}
      <section className="admin-stats" aria-label="Ringkasan jumlah pendaftar">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className={`admin-stat tone-${card.tone}`}
            >
              <div className="admin-stat-top">
                <span className="admin-stat-icon">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <ArrowRight size={18} className="admin-stat-arrow" aria-hidden="true" />
              </div>
              <strong>{value(card.count)}</strong>
              <span className="admin-stat-label">{card.label}</span>
              <small>{card.hint}</small>
            </Link>
          );
        })}
      </section>

      <div className="admin-grid">
        {/* Pendaftar terbaru */}
        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Pendaftar terbaru</h2>
            <Link to="/admin/pendaftar" className="admin-link">
              Lihat semua <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="admin-empty admin-empty--compact">
              <span className="admin-empty-icon">
                <Inbox size={26} aria-hidden="true" />
              </span>
              <h3>Belum ada pendaftar</h3>
              <p>Pendaftaran dari formulir akan muncul di sini.</p>
            </div>
          ) : (
            <ul className="admin-list">
              {recent.map((item) => (
                <li key={item.id} className="admin-list-item">
                  <span className="admin-avatar">{initials(item.namaAnak)}</span>
                  <div className="admin-list-main">
                    <strong>{item.namaAnak}</strong>
                    <span>
                      {item.paket} · {item.jadwal}
                    </span>
                  </div>
                  <div className="admin-list-side">
                    <div className="admin-list-meta">
                      <span className={`admin-status status-${statusKey(item.status)}`}>
                        {item.status}
                      </span>
                      <small>{timeAgo(item.createdAt)}</small>
                    </div>
                    <a
                      className="admin-iconbtn admin-iconbtn--wa"
                      href={whatsappLink(item.whatsapp, whatsappMessage(item))}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Hubungi ${item.namaOrtu} lewat WhatsApp`}
                      title="Hubungi lewat WhatsApp"
                    >
                      <MessageCircle size={18} />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Per paket */}
        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Pendaftar per paket</h2>
          </div>
          <div className="admin-bars">
            {byPackage.map((item) => (
              <div key={item.name} className="admin-bar-row">
                <div className="admin-bar-label">
                  {item.name}
                  <span>{item.count}</span>
                </div>
                <div className="admin-bar-track">
                  <div
                    className="admin-bar-fill"
                    style={{ width: `${(item.count / maxCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
            {stats && stats.batal > 0 && (
              <p className="admin-note">{stats.batal} pendaftaran berstatus batal.</p>
            )}
          </div>
        </section>
      </div>

      {/* Cara kerja status */}
      <section className="admin-card">
        <div className="admin-card-head">
          <div>
            <h2>Cara kerja status</h2>
            <p className="admin-card-sub">
              Setiap pendaftar punya status. Ubah di halaman Pendaftar sesuai
              perkembangannya. Angka di kartu atas adalah jumlah pendaftar pada tiap
              status.
            </p>
          </div>
        </div>
        <ol className="admin-steps">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <li key={step.status} className={`admin-step tone-${step.tone}`}>
                <div className="admin-step-head">
                  <span className="admin-step-icon">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <span className="admin-step-label">{step.label}</span>
                </div>
                <h3>{step.status}</h3>
                <p>{step.text}</p>
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
