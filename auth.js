// SISTEMA DE AUTENTICAÇÃO UNIFICADO
(function() {
    // USUÁRIOS E PERMISSÕES
    const users = {
        // Usuário básico - apenas imagens
        'PPD': {
            password: 'senha123',
            permissions: ['images'],
            level: 'basic',
            name: 'Usuário Básico'
        },
        // Usuário admin - imagens + PDFs
        'ADMIN': {
            password: 'admin456',
            permissions: ['images', 'pdfs'],
            level: 'full',
            name: 'Administrador'
        }
        // Adicione mais usuários conforme necessário
    };

    function validateCredentials(username, password) {
        const user = users[username.toUpperCase()];
        if (user && user.password === password) {
            return {
                valid: true,
                user: {
                    username: username.toUpperCase(),
                    permissions: user.permissions,
                    level: user.level,
                    name: user.name
                }
            };
        }
        return { valid: false };
    }

    function saveSession(userData) {
        const sessionData = {
            username: userData.username,
            permissions: userData.permissions,
            level: userData.level,
            name: userData.name,
            loginTime: new Date().toISOString()
        };
        localStorage.setItem('unified_system_session', JSON.stringify(sessionData));
    }

    function showLoading() {
        const loginBtn = document.querySelector('.login-btn');
        if (loginBtn) {
            loginBtn.classList.add('loading');
        }
    }

    function hideLoading() {
        const loginBtn = document.querySelector('.login-btn');
        if (loginBtn) {
            loginBtn.classList.remove('loading');
        }
    }

    function showError(message) {
        const errorDiv = document.getElementById('error-message');
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
            
            setTimeout(() => {
                errorDiv.style.display = 'none';
            }, 5000);
        }
    }

    function handleLogin(event) {
        event.preventDefault();
        
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        
        if (!username || !password) {
            showError('Por favor, preencha todos os campos.');
            return;
        }
        
        showLoading();
        
        // Simular delay de autenticação
        setTimeout(() => {
            const result = validateCredentials(username, password);
            
            if (result.valid) {
                console.log(`✅ Login realizado: ${result.user.name} (${result.user.level})`);
                saveSession(result.user);
                
                // Redirecionar para o menu de seleção
                window.location.href = 'menu.html';
            } else {
                hideLoading();
                showError('Usuário ou senha incorretos.');
                
                // Limpar campos
                document.getElementById('username').value = '';
                document.getElementById('password').value = '';
                document.getElementById('username').focus();
            }
        }, 800);
    }

    // Event listeners
    document.addEventListener('DOMContentLoaded', () => {
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', handleLogin);
        }
        
        // Focus no primeiro campo
        const usernameField = document.getElementById('username');
        if (usernameField) {
            usernameField.focus();
        }
    });

    console.log('🔐 Sistema de autenticação unificado carregado');
})();
