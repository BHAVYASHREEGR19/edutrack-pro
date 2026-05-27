<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    try {
        $stmt = $pdo->prepare("SELECT * FROM mentors");
        $stmt->execute();
        $mentors = $stmt->fetchAll();
        echo json_encode($mentors);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
} elseif ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"), true);
    $name = $data['name'] ?? '';
    $department = $data['department'] ?? '';
    $email = $data['email'] ?? '';
    $password = $data['password'] ?? 'mentor123';

    if (empty($name) || empty($department) || empty($email)) {
        http_response_code(400);
        echo json_encode(["error" => "Name, Department and Email required"]);
        exit;
    }

    try {
        $pdo->beginTransaction();
        
        // Check if email exists
        $stmtCheck = $pdo->prepare("SELECT id FROM users WHERE email = ?");
        $stmtCheck->execute([$email]);
        if ($stmtCheck->fetch()) {
            throw new Exception("This email is already registered to another account.");
        }

        // 1. Create User
        $stmtUser = $pdo->prepare("INSERT INTO users (email, password, role) VALUES (?, ?, 'mentor')");
        $stmtUser->execute([$email, $password]);
        $user_id = $pdo->lastInsertId();

        // 2. Create Mentor linked to User
        $stmt = $pdo->prepare("INSERT INTO mentors (user_id, name, department) VALUES (?, ?, ?)");
        $stmt->execute([$user_id, $name, $department]);
        
        $pdo->commit();
        echo json_encode(["success" => true]);
    } catch (Exception $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        http_response_code(400); // Changed to 400 for user errors
        echo json_encode(["error" => $e->getMessage()]);
    }
} elseif ($method === 'DELETE') {
    $id = $_GET['id'] ?? null;
    if (!$id) {
        http_response_code(400);
        echo json_encode(["error" => "Mentor ID required"]);
        exit;
    }

    try {
        // Get user_id before deleting
        $stmt = $pdo->prepare("SELECT user_id FROM mentors WHERE id = ?");
        $stmt->execute([$id]);
        $mentor = $stmt->fetch();

        $pdo->beginTransaction();
        $pdo->prepare("DELETE FROM mentors WHERE id = ?")->execute([$id]);
        if ($mentor && $mentor['user_id']) {
            $pdo->prepare("DELETE FROM users WHERE id = ?")->execute([$mentor['user_id']]);
        }
        $pdo->commit();
        echo json_encode(["success" => true]);
    } catch (Exception $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
}
?>
