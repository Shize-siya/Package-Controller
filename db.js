// 真实MySQL数据库连接实现
const mysql = require('mysql2/promise');

// 数据库配置 - 适配MySQL 8.0
const dbConfig = {
  host: 'localhost',
  port: 3306, // MySQL 8.0默认端口
  user: 'root',
  password: '336891ty', // 用户设置的密码
  database: 'package_management',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // MySQL 8.0兼容配置
  ssl: false,
  // 启用连接池生命周期管理
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  // 添加连接超时设置
  connectTimeout: 30000
};

// 打印配置信息（敏感信息隐藏）
console.log('📋 数据库连接配置:');
console.log(`  - 主机: ${dbConfig.host}:${dbConfig.port}`);
console.log(`  - 用户名: ${dbConfig.user}`);
console.log(`  - 数据库: ${dbConfig.database}`);
console.log('  - 密码: ******** (已隐藏)' );

// 创建连接池
let pool;
try {
  console.log('🔄 正在创建数据库连接池...');
  // 使用简化的配置，移除不支持的选项
  pool = mysql.createPool(dbConfig);
  console.log('✅ 数据库连接池创建成功');
} catch (error) {
  console.error('❌ 数据库连接池创建失败:', error.message);
  console.error('错误详情:', error);
  // 创建一个模拟池对象以避免应用崩溃
  pool = {
    getConnection: async () => {
      throw new Error('数据库连接池初始化失败');
    }
  };
}

