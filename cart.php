<?php
session_start();
header('Content-Type: application/json');

$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : null;

if (!isset($_SESSION['cart'])) {
    $_SESSION['cart'] = array();
}

function findIndex($cart, $id) {
    foreach ($cart as $i => $it) {
        if (isset($it['id']) && $it['id'] === $id) return $i;
    }
    return -1;
}

if ($method === 'GET') {
    echo json_encode(array('success' => true, 'cart' => $_SESSION['cart']));
    exit;
}

$body = json_decode(file_get_contents('php://input'), true) ?: array();

if ($action === 'add') {
    $id = isset($body['id']) ? $body['id'] : null;
    if (!$id) { echo json_encode(array('success'=>false,'error'=>'missing id')); exit; }
    $idx = findIndex($_SESSION['cart'], $id);
    $qty = isset($body['qty']) ? intval($body['qty']) : 1;
    if ($idx >= 0) {
        $_SESSION['cart'][$idx]['qty'] += $qty;
    } else {
        $_SESSION['cart'][] = array(
            'id' => $id,
            'name' => isset($body['name']) ? $body['name'] : '',
            'price' => isset($body['price']) ? floatval($body['price']) : 0,
            'qty' => $qty,
            'image' => isset($body['image']) ? $body['image'] : ''
        );
    }
    echo json_encode(array('success' => true, 'cart' => $_SESSION['cart']));
    exit;
}

if ($action === 'update') {
    $id = isset($body['id']) ? $body['id'] : null;
    $qty = isset($body['qty']) ? intval($body['qty']) : null;
    if (!$id || $qty === null) { echo json_encode(array('success'=>false,'error'=>'missing params')); exit; }
    $idx = findIndex($_SESSION['cart'], $id);
    if ($idx >= 0) {
        if ($qty <= 0) array_splice($_SESSION['cart'], $idx, 1);
        else $_SESSION['cart'][$idx]['qty'] = $qty;
    }
    echo json_encode(array('success' => true, 'cart' => $_SESSION['cart']));
    exit;
}

if ($action === 'remove') {
    $id = isset($body['id']) ? $body['id'] : null;
    if (!$id) { echo json_encode(array('success'=>false,'error'=>'missing id')); exit; }
    $idx = findIndex($_SESSION['cart'], $id);
    if ($idx >= 0) array_splice($_SESSION['cart'], $idx, 1);
    echo json_encode(array('success' => true, 'cart' => $_SESSION['cart']));
    exit;
}

// unknown action
echo json_encode(array('success'=>false,'error'=>'unknown action'));

?>
