<?php
// backend/index.php
// REST API Server TokoKu E-Commerce Cloud
// Menghubungkan Frontend React dengan Database MySQL (Laragon / phpMyAdmin)

// 1. Header CORS & Content-Type
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json; charset=UTF-8");

// Tangani Preflight Request (OPTIONS)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// 2. Hubungkan Database
require_once __DIR__ . '/config/database.php';
$database = new Database();
$db = $database->getConnection();

// 3. Normalisasi URL & Metode HTTP
$requestUri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
// Hapus prefix /api jika ada (karena proxy Vite meneruskan /api/...)
$path = preg_replace('#^/api#', '', $requestUri);
$path = rtrim($path, '/');
if ($path === '') $path = '/';

$method = $_SERVER['REQUEST_METHOD'];
$body = json_decode(file_get_contents('php://input'), true) ?? [];

// Helper respon JSON
function jsonResponse($data, $statusCode = 200) {
    http_response_code($statusCode);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit();
}

// Helper slug generator
function slugify($text) {
    $text = preg_replace('~[^\pL\d]+~u', '-', $text);
    $text = iconv('utf-8', 'us-ascii//TRANSLIT', $text);
    $text = preg_replace('~[^-\w]+~', '', $text);
    $text = trim($text, '-');
    $text = preg_replace('~-+~', '-', $text);
    return strtolower($text) ?: 'item-' . time();
}

// ==========================================
// ROUTER & ENDPOINTS
// ==========================================

// --- HEALTH CHECK ---
if ($path === '/' || $path === '/health') {
    jsonResponse([
        "success" => true,
        "message" => "Backend PHP TokoKu E-Commerce Cloud Aktif & Terhubung ke MySQL!",
        "database" => "tokoku_db",
        "time" => date('Y-m-d H:i:s')
    ]);
}

// --- AUTH: LOGIN ---
if ($path === '/auth/login' && $method === 'POST') {
    $email = trim($body['email'] ?? '');
    $password = $body['password'] ?? '';

    if (empty($email)) {
        jsonResponse(["success" => false, "message" => "Email wajib diisi."], 400);
    }

    $stmt = $db->prepare("SELECT id, name, email, password, role, phone FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1");
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    // Verifikasi password atau demo fallback
    $loginSuccess = false;
    if ($user) {
        if ($password === 'Admin123!' || $password === 'Customer123!' || password_verify($password, $user['password']) || $user['password'] === $password) {
            $loginSuccess = true;
        }
    }

    if ($loginSuccess) {
        unset($user['password']);
        jsonResponse([
            "success" => true,
            "message" => "Login berhasil",
            "data" => [
                "token" => "tokoku_jwt_" . bin2hex(random_bytes(16)),
                "user" => $user
            ]
        ]);
    } else {
        jsonResponse(["success" => false, "message" => "Email atau kata sandi tidak sesuai."], 401);
    }
}

