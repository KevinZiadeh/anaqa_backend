# API Request Examples

Complete examples for testing all endpoints using curl and JavaScript/fetch.

## Authentication Examples

### Register New User

**curl:**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newuser@example.com",
    "password": "password123",
    "firstName": "Jane",
    "lastName": "Smith",
    "phone": "+33123456789"
  }'
```

**JavaScript:**
```javascript
const response = await fetch('http://localhost:3000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'newuser@example.com',
    password: 'password123',
    firstName: 'Jane',
    lastName: 'Smith',
    phone: '+33123456789'
  })
});
const data = await response.json();
console.log('Token:', data.token);
```

### Login

**curl:**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "client@example.com",
    "password": "password123"
  }'
```

**JavaScript:**
```javascript
const response = await fetch('http://localhost:3000/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'client@example.com',
    password: 'password123'
  })
});
const { token, user } = await response.json();
localStorage.setItem('token', token);
```

### Get Current User

**curl:**
```bash
curl http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**JavaScript:**
```javascript
const token = localStorage.getItem('token');
const response = await fetch('http://localhost:3000/api/auth/me', {
  headers: { 'Authorization': `Bearer ${token}` }
});
const { user } = await response.json();
```

## Store Examples

### Search Stores

**curl:**
```bash
# Basic search
curl "http://localhost:3000/api/stores?query=barber&city=Paris"

# With type filter
curl "http://localhost:3000/api/stores?type=BARBERSHOP&page=1&limit=10"

# Location-based search
curl "http://localhost:3000/api/stores?latitude=48.8566&longitude=2.3522&radius=5"
```

**JavaScript:**
```javascript
// Search by query
const params = new URLSearchParams({
  query: 'barber',
  city: 'Paris',
  type: 'BARBERSHOP',
  page: 1,
  limit: 20
});

const response = await fetch(`http://localhost:3000/api/stores?${params}`);
const { stores, pagination } = await response.json();

// Location-based
const locationParams = new URLSearchParams({
  latitude: 48.8566,
  longitude: 2.3522,
  radius: 10
});
const nearbyStores = await fetch(`http://localhost:3000/api/stores?${locationParams}`);
```

### Get Store Details

**curl:**
```bash
curl http://localhost:3000/api/stores/store-1
```

**JavaScript:**
```javascript
const storeId = 'store-1';
const response = await fetch(`http://localhost:3000/api/stores/${storeId}`);
const store = await response.json();
console.log('Store:', store.name);
console.log('Rating:', store.averageRating);
console.log('Services:', store.services);
```

### Create Store (Owner)

**curl:**
```bash
curl -X POST http://localhost:3000/api/stores \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "name": "My Barbershop",
    "type": "BARBERSHOP",
    "description": "Premium barbershop services",
    "phone": "+33123456789",
    "email": "contact@mybarbershop.fr",
    "address": "123 Main Street",
    "city": "Paris",
    "postalCode": "75001",
    "latitude": 48.8566,
    "longitude": 2.3522
  }'
```

**JavaScript:**
```javascript
const token = localStorage.getItem('token');
const response = await fetch('http://localhost:3000/api/stores', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    name: 'My Barbershop',
    type: 'BARBERSHOP',
    description: 'Premium barbershop services',
    phone: '+33123456789',
    email: 'contact@mybarbershop.fr',
    address: '123 Main Street',
    city: 'Paris',
    postalCode: '75001',
    latitude: 48.8566,
    longitude: 2.3522
  })
});
const { store } = await response.json();
```

## Service Examples

### Get Store Services

**curl:**
```bash
curl http://localhost:3000/api/services/store/store-1

# Filter by category
curl "http://localhost:3000/api/services/store/store-1?category=HAIRCUT"
```

**JavaScript:**
```javascript
const storeId = 'store-1';
const response = await fetch(`http://localhost:3000/api/services/store/${storeId}`);
const { services } = await response.json();

// Group by category
const grouped = services.reduce((acc, service) => {
  acc[service.category] = acc[service.category] || [];
  acc[service.category].push(service);
  return acc;
}, {});
```

### Create Service (Owner)

**curl:**
```bash
curl -X POST http://localhost:3000/api/services \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "name": "Premium Haircut",
    "description": "Includes wash and styling",
    "category": "HAIRCUT",
    "price": 45,
    "duration": 60,
    "storeId": "store-1"
  }'
