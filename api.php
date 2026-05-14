<?php
// api.php - Central API for the Diet Planner
header('Content-Type: application/json');
require_once 'db.php';
session_start();

$action = $_GET['action'] ?? '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);

    if ($action === 'signup') {
        $user = $data['username'];
        $pass = password_hash($data['password'], PASSWORD_DEFAULT);

        try {
            $stmt = $pdo->prepare("INSERT INTO users (username, password) VALUES (?, ?)");
            $stmt->execute([$user, $pass]);
            echo json_encode(['success' => true, 'message' => 'User created']);
        } catch (Exception $e) {
            echo json_encode(['success' => false, 'message' => 'Username already exists']);
        }
    }

    if ($action === 'login') {
        $user = $data['username'];
        $pass = $data['password'];

        $stmt = $pdo->prepare("SELECT * FROM users WHERE username = ?");
        $stmt->execute([$user]);
        $userData = $stmt->fetch();

        if ($userData && password_verify($pass, $userData['password'])) {
            $_SESSION['user_id'] = $userData['id'];
            $_SESSION['username'] = $userData['username'];
            echo json_encode(['success' => true, 'username' => $userData['username']]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Invalid credentials']);
        }
    }

    if ($action === 'save_report') {
        if (!isset($_SESSION['user_id'])) die(json_encode(['success' => false]));
        
        $stmt = $pdo->prepare("INSERT INTO reports (user_id, date, weight, bmi, status) VALUES (?, ?, ?, ?, ?)");
        $stmt->execute([$_SESSION['user_id'], $data['date'], $data['weight'], $data['bmi'], $data['status']]);
        echo json_encode(['success' => true]);
    }

    if ($action === 'save_meal') {
        if (!isset($_SESSION['user_id'])) die(json_encode(['success' => false]));
        
        $stmt = $pdo->prepare("INSERT INTO meals (user_id, date, type, item, calories) VALUES (?, ?, ?, ?, ?)");
        $stmt->execute([$_SESSION['user_id'], $data['date'], $data['type'], $data['item'], $data['calories']]);
        echo json_encode(['success' => true]);
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if ($action === 'get_reports') {
        if (!isset($_SESSION['user_id'])) die(json_encode([]));
        $stmt = $pdo->prepare("SELECT * FROM reports WHERE user_id = ? ORDER BY id ASC");
        $stmt->execute([$_SESSION['user_id']]);
        echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    if ($action === 'get_meals') {
        if (!isset($_SESSION['user_id'])) die(json_encode([]));
        $stmt = $pdo->prepare("SELECT * FROM meals WHERE user_id = ? ORDER BY id DESC");
        $stmt->execute([$_SESSION['user_id']]);
        echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    if ($action === 'logout') {
        session_destroy();
        echo json_encode(['success' => true]);
    }
}
?>
