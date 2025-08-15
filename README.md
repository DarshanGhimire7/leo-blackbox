# Leo Club Backend

## Local Development Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local installation or MongoDB Atlas account)

### Getting Started

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd leo-club-backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables:**
   - Copy the `.env.example` to `.env` and fill in your MongoDB connection string.
   ```bash
   cp .env.example .env
   ```

4. **Run the application:**
   - For development (with nodemon):
   ```bash
   npm run dev
   ```
   - For production:
   ```bash
   npm start
   ```

5. **Access the application:**
   - Open your browser and go to `http://localhost:5000`

### API Endpoints
- `/api/auth`: Authentication routes
- `/api/members`: Member management routes
- `/api/admin`: Admin routes
- `/api/public`: Public routes
- `/api/test`: Test route to check if the backend is working

### Notes
- Ensure MongoDB is running if using a local instance.
- Adjust CORS settings in `server.js` if needed for local development.

## License
This project is licensed under the ISC License.