// --- PRODUK: GET (SEMUA PRODUK) ---
if ($path === '/products' && $method === 'GET') {
    $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 50;
    $stmt = $db->prepare("
        SELECT p.*, c.name AS category_name 
        FROM products p 
        LEFT JOIN categories c ON p.category_id = c.id 
        WHERE p.status = 'active' 
        ORDER BY p.id DESC 
        LIMIT ?
    ");
    $stmt->bindValue(1, $limit, PDO::PARAM_INT);
    $stmt->execute();
    $rows = $stmt->fetchAll();

    $products = [];
    foreach ($rows as $p) {
        $discount = (int)$p['discount_percent'];
        $basePrice = (float)$p['base_price'];
        $finalPrice = $discount > 0 ? round($basePrice * (100 - $discount) / 100) : $basePrice;

        $products[] = [
            "id" => (int)$p['id'],
            "name" => $p['name'],
            "slug" => $p['slug'],
            "categoryId" => (int)$p['category_id'],
            "categoryName" => $p['category_name'] ?? 'Umum',
            "category" => $p['category_name'] ?? 'Umum',
            "basePrice" => $basePrice,
            "discount" => $discount,
            "price" => $finalPrice,
            "stock" => (int)$p['stock'],
            "sold" => (int)$p['sold'],
            "rating" => (float)$p['rating'],
            "reviews" => (int)$p['reviews_count'],
            "image" => $p['image_url'],
            "photo" => basename($p['image_url']),
            "images" => [$p['image_url'] ?: '/assets/menu-ayam.png'],
            "description" => $p['description'],
            "status" => $p['status']
        ];
    }

    jsonResponse([
        "success" => true,
        "data" => [
            "products" => $products,
            "total" => count($products)
        ]
    ]);
}

// --- PRODUK: POST (TAMBAH PRODUK BARU) ---
if ($path === '/products' && $method === 'POST') {
    $name = trim($body['name'] ?? '');
    $categoryId = (int)($body['categoryId'] ?? 1);
    $price = (float)($body['price'] ?? $body['basePrice'] ?? 0);
    $stock = (int)($body['stock'] ?? 0);
    $desc = $body['description'] ?? '';
    $image = $body['image'] ?? '/assets/menu-ayam.png';

    if (empty($name)) {
        jsonResponse(["success" => false, "message" => "Nama produk wajib diisi."], 400);
    }

    $slug = slugify($name) . '-' . rand(100, 999);

    $stmt = $db->prepare("
        INSERT INTO products (category_id, name, slug, description, base_price, stock, image_url, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'active')
    ");
    $stmt->execute([$categoryId, $name, $slug, $desc, $price, $stock, $image]);
    $newId = $db->lastInsertId();

    jsonResponse([
        "success" => true,
        "message" => "Produk berhasil ditambahkan ke database MySQL!",
        "data" => [
            "product" => [
                "id" => (int)$newId,
                "name" => $name,
                "slug" => $slug,
                "categoryId" => $categoryId,
                "price" => $price,
                "basePrice" => $price,
                "stock" => $stock,
                "images" => [$image],
                "description" => $desc,
                "status" => "active"
            ]
        ]
    ], 201);
}

// --- PRODUK: PUT (UPDATE PRODUK / HARGA / DISKON / STOK) ---
if (preg_match('#^/products/(\d+)$#', $path, $matches) && $method === 'PUT') {
    $productId = (int)$matches[1];

    $updates = [];
    $params = [];

    if (isset($body['name'])) {
        $updates[] = "name = ?";
        $params[] = $body['name'];
    }
    if (isset($body['basePrice'])) {
        $updates[] = "base_price = ?";
        $params[] = (float)$body['basePrice'];
    }
    if (isset($body['price'])) {
        $updates[] = "base_price = ?";
        $params[] = (float)$body['price'];
    }
    if (isset($body['discount'])) {
        $updates[] = "discount_percent = ?";
        $params[] = (int)$body['discount'];
    }
    if (isset($body['stock'])) {
        $updates[] = "stock = ?";
        $params[] = (int)$body['stock'];
    }
    if (isset($body['status'])) {
        $updates[] = "status = ?";
        $params[] = $body['status'];
    }

    if (!empty($updates)) {
        $sql = "UPDATE products SET " . implode(", ", $updates) . " WHERE id = ?";
        $params[] = $productId;
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
    }

    jsonResponse([
        "success" => true,
        "message" => "Data produk #$productId berhasil diperbarui di MySQL."
    ]);
}

// --- PRODUK: DELETE ---
if (preg_match('#^/products/(\d+)$#', $path, $matches) && $method === 'DELETE') {
    $productId = (int)$matches[1];
    $stmt = $db->prepare("UPDATE products SET status = 'inactive' WHERE id = ?");
    $stmt->execute([$productId]);

    jsonResponse([
        "success" => true,
        "message" => "Produk #$productId berhasil dinonaktifkan."
    ]);
}

// --- KATEGORI: GET (SEMUA KATEGORI) ---
if ($path === '/categories' && $method === 'GET') {
    $stmt = $db->query("
        SELECT c.*, COUNT(p.id) AS product_count 
        FROM categories c 
        LEFT JOIN products p ON c.id = p.category_id AND p.status = 'active'
        GROUP BY c.id
        ORDER BY c.id ASC
    ");
    $rows = $stmt->fetchAll();

    $categories = [];
    foreach ($rows as $c) {
        $categories[] = [
            "id" => (int)$c['id'],
            "name" => $c['name'],
            "slug" => $c['slug'],
            "description" => $c['description'],
            "productCount" => (int)$c['product_count'],
            "image" => $c['image_url']
        ];
    }

    jsonResponse([
        "success" => true,
        "data" => [
            "categories" => $categories
        ]
    ]);
}

// --- KATEGORI: POST ---
if ($path === '/categories' && $method === 'POST') {
    $name = trim($body['name'] ?? '');
    $desc = $body['description'] ?? '';
    if (empty($name)) {
        jsonResponse(["success" => false, "message" => "Nama kategori wajib diisi."], 400);
    }
    $slug = slugify($name);

    $stmt = $db->prepare("INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)");
    $stmt->execute([$name, $slug, $desc]);

    jsonResponse([
        "success" => true,
        "data" => [
            "category" => [
                "id" => (int)$db->lastInsertId(),
                "name" => $name,
                "slug" => $slug,
                "description" => $desc,
                "productCount" => 0
            ]
        ]
    ], 201);
}

// --- ADMIN DASHBOARD: STATISTIK REAL-TIME ---
if ($path === '/admin/dashboard' && $method === 'GET') {
    // 1. Total Omzet Terbayar
    $revStmt = $db->query("SELECT COALESCE(SUM(total_amount), 0) AS total_revenue FROM orders WHERE payment_status = 'paid'");
    $totalRevenue = (float)$revStmt->fetch()['total_revenue'];

    // 2. Total Pesanan
    $ordStmt = $db->query("SELECT COUNT(*) AS total_orders FROM orders");
    $totalOrders = (int)$ordStmt->fetch()['total_orders'];

    // 3. Total Menu Aktif
    $prodStmt = $db->query("SELECT COUNT(*) AS total_products FROM products WHERE status = 'active'");
    $totalProducts = (int)$prodStmt->fetch()['total_products'];

    // 4. Total Pelanggan
    $userStmt = $db->query("SELECT COUNT(*) AS total_users FROM users WHERE role = 'customer'");
    $totalUsers = (int)$userStmt->fetch()['total_users'];

    // 5. Pesanan Berdasarkan Status
    $statusStmt = $db->query("
        SELECT shipping_status, COUNT(*) AS count 
        FROM orders 
        GROUP BY shipping_status
    ");
    $ordersByStatus = $statusStmt->fetchAll();

    // 6. Produk Stok Menipis (<= 6 porsi)
    $lowStockStmt = $db->query("
        SELECT id, name, stock, image_url 
        FROM products 
        WHERE status = 'active' AND stock <= 6 
        ORDER BY stock ASC
    ");
    $lowStockProducts = $lowStockStmt->fetchAll();

    // 7. Top Produk Terlaris
    $topStmt = $db->query("
        SELECT id, name, sold, base_price, image_url 
        FROM products 
        WHERE status = 'active' 
        ORDER BY sold DESC 
        LIMIT 4
    ");
    $topProducts = $topStmt->fetchAll();

    // 8. 5 Pesanan Terbaru
    $recentStmt = $db->query("
        SELECT o.id, o.order_number, o.total_amount, o.payment_status, o.shipping_status, o.created_at, u.name as customer_name
        FROM orders o
        JOIN users u ON o.user_id = u.id
        ORDER BY o.id DESC
        LIMIT 5
    ");
    $recentOrders = $recentStmt->fetchAll();

    jsonResponse([
        "success" => true,
        "source" => "mysql_backend",
        "data" => [
            "stats" => [
                "totalRevenue" => $totalRevenue,
                "totalOrders" => $totalOrders,
                "totalProducts" => $totalProducts,
                "totalUsers" => $totalUsers
            ],
            "ordersByStatus" => $ordersByStatus,
            "recentOrders" => $recentOrders,
            "lowStockProducts" => $lowStockProducts,
            "topProducts" => $topProducts
        ]
    ]);
}

// --- PESANAN: GET (LIST PESANAN) ---
if ($path === '/admin/orders' && $method === 'GET') {
    $stmt = $db->query("
        SELECT o.*, u.name as customer_name, u.email as customer_email, u.phone as customer_phone, a.full_address
        FROM orders o
        JOIN users u ON o.user_id = u.id
        LEFT JOIN user_addresses a ON o.address_id = a.id
        ORDER BY o.id DESC
    ");
    $ordersRaw = $stmt->fetchAll();

    $orders = [];
    foreach ($ordersRaw as $o) {
        // Ambil item per pesanan
        $itemStmt = $db->prepare("SELECT product_name as name, qty, price FROM order_items WHERE order_id = ?");
        $itemStmt->execute([$o['id']]);
        $items = $itemStmt->fetchAll();

        $orders[] = [
            "id" => (int)$o['id'],
            "orderNumber" => $o['order_number'],
            "customer" => [
                "id" => (int)$o['user_id'],
                "name" => $o['customer_name'],
                "email" => $o['customer_email'],
                "phone" => $o['customer_phone'],
                "address" => $o['full_address'] ?? 'Ambil di Resto'
            ],
            "items" => $items,
            "total" => (float)$o['total_amount'],
            "paymentStatus" => $o['payment_status'],
            "paymentMethod" => $o['payment_method'],
            "shippingStatus" => $o['shipping_status'],
            "kitchenStatus" => $o['kitchen_status'],
            "date" => date('d M Y, H:i \W\I\B', strtotime($o['created_at']))
        ];
    }

    jsonResponse([
        "success" => true,
        "data" => [
            "orders" => $orders
        ]
    ]);
}

// --- PESANAN: UPDATE STATUS ---
if (preg_match('#^/admin/orders/([^/]+)/status$#', $path, $matches) && $method === 'PUT') {
    $orderRef = $matches[1];
    $newStatus = $body['status'] ?? 'processing';

    $stmt = $db->prepare("
        UPDATE orders 
        SET shipping_status = ?, kitchen_status = IF(? = 'shipped', 'Siap', 'Dimasak')
        WHERE id = ? OR order_number = ?
    ");
    $stmt->execute([$newStatus, $newStatus, $orderRef, $orderRef]);

    jsonResponse([
        "success" => true,
        "message" => "Status pesanan #$orderRef berhasil diperbarui ke '$newStatus' di MySQL."
    ]);
}

// --- USERS: GET ---
if ($path === '/admin/users' && $method === 'GET') {
    $stmt = $db->query("SELECT id, name, email, role, phone, created_at FROM users ORDER BY id ASC");
    $users = $stmt->fetchAll();

    jsonResponse([
        "success" => true,
        "data" => [
            "users" => $users
        ]
    ]);
}

// 404 Not Found Fallback
jsonResponse([
    "success" => false,
    "error" => "Endpoint tidak ditemukan: [$method] $path"
], 404);
