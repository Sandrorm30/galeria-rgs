// VERIFICAÇÃO DE AUTENTICAÇÃO ESPECÍFICA PARA GALERIA
(function() {
    function checkAuthentication() {
        const session = localStorage.getItem('unified_system_session');
        
        if (!session) {
            redirectToLogin();
            return false;
        }
        
        try {
            const sessionData = JSON.parse(session);
            
            // Verificar se tem permissão para imagens
            if (!sessionData.permissions || !sessionData.permissions.includes('images')) {
                alert('Você não tem permissão para acessar a galeria de imagens.');
                window.location.href = 'menu.html';
                return false;
            }
            
            console.log(`✅ Usuário autenticado na galeria: ${sessionData.name}`);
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
    
    if (!checkAuthentication()) {
        return;
    }
})();

// CONFIGURAÇÃO DA GALERIA
const SPREADSHEET_ID = '1OS6Wz9wtEAn39N7Zx9EizHaVm60CnHStUKjsWxelVUI'; // Substitua pelo ID da sua planilha de imagens
const RANGE = 'A:B';

let images = [];
let isTopDropdownOpen = false;
let isMobile = window.innerWidth <= 768;
let hideControlsTimeout;
let controlsAreVisible = false;

// SUPRIMIR ERROS DE CONSOLE
function suppressAllErrors() {
    const originalWindowError = window.onerror;
    window.onerror = function(message, source, lineno, colno, error) {
        const suppressKeywords = [
            'SecurityError',
            'cross-origin',
            'blocked',
            'permission denied',
            'Script error',
            'Non-Error promise rejection'
        ];
        
        if (typeof message === 'string' && suppressKeywords.some(keyword => 
            message.toLowerCase().includes(keyword.toLowerCase())
        )) {
            return true;
        }
        
        if (originalWindowError) {
            return originalWindowError.apply(this, arguments);
        }
        return false;
    };
}

// DETECTAR MOBILE
function checkMobile() {
    const wasMobile = isMobile;
    isMobile = window.innerWidth <= 768;
    
    if (wasMobile !== isMobile) {
        populateTopDropdown();
    }
}

// CARREGAR IMAGENS DO GOOGLE SHEETS
async function loadImagesFromSheets() {
    const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:csv&range=${RANGE}`;
    
    try {
        showLoading('Carregando galeria de imagens...');
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const csvText = await response.text();
        const rows = csvText.split('\n');
        images = [];
        
        for (let i = 1; i < rows.length; i++) {
            if (!rows[i] || rows[i].trim() === '') continue;
            
            const row = parseCSVRow(rows[i]);
            
            if (row.length >= 2 && row[0] && row[1]) {
                const name = row[0].trim();
                const url = row[1].trim();
                
                if (name && url && isValidURL(url)) {
                    images.push({ name, url });
                }
            }
        }

        hideLoading();
        
        if (images.length === 0) {
            showError('Nenhuma imagem encontrada na planilha.');
            return;
        }

        populateTopDropdown();
        console.log(`✅ ${images.length} imagens carregadas com sucesso`);
        
    } catch (error) {
        hideLoading();
        console.error('Erro ao carregar dados:', error);
        
        if (error.message.includes('404')) {
            showError('Planilha não encontrada. Verifique o ID da planilha.');
        } else if (error.message.includes('403')) {
            showError('Acesso negado. Certifique-se de que a planilha está pública.');
        } else {
            showError('Erro ao conectar com a planilha. Verifique sua conexão.');
        }
    }
}

function parseCSVRow(row) {
    const result = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < row.length; i++) {
        const char = row[i];
        
        if (char === '"') {
            if (inQuotes && row[i + 1] === '"') {
                current += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (char === ',' && !inQuotes) {
            result.push(current);
            current = '';
        } else {
            current += char;
        }
    }
    
    result.push(current);
    return result;
}

function isValidURL(string) {
    try {
        const url = new URL(string);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (_) {
        return false;
    }
}

function showLoading(message = 'Carregando...') {
    const loading = document.getElementById('loading');
    const textElement = loading.querySelector('div:last-child');
    if (textElement) {
        textElement.textContent = message;
    }
    loading.style.display = 'block';
}

function hideLoading() {
    const loading = document.getElementById('loading');
    if (loading) {
        loading.style.display = 'none';
    }
}

function showError(message) {
    const errorDiv = document.getElementById('error-message');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 10000);
    }
}

// DROPDOWN DO TOPO
function populateTopDropdown() {
    const topMenu = document.getElementById('top-dropdown-menu');
    
    if (topMenu) topMenu.innerHTML = '';

    images.forEach((image, index) => {
        if (topMenu) {
            const item = document.createElement('div');
            item.className = 'top-dropdown-item';
            item.textContent = image.name;
            item.onclick = () => selectImage(index);
            topMenu.appendChild(item);
        }
    });

    if (images.length > 0) {
        selectImage(0);
    }
}

function toggleTopDropdown() {
    const topMenu = document.getElementById('top-dropdown-menu');
    const arrows = document.querySelectorAll('.top-arrow');
    
    isTopDropdownOpen = !isTopDropdownOpen;
    
    // Manter controles visíveis enquanto dropdown está aberto
    if (isTopDropdownOpen && !isMobile) {
        keepControlsVisible();
    }
    
    // Atualizar seta
    arrows.forEach(arrow => {
        if (isTopDropdownOpen) {
            arrow.classList.add('rotated');
        } else {
            arrow.classList.remove('rotated');
        }
    });
    
    // Mostrar/ocultar menu
    if (topMenu) {
        if (isTopDropdownOpen) {
            topMenu.classList.add('show');
        } else {
            topMenu.classList.remove('show');
        }
    }
    
    console.log(`Dropdown ${isTopDropdownOpen ? 'aberto' : 'fechado'}`);
}

function closeTopDropdown() {
    const topMenu = document.getElementById('top-dropdown-menu');
    const arrows = document.querySelectorAll('.top-arrow');
    
    arrows.forEach(arrow => arrow.classList.remove('rotated'));
    if (topMenu) topMenu.classList.remove('show');
    
    isTopDropdownOpen = false;
    
    // Resetar timer de auto-hide quando dropdown fecha
    if (!isMobile) {
        showControlsOnMouseMove();
    }
}

// SELEÇÃO DE IMAGEM
function selectImage(index) {
    if (index < 0 || index >= images.length) return;

    const image = images[index];
    const topText = document.getElementById('top-selected-text');
    const imageContainer = document.getElementById('image-container');
    
    if (topText) topText.textContent = image.name;
    
    closeTopDropdown();

    showLoading('Carregando imagem...');
    
    if (imageContainer) {
        imageContainer.innerHTML = '';
        imageContainer.style.display = 'none';
    }

    createImageViewer(image.url, image.name);
}

// CRIAR VISUALIZADOR DE IMAGEM
function createImageViewer(imageUrl, imageName) {
    const imageContainer = document.getElementById('image-container');
    if (!imageContainer) return;

    const img = document.createElement('img');
    img.style.cssText = `
        width: 100%;
        height: 100%;
        object-fit: contain;
        border-radius: 8px;
        background: none;
    `;
    img.src = convertToDirectImageUrl(imageUrl);
    img.alt = imageName;
    img.title = imageName;
    
    img.onload = () => {
        imageContainer.style.display = 'block';
        hideLoading();
        console.log(`✅ Imagem carregada: ${imageName}`);
    };
    
    img.onerror = () => {
        showImageError(imageName, imageUrl);
    };
    
    imageContainer.appendChild(img);
}

// CONVERTER URLs PARA IMAGEM DIRETA
function convertToDirectImageUrl(url) {
    // Google Drive
    if (url.includes('drive.google.com')) {
        const fileId = url.match(/[-\w]{25,}/);
        if (fileId) {
            return `https://drive.google.com/uc?id=${fileId[0]}`;
        }
    }
    
    // Dropbox
    if (url.includes('dropbox.com')) {
        return url.replace('?dl=0', '?raw=1').replace('?dl=1', '?raw=1');
    }
    
    // OneDrive
    if (url.includes('onedrive.live.com') || url.includes('1drv.ms')) {
        return url.replace('/view?', '/download?');
    }
    
    return url;
}

