/* ===================================
   JAVASCRIPT - Dashboard Médecin
   =================================== */

let currentDoctorData = {};

document.addEventListener('DOMContentLoaded', function() {
    checkAuthentication();
    setupNavigation();
    loadDoctorData();
    loadConsultations();
    loadPatients();
    loadStatistics();
    initializeCalendar();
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
            if (!this.classList.contains('logout')) {
                e.preventDefault();
                const sectionId = this.getAttribute('data-section');
                showSection(sectionId);
                navLinks.forEach(l => l.classList.remove('active'));
                this.classList.add('active');
            }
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

// Charger les données du médecin
function loadDoctorData() {
    const token = localStorage.getItem('auth_token');
    
    fetch('../backend/api/doctor/profile.php', {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            currentDoctorData = data.doctor;
            document.getElementById('userName').textContent = 'Dr. ' + data.doctor.prenom + ' ' + data.doctor.nom;
            document.getElementById('specialty').textContent = data.doctor.specialite;
            
            // Remplir le formulaire de profil
            document.getElementById('nom').value = data.doctor.nom;
            document.getElementById('prenom').value = data.doctor.prenom;
            document.getElementById('specialite').value = data.doctor.specialite;
            document.getElementById('numeroLicence').value = data.doctor.numero_licence;
            document.getElementById('localisation').value = data.doctor.localisation_cabinet || '';
            document.getElementById('telephoneCabinet').value = data.doctor.numero_telephone_cabinet || '';
            document.getElementById('bio').value = data.doctor.bio || '';
        }
    })
    .catch(error => console.error('Erreur:', error));
}

// Charger les consultations
function loadConsultations() {
    const token = localStorage.getItem('auth_token');
    
    fetch('../backend/api/doctor/consultations.php', {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            displayConsultations(data.consultations);
            updateConsultationStats(data.consultations);
        }
    })
    .catch(error => console.error('Erreur:', error));
}

function displayConsultations(consultations) {
    const consultationsList = document.getElementById('consultationsList');
    
    if (!consultations || consultations.length === 0) {
        consultationsList.innerHTML = '<div class="empty-state">Aucune consultation</div>';
        return;
    }

    consultationsList.innerHTML = consultations.map(cons => `
        <div class="consultation-card" onclick="viewConsultationDetails(${cons.id_rendez_vous})">
            <div class="card-header">
                <div>
                    <div class="card-title">${cons.patient_prenom} ${cons.patient_nom}</div>
                    <div style="font-size: 13px; color: #6b7280;">Patient ID: ${cons.id_patient}</div>
                </div>
                <span class="card-badge badge-${cons.statut}">${formatStatus(cons.statut)}</span>
            </div>
            <div class="card-content">
                <div class="card-info">
                    <span>📅 ${formatDate(cons.date_rendez_vous)}</span>
                    <span>⏰ ${cons.heure_debut} - ${cons.heure_fin}</span>
                </div>
                ${cons.motif_consultation ? `<div style="color: #6b7280; font-size: 14px;">Motif: ${cons.motif_consultation}</div>` : ''}
            </div>
            <div class="card-actions">
                <button class="btn btn-primary btn-small" onclick="viewPatientFile(${cons.id_patient}, event)">Dossier</button>
                <button class="btn btn-primary btn-small" onclick="addConsultationNotes(${cons.id_rendez_vous}, event)">Notes</button>
            </div>
        </div>
    `).join('');
}

function updateConsultationStats(consultations) {
    const today = new Date().toISOString().split('T')[0];
    const todayConsultations = consultations.filter(c => c.date_rendez_vous === today).length;
    
    document.getElementById('todayConsultations').textContent = todayConsultations;
}

// Charger les patients
function loadPatients() {
    const token = localStorage.getItem('auth_token');
    
    fetch('../backend/api/doctor/patients.php', {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            displayPatients(data.patients);
            document.getElementById('totalPatients').textContent = data.patients.length;
        }
    })
    .catch(error => console.error('Erreur:', error));
}

