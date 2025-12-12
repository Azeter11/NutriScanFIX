const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcrypt');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

// MySQL Connection
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '', // Sesuaikan dengan password MySQL Anda
    database: 'nutriscan1'
});

db.connect((err) => {
    if (err) {
        console.error('Error connecting to MySQL:', err);
        return;
    }
    console.log('Connected to MySQL database');
});

// ===== AUTHENTICATION ROUTES =====

// Login Route
app.post('/login', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ success: false, message: 'Username dan password harus diisi' });
    }

    const query = 'SELECT * FROM users WHERE username = ?';
    db.query(query, [username], async (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (results.length === 0) {
            return res.status(401).json({ success: false, message: 'Username tidak ditemukan' });
        }

        const user = results[0];

        // Perhatikan ini: user.password HARUS sama dengan nama kolom di database
        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({ success: false, message: 'Password salah' });
        }

        res.json({ 
            success: true, 
            message: 'Login berhasil',
            user: { id: user.id, username: user.username }
        });
    });
});


// Register Route (Optional - untuk menambah user baru)
app.post('/register', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ success: false, message: 'Username dan password harus diisi' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const query = 'INSERT INTO users (username, password) VALUES (?, ?)';
        
        db.query(query, [username, hashedPassword], (err, result) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.status(400).json({ success: false, message: 'Username sudah digunakan' });
                }
                return res.status(500).json({ success: false, message: 'Database error' });
            }

            res.json({ success: true, message: 'Registrasi berhasil' });
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ===== SCAN NUTRISI ROUTES =====

// Scan/Search Food by Name
app.post('/scan', (req, res) => {
    const { foodName } = req.body;

    if (!foodName) {
        return res.status(400).json({ success: false, message: 'Nama makanan harus diisi' });
    }

    const query = 'SELECT * FROM foods WHERE name LIKE ?';
    db.query(query, [`%${foodName}%`], (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (results.length === 0) {
            return res.json({ success: false, message: 'Makanan tidak ditemukan' });
        }

        res.json({ success: true, data: results });
    });
});

// Get All Foods
app.get('/foods', (req, res) => {
    const query = 'SELECT * FROM foods ORDER BY name';
    db.query(query, (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }
        res.json({ success: true, data: results });
    });
});

// ===== DAILY TRACKER ROUTES (CRUD) =====

// Get All Tracker Entries for a User
app.get('/tracker/:userId', (req, res) => {
    const { userId } = req.params;
    const { date } = req.query;

    let query = `
        SELECT dt.*, f.name, f.calories, f.protein, f.fat, f.carbs, f.serving_size
        FROM daily_tracker dt
        JOIN foods f ON dt.food_id = f.id
        WHERE dt.user_id = ?
    `;
    const params = [userId];

    if (date) {
        query += ' AND dt.date = ?';
        params.push(date);
    }

    query += ' ORDER BY dt.date DESC, dt.created_at DESC';

    db.query(query, params, (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }
        res.json({ success: true, data: results });
    });
});

// Add Food to Tracker
app.post('/tracker', (req, res) => {
    const { userId, foodId, date, quantity } = req.body;

    if (!userId || !foodId || !date) {
        return res.status(400).json({ success: false, message: 'Data tidak lengkap' });
    }

    const query = 'INSERT INTO daily_tracker (user_id, food_id, date, quantity) VALUES (?, ?, ?, ?)';
    db.query(query, [userId, foodId, date, quantity || 1], (err, result) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }
        res.json({ success: true, message: 'Makanan berhasil ditambahkan ke tracker', id: result.insertId });
    });
});

