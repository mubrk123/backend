import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';

// Helper to encode JWT secret
const getSecretKey = (secret) => {
  if (!secret || secret.length < 32) {
    throw new Error('Invalid JWT secret - must be 32+ characters');
  }
  return new TextEncoder().encode(secret);
};

// JSON response helper
const jsonResponse = (data, status = 200, extraHeaders = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...extraHeaders,
    }
  });

// CORS headers
const getCORSHeaders = (request) => {
  const origin = request.headers.get('Origin');
  const allowedOrigins = ['http://localhost:5173'];
  const headers = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    'Access-Control-Allow-Credentials': 'true',
  };

  if (allowedOrigins.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return headers;
};

// JWT verification
const verifyToken = async (token, env) => {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(env.JWT_SECRET));
    return payload;
  } catch {
    return null;
  }
};

// Register
const handleRegister = async (request, env) => {
  try {
    const { name, email, password } = await request.json();
    if (!name || !email || !password) {
      return jsonResponse({ error: "All fields are required" }, 400);
    }

    const existing = await env.USERS_DATA.get(`user:${email}`);
    if (existing) return jsonResponse({ error: "User already exists" }, 400);

    const hashed = await bcrypt.hash(password, 10);
    const userId = `user-${Date.now()}`;
    const user = { id: userId, name, email, password: hashed, createdAt: new Date().toISOString() };
    await env.USERS_DATA.put(`user:${email}`, JSON.stringify(user));

    const token = await new SignJWT({ userId })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('2h')
      .sign(getSecretKey(env.JWT_SECRET));

    return jsonResponse({ user: { id: userId, name, email }, token }, 201);
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
};

// Login
const handleLogin = async (request, env) => {
  try {
    const { email, password } = await request.json();
    const data = await env.USERS_DATA.get(`user:${email}`);
    if (!data) return jsonResponse({ error: "Invalid credentials" }, 401);

    const user = JSON.parse(data);
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return jsonResponse({ error: "Invalid credentials" }, 401);

    const token = await new SignJWT({ userId: user.id })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('2h')
      .sign(getSecretKey(env.JWT_SECRET));

    return jsonResponse({ user: { id: user.id, name: user.name, email: user.email }, token });
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
};

// Hotels
const handleHotels = async (env) => {
  try {
    const keys = await env.HOTELS_DATA.list();
    const hotels = await Promise.all(keys.keys.map(k => env.HOTELS_DATA.get(k.name).then(JSON.parse)));
    const locations = [...new Set(hotels.map(h => h.location.split(',')[0].trim()))];
    return jsonResponse({ hotels, locations });
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
};

// Search
const handleSearch = async (url, env) => {
  try {
    const params = url.searchParams;
    const keys = await env.HOTELS_DATA.list();
    let hotels = await Promise.all(keys.keys.map(k => env.HOTELS_DATA.get(k.name).then(JSON.parse)));

    if (params.has('location')) {
      const loc = params.get('location').toLowerCase();
      hotels = hotels.filter(h => h.location.toLowerCase().includes(loc));
    }
    if (params.has('minPrice')) {
      hotels = hotels.filter(h => h.price >= Number(params.get('minPrice')));
    }
    if (params.has('maxPrice')) {
      hotels = hotels.filter(h => h.price <= Number(params.get('maxPrice')));
    }
    if (params.has('minRating')) {
      hotels = hotels.filter(h => h.rating >= Number(params.get('minRating')));
    }

    const sort = params.get('sort') || 'asc';
    hotels.sort((a, b) => sort === 'asc' ? a.price - b.price : b.price - a.price);

    return jsonResponse(hotels);
  } catch (err) {
    return jsonResponse({ error: "Search failed", details: err.message }, 500);
  }
};

// Bookings
const handleBookings = async (request, env) => {
  try {
    const auth = request.headers.get('Authorization');
    if (!auth) return jsonResponse({ error: 'Unauthorized' }, 401);
    const token = auth.split(' ')[1];
    const payload = await verifyToken(token, env);
    if (!payload) return jsonResponse({ error: 'Invalid token' }, 401);

    const { hotelId, checkIn, checkOut, guests } = await request.json();
    if (new Date(checkIn) >= new Date(checkOut)) {
      return jsonResponse({ error: 'Invalid date range' }, 400);
    }

    const hotelRaw = await env.HOTELS_DATA.get(`hotel:${hotelId}`);
    if (!hotelRaw) return jsonResponse({ error: 'Hotel not found' }, 404);

    const hotel = JSON.parse(hotelRaw);
    const days = (new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24);
    const totalPrice = hotel.price * days;

    const bookingId = `booking-${Date.now()}`;
    const booking = {
      id: bookingId,
      userId: payload.userId,
      hotelId,
      checkIn,
      checkOut,
      guests,
      totalPrice,
      status: 'confirmed',
      createdAt: new Date().toISOString()
    };

    await env.BOOKINGS_DATA.put(bookingId, JSON.stringify(booking));
    return jsonResponse(booking, 201);
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
};

// Main Worker
export default {
  async fetch(request, env, ctx) {
    const corsHeaders = getCORSHeaders(request);

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders
      });
    }

    try {
      const { method } = request;
      const url = new URL(request.url);
      const path = url.pathname;

      let response;
      if (path === '/register' && method === 'POST') response = await handleRegister(request, env);
      else if (path === '/login' && method === 'POST') response = await handleLogin(request, env);
      else if (path === '/search' && method === 'GET') response = await handleSearch(url, env);
      else if (path === '/hotels' && method === 'GET') response = await handleHotels(env);
      else if (path === '/bookings' && method === 'POST') response = await handleBookings(request, env);
      else response = jsonResponse({ message: 'Endpoint not found' }, 404);

      return new Response(response.body, {
        ...response,
        headers: {
          ...response.headers,
          ...corsHeaders
        }
      });
    } catch (err) {
      return jsonResponse({ error: 'Internal Server Error', details: err.message }, 500, corsHeaders);
    }
  }
};

