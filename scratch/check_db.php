<?php
require_once 'api/config.php';
$stmt = $pdo->query('DESCRIBE marks');
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
