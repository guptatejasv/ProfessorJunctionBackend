# Professor Junction Backend - Setup & Installation Guide

## 🚀 Quick Start

### Prerequisites

- Node.js v18 or higher
- npm v9 or higher
- MongoDB (local or MongoDB Atlas)
- Git

### Installation Steps

1. **Clone the repository**

```bash
cd backend
```

2. **Install dependencies**

```bash
npm install
```

3. **Create environment file**

```bash
cp .env.example .env
```

4. **Configure environment variables**
   Edit `.env` file with your configuration:

```
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/professor-junction
OPENAI_API_KEY=sk-your-api-key
GOOGLE_MAPS_API_KEY=your-maps-api-key
JWT_SECRET=your-jwt-secret
PORT=5000
```

5. **Start the server**

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:5000`

---

## 📁 Project Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── index.js              # Configuration loader
│   │   └── database.js           # MongoDB connection
│   ├── models/
│   │   ├── User.js               # Student/Admin schema
│   │   ├── Attendance.js         # Attendance records
│   │   ├── ChatHistory.js        # AI chat records
│   │   ├── CurrentAffairs.js     # News articles
│   │   ├── Notification.js       # Notifications
│   │   ├── Geofence.js          # Geofence boundaries
│   │   ├── Library.js            # Library info
│   │   └── Achievement.js        # Achievements & Leaderboard
│   ├── controllers/
│   │   ├── auth.js               # Authentication logic
│   │   ├── attendance.js         # Attendance operations
│   │   ├── ai.js                 # ChatGPT integration
│   │   ├── student.js            # Student profile
│   │   └── currentAffairs.js     # News operations
│   ├── routes/
│   │   ├── auth.js               # Auth endpoints
│   │   ├── attendance.js         # Attendance endpoints
│   │   ├── ai.js                 # AI endpoints
│   │   ├── student.js            # Student endpoints
│   │   └── currentAffairs.js     # News endpoints
│   ├── middleware/
│   │   ├── auth.js               # JWT verification
│   │   └── errorHandler.js       # Error handling
│   ├── services/
│   │   └── chatgpt.js            # OpenAI integration
│   ├── utils/
│   │   ├── jwt.js                # JWT utilities
│   │   └── location.js           # GPS calculations
│   └── server.js                 # Main server file
├── package.json
├── .env.example
└── README.md
```

---

## 🔐 Authentication

### JWT Implementation

- **Access Token**: 15 minutes validity
- **Refresh Token**: 7 days validity
- **Token Location**: Authorization header

```
Authorization: Bearer <access_token>
```

### Roles & Permissions

- **Student**: Can access own profile, attendance, AI, current affairs
- **Admin**: Can manage students, view analytics, moderate content
- **Super Admin**: Full system access

---

## 📡 API Endpoints

### Authentication

```
POST   /api/v1/auth/register           - Register new student
POST   /api/v1/auth/login              - Login user
POST   /api/v1/auth/refresh-token      - Refresh access token
POST   /api/v1/auth/logout             - Logout user
POST   /api/v1/auth/forgot-password    - Send password reset OTP
POST   /api/v1/auth/reset-password     - Reset password
```

### Attendance

```
POST   /api/v1/attendance/check-in     - Mark check-in
POST   /api/v1/attendance/check-out    - Mark check-out
GET    /api/v1/attendance/history      - Get attendance history
GET    /api/v1/attendance/statistics   - Get attendance stats
```

### AI Chat (ChatGPT)

```
POST   /api/v1/ai/chat                 - Send message to AI
GET    /api/v1/ai/history              - Get chat history
DELETE /api/v1/ai/history/:messageId   - Delete message
POST   /api/v1/ai/rate/:messageId      - Rate response
GET    /api/v1/ai/statistics           - Get AI usage stats
POST   /api/v1/ai/export               - Export conversations
```

### Student Profile

```
GET    /api/v1/students/profile        - Get profile
PUT    /api/v1/students/profile        - Update profile
PUT    /api/v1/students/change-password - Change password
PUT    /api/v1/students/preferences    - Update preferences
GET    /api/v1/students/leaderboard    - Get leaderboard
GET    /api/v1/students/leaderboard/rank - Get user rank
```

### Current Affairs

```
GET    /api/v1/current-affairs         - Get articles
GET    /api/v1/current-affairs/:id     - Get single article
GET    /api/v1/current-affairs/featured - Get featured articles
GET    /api/v1/current-affairs/trending - Get trending articles
POST   /api/v1/current-affairs/:id/bookmark    - Bookmark article
DELETE /api/v1/current-affairs/:id/bookmark    - Remove bookmark
```

---

## 🧪 Testing with cURL

### Register

```bash
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@example.com",
    "phone": "9876543210",
    "password": "Password@123",
    "confirmPassword": "Password@123",
    "firstName": "John",
    "lastName": "Doe",
    "studentId": "CS001",
    "course": "B.Tech",
    "department": "CSE",
    "semester": 4
  }'
```

### Login

```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@example.com",
    "password": "Password@123"
  }'
```

### Check-In

```bash
curl -X POST http://localhost:5000/api/v1/attendance/check-in \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{
    "latitude": 28.5355,
    "longitude": 77.3910,
    "accuracy": 10,
    "libraryId": "library_id_here"
  }'
```

### Send AI Message

```bash
curl -X POST http://localhost:5000/api/v1/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{
    "message": "Explain Newton's laws of motion",
    "category": "ACADEMIC"
  }'
```

---

## 🛠️ Development Commands

```bash
# Start development server with auto-reload
npm run dev

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Production build
npm start
```

---

## 📊 Database Models

### User Schema

- Authentication: email, phone, password, OTP
- Personal: firstName, lastName, profilePhoto, DOB
- Student Info: studentId, course, department, semester
- Statistics: totalHours, attendancePercentage, points, level
- Preferences: notifications, theme, language

### Attendance Schema

- Location: GPS coordinates, accuracy, geofence verification
- Time: checkInTime, checkOutTime, totalDuration
- Verification: status, verificationStatus, flagReason
- Device Info: deviceId, OS version, app version

### ChatHistory Schema

- Messages: userMessage, aiResponse
- Context: category, topic, conversationHistory
- Tokens: prompt tokens, completion tokens, cost
- Feedback: helpful, rating, userFeedback

---

## 🔍 Monitoring & Logs

### Server Logs

- Logs are printed to console in development
- For production, configure log file path via `LOG_FILE_PATH` env variable

### Error Tracking

- All errors are logged with context
- Stack traces included in development mode

---

## 🚀 Deployment

### Environment Variables for Production

```
NODE_ENV=production
PORT=5000
MONGODB_URI=<production_mongodb_url>
JWT_SECRET=<strong_random_secret>
OPENAI_API_KEY=<openai_key>
CORS_ORIGIN=<production_domain>
```

### Docker Deployment (Optional)

Create a `Dockerfile`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY src ./src

EXPOSE 5000

CMD ["npm", "start"]
```

Build and run:

```bash
docker build -t professor-junction-backend .
docker run -p 5000:5000 --env-file .env professor-junction-backend
```

---

## 📝 API Response Format

### Success Response

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {
    /* response data */
  }
}
```

### Error Response

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message"
}
```

---

## 🤝 Contributing

1. Follow the existing code structure
2. Write descriptive commit messages
3. Add comments for complex logic
4. Test your changes before submitting

---

## 📞 Support

For issues or questions, please contact the development team or raise an issue in the repository.

---

**Last Updated**: April 2026  
**Version**: 1.0.0
