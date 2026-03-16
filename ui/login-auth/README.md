# Login Authentication Application

This is a React application for user authentication, featuring a login form and protected routes. The application is structured to provide a clear separation of concerns, making it easy to manage authentication state and user interactions.

## Project Structure

```
login-auth
├── src
│   ├── App.tsx                # Main application component with routing
│   ├── index.tsx              # Entry point of the application
│   ├── components              # Contains reusable components
│   │   ├── LoginForm.tsx      # Component for user login
│   │   └── ProtectedRoute.tsx  # Component for protecting routes
│   ├── contexts                # Context API for managing authentication state
│   │   └── AuthContext.tsx     # Auth context and provider
│   ├── hooks                   # Custom hooks
│   │   └── useAuth.ts         # Hook for accessing authentication state
│   ├── services                # API service functions
│   │   └── authService.ts      # Functions for authentication-related API calls
│   ├── types                   # TypeScript types and interfaces
│   │   └── auth.ts            # Types related to authentication
│   └── styles                  # CSS styles for the application
│       └── App.css            # Styles for the login form and components
├── public
│   └── index.html             # Main HTML file for the application
├── package.json               # npm configuration file
├── tsconfig.json              # TypeScript configuration file
└── README.md                  # Project documentation
```

## Setup Instructions

1. **Clone the repository**:
   ```
   git clone <repository-url>
   cd login-auth
   ```

2. **Install dependencies**:
   ```
   npm install
   ```

3. **Run the application**:
   ```
   npm start
   ```

4. **Access the application**:
   Open your browser and navigate to `http://localhost:3000`.

## Usage Guidelines

- The application provides a login form for users to enter their credentials.
- Upon successful login, users will be redirected to protected routes.
- If a user tries to access a protected route without being authenticated, they will be redirected to the login page.

## Contributing

Feel free to submit issues or pull requests for any improvements or bug fixes.