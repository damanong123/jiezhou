const API_BASE = '/api';

document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    checkLoggedIn();
});

function checkLoggedIn() {
    const user = localStorage.getItem('rhythmGameUser');
    if (user && window.location.pathname.includes('login.html')) {
        window.location.href = 'game.html';
    }
}

async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const errorMessage = document.getElementById('errorMessage');
    
    if (!username || !password) {
        showError(errorMessage, '用户名和密码不能为空');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            localStorage.setItem('rhythmGameUser', JSON.stringify(data.user));
            window.location.href = 'game.html';
        } else {
            showError(errorMessage, data.message || '登录失败');
        }
    } catch (error) {
        showError(errorMessage, '网络错误，请稍后重试');
        console.error('Login error:', error);
    }
}

async function handleRegister(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const errorMessage = document.getElementById('errorMessage');
    
    if (!username || !password || !confirmPassword) {
        showError(errorMessage, '所有字段都不能为空');
        return;
    }
    
    if (password !== confirmPassword) {
        showError(errorMessage, '两次输入的密码不一致');
        return;
    }
    
    if (password.length < 4) {
        showError(errorMessage, '密码长度至少为4位');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            alert('注册成功！请登录');
            window.location.href = 'login.html';
        } else {
            showError(errorMessage, data.message || '注册失败');
        }
    } catch (error) {
        showError(errorMessage, '网络错误，请稍后重试');
        console.error('Register error:', error);
    }
}

function showError(element, message) {
    element.textContent = message;
    element.style.display = 'block';
    
    setTimeout(() => {
        element.style.display = 'none';
    }, 3000);
}
