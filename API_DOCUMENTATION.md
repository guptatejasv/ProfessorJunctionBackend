# API Documentation - Professor Junction Backend

## Base URL

```
http://localhost:5000/api/v1
```

## Authentication

All protected endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer <access_token>
```

---

## 🔐 Authentication Endpoints

### Register Student

**POST** `/auth/register`

Request Body:

```json
{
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
}
```

Response:

```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "user": {
      /* user object */
    },
    "tokens": {
      "accessToken": "eyJhbGc...",
      "refreshToken": "eyJhbGc..."
    }
  }
}
```

---

### Login

**POST** `/auth/login`

Request Body:

```json
{
  "email": "student@example.com",
  "password": "SecurePass@123"
}
```

Response:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      /* user object */
    },
    "tokens": {
      "accessToken": "eyJhbGc...",
      "refreshToken": "eyJhbGc..."
    }
  }
}
```

---

### Refresh Token

**POST** `/auth/refresh-token` ⭐ **Protected**

Request Body:

```json
{
  "refreshToken": "eyJhbGc..."
}
```

Response:

```json
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "eyJhbGc..."
  }
}
```

---

### Logout

**POST** `/auth/logout` ⭐ **Protected**

Request Body:

```json
{
  "refreshToken": "eyJhbGc..."
}
```

Response:

```json
{
  "success": true,
  "message": "Logout successful"
}
```

---

## 📍 Attendance Endpoints

### Check-In

**POST** `/attendance/check-in` ⭐ **Protected**

Request Body:

```json
{
  "latitude": 28.5355,
  "longitude": 77.391,
  "accuracy": 10,
  "libraryId": "library_object_id"
}
```

Response:

```json
{
  "success": true,
  "message": "Check-in successful",
  "data": {
    "attendanceId": "attendance_id",
    "checkInTime": "2024-04-28T09:00:00.000Z",
    "location": {
      "latitude": 28.5355,
      "longitude": 77.391,
      "distance": 15
    }
  }
}
```

**Errors:**

- 400: Not within geofence
- 400: Already checked in today

---

### Check-Out

**POST** `/attendance/check-out` ⭐ **Protected**

Request Body:

```json
{
  "latitude": 28.5355,
  "longitude": 77.391,
  "accuracy": 10,
  "attendanceId": "attendance_id (optional)"
}
```

Response:

```json
{
  "success": true,
  "message": "Check-out successful",
  "data": {
    "attendanceId": "attendance_id",
    "checkInTime": "2024-04-28T09:00:00.000Z",
    "checkOutTime": "2024-04-28T14:30:00.000Z",
    "totalDuration": 330,
    "totalHours": "5.50"
  }
}
```

---

### Get Attendance History

**GET** `/attendance/history?page=1&limit=10&startDate=2024-01-01&endDate=2024-04-28&status=PRESENT` ⭐ **Protected**

Query Parameters:

- `page`: Page number (default: 1)
- `limit`: Records per page (default: 10)
- `startDate`: Start date (YYYY-MM-DD)
- `endDate`: End date (YYYY-MM-DD)
- `status`: PRESENT, ABSENT, OVERRIDE, LATE

Response:

```json
{
  "success": true,
  "data": {
    "attendance": [
      /* attendance records */
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 45,
      "pages": 5
    }
  }
}
```

---

### Get Attendance Statistics

**GET** `/attendance/statistics` ⭐ **Protected**

Response:

```json
{
  "success": true,
  "data": {
    "totalHours": 120.5,
    "totalSessions": 32,
    "averageSessionDuration": 225,
    "attendancePercentage": "95.00",
    "currentStreak": 12,
    "longestStreak": 20,
    "today": {
      "present": true,
      "hours": 5.5
    },
    "thisWeek": {
      "sessions": 5,
      "hours": "27.50"
    },
    "thisMonth": {
      "sessions": 20,
      "hours": "110.00"
    }
  }
}
```

---

## 🤖 AI Chat Endpoints

### Send Message to ChatGPT

**POST** `/ai/chat` ⭐ **Protected**

Request Body:

```json
{
  "message": "Explain quantum mechanics in simple terms",
  "category": "ACADEMIC",
  "articleId": "article_id (optional)"
}
```