```

**JavaScript:**
```javascript
const token = localStorage.getItem('token');
const response = await fetch('http://localhost:3000/api/services', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    name: 'Premium Haircut',
    category: 'HAIRCUT',
    price: 45,
    duration: 60,
    storeId: 'store-1'
  })
});
```

## Booking Examples

### Check Availability

**curl:**
```bash
curl "http://localhost:3000/api/bookings/availability/store-1?date=2025-11-15&serviceId=service-1"
```

**JavaScript:**
```javascript
const checkAvailability = async (storeId, date, serviceId) => {
  const params = new URLSearchParams({ date, serviceId });
  const response = await fetch(
    `http://localhost:3000/api/bookings/availability/${storeId}?${params}`
  );
  const { availableSlots } = await response.json();
  return availableSlots;
};

// Usage
const slots = await checkAvailability('store-1', '2025-11-15', 'service-1');
console.log('Available times:', slots);
// ['09:00', '09:30', '10:00', '10:30', ...]
```

### Create Booking

**curl:**
```bash
curl -X POST http://localhost:3000/api/bookings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "date": "2025-11-15",
    "startTime": "14:30",
    "storeId": "store-1",
    "serviceId": "service-1",
    "notes": "First time customer"
  }'
```

**JavaScript:**
```javascript
const token = localStorage.getItem('token');
const createBooking = async (bookingData) => {
  const response = await fetch('http://localhost:3000/api/bookings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(bookingData)
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error);
  }
  
  return await response.json();
};

// Usage
try {
  const booking = await createBooking({
    date: '2025-11-15',
    startTime: '14:30',
    storeId: 'store-1',
    serviceId: 'service-1',
    notes: 'First time customer'
  });
  console.log('Booking created:', booking);
} catch (error) {
  console.error('Booking failed:', error.message);
}
```

### Get My Bookings

**curl:**
```bash
# All bookings
curl http://localhost:3000/api/bookings/my-bookings \
  -H "Authorization: Bearer YOUR_TOKEN"

# Upcoming only
curl "http://localhost:3000/api/bookings/my-bookings?upcoming=true" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Filter by status
curl "http://localhost:3000/api/bookings/my-bookings?status=CONFIRMED" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**JavaScript:**
```javascript
const getMyBookings = async (filters = {}) => {
  const token = localStorage.getItem('token');
  const params = new URLSearchParams(filters);
  
  const response = await fetch(
    `http://localhost:3000/api/bookings/my-bookings?${params}`,
    { headers: { 'Authorization': `Bearer ${token}` }}
  );
  
  const { bookings } = await response.json();
  return bookings;
};

// Get upcoming bookings
const upcomingBookings = await getMyBookings({ upcoming: 'true' });

// Get confirmed bookings
const confirmedBookings = await getMyBookings({ status: 'CONFIRMED' });
```

### Cancel Booking

**curl:**
```bash
curl -X DELETE http://localhost:3000/api/bookings/booking-id \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**JavaScript:**
```javascript
const cancelBooking = async (bookingId) => {
  const token = localStorage.getItem('token');
  const response = await fetch(
    `http://localhost:3000/api/bookings/${bookingId}`,
    {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    }
  );
  return await response.json();
};
```

## Review Examples

### Get Store Reviews

**curl:**
```bash
# All reviews
curl http://localhost:3000/api/reviews/store/store-1

# Paginated
curl "http://localhost:3000/api/reviews/store/store-1?page=1&limit=10"

# Filter by rating
curl "http://localhost:3000/api/reviews/store/store-1?rating=5"
```

**JavaScript:**
```javascript
const getStoreReviews = async (storeId, page = 1, rating = null) => {
  const params = new URLSearchParams({ page, limit: 10 });
  if (rating) params.append('rating', rating);
  
  const response = await fetch(
    `http://localhost:3000/api/reviews/store/${storeId}?${params}`
  );
  return await response.json();
};

// Usage
const { reviews, pagination } = await getStoreReviews('store-1', 1, 5);
```

### Create Review

**curl:**
```bash
curl -X POST http://localhost:3000/api/reviews \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "rating": 5,
    "content": "Excellent service! Highly recommend.",
    "storeId": "store-1"
  }'
