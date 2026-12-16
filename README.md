# EnzioKids Admin Web

Versi website **EnzioKids Admin** yang dideploy otomatis ke **GitHub Pages** melalui GitHub Actions.

## Fitur Utama Web
- **Login Gate (ID & Password terenkripsi SHA-256)** sebelum masuk ke dashboard.
- **Kategorisasi Produk Otomatis via Kata Kunci** + tampilan nama produk ringkas & penuh yang mudah diklik, dibaca, di-highlight, dan disalin (tidak terpotong kepanjangan).
- **GitHub Cloud Auto-Sync** ke repository Private (`ravelinalaika777-code/enziokids-admin`, path `data/enziokids_db.json`) agar data transaksi, HPP, iklan, dan aturan kategori tersimpan aman serta sinkron lintas perangkat.
- **Auto-Deploy Otomatis:** Setiap push ke branch `main` otomatis membangun ulang dan memperbarui website di GitHub Pages.
