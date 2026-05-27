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

if (empty($email) || empty($password)) {
    http_response_code(400);
    echo json_encode(["error" => "Missing credentials"]);
    exit;
}

try {
    $stmt = $pdo->prepare("SELECT * FROM users WHERE email = ? AND password = ?");
    $stmt->execute([$email, $password]);
    $user = $stmt->fetch();

    if ($user) {
        $profile = null;
        if ($user['role'] === 'student' || $user['role'] === 'parent') {
            $student_id_to_fetch = ($user['role'] === 'parent') ? $user['parent_student_id'] : $user['id'];
            
            $query = ($user['role'] === 'parent') 
                ? "SELECT s.*, m.name AS mentor_name, m.user_id AS mentor_user_id FROM students s LEFT JOIN mentors m ON s.mentor_id = m.id WHERE s.id = ?"
                : "SELECT s.*, m.name AS mentor_name, m.user_id AS mentor_user_id FROM students s LEFT JOIN mentors m ON s.mentor_id = m.id WHERE s.user_id = ?";
                
            $stmt = $pdo->prepare($query);
            $stmt->execute([$student_id_to_fetch]);
            $profile = $stmt->fetch();

            if (!$profile && $user['role'] === 'student') {
                // Auto-create missing student record for students only
                $stmtInsert = $pdo->prepare("INSERT INTO students (user_id, name, roll_no, department, admission_year, batch) VALUES (?, ?, ?, ?, ?, ?)");
                $stmtInsert->execute([$user['id'], 'New Student', 'TBD', 'TBD', '2023', 'B-2023/27']);
                
                // Fetch again
                $stmt->execute([$user['id']]);
                $profile = $stmt->fetch();
            }
        } elseif ($user['role'] === 'mentor') {
            $stmt = $pdo->prepare("SELECT * FROM mentors WHERE user_id = ?");
            $stmt->execute([$user['id']]);
            $profile = $stmt->fetch();
        }

        echo json_encode([
            "success" => true, 
            "user" => [
                "id" => $user['id'], 
                "email" => $user['email'], 
                "role" => $user['role'],
                "parent_student_id" => $user['parent_student_id'] ?? null
            ], 
            "profile" => $profile
        ]);
    } else {
        http_response_code(401);
        echo json_encode(["error" => "Invalid credentials"]);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["error" => $e->getMessage()]);
}
?>
