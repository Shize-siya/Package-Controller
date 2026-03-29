const express = require('express');
const router = express.Router();
const db = require('./db');
const ai = require('./ai');

// 测试接口 - 验证API和数据库连接
router.get('/test', async (req, res) => {
  try {
    // 获取端口，与server.js保持一致
    const PORT = process.env.PORT || 3005;
    res.json({ 
      message: 'API 正常工作',
      status: 'success',
      server: `running on port ${PORT}`,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      message: 'API 服务运行中，但处理请求时出错',
      error: error.message
    });
  }
});

// 数据库连接状态检查接口
router.get('/database/status', async (req, res) => {
  try {
    // 使用新的测试连接方法
    const testResult = await db.testConnection();
    
    if (testResult.success) {
      res.json({ 
        status: 'connected',
        message: '数据库连接成功',
        test: testResult.test,
        timestamp: new Date().toISOString(),
        connectionConfig: {
          host: 'localhost',
          port: 3306,
          user: 'root',
          database: 'package_management'
        }
      });
    } else {
      const error = testResult.error;
      let errorMessage = '数据库连接失败';
      let errorDetails = error.message;
      let suggestion = '';
      let solutionSteps = [];
      
      // 根据错误类型提供更具体的诊断和解决方案
      if (error.code === 'ER_ACCESS_DENIED_ERROR') {
        errorMessage = '访问被拒绝: 用户名或密码错误';
        suggestion = '请确认MySQL中root用户的密码设置';
        solutionSteps = [
          '1. 打开MySQL命令行工具（cmd中运行 mysql -u root -p）',
          '2. 输入当前密码登录',
          '3. 执行: ALTER USER \'root\'@\'localhost\' IDENTIFIED WITH mysql_native_password BY \'336891ty\';',
          '4. 执行: FLUSH PRIVILEGES;',
          '5. 重启应用: npm restart'
        ];
      } else if (error.code === 'ER_BAD_DB_ERROR') {
        errorMessage = '数据库不存在';
        suggestion = '系统将尝试在服务启动时自动创建数据库';
        solutionSteps = [
          '1. 确保用户有权限创建数据库',
          '2. 可以手动创建数据库: CREATE DATABASE package_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;',
          '3. 重启应用: npm restart'
        ];
      } else if (error.code === 'ECONNREFUSED') {
        errorMessage = '连接被拒绝: MySQL服务未运行';
        suggestion = '请确认MySQL 8.0服务正在运行';
        solutionSteps = [
          '1. 检查Windows服务管理器中MySQL80服务状态',
          '2. 启动MySQL服务: net start MySQL80',
          '3. 确认3306端口可用: netstat -ano | findstr 3306',
          '4. 重启应用: npm restart'
        ];
      } else if (error.code === 'ETIMEDOUT') {
        errorMessage = '连接超时';
        suggestion = '检查网络连接和防火墙设置';
        solutionSteps = [
          '1. 检查Windows防火墙是否允许MySQL连接',
          '2. 临时关闭防火墙测试',
          '3. 确认MySQL配置中bind-address设置为127.0.0.1或0.0.0.0'
        ];
      } else {
        errorMessage = `连接错误: ${error.code || '未知错误'}`;
        suggestion = '检查MySQL错误日志获取更多信息';
        solutionSteps = [
          '1. 检查MySQL错误日志（通常在MySQL安装目录的data文件夹）',
          '2. 确认MySQL版本兼容（要求MySQL 8.0）',
          '3. 尝试重新安装mysql2依赖: npm uninstall mysql2 && npm install mysql2'
        ];
      }
      
      res.status(500).json({ 
        status: 'error',
        message: errorMessage,
        details: errorDetails,
        errorCode: error.code,
        suggestion: suggestion,
        solutionSteps: solutionSteps,
        connectionConfig: {
          host: 'localhost',
          port: 3306,
          user: 'root',
          database: 'package_management'
        },
        timestamp: new Date().toISOString()
      });
    }
  } catch (error) {
    console.error('数据库状态检查过程异常:', error);
    res.status(500).json({
      status: 'error',
      message: '数据库状态检查过程发生异常',
      details: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// 添加包裹 - POST /api/packages
router.post('/packages', async (req, res) => {
  try {
    const { tracking_number, recipient_name, recipient_phone, courier, remarks, status, shelf_location } = req.body;
    
    // 严格验证必填字段
    if (!tracking_number || tracking_number.trim() === '') {
      return res.status(400).json({ message: '快递单号不能为空' });
    }
    if (!recipient_name || recipient_name.trim() === '') {
      return res.status(400).json({ message: '收件人姓名不能为空' });
    }
    if (!recipient_phone || recipient_phone.trim() === '') {
      return res.status(400).json({ message: '联系电话不能为空' });
    }
    
    // 调用数据库添加方法
    const newPackage = await db.addPackage({
      tracking_number: tracking_number.trim(),
      recipient_name: recipient_name.trim(),
      recipient_phone: recipient_phone.trim(),
      courier: courier?.trim() || '',
      remarks: remarks?.trim() || '',
      status: status || 'arrived',
      shelf_location: shelf_location
    });
    
    res.status(201).json({
      message: '包裹添加成功',
      id: newPackage.id,
      data: {
        tracking_number: newPackage.tracking_number,
        recipient_name: newPackage.recipient_name,
        recipient_phone: newPackage.recipient_phone,
        courier: newPackage.courier || '',
        remarks: newPackage.remarks,
        status: newPackage.status,
        shelf_location: newPackage.shelf_location,
        id: newPackage.id,
        arrival_time: newPackage.arrival_time
      }
    });
  } catch (error) {
    console.error('添加包裹数据库错误:', error);
    // 处理唯一约束错误
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: '该快递单号已存在' });
    }
    res.status(500).json({ message: '添加失败: ' + error.message });
  }
});

// 获取包裹 - GET /api/packages
router.get('/packages', async (req, res) => {
  try {
    console.log('获取包裹列表请求，参数:', req.query);
    
    // 从查询参数获取用户信息
    let role = req.query.role;
    let phone = req.query.phone;
    let sortField = req.query.sort_field;
    let sortDirection = req.query.sort_direction;
    
    console.log('最终查询参数角色:', role);
    console.log('最终查询参数手机号:', phone);
    console.log('排序参数:', { sortField, sortDirection });
    
    // 验证排序字段，只允许有效字段
    const validFields = ['id', 'tracking_number', 'recipient_name', 'recipient_phone', 'courier', 'arrival_time', 'pickup_time', 'outbound_time', 'status'];
    const validDirections = ['ASC', 'DESC'];
    
    const safeField = validFields.includes(sortField) ? sortField : 'arrival_time';
    const safeDirection = validDirections.includes(sortDirection?.toUpperCase()) ? sortDirection.toUpperCase() : 'DESC';
    
    // 管理员可以获取所有包裹（有role=admin参数）
    if (role === 'admin') {
      console.log('管理员模式：返回所有包裹');
      try {
        const packages = await db.getAllPackages(sortField, sortDirection);
        return res.json({ data: packages });
      } catch (dbError) {
        console.error('管理员获取包裹列表数据库错误:', dbError);
        return res.status(500).json({ message: '管理员获取包裹列表失败' });
      }
    }
    
    // 普通用户可以匿名查询，不再强制要求phone参数
    if (!phone) {
      // 如果没有提供手机号，返回空结果
      return res.json({ data: [] });
    }
    
    try {
      const [rows] = await db.pool.query(
        `SELECT * FROM packages WHERE recipient_phone = ? ORDER BY ${safeField} ${safeDirection}`,
        [phone]
      );
      console.log(`查询手机号 ${phone} 的包裹，结果数:`, rows.length, `排序字段: ${safeField}，排序方向: ${safeDirection}`);
      return res.json({ data: rows });
    } catch (dbError) {
      console.error('查询包裹数据库错误:', dbError);
      return res.status(500).json({ message: '查询失败: ' + dbError.message });
    }
  } catch (error) {
    console.error('获取包裹异常:', error);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

// 搜索包裹 - GET /api/packages/search?keyword=...
router.get('/packages/search', async (req, res) => {
  try {
    const keyword = req.query.keyword || '';
    const role = req.query.role;
    const phone = req.query.phone;
    const sortField = req.query.sort_field;
    const sortDirection = req.query.sort_direction;
    
    console.log('搜索请求参数:', { keyword, role, phone, sortField, sortDirection });
    
    // 验证排序字段，只允许有效字段
    const validFields = ['id', 'tracking_number', 'recipient_name', 'recipient_phone', 'courier', 'arrival_time', 'pickup_time', 'outbound_time', 'status'];
    const validDirections = ['ASC', 'DESC'];
    
    const safeField = validFields.includes(sortField) ? sortField : 'arrival_time';
    const safeDirection = validDirections.includes(sortDirection?.toUpperCase()) ? sortDirection.toUpperCase() : 'DESC';
    
    if (role === 'admin') {
      // 管理员可以搜索所有包裹
      if (!keyword.trim()) {
        // 空关键词返回所有包裹
        const packages = await db.getAllPackages(sortField, sortDirection);
        return res.json({ data: packages });
      }
      
      const results = await db.searchPackages(keyword.trim(), sortField, sortDirection);
      return res.json({ data: results });
    } else {
      // 普通用户可以匿名搜索，不再强制要求phone参数
      if (!keyword.trim() && !phone) {
        // 如果没有关键词和手机号，返回空结果
        return res.json({ data: [] });
      }
      
      if (!keyword.trim()) {
        // 空关键词返回该手机号所有包裹
        const [rows] = await db.pool.query(
          `SELECT * FROM packages WHERE recipient_phone = ? ORDER BY ${safeField} ${safeDirection}`,
          [phone]
        );
        console.log(`查询手机号 ${phone} 的包裹，结果数:`, rows.length);
        return res.json({ data: rows });
      }
      
      // 搜索包裹，有phone参数时按手机号过滤，没有时不限制
      let query, params;
      if (phone) {
        // 有手机号参数时，按手机号和关键词搜索
        query = `SELECT * FROM packages WHERE recipient_phone = ? AND 
        (tracking_number LIKE ? OR recipient_name LIKE ? OR recipient_phone LIKE ?) 
        ORDER BY ${safeField} ${safeDirection}`;
        params = [phone, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`];
        console.log(`搜索手机号 ${phone} 包含关键词 ${keyword} 的包裹`);
      } else {
        // 没有手机号参数时，直接按关键词搜索
        query = `SELECT * FROM packages WHERE 
        (tracking_number LIKE ? OR recipient_name LIKE ? OR recipient_phone LIKE ?) 
        ORDER BY ${safeField} ${safeDirection}`;
        params = [`%${keyword}%`, `%${keyword}%`, `%${keyword}%`];
        console.log(`直接搜索包含关键词 ${keyword} 的包裹`);
      }
      
      const [rows] = await db.pool.query(query, params);
      
      console.log(`搜索手机号 ${phone} 包含关键词 ${keyword} 的包裹，结果数:`, rows.length, `排序字段: ${safeField}，排序方向: ${safeDirection}`);
      return res.json({ data: rows });
    }
  } catch (error) {
    console.error('搜索包裹数据库错误:', error);
    res.status(500).json({ message: '搜索失败: ' + error.message });
  }
});

// 管理员登录 - POST /api/auth/login
router.post('/auth/login', async (req, res) => {
  try {
    const { username, password, role = 'admin' } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ message: '用户名和密码不能为空' });
    }
    
    let user;
    
    if (role === 'admin') {
      // 管理员登录
      user = await db.adminLogin(username, password);
      if (user) {
        user.role = 'admin';
      }
    } else {
      // 普通用户登录
      user = await db.userLogin(username, password);
      if (user) {
        user.role = 'user';
      }
    }
    
    if (user) {
      // 在实际应用中，这里应该返回JWT token
      // 现在为了简单，返回用户信息
      res.json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          role: user.role
        }
      });
    } else {
      res.status(401).json({ success: false, message: '用户名或密码错误' });
    }
  } catch (error) {
    console.error('登录处理错误:', error);
    res.status(500).json({ success: false, message: '登录失败: ' + error.message });
  }
});

// 用户注册 - POST /api/auth/register
router.post('/auth/register', async (req, res) => {
  try {
    const { username, password, role = 'admin' } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ message: '用户名和密码不能为空' });
    }
    
    if (username.length < 3) {
      return res.status(400).json({ message: '用户名至少需要3个字符' });
    }
    
    if (password.length < 6) {
      return res.status(400).json({ message: '密码至少需要6个字符' });
    }
    
    let newUser;
    
    if (role === 'admin') {
      // 注册管理员
      newUser = await db.registerAdmin(username, password);
      newUser.role = 'admin';
    } else {
      // 注册普通用户
      newUser = await db.registerUser(username, password);
      newUser.role = 'user';
    }
    
    res.status(201).json({
      success: true,
      user: newUser
    });
  } catch (error) {
    console.error('注册处理错误:', error);
    res.status(400).json({ success: false, message: error.message });
  }
});

// 获取当前管理员信息 - GET /api/auth/me
router.get('/auth/me', async (req, res) => {
  try {
    // 这里应该从token中获取管理员ID
    // 现在为了简单，假设前端会传递管理员ID
    const adminId = req.query.id;
    
    if (!adminId) {
      return res.status(401).json({ success: false, message: '未授权' });
    }
    
    const admin = await db.getAdminById(adminId);
    
    if (admin) {
      res.json({
        success: true,
        admin
      });
    } else {
      res.status(404).json({ success: false, message: '管理员不存在' });
    }
  } catch (error) {
    console.error('获取管理员信息错误:', error);
    res.status(500).json({ success: false, message: '获取管理员信息失败' });
  }
});

// 更新包裹状态 - PUT /api/packages/:id
router.put('/packages/:id', async (req, res) => {
  try {
    console.log('更新包裹状态请求:', req.params.id, req.body, req.query);
    console.log('请求会话信息:', req.session?.user);
    
    const id = parseInt(req.params.id);
    const { status } = req.body;
    
    // 验证状态值
    if (!status) {
      return res.status(400).json({ message: '状态不能为空' });
    }
    if (!['arrived', 'picked', 'returned'].includes(status)) {
      return res.status(400).json({ message: '状态必须是arrived、picked或returned' });
    }
    
    // 从查询参数和会话中获取用户信息
    let role = req.query.role;
    let phone = req.query.phone;
    
    // 尝试从会话中获取用户信息
    const sessionUser = req.session?.user;
    if (sessionUser) {
      console.log('从会话中获取到用户信息:', sessionUser.username, '角色:', sessionUser.role);
      if (!role) role = sessionUser.role;
      if (!phone && sessionUser.phone) phone = sessionUser.phone;
    }
    
    // 先查询包裹信息，用于权限检查
    const [packages] = await db.pool.query('SELECT * FROM packages WHERE id = ?', [id]);
    if (packages.length === 0) {
      return res.status(404).json({ message: '包裹不存在' });
    }
    
    const targetPackage = packages[0];
    
    // 检查包裹状态
    if (targetPackage.status === 'picked') {
      return res.status(400).json({ message: '包裹已被领取' });
    }
    
    // 移除权限验证，允许任何人操作包裹
    // 不再验证用户是否为管理员或是否为包裹的收件人
    
    // 直接使用数据库连接池执行更新
    try {
      // 更新包裹状态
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
      
      const [result] = await db.pool.query(sql, values);
      
      if (result.affectedRows > 0) {
        // 获取更新后的包裹信息
        const [updatedPackages] = await db.pool.query('SELECT * FROM packages WHERE id = ?', [id]);
        res.json({ 
          success: true, 
          message: '包裹状态更新成功',
          data: updatedPackages[0]
        });
      } else {
        res.status(404).json({ message: '包裹不存在或更新失败' });
      }
    } catch (dbError) {
      console.error('数据库更新错误:', dbError.message);
      res.status(500).json({ message: '数据库操作失败，请稍后重试' });
    }
  } catch (error) {
    console.error('请求处理错误:', error);
    res.status(500).json({ message: '服务器内部错误，请稍后重试' });
  }
});

// 删除包裹 - DELETE /api/packages/:id
router.delete('/packages/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // 验证ID
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({ message: '无效的包裹ID' });
    }
    
    const deleted = await db.deletePackage(id);
    
    if (deleted) {
      res.json({ message: '包裹删除成功' });
    } else {
      res.status(404).json({ message: '包裹不存在' });
    }
  } catch (error) {
    console.error('删除包裹数据库错误:', error);
    res.status(500).json({ message: '删除失败: ' + error.message });
  }
});

// 获取统计数据 - GET /api/statistics
router.get('/statistics', async (req, res) => {
  try {
    // 获取用户角色信息
    const role = req.query.role || (req.session && req.session.user && req.session.user.role) || 'user';
    
    // 权限控制：只有管理员可以访问统计数据
    if (role !== 'admin') {
      return res.status(403).json({ message: '权限不足，只有管理员可以访问统计数据' });
    }
    
    const statistics = await db.getStatistics();
    res.json(statistics);
  } catch (error) {
    console.error('获取统计数据数据库错误:', error);
    res.status(500).json({ message: '获取失败: ' + error.message });
  }
});

// 按收件人统计包裹 - GET /api/statistics/recipients
router.get('/statistics/recipients', async (req, res) => {
  try {
    // 获取用户角色信息
    const role = req.query.role || (req.session && req.session.user && req.session.user.role) || 'user';
    
    // 权限控制：只有管理员可以访问统计数据
    if (role !== 'admin') {
      return res.status(403).json({ message: '权限不足，只有管理员可以访问统计数据' });
    }
    
    const data = await db.getPackagesByRecipient();
    res.json(data);
  } catch (error) {
    console.error('按收件人统计包裹数据库错误:', error);
    res.status(500).json({ message: '获取失败: ' + error.message });
  }
});

// 获取快递公司分布
router.get('/statistics/types', async (req, res) => {
  try {
    // 获取用户角色信息
    const role = req.query.role || (req.session && req.session.user && req.session.user.role) || 'user';
    
    // 权限控制：只有管理员可以访问统计数据
    if (role !== 'admin') {
      return res.status(403).json({ message: '权限不足，只有管理员可以访问统计数据' });
    }
    
    const courierData = await db.getPackagesByType();
    
    // 如果数据库中没有数据，返回默认数据
    if (!courierData || !Array.isArray(courierData) || courierData.length === 0) {
      return res.json({
        labels: ['顺丰速运', '中通快递', '圆通速递', '韵达快递', '申通快递', '极兔速递', '其他'],
        data: [25, 15, 20, 18, 12, 5, 5]
      });
    }
    
    // 从数据库数据中提取labels和data
    const labels = courierData.map(item => item.type);
    const data = courierData.map(item => item.count);
    
    res.json({ labels, data });
  } catch (error) {
    console.error('获取快递公司分布失败:', error);
    res.status(500).json({ message: '服务器错误，获取快递公司分布失败' });
  }
});

// 获取趋势数据 - GET /api/trends
router.get('/trends', async (req, res) => {
  try {
    // 获取用户角色信息
    const role = req.query.role || (req.session && req.session.user && req.session.user.role) || 'user';
    
    // 权限控制：只有管理员可以访问趋势数据
    if (role !== 'admin') {
      return res.status(403).json({ message: '权限不足，只有管理员可以访问趋势数据' });
    }
    
    // 获取最近7天的数据
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 7);
    const formattedStartDate = startDate.toISOString().split('T')[0];
    
    const rawTrendData = await db.getTrendData(formattedStartDate);
    
    // 转换为前端图表期望的格式
    const labels = [];
    const data = [];
    const picked = [];
    const returned = [];
    
    // 生成最近7天的日期标签
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      // 格式化为MM-DD格式的具体日期
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const formattedDate = `${month}-${day}`;
      labels.push(formattedDate);
      
      // 查找对应日期的数据
      const dayData = rawTrendData.find(d => d.date === dateStr);
      data.push(dayData ? dayData.count : 0);
      picked.push(dayData ? dayData.picked_count : 0);
      returned.push(dayData ? dayData.returned_count : 0);
    }
    
    res.json({ labels, data, picked, returned });
  } catch (error) {
    console.error('获取趋势数据数据库错误:', error);
    res.status(500).json({ message: '获取失败: ' + error.message });
  }
});

// 不再使用session，这部分路由已被移除

// AI助手聊天接口 - POST /api/ai/chat
router.post('/ai/chat', async (req, res) => {
  try {
    const { message, context } = req.body;
    
    if (!message) {
      return res.status(400).json({ message: '消息内容不能为空' });
    }
    
    const result = await ai.chatWithAI(message, context);
    
    if (result.success) {
      res.json({
        success: true,
        response: result.response
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'AI处理失败',
        error: result.error
      });
    }
  } catch (error) {
    console.error('AI聊天接口错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误',
      error: error.message
    });
  }
});

// AI数据分析接口 - POST /api/ai/analyze
router.post('/ai/analyze', async (req, res) => {
  try {
    const { data, query } = req.body;
    
    if (!data || !query) {
      return res.status(400).json({ message: '数据和查询内容不能为空' });
    }
    
    const result = await ai.analyzePackageData(data, query);
    
    if (result.success) {
      res.json({
        success: true,
        analysis: result.analysis
      });
    } else {
      res.status(500).json({
        success: false,
        message: '数据分析失败',
        error: result.error
      });
    }
  } catch (error) {
    console.error('AI数据分析接口错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误',
      error: error.message
    });
  }
});

// AI包裹状态预测接口 - POST /api/ai/predict
router.post('/ai/predict', async (req, res) => {
  try {
    const { history } = req.body;
    
    if (!history) {
      return res.status(400).json({ message: '历史数据不能为空' });
    }
    
    const result = await ai.predictPackageStatus(history);
    
    if (result.success) {
      res.json({
        success: true,
        prediction: result.prediction
      });
    } else {
      res.status(500).json({
        success: false,
        message: '状态预测失败',
        error: result.error
      });
    }
  } catch (error) {
    console.error('AI状态预测接口错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器内部错误',
      error: error.message
    });
  }
});

module.exports = router;