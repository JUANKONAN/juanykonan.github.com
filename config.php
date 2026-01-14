<?php
/**
 * Configuration de la base de données
 */

$db_host = 'localhost';
$db_user = 'root';
$db_password = '';
$db_name = 'gestion_rdv_medical';
$db_port = 3306;

try {
    $connection = new mysqli($db_host, $db_user, $db_password, $db_name, $db_port);
    
    if ($connection->connect_error) {
        die('Erreur de connexion: ' . $connection->connect_error);
    }
    
    // Définir le charset
    $connection->set_charset("utf8mb4");
    
} catch (Exception $e) {
    die('Erreur: ' . $e->getMessage());
}

/**
 * Constantes globales
 */
define('JWT_SECRET', 'your-secret-key-change-this-in-production');
define('SITE_URL', 'http://localhost/projet-rendez-vous');
define('TOKEN_EXPIRY', 86400); // 24 heures
