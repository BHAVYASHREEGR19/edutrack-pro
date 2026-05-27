<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    if (!isset($_GET['user1']) || !isset($_GET['user2'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing User IDs']);
        exit;
    }

    $u1 = $_GET['user1'];
    $u2 = $_GET['user2'];

    // Mark messages as read if receiver is user1
    $stmtRead = $pdo->prepare("UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ?");
    $stmtRead->execute([$u2, $u1]);

    $stmt = $pdo->prepare("SELECT * FROM messages WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?) ORDER BY timestamp ASC");
    $stmt->execute([$u1, $u2, $u2, $u1]);
    echo json_encode($stmt->fetchAll());
}

elseif ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"), true);
    if (!isset($data['sender_id'], $data['receiver_id'], $data['content'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing required fields']);
        exit;
    }

    $stmt = $pdo->prepare("INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)");
    if ($stmt->execute([$data['sender_id'], $data['receiver_id'], $data['content']])) {
        echo json_encode(['message' => 'Message sent']);
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'Failed to send message']);
    }
}
?>
