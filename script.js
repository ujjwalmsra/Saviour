// Initialize Map
let map;
let marker;
let selectedLocation = null;

function initializeMap() {
    // Default to India
    const indiaCenter = [20.5937, 78.9629];
    map = L.map('map').setView(indiaCenter, 5);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
        minZoom: 2,
    }).addTo(map);

    map.on('click', function (e) {
        const lat = e.latlng.lat;
        const lng = e.latlng.lng;
        setMarker(lat, lng);
    });

    // Add search control
    initializeSearchControl();
}

function setMarker(lat, lng) {
    selectedLocation = { lat, lng };

    if (marker) {
        map.removeLayer(marker);
    }

    marker = L.marker([lat, lng], {
        icon: L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        })
    }).addTo(map);

    document.getElementById('latitude').textContent = lat.toFixed(6);
    document.getElementById('longitude').textContent = lng.toFixed(6);
}

// Search Control for Map
function initializeSearchControl() {
    const searchContainer = document.createElement('div');
    searchContainer.className = 'search-container';
    
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = 'Search for a place...';
    searchInput.className = 'search-input';
    
    const suggestionsBox = document.createElement('div');
    suggestionsBox.className = 'suggestions-box';
    
    searchContainer.appendChild(searchInput);
    searchContainer.appendChild(suggestionsBox);
    
    // Insert search box before map
    const mapContainer = document.getElementById('map');
    mapContainer.parentElement.insertBefore(searchContainer, mapContainer);

    // Search functionality using Nominatim API
    let searchTimeout;
    searchInput.addEventListener('input', function () {
        clearTimeout(searchTimeout);
        const query = this.value.trim();

        if (query.length < 2) {
            suggestionsBox.innerHTML = '';
            return;
        }

        searchTimeout = setTimeout(() => {
            searchPlaces(query, suggestionsBox);
        }, 300);
    });
}

function searchPlaces(query, suggestionsBox) {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&viewbox=68.1,35.5,97.4,8.4&bounded=1&limit=8`;

    fetch(url)
        .then(response => response.json())
        .then(data => {
            suggestionsBox.innerHTML = '';

            if (data.length === 0) {
                suggestionsBox.innerHTML = '<div class="suggestion-item">No places found</div>';
                return;
            }

            data.forEach(place => {
                const item = document.createElement('div');
                item.className = 'suggestion-item';
                item.innerHTML = `
                    <i class="fas fa-map-pin"></i>
                    <div>
                        <strong>${place.name}</strong>
                        <small>${place.display_name.split(',').slice(0, 3).join(',')}</small>
                    </div>
                `;

                item.addEventListener('click', () => {
                    const lat = parseFloat(place.lat);
                    const lng = parseFloat(place.lon);
                    map.setView([lat, lng], 15);
                    setMarker(lat, lng);
                    suggestionsBox.innerHTML = '';
                    document.querySelector('.search-input').value = place.name;
                });

                suggestionsBox.appendChild(item);
            });
        })
        .catch(error => console.error('Error searching places:', error));
}

// Image Preview
document.getElementById('imageInput').addEventListener('change', function (e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function (event) {
            const preview = document.getElementById('imagePreview');
            preview.innerHTML = `<img src="${event.target.result}" alt="Preview">`;
            preview.classList.add('active');
        };
        reader.readAsDataURL(file);
    }
});

// Form Submission
document.getElementById('incidentForm').addEventListener('submit', function (e) {
    e.preventDefault();

    if (!selectedLocation) {
        alert('Please select a location on the map!');
        return;
    }

    const imageInput = document.getElementById('imageInput');
    const description = document.getElementById('description').value;
    const tags = document.getElementById('tags').value
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag);

    const reader = new FileReader();
    reader.onload = function (event) {
        const currentUser = getCurrentUser();
        
        const incident = {
            id: Date.now(),
            image: event.target.result,
            description: description,
            latitude: selectedLocation.lat,
            longitude: selectedLocation.lng,
            tags: tags,
            timestamp: new Date().toISOString(),
            userId: currentUser.id,
            userName: currentUser.name,
            userEmail: currentUser.email
        };

        saveIncident(incident);
        resetForm();
        displayPosts();
        alert('Incident reported successfully!');
    };

    reader.readAsDataURL(imageInput.files[0]);
});

// LocalStorage Functions
function saveIncident(incident) {
    const incidents = getIncidents();
    incidents.push(incident);
    localStorage.setItem('incidents', JSON.stringify(incidents));
}

function getIncidents() {
    const incidents = localStorage.getItem('incidents');
    return incidents ? JSON.parse(incidents) : [];
}

function deleteIncident(id) {
    if (confirm('Are you sure you want to delete this report?')) {
        const incidents = getIncidents();
        const updatedIncidents = incidents.filter(incident => incident.id !== id);
        localStorage.setItem('incidents', JSON.stringify(updatedIncidents));
        displayPosts();
    }
}

// User Management
function getCurrentUser() {
    let user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user) {
        user = {
            id: 'user_' + Date.now(),
            name: localStorage.getItem('userName') || 'Anonymous User',
            email: localStorage.getItem('userEmail') || 'user@example.com'
        };
        localStorage.setItem('currentUser', JSON.stringify(user));
    }
    return user;
}

function setCurrentUser(name, email) {
    const user = {
        id: 'user_' + Date.now(),
        name: name,
        email: email
    };
    localStorage.setItem('currentUser', JSON.stringify(user));
    localStorage.setItem('userName', name);
    localStorage.setItem('userEmail', email);
    return user;
}

function getAllUsers() {
    const incidents = getIncidents();
    const usersMap = {};

    incidents.forEach(incident => {
        if (!usersMap[incident.userId]) {
            usersMap[incident.userId] = {
                id: incident.userId,
                name: incident.userName,
                email: incident.userEmail,
                incidentCount: 0
            };
        }
        usersMap[incident.userId].incidentCount++;
    });

    return Object.values(usersMap);
}

// Reset Form
function resetForm() {
    document.getElementById('incidentForm').reset();
    document.getElementById('imagePreview').classList.remove('active');
    document.getElementById('imagePreview').innerHTML = '';
    document.getElementById('latitude').textContent = '-';
    document.getElementById('longitude').textContent = '-';
    selectedLocation = null;
    if (marker) {
        map.removeLayer(marker);
    }
}

// Display Posts
function displayPosts() {
    const incidents = getIncidents();
    const postsContainer = document.getElementById('postsContainer');

    if (incidents.length === 0) {
        postsContainer.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <i class="fas fa-inbox"></i>
                <p>No incident reports yet. Be the first to report!</p>
            </div>
        `;
        return;
    }

    // Sort by timestamp (newest first)
    incidents.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    postsContainer.innerHTML = incidents.map(incident => {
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
                    <button class="delete-btn" onclick="deleteIncident(${incident.id})">
                        <i class="fas fa-trash"></i> Delete Report
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function () {
    initializeMap();
    displayPosts();

    // Smooth scroll for internal nav links only
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            // Only prevent default for internal links (starting with #)
            if (href.startsWith('#')) {
                e.preventDefault();
                const target = document.querySelector(href);
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth' });
                }
            }
            // External links (like admin.html, profile.html) will work normally
        });
    });
});

// Get user's current location
function getUserLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            function (position) {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                map.setView([lat, lng], 15);
                setMarker(lat, lng);
            },
            function () {
                console.log('Geolocation permission denied');
            }
        );
    }
}

// Optional: Call getUserLocation on page load
// getUserLocation();
