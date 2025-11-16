window.addEventListener('DOMContentLoaded', () => {
    // key for localStorage
    const STORAGE_KEY = 'segmap-flags';

    // DOM
    const flagItems = document.querySelectorAll('.flag-item');
    const mapContainer = document.getElementById('map');

    // internal state
    let flags = [];
    let markers = {};

    function save() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(flags));
    }

    function load() {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        try {
            flags = JSON.parse(raw) || [];
        } catch (e) {
            flags = [];
        }
    }

    function createMarkerFromFlag(flag) {
        if (!window.map) return null;
        const latlng = L.latLng(flag.lat, flag.lng);
        const html = `<div class="incident-marker" style="background-color: ${flag.color};">${flag.emoji || '🚩'}</div>`;
        const icon = L.divIcon({
            className: 'custom-icon',
            html,
            iconSize: [30, 30],
            iconAnchor: [15, 15]
        });
        const marker = L.marker(latlng, {icon}).addTo(map);
        marker.flagId = flag.id;

        // bind popup with delete option
        marker.bindPopup(`<div style="min-width:140px">
            <strong>${flag.label || ''}</strong><br/>
            <small>Tipo: ${flag.type || ''}</small><br/>
            <div style="margin-top:6px;display:flex;gap:6px;justify-content:flex-end">
                <button data-flag-delete="${flag.id}" style="background:#ef4444;color:#fff;border:none;padding:6px;border-radius:6px;cursor:pointer">Eliminar</button>
            </div>
        </div>`);

        marker.on('popupopen', (e) => {
            const btn = document.querySelector(`[data-flag-delete=\"${flag.id}\"]`);
            if (btn) {
                btn.addEventListener('click', () => {
                    removeFlag(flag.id);
                });
            }
        });

        markers[flag.id] = marker;
        return marker;
    }

    function renderAll() {
        // clear existing markers
        Object.values(markers).forEach(m => map.removeLayer(m));
        markers = {};
        flags.forEach(f => createMarkerFromFlag(f));
    }

    function addFlagAt(latlng, meta) {
        const id = `flag_${Date.now()}_${Math.random().toString(36).substr(2,5)}`;
        const flag = {
            id,
            lat: latlng.lat,
            lng: latlng.lng,
            type: meta.type || 'unknown',
            color: meta.color || '#ff4757',
            emoji: meta.emoji || '🚩',
            label: meta.label || '',
            timestamp: Date.now()
        };
        flags.push(flag);
        save();
        createMarkerFromFlag(flag);
        
        // Mostrar modal para reportar cuando se coloca una bandera
        openFlagReportModal(flag);
    }

    function openFlagReportModal(flag) {
        const modal = document.createElement('div');
        modal.className = 'flag-report-modal';
        modal.innerHTML = `
            <div class="flag-report-overlay"></div>
            <div class="flag-report-content">
                <h3>Reportar Incidente</h3>
                <p>Ubicación: ${flag.label}</p>
                <textarea id="flagReportText" placeholder="Describe el incidente..."></textarea>
                <div class="flag-report-actions">
                    <button class="btn-report-save">Guardar Reporte</button>
                    <button class="btn-report-cancel">Cancelar</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        const overlay = modal.querySelector('.flag-report-overlay');
        const textarea = modal.querySelector('#flagReportText');
        const saveBtn = modal.querySelector('.btn-report-save');
        const cancelBtn = modal.querySelector('.btn-report-cancel');

        function closeModal() {
            modal.remove();
        }

        saveBtn.addEventListener('click', () => {
            const description = textarea.value.trim();
            if (description) {
                // Crear incidente y guardarlo
                if (window.addIncident) {
                    const incident = {
                        id: flag.id,
                        type: flag.label || flag.type,
                        description: description,
                        lat: flag.lat,
                        lng: flag.lng,
                        timestamp: new Date()
                    };
                    window.addIncident(incident);
                }
                closeModal();
            } else {
                alert('Por favor describe el incidente');
            }
        });

        cancelBtn.addEventListener('click', closeModal);
        overlay.addEventListener('click', closeModal);
    }

    function removeFlag(id) {
        flags = flags.filter(f => f.id !== id);
        save();
        if (markers[id]) {
            map.removeLayer(markers[id]);
            delete markers[id];
        }
    }

    // Drag logic: set data on dragstart
    flagItems.forEach(item => {
        item.addEventListener('dragstart', (e) => {
            const meta = {
                type: item.dataset.type,
                color: item.dataset.color,
                label: item.querySelector('.flag-label') ? item.querySelector('.flag-label').textContent.trim() : '',
                emoji: item.querySelector('.flag') ? item.querySelector('.flag').textContent.trim() : '🚩'
            };
            e.dataTransfer.setData('application/json', JSON.stringify(meta));
            // set drag image
            const crt = item.cloneNode(true);
            crt.style.position = 'absolute';
            crt.style.top = '-999px';
            crt.style.left = '-999px';
            document.body.appendChild(crt);
            e.dataTransfer.setDragImage(crt, 15, 15);
            setTimeout(() => document.body.removeChild(crt), 0);
        });
    });

    // Allow drop on map container
    if (mapContainer) {
        mapContainer.addEventListener('dragover', (e) => {
            e.preventDefault();
        });

        mapContainer.addEventListener('drop', (e) => {
            e.preventDefault();
            const json = e.dataTransfer.getData('application/json') || e.dataTransfer.getData('text/plain');
            if (!json) return;
            let meta;
            try { meta = JSON.parse(json); } catch (err) { meta = null; }
            // compute latlng from mouse event
            let latlng;
            try {
                latlng = map.mouseEventToLatLng(e);
            } catch (err) {
                // fallback: use container point
                const rect = mapContainer.getBoundingClientRect();
                const point = L.point(e.clientX - rect.left, e.clientY - rect.top);
                latlng = map.containerPointToLatLng(point);
            }
            if (!latlng) return;
            addFlagAt(latlng, meta || {});
        });
    }

    // Load existing flags and render
    load();
    renderAll();

    // expose for debugging
    window.segmapFlags = {
        getAll: () => flags,
        remove: removeFlag
    };
});