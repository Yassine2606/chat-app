# Chat Backend API

Production-ready chat API built with Node.js, Express, TypeScript, and PostgreSQL.

## Quick Start

### Local Development

```bash
# Install dependencies
npm install

# Setup environment
cp .env.example .env

# Run with Docker Compose
docker-compose up

# Server runs on http://localhost:5000
# API endpoints at http://localhost:5000/api
```

### Without Docker

```bash
# Install dependencies
npm install

# Create PostgreSQL database manually
# Update POSTGRES_URI in .env

# Run development server
npm run dev
```

## Build for Production

```bash
npm run build
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get current user (requires token)

### Conversations
- `POST /api/conversations` - Create or get one-to-one conversation
- `GET /api/conversations` - List user's conversations
- `GET /api/conversations/:id` - Get conversation details
- `DELETE /api/conversations/:id` - Delete conversation

### Messages
- `POST /api/messages` - Create message
- `GET /api/messages/:conversation_id` - Get conversation messages (paginated)
- `PATCH /api/messages/:message_id` - Update message
- `DELETE /api/messages/:message_id` - Delete message

## Authentication

All protected routes require a Bearer token in Authorization header:

```
Authorization: Bearer <jwt_token>
```

## Database Schema

- **users** - User accounts with JWT-compatible fields
- **conversations** - One-to-one conversations
- **messages** - Chat messages with optional replies
- **message_attachments** - Media metadata for messages

## Stack

- **Runtime**: Node.js (LTS)
- **Framework**: Express
- **Language**: TypeScript (strict)
- **Database**: PostgreSQL + Sequelize ORM
- **Auth**: JWT + bcrypt
- **Containerization**: Docker

## Project Structure

```
├── Configs/              # Configuration files
├── Models/               # Sequelize models
├── Controllers/          # Route handlers
├── services/             # Business logic
├── routes/               # API routes
├── Middlewares/          # Express middleware
├── utils/                # Utility functions
└── index.ts              # Entry point
```

## Development

### Add New Feature

1. Create model in `Models/PostgreSQL/`
2. Add relationship in `Models/PostgreSQL/index.ts`
3. Create service in `services/`
4. Create controller in `Controllers/`
5. Create routes in `routes/`
6. Register routes in `routes/index.ts`

Server restarts → table auto-creates (no migrations needed).

## Environment Variables

```env
PORT=5000
NODE_ENV=development
POSTGRES_URI=postgresql://user:password@localhost:5432/chat_db
JWT_SECRET=your-super-secret-key
```

## License

MIT
