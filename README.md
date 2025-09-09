# HidayahQuotes Backend API

A Node.js Express backend API for the Islamic Quotes application with Firebase authentication and MongoDB database.

## 🚀 Features

- **Authentication**: Firebase Admin SDK for secure user authentication
- **Database**: MongoDB with Mongoose for data persistence
- **CORS**: Cross-origin resource sharing enabled
- **Quote Management**: Full CRUD operations for Islamic quotes
- **User Management**: User registration and profile management
- **Admin Panel**: Quote moderation and approval system
- **Role-based Access**: User and admin role management

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- [Node.js](https://nodejs.org/) (v14 or higher)
- [npm](https://www.npmjs.com/) (comes with Node.js)
- [MongoDB Atlas](https://www.mongodb.com/atlas) account (or local MongoDB)
- [Firebase](https://firebase.google.com/) project with Admin SDK

## 🛠️ Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd HidayahQuotes-Backend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Configuration

Create a `.env` file in the root directory with the following variables:

```env
# MongoDB Configuration
DB_USER=your_mongodb_username
DB_PASS=your_mongodb_password

# Firebase Admin SDK (Base64 encoded service account JSON)
FB_SERVICE=your_base64_encoded_firebase_service_account

# Server Configuration (optional)
PORT=5000
```

#### Setting up Environment Variables:

**MongoDB Setup:**

1. Create a MongoDB Atlas account at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create a new cluster
3. Create a database user with read/write permissions
4. Get your connection string and extract username/password
5. Add your IP address to the whitelist

**Firebase Setup:**

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or use existing one
3. Go to Project Settings → Service Accounts
4. Generate a new private key (downloads a JSON file)
5. Convert the JSON file to Base64:

   ```bash
   # On Linux/Mac
   base64 -i path/to/your/firebase-service-account.json

   # On Windows (PowerShell)
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("path\to\your\firebase-service-account.json"))
   ```

6. Copy the Base64 string to `FB_SERVICE` in your `.env` file

### 4. Database Setup

The application will automatically:

- Connect to MongoDB Atlas
- Create the `HidayahQuotes` database
- Initialize `users` and `Quotes` collections

### 5. Start the Server

```bash
# Development mode
npm start

# Or directly with node
node index.js
```

The server will start on `http://localhost:5000` (or your specified PORT).

## 📚 API Documentation

### Base URL

```
http://localhost:5000
```

### Authentication

Most endpoints require Firebase authentication. Include the Firebase ID token in the Authorization header:

```
Authorization: Bearer <firebase_id_token>
```

### Endpoints

#### Health & Status

- `GET /` - API status check
- `GET /health` - Detailed health check with Firebase and MongoDB status

#### User Management

- `POST /users` - Create or update user profile
- `GET /users/:uid` - Get user profile (authenticated)

#### Quote Management

- `GET /quotes` - Get approved quotes (public)
  - Query params: `limit`, `page`
- `POST /quotes` - Submit new quote (authenticated)
- `GET /quotes/user/:uid` - Get user's quotes (authenticated)
- `PUT /quotes/:id` - Update quote (owner or admin only)
- `DELETE /quotes/:id` - Delete quote (authenticated)

#### Admin Routes

- `GET /quotes/pending` - Get pending quotes for review (admin)
- `PATCH /quotes/:id/approve` - Approve quote (admin)

### Response Format

**Success Response:**

```json
{
  "acknowledged": true,
  "message": "Operation successful",
  "data": { ... }
}
```

**Error Response:**

```json
{
  "error": "Error message description"
}
```

## 🔐 Security Features

- **Firebase Authentication**: Secure token-based authentication
- **Role-based Access Control**: User and admin roles
- **Input Validation**: Server-side validation for all inputs
- **CORS Protection**: Configured for frontend domain
- **Quote Ownership**: Users can only edit their own quotes
- **Admin Privileges**: Admins can moderate any quote

## 🏗️ Project Structure

```
HidayahQuotes-Backend/
├── index.js              # Main server file
├── package.json          # Dependencies and scripts
├── .env                  # Environment variables (not in repo)
├── .gitignore           # Git ignore rules
├── vercel.json          # Vercel deployment config
└── README.md            # This file
```

## 🚀 Deployment

### Vercel Deployment

1. Install Vercel CLI:

   ```bash
   npm i -g vercel
   ```

2. Login to Vercel:

   ```bash
   vercel login
   ```

3. Deploy:

   ```bash
   vercel
   ```

4. Set environment variables in Vercel dashboard:
   - Go to your project settings
   - Add `DB_USER`, `DB_PASS`, and `FB_SERVICE` variables

### Other Deployment Options

- **Heroku**: Add environment variables in Heroku dashboard
- **Railway**: Configure environment variables in Railway dashboard
- **DigitalOcean App Platform**: Set environment variables in app settings

## 🧪 Testing

### Manual Testing

1. Start the server:

   ```bash
   npm start
   ```

2. Test health endpoint:

   ```bash
   curl http://localhost:5000/health
   ```

3. Test with frontend application or API testing tools like Postman

### API Testing with curl

```bash
# Health check
curl http://localhost:5000/health

# Get public quotes
curl http://localhost:5000/quotes

# Create user (requires Firebase token)
curl -X POST http://localhost:5000/users \
  -H "Authorization: Bearer YOUR_FIREBASE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com"}'
```

## 🐛 Troubleshooting

### Common Issues

1. **Firebase Authentication Error**

   - Verify `FB_SERVICE` is correctly base64 encoded
   - Check Firebase project settings
   - Ensure service account has proper permissions

2. **MongoDB Connection Error**

   - Verify `DB_USER` and `DB_PASS` are correct
   - Check MongoDB Atlas IP whitelist
   - Ensure cluster is running

3. **CORS Issues**

   - Check frontend URL is allowed
   - Verify CORS configuration in `index.js`

4. **Port Already in Use**
   - Change `PORT` in `.env` file
   - Kill existing process: `lsof -ti:5000 | xargs kill -9`

### Debug Mode

Enable detailed logging by adding console.log statements or use a debugger:

```bash
# Run with Node.js debugger
node --inspect index.js
```

## 📝 Environment Variables Reference

| Variable     | Description                                  | Required | Example                   |
| ------------ | -------------------------------------------- | -------- | ------------------------- |
| `DB_USER`    | MongoDB Atlas username                       | Yes      | `myuser`                  |
| `DB_PASS`    | MongoDB Atlas password                       | Yes      | `mypassword123`           |
| `FB_SERVICE` | Base64 encoded Firebase service account JSON | Yes      | `eyJhbGciOiJSUzI1NiIs...` |
| `PORT`       | Server port number                           | No       | `5000`                    |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -am 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Submit a pull request

## 📄 License

This project is licensed under the ISC License.

## 📞 Support

For support and questions:

- Create an issue in the repository
- Contact the development team
- Check the troubleshooting section above

---

**Happy Coding! 🚀**
