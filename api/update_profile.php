<?php
require_once 'config.php';

$data = json_decode(file_get_contents("php://input"), true);

if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(400);
    echo json_encode(["error" => "Invalid JSON: " . json_last_error_msg() . ". The image might be too large for the server's PHP configuration."]);
    exit;
}

if (!$data || !isset($data['userId'])) {
    http_response_code(400);
    echo json_encode(["error" => "User ID required"]);
    exit;
}

$userId = $data['userId'];
unset($data['userId']);

// Check if email should be updated in users table
$email = $data['email'] ?? null;
// We keep email in students table for display if needed, but it should match users
// Actually, let's just update both if email is present.

try {
    // Increase limits for large image uploads
    ini_set('upload_max_filesize', '10M');
    ini_set('post_max_size', '10M');
    ini_set('memory_limit', '256M');
    ini_set('max_execution_time', '300');

    $pdo->beginTransaction();

    // Get current available columns to avoid errors
    $stmtCols = $pdo->query("DESCRIBE students");
    $dbCols = $stmtCols->fetchAll(PDO::FETCH_COLUMN);

    if ($email) {
        $stmt = $pdo->prepare("UPDATE users SET email = ? WHERE id = ?");
        $stmt->execute([$email, $userId]);
    }

    $allowedColumns = [
        'name', 'roll_no', 'department', 'mentor_id', 'address', 'dob', 
        'gender', 'religion', 'mobile_no', 'father_name', 'father_occupation', 
        'father_income', 'father_mobile', 'father_email', 'mother_name', 
        'mother_occupation', 'mother_income', 'mother_mobile', 'mother_email', 
        'profile_image', 'admission_year', 'batch'
    ];

    $setParts = [];
    $params = [];
    foreach ($data as $key => $value) {
        if (in_array($key, $allowedColumns) && in_array($key, $dbCols)) {
            $setParts[] = "$key = ?";
            $params[] = $value;
        }
    }
    
    if (!empty($setParts)) {
        $params[] = $userId;
        $sql = "UPDATE students SET " . implode(", ", $setParts) . " WHERE user_id = ?";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
    }

    $pdo->commit();
    echo json_encode(["success" => true]);
} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode(["error" => $e->getMessage()]);
}
?>
