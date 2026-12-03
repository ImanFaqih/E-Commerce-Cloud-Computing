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

    if (empty($email) || empty($password)) {
        jsonResponse(["success" => false, "message" => "Email dan kata sandi wajib diisi."], 400);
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

// --- AUTH: REGISTER ---
if ($path === '/auth/register' && $method === 'POST') {
    $name = trim($body['name'] ?? '');
    $email = trim($body['email'] ?? '');
    $password = $body['password'] ?? '';
    $phone = trim($body['phone'] ?? '');

    if (empty($name) || empty($email) || empty($password)) {
        jsonResponse(["success" => false, "message" => "Nama, email, dan kata sandi wajib diisi."], 400);
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        jsonResponse(["success" => false, "message" => "Format email tidak valid."], 400);
    }

    // Cek apakah email sudah terdaftar
    $checkStmt = $db->prepare("SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1");
    $checkStmt->execute([$email]);
    if ($checkStmt->fetch()) {
        jsonResponse(["success" => false, "message" => "Email sudah terdaftar. Silakan gunakan email lain atau login."], 409);
    }

    $hashedPassword = password_hash($password, PASSWORD_BCRYPT);
    $insertStmt = $db->prepare("INSERT INTO users (name, email, password, role, phone) VALUES (?, ?, ?, 'customer', ?)");
    $insertStmt->execute([$name, $email, $hashedPassword, $phone ?: null]);
    $newUserId = $db->lastInsertId();

    $newUser = [
        "id" => (int)$newUserId,
        "name" => $name,
        "email" => $email,
        "role" => "customer",
        "phone" => $phone
    ];

    jsonResponse([
        "success" => true,
        "message" => "Pendaftaran akun berhasil!",
        "data" => [
            "token" => "tokoku_jwt_" . bin2hex(random_bytes(16)),
            "user" => $newUser
        ]
    ], 201);
}

// --- PRODUK: GET (SEMUA PRODUK DENGAN FILTER KATEGORI & PENCARIAN) ---
if ($path === '/products' && $method === 'GET') {
    $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 50;
    $categoryId = isset($_GET['category_id']) && $_GET['category_id'] !== '' ? (int)$_GET['category_id'] : null;
    $categorySlug = isset($_GET['category']) ? trim($_GET['category']) : null;
    $search = isset($_GET['search']) ? trim($_GET['search']) : null;

    $where = ["p.status = 'active'"];
    $params = [];

    if ($categoryId) {
        $where[] = "p.category_id = ?";
        $params[] = $categoryId;
    }
    if ($categorySlug && $categorySlug !== 'all' && $categorySlug !== 'semua') {
        $where[] = "(c.slug = ? OR c.name LIKE ?)";
        $params[] = $categorySlug;
        $params[] = "%$categorySlug%";
    }
    if ($search) {
        $where[] = "(p.name LIKE ? OR p.description LIKE ?)";
        $params[] = "%$search%";
        $params[] = "%$search%";
    }

    $sql = "
        SELECT p.*, c.name AS category_name, c.slug AS category_slug 
        FROM products p 
        LEFT JOIN categories c ON p.category_id = c.id 
        WHERE " . implode(" AND ", $where) . " 
        ORDER BY p.id DESC 
        LIMIT ?
    ";

    $stmt = $db->prepare($sql);
    $idx = 1;
    foreach ($params as $param) {
        $stmt->bindValue($idx++, $param);
    }
    $stmt->bindValue($idx, $limit, PDO::PARAM_INT);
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
            "categorySlug" => $p['category_slug'] ?? '',
            "basePrice" => $basePrice,
            "discount" => $discount,
            "price" => $finalPrice,
            "stock" => (int)$p['stock'],
            "sold" => (int)$p['sold'],
            "rating" => (float)$p['rating'],
            "reviews" => (int)$p['reviews_count'],
            "image" => $p['image_url'],
            "photo" => $p['image_url'],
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
                "image" => $image,
                "photo" => $image,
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

// --- PRODUK: DELETE (HAPUS PERMANEN DARI DATABASE MYSQL) ---
if (preg_match('#^/products/(\d+)$#', $path, $matches) && $method === 'DELETE') {
    $productId = (int)$matches[1];
    
    // Hapus data permanen dari tabel products di MySQL
    $stmt = $db->prepare("DELETE FROM products WHERE id = ?");
    $stmt->execute([$productId]);

    jsonResponse([
        "success" => true,
        "message" => "Produk #$productId berhasil dihapus secara permanen dari database MySQL.",
        "deletedId" => $productId,
        "affectedRows" => $stmt->rowCount()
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

// --- KATEGORI: DELETE ---
if (preg_match('#^/categories/(\d+)$#', $path, $matches) && $method === 'DELETE') {
    $catId = (int)$matches[1];
    
    // Alihkan produk yang menggunakan kategori ini ke kategori 1 jika ada
    $stmtUpdate = $db->prepare("UPDATE products SET category_id = 1 WHERE category_id = ?");
    $stmtUpdate->execute([$catId]);

    $stmt = $db->prepare("DELETE FROM categories WHERE id = ?");
    $stmt->execute([$catId]);

    jsonResponse([
        "success" => true,
        "message" => "Kategori #$catId berhasil dihapus permanen dari MySQL."
    ]);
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
    $reqStatus = trim($body['status'] ?? 'processing');

    $shippingStatus = 'processing';
    $kitchenStatus = 'Dimasak';

    if ($reqStatus === 'Baru' || $reqStatus === 'pending') {
        $shippingStatus = 'pending';
        $kitchenStatus = 'Baru';
    } elseif ($reqStatus === 'Dimasak' || $reqStatus === 'processing') {
        $shippingStatus = 'processing';
        $kitchenStatus = 'Dimasak';
    } elseif ($reqStatus === 'Diantar' || $reqStatus === 'Siap' || $reqStatus === 'shipped') {
        $shippingStatus = 'shipped';
        $kitchenStatus = 'Siap';
    } elseif ($reqStatus === 'Selesai' || $reqStatus === 'delivered') {
        $shippingStatus = 'delivered';
        $kitchenStatus = 'Siap';
    } elseif ($reqStatus === 'Batal' || $reqStatus === 'cancelled' || $reqStatus === 'Dibatalkan') {
        $shippingStatus = 'cancelled';
        $kitchenStatus = 'Baru';
    }

    $stmt = $db->prepare("
        UPDATE orders 
        SET shipping_status = ?, kitchen_status = ?
        WHERE id = ? OR order_number = ?
    ");
    $stmt->execute([$shippingStatus, $kitchenStatus, $orderRef, $orderRef]);

    jsonResponse([
        "success" => true,
        "message" => "Status pesanan #$orderRef berhasil diperbarui ke '$shippingStatus' ($kitchenStatus) di MySQL.",
        "data" => [
            "shippingStatus" => $shippingStatus,
            "kitchenStatus" => $kitchenStatus
        ]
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

// --- USERS: DELETE ---
if (preg_match('#^/admin/users/(\d+)$#', $path, $matches) && $method === 'DELETE') {
    $userId = (int)$matches[1];
    
    $stmt = $db->prepare("DELETE FROM users WHERE id = ?");
    $stmt->execute([$userId]);

    jsonResponse([
        "success" => true,
        "message" => "Pengguna #$userId berhasil dihapus permanen dari MySQL."
    ]);
}

// --- PESANAN: DELETE ---
if (preg_match('#^/(admin/)?orders/(\d+)$#', $path, $matches) && $method === 'DELETE') {
    $orderId = (int)$matches[2];
    
    $stmt = $db->prepare("DELETE FROM orders WHERE id = ?");
    $stmt->execute([$orderId]);

    jsonResponse([
        "success" => true,
        "message" => "Pesanan #$orderId berhasil dihapus permanen dari MySQL."
    ]);
}

// --- PESANAN: POST (BUAT PESANAN BARU / CHECKOUT CUSTOMER) ---
if (($path === '/orders' || $path === '/orders/checkout') && $method === 'POST') {
    $userId = (int)($body['userId'] ?? $body['user_id'] ?? 2);
    // Verifikasi user_id di db, jika tidak ada fallback ke user yang valid
    $checkUser = $db->prepare("SELECT id FROM users WHERE id = ?");
    $checkUser->execute([$userId]);
    if (!$checkUser->fetch()) {
        $firstUser = $db->query("SELECT id FROM users WHERE role = 'customer' ORDER BY id ASC LIMIT 1")->fetch();
        $userId = $firstUser ? (int)$firstUser['id'] : 2;
    }

    $items = $body['items'] ?? [];
    if (empty($items)) {
        jsonResponse(["success" => false, "message" => "Keranjang belanja kosong."], 400);
    }

    $subtotal = (float)($body['subtotal'] ?? 0);
    $discountAmount = (float)($body['discountAmount'] ?? $body['discount_amount'] ?? 0);
    $shippingFee = (float)($body['shippingFee'] ?? $body['shipping_fee'] ?? 0);
    $serviceFee = (float)($body['serviceFee'] ?? $body['service_fee'] ?? 2000);
    $totalAmount = (float)($body['totalAmount'] ?? $body['total_amount'] ?? ($subtotal - $discountAmount + $shippingFee + $serviceFee));
    $paymentMethod = $body['paymentMethod'] ?? $body['payment_method'] ?? 'GoPay / Midtrans';
    $paymentStatus = $body['paymentStatus'] ?? $body['payment_status'] ?? 'paid';
    $notes = $body['notes'] ?? '';

    // Ambil default address jika ada
    $addrStmt = $db->prepare("SELECT id FROM user_addresses WHERE user_id = ? ORDER BY is_default DESC, id ASC LIMIT 1");
    $addrStmt->execute([$userId]);
    $userAddr = $addrStmt->fetch();
    $addressId = $userAddr ? (int)$userAddr['id'] : null;

    $orderNumber = 'TKF-' . date('ymd') . '-' . rand(1000, 9999);

    $db->beginTransaction();
    try {
        $stmtOrder = $db->prepare("
            INSERT INTO orders (order_number, user_id, address_id, subtotal, discount_amount, shipping_fee, service_fee, total_amount, payment_method, payment_status, shipping_status, kitchen_status, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'Baru', ?)
        ");
        $stmtOrder->execute([
            $orderNumber,
            $userId,
            $addressId,
            $subtotal,
            $discountAmount,
            $shippingFee,
            $serviceFee,
            $totalAmount,
            $paymentMethod,
            $paymentStatus,
            $notes
        ]);
        $orderId = (int)$db->lastInsertId();

        $stmtItem = $db->prepare("
            INSERT INTO order_items (order_id, product_id, product_name, price, qty, subtotal, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        $updateStock = $db->prepare("
            UPDATE products 
            SET stock = GREATEST(0, stock - ?), sold = sold + ? 
            WHERE id = ?
        ");

        foreach ($items as $item) {
            $prodId = !empty($item['id']) && is_numeric($item['id']) ? (int)$item['id'] : null;
            $prodName = $item['name'] ?? 'Menu Makanan';
            $price = (float)($item['price'] ?? 0);
            $qty = max(1, (int)($item['qty'] ?? 1));
            $itemSubtotal = $price * $qty;
            $itemNotes = $item['notes'] ?? '';

            // Pastikan jika ada prodId, cek apakah ada di tabel products
            if ($prodId) {
                $checkProd = $db->prepare("SELECT id FROM products WHERE id = ?");
                $checkProd->execute([$prodId]);
                if (!$checkProd->fetch()) {
                    $prodId = null; // foreign key set null jika id tidak valid
                }
            }

            $stmtItem->execute([
                $orderId,
                $prodId,
                $prodName,
                $price,
                $qty,
                $itemSubtotal,
                $itemNotes
            ]);

            if ($prodId) {
                $updateStock->execute([$qty, $qty, $prodId]);
            }
        }

        $db->commit();

        jsonResponse([
            "success" => true,
            "message" => "Pesanan #$orderNumber berhasil diproses dan disimpan ke database MySQL!",
            "data" => [
                "orderId" => $orderId,
                "orderNumber" => $orderNumber,
                "totalAmount" => $totalAmount,
                "paymentMethod" => $paymentMethod,
                "paymentStatus" => $paymentStatus,
                "shippingStatus" => "pending",
                "kitchenStatus" => "Baru",
                "itemCount" => count($items)
            ]
        ], 201);
    } catch (Exception $e) {
        $db->rollBack();
        jsonResponse([
            "success" => false,
            "message" => "Gagal menyimpan pesanan ke database: " . $e->getMessage()
        ], 500);
    }
}

// --- PESANAN: GET (LIST PESANAN PELANGGAN / UMUM) ---
if ($path === '/orders' && $method === 'GET') {
    $userId = isset($_GET['user_id']) ? (int)$_GET['user_id'] : null;
    $sql = "
        SELECT o.*, u.name as customer_name, u.email as customer_email, u.phone as customer_phone, a.full_address
        FROM orders o
        JOIN users u ON o.user_id = u.id
        LEFT JOIN user_addresses a ON o.address_id = a.id
    ";
    $params = [];
    if ($userId) {
        $sql .= " WHERE o.user_id = ?";
        $params[] = $userId;
    }
    $sql .= " ORDER BY o.id DESC";
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    $ordersRaw = $stmt->fetchAll();

    $orders = [];
    foreach ($ordersRaw as $o) {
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

// --- UPLOAD GAMBAR MENU ---
if ($path === '/upload/image' && $method === 'POST') {
    // Pastikan folder uploads ada
    $uploadDir = __DIR__ . '/uploads/menu/';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0775, true);
    }

    if (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
        $errCode = $_FILES['image']['error'] ?? 'tidak ada file';
        jsonResponse(["success" => false, "message" => "Gagal upload: kode error $errCode"], 400);
    }

    $file = $_FILES['image'];
    $allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $detectedType = $finfo->file($file['tmp_name']);

    if (!in_array($detectedType, $allowedTypes)) {
        jsonResponse(["success" => false, "message" => "Tipe file tidak didukung. Gunakan JPG, PNG, atau WEBP."], 400);
    }

    // Maks 5 MB
    if ($file['size'] > 5 * 1024 * 1024) {
        jsonResponse(["success" => false, "message" => "Ukuran gambar maksimal 5 MB."], 400);
    }

    $ext = match($detectedType) {
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
        'image/webp' => 'webp',
        'image/gif'  => 'gif',
        default      => 'jpg'
    };

    $filename = 'menu_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
    $destPath = $uploadDir . $filename;

    if (!move_uploaded_file($file['tmp_name'], $destPath)) {
        jsonResponse(["success" => false, "message" => "Gagal menyimpan file ke server."], 500);
    }

    // URL yang bisa diakses frontend via /api/uploads/menu/filename
    $publicUrl = '/api/uploads/menu/' . $filename;

    jsonResponse([
        "success" => true,
        "message" => "Gambar berhasil diupload!",
        "data" => [
            "url"      => $publicUrl,
            "filename" => $filename
        ]
    ]);
}

// --- SERVE GAMBAR YANG DIUPLOAD ---
if (preg_match('#^/uploads/menu/([a-zA-Z0-9_.\-]+)$#', $path, $m) && $method === 'GET') {
    $filename = $m[1];
    $filePath = __DIR__ . '/uploads/menu/' . $filename;

    if (!file_exists($filePath)) {
        http_response_code(404);
        echo json_encode(["success" => false, "message" => "File tidak ditemukan."]);
        exit();
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime  = $finfo->file($filePath);
    header("Content-Type: $mime");
    header("Cache-Control: public, max-age=31536000");
    readfile($filePath);
    exit();
}

// 404 Not Found Fallback
jsonResponse([
    "success" => false,
    "error" => "Endpoint tidak ditemukan: [$method] $path"
], 404);