// Update Tracker Entry
app.put('/tracker/:id', (req, res) => {
    const { id } = req.params;
    const { quantity, date } = req.body;

    if (!quantity && !date) {
        return res.status(400).json({ success: false, message: 'Tidak ada data yang diupdate' });
    }

    let query = 'UPDATE daily_tracker SET ';
    const params = [];

    if (quantity) {
        query += 'quantity = ?';
        params.push(quantity);
    }

    if (date) {
        if (params.length > 0) query += ', ';
        query += 'date = ?';
        params.push(date);
    }

    query += ' WHERE id = ?';
    params.push(id);

    db.query(query, params, (err, result) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Data tidak ditemukan' });
        }

        res.json({ success: true, message: 'Data tracker berhasil diupdate' });
    });
});

// Delete Tracker Entry
app.delete('/tracker/:id', (req, res) => {
    const { id } = req.params;

    const query = 'DELETE FROM daily_tracker WHERE id = ?';
    db.query(query, [id], (err, result) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Data tidak ditemukan' });
        }

        res.json({ success: true, message: 'Data tracker berhasil dihapus' });
    });
});

// ===== NEWS ROUTES (CRUD) =====

// Get All News
app.get('/news', (req, res) => {
    const query = 'SELECT * FROM news ORDER BY created_at DESC';
    db.query(query, (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }
        res.json({ success: true, data: results });
    });
});

// Get Single News
app.get('/news/:id', (req, res) => {
    const { id } = req.params;
    const query = 'SELECT * FROM news WHERE id = ?';
    
    db.query(query, [id], (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (results.length === 0) {
            return res.status(404).json({ success: false, message: 'Berita tidak ditemukan' });
        }

        res.json({ success: true, data: results[0] });
    });
});

// Create News
app.post('/news', (req, res) => {
    const { title, content } = req.body;

    if (!title || !content) {
        return res.status(400).json({ success: false, message: 'Judul dan konten harus diisi' });
    }

    const query = 'INSERT INTO news (title, content) VALUES (?, ?)';
    db.query(query, [title, content], (err, result) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }
        res.json({ success: true, message: 'Berita berhasil ditambahkan', id: result.insertId });
    });
});

// Update News
app.put('/news/:id', (req, res) => {
    const { id } = req.params;
    const { title, content } = req.body;

    if (!title && !content) {
        return res.status(400).json({ success: false, message: 'Tidak ada data yang diupdate' });
    }

    let query = 'UPDATE news SET ';
    const params = [];

    if (title) {
        query += 'title = ?';
        params.push(title);
    }

    if (content) {
        if (params.length > 0) query += ', ';
        query += 'content = ?';
        params.push(content);
    }

    query += ' WHERE id = ?';
    params.push(id);

    db.query(query, params, (err, result) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Berita tidak ditemukan' });
        }

        res.json({ success: true, message: 'Berita berhasil diupdate' });
    });
});

// Delete News
app.delete('/news/:id', (req, res) => {
    const { id } = req.params;

    const query = 'DELETE FROM news WHERE id = ?';
    db.query(query, [id], (err, result) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Berita tidak ditemukan' });
        }

        res.json({ success: true, message: 'Berita berhasil dihapus' });
    });
});

// ===== REPORT ROUTES =====

