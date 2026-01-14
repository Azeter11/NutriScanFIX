-- Database: nutriscan
CREATE DATABASE IF NOT EXISTS nutriscan;
USE nutriscan;

-- Tabel Users (Updated dengan kolom role)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'user') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel Foods (Data Nutrisi Makanan dengan gambar)
CREATE TABLE IF NOT EXISTS foods (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    calories DECIMAL(10,2) NOT NULL,
    protein DECIMAL(10,2) NOT NULL,
    fat DECIMAL(10,2) NOT NULL,
    carbs DECIMAL(10,2) NOT NULL,
    serving_size VARCHAR(50) DEFAULT '100g',
    image_url VARCHAR(500) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabel Daily Tracker
CREATE TABLE IF NOT EXISTS daily_tracker (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    food_id INT NOT NULL,
    date DATE NOT NULL,
    quantity DECIMAL(10,2) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (food_id) REFERENCES foods(id) ON DELETE CASCADE
);

-- Tabel News (Berita Kesehatan dengan gambar)
CREATE TABLE IF NOT EXISTS news (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    image_url VARCHAR(500) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert Default Users
-- Admin: username=admin, password=admin123
-- User: username=user1, password=user123
INSERT INTO users (username, password, role) VALUES 
('admin', '$2b$10$rQZ5YJZxKZ.5qH5YJZxKZ.5qH5YJZxKZ.5qH5YJZxKZ.5qH5YJZxK', 'admin'),
('user1', '$2b$10$rQZ5YJZxKZ.5qH5YJZxKZ.5qH5YJZxKZ.5qH5YJZxKZ.5qH5YJZxK', 'user');

-- Insert Sample Foods Data (20 makanan dengan data nutrisi lengkap dan gambar)
INSERT INTO foods (name, calories, protein, fat, carbs, serving_size, image_url) VALUES
('Nasi Putih', 130.00, 2.70, 0.30, 28.20, '100g', 'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?w=400'),
('Ayam Goreng', 246.00, 27.30, 13.20, 2.50, '100g', 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=400'),
('Telur Rebus', 155.00, 12.60, 10.60, 1.10, '100g', 'https://images.unsplash.com/photo-1582169296194-e4d644c48063?w=400'),
('Tempe Goreng', 193.00, 20.30, 10.80, 7.60, '100g', 'https://images.unsplash.com/photo-1626200419199-391ae4be7a41?w=400'),
('Tahu Goreng', 144.00, 15.80, 8.90, 2.80, '100g', 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400'),
('Sayur Bayam', 23.00, 2.90, 0.40, 3.60, '100g', 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=400'),
('Ikan Salmon', 208.00, 20.40, 13.40, 0.00, '100g', 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=400'),
('Daging Sapi', 250.00, 26.00, 15.00, 0.00, '100g', '/images/Beef.jpg'),
('Kentang Goreng', 312.00, 3.40, 15.00, 41.00, '100g', 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400'),
('Roti Tawar', 265.00, 9.00, 3.20, 49.00, '100g', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400'),
('Susu Sapi', 61.00, 3.20, 3.30, 4.80, '100ml', 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400'),
('Pisang', 89.00, 1.10, 0.30, 22.80, '100g', 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400'),
('Apel', 52.00, 0.30, 0.20, 13.80, '100g', 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=400'),
('Jeruk', 47.00, 0.90, 0.10, 11.80, '100g', 'https://images.unsplash.com/photo-1547514701-42782101795e?w=400'),
('Alpukat', 160.00, 2.00, 14.70, 8.50, '100g', 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=400'),
('Brokoli', 34.00, 2.80, 0.40, 6.60, '100g', 'https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?w=400'),
('Wortel', 41.00, 0.90, 0.20, 9.60, '100g', 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400'),
('Kacang Almond', 579.00, 21.20, 49.90, 21.60, '100g', 'https://images.unsplash.com/photo-1508747703725-719777637510?w=400'),
('Yogurt', 59.00, 3.50, 0.40, 4.70, '100g', 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400'),
('Oatmeal', 389.00, 16.90, 6.90, 66.30, '100g', 'https://images.unsplash.com/photo-1517673132405-a56a62b18caf?w=400');

-- Insert Sample News (Berita Kesehatan dengan gambar)
INSERT INTO news (title, content, image_url) VALUES
('5 Manfaat Sarapan Sehat untuk Tubuh', 'Sarapan adalah waktu makan paling penting dalam sehari. Dengan sarapan yang sehat dan bergizi, tubuh mendapatkan energi yang cukup untuk memulai aktivitas. Beberapa manfaat sarapan sehat antara lain: meningkatkan konsentrasi, menjaga berat badan ideal, meningkatkan metabolisme, memberikan nutrisi penting, dan meningkatkan mood sepanjang hari.', 'https://images.unsplash.com/photo-1533777857889-4be7c70b33f7?w=800'),
('Pentingnya Asupan Protein Harian', 'Protein merupakan nutrisi penting yang dibutuhkan tubuh untuk membangun dan memperbaiki jaringan. Asupan protein yang cukup membantu pembentukan otot, menjaga kesehatan kulit dan rambut, serta meningkatkan sistem kekebalan tubuh. Sumber protein yang baik meliputi daging, ikan, telur, kacang-kacangan, dan produk susu.', 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=800'),
('Tips Menjaga Hidrasi Tubuh', 'Air adalah komponen terpenting dalam tubuh manusia. Menjaga hidrasi yang baik sangat penting untuk kesehatan optimal. Minumlah minimal 8 gelas air per hari, konsumsi buah-buahan yang mengandung banyak air seperti semangka dan mentimun, serta hindari minuman berkafein berlebihan yang dapat menyebabkan dehidrasi.', 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=800'),
('Manfaat Sayuran Hijau untuk Kesehatan', 'Sayuran hijau seperti bayam, brokoli, dan kangkung kaya akan vitamin, mineral, dan antioksidan. Konsumsi sayuran hijau secara rutin dapat membantu menurunkan risiko penyakit jantung, menjaga kesehatan mata, meningkatkan sistem pencernaan, dan membantu menjaga berat badan ideal.', 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800'),
('Panduan Porsi Makan Sehat', 'Mengatur porsi makan yang tepat adalah kunci untuk menjaga kesehatan dan berat badan ideal. Gunakan metode piring sehat: setengah piring diisi sayuran dan buah, seperempat piring untuk protein, dan seperempat piring untuk karbohidrat kompleks. Jangan lupa untuk minum air putih yang cukup dan batasi konsumsi gula serta garam.', 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=800');