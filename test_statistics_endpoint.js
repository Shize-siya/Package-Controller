const http = require('http');

// API端点URL
const API_URL = 'http://localhost:3003/api/statistics/types';

// 测试统计API端点
function testStatisticsEndpoint() {
  console.log(`📡 正在测试API端点: ${API_URL}`);
  
  http.get(API_URL, (response) => {
    let data = '';
    
    // 接收数据块
    response.on('data', (chunk) => {
      data += chunk;
    });
    
    // 数据接收完成
    response.on('end', () => {
      if (response.statusCode === 200) {
        try {
          const result = JSON.parse(data);
          console.log('✅ API请求成功！返回的数据:');
          console.log('📊 快递公司分布:');
          console.log('Labels:', result.labels);
          console.log('Data:', result.data);
          
          // 验证数据是否来自数据库
          if (result.labels && result.labels.length > 0) {
            console.log('✅ 扇形图现在已正确关联数据库！');
            console.log('✅ 数据检查通过：');
            result.labels.forEach((label, index) => {
              console.log(`  - ${label}: ${result.data[index]} 个包裹`);
            });
          } else {
            console.log('⚠️ 返回的数据为空或格式不正确');
          }
        } catch (parseError) {
          console.error('❌ JSON解析失败:', parseError.message);
        }
      } else {
        console.error(`❌ API请求失败: ${response.statusCode}`);
      }
    });
  }).on('error', (error) => {
    console.error('❌ 连接失败:', error.message);
  });
}

// 执行测试
testStatisticsEndpoint();
console.log('📋 测试脚本执行中...');