<?php
require_once 'config.php';

$data = json_decode(file_get_contents("php://input"), true);

if (!$data) {
    http_response_code(400);
    echo json_encode(["error" => "No data provided"]);
    exit;
}

$email = $data['email'] ?? '';
$password = $data['password'] ?? '';
$role = $data['role'] ?? '';
$name = $data['name'] ?? '';
$roll_no = $data['roll_no'] ?? '';
$department = $data['department'] ?? '';

if (empty($email) || empty($password) || empty($role)) {
    http_response_code(400);
    echo json_encode(["error" => "Missing required fields"]);
    exit;
}

try {
    $pdo->beginTransaction();

    $stmt = $pdo->prepare("INSERT INTO users (email, password, role) VALUES (?, ?, ?)");
    // In a real project, use password_hash. For now, matching the original Logic.
    $stmt->execute([$email, $password, $role]);
    $userId = $pdo->lastInsertId();

    $mobile_no = $data['mobile_no'] ?? null;

    if ($role === 'student') {
        $stmt = $pdo->prepare("INSERT INTO students (user_id, name, roll_no, department, mobile_no) VALUES (?, ?, ?, ?, ?)");
        $stmt->execute([$userId, $name, $roll_no, $department, $mobile_no]);
    } elseif ($role === 'mentor') {
        $stmt = $pdo->prepare("INSERT INTO mentors (user_id, name, department) VALUES (?, ?, ?)");
        $stmt->execute([$userId, $name, $department]);
    }

    $pdo->commit();
    echo json_encode(["success" => true, "userId" => $userId]);
} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(400);
    echo json_encode(["error" => $e->getMessage()]);
}
?>
