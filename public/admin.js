// Check if user is logged in and is admin
const user = JSON.parse(localStorage.getItem('user'));

if (!user || user.role !== 'admin') {
    alert('Akses ditolak! Anda harus login sebagai admin.');
    window.location.href = 'login.html';
}

// Display admin username
document.getElementById('adminUsername').textContent = `Admin: ${user.username}`;

// ===== NAVIGATION =====
const navItems = document.querySelectorAll('.nav-item');
const sections = document.querySelectorAll('.content-section');

navItems.forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        
        // Remove active class from all
        navItems.forEach(nav => nav.classList.remove('active'));
        sections.forEach(section => section.classList.remove('active'));
        
        // Add active class to clicked
        item.classList.add('active');
        const sectionId = item.getAttribute('data-section');
        document.getElementById(sectionId).classList.add('active');
        
        // Load data for the section
        if (sectionId === 'foods') {
            loadFoods();
        } else if (sectionId === 'news') {
            loadNews();
        } else if (sectionId === 'stats') {
            loadStats();
        }
    });
});

// ===== LOGOUT =====
document.getElementById('logoutBtn').addEventListener('click', () => {
    if (confirm('Apakah Anda yakin ingin logout?')) {
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    }
});

// ===== FOODS MANAGEMENT =====

let allFoods = [];

async function loadFoods() {
    try {
        const response = await fetch('http://localhost:3000/foods');
        const data = await response.json();
        
        if (data.success) {
            allFoods = data.data;
            displayFoods(allFoods);
        }
    } catch (error) {
        console.error('Error loading foods:', error);
        alert('Gagal memuat data makanan');
    }
}

function displayFoods(foods) {
    const grid = document.getElementById('foodsGrid');
    
    if (foods.length === 0) {
        grid.innerHTML = '<p style="text-align: center; color: var(--gray-500); grid-column: 1/-1;">Tidak ada data makanan</p>';
        return;
    }
    
    grid.innerHTML = foods.map(food => `
        <div class="food-card-admin">
            <div class="food-image">
                <img src="${food.image_url || 'https://via.placeholder.com/400x300?text=No+Image'}" alt="${food.name}" onerror="this.src='https://via.placeholder.com/400x300?text=No+Image'">
            </div>
            <div class="food-content">
                <h3>${food.name}</h3>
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
                <p class="serving-size">Porsi: ${food.serving_size}</p>
                <div class="food-actions">
                    <button class="btn btn-small btn-warning" onclick="editFood(${food.id})">Edit</button>
                    <button class="btn btn-small btn-danger" onclick="deleteFood(${food.id})">Hapus</button>
                </div>
            </div>
        </div>
    `).join('');
}

// Search foods
document.getElementById('searchFood').addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    const filtered = allFoods.filter(food => 
        food.name.toLowerCase().includes(searchTerm)
    );
    displayFoods(filtered);
});

// Modal controls
const foodModal = document.getElementById('foodModal');
const addFoodBtn = document.getElementById('addFoodBtn');
const closeFoodModal = document.getElementById('closeFoodModal');
const foodForm = document.getElementById('foodForm');
const foodImageUrl = document.getElementById('foodImageUrl');
const foodImagePreview = document.getElementById('foodImagePreview');
const foodPreviewImg = document.getElementById('foodPreviewImg');

// Image preview for food
foodImageUrl.addEventListener('input', (e) => {
    const url = e.target.value;
    if (url) {
        foodPreviewImg.src = url;
        foodImagePreview.style.display = 'block';
        foodPreviewImg.onerror = () => {
            foodImagePreview.style.display = 'none';
        };
    } else {
        foodImagePreview.style.display = 'none';
    }
});

addFoodBtn.addEventListener('click', () => {
    document.getElementById('foodModalTitle').textContent = 'Tambah Makanan Baru';
    foodForm.reset();
    document.getElementById('foodId').value = '';
    foodImagePreview.style.display = 'none';
    foodModal.classList.add('active');
});

closeFoodModal.addEventListener('click', () => {
    foodModal.classList.remove('active');
});

