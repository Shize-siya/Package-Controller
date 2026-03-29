const mysql = require('mysql2/promise');

// 数据库配置
const dbConfig = {
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: '336891ty',
  database: 'package_management'
};

// 测试数据
const testPackages = [
  { tracking_number: 'SF1234567890', recipient_name: '张三', recipient_phone: '13800138001', courier: '顺丰速运' },
  { tracking_number: 'ZTO1234567890', recipient_name: '李四', recipient_phone: '13900139001', courier: '中通快递' },
  { tracking_number: 'YTO1234567890', recipient_name: '王五', recipient_phone: '13700137001', courier: '圆通速递' },
  { tracking_number: 'YD1234567890', recipient_name: '赵六', recipient_phone: '13600136001', courier: '韵达快递' },
  { tracking_number: 'STO1234567890', recipient_name: '钱七', recipient_phone: '13500135001', courier: '申通快递' },
  { tracking_number: 'JT1234567890', recipient_name: '孙八', recipient_phone: '13400134001', courier: '极兔速递' },
  { tracking_number: 'JD1234567890', recipient_name: '周九', recipient_phone: '13300133001', courier: '京东物流' },
  { tracking_number: 'SF1234567891', recipient_name: '吴十', recipient_phone: '13200132001', courier: '顺丰速运' },
  { tracking_number: 'ZTO1234567891', recipient_name: '郑十一', recipient_phone: '13100131001', courier: '中通快递' },
  { tracking_number: 'YTO1234567891', recipient_name: '陈十二', recipient_phone: '13000130001', courier: '圆通速递' }
];

// 添加测试数据的函数
async function addTestData() {
  let connection;
  try {
    // 创建数据库连接
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ 数据库连接成功');
    
    // 开始事务
    await connection.beginTransaction();
    
    // 批量插入测试数据
    for (const pkg of testPackages) {
      try {
        await connection.query(
          'INSERT IGNORE INTO packages (tracking_number, recipient_name, recipient_phone, courier, status) VALUES (?, ?, ?, ?, ?)',
          [pkg.tracking_number, pkg.recipient_name, pkg.recipient_phone, pkg.courier, 'arrived']
        );
        console.log(`✅ 成功添加包裹: ${pkg.tracking_number} (${pkg.courier})`);
      } catch (err) {
        console.log(`⚠️  包裹已存在或添加失败: ${pkg.tracking_number}`);
      }
    }
    
    // 提交事务
    await connection.commit();
    console.log('✅ 所有测试数据已添加完成');
  } catch (error) {
    // 发生错误时回滚事务
    if (connection) {
      await connection.rollback();
    }
    console.error('❌ 添加测试数据失败:', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('✅ 数据库连接已关闭');
    }
  }
}

// 执行函数
addTestData().then(() => {
  console.log('✅ 测试数据添加脚本执行完成');
});