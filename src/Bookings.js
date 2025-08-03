// src/Bookings.js
export default class Bookings {
  static async Create(env, bookingData) {
    // Validate required fields
    if (!bookingData.userId || !bookingData.hotelId || !bookingData.dates) {
      throw new Error('Missing required fields: userId, hotelId, dates');
    }

    const bookingId = `booking:${Date.now()}:${bookingData.userId}`;
    const booking = {
      id: bookingId,
      ...bookingData,
      createdAt: new Date().toISOString(),
      status: 'confirmed'
    };

    await env.BOOKINGS_DATA.put(bookingId, JSON.stringify(booking));
    return booking;
  }

  static async GetByUser(env, userId) {
    const allBookings = await env.BOOKINGS_DATA.list();
    const userBookings = await Promise.all(
      allBookings.keys
        .filter(key => key.name.includes(`:${userId}`))
        .map(key => env.BOOKINGS_DATA.get(key.name).then(JSON.parse))
    );
    return userBookings;
  }
}