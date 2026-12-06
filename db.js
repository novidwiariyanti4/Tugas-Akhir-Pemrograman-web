const mysql = require('mysql2');

// Menghubungkan ke database MySQL XAMPP
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'db_langgeng_abadi' // Sesuai dengan nama database kamu di phpMyAdmin
});

db.connect((err) => {
    if (err) {
        console.error('Koneksi ke database GAGAL: ', err.message);
        return;
    }
    console.log('Berhasil terhubung ke database MySQL: db_langgeng_abadi');
});

module.exports = db;