// Get Nutrition Report (Daily, Weekly, Monthly)
app.get('/report/:userId', (req, res) => {
    const { userId } = req.params;
    const { period, startDate, endDate } = req.query;


    let dateCondition = '';
    const params = [userId];

    if (period === 'daily' && startDate) {
        dateCondition = 'AND dt.date = ?';
        params.push(startDate);
    } else if (period === 'weekly' && startDate) {
        dateCondition = 'AND dt.date >= DATE_SUB(?, INTERVAL 7 DAY) AND dt.date <= ?';
        params.push(startDate, startDate);
    } else if (period === 'monthly' && startDate) {
        dateCondition = 'AND YEAR(dt.date) = YEAR(?) AND MONTH(dt.date) = MONTH(?)';
        params.push(startDate, startDate);
    } else if (startDate && endDate) {
        dateCondition = 'AND dt.date BETWEEN ? AND ?';
        params.push(startDate, endDate);
    }

    const query = `
        SELECT 
            SUM(f.calories * dt.quantity) as total_calories,
            SUM(f.protein * dt.quantity) as total_protein,
            SUM(f.fat * dt.quantity) as total_fat,
            SUM(f.carbs * dt.quantity) as total_carbs,
            COUNT(DISTINCT dt.date) as days_tracked,
            COUNT(dt.id) as total_entries
        FROM daily_tracker dt
        JOIN foods f ON dt.food_id = f.id
        WHERE dt.user_id = ? ${dateCondition}
    `;

    db.query(query, params, (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        const report = results[0];
        res.json({ 
            success: true, 
            period: period || 'custom',
            data: {
                total_calories: parseFloat(report.total_calories || 0).toFixed(2),
                total_protein: parseFloat(report.total_protein || 0).toFixed(2),
                total_fat: parseFloat(report.total_fat || 0).toFixed(2),
                total_carbs: parseFloat(report.total_carbs || 0).toFixed(2),
                days_tracked: report.days_tracked || 0,
                total_entries: report.total_entries || 0,
                avg_calories_per_day: report.days_tracked > 0 ? 
                    parseFloat((report.total_calories || 0) / report.days_tracked).toFixed(2) : 0
            }
        });
    });
});

    const PDFDocument = require('pdfkit');
    const fs = require('fs');
    const { ChartJSNodeCanvas } = require('chartjs-node-canvas');


