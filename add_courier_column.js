const mysql = require('mysql2/promise');

// 数据库配置
const dbConfig = {
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: '336891ty',
  database: 'package_management'
};

// 为packages表添加courier字段的函数
async function addCourierColumn() {
  let connection;
  try {
    // 创建数据库连接
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ 数据库连接成功');
    
    // 检查courier字段是否已存在
    const [fields] = await connection.query(
      "SHOW COLUMNS FROM packages LIKE 'courier'"
    );
    
    if (fields.length > 0) {
      console.log('✅ courier字段已存在');
      return;
    }
    
    // 添加courier字段
    await connection.query(
      'ALTER TABLE packages ADD COLUMN courier VARCHAR(50) NULL, ADD INDEX idx_courier (courier)'
    );
    
    console.log('✅ 成功为packages表添加courier字段');
  } catch (error) {
    console.error('❌ 添加courier字段失败:', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('✅ 数据库连接已关闭');
    }
  }
}

// 执行函数
addCourierColumn().then(() => {
  console.log('✅ 脚本执行完成');
});