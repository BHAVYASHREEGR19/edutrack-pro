<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // If student_id is provided, filter by it.
    if (isset($_GET['student_id'])) {
        $stmt = $pdo->prepare("SELECT * FROM leaves WHERE student_id = ? ORDER BY request_date DESC");
        $stmt->execute([$_GET['student_id']]);
    } 
    // If mentor_user_id is provided, filter by students assigned to that mentor.
    elseif (isset($_GET['mentor_user_id'])) {
        $stmt = $pdo->prepare("
            SELECT l.*, s.name as student_name, s.roll_no 
            FROM leaves l 
            JOIN students s ON l.student_id = s.id 
            JOIN mentors m ON s.mentor_id = m.id
            WHERE m.user_id = ?
            ORDER BY l.request_date DESC
        ");
        $stmt->execute([$_GET['mentor_user_id']]);
    }
    // Else return all for college admin.
    else {
        $stmt = $pdo->query("SELECT l.*, s.name as student_name, s.roll_no FROM leaves l JOIN students s ON l.student_id = s.id ORDER BY l.request_date DESC");
    }
    echo json_encode($stmt->fetchAll());
} 

elseif ($method === 'POST') {
    try {
        $data = json_decode(file_get_contents("php://input"), true);
        if (!isset($data['student_id'], $data['start_date'], $data['end_date'], $data['reason'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Missing required fields']);
            exit;
        }

        $stmt = $pdo->prepare("INSERT INTO leaves (student_id, start_date, end_date, reason, attachment) VALUES (?, ?, ?, ?, ?)");
        if ($stmt->execute([$data['student_id'], $data['start_date'], $data['end_date'], $data['reason'], $data['attachment'] ?? null])) {
            echo json_encode(['message' => 'Leave request submitted successfully']);
        } else {
            http_response_code(500);
            echo json_encode(['error' => 'Failed to submit leave request']);
        }
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

elseif ($method === 'PUT') {
    try {
        $data = json_decode(file_get_contents("php://input"), true);
        if (!isset($data['id'], $data['status'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Missing ID or Status']);
            exit;
        }

        $stmt = $pdo->prepare("UPDATE leaves SET status = ? WHERE id = ?");
        if ($stmt->execute([$data['status'], $data['id']])) {
            echo json_encode(['message' => 'Leave status updated']);
        } else {
            http_response_code(500);
            echo json_encode(['error' => 'Failed to update leave status']);
        }
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}
?>
