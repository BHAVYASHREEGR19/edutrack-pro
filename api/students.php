<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    try {
        if (isset($_GET['mentor_user_id'])) {
            $stmt = $pdo->prepare("
                SELECT s.*, u.email, m.name as mentor_name, 
                (SELECT COUNT(*) FROM attendance a WHERE a.student_id = s.id AND a.status = 1) as present_count,
                (SELECT COUNT(*) FROM attendance a WHERE a.student_id = s.id) as total_count
                FROM students s
                LEFT JOIN users u ON s.user_id = u.id
                JOIN mentors m ON s.mentor_id = m.id
                WHERE m.user_id = ?
            ");
            $stmt->execute([$_GET['mentor_user_id']]);
        } else {
            $stmt = $pdo->prepare("
                SELECT s.*, u.email, m.name as mentor_name, 
                (SELECT COUNT(*) FROM attendance a WHERE a.student_id = s.id AND a.status = 1) as present_count,
                (SELECT COUNT(*) FROM attendance a WHERE a.student_id = s.id) as total_count
                FROM students s
                LEFT JOIN users u ON s.user_id = u.id
                LEFT JOIN mentors m ON s.mentor_id = m.id
            ");
            $stmt->execute();
        }
        $students = $stmt->fetchAll();
        echo json_encode($students);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
} elseif ($method === 'POST') {
    // Assign Mentor logic
    $data = json_decode(file_get_contents("php://input"), true);
    $studentId = $data['studentId'] ?? null;
    $mentorId = $data['mentorId'] ?? null;

    if (!$studentId || !$mentorId) {
        http_response_code(400);
        echo json_encode(["error" => "Student ID and Mentor ID required"]);
        exit;
    }

    try {
        $stmt = $pdo->prepare("UPDATE students SET mentor_id = ? WHERE id = ?");
        $stmt->execute([$mentorId, $studentId]);
        echo json_encode(["success" => true]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
} elseif ($method === 'PUT') {
    $data = json_decode(file_get_contents("php://input"), true);
    $id = $data['id'] ?? null;
    if (!$id) {
        http_response_code(400);
        echo json_encode(["error" => "Student ID required"]);
        exit;
    }
    try {
        $pdo->beginTransaction();
        $stmt = $pdo->prepare("UPDATE students SET name = ?, roll_no = ?, department = ?, mobile_no = ? WHERE id = ?");
        $stmt->execute([$data['name'], $data['roll_no'], $data['department'], $data['mobile_no'] ?? null, $id]);
        
        if (!empty($data['email'])) {
            $stmt = $pdo->prepare("SELECT user_id FROM students WHERE id = ?");
            $stmt->execute([$id]);
            $student = $stmt->fetch();
            if ($student) {
                $stmt = $pdo->prepare("UPDATE users SET email = ? WHERE id = ?");
                $stmt->execute([$data['email'], $student['user_id']]);
            }
        }
        $pdo->commit();
        echo json_encode(["success" => true]);
    } catch(Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
} elseif ($method === 'DELETE') {
    $id = $_GET['id'] ?? null;
    if (!$id) {
        http_response_code(400);
        echo json_encode(["error" => "Student ID required"]);
        exit;
    }
    try {
        // Also need to get user_id to delete from users table
        $stmt = $pdo->prepare("SELECT user_id FROM students WHERE id = ?");
        $stmt->execute([$id]);
        $student = $stmt->fetch();
        
        if ($student) {
            $pdo->beginTransaction();
            $pdo->prepare("DELETE FROM students WHERE id = ?")->execute([$id]);
            $pdo->prepare("DELETE FROM users WHERE id = ?")->execute([$student['user_id']]);
            $pdo->commit();
            echo json_encode(["success" => true]);
        } else {
            http_response_code(404);
            echo json_encode(["error" => "Student not found"]);
        }
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
}
?>
