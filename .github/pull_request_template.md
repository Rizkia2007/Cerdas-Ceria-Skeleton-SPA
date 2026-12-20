## Ringkasan

<!-- Apa yang berubah dan kenapa? 2-4 kalimat. -->

## Tiket terkait

<!-- Contoh: Closes #12  (T09 Kontras tombol) -->

Closes #

## Jenis perubahan

- [ ] Fitur
- [ ] Perbaikan bug
- [ ] Refactor / bersih-bersih
- [ ] Dokumen / konfigurasi

## Langkah uji

<!-- Langkah yang bisa diikuti reviewer, lengkap dengan hasil yang diharapkan. -->

1.
2.
3.

## Tangkapan layar

<!-- Wajib untuk perubahan tampilan: desktop dan HP (375 px). -->

## Checklist penulis

- [ ] Satu PR satu tujuan, ukuran wajar (idealnya di bawah 300 baris berubah)
- [ ] `npm run lint`, `npm run format:check`, `npm test`, dan `npm run build` lulus
- [ ] Tampilan dicek di desktop dan lebar 375 px, tanpa gulir ke samping
- [ ] Tidak ada kunci rahasia, kata sandi, atau token di kode
- [ ] Kriteria penerimaan pada tiket sudah diuji satu per satu
- [ ] Pesan komit mengikuti pola `tipe(ruang): ringkasan (#tiket)`

## Checklist reviewer

- [ ] Kode mudah dibaca dan sesuai gaya proyek
- [ ] Langkah uji sudah dijalankan dan hasilnya sesuai
- [ ] Kriteria penerimaan pada tiket terpenuhi
- [ ] CI berstatus hijau
- [ ] Tidak ada kode sisa (console.log, kode yang dikomentari)