```

**JavaScript:**
```javascript
const createReview = async (storeId, rating, content) => {
  const token = localStorage.getItem('token');
  const response = await fetch('http://localhost:3000/api/reviews', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ storeId, rating, content })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error);
  }
  
  return await response.json();
};
```

## Bookmark Examples

### Get My Bookmarks

**curl:**
```bash
curl http://localhost:3000/api/bookmarks \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**JavaScript:**
```javascript
const getBookmarks = async () => {
  const token = localStorage.getItem('token');
  const response = await fetch('http://localhost:3000/api/bookmarks', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const { bookmarks } = await response.json();
  return bookmarks.map(b => b.store);
};
```

### Add/Remove Bookmark

**curl:**
```bash
# Add bookmark
curl -X POST http://localhost:3000/api/bookmarks/store-1 \
  -H "Authorization: Bearer YOUR_TOKEN"

# Remove bookmark
curl -X DELETE http://localhost:3000/api/bookmarks/store-1 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**JavaScript:**
```javascript
const toggleBookmark = async (storeId, isBookmarked) => {
  const token = localStorage.getItem('token');
  const method = isBookmarked ? 'DELETE' : 'POST';
  
  const response = await fetch(
    `http://localhost:3000/api/bookmarks/${storeId}`,
    {
      method,
      headers: { 'Authorization': `Bearer ${token}` }
    }
  );
  
  return await response.json();
};

// Check if bookmarked
const checkBookmark = async (storeId) => {
  const token = localStorage.getItem('token');
  const response = await fetch(
    `http://localhost:3000/api/bookmarks/check/${storeId}`,
    { headers: { 'Authorization': `Bearer ${token}` }}
  );
  const { isBookmarked } = await response.json();
  return isBookmarked;
};
```

## Complete React Hook Example

```javascript
// useBooking.js - Custom React Hook
import { useState } from 'react';

export function useBooking() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const checkAvailability = async (storeId, date, serviceId) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ date, serviceId });
      const res = await fetch(
        `http://localhost:3000/api/bookings/availability/${storeId}?${params}`
      );
      const data = await res.json();
      return data.availableSlots;
    } catch (err) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  };

  const createBooking = async (bookingData) => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:3000/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(bookingData)
      });
      
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }
      
      return await res.json();
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { checkAvailability, createBooking, loading, error };
}

// Usage in component
function BookingForm({ storeId, serviceId }) {
  const [selectedDate, setSelectedDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const { checkAvailability, createBooking, loading } = useBooking();

  useEffect(() => {
    if (selectedDate && serviceId) {
      checkAvailability(storeId, selectedDate, serviceId)
        .then(setAvailableSlots);
    }
  }, [selectedDate, serviceId]);

  const handleBooking = async (timeSlot) => {
    try {
      await createBooking({
        date: selectedDate,
        startTime: timeSlot,
        storeId,
        serviceId
      });
      alert('Booking created!');
    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <div>
      <input 
        type="date" 
        value={selectedDate}
        onChange={(e) => setSelectedDate(e.target.value)}
      />
      {availableSlots.map(slot => (
        <button key={slot} onClick={() => handleBooking(slot)}>
          {slot}
        </button>
      ))}
    </div>
  );
}
```

## Error Handling

```javascript
// Centralized API client with error handling
class BookingAPIClient {
  constructor(baseURL = 'http://localhost:3000') {
    this.baseURL = baseURL;
  }

  async request(endpoint, options = {}) {
    const token = localStorage.getItem('token');
    
    const config = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers
      }
    };

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Request failed');
      }

      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  // Auth
  login(email, password) {
    return this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  }

  // Stores
  getStores(params = {}) {
    const query = new URLSearchParams(params);
    return this.request(`/api/stores?${query}`);
  }

  // Bookings
  createBooking(data) {
    return this.request('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  getMyBookings(filters = {}) {
    const query = new URLSearchParams(filters);
    return this.request(`/api/bookings/my-bookings?${query}`);
  }
}

// Usage
const api = new BookingAPIClient();

try {
  const { token, user } = await api.login('user@example.com', 'password123');
  localStorage.setItem('token', token);
  
  const stores = await api.getStores({ city: 'Paris', type: 'BARBERSHOP' });
  console.log('Stores:', stores);
} catch (error) {
  console.error('Failed:', error.message);
}
```

---

These examples cover all major API functionality. Adapt the base URL for your environment!