Category Options: `ACADEMIC`, `CURRENT_AFFAIRS`, `LIBRARY_ASSISTANCE`, `GENERAL`

Response:

```json
{
  "success": true,
  "message": "Response received",
  "data": {
    "messageId": "message_id",
    "response": "Quantum mechanics is a fundamental theory in physics...",
    "tokenUsage": {
      "prompt": 45,
      "completion": 250,
      "total": 295
    },
    "userStats": {
      "queriesUsed": 15,
      "queriesLimit": 100
    }
  }
}
```

**Errors:**

- 429: Daily limit exceeded (100 queries/day)
- 500: OpenAI API error (fallback response provided)

---

### Get Chat History

**GET** `/ai/history?category=ACADEMIC&page=1&limit=10` ⭐ **Protected**

Query Parameters:

- `category`: Filter by category
- `page`: Page number
- `limit`: Records per page

Response:

```json
{
  "success": true,
  "data": {
    "history": [
      {
        "_id": "message_id",
        "userMessage": "What is photosynthesis?",
        "aiResponse": "Photosynthesis is the process...",
        "category": "ACADEMIC",
        "helpful": true,
        "rating": 5,
        "createdAt": "2024-04-28T10:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 45,
      "pages": 5
    }
  }
}
```

---

### Delete Chat Message

**DELETE** `/ai/history/:messageId` ⭐ **Protected**

Response:

```json
{
  "success": true,
  "message": "Message deleted successfully"
}
```

---

### Rate Response

**POST** `/ai/rate/:messageId` ⭐ **Protected**

Request Body:

```json
{
  "rating": 5,
  "feedback": "Very helpful explanation"
}
```

Response:

```json
{
  "success": true,
  "message": "Response rated successfully",
  "data": {
    /* updated chat record */
  }
}
```

---

### Get AI Statistics

**GET** `/ai/statistics` ⭐ **Protected**

Response:

```json
{
  "success": true,
  "data": {
    "totalChats": 50,
    "byCategory": [
      {
        "_id": "ACADEMIC",
        "count": 30,
        "averageRating": 4.5,
        "totalTokens": 15000
      },
      {
        "_id": "CURRENT_AFFAIRS",
        "count": 20,
        "averageRating": 4.2,
        "totalTokens": 12000
      }
    ]
  }
}
```

---

## 👤 Student Profile Endpoints

### Get Profile

**GET** `/students/profile` ⭐ **Protected**

Response:

```json
{
  "success": true,
  "data": {
    "_id": "user_id",
    "email": "student@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "studentId": "CS001",
    "course": "B.Tech",
    "department": "CSE",
    "stats": {
      "totalHours": 120.5,
      "points": 500,
      "level": 3,
      "currentStreak": 12
    }
  }
}
```

---

### Update Profile

**PUT** `/students/profile` ⭐ **Protected**

Request Body:

```json
{
  "firstName": "John",
  "lastName": "Doe",
  "phone": "9876543210",
  "address": "123 Main St",
  "emergencyContact": "Jane Doe",
  "emergencyPhone": "9876543211",
  "dateOfBirth": "2002-05-15"
}
```

Response:

```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    /* updated user object */
  }
}
```

---

### Change Password

**PUT** `/students/change-password` ⭐ **Protected**

Request Body:

```json
{
  "currentPassword": "OldPass@123",
  "newPassword": "NewPass@123",
  "confirmPassword": "NewPass@123"
}
```

Response:

```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

---

### Update Preferences

**PUT** `/students/preferences` ⭐ **Protected**

Request Body:

```json
{
  "notificationsEnabled": true,
  "darkMode": false,
  "emailNotifications": true,
  "pushNotifications": true,
  "theme": "light"
}
```

Response:

```json
{
  "success": true,
  "message": "Preferences updated successfully",
  "data": {
    /* preferences object */
  }
}
```

---

### Get Leaderboard

**GET** `/students/leaderboard?period=global&limit=10`

Query Parameters:

- `period`: `global`, `weekly`, `monthly` (default: global)
- `limit`: Number of records (default: 10)

Response:

```json
{
  "success": true,
  "data": [
    {
      "_id": "leaderboard_id",
      "studentId": {
        "firstName": "John",
        "lastName": "Doe",
        "studentId": "CS001"
      },
      "points": 1500,
      "globalRank": 1,
      "totalHours": 150
    }
  ]
}
```

---

### Get User Rank

**GET** `/students/leaderboard/rank` ⭐ **Protected**

Response:

```json
{
  "success": true,
  "data": {
    "globalRank": 12,
    "departmentRank": 5,
    "courseRank": 3,
    "points": 850,
    "level": 5
  }
}
```

---

## 📰 Current Affairs Endpoints

### Get Articles

**GET** `/current-affairs?category=EDUCATION&page=1&limit=10&search=climate&sort=-publishedAt`

Query Parameters:

- `category`: EDUCATION, TECHNOLOGY, NATIONAL, INTERNATIONAL, SPORTS, SCIENCE
- `page`: Page number
- `limit`: Records per page
- `search`: Search term
- `sort`: Sort order (-publishedAt, publishedAt)

Response:

```json
{
  "success": true,
  "data": {
    "articles": [
      {
        "_id": "article_id",
        "title": "Climate Change Impact on Education",
        "description": "Recent studies show...",
        "category": "EDUCATION",
        "imageUrl": "image_url",
        "readingTime": 5,
        "publishedAt": "2024-04-28T10:00:00.000Z",
        "views": 1250,
        "bookmarks": 45
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 250,
      "pages": 25
    }
  }
}
```

---

### Get Single Article

**GET** `/current-affairs/:articleId`

Response:

```json
{
  "success": true,
  "data": {
    "_id": "article_id",
    "title": "Climate Change Impact on Education",
    "content": "Full article content...",
    "category": "EDUCATION",
    "comments": [
      /* comments array */
    ],
    "views": 1251
  }
}
```

---

### Bookmark Article

**POST** `/current-affairs/:articleId/bookmark` ⭐ **Protected**

Request Body:

```json
{
  "notes": "Important for assignment"
}
```

Response:

```json
{
  "success": true,
  "message": "Article bookmarked",
  "data": {
    "totalBookmarks": 46
  }
}
```

---

### Remove Bookmark

**DELETE** `/current-affairs/:articleId/bookmark` ⭐ **Protected**

Response:

```json
{
  "success": true,
  "message": "Bookmark removed",
  "data": {
    "totalBookmarks": 45
  }
}
```

---

### Get Bookmarked Articles

**GET** `/current-affairs/bookmarks?page=1&limit=10` ⭐ **Protected**

Response:

```json
{
  "success": true,
  "data": {
    "articles": [
      /* bookmarked articles */
    ],
    "pagination": {
      /* pagination info */
    }
  }
}
```

---

### Get Featured Articles

**GET** `/current-affairs/featured`

Response:

```json
{
  "success": true,
  "data": [
    /* featured articles */
  ]
}
```

---

### Get Trending Articles

**GET** `/current-affairs/trending`

Response:

```json
{
  "success": true,
  "data": [
    /* trending articles */
  ]
}
```

---

## Error Handling

### Common Error Responses

**Unauthorized (401)**

```json
{
  "success": false,
  "message": "Not authorized to access this route"
}
```

**Forbidden (403)**

```json
{
  "success": false,
  "message": "User role 'student' is not authorized to access this route"
}
```

**Not Found (404)**

```json
{
  "success": false,
  "message": "Resource not found"
}
```

**Validation Error (400)**

```json
{
  "success": false,
  "message": "Please provide all required fields"
}
```

**Server Error (500)**

```json
{
  "success": false,
  "message": "Internal server error",
  "error": "Detailed error message (in development only)"
}
```

---

## Rate Limiting

- **General limit**: 100 requests per 15 minutes per IP
- **Auth limit**: 5 failed attempts per 15 minutes (account lockout)
- **AI queries**: 100 queries per day per student

---

## Pagination

All list endpoints support pagination:

- Default page size: 10
- Max page size: 100

Example: `/api/v1/attendance/history?page=2&limit=20`

---

## Status Codes

- `200`: Success
- `201`: Created
- `400`: Bad Request
- `401`: Unauthorized
- `403`: Forbidden
- `404`: Not Found
- `429`: Too Many Requests
- `500`: Server Error

---

**Last Updated**: April 2026  
**API Version**: v1.0
