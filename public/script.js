// API Base URL
const API_URL = 'http://localhost:3000';

// Current User
let currentUser = null;

// Store current report data for export
let currentReportData = null;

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
            <div class="food-image">
                <img src="${food.image_url || 'https://via.placeholder.com/400x300?text=No+Image'}" 
                     alt="${food.name}" 
                     onerror="this.src='https://via.placeholder.com/400x300?text=No+Image'">
            </div>
            <div class="food-content">
                <h3>${food.name}</h3>
                <p class="serving-size">${food.serving_size}</p>
                <div class="nutrition-info">
                    <div class="nutrition-item">
                        <span>Kalori</span>
                        <span>${food.calories}</span>
                    </div>
                    <div class="nutrition-item">
                        <span>Protein</span>
                        <span>${food.protein}g</span>
                    </div>
                    <div class="nutrition-item">
                        <span>Lemak</span>
                        <span>${food.fat}g</span>
                    </div>
                    <div class="nutrition-item">
                        <span>Karbo</span>
                        <span>${food.carbs}g</span>
                    </div>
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

            // Display entries with images
            if (entries.length === 0) {
                trackerList.innerHTML = '<p style="color: #999;">Belum ada makanan yang dicatat hari ini</p>';
            } else {
                trackerList.innerHTML = entries.map(entry => `
                    <div class="tracker-item">
                        ${entry.image_url ? `
                            <div class="tracker-image">
                                <img src="${entry.image_url}" alt="${entry.name}" onerror="this.style.display='none'">
                            </div>
                        ` : ''}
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
    loadNews();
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
                    <div class="news-item-user">
                        ${news.image_url ? `
                            <div class="news-image">
                                <img src="${news.image_url}" alt="${news.title}" onerror="this.style.display='none'">
                            </div>
                        ` : ''}
                        <div class="news-content">
                            <h3>${news.title}</h3>
                            <p class="news-meta">${new Date(news.created_at).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric'
                            })}</p>
                            <p class="news-text">${news.content}</p>
                        </div>
                    </div>
                `).join('');
            }
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

// ===== REPORT SECTION =====
function initReportSection() {
    const generateReportBtn = document.getElementById('generateReportBtn');
    const exportPdfBtn = document.getElementById('exportPdfBtn');
    const exportExcelBtn = document.getElementById('exportExcelBtn');
    const exportCsvBtn = document.getElementById('exportCsvBtn');

    generateReportBtn.addEventListener('click', generateReport);
    exportPdfBtn.addEventListener('click', exportToPDF);
    exportExcelBtn.addEventListener('click', exportToExcel);
    exportCsvBtn.addEventListener('click', exportToCSV);
}

async function generateReport() {
    const period = document.getElementById('reportPeriod').value;
    const date = document.getElementById('reportDate').value;
    const resultsDiv = document.getElementById('reportResults');
    const exportButtons = document.getElementById('exportButtons');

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

            // Store report data for export
            currentReportData = {
                period: periodText[period],
                date: date,
                data: report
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

            // Show export buttons
            exportButtons.style.display = 'flex';
        }
    } catch (error) {
        console.error('Error:', error);
        resultsDiv.innerHTML = '<p style="color: #ef4444;">Terjadi kesalahan saat generate report</p>';
        exportButtons.style.display = 'none';
    }
}

// ===== EXPORT FUNCTIONS =====

