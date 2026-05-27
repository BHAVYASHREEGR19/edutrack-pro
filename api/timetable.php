<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    try {
        $stmt = $pdo->prepare("SELECT * FROM timetable");
        $stmt->execute();
        $timetable = $stmt->fetchAll();
        echo json_encode($timetable);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
} elseif ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"), true);
    $day = $data['day'] ?? '';
    $subject = $data['subject'] ?? '';
    $department = $data['department'] ?? '';
    $start_time = $data['start_time'] ?? '';
    $end_time = $data['end_time'] ?? '';

    if (empty($day) || empty($subject) || empty($department)) {
        http_response_code(400);
        echo json_encode(["error" => "Day, Subject and Department required"]);
        exit;
    }

    try {
        $stmt = $pdo->prepare("INSERT INTO timetable (day, subject, department, start_time, end_time) VALUES (?, ?, ?, ?, ?)");
        $stmt->execute([$day, $subject, $department, $start_time, $end_time]);
        echo json_encode(["success" => true]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
} elseif ($method === 'DELETE') {
    $id = $_GET['id'] ?? null;
    if (!$id) {
        http_response_code(400);
        echo json_encode(["error" => "ID required"]);
        exit;
    }

    try {
        $stmt = $pdo->prepare("DELETE FROM timetable WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(["success" => true]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
}
?>
