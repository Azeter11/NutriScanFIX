// Register Form Handler
const registerForm = document.getElementById('registerForm');
const registerMessage = document.getElementById('registerMessage');

registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // Reset message
    registerMessage.style.display = 'none';
    registerMessage.className = 'message';
    registerMessage.textContent = '';

    // Validation
    if (username.length < 3) {
        showMessage('Username minimal 3 karakter', 'error');
        return;
    }

    if (password.length < 6) {
        showMessage('Password minimal 6 karakter', 'error');
        return;
    }

    if (password !== confirmPassword) {
        showMessage('Password dan konfirmasi password tidak sama', 'error');
        return;
    }

    // Disable submit button
    const submitBtn = registerForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Mendaftar...';

    try {
        const response = await fetch('http://localhost:3000/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (data.success) {
            showMessage('Registrasi berhasil! Mengalihkan ke halaman login...', 'success');
            
            // Clear form
            registerForm.reset();
            
            // Redirect to login after 2 seconds
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
        } else {
            showMessage(data.message || 'Registrasi gagal', 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
    } catch (error) {
        showMessage('Terjadi kesalahan. Pastikan server berjalan.', 'error');
        console.error('Error:', error);
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
});

function showMessage(text, type) {
    registerMessage.textContent = text;
    registerMessage.className = `message ${type}`;
    registerMessage.style.display = 'block';
    
    // Scroll to message
    registerMessage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Password strength indicator (optional enhancement)
const passwordInput = document.getElementById('password');
passwordInput.addEventListener('input', (e) => {
    const password = e.target.value;
    const strength = calculatePasswordStrength(password);
    
    // You can add visual feedback here if needed
    // For now, just basic validation
});

function calculatePasswordStrength(password) {
    let strength = 0;
    
    if (password.length >= 6) strength++;
    if (password.length >= 8) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^a-zA-Z0-9]/.test(password)) strength++;
    
    return strength;
}

// Real-time password match validation
const confirmPasswordInput = document.getElementById('confirmPassword');
confirmPasswordInput.addEventListener('input', (e) => {
    const password = document.getElementById('password').value;
    const confirmPassword = e.target.value;
    
    if (confirmPassword && password !== confirmPassword) {
        confirmPasswordInput.setCustomValidity('Password tidak sama');
    } else {
        confirmPasswordInput.setCustomValidity('');
    }
});