function exportToPDF() {
    if (!currentReportData) return;

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Title
    doc.setFontSize(20);
    doc.setTextColor(102, 126, 234);
    doc.text('NutriScan - Laporan Nutrisi', 105, 20, { align: 'center' });

    // Subtitle
    doc.setFontSize(12);
    doc.setTextColor(100, 100, 100);
    doc.text(`Periode: ${currentReportData.period}`, 105, 30, { align: 'center' });
    doc.text(`Tanggal: ${new Date(currentReportData.date).toLocaleDateString('id-ID')}`, 105, 37, { align: 'center' });
    doc.text(`User: ${currentUser.username}`, 105, 44, { align: 'center' });

    // Table data
    const tableData = [
        ['Total Kalori', `${parseFloat(currentReportData.data.total_calories).toFixed(0)} kcal`],
        ['Total Protein', `${parseFloat(currentReportData.data.total_protein).toFixed(1)} g`],
        ['Total Lemak', `${parseFloat(currentReportData.data.total_fat).toFixed(1)} g`],
        ['Total Karbohidrat', `${parseFloat(currentReportData.data.total_carbs).toFixed(1)} g`],
        ['Hari Tercatat', currentReportData.data.days_tracked],
        ['Rata-rata Kalori/Hari', `${parseFloat(currentReportData.data.avg_calories_per_day).toFixed(0)} kcal`]
    ];

    doc.autoTable({
        startY: 55,
        head: [['Metrik', 'Nilai']],
        body: tableData,
        theme: 'grid',
        headStyles: {
            fillColor: [102, 126, 234],
            textColor: 255,
            fontStyle: 'bold'
        },
        styles: {
            fontSize: 11,
            cellPadding: 5
        }
    });

    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    doc.setFontSize(9);
    doc.setTextColor(150);
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.text(`Generated on ${new Date().toLocaleDateString('id-ID')} - Page ${i} of ${pageCount}`, 105, 285, { align: 'center' });
    }

    // Save
    const filename = `NutriScan_Report_${currentReportData.period}_${currentReportData.date}.pdf`;
    doc.save(filename);
}

function exportToExcel() {
    if (!currentReportData) return;

    const wb = XLSX.utils.book_new();

    // Create worksheet data
    const wsData = [
        ['NutriScan - Laporan Nutrisi'],
        [],
        ['Periode', currentReportData.period],
        ['Tanggal', new Date(currentReportData.date).toLocaleDateString('id-ID')],
        ['User', currentUser.username],
        [],
        ['Metrik', 'Nilai'],
        ['Total Kalori', `${parseFloat(currentReportData.data.total_calories).toFixed(0)} kcal`],
        ['Total Protein', `${parseFloat(currentReportData.data.total_protein).toFixed(1)} g`],
        ['Total Lemak', `${parseFloat(currentReportData.data.total_fat).toFixed(1)} g`],
        ['Total Karbohidrat', `${parseFloat(currentReportData.data.total_carbs).toFixed(1)} g`],
        ['Hari Tercatat', currentReportData.data.days_tracked],
        ['Rata-rata Kalori/Hari', `${parseFloat(currentReportData.data.avg_calories_per_day).toFixed(0)} kcal`],
        [],
        [`Generated on ${new Date().toLocaleDateString('id-ID')}`]
    ];

    const ws = XLSX.utils.aoa_to_sheet(wsData);

    // Set column widths
    ws['!cols'] = [
        { wch: 25 },
        { wch: 20 }
    ];

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, 'Report Nutrisi');

    // Save file
    const filename = `NutriScan_Report_${currentReportData.period}_${currentReportData.date}.xlsx`;
    XLSX.writeFile(wb, filename);
}

function exportToCSV() {
    if (!currentReportData) return;

    // Create CSV content
    const csvContent = [
        ['NutriScan - Laporan Nutrisi'],
        [],
        ['Periode', currentReportData.period],
        ['Tanggal', new Date(currentReportData.date).toLocaleDateString('id-ID')],
        ['User', currentUser.username],
        [],
        ['Metrik', 'Nilai'],
        ['Total Kalori', `${parseFloat(currentReportData.data.total_calories).toFixed(0)} kcal`],
        ['Total Protein', `${parseFloat(currentReportData.data.total_protein).toFixed(1)} g`],
        ['Total Lemak', `${parseFloat(currentReportData.data.total_fat).toFixed(1)} g`],
        ['Total Karbohidrat', `${parseFloat(currentReportData.data.total_carbs).toFixed(1)} g`],
        ['Hari Tercatat', currentReportData.data.days_tracked],
        ['Rata-rata Kalori/Hari', `${parseFloat(currentReportData.data.avg_calories_per_day).toFixed(0)} kcal`],
        [],
        [`Generated on ${new Date().toLocaleDateString('id-ID')}`]
    ].map(row => row.join(',')).join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `NutriScan_Report_${currentReportData.period}_${currentReportData.date}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}