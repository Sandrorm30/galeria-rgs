// VERIFICAÇÃO DE AUTENTICAÇÃO E CARREGAMENTO DO MENU
(function() {
    let currentUser = null;

    function checkAuthentication() {
        const session = localStorage.getItem('unified_system_session');
        
        if (!session) {
            redirectToLogin();
            return false;
        }
        
        try {
            currentUser = JSON.parse(session);
            console.log(`✅ Usuário autenticado: ${currentUser.name} (${currentUser.level})`);
            return true;
        } catch (error) {
            localStorage.removeItem('unified_system_session');
            redirectToLogin();
            return false;
        }
    }
    
    function redirectToLogin() {
        console.log('🔐 Redirecionando para login...');
        window.location.href = 'login.html';
    }

    function updateUserInfo() {
        const userNameElement = document.getElementById('user-name');
        if (userNameElement && currentUser) {
            userNameElement.textContent = `👋 ${currentUser.name}`;
        }
    }

    function createMenuOptions() {
        const menuOptions = document.getElementById('menu-options');
        if (!menuOptions || !currentUser) return;

        menuOptions.innerHTML = '';

        // Opção 1: Galeria de Imagens (sempre disponível)
        if (currentUser.permissions.includes('images')) {
            const imagesOption = document.createElement('div');
            imagesOption.className = 'menu-option';
            imagesOption.innerHTML = `
                <span class="menu-option-icon">🖼️</span>
                <h3>Galeria de Imagens</h3>
                <p>Visualize e navegue pela coleção de imagens com interface responsiva e controles intuitivos.</p>
                <div class="menu-option-badge">Disponível</div>
            `;
            imagesOption.addEventListener('click', () => {
                console.log('📸 Acessando galeria de imagens...');
                window.location.href = 'gallery.html';
            });
            menuOptions.appendChild(imagesOption);
        }

        // Opção 2: Visualizador de PDFs (apenas acesso total)
        if (currentUser.permissions.includes('pdfs')) {
            const pdfsOption = document.createElement('div');
            pdfsOption.className = 'menu-option';
            pdfsOption.innerHTML = `
                <span class="menu-option-icon">📄</span>
                <h3>Visualizador de PDFs</h3>
                <p>Acesse e visualize documentos PDF com controles avançados e interface otimizada.</p>
                <div class="menu-option-badge">Premium</div>
            `;
            pdfsOption.addEventListener('click', () => {
                console.log('📄 Acessando visualizador de PDFs...');
                window.location.href = 'pdf-viewer.html';
            });
            menuOptions.appendChild(pdfsOption);
        } else {
            // Mostrar opção bloqueada para usuários básicos
            const pdfsOption = document.createElement('div');
            pdfsOption.className = 'menu-option disabled';
            pdfsOption.innerHTML = `
                <span class="menu-option-icon">🔒</span>
                <h3>Visualizador de PDFs</h3>
                <p>Acesso restrito. Entre em contato com o administrador para obter permissões.</p>
                <div class="menu-option-badge">Bloqueado</div>
            `;
            menuOptions.appendChild(pdfsOption);
        }

        // Opção 3: Configurações (apenas para admins)
        if (currentUser.level === 'full') {
            const settingsOption = document.createElement('div');
            settingsOption.className = 'menu-option';
            settingsOption.innerHTML = `
                <span class="menu-option-icon">⚙️</span>
                <h3>Configurações</h3>
                <p>Gerencie usuários, permissões e configurações do sistema.</p>
                <div class="menu-option-badge">Admin</div>
            `;
            settingsOption.addEventListener('click', () => {
                alert('🚧 Área de configurações em desenvolvimento!');
            });
            menuOptions.appendChild(settingsOption);
        }
    }

    function setupLogoutButton() {
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                if (confirm('Deseja realmente sair do sistema?')) {
                    localStorage.removeItem('unified_system_session');
                    console.log('🚪 Logout realizado');
                    window.location.href = 'login.html';
                }
            });
        }
    }

    // Verificar autenticação e carregar menu
    if (!checkAuthentication()) {
        return;
    }

    // Event listeners
    window.addEventListener('load', () => {
        updateUserInfo();
        createMenuOptions();
        setupLogoutButton();
        
        console.log('🎯 Menu principal carregado');
    });

})();
