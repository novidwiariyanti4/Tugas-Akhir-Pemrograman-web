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

// Menyalakan server
app.listen(PORT, () => {
    console.log(`Server aktif di http://localhost:${PORT}`);
});