window.addEventListener('click', (e) => {
    if (e.target === foodModal) {
        foodModal.classList.remove('active');
    }
    if (e.target === newsModal) {
        newsModal.classList.remove('active');
    }
});

// Submit food form
foodForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const foodId = document.getElementById('foodId').value;
    const foodData = {
        userId: user.id,
        name: document.getElementById('foodName').value,
        calories: parseFloat(document.getElementById('foodCalories').value),
        protein: parseFloat(document.getElementById('foodProtein').value),
        fat: parseFloat(document.getElementById('foodFat').value),
        carbs: parseFloat(document.getElementById('foodCarbs').value),
        serving_size: document.getElementById('foodServing').value || '100g',
        image_url: document.getElementById('foodImageUrl').value || null
    };
    
    try {
        let response;
        if (foodId) {
            // Update
            response = await fetch(`http://localhost:3000/admin/foods/${foodId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(foodData)
            });
        } else {
            // Create
            response = await fetch('http://localhost:3000/admin/foods', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(foodData)
            });
        }
        
        const data = await response.json();
        
        if (data.success) {
            alert(data.message);
            foodModal.classList.remove('active');
            loadFoods();
        } else {
            alert(data.message);
        }
    } catch (error) {
        console.error('Error saving food:', error);
        alert('Gagal menyimpan data makanan');
    }
});

// Edit food
window.editFood = async (id) => {
    const food = allFoods.find(f => f.id === id);
    if (!food) return;
    
    document.getElementById('foodModalTitle').textContent = 'Edit Makanan';
    document.getElementById('foodId').value = food.id;
    document.getElementById('foodName').value = food.name;
    document.getElementById('foodCalories').value = food.calories;
    document.getElementById('foodProtein').value = food.protein;
    document.getElementById('foodFat').value = food.fat;
    document.getElementById('foodCarbs').value = food.carbs;
    document.getElementById('foodServing').value = food.serving_size;
    document.getElementById('foodImageUrl').value = food.image_url || '';
    
    if (food.image_url) {
        foodPreviewImg.src = food.image_url;
        foodImagePreview.style.display = 'block';
    } else {
        foodImagePreview.style.display = 'none';
    }
    
    foodModal.classList.add('active');
};

// Delete food
window.deleteFood = async (id) => {
    if (!confirm('Apakah Anda yakin ingin menghapus makanan ini?')) return;
    
    try {
        const response = await fetch(`http://localhost:3000/admin/foods/${id}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: user.id })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert(data.message);
            loadFoods();
        } else {
            alert(data.message);
        }
    } catch (error) {
        console.error('Error deleting food:', error);
        alert('Gagal menghapus makanan');
    }
};

// ===== NEWS MANAGEMENT =====

let allNews = [];

async function loadNews() {
    try {
        const response = await fetch('http://localhost:3000/news');
        const data = await response.json();
        
        if (data.success) {
            allNews = data.data;
            displayNews(allNews);
        }
    } catch (error) {
        console.error('Error loading news:', error);
        alert('Gagal memuat berita');
    }
}

function displayNews(newsItems) {
    const newsList = document.getElementById('newsList');
    
    if (newsItems.length === 0) {
        newsList.innerHTML = '<p style="text-align: center; color: var(--gray-500);">Tidak ada berita</p>';
        return;
    }
    
    newsList.innerHTML = newsItems.map(news => `
        <div class="news-item-admin">
            ${news.image_url ? `
                <div class="news-image">
                    <img src="${news.image_url}" alt="${news.title}" onerror="this.style.display='none'">
                </div>
            ` : ''}
            <div class="news-content">
                <h3>${news.title}</h3>
                <p class="news-meta">Dibuat: ${new Date(news.created_at).toLocaleDateString('id-ID')}</p>
                <p class="news-excerpt">${news.content.substring(0, 200)}${news.content.length > 200 ? '...' : ''}</p>
                <div class="news-actions">
                    <button class="btn btn-small btn-warning" onclick="editNews(${news.id})">Edit</button>
                    <button class="btn btn-small btn-danger" onclick="deleteNews(${news.id})">Hapus</button>
                </div>
            </div>
        </div>
    `).join('');
}

