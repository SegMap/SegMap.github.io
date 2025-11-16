// Configuración inicial del mapa
window.map = L.map('map').setView([-38.9339, -69.2306], 13); // Coordenadas centradas en Cutral Có y Plaza Huincul
const map = window.map;

// Agregar capa de mapa de OpenStreetMap
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors'
}).addTo(map);

// Estado global
let sosMode = false;
let markers = [];
let incidents = [];

// Cargar incidentes guardados desde localStorage
function loadIncidentsFromStorage() {
    const stored = localStorage.getItem('segmap_incidents');
    if (stored) {
        incidents = JSON.parse(stored);
    }
}

// Elementos del DOM
const sosButton = document.querySelector('.sos-button');
const incidentsGrid = document.querySelector('.incidents-grid');
const statsGrid = document.querySelector('.stats-grid');
const reportModal = document.getElementById('reportModal');

// Función para generar un ID único
const generateId = () => Math.random().toString(36).substr(2, 9);

// Función para formatear la fecha (maneja strings y objetos Date)
const formatDate = (date) => {
    const d = (date instanceof Date) ? date : new Date(date);
    if (isNaN(d.getTime())) {
        return '—';
    }
    return new Intl.DateTimeFormat('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).format(d);
};

// Función para agregar un nuevo incidente
const addIncident = (incident) => {
    incidents.unshift(incident);
    // Guardar en localStorage
    localStorage.setItem('segmap_incidents', JSON.stringify(incidents));
    updateIncidentsGrid();
    updateStats();
    
    // Agregar marcador al mapa
    const marker = L.marker([incident.lat, incident.lng])
        .bindPopup(`
            <strong>${incident.type}</strong><br>
            ${incident.description}<br>
            <small>${formatDate(incident.timestamp)}</small>
        `)
        .addTo(map);
    
    markers.push(marker);
};

// Función para actualizar la cuadrícula de incidentes (solo últimos 3 en la página principal)
const updateIncidentsGrid = () => {
    const last3 = incidents.slice(0, 3);
    incidentsGrid.innerHTML = last3
        .map(incident => `
            <div class="incident-card" data-id="${incident.id}">
                <div class="incident-header">
                    <span class="incident-type">${incident.type}</span>
                    <span class="incident-time">${formatDate(incident.timestamp)}</span>
                </div>
                <p>${incident.description}</p>
                <div class="incident-location">
                    📍 Lat: ${incident.lat.toFixed(4)}, Lng: ${incident.lng.toFixed(4)}
                </div>
            </div>
        `)
        .join('');
};

// Función para actualizar las estadísticas
const updateStats = () => {
    const stats = {
        total: incidents.length,
        today: incidents.filter(inc => {
            const today = new Date();
            const incDate = new Date(inc.timestamp);
            return incDate.toDateString() === today.toDateString();
        }).length,
        week: incidents.filter(inc => {
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            return new Date(inc.timestamp) > weekAgo;
        }).length
    };

    statsGrid.innerHTML = `
        <div class="stat-card">
            <div class="stat-number">${stats.total}</div>
            <div class="stat-label">Total Incidentes</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${stats.today}</div>
            <div class="stat-label">Hoy</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${stats.week}</div>
            <div class="stat-label">Esta Semana</div>
        </div>
    `;
};

// Manejador del botón SOS
sosButton.addEventListener('click', () => {
    sosMode = !sosMode;
    map.getContainer().classList.toggle('sos-mode');
    sosButton.classList.toggle('active');
    
    const indicator = document.querySelector('.sos-mode-indicator') || (() => {
        const div = document.createElement('div');
        div.className = 'sos-mode-indicator';
        div.textContent = 'Modo SOS Activo - Haz clic en el mapa para reportar';
        document.body.appendChild(div);
        return div;
    })();
    
    indicator.classList.toggle('active');
});

// Manejador de clics en el mapa
map.on('click', (e) => {
    if (!sosMode) return;
    
    const { lat, lng } = e.latlng;
    abrirModalReporte(lat, lng);
});

// Manejador alternativo: click directo en el contenedor del mapa
document.getElementById('map').addEventListener('click', (e) => {
    if (!sosMode) return;
    
    // Evitar que se dispare dos veces
    if (e.target.classList.contains('leaflet-zoom-animated')) return;
    
    try {
        const point = L.point(e.offsetX, e.offsetY);
        const latlng = map.containerPointToLatLng(point);
        abrirModalReporte(latlng.lat, latlng.lng);
    } catch (err) {
        console.log('Error al obtener coordenadas del click');
    }
});

function abrirModalReporte(lat, lng) {
    reportModal.classList.add('active');
    document.getElementById('modalOverlay').classList.add('active');
    
    // Guardar las coordenadas en el modal para usarlas en enviarReporte
    reportModal.dataset.lat = lat;
    reportModal.dataset.lng = lng;
    
    document.getElementById('reportText').focus();
}

// Función para enviar el reporte
function enviarReporte() {
    const description = document.getElementById('reportText').value.trim();
    if (!description) {
        alert('Por favor describe el incidente');
        return;
    }
    
    const lat = parseFloat(reportModal.dataset.lat);
    const lng = parseFloat(reportModal.dataset.lng);
    
    const incident = {
        id: generateId(),
        type: 'SOS',
        description,
        lat,
        lng,
        timestamp: new Date()
    };
    
    addIncident(incident);
    cerrarModal();
}

// Función para cerrar el modal
function cerrarModal() {
    reportModal.classList.remove('active');
    document.getElementById('modalOverlay').classList.remove('active');
    document.getElementById('reportText').value = '';
    sosMode = false;
    map.getContainer().classList.remove('sos-mode');
    sosButton.classList.remove('active');
    const indicator = document.querySelector('.sos-mode-indicator');
    if (indicator) indicator.classList.remove('active');
}

// Cargar incidentes guardados
loadIncidentsFromStorage();

// Crear marcadores para incidentes existentes (al iniciar)
if (incidents && incidents.length) {
    incidents.forEach(incident => {
        const marker = L.marker([incident.lat, incident.lng])
            .bindPopup(`
                <strong>${incident.type}</strong><br>
                ${incident.description}<br>
                <small>${formatDate(new Date(incident.timestamp))}</small>
            `)
            .addTo(map);
        markers.push(marker);
    });
}

// Actualizar la UI con los incidentes cargados
updateIncidentsGrid();
updateStats();

// Exponer la función addIncident globalmente para que otros scripts (ej. flags.js) puedan usarla
window.addIncident = addIncident;