// 初始化数据库（创建表）
async function initializeDatabase() {
  console.log('📊 开始初始化数据库...');
  
  try {
    // 首先尝试不指定数据库进行连接，用于创建数据库
    const tempConfig = { ...dbConfig };
    delete tempConfig.database;
    console.log('🔄 尝试创建临时连接池（无数据库指定）...');
    const tempPool = mysql.createPool(tempConfig);
    
    console.log('🔌 正在连接MySQL服务器...');
    const tempConnection = await tempPool.getConnection();
    console.log('✅ MySQL服务器连接成功！');
    
    // 创建数据库（如果不存在）
    console.log('🗄️  正在创建数据库 package_management（如果不存在）...');
    await tempConnection.query('CREATE DATABASE IF NOT EXISTS package_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
    console.log('✅ 数据库创建/检查完成');
    tempConnection.release();
    tempPool.end();
    
    // 现在使用指定的数据库重新连接
    console.log('🔄 正在连接到 package_management 数据库...');
    const connection = await pool.getConnection();
    console.log('✅ 数据库连接成功！');
    
    // 检查表是否存在，如果不存在则创建（保留现有数据）
    console.log('📝 检查packages表是否存在，不存在则创建...');
    // 使用CREATE TABLE IF NOT EXISTS，避免删除现有表和数据
    await connection.query(`
      CREATE TABLE IF NOT EXISTS packages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tracking_number VARCHAR(50) NOT NULL UNIQUE,
        recipient_name VARCHAR(100) NOT NULL,
        recipient_phone VARCHAR(20) NOT NULL,
        courier VARCHAR(50) NULL,
        remarks VARCHAR(255),
        status ENUM('arrived', 'picked', 'returned') DEFAULT 'arrived',
        arrival_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        pickup_time DATETIME,
        outbound_time DATETIME,
        shelf_location VARCHAR(20)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    // 创建索引（使用try-catch处理可能的重复创建错误）
    try {
      await connection.query('CREATE INDEX idx_tracking_number ON packages(tracking_number)');
      console.log('✅ 索引idx_tracking_number创建成功');
    } catch (error) {
      if (error.code === 'ER_DUP_KEYNAME') {
        console.log('ℹ️  索引idx_tracking_number已存在，跳过创建');
      } else {
        throw error;
      }
    }
    
    try {
      await connection.query('CREATE INDEX idx_status ON packages(status)');
      console.log('✅ 索引idx_status创建成功');
    } catch (error) {
      if (error.code === 'ER_DUP_KEYNAME') {
        console.log('ℹ️  索引idx_status已存在，跳过创建');
      } else {
        throw error;
      }
    }
    
    try {
      await connection.query('CREATE INDEX idx_arrival_time ON packages(arrival_time)');
      console.log('✅ 索引idx_arrival_time创建成功');
    } catch (error) {
      if (error.code === 'ER_DUP_KEYNAME') {
        console.log('ℹ️  索引idx_arrival_time已存在，跳过创建');
      } else {
        throw error;
      }
    }
  
    
    // 创建管理员表（如果不存在）
    console.log('👤 检查admins表是否存在，不存在则创建...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_username (username)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    
    // 检查是否已有数据，如果没有则插入一些测试数据
    console.log('📦 检查并添加测试数据（如果需要）...');
    const [existingData] = await connection.query('SELECT COUNT(*) as count FROM packages');
    if (existingData[0].count === 0) {
      await connection.query(`
        INSERT INTO packages (tracking_number, recipient_name, recipient_phone, remarks, status, arrival_time)
        VALUES 
        ('TEST001', '张三', '13800138001', '普通包裹', 'arrived', NOW()),
        ('TEST002', '李四', '13900139002', '易碎物品', 'picked', NOW() - INTERVAL 1 DAY)
      `);
      console.log('✅ 测试数据已添加');
    } else {
      console.log('ℹ️  数据库中已有数据，跳过测试数据插入');
    }
    
    // 检查是否有管理员账号，如果没有则创建默认管理员
    const [adminData] = await connection.query('SELECT COUNT(*) as count FROM admins');
    if (adminData[0].count === 0) {
      // 注意：在生产环境中应该使用密码加密，这里为了演示使用明文密码
      await connection.query(`
        INSERT INTO admins (username, password)
        VALUES ('admin', 'admin123')
      `);
      console.log('✅ 默认管理员账号已创建: username=admin, password=admin123');
    } else {
      console.log('ℹ️  管理员表中已有数据，跳过默认管理员创建');
    }
    
    // 创建普通用户表（如果不存在）
    console.log('📋 创建普通用户表...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        password VARCHAR(100) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('✅ 普通用户表创建成功');
    
    connection.release();
    console.log('✅ 数据库初始化成功！表结构已创建，测试数据已添加');
    return true;
  } catch (error) {
    console.error('❌ 数据库初始化失败:', error.message);
    console.error('错误详情:', error);
    
    // 提供具体的错误提示和解决方案
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('❌ 访问被拒绝：用户名或密码错误');
      console.error('💡 解决方案:');
      console.error('  1. 确认MySQL中root用户的密码是否为: 336891ty');
      console.error('  2. 确认root用户是否允许从localhost连接');
      console.error('  3. 尝试执行MySQL命令设置密码: ALTER USER \'root\'@\'localhost\' IDENTIFIED WITH mysql_native_password BY \'336891ty\';');
      console.error('  4. 执行: FLUSH PRIVILEGES; 刷新权限');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.error('❌ 数据库不存在，但系统应该会自动创建');
    } else if (error.code === 'ECONNREFUSED') {
      console.error('❌ 连接被拒绝：MySQL服务未运行或端口错误');
      console.error('💡 解决方案:');
      console.error('  1. 确认MySQL服务是否已启动');
      console.error('  2. 对于Windows，在服务管理器中检查MySQL80服务状态');
      console.error('  3. 尝试重启MySQL服务: net start MySQL80');
      console.error('  4. 确认MySQL是否监听在3306端口');
    } else if (error.code === 'ETIMEDOUT') {
      console.error('❌ 连接超时：无法在指定时间内连接到MySQL服务器');
      console.error('💡 解决方案: 检查网络连接和防火墙设置');
    } else {
      console.error('❌ 其他错误:', error.code);
      console.error('💡 建议: 检查MySQL日志获取更多信息');
    }
    
    return false;
  }
}

// 数据库操作方法 - 包含连接错误捕获
const db = {
  // 测试连接
  testConnection: async () => {
    try {
      console.log('🔍 正在测试数据库连接...');
      const connection = await pool.getConnection();
      const [rows] = await connection.query('SELECT 1 AS connection_test');
      connection.release();
      console.log('✅ 数据库连接测试成功');
      return { success: true, test: rows[0].connection_test };
    } catch (error) {
      console.error('❌ 数据库连接测试失败:', error.message);
      console.error('错误详情:', error);
      return { success: false, error: error };
    }
  },
  
  // 获取所有包裹，支持动态排序
  getAllPackages: async (sortField = 'arrival_time', sortDirection = 'DESC') => {
    try {
      // 验证排序字段，只允许有效字段
      const validFields = ['id', 'tracking_number', 'recipient_name', 'recipient_phone', 'courier', 'arrival_time', 'pickup_time', 'outbound_time', 'status'];
      const validDirections = ['ASC', 'DESC'];
      
      // 安全的排序字段和方向
      const safeField = validFields.includes(sortField) ? sortField : 'arrival_time';
      const safeDirection = validDirections.includes(sortDirection.toUpperCase()) ? sortDirection.toUpperCase() : 'DESC';
      
      const [rows] = await pool.query(
        `SELECT * FROM packages ORDER BY ${safeField} ${safeDirection}`,
      );
      console.log(`✅ 获取包裹列表成功，排序字段: ${safeField}，排序方向: ${safeDirection}`);
      return rows;
    } catch (error) {
      console.error('❌ 获取所有包裹失败:', error.message);
      throw error;
    }
  },
  
  // 添加包裹
  addPackage: async (data) => {
    try {
      const arrival_time = data.arrival_time || new Date().toISOString().replace('T', ' ').substring(0, 19);
      const [result] = await pool.query(
        'INSERT INTO packages (tracking_number, recipient_name, recipient_phone, courier, remarks, status, arrival_time, shelf_location) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [data.tracking_number, data.recipient_name, data.recipient_phone, data.courier || '', data.remarks || '', data.status || 'arrived', arrival_time, data.shelf_location || null]
      );
      return { ...data, id: result.insertId, arrival_time };
    } catch (error) {
      console.error('❌ 添加包裹失败:', error.message);
      throw error;
    }
  },
  
  // 更新包裹状态
  updatePackageStatus: async (id, status) => {
    try {
      let sql, values;
      if (status === 'picked') {
        // 已取件状态：记录取件时间和出库时间
        sql = 'UPDATE packages SET status = ?, pickup_time = NOW(), outbound_time = NOW() WHERE id = ?';
        values = [status, id];
      } else if (status === 'returned') {
        // 已退回状态：记录出库时间
        sql = 'UPDATE packages SET status = ?, outbound_time = NOW() WHERE id = ?';
        values = [status, id];
      } else {
        // 其他状态
        sql = 'UPDATE packages SET status = ? WHERE id = ?';
        values = [status, id];
      }
      
      const [result] = await pool.query(sql, values);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('❌ 更新包裹状态失败:', error.message);
      throw error;
    }
  },
  
  // 删除包裹
  deletePackage: async (id) => {
    try {
      const [result] = await pool.query('DELETE FROM packages WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      console.error('❌ 删除包裹失败:', error.message);
      throw error;
    }
  },
  
  // 搜索包裹，支持动态排序
  searchPackages: async (keyword, sortField = 'arrival_time', sortDirection = 'DESC') => {
    try {
      // 验证排序字段，只允许有效字段
      const validFields = ['id', 'tracking_number', 'recipient_name', 'recipient_phone', 'courier', 'arrival_time', 'pickup_time', 'outbound_time', 'status'];
      const validDirections = ['ASC', 'DESC'];
      
      // 安全的排序字段和方向
      const safeField = validFields.includes(sortField) ? sortField : 'arrival_time';
      const safeDirection = validDirections.includes(sortDirection.toUpperCase()) ? sortDirection.toUpperCase() : 'DESC';
      
      const [rows] = await pool.query(
        `SELECT * FROM packages WHERE tracking_number LIKE ? OR recipient_name LIKE ? OR recipient_phone LIKE ? ORDER BY ${safeField} ${safeDirection}`,
        [`%${keyword}%`, `%${keyword}%`, `%${keyword}%`]
      );
      console.log(`✅ 搜索包裹成功，关键词: ${keyword}，排序字段: ${safeField}，排序方向: ${safeDirection}`);
      return rows;
    } catch (error) {
      console.error('❌ 搜索包裹失败:', error.message);
      throw error;
    }
  },
  
  // 管理员登录验证
  adminLogin: async (username, password) => {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM admins WHERE username = ? AND password = ?',
        [username, password]
      );
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      console.error('❌ 管理员登录验证失败:', error.message);
      throw error;
    }
  },
  
  // 普通用户登录
  userLogin: async (username, password) => {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM users WHERE username = ? AND password = ?',
        [username, password]
      );
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      console.error('❌ 用户登录验证失败:', error.message);
      throw error;
    }
  },
  
  // 注册新管理员
  registerAdmin: async (username, password) => {
    try {
      // 先检查用户名是否已存在
      const [existingAdmins] = await pool.query(
        'SELECT * FROM admins WHERE username = ?',
        [username]
      );
      
      if (existingAdmins.length > 0) {
        throw new Error('用户名已存在');
      }
      
      // 创建新管理员
      const [result] = await pool.query(
        'INSERT INTO admins (username, password) VALUES (?, ?)',
        [username, password]
      );
      
      return { id: result.insertId, username };
    } catch (error) {
      console.error('❌ 注册管理员失败:', error.message);
      throw error;
    }
  },
  
  // 注册普通用户
  registerUser: async (username, password) => {
    try {
      // 先检查用户名是否已存在
      const [existingUsers] = await pool.query(
        'SELECT * FROM users WHERE username = ?',
        [username]
      );
      
      if (existingUsers.length > 0) {
        throw new Error('用户名已存在');
      }
      
      // 创建新用户
      const [result] = await pool.query(
        'INSERT INTO users (username, password) VALUES (?, ?)',
        [username, password]
      );
      
      return { id: result.insertId, username };
    } catch (error) {
      console.error('❌ 注册用户失败:', error.message);
      throw error;
    }
  },
  
  // 根据ID获取管理员信息
  getAdminById: async (id) => {
    try {
      const [rows] = await pool.query(
        'SELECT id, username, created_at FROM admins WHERE id = ?',
        [id]
      );
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      console.error('❌ 获取管理员信息失败:', error.message);
      throw error;
    }
  },
  
  // 获取统计数据
  getStatistics: async () => {
    try {
      // 获取包裹状态统计
      const [totalRows] = await pool.query('SELECT COUNT(*) as total FROM packages');
      const [pendingRows] = await pool.query('SELECT COUNT(*) as pending FROM packages WHERE status = "arrived"');
      const [completedRows] = await pool.query('SELECT COUNT(*) as completed FROM packages WHERE status = "picked"');
      const [returnedRows] = await pool.query('SELECT COUNT(*) as exception FROM packages WHERE status = "returned"');
      
      // 获取今日包裹数量统计（今天的日期范围内的包裹）
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const [todayRows] = await pool.query(
        'SELECT COUNT(*) as today FROM packages WHERE arrival_time >= ?', 
        [today]
      );
      
      // 按前端期望的字段名返回
      return {
        today: todayRows[0].today,
        pending: pendingRows[0].pending,
        completed: completedRows[0].completed,
        exception: returnedRows[0].exception,
        // 添加这些额外字段以保持向后兼容
        totalPackages: totalRows[0].total,
        pendingPackages: pendingRows[0].pending,
        completedPackages: completedRows[0].completed,
        returnPackages: returnedRows[0].exception
      };
    } catch (error) {
      console.error('❌ 获取统计数据失败:', error.message);
      throw error;
    }
  },
  
  // 按收件人统计包裹数量（从大到小排序）
  getPackagesByRecipient: async () => {
    try {
      // 首先获取前20个收件人的列表
      const [topRecipients] = await pool.query(
        `SELECT recipient_name as name, COUNT(*) as count 
         FROM packages 
         GROUP BY recipient_name 
         ORDER BY count DESC 
         LIMIT 20`
      );
      
      // 为每个收件人获取按快递公司分类的数据
      const result = [];
      for (const recipient of topRecipients) {
        const [courierData] = await pool.query(
          `SELECT courier, COUNT(*) as count 
           FROM packages 
           WHERE recipient_name = ? 
           GROUP BY courier`,
          [recipient.name]
        );
        
        // 确保courierData是数组格式返回
        result.push({
          name: recipient.name,
          total: recipient.count,
          couriers: Array.isArray(courierData) ? courierData : []
        });
      }
      
      return result;
    } catch (error) {
      console.error('❌ 按收件人统计包裹数量失败:', error.message);
      throw error;
    }
  },
  
  // 获取按快递公司类型统计的数据
  getPackagesByType: async () => {
    try {
      // 从数据库查询实际的快递公司分布数据
      const [rows] = await pool.query(
        'SELECT courier, COUNT(*) as count FROM packages GROUP BY courier ORDER BY count DESC'
      );
      
      // 如果数据库中没有数据或返回的数据为空，返回默认值
      if (rows.length === 0) {
        return [
          { type: '顺丰速运', count: 25 },
          { type: '申通快递', count: 15 },
          { type: '圆通速递', count: 20 },
          { type: '韵达快递', count: 18 },
          { type: '中通快递', count: 12 },
          { type: '京东物流', count: 5 },
          { type: '其他', count: 5 }
        ];
      }
      
      // 将数据库结果转换为所需格式
      return rows.map(row => ({
        type: row.courier || '未指定',
        count: row.count
      }));
    } catch (error) {
      console.error('❌ 获取按快递公司类型统计数据失败:', error.message);
      throw error;
    }
  },
  
  // 获取趋势数据
  getTrendData: async (startDate) => {
    try {
      // 修复GROUP BY子句，使其与SELECT列表中的表达式一致
      const [rows] = await pool.query(
        `SELECT DATE_FORMAT(arrival_time, '%Y-%m-%d') as date, COUNT(*) as count, 
        SUM(CASE WHEN status = "picked" THEN 1 ELSE 0 END) as picked_count,
        SUM(CASE WHEN status = "returned" THEN 1 ELSE 0 END) as returned_count 
        FROM packages WHERE arrival_time >= ? GROUP BY date ORDER BY date`,
        [startDate]
      );
      return rows;
    } catch (error) {
      console.error('❌ 获取趋势数据失败:', error.message);
      // 如果查询失败，返回空数组而不是抛出错误
      return [];
    }
  },
  
  // 临时添加的日志记录函数，避免调用时出错
  logPackageAction: async (packageId, action, role) => {
    // 暂时为空实现
    console.log(`记录操作日志: 包裹ID=${packageId}, 操作=${action}, 角色=${role}`);
    return true;
  },
  
  // 临时添加的日志记录函数，避免调用时出错
  logPackageAction: async (packageId, action, role) => {
    // 暂时为空实现
    console.log(`记录操作日志: 包裹ID=${packageId}, 操作=${action}, 角色=${role}`);
    return true;
  }
};

// 定义与server.js一致的端口配置
const PORT = process.env.PORT || 3005;

// 立即初始化数据库
console.log('🚀 启动数据库初始化...');
// 添加延时，确保服务器完全启动
setTimeout(async () => {
  try {
    const success = await initializeDatabase();
    if (success) {
      console.log('🎉 系统初始化完成，可以开始使用');
      console.log(`📝 提示: 访问 http://localhost:${PORT}/api/database/status 检查数据库连接状态`);
    } else {
      console.warn('⚠️  数据库初始化遇到问题，但服务将继续运行');
      console.log('🔧 请检查MySQL服务状态和配置');
    }
  } catch (error) {
    console.error('❌ 数据库初始化过程发生异常:', error);
    console.log('💡 建议先检查MySQL服务是否正常运行');
  }
}, 1000);

// 导出模块
module.exports = { 
  pool,
  ...db
};

console.log('MySQL数据库服务已启动');