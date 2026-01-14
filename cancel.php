<?php
/**
 * Cancel Appointment API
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

$data = json_decode(file_get_contents("php://input"), true);
$appointment_id = isset($data['appointment_id']) ? intval($data['appointment_id']) : 0;

if (empty($appointment_id)) {
    sendResponse(false, [], 'ID rendez-vous manquant');
}

try {
    // Vérifier que le rendez-vous appartient au patient
    $stmt = $connection->prepare("
        SELECT id_rendez_vous FROM rendez_vous 
        WHERE id_rendez_vous = ? AND id_patient = ?
    ");
    
    $stmt->bind_param("ii", $appointment_id, $decoded['user_id']);
    $stmt->execute();
    
    if ($stmt->get_result()->num_rows === 0) {
        sendResponse(false, [], 'Rendez-vous non trouvé');
    }
    
    // Annuler le rendez-vous
    $statut = 'annulé';
    $stmt = $connection->prepare("
        UPDATE rendez_vous SET statut = ? WHERE id_rendez_vous = ?
    ");
    
    $stmt->bind_param("si", $statut, $appointment_id);
    
    if (!$stmt->execute()) {
        sendResponse(false, [], 'Erreur lors de l\'annulation');
    }
    
    // Créer une notification
    $notification_msg = "Votre rendez-vous a été annulé.";
    $stmt = $connection->prepare("
        INSERT INTO notifications (id_utilisateur, id_rendez_vous, type_notification, titre, message, canal_notification)
        VALUES (?, ?, 'annulation', 'Rendez-vous annulé', ?, 'notification_app')
    ");
    
    $stmt->bind_param("iis", $decoded['user_id'], $appointment_id, $notification_msg);
    $stmt->execute();
    
    logActivity($connection, $decoded['user_id'], 'CANCEL_APPOINTMENT', 'appointment', 
                $appointment_id, 'Rendez-vous annulé', getClientIP());
    
    sendResponse(true, [], 'Rendez-vous annulé');
    
} catch (Exception $e) {
    sendResponse(false, [], 'Erreur serveur: ' . $e->getMessage());
}