function showImageError(imageName, imageUrl) {
    const imageContainer = document.getElementById('image-container');
    if (!imageContainer) return;
    
    imageContainer.innerHTML = `
        <div style="
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100%;
            color: white;
            text-align: center;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            border-radius: 8px;
            padding: 40px;
        ">
            <div style="font-size: 4rem; margin-bottom: 20px;">🖼️</div>
            <h2 style="margin-bottom: 10px; font-size: 1.5rem;">Erro ao Carregar Imagem</h2>
            <p style="margin-bottom: 20px; opacity: 0.9; font-size: 1.1rem;">${imageName}</p>
            <button onclick="window.open('${imageUrl}', '_blank')" style="
                background: rgba(255, 255, 255, 0.2);
                border: 1px solid rgba(255, 255, 255, 0.3);
                border-radius: 25px;
                padding: 12px 24px;
                color: white;
                cursor: pointer;
                font-size: 14px;
                margin-bottom: 10px;
                transition: all 0.3s ease;
            " onmouseover="this.style.background='rgba(255,255,255,0.3)'" onmouseout="this.style.background='rgba(255,255,255,0.2)'">
                🔗 Abrir Original
            </button>
            <button onclick="selectImage(0)" style="
                background: rgba(255, 255, 255, 0.2);
                border: 1px solid rgba(255, 255, 255, 0.3);
                border-radius: 25px;
                padding: 8px 16px;
                color: white;
                cursor: pointer;
                font-size: 12px;
                transition: all 0.3s ease;
            " onmouseover="this.style.background='rgba(255,255,255,0.3)'" onmouseout="this.style.background='rgba(255,255,255,0.2)'">
                ↺ Voltar à Primeira Imagem
            </button>
        </div>
    `;
    
    imageContainer.style.display = 'block';
    hideLoading();
}