function displayPatients(patients) {
    const patientsList = document.getElementById('patientsList');
    
    if (!patients || patients.length === 0) {
        patientsList.innerHTML = '<div class="empty-state">Aucun patient</div>';
        return;
    }

    patientsList.innerHTML = patients.map(patient => `
        <div class="patient-card" onclick="viewPatientFile(${patient.id_utilisateur})">
            <div class="card-header">
                <div>
                    <div class="card-title">${patient.prenom} ${patient.nom}</div>
                    <div style="font-size: 13px; color: #6b7280;">${patient.email}</div>
                </div>
            </div>
            <div class="card-content">
                <div class="card-info">
                    <span>📞 ${patient.telephone || 'N/A'}</span>
                    <span>📅 Inscrit le ${formatDate(patient.date_inscription)}</span>
                </div>
            </div>
        </div>
    `).join('');
}

function searchPatients() {
    const searchTerm = document.getElementById('patientSearch').value.toLowerCase();
    const token = localStorage.getItem('auth_token');
    
    fetch(`../backend/api/doctor/patients.php?search=${searchTerm}`, {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            displayPatients(data.patients);
        }
    })
    .catch(error => console.error('Erreur:', error));
}

// Charger les statistiques
function loadStatistics() {
    const token = localStorage.getItem('auth_token');
    
    fetch('../backend/api/doctor/statistics.php', {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            document.getElementById('monthConsultations').textContent = data.stats.month_consultations;
            document.getElementById('averageRating').textContent = (data.stats.average_rating || 0).toFixed(1) + '/5';
            document.getElementById('absenceRate').textContent = (data.stats.absence_rate || 0).toFixed(1) + '%';
            document.getElementById('satisfactionRate').textContent = (data.stats.satisfaction_rate || 0).toFixed(1) + '%';
        }
    })
    .catch(error => console.error('Erreur:', error));
}

// Filtre des consultations
function filterConsultations(filter) {
    const token = localStorage.getItem('auth_token');
    
    fetch(`../backend/api/doctor/consultations.php?filter=${filter}`, {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            displayConsultations(data.consultations);
        }
    })
    .catch(error => console.error('Erreur:', error));
}

// Gestion des disponibilités
function addAvailability() {
    const token = localStorage.getItem('auth_token');
    const jour = document.getElementById('jour').value;
    const heureDebut = document.getElementById('heureDebut').value;
    const heureFin = document.getElementById('heureFin').value;
    const slots = document.getElementById('slots').value;
    
    const formData = new FormData();
    formData.append('jour_semaine', jour);
    formData.append('heure_debut', heureDebut);
    formData.append('heure_fin', heureFin);
    formData.append('nombre_slots_disponibles', slots);
    
    fetch('../backend/api/doctor/add-availability.php', {
        method: 'POST',
        headers: {
            'Authorization': 'Bearer ' + token
        },
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showNotification('Disponibilité ajoutée', 'success');
            loadAvailabilities();
        } else {
            showNotification('Erreur: ' + data.message, 'error');
        }
    })
    .catch(error => {
        console.error('Erreur:', error);
        showNotification('Erreur lors de l\'ajout', 'error');
    });
}

function loadAvailabilities() {
    const token = localStorage.getItem('auth_token');
    
    fetch('../backend/api/doctor/availabilities.php', {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            displayAvailabilities(data.availabilities);
        }
    })
    .catch(error => console.error('Erreur:', error));
}

function displayAvailabilities(availabilities) {
    const availabilityList = document.getElementById('availabilities');
    
    if (!availabilities || availabilities.length === 0) {
        availabilityList.innerHTML = '<p style="color: #6b7280;">Aucune disponibilité enregistrée</p>';
        return;
    }

    availabilityList.innerHTML = availabilities.map(avail => `
        <div style="padding: 10px; border: 1px solid #e5e7eb; border-radius: 8px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center;">
            <div>
                <strong>${avail.jour_semaine}</strong> - ${avail.heure_debut} à ${avail.heure_fin} (${avail.nombre_slots_disponibles} slots)
            </div>
            <button class="btn btn-danger btn-small" onclick="deleteAvailability(${avail.id_disponibilite})">Supprimer</button>
        </div>
    `).join('');
}

function deleteAvailability(availabilityId) {
    if (!confirm('Êtes-vous sûr?')) return;
    
    const token = localStorage.getItem('auth_token');
    
    fetch('../backend/api/doctor/delete-availability.php', {
        method: 'POST',
        headers: {
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ availability_id: availabilityId })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            loadAvailabilities();
            showNotification('Disponibilité supprimée', 'success');
        }
    })
    .catch(error => console.error('Erreur:', error));
}

