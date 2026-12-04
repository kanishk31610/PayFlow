# PayFlow – Digital Wallet Application

PayFlow is a full-stack digital wallet application that allows users to manage their wallet balance, deposit money, transfer funds between users, and track their financial activity through an interactive dashboard.

## Features

- User registration and login
- JWT-based authentication
- Google authentication
- Wallet balance management
- Simulated money deposits
- User-to-user money transfers
- Transaction history
- Transaction details
- Pay Again functionality
- Transaction notifications
- Income vs Expenses dashboard
- User profile and logout

## Technology Stack

**Frontend**

- React
- Vite
- Tailwind CSS
- Recharts
- Lucide React

**Backend**

- Node.js
- Express.js
- JWT
- bcrypt

**Database**

- MySQL
- Prisma ORM

## Project Structure

```text
PayFlow/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── controllers/
│   │   ├── database/
│   │   ├── middleware/
│   │   └── routes/
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── services/
│   │   └── App.jsx
│   └── package.json
│
├── .gitignore
└── README.md
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/kanishk31610/PayFlow.git
cd PayFlow
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure backend environment variables

Create a `.env` file in the backend folder and configure the required database URL, JWT secret, port and other settings.

Never commit your `.env` file.

### 4. Set up Prisma

Generate the Prisma Client and apply the migrations using the commands appropriate for this project's Prisma configuration.

### 5. Start the backend

```bash
npm run dev
```

### 6. Install frontend dependencies

Open another terminal:

```bash
cd frontend
npm install
```

### 7. Start the frontend

```bash
npm run dev
```

## Important Note

PayFlow is an educational digital wallet simulation. Deposits and transfers update simulated wallet balances and do not process real bank payments.

## Repository

GitHub: https://github.com/kanishk31610/PayFlow
