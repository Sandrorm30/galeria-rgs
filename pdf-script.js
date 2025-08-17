// VERIFICAÇÃO DE AUTENTICAÇÃO ESPECÍFICA PARA PDF VIEWER
(function() {
    function checkAuthentication() {
        const session = localStorage.getItem('unified_system_session');
        
        if (!session) {
            redirectToLogin();
            return false;
        }
        
        try {
            const sessionData = JSON.parse(session);
            
            // Verificar se tem permissão para PDFs
            if (!sessionData.permissions || !sessionData.permissions.includes('pdfs')) {
                alert('Você não tem permissão para acessar o visualizador de PDFs.');
                window.location.href = 'menu.html';
                return false;
            }
            
            console.log(`✅ Usuário autenticado no PDF viewer: ${sessionData.name}`);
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

// CONFIGURAÇÃO DOS PDFs
const SPREADSHEET_ID = '1kC-FzTh9hD0dlW88U0d-TvkdMuZCpq6WePDxnkv-L3A'; // Substitua pelo ID da sua planilha de PDFs
const RANGE = 'A:B';

let pdfs = [];
let isTopDropdownOpen = false;
let isMobile = window.innerWidth <= 768;

// SUPRIMIR ERROS DE CONSOLE
function suppressAllErrors() {
    const originalWindowError = window.onerror;
    window.onerror = function(message, source, lineno, colno, error) {
        const suppressKeywords = [
            'SecurityError',
            'cross-origin',
            'iframe',
            'blocked',
            'permission denied',
            'Script error',
            'Non-Error promise rejection',
            'ResizeObserver loop limit',
            'Failed to execute \'postMessage\'',
            'Blocked autofocusing'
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
    
    // Suprimir unhandled promise rejections
    window.addEventListener('unhandledrejection', function(event) {
        const suppressKeywords = [
            'SecurityError',
            'cross-origin',
            'iframe',
            'blocked',
            'permission denied'
        ];
        
        if (event.reason && typeof event.reason.message === 'string' && 
            suppressKeywords.some(keyword => 
                event.reason.message.toLowerCase().includes(keyword.toLowerCase())
            )) {
            event.preventDefault();
        }
    });
    
    // Suprimir console.error
    const originalConsoleError = console.error;
    console.error = function(...args) {
        const message = args.join(' ').toLowerCase();
        const suppressKeywords = [
            'securityerror',
            'cross-origin',
            'iframe',
            'blocked',
            'permission denied',
            'mixed content',
            'cors',
            'same-origin policy',
            'resizeobserver loop',
            'postmessage'
        ];
        
        if (!suppressKeywords.some(keyword => message.includes(keyword))) {
            originalConsoleError.apply(console, args);
        }
    };
    
    // Suprimir console.warn
    const originalConsoleWarn = console.warn;
    console.warn = function(...args) {
        const message = args.join(' ').toLowerCase();
        const suppressKeywords = [
            'cross-origin',
            'iframe',
            'mixed content',
            'cors',
            'resizeobserver'
        ];
        
        if (!suppressKeywords.some(keyword => message.includes(keyword))) {
            originalConsoleWarn.apply(console, args);
        }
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

// CARREGAR DADOS DO GOOGLE SHEETS
async function loadPDFsFromSheets() {
    const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:csv&range=${RANGE}`;
    
    try {
        showLoading('Carregando lista de PDFs...');
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const csvText = await response.text();
        const rows = csvText.split('\n');
        pdfs = [];
        
        for (let i = 1; i < rows.length; i++) {
            if (!rows[i] || rows[i].trim() === '') continue;
            
            const row = parseCSVRow(rows[i]);
            
            if (row.length >= 2 && row[0] && row[1]) {
                const name = row[0].trim();
                const url = row[1].trim();
                
                if (name && url && isValidURL(url)) {
                    pdfs.push({ name, url });
                }
            }
        }

        hideLoading();
        
        if (pdfs.length === 0) {
            showError('Nenhum PDF encontrado na planilha.');
            return;
        }

        populateTopDropdown();
        console.log(`✅ ${pdfs.length} PDFs carregados com sucesso`);
        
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

    pdfs.forEach((pdf, index) => {
        if (topMenu) {
            const item = document.createElement('div');
            item.className = 'top-dropdown-item';
            item.textContent = pdf.name;
            item.onclick = () => selectPDF(index);
            topMenu.appendChild(item);
        }
    });

    if (pdfs.length > 0) {
        selectPDF(0);
    }
}

function toggleTopDropdown() {
    const topMenu = document.getElementById('top-dropdown-menu');
    const arrow = document.querySelector('.top-arrow');
    
    isTopDropdownOpen = !isTopDropdownOpen;
    
    if (arrow) {
        if (isTopDropdownOpen) {
            arrow.classList.add('rotated');
        } else {
            arrow.classList.remove('rotated');
        }
    }
    
    if (topMenu) {
        if (isTopDropdownOpen) {
            topMenu.classList.add('show');
        } else {
            topMenu.classList.remove('show');
        }
    }
}

function closeTopDropdown() {
    const topMenu = document.getElementById('top-dropdown-menu');
    const arrow = document.querySelector('.top-arrow');
    
    if (arrow) arrow.classList.remove('rotated');
    if (topMenu) topMenu.classList.remove('show');
    
    isTopDropdownOpen = false;
}

// SELEÇÃO DE PDF
function selectPDF(index) {
    if (index < 0 || index >= pdfs.length) return;

    const pdf = pdfs[index];
    const topText = document.getElementById('top-selected-text');
    const pdfContainer = document.getElementById('pdf-container');
    
    if (topText) topText.textContent = pdf.name;
    
    closeTopDropdown();

    showLoading('Carregando PDF...');
    
    if (pdfContainer) {
        pdfContainer.innerHTML = '';
        pdfContainer.style.display = 'none';
    }

    createPDFViewer(pdf.url, pdf.name);
}

// CRIAR VISUALIZADOR PDF
function createPDFViewer(pdfUrl, pdfName) {
    const pdfContainer = document.getElementById('pdf-container');
    if (!pdfContainer) return;

    let embedUrl = convertToEmbedUrl(pdfUrl);
    
    const iframe = document.createElement('iframe');
    iframe.style.cssText = `
        width: 100%;
        height: 100%;
        border: none;
        border-radius: 8px;
        background: white;
    `;
    iframe.src = embedUrl;
    iframe.title = pdfName;
    
    iframe.onerror = () => {
        // Erro já suprimido
    };
    
    const controls = document.createElement('div');
    controls.style.cssText = `
        position: absolute;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 0, 0, 0.8);
        border-radius: 25px;
        padding: 10px 20px;
        display: flex;
        gap: 15px;
        align-items: center;
        z-index: 1000;
        backdrop-filter: blur(10px);
    `;
    
    const openBtn = document.createElement('button');
    openBtn.innerHTML = '🔗 Abrir Original';
    openBtn.style.cssText = `
        background: rgba(255, 255, 255, 0.2);
        border: 1px solid rgba(255, 255, 255, 0.3);
        border-radius: 20px;
        padding: 8px 16px;
        color: white;
        cursor: pointer;
        font-size: 12px;
        transition: all 0.3s ease;
    `;
    openBtn.onclick = () => window.open(pdfUrl, '_blank');
    
    const downloadBtn = document.createElement('button');
    downloadBtn.innerHTML = '⬇️ Download';
    downloadBtn.style.cssText = `
        background: rgba(255, 255, 255, 0.2);
        border: 1px solid rgba(255, 255, 255, 0.3);
        border-radius: 20px;
        padding: 8px 16px;
        color: white;
        cursor: pointer;
        font-size: 12px;
        transition: all 0.3s ease;
    `;
    downloadBtn.onclick = () => downloadPDF(pdfUrl, pdfName);
    
    [openBtn, downloadBtn].forEach(btn => {
        btn.addEventListener('mouseover', () => {
            btn.style.background = 'rgba(255, 255, 255, 0.3)';
            btn.style.transform = 'translateY(-1px)';
        });
        btn.addEventListener('mouseout', () => {
            btn.style.background = 'rgba(255, 255, 255, 0.2)';
            btn.style.transform = 'translateY(0)';
        });
    });
    
    controls.appendChild(openBtn);
    controls.appendChild(downloadBtn);
    
    pdfContainer.appendChild(iframe);
    pdfContainer.appendChild(controls);
    
    pdfContainer.style.display = 'block';
    hideLoading();
    
    console.log(`✅ PDF carregado: ${pdfName}`);
}

function convertToEmbedUrl(url) {
    if (url.includes('drive.google.com')) {
        const fileId = url.match(/[-\w]{25,}/);
        if (fileId) {
            return `https://drive.google.com/file/d/${fileId[0]}/preview`;
        }
    }
    
    if (url.includes('dropbox.com')) {
        return url.replace('?dl=0', '').replace('?raw=1', '') + '?raw=1';
    }
    
    if (url.includes('onedrive.live.com') || url.includes('1drv.ms')) {
        return url.replace('/view?', '/embed?');
    }
    
    if (url.endsWith('.pdf')) {
        return url;
    }
    
    return url;
}

function downloadPDF(url, filename) {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename + '.pdf';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
    localStorage.setItem('pdf-viewer-orientation', orientation);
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
    
    const savedOrientation = localStorage.getItem('pdf-viewer-orientation') || 'portrait';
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

// Navegação por teclado
function handleKeyboard(event) {
    if (!pdfs.length) return;
    
    const selectedTextElement = document.getElementById('top-selected-text');
    const currentText = selectedTextElement ? selectedTextElement.textContent : '';
    const currentIndex = pdfs.findIndex(pdf => pdf.name === currentText);
    
    switch(event.key) {
        case 'ArrowDown':
        case 'ArrowRight':
            event.preventDefault();
            const nextIndex = (currentIndex + 1) % pdfs.length;
            selectPDF(nextIndex);
            break;
            
        case 'ArrowUp':
        case 'ArrowLeft':
            event.preventDefault();
            const prevIndex = currentIndex <= 0 ? pdfs.length - 1 : currentIndex - 1;
            selectPDF(prevIndex);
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

window.addEventListener('resize', () => {
    checkMobile();
});

window.addEventListener('load', () => {
    console.log('🚀 Iniciando visualizador de PDFs...');
    
    suppressAllErrors();
    checkMobile();
    setupTopBarEvents();
    loadPDFsFromSheets();
    loadSavedOrientation();
});

window.addEventListener('online', () => {
    console.log('🌐 Conexão restaurada');
    if (pdfs.length === 0) {
        loadPDFsFromSheets();
    }
});

window.addEventListener('offline', () => {
    console.log('⚠️ Conexão perdida');
    showError('Conexão com a internet perdida.');
});

function reloadData() {
    pdfs = [];
    const elements = ['top-dropdown-menu', 'top-selected-text', 'pdf-container'];
    
    elements.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            if (id === 'top-dropdown-menu') {
                element.innerHTML = '';
            } else if (id === 'top-selected-text') {
                element.textContent = 'Selecione um PDF';
            } else if (id === 'pdf-container') {
                element.style.display = 'none';
                element.innerHTML = '';
            }
        }
    });
    
    loadPDFsFromSheets();
}

window.reloadPDFs = reloadData;

console.log('📄 Visualizador de PDFs - Script carregado');
