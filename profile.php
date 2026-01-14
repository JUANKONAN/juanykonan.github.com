<?php
/**
 * User Profile API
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
        SELECT id_utilisateur, nom, prenom, email, telephone, date_naissance, 
               adresse, type_utilisateur, date_inscription
        FROM utilisateurs
        WHERE id_utilisateur = ?
    ");
    
    $stmt->bind_param("i", $decoded['user_id']);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        sendResponse(false, [], 'Utilisateur non trouvé');
    }
    
    $user = $result->fetch_assoc();
    
    sendResponse(true, ['user' => $user], 'Profil récupéré');
    
} catch (Exception $e) {
    sendResponse(false, [], 'Erreur serveur: ' . $e->getMessage());
}
