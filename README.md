# DineFlow – Smart Restaurant Management Suite

A full-stack MERN real-time restaurant management, online ordering, table reservation, QR menu, kitchen order ticket (KOT), delivery tracking, and admin analytics suite.

## Tech Stack

- **Frontend:** React.js, Vite, Tailwind CSS, React Router DOM, Axios, Framer Motion, React Context API, i18next / react-i18next, Socket.IO Client
- **Backend:** Node.js, Express.js, REST APIs, JWT, bcryptjs, Socket.IO, Helmet, Rate Limiting, express-validator
- **Database:** MongoDB Atlas & Mongoose
- **Integrations:** Razorpay, QR Code generation, Cloudinary, Nodemailer

## Project Structure

```text
DineFlow/
  frontend/
    public/
      images/
      videos/
      icons/
    src/
      components/
      pages/
        customer/
        waiter/
        kitchen/
        delivery/
        admin/
      services/
      context/
      hooks/
      locales/
        en/ te/ hi/ ta/ kn/ ml/
      assets/
      App.jsx
      main.jsx
  backend/
    config/
    models/
    controllers/
    routes/
    middleware/
    sockets/
    services/
    utils/
    server.js
  README.md
  .gitignore
```

## Getting Started (Phase 1)

### 1. Backend Setup

```bash
cd backend
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
# Update MONGODB_URI and secrets in backend/.env
npm install
npm run dev
```

Health check endpoint: `http://localhost:5000/api/health`

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
npm install
npm run dev
```

Frontend dev server: `http://localhost:5173`

## Development Phases

- [x] Phase 1: Project setup, structure, dependencies, and MongoDB configuration
- [x] Phase 2: Homepage, restaurant video, real food images, navigation, and responsive UI
- [x] Phase 3: Food categories, menu, search, and shopping cart
- [x] Phase 4: Registration, login, authentication, and roles
- [x] Phase 5: Backend APIs and MongoDB integration
- [ ] Phase 6: Ordering, waiter dashboard, kitchen dashboard, and KOT
- [ ] Phase 7: Reservations and QR code menu
- [ ] Phase 8: Razorpay payments and invoices
- [ ] Phase 9: Home delivery and delivery staff dashboard
- [ ] Phase 10: Real-time order tracking and notifications
- [ ] Phase 11: Chatbot and six-language translation
- [ ] Phase 12: Customer feedback and inventory
- [ ] Phase 13: Complete admin dashboard and reports
- [ ] Phase 14: Testing, GitHub, and public deployment
