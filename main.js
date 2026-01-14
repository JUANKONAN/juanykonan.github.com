/* ===================================
   JAVASCRIPT - Page d'Accueil
   =================================== */

document.addEventListener('DOMContentLoaded', function() {
    // Animation des éléments au scroll
    observeElements();
    setupNavigation();
    setupSmootScrolling();
    setupMenuCloseOnOutside();
    setupHeaderSticky();
});

// Observer pour les animations au scroll
function observeElements() {
    const options = {
        threshold: 0.1,
        rootMargin: '0px 0px -100px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.animation = 'fadeIn 0.6s ease forwards';
                observer.unobserve(entry.target);
            }
        });
    }, options);

    document.querySelectorAll('.service-card, .avantage-item').forEach(el => {
        observer.observe(el);
    });
}

// Navigation
function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-menu a');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            if (this.getAttribute('href').startsWith('#')) {
                e.preventDefault();
                const targetId = this.getAttribute('href');
                const targetElement = document.querySelector(targetId);
                if (targetElement) {
                    targetElement.scrollIntoView({ behavior: 'smooth' });
                }
            }
        });
    });
}

// Smooth Scrolling
function setupSmootScrolling() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });
}

// Détecter si l'utilisateur est connecté et rediriger
window.addEventListener('load', function() {
    checkUserSession();
});

function checkUserSession() {
    // Vérifier s'il existe un token de session
    const token = localStorage.getItem('auth_token');
    if (token) {
        // Rediriger vers le dashboard approprié
        fetch('../backend/api/user/profile.php')
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    if (data.user.type_utilisateur === 'medecin') {
                        window.location.href = 'doctor-dashboard.html';
                    } else {
                        window.location.href = 'patient-dashboard.html';
                    }
                }
            })
            .catch(error => console.error('Error:', error));
    }
}

// Responsive Menu Toggle
function toggleMenu() {
    const navMenu = document.querySelector('.nav-menu');
    navMenu.classList.toggle('active');
}

// Fermer le menu mobile quand on clique en dehors ou au redimensionnement
function setupMenuCloseOnOutside() {
    const navMenu = document.querySelector('.nav-menu');
    const toggleBtn = document.querySelector('.mobile-nav-toggle');
    if (!navMenu) return;

    document.addEventListener('click', (e) => {
        if (!navMenu.classList.contains('active')) return;
        if (navMenu.contains(e.target)) return;
        if (toggleBtn && (toggleBtn.contains(e.target) || toggleBtn === e.target)) return;
        navMenu.classList.remove('active');
    });

    window.addEventListener('resize', () => {
        if (navMenu.classList.contains('active')) {
            navMenu.classList.remove('active');
        }
    });
}

// Header sticky + compact mode on scroll
function setupHeaderSticky() {
    const header = document.querySelector('.navbar');
    if (!header) return;
    const compactClass = 'navbar--compact';
    let ticking = false;

    window.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(() => {
            if (window.scrollY > 80) {
                header.classList.add(compactClass);
            } else {
                header.classList.remove(compactClass);
            }
            ticking = false;
        });
    });
}
