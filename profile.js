// User Profile Functionality

// Initialize Profile
document.addEventListener('DOMContentLoaded', function () {
    loadUserProfile();
    setupEditForm();
});

function loadUserProfile() {
    const user = getCurrentUser();
    const incidents = getIncidents();
    const userIncidents = incidents.filter(i => i.userId === user.id);

    // Display user info
    document.getElementById('userName').textContent = user.name;
    document.getElementById('userEmail').textContent = user.email;
    document.getElementById('userId').textContent = `ID: ${user.id}`;

    // Display stats
    document.getElementById('userReportCount').textContent = userIncidents.length;

    if (userIncidents.length > 0) {
        // Last report date
        userIncidents.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        const lastReport = new Date(userIncidents[0].timestamp);
        document.getElementById('userLastReport').textContent = formatDate(lastReport);

        // Most used tag
        const tagCount = {};
        userIncidents.forEach(incident => {
            incident.tags.forEach(tag => {
                tagCount[tag] = (tagCount[tag] || 0) + 1;
            });
        });

        const mostUsedTag = Object.keys(tagCount).reduce((a, b) => 
            tagCount[a] > tagCount[b] ? a : b
        );
        document.getElementById('userMostUsedTag').textContent = mostUsedTag;

        // Display user's reports
        displayUserReports(userIncidents);
    } else {
        document.getElementById('userReportsContainer').innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <i class="fas fa-inbox"></i>
                <p>You haven't submitted any reports yet.</p>
                <a href="index.html" class="nav-link" style="margin-top: 1rem; display: inline-block; padding: 0.7rem 1.5rem; background: linear-gradient(90deg, #0099ff, #87ceeb); color: white; text-decoration: none; border-radius: 5px;">
                    Submit Your First Report
                </a>
            </div>
        `;
    }
}

function displayUserReports(incidents) {
    const container = document.getElementById('userReportsContainer');

    container.innerHTML = incidents.map(incident => {
        const date = new Date(incident.timestamp);
        const formattedDate = date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
        const tagsHTML = incident.tags.map(tag => `<span class="tag">#${tag}</span>`).join('');

        return `
            <div class="post-card">
                <img src="${incident.image}" alt="Incident" class="post-image">
                <div class="post-content">
                    <div class="post-timestamp">
                        <i class="fas fa-clock"></i> ${formattedDate}
                    </div>
                    <p class="post-description">${escapeHtml(incident.description)}</p>
                    <div class="post-location">
                        <i class="fas fa-map-marker-alt"></i>
                        <span>${incident.latitude.toFixed(4)}, ${incident.longitude.toFixed(4)}</span>
                    </div>
                    <div class="post-tags">
                        ${tagsHTML}
                    </div>
                    <button class="delete-btn" onclick="deleteUserIncident(${incident.id})">
                        <i class="fas fa-trash"></i> Delete Report
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function deleteUserIncident(incidentId) {
    if (confirm('Are you sure you want to delete this report?')) {
        const incidents = getIncidents();
        const updatedIncidents = incidents.filter(i => i.id !== incidentId);
        localStorage.setItem('incidents', JSON.stringify(updatedIncidents));
        loadUserProfile();
    }
}

// Edit Profile Modal
function showEditModal() {
    const user = getCurrentUser();
    document.getElementById('editName').value = user.name;
    document.getElementById('editEmail').value = user.email;
    document.getElementById('editModal').style.display = 'block';
}

function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
}

function setupEditForm() {
    document.getElementById('editProfileForm').addEventListener('submit', function (e) {
        e.preventDefault();

        const name = document.getElementById('editName').value;
        const email = document.getElementById('editEmail').value;

        if (!name || !email) {
            alert('Please fill in all fields');
            return;
        }

        setCurrentUser(name, email);
        closeEditModal();
        loadUserProfile();
        alert('Profile updated successfully!');
    });
}

// Close modal when clicking outside
window.addEventListener('click', function (event) {
    const modal = document.getElementById('editModal');
    if (event.target === modal) {
        modal.style.display = 'none';
    }
});

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(date) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const dateToCheck = new Date(date);
    dateToCheck.setHours(0, 0, 0, 0);

    if (dateToCheck.getTime() === today.getTime()) {
        return 'Today';
    } else if (dateToCheck.getTime() === yesterday.getTime()) {
        return 'Yesterday';
    } else {
        return date.toLocaleDateString();
    }
}
