// frontend/src/index.js
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  // <React.StrictMode>  // ← ЗАКОММЕНТИРУЙТЕ ЭТО
    <App />
  // </React.StrictMode> // ← И ЭТО
);