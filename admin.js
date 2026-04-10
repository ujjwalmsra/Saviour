// Admin Dashboard Functionality

// Initialize Admin Dashboard
document.addEventListener('DOMContentLoaded', function () {
    loadAdminDashboard();
    setupTabSwitching();
    setupFilters();
});

function loadAdminDashboard() {
    updateStats();
    displayUsersTable();
    displayIncidentsTable();
    displayAnalytics();
}

// Tab Switching
function setupTabSwitching() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
        button.addEventListener('click', function () {
            const tabId = this.getAttribute('data-tab');

            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));

            this.classList.add('active');
            document.getElementById(tabId).classList.add('active');
        });
    });
}

// Update Statistics
function updateStats() {
    const incidents = getIncidents();
    const users = getAllUsers();

    // Total Reports
    document.getElementById('totalReports').textContent = incidents.length;

    // Total Users
    document.getElementById('totalUsers').textContent = users.length;

    // Total Categories (unique tags)
    const allTags = new Set();
    incidents.forEach(incident => {
        incident.tags.forEach(tag => allTags.add(tag));
    });
    document.getElementById('totalTags').textContent = allTags.size;

    // Today's Reports
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayCount = incidents.filter(incident => {
        const incidentDate = new Date(incident.timestamp);
        incidentDate.setHours(0, 0, 0, 0);
        return incidentDate.getTime() === today.getTime();
    }).length;
    document.getElementById('todayReports').textContent = todayCount;
}

// Display Users Table
function displayUsersTable() {
    const users = getAllUsers();
    const usersTable = document.getElementById('usersTable');

    if (users.length === 0) {
        usersTable.innerHTML = '<p class="empty-message">No users yet</p>';
        return;
    }

    let html = '<table class="admin-table"><thead><tr><th>User ID</th><th>Name</th><th>Email</th><th>Reports</th><th>Actions</th></tr></thead><tbody>';

    users.forEach(user => {
        html += `
            <tr>
                <td><code>${user.id}</code></td>
                <td>${escapeHtml(user.name)}</td>
                <td>${escapeHtml(user.email)}</td>
                <td><span class="badge">${user.incidentCount}</span></td>
                <td>
                    <button class="action-btn view-btn" onclick="viewUserDetails('${user.id}')">
                        <i class="fas fa-eye"></i> View
                    </button>
                </td>
            </tr>
        `;
    });

    html += '</tbody></table>';
    usersTable.innerHTML = html;
}

// Display Incidents Table
function displayIncidentsTable() {
    const incidents = getIncidents();
    const incidentsTable = document.getElementById('incidentsTable');

    if (incidents.length === 0) {
        incidentsTable.innerHTML = '<p class="empty-message">No incident reports yet</p>';
        return;
    }

    // Sort by timestamp (newest first)
    incidents.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    let html = '<table class="admin-table"><thead><tr><th>ID</th><th>User</th><th>Description</th><th>Location</th><th>Date</th><th>Tags</th><th>Actions</th></tr></thead><tbody>';

    incidents.forEach(incident => {
        const date = new Date(incident.timestamp).toLocaleDateString();
        const tagsHtml = incident.tags.map(tag => `<span class="mini-tag">${tag}</span>`).join('');

        html += `
            <tr>
                <td><code>${incident.id}</code></td>
                <td>${escapeHtml(incident.userName)}</td>
                <td>${escapeHtml(incident.description.substring(0, 50))}...</td>
                <td>${incident.latitude.toFixed(2)}, ${incident.longitude.toFixed(2)}</td>
                <td>${date}</td>
                <td>${tagsHtml}</td>
                <td>
                    <button class="action-btn view-btn" onclick="viewIncidentDetail(${incident.id})">
                        <i class="fas fa-eye"></i> View
                    </button>
                    <button class="action-btn delete-btn" onclick="deleteIncident(${incident.id})">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </td>
            </tr>
        `;
    });

    html += '</tbody></table>';
    incidentsTable.innerHTML = html;
}

