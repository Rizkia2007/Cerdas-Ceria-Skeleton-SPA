import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  LoaderCircle,
  TriangleAlert,
} from 'lucide-react';
import { isLoggedIn, login } from '../utils/auth.js';
import './adminLogin.css';

const highlights = [
  'Lihat pendaftar baru setiap hari',
  'Hubungi orang tua lewat WhatsApp',
  'Catat status pendaftaran dengan mudah',
];

export default function AdminLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsOn, setCapsOn] = useState(false);
  const [loading, setLoading] = useState(false);

  // Kalau sudah login, langsung ke dashboard
  if (isLoggedIn()) {
    return <Navigate to="/admin" replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Pesan hilang begitu user mulai memperbaiki
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    const username = form.username.trim();
    const errors = {};
    if (!username) errors.username = 'Username belum diisi.';
    if (!form.password) errors.password = 'Password belum diisi.';
    setFieldErrors(errors);

    if (errors.username || errors.password) {
      document
        .getElementById(errors.username ? 'login-username' : 'login-password')
        ?.focus();
      return;
    }

    setLoading(true);
    setError('');

    try {
      // await dipakai supaya nanti tinggal diganti ke API server (async)
      const ok = await login(username, form.password);
      if (ok) {
        navigate('/admin', { replace: true });
        return;
      }
      setError('Username atau password salah. Silakan coba lagi.');
    } catch {
      setError('Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.');
    }
    setLoading(false);
  };

  const updateCaps = (e) => {
    setCapsOn(Boolean(e.getModifierState && e.getModifierState('CapsLock')));
  };

  return (
    <div className="login-page">
      {/* Sisi kiri: hanya tampil di layar lebar */}
      <aside className="login-aside" aria-hidden="true">
        <div className="login-aside-top">
          <span className="login-aside-logo">
            <img src="/images/logo.png" alt="" width="556" height="448" />
          </span>
          <h2>Halo, Admin!</h2>
          <p>Kelola pendaftaran kursus calistung Cerdas Ceria dari satu tempat.</p>

          <ul>
            {highlights.map((item) => (
              <li key={item}>
                <Check size={16} strokeWidth={3} />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <img
          className="login-aside-art"
          src="/images/register/hero.png"
          alt=""
          width="292"
          height="257"
        />
      </aside>

      {/* Sisi kanan: form login */}
      <section className="login-panel">
        <form className="login-card" onSubmit={handleSubmit} noValidate>
          <img
            className="login-logo"
            src="/images/logo.png"
            alt="Cerdas Ceria"
            width="556"
            height="448"
          />

          <h1>Masuk Admin</h1>
          <p className="login-lead">
            Masuk untuk melihat dan mengelola data pendaftaran.
          </p>

          {error && (
            <p className="login-error" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              {error}
            </p>
          )}

          <div className="login-field">
            <label htmlFor="login-username">Username</label>
            <input
              id="login-username"
              type="text"
              name="username"
              value={form.username}
              onChange={handleChange}
              className={fieldErrors.username ? 'has-error' : undefined}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck="false"
              autoFocus
              placeholder="Masukkan username"
              aria-invalid={fieldErrors.username ? true : undefined}
              aria-describedby={fieldErrors.username ? 'login-username-msg' : undefined}
            />
            {fieldErrors.username && (
              <em className="login-field-error" id="login-username-msg">
                {fieldErrors.username}
              </em>
            )}
          </div>

          <div className="login-field">
            <label htmlFor="login-password">Password</label>
            <div className="login-password">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={form.password}
                onChange={handleChange}
                onKeyDown={updateCaps}
                onKeyUp={updateCaps}
                onBlur={() => setCapsOn(false)}
                className={fieldErrors.password ? 'has-error' : undefined}
                autoComplete="current-password"
                placeholder="Masukkan password"
                aria-invalid={fieldErrors.password ? true : undefined}
                aria-describedby={fieldErrors.password ? 'login-password-msg' : undefined}
              />
              <button
                type="button"
                className="login-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            {fieldErrors.password && (
              <em className="login-field-error" id="login-password-msg">
                {fieldErrors.password}
              </em>
            )}
            {capsOn && (
              <em className="login-caps">
                <TriangleAlert size={14} aria-hidden="true" />
                Caps Lock sedang aktif.
              </em>
            )}
          </div>

          <button type="submit" className="login-submit" disabled={loading}>
            {loading ? (
              <>
                <LoaderCircle size={18} className="login-spin" aria-hidden="true" />
                Memeriksa…
              </>
            ) : (
              'Masuk'
            )}
          </button>

          <Link to="/" className="login-back">
            ← Kembali ke Beranda
          </Link>
        </form>
      </section>
    </div>
  );
}