const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
const app = express();
const PORT = process.env.PORT || 3005;
const router = require('./routes');
const db = require('./db');

// 中间件
app.use(cors({
  origin: ['http://localhost:3005', 'https://servicewechat.com'], // 更新为正确的端口
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// 处理预检请求
app.options('*', cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 只对API响应设置JSON Content-Type
app.use('/api', (req, res, next) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  next();
});

// 配置静态文件服务
app.use(express.static(path.join(__dirname, '.')));

// 提供login.html作为根路径响应
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'login.html'));
});

// 提供dashboard.html页面
app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'dashboard.html'));
});

// 确保静态文件正确提供
app.get('*.html', (req, res) => {
  const fileName = req.path.split('/').pop();
  res.sendFile(path.join(__dirname, fileName));
});

// 初始化数据库
async function initializeDatabase() {
  try {
    console.log('=== 开始数据库初始化 ===');
    
    // 先测试连接
    console.log('测试数据库连接...');
    const testResult = await db.testConnection();
    
    if (testResult.success) {
      console.log('✅ 数据库连接测试成功');
      // 从日志看，数据库似乎已经初始化了，所以这里不需要额外的初始化函数调用
      console.log('✅ 数据库已准备就绪');
    } else {
      console.error('❌ 数据库连接测试失败');
      console.error('错误代码:', testResult.error.code);
      console.error('错误信息:', testResult.error.message);
      console.error('数据库连接配置:');
      console.error('  - 主机: localhost');
      console.error('  - 端口: 3306');
      console.error('  - 用户: root');
      console.error('  - 密码: 336891ty');
      console.error('  - 数据库: package_management');
      console.error('');
      console.error('请确认:');
      console.error('1. MySQL服务(MySQL80)正在运行');
      console.error('2. 连接配置正确');
      console.error('3. root用户有权限连接和创建数据库');
    }
  } catch (error) {
    console.error('❌ 数据库初始化过程中发生异常');
    console.error('错误类型:', error.constructor.name);
    console.error('错误信息:', error.message);
    console.error('错误堆栈:', error.stack);
  } finally {
    console.log('=== 数据库初始化完成 ===');
  }
}

// 使用路由
app.use('/api', router);

// 启动服务器
async function startServer() {
  console.log('=== 启动服务器 ===');
  console.log(`配置的端口: ${PORT}`);
  
  try {
    // 先初始化数据库
    console.log('步骤1: 初始化数据库...');
    await initializeDatabase();
    
    // 然后启动服务器
    console.log('步骤2: 启动HTTP服务器...');
    app.listen(PORT, () => {
      console.log('✅ 服务器启动成功!');
      console.log(`服务器运行在 http://localhost:${PORT}`);
      console.log(`API 基础URL: http://localhost:${PORT}/api`);
      console.log('');
      console.log('可用API端点:');
      console.log('  GET    /api/test                 - 测试API连接');
      console.log('  GET    /api/database/status      - 数据库状态检查');
      console.log('  GET    /api/packages             - 获取包裹列表');
      console.log('  GET    /api/packages/search      - 搜索包裹');
      console.log('  POST   /api/packages             - 添加包裹');
      console.log('  PUT    /api/packages/:id         - 更新包裹状态');
      console.log('  DELETE /api/packages/:id         - 删除包裹');
      console.log('  POST   /api/auth/login           - 用户登录');
      console.log('  POST   /api/auth/register        - 用户注册');
      console.log('  GET    /api/auth/me              - 获取当前用户信息');
      console.log('  GET    /api/statistics           - 获取统计数据');
      console.log('  GET    /api/trends               - 获取趋势数据');
      console.log('');
      console.log(`请访问 http://localhost:${PORT}/api/test 测试API连接`);
      console.log(`📝 提示: 访问 http://localhost:${PORT}/api/database/status 检查数据库连接状态`);
    });
  } catch (error) {
    console.error('❌ 服务器启动过程中发生异常');
    console.error('错误信息:', error.message);
    console.error('错误堆栈:', error.stack);
  }
}

// 启动服务器
startServer();

// 导出app用于测试
module.exports = app;