// Display Analytics
function displayAnalytics() {
    const incidents = getIncidents();

    // Top Categories
    const tagCount = {};
    incidents.forEach(incident => {
        incident.tags.forEach(tag => {
            tagCount[tag] = (tagCount[tag] || 0) + 1;
        });
    });

    const topTags = Object.entries(tagCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    const categoriesHtml = topTags.map(([tag, count]) => `
        <div class="category-item">
            <span class="category-name">#${tag}</span>
            <div class="category-bar">
                <div class="category-fill" style="width: ${(count / Math.max(...topTags.map(t => t[1]))) * 100}%"></div>
            </div>
            <span class="category-count">${count}</span>
        </div>
    `).join('');

    document.getElementById('topCategories').innerHTML = categoriesHtml || '<p>No data</p>';

    // Reports by Time
    const timeCount = {};
    incidents.forEach(incident => {
        const date = new Date(incident.timestamp).toLocaleDateString();
        timeCount[date] = (timeCount[date] || 0) + 1;
    });

    const timingHtml = Object.entries(timeCount)
        .sort((a, b) => new Date(b[0]) - new Date(a[0]))
        .slice(0, 7)
        .map(([date, count]) => `
            <div class="timing-item">
                <span class="timing-date">${date}</span>
                <span class="timing-count">${count} reports</span>
            </div>
        `).join('');

    document.getElementById('reportsTiming').innerHTML = timingHtml || '<p>No data</p>';
}

// Setup Filters
function setupFilters() {
    const incidents = getIncidents();
    const tagSet = new Set();

    incidents.forEach(incident => {
        incident.tags.forEach(tag => tagSet.add(tag));
    });

    const filterTag = document.getElementById('filterTag');
    Array.from(tagSet).forEach(tag => {
        const option = document.createElement('option');
        option.value = tag;
        option.textContent = tag;
        filterTag.appendChild(option);
    });

    // Search and filter events
    document.getElementById('filterSearch').addEventListener('input', applyFilters);
    document.getElementById('filterTag').addEventListener('change', applyFilters);
}

function applyFilters() {
    const searchTerm = document.getElementById('filterSearch').value.toLowerCase();
    const selectedTag = document.getElementById('filterTag').value;
    let incidents = getIncidents();

    incidents = incidents.filter(incident => {
        const matchesSearch = incident.description.toLowerCase().includes(searchTerm) ||
            incident.userName.toLowerCase().includes(searchTerm);
        const matchesTag = !selectedTag || incident.tags.includes(selectedTag);
        return matchesSearch && matchesTag;
    });

    const incidentsTable = document.getElementById('incidentsTable');

    if (incidents.length === 0) {
        incidentsTable.innerHTML = '<p class="empty-message">No reports match your filters</p>';
        return;
    }

    let html = '<table class="admin-table"><thead><tr><th>ID</th><th>User</th><th>Description</th><th>Location</th><th>Date</th><th>Tags</th><th>Actions</th></tr></thead><tbody>';

    incidents.forEach(incident => {
        const date = new Date(incident.timestamp).toLocaleDateString();
        const tagsHtml = incident.tags.map(tag => `<span class="mini-tag">${tag}</span>`).join('');

        html += `
            <tr>
                <td><code>${incident.id}</code></td>
                <td>${escapeHtml(incident.userName)}</td>
                <td>${escapeHtml(incident.description.substring(0, 50))}...</td>
                <td>${incident.latitude.toFixed(2)}, ${incident.longitude.toFixed(2)}</td>
                <td>${date}</td>
                <td>${tagsHtml}</td>
                <td>
                    <button class="action-btn view-btn" onclick="viewIncidentDetail(${incident.id})">
                        <i class="fas fa-eye"></i> View
                    </button>
                    <button class="action-btn delete-btn" onclick="deleteIncident(${incident.id})">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </td>
            </tr>
        `;
    });

    html += '</tbody></table>';
    incidentsTable.innerHTML = html;
}

// View User Details
function viewUserDetails(userId) {
    const incidents = getIncidents();
    const userIncidents = incidents.filter(i => i.userId === userId);

    if (userIncidents.length === 0) {
        alert('No reports from this user');
        return;
    }

    const user = userIncidents[0];
    alert(`User: ${user.userName}\nEmail: ${user.userEmail}\nTotal Reports: ${userIncidents.length}`);
}

// View Incident Detail
function viewIncidentDetail(incidentId) {
    const incidents = getIncidents();
    const incident = incidents.find(i => i.id === incidentId);

    if (!incident) return;

    const modalHtml = `
        <div class="detail-modal" onclick="this.remove()">
            <div class="detail-modal-content" onclick="event.stopPropagation()">
                <span class="close" onclick="this.parentElement.parentElement.remove()">&times;</span>
                <img src="${incident.image}" alt="Incident" style="max-width: 100%; border-radius: 8px; margin-bottom: 1rem;">
                <h2>${escapeHtml(incident.description)}</h2>
                <p><strong>User:</strong> ${escapeHtml(incident.userName)} (${escapeHtml(incident.userEmail)})</p>
                <p><strong>Location:</strong> ${incident.latitude.toFixed(6)}, ${incident.longitude.toFixed(6)}</p>
                <p><strong>Date:</strong> ${new Date(incident.timestamp).toLocaleString()}</p>
                <p><strong>Tags:</strong> ${incident.tags.map(t => `<span class="tag">#${t}</span>`).join(' ')}</p>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