// ===== EXPORT REPORT TO PDF =====
app.get('/report/export/:userId', (req, res) => {
    const { userId } = req.params;
    const { period, startDate } = req.query;

    let dateCondition = '';
    const params = [userId];

    if (period === 'daily') {
        dateCondition = 'AND dt.date = ?';
        params.push(startDate);
    } else if (period === 'weekly') {
        dateCondition = 'AND dt.date >= DATE_SUB(?, INTERVAL 7 DAY)';
        params.push(startDate);
    } else if (period === 'monthly') {
        dateCondition = 'AND YEAR(dt.date) = YEAR(?) AND MONTH(dt.date) = MONTH(?)';
        params.push(startDate, startDate);
    }

    const queryDetail = `
        SELECT dt.date, (f.calories * dt.quantity) AS calories
        FROM daily_tracker dt
        JOIN foods f ON dt.food_id = f.id
        WHERE dt.user_id = ? ${dateCondition}
        ORDER BY dt.date ASC
    `;

    db.query(queryDetail, params, async (err, rows) => {
        if (err) return res.status(500).json({ success: false });

        const labels = rows.map(r => r.date);
        const calories = rows.map(r => r.calories);

        const width = 800; // ukuran chart
        const height = 400;
        const chartJSNodeCanvas = new ChartJSNodeCanvas({ width, height });

        const configuration = {
            type: "line",
            data: {
                labels,
                datasets: [{
                    label: "Kalori",
                    data: calories,
                    borderWidth: 2,
                    borderColor: "rgba(75,192,192,1)",
                    fill: false,
                }],
            },
            options: {
                scales: {
                    y: { beginAtZero: true }
                }
            }
        };

        const graphImage = await chartJSNodeCanvas.renderToBuffer(configuration);

        // ===== BUILD PDF =====
        const doc = new PDFDocument({ margin: 40 });
        const filename = "nutriscan_report.pdf";

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename=${filename}`);

        doc.pipe(res);

        doc.rect(0, 0, doc.page.width, 60).fill("#4CAF50");
        doc.fillColor("white").fontSize(24).text("NutriScan - Laporan Nutrisi", 40, 15);

        doc.moveDown(2);

        // Chart Image
        doc.image(graphImage, { fit: [500, 300], align: "center" });
        doc.moveDown();

        // Tabel Data
        doc.fillColor("black").fontSize(16).text("Detail Nutrisi", { underline: true });
        doc.moveDown(1);

        rows.forEach(r => {
            doc.fontSize(12).text(`${r.date} — ${r.calories} kcal`);
        });

        doc.end();
    });
});


const ExcelJS = require('exceljs');

// ===== EXPORT EXCEL REPORT =====
app.get('/report/excel/:userId', (req, res) => {
    const { userId } = req.params;
    const { period, startDate } = req.query;

    let dateCondition = '';
    const params = [userId];

    if (period === 'daily') {
        dateCondition = 'AND dt.date = ?';
        params.push(startDate);
    } else if (period === 'weekly') {
        dateCondition = 'AND dt.date >= DATE_SUB(?, INTERVAL 7 DAY)';
        params.push(startDate);
    } else if (period === 'monthly') {
        dateCondition = 'AND YEAR(dt.date) = YEAR(?) AND MONTH(dt.date) = MONTH(?)';
        params.push(startDate, startDate);
    }

    const query = `
        SELECT dt.date, f.name AS food_name, dt.quantity,
               (f.calories * dt.quantity) AS calories,
               (f.protein * dt.quantity) AS protein,
               (f.fat * dt.quantity) AS fat,
               (f.carbs * dt.quantity) AS carbs
        FROM daily_tracker dt
        JOIN foods f ON dt.food_id = f.id
        WHERE dt.user_id = ? ${dateCondition}
        ORDER BY dt.date ASC
    `;

    db.query(query, params, async (err, rows) => {
        if (err) return res.status(500).json({ success: false });

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("Report Nutrisi");

        worksheet.columns = [
            { header: "Tanggal", key: "date", width: 15 },
            { header: "Makanan", key: "food_name", width: 25 },
            { header: "Qty", key: "quantity", width: 10 },
            { header: "Kalori", key: "calories", width: 15 },
            { header: "Protein (g)", key: "protein", width: 15 },
            { header: "Lemak (g)", key: "fat", width: 15 },
            { header: "Karbohidrat (g)", key: "carbs", width: 18 },
        ];

        rows.forEach(r => worksheet.addRow(r));

        res.setHeader(
            "Content-Disposition",
            "attachment; filename=nutriscan_report.xlsx"
        );

        await workbook.xlsx.write(res);
        res.end();
    });
});

const { format } = require('@fast-csv/format');

// ===== EXPORT CSV =====
app.get('/report/csv/:userId', (req, res) => {
    const { userId } = req.params;
    const { period, startDate } = req.query;

    let dateCondition = '';
    const params = [userId];

    if (period === 'daily') {
        dateCondition = 'AND dt.date = ?';
        params.push(startDate);
    } else if (period === 'weekly') {
        dateCondition = 'AND dt.date >= DATE_SUB(?, INTERVAL 7 DAY)';
        params.push(startDate);
    } else if (period === 'monthly') {
        dateCondition = 'AND YEAR(dt.date) = YEAR(?) AND MONTH(dt.date) = MONTH(?)';
        params.push(startDate, startDate);
    }

    const query = `
        SELECT dt.date, f.name AS food_name, dt.quantity,
               (f.calories * dt.quantity) AS calories,
               (f.protein * dt.quantity) AS protein,
               (f.fat * dt.quantity) AS fat,
               (f.carbs * dt.quantity) AS carbs
        FROM daily_tracker dt
        JOIN foods f ON dt.food_id = f.id
        WHERE dt.user_id = ? ${dateCondition}
        ORDER BY dt.date ASC
    `;

    db.query(query, params, (err, rows) => {
        if (err) return res.status(500).json({ success: false });

        res.setHeader("Content-Disposition", "attachment; filename=nutriscan_report.csv");

        const csvStream = format({ headers: true });
        csvStream.pipe(res);

        rows.forEach(row => csvStream.write(row));
        csvStream.end();
    });
});



// ===== SERVER START =====
app.listen(PORT, () => {
    console.log(`NutriScan server running on http://localhost:${PORT}`);
});