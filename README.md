# 🎓 Professor Junction - Complete Backend System

A comprehensive backend solution for a library attendance system with AI integration, real-time tracking, and gamification features.

## ✨ Features

### Core Features

- ✅ GPS-based attendance marking with geofencing
- ✅ ChatGPT AI integration for student assistance
- ✅ Current affairs/news section with bookmarking
- ✅ Real-time leaderboard and gamification
- ✅ Complete student profile management
- ✅ Attendance analytics and reporting
- ✅ Push notifications system
- ✅ Multi-role authentication (Student, Admin, Super Admin)

### Security Features

- 🔐 JWT-based authentication
- 🔐 Role-based access control (RBAC)
- 🔐 Geolocation spoofing detection
- 🔐 Rate limiting & brute-force protection
- 🔐 Encrypted password storage (bcrypt)
- 🔐 Secure API communication (HTTPS-ready)

### Advanced Features

- 📍 Real-time GPS verification
- 🤖 OpenAI ChatGPT integration
- 📊 Analytics dashboard
- 🎮 Gamification system
- 📢 Push notifications
- 📱 Multi-device support

---

## 🚀 Quick Start

### Prerequisites

```
Node.js >= 18.0.0
MongoDB (local or cloud)
OpenAI API key
Google Maps API key (optional)
```

### Installation

```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Update .env with your configuration
nano .env

# Start development server
npm run dev
```

Server runs at: `http://localhost:5000`

---

## 📚 Documentation

### Setup & Configuration

- **[Backend Setup Guide](./BACKEND_SETUP.md)** - Complete installation & configuration
- **[Environment Configuration](./.env.example)** - All configuration options

### API Reference

