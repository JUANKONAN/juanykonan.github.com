<?php
/**
 * Register API
 */

header('Content-Type: application/json; charset=utf-8');
require_once('../config.php');
require_once('../includes/functions.php');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, [], 'Méthode non autorisée');
}

$nom = isset($_POST['nom']) ? trim($_POST['nom']) : '';
$prenom = isset($_POST['prenom']) ? trim($_POST['prenom']) : '';
$email = isset($_POST['email']) ? trim($_POST['email']) : '';
$telephone = isset($_POST['telephone']) ? trim($_POST['telephone']) : '';
$date_naissance = isset($_POST['date_naissance']) ? $_POST['date_naissance'] : null;
$adresse = isset($_POST['adresse']) ? trim($_POST['adresse']) : '';
$password = isset($_POST['password']) ? $_POST['password'] : '';

// Validations
if (empty($nom) || empty($prenom) || empty($email) || empty($password)) {
    sendResponse(false, [], 'Tous les champs requis doivent être remplis');
}

if (!isValidEmail($email)) {
    sendResponse(false, [], 'Format email invalide');
}

if (strlen($password) < 8) {
    sendResponse(false, [], 'Le mot de passe doit contenir au moins 8 caractères');
}

try {
    // Vérifier si l'email existe déjà
    $stmt = $connection->prepare("SELECT id_utilisateur FROM utilisateurs WHERE email = ?");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    
    if ($stmt->get_result()->num_rows > 0) {
        sendResponse(false, [], 'Cet email est déjà utilisé');
    }
    
    // Hasher le mot de passe
    $hashed_password = hashPassword($password);
    
    // Insérer le nouvel utilisateur
    $stmt = $connection->prepare("
        INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe, telephone, date_naissance, adresse, type_utilisateur)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'patient')
    ");
    
    $stmt->bind_param("sssssss", $nom, $prenom, $email, $hashed_password, $telephone, $date_naissance, $adresse);
    
    if (!$stmt->execute()) {
        sendResponse(false, [], 'Erreur lors de l\'inscription');
    }
    
    $user_id = $connection->insert_id;
    
    // Créer le token JWT
    $token = createJWT($user_id, 'patient');
    
    // Enregistrer dans les logs
    logActivity($connection, $user_id, 'REGISTER', 'user', $user_id, 'Nouvel utilisateur inscrit', getClientIP());
    
    // Envoyer email de bienvenue
    $subject = 'Bienvenue sur MediRDV!';
    $message = "
        <h2>Bienvenue $prenom!</h2>
        <p>Votre compte a été créé avec succès.</p>
        <p>Vous pouvez maintenant vous connecter et réserver vos rendez-vous médicaux.</p>
    ";
    
    sendEmail($email, $subject, $message);
    
    sendResponse(true, [
        'token' => $token,
        'user' => [
            'id' => $user_id,
            'nom' => $nom,
            'prenom' => $prenom,
            'email' => $email,
            'type_utilisateur' => 'patient'
        ]
    ], 'Inscription réussie');
    
} catch (Exception $e) {
    sendResponse(false, [], 'Erreur serveur: ' . $e->getMessage());
}
