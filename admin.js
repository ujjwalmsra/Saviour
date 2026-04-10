
// Dummy data
let reports = [];
let users = [];
let displayedReports = [];
let displayedUsers = [];

document.addEventListener('DOMContentLoaded', async () => {
    await loadUsers();
    await loadReports();
    displayedReports = [...reports];
    displayedUsers = [...users];
    updateDashboard();
    renderReports();
    renderUsers();
});

// Load data from APIs
async function loadUsers() {
    try {
        const response = await fetch('https://randomuser.me/api/?results=5');
        const data = await response.json();
        users = data.results.map((user, index) => ({
            id: index + 1,
            name: `${user.name.first} ${user.name.last}`,
            username: user.login.username,
            email: user.email,
            status: 'Active'
        }));
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

async function loadReports() {
    try {
        const response = await fetch('https://jsonplaceholder.typicode.com/posts?_limit=5');
        const data = await response.json();
        reports = data.map((post) => ({
            id: post.id,
            author: `user${post.userId}`,
            description: post.title,
            location: 'Unknown',
            status: 'Active'
        }));
    } catch (error) {
        console.error('Error loading reports:', error);
    }
}

// Tab Navigation
function showTab(event, tabId) {
    if (event) {
        event.preventDefault();
    }

    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active-tab');
    });

    document.querySelectorAll('.navbar nav a').forEach(link => {
        link.classList.remove('active');
    });

    document.getElementById(tabId).classList.add('active-tab');

    if (event && event.target) {
        event.target.classList.add('active');
    }
}

// Update Dashboard Counts
function updateDashboard() {
    document.getElementById('total-reports').textContent = reports.length;
    document.getElementById('total-users').textContent = users.length;
}

// Render Reports Table
function renderReports() {
    const tbody = document.getElementById('reports-body');
    tbody.innerHTML = '';

    if (displayedReports.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No reports found.</td></tr>';
        return;
    }

    displayedReports.forEach((report, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${report.id}</td>
            <td>@${report.author}</td>
            <td>${report.description}</td>
            <td>${report.location}</td>
            <td><span class="badge ${report.status === 'Active' ? 'badge-active' : 'badge-blocked'}">${report.status}</span></td>
            <td>
                <button class="btn btn-delete" onclick="deleteReport(${index})">Delete</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Render Users Table
function renderUsers() {
    const tbody = document.getElementById('users-body');
    tbody.innerHTML = '';

    if (displayedUsers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No users found.</td></tr>';
        return;
    }

    displayedUsers.forEach((user, index) => {
        const tr = document.createElement('tr');
        const actionBtn = user.status === 'Active'
            ? `<button class="btn btn-block" onclick="toggleBlockUser(${index})">Block</button>`
            : `<button class="btn btn-unblock" onclick="toggleBlockUser(${index})">Unblock</button>`;

        tr.innerHTML = `
            <td>#${user.id}</td>
            <td>${user.name}</td>
            <td>@${user.username}</td>
            <td>${user.email}</td>
            <td><span class="badge ${user.status === 'Active' ? 'badge-active' : 'badge-blocked'}">${user.status}</span></td>
            <td>${actionBtn}</td>
        `;
        tbody.appendChild(tr);
    });
}

// Actions
function deleteReport(index) {
    if (confirm('Are you sure you want to delete this report?')) {
        const report = displayedReports[index];
        const originalIndex = reports.findIndex(r => r.id === report.id);
        reports.splice(originalIndex, 1);
        displayedReports.splice(index, 1);
        renderReports();
        updateDashboard();
    }
}

function toggleBlockUser(index) {
    const user = displayedUsers[index];
    const originalIndex = users.findIndex(u => u.id === user.id);
    const originalUser = users[originalIndex];
    if (originalUser.status === 'Active') {
        if (confirm(`Are you sure you want to block ${originalUser.name}? They won't be able to log in or post.`)) {
            originalUser.status = 'Blocked';
            user.status = 'Blocked';
        }
    } else {
        if (confirm(`Are you sure you want to unblock ${originalUser.name}?`)) {
            originalUser.status = 'Active';
            user.status = 'Active';
        }
    }
    renderUsers();
}

// Search functions
function searchReports() {
    const query = document.getElementById('reports-search').value.toLowerCase();
    displayedReports = reports.filter(report =>
        report.description.toLowerCase().includes(query) ||
        report.author.toLowerCase().includes(query) ||
        report.location.toLowerCase().includes(query)
    );
    renderReports();
}

function searchUsers() {
    const query = document.getElementById('users-search').value.toLowerCase();
    displayedUsers = users.filter(user =>
        user.name.toLowerCase().includes(query) ||
        user.username.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query)
    );
    renderUsers();
}
