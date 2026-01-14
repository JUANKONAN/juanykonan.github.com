/* ===================================
   JAVASCRIPT - Dashboard Patient
   =================================== */

let currentUserData = {};
let selectedAppointmentId = null;

document.addEventListener('DOMContentLoaded', function() {
    checkAuthentication();
    setupNavigation();
    loadUserData();
    loadAppointments();
    loadDoctors();
    loadNotifications();
});

// Vérifier l'authentification
function checkAuthentication() {
    const token = localStorage.getItem('auth_token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
}

// Configuration de la navigation
function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const sectionId = this.getAttribute('data-section');
            showSection(sectionId);
            navLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');
        });
    });
}

// Afficher une section
function showSection(sectionId) {
    const sections = document.querySelectorAll('.dashboard-section');
    sections.forEach(section => section.classList.remove('active'));
    
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.classList.add('active');
    }
}

// Charger les données de l'utilisateur
function loadUserData() {
    const token = localStorage.getItem('auth_token');
    
    fetch('../backend/api/user/profile.php', {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            currentUserData = data.user;
            document.getElementById('userName').textContent = data.user.prenom + ' ' + data.user.nom;
            
            // Remplir le formulaire de profil
            document.getElementById('nom').value = data.user.nom;
            document.getElementById('prenom').value = data.user.prenom;
            document.getElementById('email').value = data.user.email;
            document.getElementById('telephone').value = data.user.telephone || '';
            document.getElementById('adresse').value = data.user.adresse || '';
        }
    })
    .catch(error => console.error('Erreur:', error));
}

// Charger les rendez-vous
function loadAppointments() {
    const token = localStorage.getItem('auth_token');
    
    fetch('../backend/api/appointments/list.php', {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            displayAppointments(data.appointments);
            updateAppointmentStats(data.appointments);
        }
    })
    .catch(error => console.error('Erreur:', error));
}

function displayAppointments(appointments) {
    const appointmentsList = document.getElementById('appointmentsList');
    
    if (!appointments || appointments.length === 0) {
        appointmentsList.innerHTML = '<div class="empty-state">Aucun rendez-vous pour le moment</div>';
        return;
    }

    appointmentsList.innerHTML = appointments.map(apt => `
        <div class="appointment-card" onclick="viewAppointmentDetails(${apt.id_rendez_vous})">
            <div class="card-header">
                <div>
                    <div class="card-title">Dr. ${apt.medecin_nom} ${apt.medecin_prenom}</div>
                    <div style="font-size: 13px; color: #6b7280;">${apt.specialite}</div>
                </div>
                <span class="card-badge badge-${apt.statut}">${formatStatus(apt.statut)}</span>
            </div>
            <div class="card-content">
                <div class="card-info">
                    <span>📅 ${formatDate(apt.date_rendez_vous)}</span>
                    <span>⏰ ${apt.heure_debut}</span>
                </div>
                <div class="card-info">
                    <span>📍 ${apt.localisation_cabinet}</span>
                </div>
                ${apt.motif_consultation ? `<div style="color: #6b7280; font-size: 14px;">Motif: ${apt.motif_consultation}</div>` : ''}
            </div>
            <div class="card-actions">
                ${apt.statut === 'en_attente' ? `
                    <button class="btn btn-primary btn-small" onclick="editAppointmentClick(${apt.id_rendez_vous}, event)">Modifier</button>
                    <button class="btn btn-danger btn-small" onclick="cancelAppointmentClick(${apt.id_rendez_vous}, event)">Annuler</button>
                ` : ''}
                ${apt.statut === 'complété' ? `
                    <button class="btn btn-primary btn-small" onclick="showReviewForm(${apt.id_rendez_vous}, event)">Laisser un Avis</button>
                ` : ''}
            </div>
        </div>
    `).join('');
}

function updateAppointmentStats(appointments) {
    const upcomingCount = appointments.filter(a => a.statut === 'confirmé' || a.statut === 'en_attente').length;
    const completedCount = appointments.filter(a => a.statut === 'complété').length;
    
    document.getElementById('upcomingCount').textContent = upcomingCount;
    document.getElementById('completedCount').textContent = completedCount;
}

