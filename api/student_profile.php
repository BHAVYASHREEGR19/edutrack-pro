<?php
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['userId'])) {
    $userId = $_GET['userId'];
    
    try {
        $stmt = $pdo->prepare("
            SELECT s.*, m.name as mentor_name, m.user_id as mentor_user_id
            FROM students s 
            LEFT JOIN mentors m ON s.mentor_id = m.id 
            WHERE s.user_id = ?
        ");
        $stmt->execute([$userId]);
        $profile = $stmt->fetch();
        
        if (!$profile) {
            // Check if user exists and is a student
            $stmtUser = $pdo->prepare("SELECT role, email FROM users WHERE id = ?");
            $stmtUser->execute([$userId]);
            $userRow = $stmtUser->fetch();
            
            if ($userRow && $userRow['role'] === 'student') {
                // Auto-create missing student record
                $stmtInsert = $pdo->prepare("INSERT INTO students (user_id, name, roll_no, department, admission_year, batch) VALUES (?, ?, ?, ?, ?, ?)");
                $stmtInsert->execute([$userId, 'New Student', 'TBD', 'TBD', '2023', 'B-2023/27']);
                
                // Fetch again
                $stmt->execute([$userId]);
                $profile = $stmt->fetch();
            }
        }

        if ($profile) {
            echo json_encode($profile);
        } else {
            http_response_code(404);
            echo json_encode(["error" => "Profile not found"]);
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
}
?>
