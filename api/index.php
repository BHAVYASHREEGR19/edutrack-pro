<?php
require_once 'config.php';

// Enable error reporting for debugging (Remove in production)
error_reporting(E_ALL);
ini_set('display_errors', 1);

$requestUri = $_SERVER['REQUEST_URI'];
$scriptName = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME']));
// Ensure $scriptName ends with a slash if not empty
$scriptName = rtrim($scriptName, '/') . '/';

// Get the path relative to the api/ directory
$path = parse_url($requestUri, PHP_URL_PATH);
$path = str_replace($scriptName, '', $path);
$path = trim($path, '/');

$method = $_SERVER['REQUEST_METHOD'];

// Add a health check route
if ($path === 'health') {
    echo json_encode(["status" => "ok", "path" => $path, "script" => $scriptName]);
    exit;
}

// Route mapping
if ($path === 'login' && $method === 'POST') {
    include 'login.php';
} elseif ($path === 'register' && $method === 'POST') {
    include 'register.php';
} elseif (preg_match('/^student\/(\d+)\/attendance$/', $path, $matches) && $method === 'GET') {
    $_GET['userId'] = $matches[1];
    include 'attendance.php';
} elseif (preg_match('/^student\/(\d+)\/profile$/', $path, $matches) && $method === 'GET') {
    $_GET['userId'] = $matches[1];
    include 'student_profile.php';
} elseif ($path === 'student/profile/update' && $method === 'POST') {
    include 'update_profile.php';
} elseif ($path === 'attendance/mark' && $method === 'POST') {
    include 'attendance.php';
} elseif ($path === 'college/students' && $method === 'GET') {
    include 'students.php';
} elseif ($path === 'students') {
    include 'students.php';
} elseif ($path === 'college/assign-mentor' && $method === 'POST') {
    include 'students.php';
} elseif ($path === 'mentors') {
    include 'mentors.php';
} elseif ($path === 'timetable') {
    include 'timetable.php';
} elseif (preg_match('/^timetable\/(\d+)$/', $path, $matches) && $method === 'DELETE') {
    $_GET['id'] = $matches[1];
    include 'timetable.php';
} elseif ($path === 'announcements') {
    include 'announcements.php';
} elseif ($path === 'marks') {
    include 'marks.php';
} elseif ($path === 'leaves') {
    include 'leaves.php';
} elseif ($path === 'messages') {
    include 'messages.php';
} else {
    http_response_code(404);
    echo json_encode(["error" => "Route not found: $path", "request_uri" => $requestUri, "script_name" => $scriptName]);
}
?>
