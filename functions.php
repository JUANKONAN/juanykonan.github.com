<?php
/**
 * Fonctions utilitaires
 */

// Émettre une réponse JSON
function sendResponse($success, $data = [], $message = '') {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success' => $success,
        'data' => $data,
        'message' => $message
    ]);
    exit;
}

// Récupérer l'en-tête Authorization
function getAuthHeader() {
    $headers = getallheaders();
    return isset($headers['Authorization']) ? $headers['Authorization'] : '';
}

// Extraire le token JWT
function getToken() {
    $header = getAuthHeader();
    if (!empty($header)) {
        if (preg_match('/Bearer\s+(.*)$/i', $header, $matches)) {
            return $matches[1];
        }
    }
    return '';
}

// Créer un JWT simple
function createJWT($userId, $userType) {
    $issued_at = time();
    $expire = $issued_at + TOKEN_EXPIRY;
    
    $payload = [
        'iat' => $issued_at,
        'exp' => $expire,
        'user_id' => $userId,
        'user_type' => $userType
    ];
    
    // Pour un vrai JWT, utilisez une bibliothèque comme firebase/jwt
    return base64_encode(json_encode($payload));
}

// Valider un JWT simple
function validateJWT($token) {
    try {
        $decoded = json_decode(base64_decode($token), true);
        
        if (!$decoded || !isset($decoded['exp'])) {
            return false;
        }
        
        if ($decoded['exp'] < time()) {
            return false;
        }
        
        return $decoded;
    } catch (Exception $e) {
        return false;
    }
}

// Hasher un mot de passe
function hashPassword($password) {
    return password_hash($password, PASSWORD_BCRYPT, ['cost' => 10]);
}

// Vérifier un mot de passe
function verifyPassword($password, $hash) {
    return password_verify($password, $hash);
}

// Valider une adresse email
function isValidEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

// Échapper les données pour la sécurité
function escape($connection, $data) {
    return $connection->real_escape_string($data);
}

// Obtenir l'ID utilisateur du token
function getUserIdFromToken($token) {
    $decoded = validateJWT($token);
    return $decoded ? $decoded['user_id'] : null;
}

// Logger une action
function logActivity($connection, $userId, $action, $resource, $resourceId, $description, $ip) {
    $stmt = $connection->prepare("
        INSERT INTO logs_activite (id_utilisateur, action, ressource, id_ressource, description, adresse_ip)
        VALUES (?, ?, ?, ?, ?, ?)
    ");
    
    $stmt->bind_param("isssss", $userId, $action, $resource, $resourceId, $description, $ip);
    return $stmt->execute();
}

// Envoyer un email (simple)
function sendEmail($to, $subject, $message) {
    $headers = "MIME-Version: 1.0" . "\r\n";
    $headers .= "Content-type: text/html; charset=UTF-8" . "\r\n";
    $headers .= "From: noreply@medirdv.com" . "\r\n";
    
    return mail($to, $subject, $message, $headers);
}

// Envoyer un SMS (mock)
function sendSMS($phone, $message) {
    // À intégrer avec un vrai service SMS (Twilio, etc.)
    // Pour le développement: écrire dans un fichier de log portable
    $logDir = __DIR__ . '/../../logs';
    if (!is_dir($logDir)) {
        @mkdir($logDir, 0755, true);
    }

    $logFile = $logDir . '/sms_log.txt';
    file_put_contents($logFile, "[" . date('Y-m-d H:i:s') . "] To: $phone, Message: $message\n", FILE_APPEND);
    return true;
}

// Créer et envoyer une notification (insère en base, envoie email/sms si demandé)
function sendNotification($connection, $userId, $appointmentId, $title, $message, $channels = ['notification_app']) {
    // Insérer en base
    $canal = implode(',', $channels);
    $stmt = $connection->prepare("\n        INSERT INTO notifications (id_utilisateur, id_rendez_vous, type_notification, titre, message, canal_notification)\n        VALUES (?, ?, 'reminder', ?, ?, ?)\n    ");
    $stmt->bind_param("iisss", $userId, $appointmentId, $title, $message, $canal);
    $stmt->execute();

    // Récupérer contact utilisateur
    $stmt2 = $connection->prepare("SELECT email, telephone FROM utilisateurs WHERE id_utilisateur = ? LIMIT 1");
    $stmt2->bind_param("i", $userId);
    $stmt2->execute();
    $user = $stmt2->get_result()->fetch_assoc();

    // Envoyer selon canaux
    if (in_array('email', $channels) && !empty($user['email'])) {
        sendEmail($user['email'], $title, $message);
    }

    if (in_array('sms', $channels) && !empty($user['telephone'])) {
        sendSMS($user['telephone'], $message);
    }

    return true;
}

// Formater une date
function formatDate($date) {
    return (new DateTime($date))->format('d/m/Y');
}

// Formater une heure
function formatTime($time) {
    return (new DateTime($time))->format('H:i');
}

// Formater une date et heure
function formatDateTime($datetime) {
    return (new DateTime($datetime))->format('d/m/Y à H:i');
}

// Obtenir l'adresse IP
function getClientIP() {
    if (!empty($_SERVER['HTTP_CLIENT_IP'])) {
        return $_SERVER['HTTP_CLIENT_IP'];
    } elseif (!empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
        return $_SERVER['HTTP_X_FORWARDED_FOR'];
    } else {
        return $_SERVER['REMOTE_ADDR'];
    }
}