function changeOrientation(orientation) {
    if (isMobile) {
        console.log('Orientação bloqueada no mobile');
        return;
    }
    
    console.log(`Mudando para orientação: ${orientation}`);
    
    document.body.className = '';
    document.body.offsetHeight;
    document.body.classList.add(orientation);
    
    updateOrientationButtons(orientation);
    localStorage.setItem('gallery-orientation', orientation);
}

function updateOrientationButtons(orientation) {
    const buttons = document.querySelectorAll('.orientation-btn');
    buttons.forEach(btn => btn.classList.remove('active'));
    
    const activeButton = document.getElementById(`btn-${orientation}`);
    if (activeButton) {
        activeButton.classList.add('active');
    }
}

function loadSavedOrientation() {
    if (isMobile) {
        document.body.classList.add('portrait');
        return;
    }
    
    const savedOrientation = localStorage.getItem('gallery-orientation') || 'portrait';
    changeOrientation(savedOrientation);
}

// SETUP INICIAL
function setupTopBarEvents() {
    // Botão do menu principal
    const menuBtn = document.getElementById('top-menu-btn');
    if (menuBtn) {
        menuBtn.addEventListener('click', () => {
            console.log('🏠 Voltando ao menu principal...');
            window.location.href = 'menu.html';
        });
    }
    
    // Botão de instalação
    /*
    const installBtn = document.getElementById('top-install-btn');
    if (installBtn) {
        installBtn.addEventListener('click', () => {
            if (window.pwaManager && window.pwaManager.handleInstallClick) {
                window.pwaManager.handleInstallClick();
            } else {
                alert('PWA Manager não encontrado');
            }
        });
    }
        */
    
    // Botão de logout
    const logoutBtn = document.getElementById('top-logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            if (confirm('Deseja realmente sair do sistema?')) {
                localStorage.removeItem('unified_system_session');
                window.location.href = 'login.html';
            }
        });
    }
    
    // Fechar dropdown ao clicar fora
    document.addEventListener('click', (event) => {
        if (!event.target.closest('.top-dropdown-wrapper')) {
            closeTopDropdown();
        }
    });
}

// SISTEMA DE AUTO-HIDE MELHORADO
// Função para mostrar controles
function showControlsOnMouseMove() {
    if (isMobile) return; // No mobile, controles sempre visíveis
    
    const controlsOverlay = document.getElementById('controls-overlay');
    const body = document.body;
    const topBar = document.querySelector('.top-dropdown-bar');
    
    if (!controlsAreVisible) {
        // Mostrar controles
        if (controlsOverlay) controlsOverlay.classList.add('show');
        if (body) body.classList.add('show-cursor');
        if (topBar) topBar.classList.add('visible');
        controlsAreVisible = true;
        console.log('Controles mostrados');
    }
    
    // Limpar timeout anterior
    clearTimeout(hideControlsTimeout);
    
    // Configurar novo timeout para ocultar
    hideControlsTimeout = setTimeout(() => {
        hideControlsAfterTimeout();
    }, 3000); // 3 segundos de inatividade
}

