<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json");

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

try {
    if ($method === 'GET') {
        if (isset($_GET['student_id'])) {
            $student_id = $_GET['student_id'];
            $stmt = $pdo->prepare("SELECT * FROM marks WHERE student_id = ? ORDER BY semester DESC, date_recorded DESC");
            $stmt->execute([$student_id]);
            echo json_encode($stmt->fetchAll());
        } elseif (isset($_GET['mentor_user_id'])) {
            $mentor_user_id = $_GET['mentor_user_id'];
            $stmt = $pdo->prepare("
                SELECT m.*, s.name as student_name, s.roll_no 
                FROM marks m 
                JOIN students s ON m.student_id = s.id 
                JOIN mentors mn ON s.mentor_id = mn.id
                WHERE mn.user_id = ?
                ORDER BY s.name, m.semester
            ");
            $stmt->execute([$mentor_user_id]);
            echo json_encode($stmt->fetchAll());
        } else {
            // Fetch all marks grouped by student (for college admin)
            $stmt = $pdo->query("SELECT m.*, s.name as student_name, s.roll_no FROM marks m JOIN students s ON m.student_id = s.id ORDER BY s.name, m.semester");
            echo json_encode($stmt->fetchAll());
        }
    } elseif ($method === 'POST') {
        $data = json_decode(file_get_contents('php://input'), true);

        if (!$data) {
            echo json_encode(['error' => 'Invalid input']);
            exit;
        }

        $stmt = $pdo->prepare("INSERT INTO marks (student_id, subject, marks_obtained, total_marks, exam_type, semester) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $data['student_id'],
            $data['subject'],
            $data['marks_obtained'],
            $data['total_marks'] ?? 100,
            $data['exam_type'] ?? 'Regular',
            $data['semester'] ?? 1
        ]);
        echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()]);
        } elseif ($method === 'PUT') {
        $data = json_decode(file_get_contents('php://input'), true);
        if (!isset($data['id']) || !isset($data['mentor_feedback'])) {
            echo json_encode(['error' => 'ID and feedback required']);
            exit;
        }
        $stmt = $pdo->prepare("UPDATE marks SET mentor_feedback = ? WHERE id = ?");
        $stmt->execute([$data['mentor_feedback'], $data['id']]);
        echo json_encode(['success' => true]);
    } elseif ($method === 'DELETE') {
        if (isset($_GET['id'])) {
            $stmt = $pdo->prepare("DELETE FROM marks WHERE id = ?");
            $stmt->execute([$_GET['id']]);
            echo json_encode(['success' => true]);
        }
    }
} catch (PDOException $e) {
    echo json_encode(['error' => $e->getMessage()]);
}
?>
