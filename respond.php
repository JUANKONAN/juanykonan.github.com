<?php
/**
 * Point d'entrée simple pour le chatbot.
 * Réponses basiques basées sur règles; extensible pour intégrer un service IA.
 */

header('Content-Type: application/json; charset=utf-8');
require_once('../../config.php');
require_once('../../includes/functions.php');

// Lire le JSON body
$raw = file_get_contents('php://input');
$input = json_decode($raw, true);
$message = isset($input['message']) ? trim($input['message']) : '';

if (empty($message)) {
    sendResponse(false, [], 'Message manquant');
}

$token = getToken();
$user = null;
if (!empty($token)) {
    $decoded = validateJWT($token);
    if ($decoded) {
        $user = $decoded;
    }
}

// Normaliser
$lc = mb_strtolower($message, 'UTF-8');

try {
    // Règles simples
    if (preg_match('/bonjour|salut|hello|bonsoir/', $lc)) {
        $reply = "Bonjour ! Je suis l'assistant MediRDV. En quoi puis-je vous aider ?";
    } elseif (preg_match('/rendez|rdv|appointment|prochain/', $lc)) {
        // Si utilisateur identifié, récupérer prochains RDV
        if ($user) {
            $stmt = $connection->prepare("SELECT id_rendez_vous, date_rendez_vous, heure_debut, statut FROM rendez_vous WHERE id_patient = ? ORDER BY date_rendez_vous, heure_debut LIMIT 5");
            $stmt->bind_param('i', $user['user_id']);
            $stmt->execute();
            $res = $stmt->get_result();
            $rows = [];
            while ($r = $res->fetch_assoc()) {
                $rows[] = $r['date_rendez_vous'] . ' ' . $r['heure_debut'] . ' (' . $r['statut'] . ')';
            }
            if (count($rows) === 0) {
                $reply = "Vous n'avez pas de rendez-vous à venir.";
            } else {
                $reply = "Vos prochains rendez-vous:\n" . implode("\n", $rows);
            }
        } else {
            $reply = "Pour consulter vos rendez-vous, connectez-vous d'abord.";
        }
    } elseif (preg_match('/annul|annuler|modifier|report/', $lc)) {
        $reply = "Je peux vous aider à annuler ou modifier un rendez-vous. Indiquez l'ID du rendez-vous ou connectez-vous pour voir vos RDV.";
    } elseif (preg_match('/disponibilit|créneau|créneaux|heure/', $lc)) {
        $reply = "Pour vérifier les créneaux disponibles, sélectionnez un médecin sur l'interface 'Prise de Rendez-vous' et choisissez une date.";
    } elseif (preg_match('/contact|aide|support/', $lc)) {
        $reply = "Contact support: support@medirdv.com ou +33 1 23 45 67 89.";
    } else {
        // Réponse générique
        $reply = "Désolé, je n'ai pas compris. Vous pouvez demander: 'Prochains rendez-vous', 'Annuler RDV', 'Disponibilités' ou 'Contact'.";
    }

    sendResponse(true, ['reply' => $reply], 'OK');

} catch (Exception $e) {
    sendResponse(false, [], 'Erreur serveur: ' . $e->getMessage());
}