// Initialiser le calendrier
function initializeCalendar() {
    const calendarDiv = document.getElementById('calendar');
    if (!calendarDiv) return;
    
    const today = new Date();
    let html = '<div style="display: grid; gap: 10px;">';
    
    for (let i = 0; i < 30; i++) {
        const date = new Date(today);
        date.setDate(date.getDate() + i);
        const dateStr = date.toISOString().split('T')[0];
        const displayDate = date.toLocaleDateString('fr-FR', { weekday: 'short', month: 'short', day: 'numeric' });
        
        html += `<button onclick="selectCalendarDate('${dateStr}')" style="padding: 10px; border: 1px solid #e5e7eb; border-radius: 8px; background: white; cursor: pointer;">${displayDate}</button>`;
    }
    
    html += '</div>';
    calendarDiv.innerHTML = html;
}

function selectCalendarDate(dateStr) {
    document.getElementById('selectedDate').textContent = 'Consultations du ' + new Date(dateStr).toLocaleDateString('fr-FR');
    
    const token = localStorage.getItem('auth_token');
    fetch(`../backend/api/doctor/consultations-by-date.php?date=${dateStr}`, {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            const consultationsList = document.getElementById('consultationsList');
            consultationsList.innerHTML = data.consultations.length > 0 
                ? data.consultations.map(c => `
                    <div style="padding: 10px; border: 1px solid #e5e7eb; border-radius: 8px; margin-bottom: 10px;">
                        <strong>${c.heure_debut}</strong> - ${c.patient_prenom} ${c.patient_nom}
                    </div>
                `).join('')
                : '<p style="color: #6b7280;">Aucune consultation ce jour</p>';
        }
    })
    .catch(error => console.error('Erreur:', error));
}

// Mettre à jour le profil
function updateDoctorProfile() {
    const token = localStorage.getItem('auth_token');
    const formData = new FormData(document.getElementById('doctorProfileForm'));
    
    fetch('../backend/api/doctor/update-profile.php', {
        method: 'POST',
        headers: {
            'Authorization': 'Bearer ' + token
        },
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showNotification('Profil mis à jour', 'success');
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
        'annulé': 'Annulé'
    };
    return statuses[status] || status;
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

// Initialiser au chargement
window.addEventListener('load', function() {
    loadAvailabilities();
});

function viewPatientFile(patientId, event) {
    if (event) event.stopPropagation();
    const token = localStorage.getItem('auth_token');
    
    fetch(`../backend/api/doctor/patient-file.php?patient_id=${patientId}`, {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            const modal = document.getElementById('patientModal');
            document.getElementById('patientDetails').innerHTML = `
                <div>
                    <p><strong>Nom:</strong> ${data.patient.prenom} ${data.patient.nom}</p>
                    <p><strong>Email:</strong> ${data.patient.email}</p>
                    <p><strong>Téléphone:</strong> ${data.patient.telephone}</p>
                    <p><strong>Adresse:</strong> ${data.patient.adresse}</p>
                    <h4>Antécédents Médicaux:</h4>
                    ${data.antecedents && data.antecedents.length > 0 
                        ? '<ul>' + data.antecedents.map(a => `<li>${a.description}</li>`).join('') + '</ul>'
                        : '<p>Aucun antécédent enregistré</p>
                    }
                </div>
            `;
            openModal('patientModal');
        }
    })
    .catch(error => console.error('Erreur:', error));
}

function viewConsultationDetails(consultationId) {
    const token = localStorage.getItem('auth_token');
    
    fetch(`../backend/api/doctor/consultation-details.php?consultation_id=${consultationId}`, {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            document.getElementById('consultationDetails').innerHTML = `
                <div>
                    <p><strong>Patient:</strong> ${data.consultation.patient_prenom} ${data.consultation.patient_nom}</p>
                    <p><strong>Date:</strong> ${formatDate(data.consultation.date_rendez_vous)} à ${data.consultation.heure_debut}</p>
                    <p><strong>Motif:</strong> ${data.consultation.motif_consultation || 'N/A'}</p>
                    <p><strong>Statut:</strong> ${formatStatus(data.consultation.statut)}</p>
                    ${data.consultation.notes_medecin ? `<p><strong>Notes précédentes:</strong> ${data.consultation.notes_medecin}</p>` : ''}
                </div>
            `;
            openModal('consultationModal');
        }
    })
    .catch(error => console.error('Erreur:', error));
}

function addConsultationNotes(consultationId, event) {
    event.stopPropagation();
    viewConsultationDetails(consultationId);
}
