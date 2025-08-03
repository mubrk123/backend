// src/importHotels.js
async function ImportHotels(env) {
  const hotels = [
    { name: "Hotel Le Marais", location: "Paris, Ile-de-France", price: 150, rating: 4.5 },
    { name: "Le Jardin d'Acclimatation", location: "Lyon, Rhône-Alpes", price: 200, rating: 4.8 },
    { name: "Hotel du Louvre", location: "Paris, Ile-de-France", price: 250, rating: 4.7 },
    { name: "Hotel Saint-Germain", location: "Paris, Ile-de-France", price: 180, rating: 4.3 },
    { name: "The Ritz Paris", location: "Paris, Ile-de-France", price: 500, rating: 5 },
    { name: "Hotel Mercure Le Havre", location: "Le Havre, Normandy", price: 120, rating: 4.2 },
    { name: "Hotel Monte Carlo", location: "Nice, Provence-Alpes-Côte d'Azur", price: 300, rating: 4.6 },
    { name: "Best Western Premier Hotel Opéra", location: "Paris, Ile-de-France", price: 210, rating: 4.4 },
    { name: "Hôtel des Arts", location: "Marseille, Provence-Alpes-Côte d'Azur", price: 160, rating: 4.1 },
    { name: "Grand Hotel de Bordeaux", location: "Bordeaux, Nouvelle-Aquitaine", price: 350, rating: 4.9 },
    { name: "Villa La Mer", location: "Saint-Tropez, Provence-Alpes-Côte d'Azur", price: 1200, rating: 5 },
    { name: "Villa Mont Blanc", location: "Chamonix-Mont-Blanc, Auvergne-Rhône-Alpes", price: 800, rating: 4.7 },
    { name: "Le Château de la Loire", location: "Loire Valley, Centre-Val de Loire", price: 2000, rating: 4.8 },
    { name: "La Villa de Paris", location: "Paris, Ile-de-France", price: 1500, rating: 5 },
    { name: "Villa Étoile", location: "Nice, Provence-Alpes-Côte d'Azur", price: 900, rating: 4.6 },
    { name: "Villa La Plage", location: "Biarritz, Nouvelle-Aquitaine", price: 1100, rating: 4.5 },
    { name: "Villa Provence", location: "Avignon, Provence-Alpes-Côte d'Azur", price: 1300, rating: 4.7 },
    { name: "Villa Belle Époque", location: "Cannes, Provence-Alpes-Côte d'Azur", price: 1800, rating: 4.9 },
    { name: "Villa L'Orangerie", location: "Marseille, Provence-Alpes-Côte d'Azur", price: 950, rating: 4.3 },
    { name: "Le Domaine de Montagne", location: "Grenoble, Auvergne-Rhône-Alpes", price: 1400, rating: 4.8 }
  ];

  try {
    for (const hotel of hotels) {
      // Using hotel name as part of key for easy retrieval
      await env.HOTELS_DATA.put(`hotel:${hotel.name.toLowerCase().replace(/\s+/g, '-')}`, JSON.stringify(hotel));
    }
    return `${hotels.length} hotels imported successfully!`;
  } catch (error) {
    return `Error importing data: ${error.message}`;
  }
}
export default ImportHotels;