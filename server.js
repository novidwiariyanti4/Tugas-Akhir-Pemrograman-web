const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Rute uji coba server
app.get('/', (req, res) => {
    res.send('Selamat Datang di Agen Telur Langgeng Abadi');
});

// Menyalakan server
app.listen(PORT, () => {
    console.log(`Server aktif di http://localhost:${PORT}`);
});