<?php
/**
 * Script CLI pour envoyer des rappels 24h avant les rendez-vous
 * À exécuter via cron / planificateur (PHP CLI)
 */

require_once(__DIR__ . '/../../config.php');
require_once(__DIR__ . '/../includes/functions.php');

// Plage de rappel: maintenant -> +24h
$now = new DateTime();
$end = (new DateTime())->modify('+24 hours');

$startStr = $now->format('Y-m-d H:i:s');
$endStr = $end->format('Y-m-d H:i:s');

try {
    $stmt = $connection->prepare(
        "SELECT rv.id_rendez_vous, rv.id_patient, rv.id_medecin, rv.date_rendez_vous, rv.heure_debut
         FROM rendez_vous rv
         WHERE CONCAT(rv.date_rendez_vous, ' ', rv.heure_debut) BETWEEN ? AND ?
         AND rv.statut IN ('confirmé','confirme','confirmed')"
    );

    $stmt->bind_param('ss', $startStr, $endStr);
    $stmt->execute();
    $result = $stmt->get_result();

    $count = 0;
    while ($rv = $result->fetch_assoc()) {
        $appointmentId = $rv['id_rendez_vous'];
        $patientId = $rv['id_patient'];

        // Vérifier qu'on n'a pas déjà envoyé un rappel pour ce rendez-vous
        $chk = $connection->prepare("SELECT COUNT(*) as c FROM notifications WHERE id_rendez_vous = ? AND type_notification = 'reminder'");
        $chk->bind_param('i', $appointmentId);
        $chk->execute();
        $already = $chk->get_result()->fetch_assoc();

        if ($already['c'] > 0) {
            continue;
        }

        // Composer le message
        $dt = $rv['date_rendez_vous'] . ' ' . $rv['heure_debut'];
        $readable = formatDateTime($dt);
        $title = 'Rappel de rendez-vous';
        $message = "Vous avez un rendez-vous prévu le $readable. Merci de vous présenter à l'heure.";

        // Envoyer la notification (app + email + sms si possible)
        sendNotification($connection, $patientId, $appointmentId, $title, $message, ['notification_app','email','sms']);
        $count++;
    }

    echo "Rappels envoyés: $count\n";

} catch (Exception $e) {
    echo "Erreur lors de l'envoi des rappels: " . $e->getMessage() . "\n";
    exit(1);
}

return 0;
