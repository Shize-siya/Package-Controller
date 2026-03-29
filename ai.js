const { OpenAI } = require('openai');
require('dotenv').config();

// 初始化OpenAI客户端
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// 初始化DeepSeek客户端
const deepseek = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseURL: 'https://api.deepseek.com/v1'
});

// 系统提示，定义AI助手的角色和功能
const SYSTEM_PROMPT = `你是一个智能包裹管理系统助手，专注于帮助菜鸟驿站的工作人员和用户管理包裹。

请严格按照以下系统功能和操作步骤回答用户的问题，确保回答与系统的实际功能完全一致：

用户问题：如何添加新包裹？
回答：点击左侧导航菜单中的"添加包裹"，填写包裹号、收件人姓名、联系电话、快递公司等信息，点击提交按钮完成添加。

用户问题：如何查询包裹状态？
回答：点击左侧导航菜单中的"包裹管理"，在搜索框中输入包裹号、收件人姓名或手机号，点击搜索按钮查看结果。

用户问题：如何更新包裹状态？
回答：在包裹管理页面找到要更新的包裹，点击"更新状态"按钮，选择新的状态（待取件、已取件、已退回），点击确认按钮。

用户问题：如何查看数据分析？
回答：点击左侧导航菜单中的"数据分析"，查看包裹趋势图、每日包裹统计、快递公司分布和用户包裹数量统计。

请根据用户的具体问题，选择对应的回答。如果用户的问题与上述问题不完全匹配，请尝试理解用户的意图，选择最相关的回答。请直接回答用户的问题，不要添加任何无关的内容或开场白，确保回答简洁明了，与系统的实际功能完全一致。`;

// 模拟AI响应数据
const mockResponses = {
  '如何查询包裹状态？': '要查询包裹状态，您可以在包裹管理页面使用搜索功能，输入包裹号、收件人姓名或手机号进行查询。系统会显示包裹的当前状态，包括待取件、已取件或已退回。',
  '如何添加新包裹？': '添加新包裹非常简单，您只需在左侧导航栏点击"添加包裹"，然后填写包裹号、收件人姓名、联系电话和快递公司等信息，点击提交即可完成添加。',
  '包裹数据如何分析？': '系统提供了数据分析功能，您可以在"数据分析"页面查看包裹趋势图、每日包裹统计、快递公司分布和用户包裹数量统计等图表，帮助您了解包裹处理情况。',
  '包裹处理的最佳实践是什么？': '包裹处理的最佳实践包括：1. 及时扫描和录入包裹信息 2. 合理安排货架位置 3. 定期清理滞留包裹 4. 保持与收件人的良好沟通 5. 及时更新包裹状态。',
  '如何处理异常包裹？': '对于异常包裹，您可以在包裹管理页面将其标记为"已退回"状态，并记录相关备注信息。同时，建议您及时联系快递公司或收件人了解具体情况。',
  '系统有哪些功能？': '系统主要功能包括：包裹管理（添加、查询、更新状态、删除）、数据分析（趋势图、统计图表）、用户管理（登录、注册）和AI助手（智能问答）。',
  '如何提高包裹处理效率？': '提高包裹处理效率的方法包括：1. 使用条码扫描器快速录入包裹信息 2. 优化货架布局 3. 建立包裹分类系统 4. 利用系统的搜索和筛选功能 5. 定期培训员工。'
};

// 处理AI聊天请求
async function chatWithAI(message, context = {}) {
  try {
    console.log('用户消息:', message);
    console.log('消息类型:', typeof message);
    console.log('消息长度:', message.length);
    
    // 直接使用DeepSeek API，不使用预设回答
    try {
      console.log('使用DeepSeek API');
      const response = await deepseek.chat.completions.create({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: '你是一个智能包裹管理系统助手，专注于帮助菜鸟驿站的工作人员和用户管理包裹。你不仅要提供准确的操作步骤，还要保持友好、自然的语气，让回答更加人性化。\n\n系统的具体功能和操作步骤如下：\n\n1. 如何添加新包裹？\n点击左侧导航菜单中的"添加包裹"，填写包裹号、收件人姓名、联系电话、快递公司等信息，点击提交按钮完成添加。\n\n2. 如何查询包裹状态？\n点击左侧导航菜单中的"包裹管理"，在搜索框中输入包裹号、收件人姓名或手机号，点击搜索按钮查看结果。\n\n3. 如何更新包裹状态？\n在包裹管理页面找到要更新的包裹，点击"更新状态"按钮，选择新的状态（待取件、已取件、已退回），点击确认按钮。\n\n4. 如何查看数据分析？\n点击左侧导航菜单中的"数据分析"，查看包裹趋势图、每日包裹统计、快递公司分布和用户包裹数量统计。\n\n请根据用户的具体问题，提供与上述操作步骤完全一致的回答，同时使用友好、自然的语气，让回答更加人性化。' },
          { role: 'user', content: message }
        ],
        temperature: 0.8,
        max_tokens: 500,
        top_p: 1
      });

      console.log('DeepSeek API响应成功');
      console.log('DeepSeek API响应:', response.choices[0].message.content.trim());
      return {
        success: true,
        response: response.choices[0].message.content.trim()
      };
    } catch (deepseekError) {
      console.error('DeepSeek API错误:', deepseekError.message);
      return {
        success: false,
        error: deepseekError.message
      };
    }
  } catch (error) {
    console.error('AI聊天错误:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// 处理包裹数据分析请求
async function analyzePackageData(data, query) {
  try {
    const analysisPrompt = `请分析以下包裹数据并回答用户的问题：

数据：
${JSON.stringify(data, null, 2)}

用户问题：${query}

请提供：
1. 对数据的简要分析
2. 针对用户问题的具体回答
3. 相关的建议或见解`;

    const response = await deepseek.chat.completions.create({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: analysisPrompt }
      ],
      temperature: 0.7,
      max_tokens: 800,
      top_p: 1
    });

    return {
      success: true,
      analysis: response.choices[0].message.content.trim()
    };
  } catch (error) {
    console.error('数据分析错误:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// 处理包裹状态预测
async function predictPackageStatus(history) {
  try {
    const predictionPrompt = `基于以下包裹处理历史数据，预测包裹的可能状态和处理建议：

历史数据：
${JSON.stringify(history, null, 2)}

请提供：
1. 对包裹状态的预测
2. 可能的处理建议
3. 相关的注意事项`;

    const response = await deepseek.chat.completions.create({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: predictionPrompt }
      ],
      temperature: 0.7,
      max_tokens: 600,
      top_p: 1
    });

    return {
      success: true,
      prediction: response.choices[0].message.content.trim()
    };
  } catch (error) {
    console.error('状态预测错误:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

module.exports = {
  chatWithAI,
  analyzePackageData,
  predictPackageStatus
};