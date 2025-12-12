// API Base URL
const API_URL = 'http://localhost:3000';

// Current User
let currentUser = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    const userStr = localStorage.getItem('user');
    if (!userStr) {
        window.location.href = 'login.html';
        return;
    }

    currentUser = JSON.parse(userStr);
    document.getElementById('userGreeting').textContent = `Welcome, ${currentUser.username}`;

    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('trackerDate').value = today;
    document.getElementById('reportDate').value = today;

    // Initialize sections
    initNavigation();
    initScanSection();
    initTrackerSection();
    initNewsSection();
    initReportSection();

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', () => {
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    });
});

// ===== NAVIGATION =====
function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.content-section');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetSection = item.getAttribute('data-section');

            // Update active nav
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            // Show target section
            sections.forEach(section => section.classList.remove('active'));
            document.getElementById(`${targetSection}Section`).classList.add('active');

            // Load section data
            if (targetSection === 'tracker') {
                loadTrackerData();
            } else if (targetSection === 'news') {
                loadNews();
            }
        });
    });
}

// ===== SCAN NUTRISI SECTION =====
function initScanSection() {
    const searchBtn = document.getElementById('searchBtn');
    const foodSearch = document.getElementById('foodSearch');

    searchBtn.addEventListener('click', searchFood);
    foodSearch.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchFood();
    });

    // Load all foods initially
    loadAllFoods();
}

