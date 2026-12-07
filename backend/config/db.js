import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const config = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "travelnav_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  namedPlaceholders: true,
  decimalNumbers: true,
  dateStrings: true
};

export const pool = mysql.createPool(config);

export async function testConnection() {
  try {
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    console.log(`MySQL connected (${config.host}:${config.port}/${config.database})`);
  } catch (error) {
    throw new Error(`Unable to connect to MySQL at ${config.host}:${config.port}: ${error.message}`);
  }
}

export async function query(sql, values = {}) {
  const [rows] = await pool.execute(sql, values);
  return rows;
}

export default pool;
