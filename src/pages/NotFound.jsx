import { Link } from 'react-router-dom';
export default function NotFound() {
  return (
    <section className="not-found">
      <div className="not-found-art">
        404<span>?</span>
      </div>
      <div>
        <span className="eyebrow">Halaman tidak ditemukan</span>
        <h1>Ups, halaman ini belum tersedia.</h1>
        <p>Alamat yang kamu buka tidak cocok dengan route yang terdaftar.</p>
        <Link className="button button-primary" to="/">
          Kembali ke Beranda →
        </Link>
      </div>
    </section>
  );
}
