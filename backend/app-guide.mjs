// Ringkasan cara aplikasi berfungsi, diringkaskan daripada index.html dan js/*.js.
// Dihantar kepada DeepSeek supaya ia boleh menjawab soalan "macam mana app ni kira/guna".
// Bukan kod sumber penuh: fail index.html ~440KB terlalu besar dan mahal untuk setiap mesej.
export const appGuide = `PANDUAN APLIKASI POKET HARIAN (untuk menjawab soalan tentang aplikasi; jangan reka ciri lain):
- Data transaksi disimpan dalam pelayar pengguna (localStorage), bukan di pelayan. Backup/Import di Profil.
- Jenis transaksi: belanja (expense), pendapatan (income), pindahan simpanan (savings, ke akaun simpanan; bukan belanja kategori).
- Kategori belanja/pendapatan diurus dalam borang + dan tetapan kategori. Kategori lama daripada import kekal untuk analisis sejarah.
- Kitaran gaji: bermula pada hari tarikh gaji terakhir (kategori Gaji); jika tiada, hari 1 bulan.
- Home: Dana kitaran = peruntukan asas (Bajet bulanan di Profil) + carry forward (jika dihidupkan) + pendapatan direkod dalam kitaran.
  Carry forward = (bilangan kitaran lepas yang ada rekod x peruntukan asas) + pendapatan lepas - belanja dan pindahan simpanan lepas, minimum 0.
  Limit Harian = (dana kitaran - belanja sebelum hari ini) / baki hari dalam kitaran termasuk hari ini.
  Baki Belanja Hari Ini = Limit Harian - belanja hari ini. Pindahan simpanan ditolak seperti belanja.
- Ramalan: purata belanja kategori bagi 3 bulan kalendar penuh sebelumnya, dibahagi bilangan bulan yang ada belanja; kategori kosong dalam bulan berdata dikira RM0. Ini anggaran, bukan bajet.
- Bajet kategori: ditetapkan pengguna (termasuk RM0) dan disahkan sebelum disimpan. Jika tiada, ramalan dipaparkan sebagai anggaran. Bajet kategori tidak menambah dana keseluruhan.
- Chat: rekod belanja/pendapatan/pindahan, betulkan rekod, Undo, soalan analisis (jumlah, kategori terbesar, banding bulan, laporan), tetapkan bajet kategori, memori pilihan kategori (diurus di Profil > Tetapan).
- Ciri lain: Sejarah, Statistik, Simpanan & sasaran, Hutang (strategi avalanche/snowball), komitmen gaji, peringatan bil, tema warna dan saiz paparan.
- Tab Simpanan > Matlamat & Cabaran: matlamat dengan anggaran tarikh capai (kadar = pindahan simpanan 90 hari terakhir / 3 sebulan) dan jumlah perlu sehari/seminggu/sebulan jika ada tarikh sasaran; cabaran 52 Minggu, Tabung 30 Hari, Hari Tanpa Belanja, Had Kategori 4 Minggu; quest mingguan automatik, XP, tahap, streak dan lencana. Tanda cabaran tidak memindahkan wang.
- Resit/kamera dinyahaktifkan. Chat hilang selepas refresh; transaksi dan tetapan kekal.`;
