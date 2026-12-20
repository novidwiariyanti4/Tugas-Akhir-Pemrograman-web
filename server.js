const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const path = require('path');
app.use(express.static(path.join(__dirname, 'public')));

// Rute uji coba server
app.get('/', (req, res) => {
    res.send('Selamat Datang di Agen Telur Langgeng Abadi');
});

// READ:Mengambil seluruh data produk dari tabel "produk"
app.get('/api/produk', (req, res) => {
    const sql = 'SELECT * FROM produk ORDER BY id DESC';

    // Menjalankan query SQL ke database MySQL lewat koneksi `db`
    db.query(sql, (err, results) => {

        // Jika ada error dari database (misalnya nama tabel salah atau MySQL mati)
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(results);
    });
});

// CREATE: Tambah produk baru
app.post('/api/produk', (req, res) => {

    // Mengambil data yang dikirim oleh frontend/client dari `req.body` (destructuring)
    const { nama_produk, satuan, harga_modal, harga_jual, stok } = req.body;

    // Query INSERT dengan tanda tanya (?) sebagai placeholder/parameter aman
    // Tanda tanya ini mencegah serangan SQL Injection sekaligus untuk merapikan nilai input
    const sql = `
        INSERT INTO produk (nama_produk, satuan, harga_modal, harga_jual, stok)
        VALUES (?, ?, ?, ?, ?)
    `;

    // `stok || 0` artinya jika `stok` tidak diisi/kosong, pakai nilai default 0
    db.query(sql, [nama_produk, satuan, harga_modal, harga_jual, stok || 0], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.status(201).json({ message: 'Produk berhasil ditambahkan', id: result.insertId });
    });
});

// Mengubah data produk dan stok berdasarkan ID tertentu
app.put('/api/produk/:id', (req, res) => {

    // Mengambil nilai `id` dari bagian URL `/api/produk/:id`
    const { id } = req.params;
    // Mengambil data terbaru yang ingin disimpan dari `req.body`
    const { nama_produk, satuan, harga_modal, harga_jual, stok } = req.body;
    // jangan lupa `WHERE id = ?` agar tidak semua produk ikut terubah
    const sql = `
        UPDATE produk
        SET nama_produk = ?, satuan = ?, harga_modal = ?, harga_jual = ?, stok = ?
        WHERE id = ?
    `;

    // Urutan nilai di array harus sama persis dengan urutan `?` dari atas ke bawah
    db.query(sql, [nama_produk, satuan, harga_modal, harga_jual, stok, id], (err) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Produk berhasil diperbarui' });
    });
});

// Menghapus data produk berdasarkan ID tertentu
app.delete('/api/produk/:id', (req, res) => {
    // Mengambil `id` produk yang ingin dihapus dari parameter URL
    const { id } = req.params;
    // Query DELETE untuk menghapus baris produk dengan `id` yang sesuai
    const sql = 'DELETE FROM produk WHERE id = ?';
    db.query(sql, [id], (err) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Produk berhasil dihapus' });
    });
});

// [READ] Mengambil seluruh riwayat transaksi dan menghitung rekap kas secara real-time
app.get('/api/transaksi', (req, res) => {

    // Urutkan dari transaksi terbaru berdasarkan tanggal dan id
    const sql = 'SELECT * FROM transaksi ORDER BY tanggal DESC, id DESC';

    db.query(sql, (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        // Menyiapkan akumulator untuk menghitung total pemasukan dan pengeluaran
        let totalPemasukan = 0;
        let totalPengeluaran = 0;

        rows.forEach((trx) => {
            const nominal = Number(trx.total_nominal) || 0;

            // Bandingkan jenis_transaksi secara case-insensitive agar aman
            if (String(trx.jenis_transaksi).toLowerCase() === 'pemasukan') {
                totalPemasukan += nominal;
            } else {
                totalPengeluaran += nominal;
            }
        });

        // Kirim daftar riwayat transaksi beserta ringkasan saldo kas
        res.json({
            data: rows,
            rekap: {
                pemasukan: totalPemasukan,
                pengeluaran: totalPengeluaran,
                saldo: totalPemasukan - totalPengeluaran
            }
        });
    });
});