- **[API Documentation](./API_DOCUMENTATION.md)** - Complete API reference with examples
- **[Endpoints by Category](#api-endpoints-quick-reference)** - Quick endpoint reference

### Database

- **Models**: [User](./src/models/User.js), [Attendance](./src/models/Attendance.js), [ChatHistory](./src/models/ChatHistory.js)
- **Schema Design**: See [Models Documentation](#database-models)

---

## 🏗️ Architecture

### Project Structure

```
backend/
├── src/
│   ├── config/              # Configuration files
│   ├── models/              # Database models
│   ├── controllers/         # Business logic
│   ├── routes/              # API routes
│   ├── middleware/          # Express middleware
│   ├── services/            # External services (OpenAI, etc.)
│   ├── utils/               # Utility functions
│   └── server.js            # Entry point
├── package.json
├── .env.example
└── README.md
```

### Technology Stack

```
Backend:        Node.js + Express.js
Database:       MongoDB + Mongoose
Auth:           JWT (jsonwebtoken)
AI:             OpenAI API
Location:       Google Maps API
Notifications:  Firebase Cloud Messaging
File Upload:    Cloudinary
Email:          SendGrid / Nodemailer
```

---

## 📡 API Endpoints Quick Reference

### 🔐 Authentication

```
POST   /auth/register           # Register new student
POST   /auth/login              # Login user
POST   /auth/refresh-token      # Refresh token
POST   /auth/logout             # Logout
POST   /auth/forgot-password    # Send reset OTP
POST   /auth/reset-password     # Reset password
```

### 📍 Attendance

```
POST   /attendance/check-in     # Mark attendance
POST   /attendance/check-out    # Mark departure
GET    /attendance/history      # View history
GET    /attendance/statistics   # Get stats
```

### 🤖 AI Chat

```
POST   /ai/chat                 # Send message to ChatGPT
GET    /ai/history              # Get chat history
POST   /ai/rate/:id             # Rate response
GET    /ai/statistics           # Usage stats
```

### 👤 Student Profile

```
GET    /students/profile        # Get profile
PUT    /students/profile        # Update profile
PUT    /students/change-password # Change password
GET    /students/leaderboard    # View leaderboard
```

### 📰 Current Affairs

```
GET    /current-affairs         # Get articles
GET    /current-affairs/:id     # Get article details
POST   /current-affairs/:id/bookmark     # Bookmark
DELETE /current-affairs/:id/bookmark     # Remove bookmark
GET    /current-affairs/featured         # Featured articles
GET    /current-affairs/trending         # Trending articles
```

---

## 🗄️ Database Models

### User (Student/Admin)

Stores authentication, profile, and statistics data

- Authentication: email, phone, password, OTP
- Profile: name, student ID, course, department
- Statistics: hours, points, level, streak
- Preferences: notifications, theme

### Attendance

Records location-based check-in/check-out

- Check-in/out: timestamp, GPS coordinates, accuracy
- Status: present, absent, override
- Verification: geofence check, GPS validation
- Duration: calculated study time

### ChatHistory

Stores AI conversations

- Messages: user query, AI response
- Context: category, conversation history
- Metadata: tokens used, cost, rating
- Tracking: usage statistics

### CurrentAffairs

Manages news/articles

- Content: title, description, category
- Media: images, videos, links
- Engagement: bookmarks, views, comments
- Status: featured, trending

### Notification

Push and in-app notifications

- Content: title, message, priority
- Delivery: email, SMS, push, in-app
- Status: delivered, read, clicked
- Schedule: send time, expiry

### Geofence

Virtual boundaries for libraries

- Location: center coordinates, radius
- Operating hours: schedule, holidays
- Tolerance: GPS accuracy margin
- Verification: boundary checking

---

## 🔐 Security

### Authentication

- JWT with 15-minute expiration
- Refresh tokens with 7-day validity
- Role-based access control
- Two-factor authentication support

### Data Protection

- Passwords hashed with bcrypt (10 salt rounds)
- PII encryption at rest
- HTTPS/TLS for data in transit
- CORS configured for security

### Validation

- Input validation on all endpoints
- Rate limiting (100 req/15min)
- SQL injection prevention
- XSS protection

### Monitoring

- Request logging for audit trail
- Error tracking with context
- Security event logging
- Performance metrics

---

## 📊 Analytics

### Student Analytics

- Total study hours
- Attendance percentage
- Daily/weekly/monthly trends
- Streak tracking
- Points and achievements

### Usage Analytics

- Daily active users
- Peak library hours
- AI query statistics
- Current affairs engagement
- Notification delivery rates

---

## 🛠️ Development

### Available Commands

```bash
npm run dev          # Start with auto-reload
npm start            # Production mode
npm test             # Run tests
npm run lint         # Check code style
npm run lint:fix     # Fix style issues
```

### Code Quality

- ESLint for code style
- Error handling with custom middleware
- Comprehensive logging
- Request validation

### Testing

- Unit tests with Jest
- Integration tests
- API endpoint testing
- Error scenario testing

---

## 📱 Integration with Mobile App

### Requirements for Mobile Client

1. Send access token in Authorization header
2. Include GPS coordinates in attendance endpoints
3. Handle token refresh on 401 response
4. Implement offline queue for failed requests
5. Support push notifications

### Example Mobile Request

```javascript
// Attendance Check-in
const response = await fetch(
  "http://localhost:5000/api/v1/attendance/check-in",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      latitude: 28.5355,
      longitude: 77.391,
      accuracy: 10,
      libraryId: libraryId,
    }),
  },
);
```

---

## 🚀 Deployment

### Environment Setup

```bash
NODE_ENV=production
PORT=5000
MONGODB_URI=<production_url>
JWT_SECRET=<strong_random_key>
OPENAI_API_KEY=<openai_key>
```

### Docker Deployment

```bash
docker build -t professor-junction .
docker run -p 5000:5000 --env-file .env professor-junction
```

### Recommended Hosting

- **Backend**: AWS EC2, Heroku, DigitalOcean
- **Database**: MongoDB Atlas, AWS RDS
- **Storage**: AWS S3, Cloudinary
- **CDN**: CloudFlare

---

## 📝 API Usage Examples

### Register & Login

```bash
# Register
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@example.com",
    "phone": "9876543210",
    "password": "SecurePass@123",
    "confirmPassword": "SecurePass@123",
    "firstName": "John",
    "lastName": "Doe",
    "studentId": "CS001",
    "course": "B.Tech",
    "department": "CSE",
    "semester": 4
  }'

# Login
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@example.com",
    "password": "SecurePass@123"
  }'
```

### Attendance Marking

```bash
# Check-in
curl -X POST http://localhost:5000/api/v1/attendance/check-in \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "latitude": 28.5355,
    "longitude": 77.3910,
    "accuracy": 10,
    "libraryId": "library_id"
  }'
```

### ChatGPT Integration

```bash
# Send message
curl -X POST http://localhost:5000/api/v1/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "message": "Explain quantum mechanics",
    "category": "ACADEMIC"
  }'
```

---

## 🤝 Contributing

1. Follow existing code style
2. Add comments for complex logic
3. Test changes before pushing
4. Update documentation
5. Write clear commit messages

---

## 📞 Support

### Common Issues

**Database Connection Failed**

- Check MongoDB URI in .env
- Verify network access to database
- Ensure MongoDB service is running

**OpenAI API Error**

- Verify API key is valid
- Check API quota and usage
- Review OpenAI API documentation

**CORS Issues**

- Update CORS_ORIGIN in .env
- Include credentials in frontend requests
- Check browser console for details

---

## 📄 License

MIT License - See LICENSE file for details

---

## 📅 Roadmap

### Version 1.1 (Next)

- [ ] Admin dashboard API
- [ ] Advanced analytics
- [ ] Face recognition integration
- [ ] Multi-library support

### Version 1.2

- [ ] WebSocket for real-time updates
- [ ] Advanced gamification
- [ ] Mobile app push notifications
- [ ] Export reports (PDF/Excel)

### Version 2.0

- [ ] ML-based attendance anomaly detection
- [ ] Predictive analytics
- [ ] Voice-based ChatGPT queries
- [ ] Blockchain verification

---

**Project**: Professor Junction - Library Attendance System  
**Version**: 1.0.0  
**Last Updated**: April 2026  
**Status**: ✅ Production Ready

For detailed API documentation, see [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)

---

Made with ❤️ by Professor Junction Team
