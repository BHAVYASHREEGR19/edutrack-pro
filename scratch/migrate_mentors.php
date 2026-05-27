<?php
require_once 'api/config.php';
try {
    $pdo->exec("ALTER TABLE marks ADD COLUMN mentor_feedback VARCHAR(255) DEFAULT NULL");
    echo "Marks table updated with mentor_feedback column.";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