// [CREATE] Menyimpan transaksi baru, memvalidasi input, dan memperbarui stok produk bila dipilih
app.post('/api/transaksi', (req, res) => {
    const {
        jenis_transaksi,
        kategori,
        total_nominal,
        keterangan,
        produk_id,
        qty
    } = req.body;

    // Menyesuaikan input ke format ENUM ('Pemasukan' / 'Pengeluaran') pada tabel transaksi
    const jenisLower = String(jenis_transaksi || '').toLowerCase();
    const jenisFix =
        jenisLower === 'pemasukan'
            ? 'Pemasukan'
            : jenisLower === 'pengeluaran'
            ? 'Pengeluaran'
            : null;

    const nominal = Number(total_nominal);
    const jumlahQty = Number(qty) || 0;

    // Validasi 1: pastikan jenis_transaksi valid
    if (!jenisFix) {
        return res.status(400).json({ error: 'Jenis transaksi harus Pemasukan atau Pengeluaran.' });
    }
    // Validasi 2: pastikan kategori tidak kosong
    if (!kategori || !String(kategori).trim()) {
        return res.status(400).json({ error: 'Kategori transaksi wajib diisi.' });
    }
    // Validasi 3: pastikan nominal berupa angka positif lebih dari 0
    if (!Number.isFinite(nominal) || nominal <= 0) {
        return res.status(400).json({ error: 'Total nominal harus lebih dari 0.' });
    }

    // Fungsi bantu untuk menyimpan baris baru ke tabel transaksi
    const simpanTransaksi = () => {
        // Kolom `tanggal` dibiarkan memakai default current_timestamp() dari database
        const sqlInsert = `
            INSERT INTO transaksi (jenis_transaksi, kategori, total_nominal, keterangan)
            VALUES (?, ?, ?, ?)
        `;

        db.query(
            sqlInsert,
            [jenisFix, String(kategori).trim(), nominal, keterangan || null],
            (err, result) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }
                res.status(201).json({
                    message: 'Transaksi berhasil dicatat',
                    id: result.insertId
                });
            }
        );
    };

    // Jika pengguna memilih produk dan mengisi qty > 0, sesuaikan stok di tabel produk terlebih dahulu
    if (produk_id && jumlahQty > 0) {
        db.query('SELECT stok FROM produk WHERE id = ?', [produk_id], (err, prodRows) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            if (!prodRows.length) {
                return res.status(404).json({ error: 'Produk tidak ditemukan.' });
            }

            const stokSekarang = Number(prodRows[0].stok) || 0;
            const katLower = String(kategori).toLowerCase();

            // Kategori "kulakan" menambah stok; selain itu (misal penjualan / telur pecah) mengurangi stok
            const adalahPenambahStok = katLower.includes('kulakan');
            const stokBaru = adalahPenambahStok
                ? stokSekarang + jumlahQty
                : stokSekarang - jumlahQty;

            // Cegah stok menjadi negatif saat mengurangi stok
            if (!adalahPenambahStok && stokBaru < 0) {
                return res.status(400).json({
                    error: `Stok tidak mencukupi (tersedia: ${stokSekarang}).`
                });
            }

            // Update stok produk, lalu lanjut simpan transaksi
            db.query('UPDATE produk SET stok = ? WHERE id = ?', [stokBaru, produk_id], (errUpdate) => {
                if (errUpdate) {
                    return res.status(500).json({ error: errUpdate.message });
                }
                simpanTransaksi();
            });
        });
    } else {
        // Transaksi non-stok (misalnya biaya bensin atau tray tanpa mengurangi/menambah stok produk)
        simpanTransaksi();
    }
});
// Menyalakan server
app.listen(PORT, () => {
    console.log(`Server aktif di http://localhost:${PORT}`);
});