// Simplified Cloud Deployment Manager with LocalStorage

let deployments = [];
let servers = [];
let consoleLogs = [];
let selectedDeleteType = null;
let selectedDeleteIndex = null;

// LocalStorage Functions
function saveData() {
    localStorage.setItem('cloud_deployments', JSON.stringify(deployments));
    localStorage.setItem('cloud_servers', JSON.stringify(servers));
    localStorage.setItem('cloud_logs', JSON.stringify(consoleLogs));
}

function loadData() {
    const savedDeployments = localStorage.getItem('cloud_deployments');
    const savedServers = localStorage.getItem('cloud_servers');
    const savedLogs = localStorage.getItem('cloud_logs');
    
    if (savedDeployments) deployments = JSON.parse(savedDeployments);
    if (savedServers) servers = JSON.parse(savedServers);
    if (savedLogs) consoleLogs = JSON.parse(savedLogs);
}

function clearStorage() {
    localStorage.removeItem('cloud_deployments');
    localStorage.removeItem('cloud_servers');
    localStorage.removeItem('cloud_logs');
}

// Delete Modal Functions
function openDeleteModal(type) {
    selectedDeleteType = type;
    selectedDeleteIndex = null;
    
    const modal = document.getElementById('deleteModal');
    const deleteList = document.getElementById('deleteList');
    const confirmBtn = document.getElementById('confirmDeleteBtn');
    
    const items = type === 'deployment' ? deployments : servers;
    
    if (items.length === 0) {
        showNotification(`No ${type}s to delete`, 'info');
        return;
    }
    
    deleteList.innerHTML = items.map((item, index) => {
        const info = type === 'deployment' 
            ? `${item.name} v${item.version} (${item.environment})`
            : `${item.name} - ${item.ip} (${item.os})`;
        
        return `
            <div class="delete-item" onclick="selectDeleteItem(${index})">
                <div class="delete-item-info">${info}</div>
                <div class="delete-item-detail">
                    ${type === 'deployment' 
                        ? `${item.replicas} replicas | Created: ${item.createdAt}`
                        : `Region: ${item.region} | Status: ${item.status}`}
                </div>
            </div>
        `;
    }).join('');
    
    confirmBtn.disabled = true;
    modal.classList.add('active');
    addConsoleLog('INFO', `Delete modal opened for ${type}s`);
}

function selectDeleteItem(index) {
    selectedDeleteIndex = index;
    const items = document.querySelectorAll('.delete-item');
    items.forEach((item, i) => {
        item.classList.remove('selected');
    });
    items[index].classList.add('selected');
    document.getElementById('confirmDeleteBtn').disabled = false;
}

function confirmDelete() {
    if (selectedDeleteIndex === null || selectedDeleteType === null) {
        showNotification('Please select an item to delete', 'error');
        return;
    }
    
    const items = selectedDeleteType === 'deployment' ? deployments : servers;
    const item = items[selectedDeleteIndex];
    const itemName = selectedDeleteType === 'deployment' ? item.name : item.name;
    
    if (confirm(`🔴 Confirm deletion of "${itemName}"?\n\nThis cannot be undone!`)) {
        items.splice(selectedDeleteIndex, 1);
        saveData();
        addConsoleLog('SUCCESS', `${selectedDeleteType} "${itemName}" deleted`);
        showNotification(`✓ ${selectedDeleteType.charAt(0).toUpperCase() + selectedDeleteType.slice(1)} deleted!`, 'success');
        
        if (selectedDeleteType === 'deployment') {
            displayDeployments();
        } else {
            displayServers();
        }
        updateStatusDisplay();
        closeDeleteModal();
    }
}

function closeDeleteModal() {
    const modal = document.getElementById('deleteModal');
    modal.classList.remove('active');
    selectedDeleteType = null;
    selectedDeleteIndex = null;
}

// Close modal when clicking outside
document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('deleteModal');
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeDeleteModal();
            }
        });
    }
});

// Console Logging with Persistence
function addConsoleLog(type, message) {
    const time = new Date().toLocaleTimeString();
    consoleLogs.push({ time, type, message });
    saveData();
    
    const consoleOutput = document.getElementById('consoleOutput');
    if (consoleOutput) {
        const line = document.createElement('div');
        line.className = `console-line console-${type.toLowerCase()}`;
        line.textContent = `[${time}] ${type}: ${message}`;
        consoleOutput.appendChild(line);
        consoleOutput.scrollTop = consoleOutput.scrollHeight;
    }
}

function clearConsole() {
    consoleLogs = [];
    saveData();
    const consoleOutput = document.getElementById('consoleOutput');
    if (consoleOutput) consoleOutput.innerHTML = '';
    showNotification('✓ Console cleared', 'success');
}