// Modal controls for news
const newsModal = document.getElementById('newsModal');
const addNewsBtn = document.getElementById('addNewsBtn');
const closeNewsModal = document.getElementById('closeNewsModal');
const newsForm = document.getElementById('newsForm');
const newsImageUrl = document.getElementById('newsImageUrl');
const newsImagePreview = document.getElementById('newsImagePreview');
const newsPreviewImg = document.getElementById('newsPreviewImg');

// Image preview for news
newsImageUrl.addEventListener('input', (e) => {
    const url = e.target.value;
    if (url) {
        newsPreviewImg.src = url;
        newsImagePreview.style.display = 'block';
        newsPreviewImg.onerror = () => {
            newsImagePreview.style.display = 'none';
        };
    } else {
        newsImagePreview.style.display = 'none';
    }
});

addNewsBtn.addEventListener('click', () => {
    document.getElementById('newsModalTitle').textContent = 'Tambah Berita Baru';
    newsForm.reset();
    document.getElementById('newsId').value = '';
    newsImagePreview.style.display = 'none';
    newsModal.classList.add('active');
});

closeNewsModal.addEventListener('click', () => {
    newsModal.classList.remove('active');
});

// Submit news form
newsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const newsId = document.getElementById('newsId').value;
    const newsData = {
        userId: user.id,
        title: document.getElementById('newsTitle').value,
        content: document.getElementById('newsContent').value,
        image_url: document.getElementById('newsImageUrl').value || null
    };
    
    try {
        let response;
        if (newsId) {
            // Update
            response = await fetch(`http://localhost:3000/admin/news/${newsId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newsData)
            });
        } else {
            // Create
            response = await fetch('http://localhost:3000/admin/news', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newsData)
            });
        }
        
        const data = await response.json();
        
        if (data.success) {
            alert(data.message);
            newsModal.classList.remove('active');
            loadNews();
        } else {
            alert(data.message);
        }
    } catch (error) {
        console.error('Error saving news:', error);
        alert('Gagal menyimpan berita');
    }
});

// Edit news
window.editNews = async (id) => {
    const news = allNews.find(n => n.id === id);
    if (!news) return;
    
    document.getElementById('newsModalTitle').textContent = 'Edit Berita';
    document.getElementById('newsId').value = news.id;
    document.getElementById('newsTitle').value = news.title;
    document.getElementById('newsContent').value = news.content;
    document.getElementById('newsImageUrl').value = news.image_url || '';
    
    if (news.image_url) {
        newsPreviewImg.src = news.image_url;
        newsImagePreview.style.display = 'block';
    } else {
        newsImagePreview.style.display = 'none';
    }
    
    newsModal.classList.add('active');
};

// Delete news
window.deleteNews = async (id) => {
    if (!confirm('Apakah Anda yakin ingin menghapus berita ini?')) return;
    
    try {
        const response = await fetch(`http://localhost:3000/admin/news/${id}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: user.id })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert(data.message);
            loadNews();
        } else {
            alert(data.message);
        }
    } catch (error) {
        console.error('Error deleting news:', error);
        alert('Gagal menghapus berita');
    }
};

// ===== STATISTICS =====

async function loadStats() {
    try {
        // 1. Load foods count
        const foodsResponse = await fetch('http://localhost:3000/foods');
        const foodsData = await foodsResponse.json();
        if (foodsData.success) {
            document.getElementById('totalFoods').textContent = foodsData.data.length;
        }
        
        // 2. Load news count
        const newsResponse = await fetch('http://localhost:3000/news');
        const newsData = await newsResponse.json();
        if (newsData.success) {
            document.getElementById('totalNews').textContent = newsData.data.length;
        }

        // 3. TAMBAHKAN INI: Load users count
        const usersResponse = await fetch('http://localhost:3000/users'); // Pastikan endpoint ini ada di server.js
        const usersData = await usersResponse.json();
        if (usersData.success) {
            // Pastikan di admin.html, elemen angka user memiliki id="totalUsers"
            const userElement = document.getElementById('totalUsers');
            if (userElement) {
                userElement.textContent = usersData.data.length;
            }
        }

    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// ===== INITIAL LOAD =====
loadFoods();