// 测试包裹统计API
const http = require('http');
const fs = require('fs');

// 测试API端点
const options = {
  hostname: 'localhost',
  port: 3005,
  path: '/api/statistics/recipients?role=admin',
  method: 'GET',
  headers: {
    'Content-Type': 'application/json'
  }
};

const req = http.request(options, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      const responseData = JSON.parse(data);
      
      console.log(`API返回状态码: ${res.statusCode}`);
      console.log(`数据类型: ${typeof responseData}`);
      console.log(`数据是否为数组: ${Array.isArray(responseData)}`);
      console.log(`数据长度: ${Array.isArray(responseData) ? responseData.length : '不是数组'}`);
      
      if (Array.isArray(responseData) && responseData.length > 0) {
        const firstUser = responseData[0];
        console.log('\n第一个用户数据结构:');
        console.log(`用户名: ${firstUser.name}`);
        console.log(`总数: ${firstUser.total}`);
        console.log(`是否有couriers字段: ${firstUser.hasOwnProperty('couriers')}`);
        console.log(`couriers数据类型: ${typeof firstUser.couriers}`);
        console.log(`couriers是否为数组: ${Array.isArray(firstUser.couriers)}`);
        
        console.log('\ncouriers数据样本:');
        if (typeof firstUser.couriers === 'object' && firstUser.couriers !== null) {
          if (Array.isArray(firstUser.couriers)) {
            // 如果是数组，打印前三个元素
            const firstThree = firstUser.couriers.slice(0, 3);
            firstThree.forEach(item => {
              console.log(`  - ${item.courier}: ${item.count}`);
            });
          } else {
            // 如果是对象，打印前三个键值对
            const firstThree = Object.entries(firstUser.couriers).slice(0, 3);
            firstThree.forEach(([key, value]) => {
              console.log(`  - ${key}: ${value}`);
            });
          }
        } else {
          console.log('  没有有效的couriers数据');
        }
        
        console.log('\n所有字段名称:');
        Object.keys(firstUser).forEach(key => {
          console.log(`- ${key}`);
        });
      } else {
        console.log('\n没有返回数据或数据不是数组');
        console.log('原始数据结构:', JSON.stringify(responseData, null, 2));
      }
      
      // 保存完整响应到文件
      fs.writeFileSync('api-response.json', JSON.stringify(responseData, null, 2));
      console.log('\n完整API响应已保存到 api-response.json');
      
    } catch (parseError) {
      console.error('解析JSON响应失败:', parseError.message);
      console.log('原始响应数据:', data);
    }
  });
});

req.on('error', (error) => {
  console.error('请求发送失败:', error.message);
});

req.end();