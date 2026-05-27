<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $studentId = $_GET['student_id'] ?? null;
    $placementId = $_GET['placement_id'] ?? null;

    try {
        if ($placementId) {
            // Get applicants for a specific placement
            $stmt = $pdo->prepare("
                SELECT pa.*, s.name, s.roll_no, s.department 
                FROM placement_applications pa 
                JOIN students s ON pa.student_id = s.id 
                WHERE pa.placement_id = ?
            ");
            $stmt->execute([$placementId]);
            echo json_encode($stmt->fetchAll());
        } elseif ($studentId) {
            // Get placements with student application status
            $stmt = $pdo->prepare("
                SELECT p.*, pa.status as application_status, pa.id as application_id
                FROM placements p
                LEFT JOIN placement_applications pa ON p.id = pa.placement_id AND pa.student_id = ?
                ORDER BY p.created_at DESC
            ");
            $stmt->execute([$studentId]);
            echo json_encode($stmt->fetchAll());
        } else {
            // Get all placements (for college/mentor)
            $stmt = $pdo->query("SELECT * FROM placements ORDER BY created_at DESC");
            echo json_encode($stmt->fetchAll());
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
} elseif ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"), true);
    $action = $data['action'] ?? '';

    try {
        if ($action === 'create_placement') {
            $stmt = $pdo->prepare("INSERT INTO placements (company_name, job_role, package, deadline, interview_date, eligibility_criteria) VALUES (?, ?, ?, ?, ?, ?)");
            $stmt->execute([
                $data['company_name'],
                $data['job_role'],
                $data['package'],
                $data['deadline'],
                $data['interview_date'],
                $data['eligibility_criteria']
            ]);
            echo json_encode(["success" => true, "id" => $pdo->lastInsertId()]);
        } elseif ($action === 'apply') {
            // Check if already applied
            $checkStmt = $pdo->prepare("SELECT id FROM placement_applications WHERE placement_id = ? AND student_id = ?");
            $checkStmt->execute([$data['placement_id'], $data['student_id']]);
            if ($checkStmt->fetch()) {
                http_response_code(400);
                echo json_encode(["error" => "Already applied"]);
                exit;
            }
            
            $stmt = $pdo->prepare("INSERT INTO placement_applications (placement_id, student_id) VALUES (?, ?)");
            $stmt->execute([$data['placement_id'], $data['student_id']]);
            echo json_encode(["success" => true]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Invalid action"]);
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
} elseif ($method === 'PUT') {
    // Update application status
    $data = json_decode(file_get_contents("php://input"), true);
    try {
        $stmt = $pdo->prepare("UPDATE placement_applications SET status = ? WHERE id = ?");
        $stmt->execute([$data['status'], $data['application_id']]);
        echo json_encode(["success" => true]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
} elseif ($method === 'DELETE') {
    $id = $_GET['id'] ?? null;
    if ($id) {
        try {
            $stmt = $pdo->prepare("DELETE FROM placements WHERE id = ?");
            $stmt->execute([$id]);
            echo json_encode(["success" => true]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(["error" => $e->getMessage()]);
        }
    }
}
?>
