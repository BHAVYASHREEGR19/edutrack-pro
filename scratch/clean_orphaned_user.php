<?php
require_once 'api/config.php';
try {
    // 1. Find the user ID for sara@gmail.com
    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute(['sara@gmail.com']);
    $user = $stmt->fetch();
    
    if ($user) {
        $userId = $user['id'];
        
        // 2. See if any mentor is using this userId
        $stmtMentor = $pdo->prepare("SELECT id FROM mentors WHERE user_id = ?");
        $stmtMentor->execute([$userId]);
        $mentor = $stmtMentor->fetch();
        
        // 3. If no mentor is using it, delete the user (orphaned)
        if (!$mentor) {
            $pdo->prepare("DELETE FROM users WHERE id = ?")->execute([$userId]);
            echo "Successfully deleted orphaned user sara@gmail.com (ID: $userId).";
        } else {
            echo "User sara@gmail.com is still linked to mentor ID: " . $mentor['id'] . ". No action taken.";
        }
    } else {
        echo "User sara@gmail.com not found in database.";
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
