import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, useNavigate } from 'react-router-dom';
import { ExternalLink, LayoutDashboard, LogOut, Users } from 'lucide-react';
import { getStats, isLoggedIn, logout } from '../utils/adminApi.js';
import { useOnAdminChanged } from '../utils/adminHelpers.js';
import '../pages/admin.css';

// Kerangka semua halaman admin: sidebar (desktop) dan menu bawah (HP & iPad)
export default function AdminLayout({ children }) {
  // Belum login? arahkan ke halaman login
  if (!isLoggedIn()) {
    return <Navigate to="/admin/login" replace />;
  }
  return <Shell>{children}</Shell>;
}

const navClass = ({ isActive }) => `admin-nav-link${isActive ? ' is-active' : ''}`;
const bottomClass = ({ isActive }) => (isActive ? 'is-active' : '');

function Shell({ children }) {
  const navigate = useNavigate();
  const [newCount, setNewCount] = useState(0);

  // Angka pendaftar "Baru" untuk badge di menu
  const refreshBadge = useCallback(async () => {
    try {
      const stats = await getStats();
      setNewCount(stats.baru);
    } catch {
      // badge tidak kritis; abaikan kalau gagal
    }
  }, []);

  useEffect(() => {
    refreshBadge();
  }, [refreshBadge]);
  useOnAdminChanged(refreshBadge);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const badge =
    newCount > 0 ? (
      <span className="admin-badge" aria-label={`${newCount} pendaftar baru`}>
        {newCount > 99 ? '99+' : newCount}
      </span>
    ) : null;

  return (
    <div className="admin-shell">
      {/* ---------- Sidebar (desktop) ---------- */}
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-brand">
          <img src="/images/logo.png" alt="" width="556" height="448" />
          <span>
            <strong>Cerdas Ceria</strong>
            <small>Pengelola pendaftaran</small>
          </span>
        </Link>

        <p className="admin-nav-label">Menu</p>
        <nav className="admin-nav" aria-label="Menu utama">
          <NavLink to="/admin" end className={navClass}>
            <LayoutDashboard aria-hidden="true" />
            Dashboard
          </NavLink>
          <NavLink to="/admin/pendaftar" className={navClass}>
            <Users aria-hidden="true" />
            Pendaftar
            {badge}
          </NavLink>
        </nav>

        <div className="admin-sidebar-foot">
          <Link to="/" className="admin-nav-link">
            <ExternalLink aria-hidden="true" />
            Lihat website
          </Link>
          <button
            type="button"
            className="admin-nav-link admin-nav-link--danger"
            onClick={handleLogout}
          >
            <LogOut aria-hidden="true" />
            Keluar
          </button>
        </div>
      </aside>

      <div className="admin-body">
        {/* ---------- Bar atas (HP & iPad) ---------- */}
        <header className="admin-topbar">
          <Link to="/admin" className="admin-brand admin-brand--compact">
            <img src="/images/logo.png" alt="" width="556" height="448" />
            <strong>Cerdas Ceria</strong>
          </Link>
          <button
            type="button"
            className="admin-iconbtn"
            onClick={handleLogout}
            aria-label="Keluar"
          >
            <LogOut size={20} />
          </button>
        </header>

        <div className="admin-main">
          <div className="admin-container">{children}</div>
        </div>
      </div>

      {/* ---------- Menu bawah (HP & iPad) ---------- */}
      <nav className="admin-bottomnav" aria-label="Menu utama">
        <NavLink to="/admin" end className={bottomClass}>
          <LayoutDashboard size={22} aria-hidden="true" />
          Dashboard
        </NavLink>
        <NavLink to="/admin/pendaftar" className={bottomClass}>
          <Users size={22} aria-hidden="true" />
          Pendaftar
          {badge}
        </NavLink>
        <Link to="/">
          <ExternalLink size={22} aria-hidden="true" />
          Website
        </Link>
      </nav>
    </div>
  );
}
