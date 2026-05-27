<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    try {
        $stmt = $pdo->prepare("SELECT * FROM announcements ORDER BY date DESC");
        $stmt->execute();
        $announcements = $stmt->fetchAll();
        echo json_encode($announcements);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
} elseif ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"), true);
    $title = $data['title'] ?? '';
    $content = $data['content'] ?? '';
    $type = $data['type'] ?? 'academic';
    $date = date('Y-m-d');

    if (empty($title) || empty($content)) {
        http_response_code(400);
        echo json_encode(["error" => "Title and Content required"]);
        exit;
    }

    try {
        $stmt = $pdo->prepare("INSERT INTO announcements (title, content, date, type) VALUES (?, ?, ?, ?)");
        $stmt->execute([$title, $content, $date, $type]);
        echo json_encode(["success" => true]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
}
?>
