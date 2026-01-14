<?php
/**
 * Available Slots API
 */

header('Content-Type: application/json; charset=utf-8');
require_once('../../config.php');
require_once('../../includes/functions.php');

$doctor_id = isset($_GET['doctor_id']) ? intval($_GET['doctor_id']) : 0;
$date = isset($_GET['date']) ? $_GET['date'] : '';

if (empty($doctor_id) || empty($date)) {
    sendResponse(false, [], 'Données manquantes');
}

try {
    // Récupérer le jour de la semaine
    $day_of_week = [
        0 => 'dimanche', 1 => 'lundi', 2 => 'mardi', 3 => 'mercredi',
        4 => 'jeudi', 5 => 'vendredi', 6 => 'samedi'
    ];
    
    $date_obj = new DateTime($date);
    $day_name = $day_of_week[$date_obj->format('w')];
    
    // Récupérer les disponibilités du médecin pour ce jour
    $stmt = $connection->prepare("
        SELECT heure_debut, heure_fin, nombre_slots_disponibles
        FROM disponibilites_medecin
        WHERE id_medecin = ? AND jour_semaine = ?
    ");
    
    $stmt->bind_param("is", $doctor_id, $day_name);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $slots = [];
    
    while ($availability = $result->fetch_assoc()) {
        $start = strtotime($availability['heure_debut']);
        $end = strtotime($availability['heure_fin']);
        
        // Récupérer la durée de consultation du médecin
        $stmt2 = $connection->prepare("SELECT duree_consultation_minutes FROM medecins WHERE id_medecin = ?");
        $stmt2->bind_param("i", $doctor_id);
        $stmt2->execute();
        $med = $stmt2->get_result()->fetch_assoc();
        $duration = $med['duree_consultation_minutes'] * 60;
        
        // Créer les créneaux
        while ($start + $duration <= $end) {
            $time_str = date('H:i', $start);
            
            // Vérifier si le créneau n'est pas déjà réservé
            $stmt3 = $connection->prepare("
                SELECT COUNT(*) as count FROM rendez_vous
                WHERE id_medecin = ? AND date_rendez_vous = ? 
                AND heure_debut = ? AND statut IN ('confirmé', 'en_attente')
            ");
            
            $stmt3->bind_param("iss", $doctor_id, $date, $time_str);
            $stmt3->execute();
            $check = $stmt3->get_result()->fetch_assoc();
            
            if ($check['count'] == 0) {
                $slots[] = ['time' => $time_str];
            }
            
            $start += $duration;
        }
    }
    
    sendResponse(true, ['slots' => $slots], 'Créneaux disponibles');
    
} catch (Exception $e) {
    sendResponse(false, [], 'Erreur serveur: ' . $e->getMessage());
}
