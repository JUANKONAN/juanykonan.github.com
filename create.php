<?php
/**
 * Create Appointment API
 */

header('Content-Type: application/json; charset=utf-8');
require_once('../../config.php');
require_once('../../includes/functions.php');

$token = getToken();

if (empty($token)) {
    sendResponse(false, [], 'Token manquant');
}

$decoded = validateJWT($token);

if (!$decoded) {
    sendResponse(false, [], 'Token invalide ou expiré');
}

$doctor_id = isset($_POST['doctor_id']) ? intval($_POST['doctor_id']) : 0;
$booking_date = isset($_POST['booking_date']) ? $_POST['booking_date'] : '';
$booking_time = isset($_POST['booking_time']) ? $_POST['booking_time'] : '';
$motif = isset($_POST['motif']) ? trim($_POST['motif']) : '';

if (empty($doctor_id) || empty($booking_date) || empty($booking_time)) {
    sendResponse(false, [], 'Données manquantes');
}

try {
    // Vérifier que le médecin existe
    $stmt = $connection->prepare("SELECT id_medecin FROM medecins WHERE id_medecin = ?");
    $stmt->bind_param("i", $doctor_id);
    $stmt->execute();
    
    if ($stmt->get_result()->num_rows === 0) {
        sendResponse(false, [], 'Médecin non trouvé');
    }
    
    // Récupérer la durée de consultation du médecin
    $stmt = $connection->prepare("SELECT duree_consultation_minutes FROM medecins WHERE id_medecin = ?");
    $stmt->bind_param("i", $doctor_id);
    $stmt->execute();
    $med = $stmt->get_result()->fetch_assoc();
    
    $duration = $med['duree_consultation_minutes'];
    $end_time = date('H:i:s', strtotime($booking_time . ' +' . $duration . ' minutes'));
    
    // Insérer le rendez-vous
    $stmt = $connection->prepare("
        INSERT INTO rendez_vous (id_patient, id_medecin, date_rendez_vous, heure_debut, heure_fin, motif_consultation, statut)
        VALUES (?, ?, ?, ?, ?, ?, 'en_attente')
    ");
    
    $stmt->bind_param("iisss", $decoded['user_id'], $doctor_id, $booking_date, $booking_time, $end_time);
    
    if (!$stmt->execute()) {
        sendResponse(false, [], 'Erreur lors de la création du rendez-vous');
    }
    
    $appointment_id = $connection->insert_id;
    
    // Envoyer une notification au patient
    $notification_msg = "Votre demande de rendez-vous a été enregistrée. Statut: En attente de confirmation.";
    $stmt = $connection->prepare("
        INSERT INTO notifications (id_utilisateur, id_rendez_vous, type_notification, titre, message, canal_notification)
        VALUES (?, ?, 'confirmation', 'Rendez-vous créé', ?, 'notification_app')
    ");
    
    $stmt->bind_param("iis", $decoded['user_id'], $appointment_id, $notification_msg);
    $stmt->execute();
    
    logActivity($connection, $decoded['user_id'], 'CREATE_APPOINTMENT', 'appointment', 
                $appointment_id, 'Rendez-vous créé', getClientIP());
    
    sendResponse(true, ['appointment_id' => $appointment_id], 'Rendez-vous créé avec succès');
    
} catch (Exception $e) {
    sendResponse(false, [], 'Erreur serveur: ' . $e->getMessage());
}
