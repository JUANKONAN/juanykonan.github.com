/* ===================================
   JAVASCRIPT - Authentification
   =================================== */

document.addEventListener('DOMContentLoaded', function() {
    setupFormValidation();
    setupFormSubmission();
});

// Validation des formulaires
function setupFormValidation() {
    const forms = document.querySelectorAll('form');
    forms.forEach(form => {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            validateForm(this);
        });
    });
}

function setupFormSubmission() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleLogin(this);
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleRegister(this);
        });
    }
}

function validateForm(form) {
    const email = form.querySelector('[type="email"]');
    const password = form.querySelector('[type="password"]');
    const errorMessage = form.querySelector('.error-message');

    let isValid = true;
    let errors = [];

    // Validation email
    if (email && !isValidEmail(email.value)) {
        isValid = false;
        errors.push('Email invalide');
    }

    // Validation mot de passe
    if (password && password.value.length < 6) {
        isValid = false;
        errors.push('Le mot de passe doit contenir au moins 6 caractères');
    }

    if (!isValid && errorMessage) {
        errorMessage.textContent = errors.join(', ');
        errorMessage.classList.add('show');
        errorMessage.style.display = 'block';
    }

    return isValid;
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function handleLogin(form) {
    if (!validateForm(form)) return;

    const formData = new FormData(form);

    fetch('../backend/auth/login.php', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            localStorage.setItem('auth_token', data.token);
            localStorage.setItem('user_type', data.user.type_utilisateur);
            
            // Redirection selon le type d'utilisateur
            if (data.user.type_utilisateur === 'medecin') {
                window.location.href = 'doctor-dashboard.html';
            } else {
                window.location.href = 'patient-dashboard.html';
            }
        } else {
            showError(form, data.message || 'Erreur de connexion');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showError(form, 'Erreur lors de la connexion');
    });
}

function handleRegister(form) {
    const password = form.querySelector('[name="password"]').value;
    const confirmPassword = form.querySelector('[name="confirm_password"]').value;

    if (password !== confirmPassword) {
        showError(form, 'Les mots de passe ne correspondent pas');
        return;
    }

    if (password.length < 8) {
        showError(form, 'Le mot de passe doit contenir au moins 8 caractères');
        return;
    }

    const formData = new FormData(form);

    fetch('../backend/auth/register.php', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            localStorage.setItem('auth_token', data.token);
            localStorage.setItem('user_type', data.user.type_utilisateur);
            
            showSuccess(form, 'Inscription réussie! Redirection...');
            setTimeout(() => {
                window.location.href = 'patient-dashboard.html';
            }, 2000);
        } else {
            showError(form, data.message || 'Erreur lors de l\'inscription');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showError(form, 'Erreur lors de l\'inscription');
    });
}

function showError(form, message) {
    const errorDiv = form.querySelector('.error-message');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        errorDiv.classList.add('show');
    }
}

function showSuccess(form, message) {
    const errorDiv = form.querySelector('.error-message');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        errorDiv.style.backgroundColor = '#dcfce7';
        errorDiv.style.color = '#10b981';
        errorDiv.classList.add('show');
    }
}

// Masquer le message d'erreur au focus sur les champs
document.addEventListener('focus', function(e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        const form = e.target.closest('form');
        const errorDiv = form?.querySelector('.error-message');
        if (errorDiv) {
            errorDiv.style.display = 'none';
        }
    }
}, true);
