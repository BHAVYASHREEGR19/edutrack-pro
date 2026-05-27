<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // Fetch attendance for a student or mentor
    $userId = $_GET['userId'] ?? null;
    $mentorUserId = $_GET['mentor_user_id'] ?? null;
    
    if (!$userId && !$mentorUserId) {
        http_response_code(400);
        echo json_encode(["error" => "User ID or Mentor User ID required"]);
        exit;
    }

    try {
        if ($mentorUserId) {
            $stmt = $pdo->prepare("
                SELECT a.*, t.subject, t.day, t.start_time 
                FROM attendance a
                JOIN timetable t ON a.timetable_id = t.id
                JOIN students s ON a.student_id = s.id
                JOIN mentors m ON s.mentor_id = m.id
                WHERE m.user_id = ?
                ORDER BY a.date DESC
            ");
            $stmt->execute([$mentorUserId]);
            $attendance = $stmt->fetchAll();
            echo json_encode($attendance);
            exit;
        }

        $stmt = $pdo->prepare("SELECT id FROM students WHERE user_id = ?");
        $stmt->execute([$userId]);
        $student = $stmt->fetch();

        if (!$student) {
            http_response_code(404);
            echo json_encode(["error" => "Student not found"]);
            exit;
        }

        $stmt = $pdo->prepare("
            SELECT a.*, t.subject, t.day, t.start_time 
            FROM attendance a
            JOIN timetable t ON a.timetable_id = t.id
            WHERE a.student_id = ?
            ORDER BY a.date DESC
        ");
        $stmt->execute([$student['id']]);
        $attendance = $stmt->fetchAll();
        echo json_encode($attendance);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
} elseif ($method === 'POST') {
    // Mark attendance
    $data = json_decode(file_get_contents("php://input"), true);
    $userId = $data['userId'] ?? null;
    $timetableId = $data['timetableId'] ?? null;
    $date = $data['date'] ?? date('Y-m-d');
    $status = $data['status'] ?? 0;

    if (!$userId || !$timetableId) {
        http_response_code(400);
        echo json_encode(["error" => "User ID and Timetable ID required"]);
        exit;
    }

    try {
        $stmt = $pdo->prepare("SELECT id FROM students WHERE user_id = ?");
        $stmt->execute([$userId]);
        $student = $stmt->fetch();

        if (!$student) {
            http_response_code(404);
            echo json_encode(["error" => "Student not found"]);
            exit;
        }

        // Check if already marked
        $stmt = $pdo->prepare("SELECT id FROM attendance WHERE student_id = ? AND timetable_id = ? AND date = ?");
        $stmt->execute([$student['id'], $timetableId, $date]);
        $existing = $stmt->fetch();

        if ($existing) {
            $stmt = $pdo->prepare("UPDATE attendance SET status = ? WHERE id = ?");
            $stmt->execute([$status, $existing['id']]);
        } else {
            $stmt = $pdo->prepare("INSERT INTO attendance (student_id, timetable_id, date, status) VALUES (?, ?, ?, ?)");
            $stmt->execute([$student['id'], $timetableId, $date, $status]);
        }

        echo json_encode(["success" => true]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
}
?>