function exportData() {
    const data = {
        deployments,
        servers,
        logs: consoleLogs,
        timestamp: new Date().toLocaleString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `deployment-data-${Date.now()}.json`;
    link.click();
    addConsoleLog('SUCCESS', 'Data exported successfully');
    showNotification('✓ Data exported!', 'success');
}

// Notifications
function showNotification(message, type = 'info') {
    const container = document.getElementById('notificationContainer');
    if (!container) return;
    
    const notif = document.createElement('div');
    notif.className = `notification ${type}`;
    notif.textContent = message;
    container.appendChild(notif);
    
    setTimeout(() => notif.remove(), 3000);
}

// Update Display
function updateStatusDisplay() {
    const activeDeployments = deployments.filter(d => d.status === 'Active').length;
    const healthyServers = servers.filter(s => s.status === 'Running').length;
    
    document.getElementById('statusDeploymentCount').textContent = deployments.length;
    document.getElementById('statusActiveCount').textContent = activeDeployments;
    document.getElementById('statusServerCount').textContent = servers.length;
    document.getElementById('statusHealthyCount').textContent = healthyServers;
}

function displayDeployments() {
    const list = document.getElementById('deploymentsList');
    if (deployments.length === 0) {
        list.innerHTML = '<div style="padding: 12px; color: #999;">No deployments yet</div>';
        return;
    }
    
    list.innerHTML = deployments.map((d, i) => `
        <div class="list-item">
            <div>
                <strong>${d.name}</strong> v${d.version}
                <span style="display: block; margin-top: 4px;">
                    ${d.replicas} replicas | ${d.environment}
                </span>
            </div>
            <span class="status-badge status-${d.status.toLowerCase().replace(' ', '-')}">${d.status}</span>
        </div>
    `).join('');
}

function displayServers() {
    const list = document.getElementById('serversList');
    if (servers.length === 0) {
        list.innerHTML = '<div style="padding: 12px; color: #999;">No servers yet</div>';
        return;
    }
    
    list.innerHTML = servers.map(s => `
        <div class="list-item">
            <div>
                <strong>${s.name}</strong>
                <span style="display: block; margin-top: 4px;">${s.ip} | ${s.os} | ${s.region}</span>
            </div>
            <span class="status-badge status-${s.status.toLowerCase()}">${s.status}</span>
        </div>
    `).join('');
}

function displayConsole() {
    const consoleOutput = document.getElementById('consoleOutput');
    if (!consoleOutput) return;
    
    consoleOutput.innerHTML = '';
    consoleLogs.forEach(log => {
        const line = document.createElement('div');
        line.className = `console-line console-${log.type.toLowerCase()}`;
        line.textContent = `[${log.time}] ${log.type}: ${log.message}`;
        consoleOutput.appendChild(line);
    });
    consoleOutput.scrollTop = consoleOutput.scrollHeight;
}

// Form Handlers
function handleDeploymentForm(event) {
    event.preventDefault();
    
    const name = document.getElementById('depName').value;
    const version = document.getElementById('depVersion').value;
    const replicas = document.getElementById('depReplicas').value;
    const environment = document.getElementById('depEnvironment').value;
    
    const deployment = {
        id: deployments.length + 1,
        name,
        version,
        replicas: parseInt(replicas),
        environment,
        status: 'Deploying',
        createdAt: new Date().toLocaleString()
    };
    
    deployments.push(deployment);
    saveData();
    addConsoleLog('SUCCESS', `Deployment "${name}" created with ${replicas} replicas`);
    
    // Simulate completion
    setTimeout(() => {
        deployment.status = 'Active';
        saveData();
        addConsoleLog('SUCCESS', `Deployment "${name}" is now active`);
        displayDeployments();
        updateStatusDisplay();
    }, 2000);
    
    document.getElementById('deploymentForm').reset();
    displayDeployments();
    updateStatusDisplay();
    showNotification(`✓ Deployment "${name}" initiated!`, 'success');
}

function handleServerForm(event) {
    event.preventDefault();
    
    const name = document.getElementById('srvName').value;
    const ip = document.getElementById('srvIP').value;
    const os = document.getElementById('srvOS').value;
    const region = document.getElementById('srvRegion').value;
    
    const server = {
        id: servers.length + 1,
        name,
        ip,
        os,
        region,
        status: 'Running',
        createdAt: new Date().toLocaleString()
    };
    
    servers.push(server);
    saveData();
    addConsoleLog('SUCCESS', `Server "${name}" registered in ${region}`);
    
    document.getElementById('serverForm').reset();
    displayServers();
    updateStatusDisplay();
    showNotification(`✓ Server "${name}" registered!`, 'success');
}

// Actions
function validateDeployment() {
    if (deployments.length === 0) {
        showNotification('No deployments to validate', 'info');
        return;
    }
    
    const healthy = deployments.filter(d => d.status === 'Active').length;
    addConsoleLog('INFO', `Validation: ${healthy}/${deployments.length} deployments healthy`);
    showNotification(`✓ ${healthy}/${deployments.length} deployments are healthy`, 'info');
}

function deleteDeployment() {
    openDeleteModal('deployment');
}

function deleteServer() {
    openDeleteModal('server');
}

function clearAllData() {
    if (confirm('🔴 Clear all deployments and servers? This cannot be undone.')) {
        deployments = [];
        servers = [];
        consoleLogs = [];
        clearStorage();
        addConsoleLog('WARNING', 'All data cleared by user');
        displayDeployments();
        displayServers();
        displayConsole();
        updateStatusDisplay();
        showNotification('✓ All data cleared!', 'success');
    }
}

// Initialize
window.addEventListener('load', () => {
    loadData();
    displayDeployments();
    displayServers();
    displayConsole();
    updateStatusDisplay();
    addConsoleLog('INFO', 'System initialized and data loaded');
});
