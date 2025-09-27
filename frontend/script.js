document.addEventListener('DOMContentLoaded', () => {
    const restaurantList = document.getElementById('restaurant-list');
    const mapDiv = document.getElementById('map');
    let map;
    let markers = []; // To keep track of map markers

    const BACKEND_API_URL = 'http://127.0.0.1:5001/api/restaurants';

    function initMap(lat, lon) {
        map = L.map(mapDiv).setView([lat, lon], 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);

        L.marker([lat, lon]).addTo(map)
            .bindPopup('<b>You are here</b>')
            .openPopup();
    }

    // MODIFIED for the OpenStreetMap data format
    function displayRestaurants(restaurants) {
        restaurantList.innerHTML = ''; // Clear loading message
        
        markers.forEach(marker => map.removeLayer(marker));
        markers = [];

        if (restaurants.length === 0) {
            restaurantList.innerHTML = '<p class="loading">No restaurants found nearby in the OpenStreetMap database.</p>';
            return;
        }

        restaurants.forEach(place => {
            const { name, cuisine, lat, lon } = place;

            // Create list item
            const item = document.createElement('div');
            item.className = 'restaurant-item';
            // We display cuisine instead of rating
            item.innerHTML = `
                <h3>${name}</h3>
                <p>Cuisine: <span class="rating">${cuisine}</span></p>
            `;
            item.addEventListener('click', () => {
                map.setView([lat, lon], 17); // Zoom in closer
                 // Find the corresponding marker and open its popup
                const markerToOpen = markers.find(m => m.getLatLng().lat === lat && m.getLatLng().lng === lon);
                if (markerToOpen) {
                    markerToOpen.openPopup();
                }
            });
            restaurantList.appendChild(item);

            // Create map marker
            const marker = L.marker([lat, lon]).addTo(map)
                .bindPopup(`<b>${name}</b><br>Cuisine: ${cuisine}`);
            markers.push(marker);
        });
    }

    async function fetchRestaurants(lat, lon) {
        try {
            const response = await fetch(`${BACKEND_API_URL}?lat=${lat}&lon=${lon}`);
            if (!response.ok) {
                const errData = await response.json();
                throw new Error(`API Error: ${errData.error || response.statusText}`);
            }
            const data = await response.json();
            
            // The free backend returns an array directly
            displayRestaurants(data);

        } catch (error) {
            console.error("Failed to fetch restaurants:", error);
            restaurantList.innerHTML = `<p class="loading">Failed to load restaurants. Is the backend server running? <br><small>${error.message}</small></p>`;
        }
    }

    // Main execution (this part is unchanged)
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                initMap(latitude, longitude);
                fetchRestaurants(latitude, longitude);
            },
            (error) => {
                console.error("Error getting location:", error);
                restaurantList.innerHTML = '<p class="loading">Could not get your location. Please allow location access.</p>';
            }
        );
    } else {
        restaurantList.innerHTML = '<p class="loading">Geolocation is not supported by this browser.</p>';
    }
});