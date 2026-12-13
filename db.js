const mysql = require('mysql2');

// Menghubungkan ke database MySQL XAMPP
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'db_agen_telur' // Nama database yang benar tanpa awalan "database: "
});

db.connect((err) => {
    if (err) {
        console.error('Koneksi ke database GAGAL: ', err.message);
        return;
    }
    console.log('Berhasil terhubung ke database MySQL: db_agen_telur');
});

module.exports = db;