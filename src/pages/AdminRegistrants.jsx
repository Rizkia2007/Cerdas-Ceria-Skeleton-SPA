import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Download,
  Eye,
  Inbox,
  MessageCircle,
  RotateCcw,
  Search,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout.jsx';
import {
  STATUS_OPTIONS,
  deleteRegistration,
  getRegistrations,
  getStats,
  statusKey,
  updateStatus,
} from '../utils/adminApi.js';
import {
  downloadCsv,
  formatDate,
  formatDay,
  formatPhone,
  formatTime,
  initials,
  notifyAdminChanged,
  timeAgo,
  useOnAdminChanged,
  whatsappLink,
  whatsappMessage,
} from '../utils/adminHelpers.js';
import './admin.css';

const PER_PAGE_OPTIONS = [10, 25, 50];

export default function AdminRegistrants() {
  return (
    <AdminLayout>
      <Registrants />
    </AdminLayout>
  );
}

/* Daftar nomor halaman: 1 … 4 5 6 … 12 */
function pageList(current, count) {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(count - 1, current + 1);
  if (start > 2) pages.push('gap-start');
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < count - 1) pages.push('gap-end');
  pages.push(count);
  return pages;
}

function Registrants() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawStatus = searchParams.get('status');
  const status = STATUS_OPTIONS.includes(rawStatus) ? rawStatus : 'Semua';

  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(PER_PAGE_OPTIONS[0]);
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [toast, setToast] = useState(null);
  const reqId = useRef(0);
  const toastTimer = useRef(null);

  const chipsRef = useRef(null);
  const [chipsEdge, setChipsEdge] = useState({ left: false, right: false });

  // Apakah deretan filter status masih bisa digeser ke kiri / kanan?
  const checkChips = useCallback(() => {
    const el = chipsRef.current;
    if (!el) return;
    setChipsEdge({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }, []);

  // Tunggu sebentar setelah mengetik sebelum mencari
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query), 250);
    return () => clearTimeout(timer);
  }, [query]);

  // Filter berubah -> kembali ke halaman 1
  useEffect(() => {
    setPage(1);
  }, [debounced, status, perPage]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  // Cek petunjuk geser saat ukuran layar berubah
  useEffect(() => {
    const el = chipsRef.current;
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(checkChips) : null;
    if (el && observer) observer.observe(el);
    window.addEventListener('resize', checkChips);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', checkChips);
    };
  }, [checkChips]);

  // Angka di filter berubah -> lebar berubah, cek lagi
  useEffect(() => {
    checkChips();
  }, [stats, checkChips]);

  // Filter aktif digeser ke tengah (mis. saat dibuka dari kartu Dashboard)
  useEffect(() => {
    const el = chipsRef.current;
    const active = el?.querySelector('.is-active');
    if (el && active) {
      el.scrollTo({
        left: active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2,
        behavior: 'smooth',
      });
    }
  }, [status]);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    try {
      const [list, s] = await Promise.all([
        getRegistrations({ search: debounced, status }),
        getStats(),
      ]);
      if (id !== reqId.current) return;
      setRows(list);
      setStats(s);
      setError('');
    } catch {
      if (id === reqId.current) {
        setError('Data belum bisa dimuat. Periksa koneksi lalu coba lagi.');
      }
    } finally {
      if (id === reqId.current) setLoaded(true);
    }
  }, [debounced, status]);

  useEffect(() => {
    load();
  }, [load]);
  useOnAdminChanged(load);

  const showToast = (text, tone = 'success') => {
    clearTimeout(toastTimer.current);
    setToast({ text, tone });
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  };

  const setStatusFilter = (value) => {
    setSearchParams(value === 'Semua' ? {} : { status: value }, { replace: true });
  };

  const resetFilters = () => {
    setQuery('');
    setDebounced('');
    setSearchParams({}, { replace: true });
  };

  const changeStatus = async (item, next) => {
    if (next === item.status) return;
    try {
      await updateStatus(item.id, next);
      setDetail((d) => (d && d.id === item.id ? { ...d, status: next } : d));
      notifyAdminChanged();
      showToast(`Status ${item.namaAnak} diubah menjadi "${next}".`);
    } catch {
      showToast('Status gagal diubah. Coba lagi.', 'error');
    }
  };

  const confirmDelete = async () => {
    const item = toDelete;
    try {
      await deleteRegistration(item.id);
      setToDelete(null);
      setDetail(null);
      notifyAdminChanged();
      showToast(`Pendaftaran ${item.namaAnak} dihapus.`);
    } catch {
      setToDelete(null);
      showToast('Pendaftaran gagal dihapus. Coba lagi.', 'error');
    }
  };

  /* ---- Pagination (di sisi tampilan) ---- */
  const pageCount = Math.max(1, Math.ceil(rows.length / perPage));
  const current = Math.min(page, pageCount);
  const startIndex = (current - 1) * perPage;
  const visible = rows.slice(startIndex, startIndex + perPage);
  const from = rows.length ? startIndex + 1 : 0;
  const to = Math.min(startIndex + perPage, rows.length);

  const chips = [
    { value: 'Semua', count: stats?.total },
    { value: 'Baru', count: stats?.baru },
    { value: 'Sudah dihubungi', count: stats?.sudahDihubungi },
    { value: 'Sudah bayar', count: stats?.sudahBayar },
    { value: 'Batal', count: stats?.batal },
  ];

  const hasFilter = status !== 'Semua' || debounced.trim() !== '';

  return (
    <>
      <header className="admin-pagehead">
        <div>
          <h1>Pendaftar</h1>
          <p>Kelola semua pendaftaran. Ubah status sesuai perkembangan tiap pendaftar.</p>
        </div>
        <button
          type="button"
          className="admin-btn admin-btn--primary"
          onClick={() => downloadCsv(rows)}
          disabled={rows.length === 0}
        >
          <Download size={16} aria-hidden="true" />
          Unduh CSV
        </button>
      </header>

      {/* Filter status: bisa digeser di layar sempit */}
      <div
        className={`admin-chips-wrap${chipsEdge.left ? ' has-left' : ''}${chipsEdge.right ? ' has-right' : ''}`}
      >
        <div
          className="admin-chips"
          ref={chipsRef}
          onScroll={checkChips}
          role="group"
          aria-label="Filter berdasarkan status"
        >
          {chips.map((chip) => (
            <button
              key={chip.value}
              type="button"
              className={`admin-chip${status === chip.value ? ' is-active' : ''}`}
              aria-pressed={status === chip.value}
              onClick={() => setStatusFilter(chip.value)}
            >
              {chip.value}
              <em>{chip.count ?? '–'}</em>
            </button>
          ))}
        </div>

        {chipsEdge.left && (
          <button
            type="button"
            className="admin-chips-arrow admin-chips-arrow--left"
            onClick={() => chipsRef.current?.scrollBy({ left: -180, behavior: 'smooth' })}
            aria-hidden="true"
            tabIndex={-1}
          >
            <ChevronLeft size={16} />
          </button>
        )}
        {chipsEdge.right && (
          <button
            type="button"
            className="admin-chips-arrow admin-chips-arrow--right"
            onClick={() => chipsRef.current?.scrollBy({ left: 180, behavior: 'smooth' })}
            aria-hidden="true"
            tabIndex={-1}
          >
            <ChevronRight size={16} />
          </button>
        )}
      </div>

      {/* Pencarian */}
      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={18} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama anak, orang tua, nomor WhatsApp, atau paket"
            aria-label="Cari pendaftar"
          />
          {query && (
            <button
              type="button"
              className="admin-iconbtn clear"
              onClick={() => setQuery('')}
              aria-label="Hapus pencarian"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="admin-alert" role="alert">
          <TriangleAlert size={18} aria-hidden="true" />
          <span>{error}</span>
          <button type="button" onClick={load}>
            Coba lagi
          </button>
        </div>
      )}

      {!loaded ? (
        <div className="admin-card admin-loading">Memuat data…</div>
      ) : rows.length === 0 ? (
        <div className="admin-card admin-empty">
          <span className="admin-empty-icon">
            <Inbox size={30} aria-hidden="true" />
          </span>
          {hasFilter ? (
            <>
              <h3>Tidak ada data yang cocok</h3>
              <p>Coba kata kunci lain atau tampilkan semua status.</p>
              <button
                type="button"
                className="admin-btn admin-btn--ghost"
                onClick={resetFilters}
              >
                <RotateCcw size={16} aria-hidden="true" />
                Reset filter
              </button>
            </>
          ) : (
            <>
              <h3>Belum ada pendaftar</h3>
              <p>Pendaftaran yang masuk lewat formulir akan muncul di sini.</p>
            </>
          )}
        </div>
      ) : (
        <>
          {/* Tabel (layar lebar) */}
          <div className="admin-card admin-tablewrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">No</th>
                  <th scope="col">Tanggal</th>
                  <th scope="col">Nama Anak</th>
                  <th scope="col">Usia</th>
                  <th scope="col">Orang Tua</th>
                  <th scope="col">WhatsApp</th>
                  <th scope="col">Paket</th>
                  <th scope="col">Jadwal</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="is-right">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((item, index) => (
                  <tr key={item.id}>
                    <td className="admin-muted">{startIndex + index + 1}</td>
                    <td>
                      {formatDay(item.createdAt)}
                      <span className="admin-cell-sub">{formatTime(item.createdAt)}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-namebtn"
                        onClick={() => setDetail(item)}
                      >
                        {item.namaAnak}
                      </button>
                    </td>
                    <td>{item.usia} tahun</td>
                    <td>{item.namaOrtu}</td>
                    <td className="admin-nowrap">{formatPhone(item.whatsapp)}</td>
                    <td>{item.paket}</td>
                    <td className="admin-nowrap">{item.jadwal}</td>
                    <td>
                      <StatusSelect item={item} onChange={changeStatus} />
                    </td>
                    <td className="is-right">
                      <RowActions
                        item={item}
                        onDetail={setDetail}
                        onDelete={setToDelete}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Kartu (iPad & HP) */}
          <ul className="admin-cards">
            {visible.map((item) => (
              <li key={item.id} className="admin-card admin-regcard">
                <div className="admin-regcard-top">
                  <span className="admin-avatar">{initials(item.namaAnak)}</span>
                  <div className="admin-regcard-title">
                    <strong>{item.namaAnak}</strong>
                    <span>{item.usia} tahun</span>
                  </div>
                  <small className="admin-regcard-time">{timeAgo(item.createdAt)}</small>
                </div>

                <dl className="admin-regcard-info">
                  <div>
                    <dt>Orang tua</dt>
                    <dd>{item.namaOrtu}</dd>
                  </div>
                  <div>
                    <dt>WhatsApp</dt>
                    <dd>{formatPhone(item.whatsapp)}</dd>
                  </div>
                  <div>
                    <dt>Paket</dt>
                    <dd>{item.paket}</dd>
                  </div>
                  <div>
                    <dt>Jadwal</dt>
                    <dd>{item.jadwal}</dd>
                  </div>
                </dl>

                <div className="admin-regcard-foot">
                  <StatusSelect item={item} onChange={changeStatus} />
                  <RowActions item={item} onDetail={setDetail} onDelete={setToDelete} />
                </div>
              </li>
            ))}
          </ul>

          {/* Pagination */}
          <div className="admin-pager">
            <p className="admin-pager-info">
              Menampilkan {from}–{to} dari {rows.length} pendaftar
            </p>

            <div className="admin-pager-right">
              <label className="admin-perpage">
                Tampilkan
                <select
                  value={perPage}
                  onChange={(e) => setPerPage(Number(e.target.value))}
                >
                  {PER_PAGE_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>

              <nav className="admin-pager-controls" aria-label="Halaman">
                <button
                  type="button"
                  className="admin-pagebtn"
                  onClick={() => setPage(current - 1)}
                  disabled={current === 1}
                  aria-label="Halaman sebelumnya"
                >
                  <ChevronLeft size={16} />
                </button>

                {pageList(current, pageCount).map((p) =>
                  typeof p === 'number' ? (
                    <button
                      key={p}
                      type="button"
                      className={`admin-pagebtn admin-pagebtn--num${p === current ? ' is-active' : ''}`}
                      onClick={() => setPage(p)}
                      aria-label={`Halaman ${p}`}
                      aria-current={p === current ? 'page' : undefined}
                    >
                      {p}
                    </button>
                  ) : (
                    <span key={p} className="admin-pager-gap">
                      …
                    </span>
                  ),
                )}

                <span className="admin-pager-compact">
                  {current} / {pageCount}
                </span>

                <button
                  type="button"
                  className="admin-pagebtn"
                  onClick={() => setPage(current + 1)}
                  disabled={current === pageCount}
                  aria-label="Halaman berikutnya"
                >
                  <ChevronRight size={16} />
                </button>
              </nav>
            </div>
          </div>
        </>
      )}

      {/* Dialog: hanya satu yang tampil pada satu waktu */}
      {toDelete ? (
        <Dialog
          key="delete"
          size="sm"
          title="Hapus pendaftaran?"
          onClose={() => setToDelete(null)}
          footer={
            <>
              <button
                type="button"
                className="admin-btn admin-btn--ghost"
                onClick={() => setToDelete(null)}
              >
                Batal
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--danger"
                onClick={confirmDelete}
              >
                <Trash2 size={16} aria-hidden="true" />
                Ya, hapus
              </button>
            </>
          }
        >
          <p className="admin-confirm-text">
            Pendaftaran <strong>{toDelete.namaAnak}</strong> (orang tua:{' '}
            {toDelete.namaOrtu}) akan dihapus permanen dan tidak bisa dikembalikan.
          </p>
        </Dialog>
      ) : detail ? (
        <Dialog
          key="detail"
          title="Detail pendaftaran"
          onClose={() => setDetail(null)}
          footer={
            <>
              <button
                type="button"
                className="admin-btn admin-btn--ghost admin-btn--danger-text"
                onClick={() => setToDelete(detail)}
              >
                <Trash2 size={16} aria-hidden="true" />
                Hapus
              </button>
              <a
                className="admin-btn admin-btn--wa"
                href={whatsappLink(detail.whatsapp, whatsappMessage(detail))}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={16} aria-hidden="true" />
                Hubungi lewat WhatsApp
              </a>
            </>
          }
        >
          <div className="admin-detail-top">
            <span className="admin-avatar">{initials(detail.namaAnak)}</span>
            <div>
              <h3>{detail.namaAnak}</h3>
              <small>Mendaftar {formatDate(detail.createdAt)}</small>
            </div>
          </div>

          <dl className="admin-detail-grid">
            <div>
              <dt>Usia</dt>
              <dd>{detail.usia} tahun</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <StatusSelect item={detail} onChange={changeStatus} />
              </dd>
            </div>
            <div>
              <dt>Paket</dt>
              <dd>{detail.paket}</dd>
            </div>
            <div>
              <dt>Jadwal</dt>
              <dd>{detail.jadwal}</dd>
            </div>
            <div>
              <dt>Orang tua</dt>
              <dd>{detail.namaOrtu}</dd>
            </div>
            <div>
              <dt>WhatsApp</dt>
              <dd>{formatPhone(detail.whatsapp)}</dd>
            </div>
            <div className="is-wide">
              <dt>Email</dt>
              <dd>{detail.email || '-'}</dd>
            </div>
            <div className="is-wide">
              <dt>Alamat</dt>
              <dd>{detail.alamat || '-'}</dd>
            </div>
            <div className="is-wide">
              <dt>Catatan</dt>
              <dd>{detail.catatan || '-'}</dd>
            </div>
          </dl>
        </Dialog>
      ) : null}

      {toast && (
        <div className={`admin-toast admin-toast--${toast.tone}`} role="status">
          {toast.tone === 'error' ? (
            <TriangleAlert size={18} aria-hidden="true" />
          ) : (
            <CircleCheck size={18} aria-hidden="true" />
          )}
          {toast.text}
        </div>
      )}
    </>
  );
}

/* Dropdown status berbentuk label berwarna */
function StatusSelect({ item, onChange }) {
  return (
    <div className={`status-pill status-${statusKey(item.status)}`}>
      <select
        value={item.status}
        onChange={(e) => onChange(item, e.target.value)}
        aria-label={`Status ${item.namaAnak}`}
      >
        {STATUS_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <ChevronDown size={14} aria-hidden="true" />
    </div>
  );
}

/* Tombol aksi di setiap pendaftar: WhatsApp, detail, hapus */
function RowActions({ item, onDetail, onDelete }) {
  return (
    <div className="admin-rowactions">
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
      <button
        type="button"
        className="admin-iconbtn"
        onClick={() => onDetail(item)}
        aria-label={`Lihat detail ${item.namaAnak}`}
        title="Lihat detail"
      >
        <Eye size={18} />
      </button>
      <button
        type="button"
        className="admin-iconbtn admin-iconbtn--danger"
        onClick={() => onDelete(item)}
        aria-label={`Hapus pendaftaran ${item.namaAnak}`}
        title="Hapus"
      >
        <Trash2 size={18} />
      </button>
    </div>
  );
}

/* Kotak dialog di tengah layar */
function Dialog({ title, size = 'md', onClose, children, footer }) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const cardRef = useRef(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cardRef.current?.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <div
      className="admin-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`admin-dialog admin-dialog--${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-dialog-title"
        tabIndex={-1}
        ref={cardRef}
      >
        <header className="admin-dialog-head">
          <h2 id="admin-dialog-title">{title}</h2>
          <button
            type="button"
            className="admin-iconbtn"
            onClick={onClose}
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </header>
        <div className="admin-dialog-body">{children}</div>
        {footer && <footer className="admin-dialog-foot">{footer}</footer>}
      </div>
    </div>
  );
}
