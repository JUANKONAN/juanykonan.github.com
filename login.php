<?php
/**
 * Login API
 */

header('Content-Type: application/json; charset=utf-8');
require_once('../config.php');
require_once('../includes/functions.php');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, [], 'Méthode non autorisée');
}

$email = isset($_POST['email']) ? trim($_POST['email']) : '';
$password = isset($_POST['password']) ? $_POST['password'] : '';

if (empty($email) || empty($password)) {
    sendResponse(false, [], 'Email et mot de passe requis');
}

if (!isValidEmail($email)) {
    sendResponse(false, [], 'Format email invalide');
}

try {
    // Chercher l'utilisateur
    $stmt = $connection->prepare("
        SELECT id_utilisateur, nom, prenom, email, mot_de_passe, type_utilisateur, actif
        FROM utilisateurs
        WHERE email = ? AND actif = TRUE
        LIMIT 1
    ");
    
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        sendResponse(false, [], 'Email ou mot de passe incorrect');
    }
    
    $user = $result->fetch_assoc();
    
    // Vérifier le mot de passe
    if (!verifyPassword($password, $user['mot_de_passe'])) {
        sendResponse(false, [], 'Email ou mot de passe incorrect');
    }
    
    // Créer le token JWT
    $token = createJWT($user['id_utilisateur'], $user['type_utilisateur']);
    
    // Enregistrer dans les logs
    logActivity($connection, $user['id_utilisateur'], 'LOGIN', 'user', $user['id_utilisateur'], 
                'Connexion réussie', getClientIP());
    
    sendResponse(true, [
        'token' => $token,
        'user' => [
            'id' => $user['id_utilisateur'],
            'nom' => $user['nom'],
            'prenom' => $user['prenom'],
            'email' => $user['email'],
            'type_utilisateur' => $user['type_utilisateur']
        ]
    ], 'Connexion réussie');
    
} catch (Exception $e) {
    sendResponse(false, [], 'Erreur serveur: ' . $e->getMessage());
}
