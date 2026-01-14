<?php
/**
 * Update User Profile API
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

$telephone = isset($_POST['telephone']) ? trim($_POST['telephone']) : '';
$adresse = isset($_POST['adresse']) ? trim($_POST['adresse']) : '';

try {
    $stmt = $connection->prepare("
        UPDATE utilisateurs
        SET telephone = ?, adresse = ?
        WHERE id_utilisateur = ?
    ");
    
    $stmt->bind_param("ssi", $telephone, $adresse, $decoded['user_id']);
    
    if (!$stmt->execute()) {
        sendResponse(false, [], 'Erreur lors de la mise à jour');
    }
    
    logActivity($connection, $decoded['user_id'], 'UPDATE_PROFILE', 'user', 
                $decoded['user_id'], 'Profil mis à jour', getClientIP());
    
    sendResponse(true, [], 'Profil mis à jour avec succès');
    
} catch (Exception $e) {
    sendResponse(false, [], 'Erreur serveur: ' . $e->getMessage());
}
