<?php
// backend/config/database.php
// Konfigurasi Koneksi MySQL PDO untuk Laragon & PHP

class Database {
    private $host = "localhost";
    private $port = "3306";
    private $db_name = "tokoku_db";
    private $username = "root";
    private $password = "";
    public $conn;

    public function getConnection() {
        $this->conn = null;
        try {
            $dsn = "mysql:host=" . $this->host . ";port=" . $this->port . ";dbname=" . $this->db_name . ";charset=utf8mb4";
            $options = [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ];
            $this->conn = new PDO($dsn, $this->username, $this->password, $options);
        } catch (PDOException $exception) {
            header('Content-Type: application/json', true, 500);
            echo json_encode([
                "success" => false,
                "error" => "Koneksi database MySQL gagal: " . $exception->getMessage()
            ]);
            exit();
        }
        return $this->conn;
    }
}
