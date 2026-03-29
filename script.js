// 菜鸟驿站包裹管理系统 - 精简版初始化脚本

// 全局配置
const API_BASE_URL = 'http://localhost:3005/api';
window.API_BASE_URL = API_BASE_URL;

// 确保DOM加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM加载完成，开始初始化脚本...');
    
    // 检查登录状态
    checkLoginStatus();
    
    // 添加登录表单提交事件
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // 初始化导航菜单
    initNavigation();
    
    // 初始化搜索功能
    initSearch();
    
    // 初始化操作按钮
    initActionButtons();
});

// 检查登录状态
function checkLoginStatus() {
    console.log('检查登录状态...');
    const token = localStorage.getItem('token');
    const userRole = localStorage.getItem('userRole') || 'admin'; // 默认设置为管理员
    
    const loginContainer = document.getElementById('login-container');
    const mainContainer = document.getElementById('main-container');
    
    if (token && mainContainer && loginContainer) {
        // 已登录，显示主界面
        loginContainer.style.display = 'none';
        mainContainer.style.display = 'flex';
        
        // 设置用户角色显示
        const userInfoElement = document.getElementById('user-info');
        if (userInfoElement) {
            userInfoElement.textContent = `当前角色: ${userRole === 'admin' ? '管理员' : '用户'}`;
        }
        
        console.log('用户已登录，角色:', userRole);
    } else if (loginContainer && mainContainer) {
        // 未登录，显示登录界面
        loginContainer.style.display = 'flex';
        mainContainer.style.display = 'none';
        console.log('用户未登录，显示登录界面');
    }
}

// 处理登录
function handleLogin(e) {
    e.preventDefault();
    console.log('处理登录请求...');
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const roleSelect = document.getElementById('role');
    const userRole = roleSelect ? roleSelect.value : 'admin';
    
    // 模拟登录验证
    if (username && password) {
        console.log('登录成功，设置用户信息');
        
        // 存储用户信息
        localStorage.setItem('token', 'mock-token-' + Date.now());
        localStorage.setItem('userRole', userRole);
        
        // 隐藏登录界面，显示主界面
        const loginContainer = document.getElementById('login-container');
        const mainContainer = document.getElementById('main-container');
        
        if (loginContainer) loginContainer.style.display = 'none';
        if (mainContainer) mainContainer.style.display = 'flex';
        
        // 更新用户信息显示
        const userInfoElement = document.getElementById('user-info');
        if (userInfoElement) {
            userInfoElement.textContent = `当前角色: ${userRole === 'admin' ? '管理员' : '用户'}`;
        }
        
        // 根据角色调整界面
        adjustUIForRole(userRole);
        
        // 显示欢迎消息
        alert('登录成功！欢迎回来，' + username);
    } else {
        alert('请输入用户名和密码');
    }
}

// 初始化导航菜单
function initNavigation() {
    console.log('初始化导航菜单...');
    
    // 添加导航项点击事件
    const navLinks = document.querySelectorAll('.sidebar-nav a');
    const contentSections = document.querySelectorAll('.content-section');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // 移除所有活动状态
            navLinks.forEach(l => l.classList.remove('active'));
            contentSections.forEach(section => section.classList.remove('active'));
            
            // 添加当前活动状态
            this.classList.add('active');
            
            // 显示对应内容
            const targetId = this.getAttribute('href').substring(1);
            const targetSection = document.getElementById(targetId);
            if (targetSection) {
                targetSection.classList.add('active');
                console.log('切换到内容区域:', targetId);
            }
        });
    });
    
    // 默认激活第一个导航项
    if (navLinks.length > 0) {
        navLinks[0].click();
    }
}

// 初始化搜索功能
function initSearch() {
    console.log('初始化搜索功能...');
    
    const searchButton = document.getElementById('search-button');
    const searchInput = document.getElementById('search-input');
    
    if (searchButton && searchInput) {
        searchButton.addEventListener('click', performSearch);
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
    }
}

// 执行搜索
function performSearch() {
    const searchInput = document.getElementById('search-input');
    if (!searchInput) return;
    
    const query = searchInput.value.trim();
    console.log('执行搜索:', query);
    
    // 这里可以添加实际的搜索逻辑
    if (query) {
        alert('搜索功能: ' + query);
    } else {
        alert('请输入搜索内容');
    }
}

// 初始化操作按钮
function initActionButtons() {
    console.log('初始化操作按钮...');
    
    // 退出登录按钮
    const logoutButton = document.getElementById('logout-button');
    if (logoutButton) {
        logoutButton.addEventListener('click', handleLogout);
    }
    
    // 为表格中的操作按钮添加事件（如果存在）
    document.querySelectorAll('.btn-pickup').forEach(btn => {
        btn.addEventListener('click', function() {
            const packageId = this.getAttribute('data-id') || 'unknown';
            confirmAction('确认取件', packageId, 'pickup');
        });
    });
    
    document.querySelectorAll('.btn-return').forEach(btn => {
        btn.addEventListener('click', function() {
            const packageId = this.getAttribute('data-id') || 'unknown';
            confirmAction('确认退回', packageId, 'return');
        });
    });
    
    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', function() {
            const packageId = this.getAttribute('data-id') || 'unknown';
            confirmAction('确认删除', packageId, 'delete');
        });
    });
}

// 确认操作
function confirmAction(actionName, packageId, actionType) {
    if (confirm(`${actionName}包裹 ID: ${packageId}?`)) {
        console.log(`${actionType}包裹:`, packageId);
        // 这里可以添加实际的操作逻辑
        alert(`${actionName}成功！`);
    }
}

// 处理退出登录
function handleLogout() {
    console.log('处理退出登录...');
    
    // 清除本地存储
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    
    // 重新加载页面
    location.reload();
}

// 根据用户角色调整界面
function adjustUIForRole(role) {
    console.log('根据角色调整界面:', role);
    
    if (role === 'user') {
        // 普通用户：隐藏一些管理功能
        const adminOnlyElements = document.querySelectorAll('.admin-only');
        adminOnlyElements.forEach(el => {
            el.style.display = 'none';
        });
    } else {
        // 管理员：显示所有功能
        const adminOnlyElements = document.querySelectorAll('.admin-only');
        adminOnlyElements.forEach(el => {
            el.style.display = '';
        });
    }
}

// 添加一些测试数据显示函数
function displayTestData() {
    console.log('显示测试数据...');
    
    // 这里可以添加测试数据填充逻辑
    // 例如：填充表格、统计数据等
}

// 错误处理函数
function handleError(error) {
    console.error('发生错误:', error);
    alert('操作失败，请稍后再试');
}