// Função para ocultar controles após timeout
function hideControlsAfterTimeout() {
    if (isMobile) return;
    if (isTopDropdownOpen) return; // Não ocultar se dropdown estiver aberto
    
    const controlsOverlay = document.getElementById('controls-overlay');
    const body = document.body;
    const topBar = document.querySelector('.top-dropdown-bar');
    
    if (controlsAreVisible) {
        // Ocultar controles
        if (controlsOverlay) controlsOverlay.classList.remove('show');
        if (body) body.classList.remove('show-cursor');
        if (topBar) topBar.classList.remove('visible');
        controlsAreVisible = false;
        console.log('Controles ocultos');
    }
}

// Função para forçar a ocultação (ao clicar na imagem)
function forceHideControls() {
    if (isMobile) return;
    
    clearTimeout(hideControlsTimeout);
    hideControlsAfterTimeout();
}

// Prevenir que controles se ocultem quando dropdown está aberto
function keepControlsVisible() {
    if (isMobile) return;
    
    clearTimeout(hideControlsTimeout);
    showControlsOnMouseMove(); // Resetar o timer
}

// Navegação por teclado
function handleKeyboard(event) {
    if (!images.length) return;
    
    const selectedTextElement = document.getElementById('top-selected-text');
    const currentText = selectedTextElement ? selectedTextElement.textContent : '';
    const currentIndex = images.findIndex(img => img.name === currentText);
    
    switch(event.key) {
        case 'ArrowDown':
        case 'ArrowRight':
            event.preventDefault();
            const nextIndex = (currentIndex + 1) % images.length;
            selectImage(nextIndex);
            break;
            
        case 'ArrowUp':
        case 'ArrowLeft':
            event.preventDefault();
            const prevIndex = currentIndex <= 0 ? images.length - 1 : currentIndex - 1;
            selectImage(prevIndex);
            break;
            
        case 'Escape':
            closeTopDropdown();
            break;
            
        case 'h':
        case 'H':
            window.location.href = 'menu.html';
            break;
    }
}

// EVENT LISTENERS
document.addEventListener('keydown', handleKeyboard);

// EVENT LISTENERS PARA AUTO-HIDE
document.addEventListener('mousemove', showControlsOnMouseMove);

document.addEventListener('click', (event) => {
    if (!isMobile && (event.target.closest('.image-container') || event.target.closest('.image-area'))) {
        if (!event.target.closest('.top-dropdown-wrapper') && !event.target.closest('.top-actions')) {
            forceHideControls();
        }
    }
});

// Manter controles visíveis quando interagindo com dropdown
document.addEventListener('mouseenter', (event) => {
    if (event.target.closest('.top-dropdown-wrapper') || event.target.closest('.top-actions')) {
        keepControlsVisible();
    }
});

window.addEventListener('resize', () => {
    checkMobile();
});

window.addEventListener('load', () => {
    console.log('🚀 Iniciando galeria de imagens...');
    
    suppressAllErrors();
    checkMobile();
    setupTopBarEvents();
    loadImagesFromSheets();
    loadSavedOrientation();
    
    // Inicializar com controles ocultos no desktop
    if (!isMobile) {
        setTimeout(() => {
            hideControlsAfterTimeout();
        }, 2000); // Ocultar após 2 segundos iniciais
    }
});

window.addEventListener('online', () => {
    console.log('🌐 Conexão restaurada');
    if (images.length === 0) {
        loadImagesFromSheets();
    }
});

window.addEventListener('offline', () => {
    console.log('⚠️ Conexão perdida');
    showError('Conexão com a internet perdida.');
});

function reloadData() {
    images = [];
    const elements = ['top-dropdown-menu', 'top-selected-text', 'image-container'];
    
    elements.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            if (id === 'top-dropdown-menu') {
                element.innerHTML = '';
            } else if (id === 'top-selected-text') {
                element.textContent = 'Selecione uma imagem';
            } else if (id === 'image-container') {
                element.style.display = 'none';
                element.innerHTML = '';
            }
        }
    });
    
    loadImagesFromSheets();
}

window.reloadImages = reloadData;

console.log('🖼️ Galeria de Imagens - Script carregado');
