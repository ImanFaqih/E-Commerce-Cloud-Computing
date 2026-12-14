<?php
// backend/config/database.php
// Konfigurasi Koneksi MySQL PDO (mendukung Environment Variables untuk Azure & fallback lokal Laragon)

class Database {
    private $host;
    private $port;
    private $db_name;
    private $username;
    private $password;
    public $conn;

    public function __construct() {
        $this->host = getenv('DB_HOST') ?: 'localhost';
        $this->port = getenv('DB_PORT') ?: '3306';
        $this->db_name = getenv('DB_NAME') ?: 'tokoku_db';
        $this->username = getenv('DB_USER') ?: 'root';
        $pass = getenv('DB_PASS');
        $this->password = ($pass !== false) ? $pass : '';
    }

    public function getConnection() {
        $this->conn = null;
        try {
            $dsn = "mysql:host=" . $this->host . ";port=" . $this->port . ";dbname=" . $this->db_name . ";charset=utf8mb4";
            $options = [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ];

            $sslCa = getenv('DB_SSL_CA');
            $useSsl = getenv('DB_SSL') === 'true' || str_contains($this->host, '.mysql.database.azure.com');
            if ($sslCa) {
                $options[PDO::MYSQL_ATTR_SSL_CA] = $sslCa;
            } elseif ($useSsl) {
                $options[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = false;
            }

            $this->conn = new PDO($dsn, $this->username, $this->password, $options);
        } catch (PDOException $exception) {
            header('Content-Type: application/json', true, 500);
            $msg = "Koneksi database MySQL gagal: " . $exception->getMessage();
            echo json_encode([
                "success" => false,
                "message" => $msg,
                "error" => $msg
            ]);
            exit();
        }
        return $this->conn;
    }
}
