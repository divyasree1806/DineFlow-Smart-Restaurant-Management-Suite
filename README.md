# DineFlow – Smart Restaurant Management System

A Full-Stack MERN-Based Restaurant Management Suite

DineFlow is a modern, full-stack restaurant management platform designed to digitize and streamline restaurant operations. It brings customers, waiters, kitchen staff, delivery personnel, and administrators together through a centralized system.

The platform aims to provide a seamless restaurant experience through online food ordering, table reservations, QR-based digital menus, Kitchen Order Tickets (KOT), delivery management, real-time updates, and administrative analytics.

---

## Overview

Traditional restaurant operations often involve manual order processing, communication delays, reservation difficulties, and inefficient coordination between restaurant staff.

DineFlow addresses these challenges by introducing a centralized digital solution that improves operational efficiency, simplifies restaurant workflows, and enhances the overall customer experience.

## Key Features

### Customer Experience
- Interactive and responsive restaurant interface.
- Digital food menu with categories and search.
- Shopping cart and online ordering.
- Table reservation management.
- QR-based digital menu access.
- Order status and delivery tracking.
- Customer feedback and reviews.

### Restaurant Operations
- Dedicated waiter dashboard.
- Kitchen dashboard for managing incoming orders.
- Kitchen Order Ticket (KOT) generation.
- Order preparation and status management.
- Delivery staff dashboard.
- Real-time order updates and notifications.

### Administration
- Centralized admin dashboard.
- Restaurant, menu, and order management.
- Customer and staff management.
- Inventory management.
- Sales reports and analytics.

### Additional Capabilities
- Secure authentication and role-based access.
- Online payments through Razorpay.
- AI-powered chatbot assistance.
- Multilingual interface supporting six languages.
- Responsive design and smooth animations.

*Feature availability depends on the current development phase.*

---

## Technology Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- React Router DOM
- Axios
- Framer Motion
- React Context API
- i18next / react-i18next
- Socket.IO Client

### Backend
- Node.js
- Express.js
- RESTful APIs
- JSON Web Tokens (JWT)
- bcryptjs
- Socket.IO
- Helmet
- Rate Limiting
- express-validator

### Database
- MongoDB Atlas
- Mongoose

### Third-Party Integrations
- Razorpay – Online payment integration
- QR Code Generation – Digital menu access
- Cloudinary – Image and media management
- Nodemailer – Email notifications

---

## System Architecture

DineFlow follows a client-server architecture with separate frontend and backend applications.

```text
                 DINEFLOW
                     |
          +----------+----------+
          |                     |
       FRONTEND               BACKEND
       React.js              Node.js
       Vite                  Express.js
       Tailwind CSS          REST APIs
          |                     |
          |              +------+------+
          |              |             |
          |           MongoDB       Socket.IO
          |            Atlas        Real-time
          |              |          Updates
          +--------------+-------------+
                         |
                 External Integrations
                         |
             +-----------+-----------+
             |           |           |
          Razorpay   Cloudinary   Nodemailer
```

---

## Project Structure

```text
DineFlow/
│
├── frontend/
│   ├── public/
│   │   ├── images/
│   │   ├── videos/
│   │   └── icons/
│   │
│   └── src/
│       ├── components/
│       ├── pages/
│       │   ├── customer/
│       │   ├── waiter/
│       │   ├── kitchen/
│       │   ├── delivery/
│       │   └── admin/
│       │
│       ├── services/
│       ├── context/
│       ├── hooks/
│       ├── locales/
│       │   ├── en/
│       │   ├── te/
│       │   ├── hi/
│       │   ├── ta/
│       │   ├── kn/
│       │   └── ml/
│       │
│       ├── assets/
│       ├── App.jsx
│       └── main.jsx
│
├── backend/
│   ├── config/
│   ├── models/
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   ├── sockets/
│   ├── services/
│   ├── utils/
│   └── server.js
│
├── README.md
└── .gitignore
```

---

## Getting Started

Follow these instructions to set up the project locally.

### Prerequisites

Ensure the following tools are installed:

- Node.js
- npm
- MongoDB Atlas account
- Git
- Visual Studio Code (recommended)

### 1. Clone the Repository

```bash
git clone <repository-url>
cd DineFlow
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create the environment file:

```powershell
Copy-Item .env.example .env
```

Install the dependencies:

```bash
npm install
```

Configure the required environment variables in `backend/.env`, including the MongoDB connection string and application secrets.

Start the backend development server:

```bash
npm run dev
```

Backend health check:

`http://localhost:5000/api/health`

### 3. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Create the environment file:

```powershell
Copy-Item .env.example .env
```

Install dependencies:

```bash
npm install
```

Configure the frontend environment variables as required.

Start the frontend development server:

```bash
npm run dev
```

Frontend development URL:

`http://localhost:5173`

---

## Development Roadmap

The project is being developed in multiple phases to ensure structured implementation and testing.

### Completed Phases

- [x] **Phase 1:** Project setup, folder structure, dependencies, and MongoDB configuration.
- [x] **Phase 2:** Homepage, restaurant video, food images, navigation, and responsive UI.
- [x] **Phase 3:** Food categories, menu, search functionality, and shopping cart.
- [x] **Phase 4:** User registration, login, authentication, and role management.
- [x] **Phase 5:** Backend APIs and MongoDB integration.

### Upcoming Phases

- [ ] **Phase 6:** Ordering, waiter dashboard, kitchen dashboard, and KOT.
- [ ] **Phase 7:** Table reservations and QR code menu.
- [ ] **Phase 8:** Razorpay payment integration and invoice generation.
- [ ] **Phase 9:** Home delivery and delivery staff dashboard.
- [ ] **Phase 10:** Real-time order tracking and notifications.
- [ ] **Phase 11:** Chatbot integration and six-language translation.
- [ ] **Phase 12:** Customer feedback and inventory management.
- [ ] **Phase 13:** Complete admin dashboard and analytical reports.
- [ ] **Phase 14:** Testing, GitHub documentation, and public deployment.

---

## Security Considerations

DineFlow incorporates security mechanisms intended to protect application data and user access.

- JWT-based authentication.
- Password hashing using bcryptjs.
- Role-based access control.
- Request validation using express-validator.
- HTTP security headers using Helmet.
- API rate limiting.
- Environment variables for sensitive configuration.
- Secure handling of payment-related operations.

---

## Future Enhancements

Potential improvements include:

- AI-driven food recommendations.
- Advanced sales forecasting and analytics.
- Smart inventory alerts.
- Enhanced customer engagement.
- Improved real-time kitchen coordination.
- Additional payment and delivery integrations.
- Cloud-based deployment and scalability.

---

## Project Status

DineFlow is being developed as a full-stack academic project. Development is organized into multiple phases, with features being implemented and tested progressively.

---

## Contributing

Contributions and suggestions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Commit and push your changes.
5. Submit a pull request.

Please ensure that changes are tested before submitting them.

---
