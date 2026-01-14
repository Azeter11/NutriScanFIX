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
    database: 'nutriscan11'
});

db.connect((err) => {
    if (err) {
        console.error('Error connecting to MySQL:', err);
        return;
    }
    console.log('Connected to MySQL database');
});

// ===== MIDDLEWARE: Check Admin Role =====
const isAdmin = (req, res, next) => {
    const { userId } = req.body;
    
    if (!userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized: User ID required' });
    }

    const query = 'SELECT role FROM users WHERE id = ?';
    db.query(query, [userId], (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (results.length === 0 || results[0].role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Forbidden: Admin access required' });
        }

        next();
    });
};

// ===== AUTHENTICATION ROUTES =====

// Login Route (Updated with role)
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
        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({ success: false, message: 'Password salah' });
        }

        res.json({ 
            success: true, 
            message: 'Login berhasil',
            user: { 
                id: user.id, 
                username: user.username,
                role: user.role 
            }
        });
    });
});

// Register Route (Updated with role)
app.post('/register', async (req, res) => {
    const { username, password, role } = req.body;

    if (!username || !password) {
        return res.status(400).json({ success: false, message: 'Username dan password harus diisi' });
    }

    // Default role is 'user' unless specified
    const userRole = role === 'admin' ? 'admin' : 'user';

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const query = 'INSERT INTO users (username, password, role) VALUES (?, ?, ?)';
        
        db.query(query, [username, hashedPassword, userRole], (err, result) => {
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

// ===== ADMIN ROUTES: MANAGE FOODS =====

// Create Food (Admin Only)
app.post('/admin/foods', (req, res) => {
    const { userId, name, calories, protein, fat, carbs, serving_size, image_url } = req.body;

    // Check admin role
    const roleQuery = 'SELECT role FROM users WHERE id = ?';
    db.query(roleQuery, [userId], (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (results.length === 0 || results[0].role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Forbidden: Admin access required' });
        }

        // Validate input
        if (!name || !calories || !protein || !fat || !carbs) {
            return res.status(400).json({ success: false, message: 'Data tidak lengkap' });
        }

        const query = 'INSERT INTO foods (name, calories, protein, fat, carbs, serving_size, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)';
        db.query(query, [name, calories, protein, fat, carbs, serving_size || '100g', image_url || null], (err, result) => {
            if (err) {
                return res.status(500).json({ success: false, message: 'Database error' });
            }
            res.json({ success: true, message: 'Makanan berhasil ditambahkan', id: result.insertId });
        });
    });
});

// Update Food (Admin Only)
app.put('/admin/foods/:id', (req, res) => {
    const { id } = req.params;
    const { userId, name, calories, protein, fat, carbs, serving_size, image_url } = req.body;

    // Check admin role
    const roleQuery = 'SELECT role FROM users WHERE id = ?';
    db.query(roleQuery, [userId], (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (results.length === 0 || results[0].role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Forbidden: Admin access required' });
        }

        let query = 'UPDATE foods SET ';
        const params = [];
        const updates = [];

        if (name) {
            updates.push('name = ?');
            params.push(name);
        }
        if (calories !== undefined) {
            updates.push('calories = ?');
            params.push(calories);
        }
        if (protein !== undefined) {
            updates.push('protein = ?');
            params.push(protein);
        }
        if (fat !== undefined) {
            updates.push('fat = ?');
            params.push(fat);
        }
        if (carbs !== undefined) {
            updates.push('carbs = ?');
            params.push(carbs);
        }
        if (serving_size) {
            updates.push('serving_size = ?');
            params.push(serving_size);
        }
        if (image_url !== undefined) {
            updates.push('image_url = ?');
            params.push(image_url || null);
        }

        if (updates.length === 0) {
            return res.status(400).json({ success: false, message: 'Tidak ada data yang diupdate' });
        }

        query += updates.join(', ') + ' WHERE id = ?';
        params.push(id);

        db.query(query, params, (err, result) => {
            if (err) {
                return res.status(500).json({ success: false, message: 'Database error' });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({ success: false, message: 'Makanan tidak ditemukan' });
            }

            res.json({ success: true, message: 'Makanan berhasil diupdate' });
        });
    });
});

// Delete Food (Admin Only)
app.delete('/admin/foods/:id', (req, res) => {
    const { id } = req.params;
    const { userId } = req.body;

    // Check admin role
    const roleQuery = 'SELECT role FROM users WHERE id = ?';
    db.query(roleQuery, [userId], (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (results.length === 0 || results[0].role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Forbidden: Admin access required' });
        }

        const query = 'DELETE FROM foods WHERE id = ?';
        db.query(query, [id], (err, result) => {
            if (err) {
                return res.status(500).json({ success: false, message: 'Database error' });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({ success: false, message: 'Makanan tidak ditemukan' });
            }

            res.json({ success: true, message: 'Makanan berhasil dihapus' });
        });
    });
});

// ===== DAILY TRACKER ROUTES (CRUD) =====

// Get All Tracker Entries for a User
app.get('/tracker/:userId', (req, res) => {
    const { userId } = req.params;
    const { date } = req.query;

    let query = `
        SELECT dt.*, f.name, f.calories, f.protein, f.fat, f.carbs, f.serving_size, f.image_url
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

// ===== ADMIN ROUTES: MANAGE NEWS =====

// Create News (Admin Only)
app.post('/admin/news', (req, res) => {
    const { userId, title, content, image_url } = req.body;

    // Check admin role
    const roleQuery = 'SELECT role FROM users WHERE id = ?';
    db.query(roleQuery, [userId], (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (results.length === 0 || results[0].role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Forbidden: Admin access required' });
        }

        if (!title || !content) {
            return res.status(400).json({ success: false, message: 'Judul dan konten harus diisi' });
        }

        const query = 'INSERT INTO news (title, content, image_url) VALUES (?, ?, ?)';
        db.query(query, [title, content, image_url || null], (err, result) => {
            if (err) {
                return res.status(500).json({ success: false, message: 'Database error' });
            }
            res.json({ success: true, message: 'Berita berhasil ditambahkan', id: result.insertId });
        });
    });
});

// Update News (Admin Only)
app.put('/admin/news/:id', (req, res) => {
    const { id } = req.params;
    const { userId, title, content, image_url } = req.body;

    // Check admin role
    const roleQuery = 'SELECT role FROM users WHERE id = ?';
    db.query(roleQuery, [userId], (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (results.length === 0 || results[0].role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Forbidden: Admin access required' });
        }

        if (!title && !content && image_url === undefined) {
            return res.status(400).json({ success: false, message: 'Tidak ada data yang diupdate' });
        }

        let query = 'UPDATE news SET ';
        const params = [];
        const updates = [];

        if (title) {
            updates.push('title = ?');
            params.push(title);
        }

        if (content) {
            updates.push('content = ?');
            params.push(content);
        }

        if (image_url !== undefined) {
            updates.push('image_url = ?');
            params.push(image_url || null);
        }

        query += updates.join(', ') + ' WHERE id = ?';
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
});

// Delete News (Admin Only)
app.delete('/admin/news/:id', (req, res) => {
    const { id } = req.params;
    const { userId } = req.body;

    // Check admin role
    const roleQuery = 'SELECT role FROM users WHERE id = ?';
    db.query(roleQuery, [userId], (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (results.length === 0 || results[0].role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Forbidden: Admin access required' });
        }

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
});

app.get('/users', (req, res) => {
    const query = "SELECT * FROM users"; // Sesuaikan nama tabel 'users' dengan di phpMyAdmin Anda
    db.query(query, (err, results) => {
        if (err) {
            return res.json({ success: false, message: err.message });
        }
        res.json({ success: true, data: results });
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

// ===== SERVER START =====
app.listen(PORT, () => {
    console.log(`NutriScan server running on http://localhost:${PORT}`);
});