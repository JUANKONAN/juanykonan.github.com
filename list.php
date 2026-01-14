<?php
/**
 * Notifications List API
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

try {
    $stmt = $connection->prepare("
        SELECT * FROM notifications
        WHERE id_utilisateur = ?
        ORDER BY date_creation DESC
        LIMIT 50
    ");
    
    $stmt->bind_param("i", $decoded['user_id']);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $notifications = [];
    while ($row = $result->fetch_assoc()) {
        $notifications[] = $row;
    }
    
    sendResponse(true, ['notifications' => $notifications], 'Notifications récupérées');
    
} catch (Exception $e) {
    sendResponse(false, [], 'Erreur serveur: ' . $e->getMessage());
}