async function searchFood() {
    const foodName = document.getElementById('foodSearch').value.trim();
    const resultsDiv = document.getElementById('scanResults');

    if (!foodName) {
        resultsDiv.innerHTML = '<p style="color: #999;">Masukkan nama makanan untuk mencari</p>';
        return;
    }

    try {
        const response = await fetch(`${API_URL}/scan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ foodName })
        });

        const data = await response.json();

        if (data.success && data.data.length > 0) {
            displayFoods(data.data);
        } else {
            resultsDiv.innerHTML = '<p style="color: #999;">Makanan tidak ditemukan</p>';
        }
    } catch (error) {
        console.error('Error:', error);
        resultsDiv.innerHTML = '<p style="color: #ef4444;">Terjadi kesalahan saat mencari makanan</p>';
    }
}

async function loadAllFoods() {
    try {
        const response = await fetch(`${API_URL}/foods`);
        const data = await response.json();

        if (data.success) {
            displayFoods(data.data);
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

function displayFoods(foods) {
    const resultsDiv = document.getElementById('scanResults');
    
    resultsDiv.innerHTML = foods.map(food => `
        <div class="food-card">
            <h3>${food.name}</h3>
            <p style="color: #999; font-size: 0.9em; margin-bottom: 15px;">${food.serving_size}</p>
            <div class="nutrition-info">
                <div class="nutrition-item">
                    <span>Kalori</span>
                    <span>${food.calories} kcal</span>
                </div>
                <div class="nutrition-item">
                    <span>Protein</span>
                    <span>${food.protein} g</span>
                </div>
                <div class="nutrition-item">
                    <span>Lemak</span>
                    <span>${food.fat} g</span>
                </div>
                <div class="nutrition-item">
                    <span>Karbohidrat</span>
                    <span>${food.carbs} g</span>
                </div>
            </div>
        </div>
    `).join('');
}

// ===== DAILY TRACKER SECTION =====
function initTrackerSection() {
    const addTrackerBtn = document.getElementById('addTrackerBtn');
    const trackerDate = document.getElementById('trackerDate');
    const modal = document.getElementById('addTrackerModal');
    const closeBtn = modal.querySelector('.close');
    const addTrackerForm = document.getElementById('addTrackerForm');

    addTrackerBtn.addEventListener('click', () => {
        loadFoodsForTracker();
        modal.classList.add('active');
    });

    closeBtn.addEventListener('click', () => {
        modal.classList.remove('active');
    });

    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });

    addTrackerForm.addEventListener('submit', addToTracker);
    trackerDate.addEventListener('change', loadTrackerData);

    loadTrackerData();
}

async function loadFoodsForTracker() {
    try {
        const response = await fetch(`${API_URL}/foods`);
        const data = await response.json();

        if (data.success) {
            const select = document.getElementById('trackerFoodSelect');
            select.innerHTML = data.data.map(food => 
                `<option value="${food.id}">${food.name} (${food.calories} kcal)</option>`
            ).join('');
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

async function addToTracker(e) {
    e.preventDefault();

    const foodId = document.getElementById('trackerFoodSelect').value;
    const quantity = document.getElementById('trackerQuantity').value;
    const date = document.getElementById('trackerDate').value;

    try {
        const response = await fetch(`${API_URL}/tracker`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId: currentUser.id,
                foodId,
                date,
                quantity
            })
        });

        const data = await response.json();

        if (data.success) {
            document.getElementById('addTrackerModal').classList.remove('active');
            document.getElementById('addTrackerForm').reset();
            loadTrackerData();
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

async function loadTrackerData() {
    const date = document.getElementById('trackerDate').value;
    const trackerList = document.getElementById('trackerList');
    const summaryDiv = document.getElementById('trackerSummary');

    try {
        const response = await fetch(`${API_URL}/tracker/${currentUser.id}?date=${date}`);
        const data = await response.json();

        if (data.success) {
            const entries = data.data;

            // Calculate totals
            let totalCalories = 0;
            let totalProtein = 0;
            let totalFat = 0;
            let totalCarbs = 0;

            entries.forEach(entry => {
                totalCalories += entry.calories * entry.quantity;
                totalProtein += entry.protein * entry.quantity;
                totalFat += entry.fat * entry.quantity;
                totalCarbs += entry.carbs * entry.quantity;
            });

            // Display summary
            summaryDiv.innerHTML = `
                <h3 style="margin-bottom: 15px;">Total Nutrisi Hari Ini</h3>
                <div class="summary-grid">
                    <div class="summary-item">
                        <h4>Kalori</h4>
                        <p>${totalCalories.toFixed(0)} kcal</p>
                    </div>
                    <div class="summary-item">
                        <h4>Protein</h4>
                        <p>${totalProtein.toFixed(1)} g</p>
                    </div>
                    <div class="summary-item">
                        <h4>Lemak</h4>
                        <p>${totalFat.toFixed(1)} g</p>
                    </div>
                    <div class="summary-item">
                        <h4>Karbohidrat</h4>
                        <p>${totalCarbs.toFixed(1)} g</p>
                    </div>
                </div>
            `;

            // Display entries
            if (entries.length === 0) {
                trackerList.innerHTML = '<p style="color: #999;">Belum ada makanan yang dicatat hari ini</p>';
            } else {
                trackerList.innerHTML = entries.map(entry => `
                    <div class="tracker-item">
                        <div class="tracker-info">
                            <h4>${entry.name}</h4>
                            <p>Porsi: ${entry.quantity} x ${entry.serving_size} | 
                               ${(entry.calories * entry.quantity).toFixed(0)} kcal | 
                               P: ${(entry.protein * entry.quantity).toFixed(1)}g | 
                               F: ${(entry.fat * entry.quantity).toFixed(1)}g | 
                               C: ${(entry.carbs * entry.quantity).toFixed(1)}g</p>
                        </div>
                        <div class="tracker-actions">
                            <button class="btn btn-danger btn-small" onclick="deleteTrackerEntry(${entry.id})">Hapus</button>
                        </div>
                    </div>
                `).join('');
            }
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

async function deleteTrackerEntry(id) {
    if (!confirm('Hapus makanan ini dari tracker?')) return;

    try {
        const response = await fetch(`${API_URL}/tracker/${id}`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (data.success) {
            loadTrackerData();
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

// ===== NEWS SECTION =====
function initNewsSection() {
    const addNewsBtn = document.getElementById('addNewsBtn');
    const modal = document.getElementById('newsModal');
    const closeBtn = modal.querySelector('.close');
    const newsForm = document.getElementById('newsForm');

    addNewsBtn.addEventListener('click', () => {
        document.getElementById('newsModalTitle').textContent = 'Tambah Berita';
        document.getElementById('newsId').value = '';
        newsForm.reset();
        modal.classList.add('active');
    });

    closeBtn.addEventListener('click', () => {
        modal.classList.remove('active');
    });

    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });

    newsForm.addEventListener('submit', saveNews);
}

async function loadNews() {
    const newsList = document.getElementById('newsList');

    try {
        const response = await fetch(`${API_URL}/news`);
        const data = await response.json();

        if (data.success) {
            if (data.data.length === 0) {
                newsList.innerHTML = '<p style="color: #999;">Belum ada berita</p>';
            } else {
                newsList.innerHTML = data.data.map(news => `
                    <div class="news-item">
                        <h3>${news.title}</h3>
                        <p class="news-meta">${new Date(news.created_at).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                        })}</p>
                        <p>${news.content}</p>
                        <div class="news-actions">
                            <button class="btn btn-warning btn-small" onclick="editNews(${news.id})">Edit</button>
                            <button class="btn btn-danger btn-small" onclick="deleteNews(${news.id})">Hapus</button>
                        </div>
                    </div>
                `).join('');
            }
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

async function saveNews(e) {
    e.preventDefault();

    const newsId = document.getElementById('newsId').value;
    const title = document.getElementById('newsTitle').value;
    const content = document.getElementById('newsContent').value;

    const method = newsId ? 'PUT' : 'POST';
    const url = newsId ? `${API_URL}/news/${newsId}` : `${API_URL}/news`;

    try {
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, content })
        });

        const data = await response.json();

        if (data.success) {
            document.getElementById('newsModal').classList.remove('active');
            loadNews();
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

async function editNews(id) {
    try {
        const response = await fetch(`${API_URL}/news/${id}`);
        const data = await response.json();

        if (data.success) {
            document.getElementById('newsModalTitle').textContent = 'Edit Berita';
            document.getElementById('newsId').value = data.data.id;
            document.getElementById('newsTitle').value = data.data.title;
            document.getElementById('newsContent').value = data.data.content;
            document.getElementById('newsModal').classList.add('active');
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

async function deleteNews(id) {
    if (!confirm('Hapus berita ini?')) return;

    try {
        const response = await fetch(`${API_URL}/news/${id}`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (data.success) {
            loadNews();
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

// ===== REPORT SECTION =====
function initReportSection() {
    const generateReportBtn = document.getElementById('generateReportBtn');
    generateReportBtn.addEventListener('click', generateReport);
}

async function generateReport() {
    const period = document.getElementById('reportPeriod').value;
    const date = document.getElementById('reportDate').value;
    const resultsDiv = document.getElementById('reportResults');

    try {
        const response = await fetch(`${API_URL}/report/${currentUser.id}?period=${period}&startDate=${date}`);
        const data = await response.json();

        if (data.success) {
            const report = data.data;
            const periodText = {
                'daily': 'Harian',
                'weekly': 'Mingguan (7 Hari Terakhir)',
                'monthly': 'Bulanan'
            };

            resultsDiv.innerHTML = `
                <div class="report-header">
                    <h3>Laporan Nutrisi ${periodText[period]}</h3>
                    <p style="color: #666;">Tanggal: ${new Date(date).toLocaleDateString('id-ID')}</p>
                </div>
                <div class="report-stats">
                    <div class="stat-card">
                        <h4>Total Kalori</h4>
                        <p>${parseFloat(report.total_calories).toFixed(0)} kcal</p>
                    </div>
                    <div class="stat-card">
                        <h4>Total Protein</h4>
                        <p>${parseFloat(report.total_protein).toFixed(1)} g</p>
                    </div>
                    <div class="stat-card">
                        <h4>Total Lemak</h4>
                        <p>${parseFloat(report.total_fat).toFixed(1)} g</p>
                    </div>
                    <div class="stat-card">
                        <h4>Total Karbohidrat</h4>
                        <p>${parseFloat(report.total_carbs).toFixed(1)} g</p>
                    </div>
                    <div class="stat-card">
                        <h4>Hari Tercatat</h4>
                        <p>${report.days_tracked}</p>
                    </div>
                    <div class="stat-card">
                        <h4>Rata-rata Kalori/Hari</h4>
                        <p>${parseFloat(report.avg_calories_per_day).toFixed(0)} kcal</p>
                    </div>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error:', error);
        resultsDiv.innerHTML = '<p style="color: #ef4444;">Terjadi kesalahan saat generate report</p>';
    }
}

