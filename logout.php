<?php
/**
 * Logout API
 */

header('Content-Type: application/json; charset=utf-8');
require_once('../config.php');
require_once('../includes/functions.php');

$token = getToken();

if (!empty($token)) {
    $decoded = validateJWT($token);
    if ($decoded) {
        logActivity($connection, $decoded['user_id'], 'LOGOUT', 'user', $decoded['user_id'], 
                    'Déconnexion', getClientIP());
    }
}

// Rediriger vers la page de connexion
header('Location: ../frontend/login.html');
exit;
