from flask import Flask, request, jsonify
from flask_cors import CORS
import requests

app = Flask(__name__)
# Enable CORS to allow the frontend to communicate with this backend
CORS(app)

# The public Overpass API endpoint
OVERPASS_API_URL = "https://overpass-api.de/api/interpreter"

@app.route('/api/restaurants', methods=['GET'])
def get_nearby_restaurants():
    # Get latitude and longitude from the frontend
    lat = request.args.get('lat')
    lon = request.args.get('lon')

    if not lat or not lon:
        return jsonify({"error": "Latitude and longitude are required"}), 400

    # This is an Overpass QL query. It looks for 'nodes' (points) that have the
    # 'amenity=restaurant' tag within a 5000-meter radius of the given lat/lon.
    overpass_query = f"""
        [out:json];
        (
          node["amenity"="restaurant"](around:5000,{lat},{lon});
          way["amenity"="restaurant"](around:5000,{lat},{lon});
          relation["amenity"="restaurant"](around:5000,{lat},{lon});
        );
        out center;
    """

    try:
        # Make the POST request to the Overpass API with the query
        response = requests.post(OVERPASS_API_URL, data=overpass_query)
        response.raise_for_status()  # Raise an exception for bad status codes
        data = response.json()

        # Process the raw OSM data into a cleaner format for the frontend
        restaurants = []
        for element in data.get('elements', []):
            tags = element.get('tags', {})
            name = tags.get('name')
            
            # Only include results that have a name
            if name:
                lat_val = element.get('lat') or element.get('center', {}).get('lat')
                lon_val = element.get('lon') or element.get('center', {}).get('lon')

                restaurants.append({
                    'id': element['id'],
                    'name': name,
                    'lat': lat_val,
                    'lon': lon_val,
                    'cuisine': tags.get('cuisine', 'Not specified'),
                    'address': tags.get('addr:full', 'Address not available')
                })

        return jsonify(restaurants)

    except requests.exceptions.RequestException as e:
        return jsonify({"error": f"Failed to connect to Overpass API: {e}"}), 500
    except Exception as e:
        return jsonify({"error": f"An internal server error occurred: {e}"}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5001)