// ===== DOWNLOAD PDF =====
function initReportDownload() {
    const downloadBtn = document.getElementById('downloadPdfBtn');
    downloadBtn.addEventListener('click', downloadReportPDF);
}

async function downloadReportPDF() {
    const period = document.getElementById('reportPeriod').value;
    const date = document.getElementById('reportDate').value;

    const url = `${API_URL}/report/export/${currentUser.id}?period=${period}&startDate=${date}`;

    const response = await fetch(url);

    if (!response.ok) {
        alert("Gagal mengunduh report");
        return;
    }

    // Convert to Blob
    const blob = await response.blob();
    const pdfUrl = window.URL.createObjectURL(blob);

    // Create temp download
    const a = document.createElement("a");
    a.href = pdfUrl;
    a.download = `NutriScan_Report_${period}.pdf`;
    a.click();
    a.remove();
}

// initialize
document.addEventListener("DOMContentLoaded", () => {
    initReportSection();
    initReportDownload();
});

// ===== DOWNLOAD EXCEL =====
document.getElementById("downloadExcelBtn").addEventListener("click", () => {
    const period = reportPeriod.value;
    const date = reportDate.value;

    window.location.href = `${API_URL}/report/excel/${currentUser.id}?period=${period}&startDate=${date}`;
});

// ===== DOWNLOAD CSV =====
document.getElementById("downloadCsvBtn").addEventListener("click", () => {
    const period = reportPeriod.value;
    const date = reportDate.value;

    window.location.href = `${API_URL}/report/csv/${currentUser.id}?period=${period}&startDate=${date}`;
});