// Charger les médecins
function loadDoctors() {
    const token = localStorage.getItem('auth_token');
    
    fetch('../backend/api/doctors/list.php', {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            displayDoctors(data.doctors);
        }
    })
    .catch(error => console.error('Erreur:', error));
}

function displayDoctors(doctors) {
    const doctorsList = document.getElementById('doctorsList');
    
    if (!doctors || doctors.length === 0) {
        doctorsList.innerHTML = '<div class="empty-state">Aucun médecin disponible</div>';
        return;
    }

    doctorsList.innerHTML = doctors.map(doc => `
        <div class="doctor-card">
            <div class="doctor-avatar">👨‍⚕️</div>
            <div class="doctor-info">
                <div class="doctor-name">Dr. ${doc.prenom} ${doc.nom}</div>
                <div class="doctor-specialty">${doc.specialite}</div>
                <div class="doctor-rating">
                    ${generateStars(doc.note_moyenne)}
                </div>
                <div class="doctor-bio">${doc.bio || 'Pas de bio disponible'}</div>
                <button class="btn btn-primary" onclick="startBooking(${doc.id_medecin}, '${doc.prenom}', '${doc.nom}')">Prendre RDV</button>
            </div>
        </div>
    `).join('');
}

// Charger les notifications
function loadNotifications() {
    const token = localStorage.getItem('auth_token');
    
    fetch('../backend/api/notifications/list.php', {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            displayNotifications(data.notifications);
            const unreadCount = data.notifications.filter(n => !n.statut_lu).length;
            document.getElementById('notificationCount').textContent = unreadCount;
        }
    })
    .catch(error => console.error('Erreur:', error));
}

function displayNotifications(notifications) {
    const notificationsList = document.getElementById('notificationsList');
    
    if (!notifications || notifications.length === 0) {
        notificationsList.innerHTML = '<div class="empty-state">Aucune notification</div>';
        return;
    }

    notificationsList.innerHTML = notifications.map(notif => `
        <div class="notification-card" onclick="markAsRead(${notif.id_notification})">
            <div class="card-header">
                <div>
                    <div class="card-title">${notif.titre}</div>
                    <div style="font-size: 13px; color: #6b7280;">${formatDate(notif.date_creation)}</div>
                </div>
                ${!notif.statut_lu ? '<span style="width: 12px; height: 12px; background: #2563eb; border-radius: 50%;"></span>' : ''}
            </div>
            <div class="card-content">
                <p>${notif.message}</p>
            </div>
        </div>
    `).join('');
}

// Filtrer les rendez-vous
function filterAppointments(filter) {
    const token = localStorage.getItem('auth_token');
    
    fetch(`../backend/api/appointments/list.php?filter=${filter}`, {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            displayAppointments(data.appointments);
        }
    })
    .catch(error => console.error('Erreur:', error));
}

// Filtrer les médecins
function filterDoctors() {
    const token = localStorage.getItem('auth_token');
    const specialite = document.getElementById('specialite').value;
    
    fetch(`../backend/api/doctors/list.php?specialite=${specialite}`, {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            displayDoctors(data.doctors);
        }
    })
    .catch(error => console.error('Erreur:', error));
}

// Commencer la réservation
function startBooking(doctorId, firstName, lastName) {
    document.getElementById('doctorId').value = doctorId;
    openModal('bookingModal');
    loadAvailableSlots(doctorId);
}

function loadAvailableSlots(doctorId) {
    const token = localStorage.getItem('auth_token');
    const bookingDate = document.getElementById('bookingDate').value;
    
    if (!bookingDate) return;
    
    fetch(`../backend/api/doctors/available-slots.php?doctor_id=${doctorId}&date=${bookingDate}`, {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            const timeSelect = document.getElementById('bookingTime');
            timeSelect.innerHTML = '<option value="">Sélectionnez une heure</option>' + 
                data.slots.map(slot => `<option value="${slot.time}">${slot.time}</option>`).join('');
        }
    })
    .catch(error => console.error('Erreur:', error));
}

