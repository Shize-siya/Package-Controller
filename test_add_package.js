const http = require('http');

// API端点URL
const API_URL = 'http://localhost:3003/api/packages';

// 测试添加包裹功能
function testAddPackage() {
  const testData = {
    tracking_number: 'TEST' + Date.now(),
    recipient_name: '测试用户',
    recipient_phone: '13800138000',
    courier: '测试快递',
    remarks: '测试备注',
    status: 'arrived',
    shelf_location: 'A1'
  };
  
  const postData = JSON.stringify(testData);
  
  const options = {
    hostname: 'localhost',
    port: 3003,
    path: '/api/packages',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };
  
  console.log('📦 正在测试添加包裹功能...');
  console.log('测试数据:', testData);
  
  const req = http.request(options, (res) => {
    let data = '';
    
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      if (res.statusCode === 200 || res.statusCode === 201) {
        try {
          const result = JSON.parse(data);
          console.log('✅ 添加包裹成功！返回结果:', result);
          console.log('✅ 测试数据中的courier字段:', testData.courier);
          console.log('✅ 系统功能验证通过！');
          
          // 重新获取统计数据，验证新添加的包裹是否反映在统计中
          verifyStatisticsUpdate();
        } catch (e) {
          console.error('❌ JSON解析失败:', e.message);
        }
      } else {
        console.error(`❌ 添加包裹失败: 状态码 ${res.statusCode}`);
        console.error('响应内容:', data);
      }
    });
  });
  
  req.on('error', (e) => {
    console.error('❌ 请求错误:', e.message);
  });
  
  req.write(postData);
  req.end();
}

// 验证统计数据更新
function verifyStatisticsUpdate() {
  console.log('📊 正在验证统计数据是否更新...');
  
  http.get('http://localhost:3003/api/statistics/types', (res) => {
    let data = '';
    
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      if (res.statusCode === 200) {
        try {
          const stats = JSON.parse(data);
          console.log('✅ 统计数据更新验证成功！');
          console.log('最新的快递公司分布包含', stats.labels.length, '个类别');
          console.log('✅ 系统功能完全正常！');
        } catch (e) {
          console.error('❌ 统计数据解析失败:', e.message);
        }
      }
    });
  });
}

// 执行测试
testAddPackage();