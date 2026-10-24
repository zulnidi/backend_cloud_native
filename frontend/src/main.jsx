import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './auth/AuthContext.jsx';
import { createAuthProvider } from './auth/providers.js';
import './styles.css';

const provider = createAuthProvider();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider provider={provider}>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