// Mettre à jour le profil
function updateProfile() {
    const token = localStorage.getItem('auth_token');
    const formData = new FormData(document.getElementById('profileForm'));
    
    fetch('../backend/api/user/update-profile.php', {
        method: 'POST',
        headers: {
            'Authorization': 'Bearer ' + token
        },
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showNotification('Profil mis à jour avec succès', 'success');
        } else {
            showNotification('Erreur: ' + data.message, 'error');
        }
    })
    .catch(error => {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la mise à jour', 'error');
    });
}

// Utilitaires
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('fr-FR', options);
}

function formatStatus(status) {
    const statuses = {
        'confirmé': 'Confirmé',
        'en_attente': 'En attente',
        'complété': 'Complété',
        'annulé': 'Annulé',
        'absent': 'Absent'
    };
    return statuses[status] || status;
}

function generateStars(rating) {
    const stars = [];
    const roundedRating = Math.round(rating || 0);
    for (let i = 1; i <= 5; i++) {
        stars.push(`<span class="star">${i <= roundedRating ? '★' : '☆'}</span>`);
    }
    return stars.join('');
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.add('active');
    modal.style.display = 'flex';
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.remove('active');
    modal.style.display = 'none';
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = type === 'error' ? 'error-message' : 'success-message';
    notification.textContent = message;
    notification.style.position = 'fixed';
    notification.style.top = '20px';
    notification.style.right = '20px';
    notification.style.zIndex = '9999';
    notification.style.minWidth = '300px';
    document.body.appendChild(notification);
    
    setTimeout(() => notification.remove(), 3000);
}

// Gestion du formulaire de réservation
document.addEventListener('DOMContentLoaded', function() {
    const bookingForm = document.getElementById('bookingForm');
    if (bookingForm) {
        bookingForm.addEventListener('submit', function(e) {
            e.preventDefault();
            submitBooking();
        });
    }
    
    const bookingDate = document.getElementById('bookingDate');
    if (bookingDate) {
        bookingDate.addEventListener('change', function() {
            const doctorId = document.getElementById('doctorId').value;
            if (doctorId) loadAvailableSlots(doctorId);
        });
    }
});

function submitBooking() {
    const token = localStorage.getItem('auth_token');
    const formData = new FormData(document.getElementById('bookingForm'));
    
    fetch('../backend/api/appointments/create.php', {
        method: 'POST',
        headers: {
            'Authorization': 'Bearer ' + token
        },
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showNotification('Rendez-vous créé avec succès', 'success');
            closeModal('bookingModal');
            loadAppointments();
        } else {
            showNotification('Erreur: ' + data.message, 'error');
        }
    })
    .catch(error => {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la création du rendez-vous', 'error');
    });
}

function viewAppointmentDetails(appointmentId) {
    selectedAppointmentId = appointmentId;
    // Charger et afficher les détails du rendez-vous
    openModal('appointmentModal');
}

function editAppointmentClick(appointmentId, event) {
    event.stopPropagation();
    selectedAppointmentId = appointmentId;
    // Ouvrir le formulaire de modification
    showSection('medecins');
}

function cancelAppointmentClick(appointmentId, event) {
    event.stopPropagation();
    if (confirm('Êtes-vous sûr de vouloir annuler ce rendez-vous?')) {
        const token = localStorage.getItem('auth_token');
        
        fetch('../backend/api/appointments/cancel.php', {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ appointment_id: appointmentId })
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                showNotification('Rendez-vous annulé', 'success');
                loadAppointments();
            } else {
                showNotification('Erreur: ' + data.message, 'error');
            }
        })
        .catch(error => {
            console.error('Erreur:', error);
            showNotification('Erreur lors de l\'annulation', 'error');
        });
    }
}

function markAsRead(notificationId) {
    const token = localStorage.getItem('auth_token');
    
    fetch('../backend/api/notifications/mark-read.php', {
        method: 'POST',
        headers: {
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ notification_id: notificationId })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            loadNotifications();
        }
    })
    .catch(error => console.error('Erreur:', error));
}
