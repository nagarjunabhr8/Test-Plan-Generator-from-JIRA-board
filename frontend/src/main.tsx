import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'

// Global error handler to catch unhandled errors
window.onerror = function(message, source, lineno, colno, error) {
  console.error('Global error:', { message, source, lineno, colno, error });
  const root = document.getElementById('root');
  if (root) {
    root.innerHTML = `
      <div style="padding: 20px; color: red; font-family: sans-serif; max-width: 800px; margin: 0 auto;">
        <h1>Application Error</h1>
        <p><strong>Error:</strong> ${message}</p>
        <p><strong>Source:</strong> ${source}:${lineno}:${colno}</p>
        <pre style="background: #f5f5f5; padding: 10px; overflow-x: auto;">${error?.stack || ''}</pre>
        <button onclick="window.location.reload()" style="padding: 10px 20px; cursor: pointer;">Reload Page</button>
      </div>
    `;
  }
  return true;
};

// Handle unhandled promise rejections
window.onunhandledrejection = function(event) {
  console.error('Unhandled promise rejection:', event.reason);
  const root = document.getElementById('root');
  if (root && !root.querySelector('.app-loaded')) {
    root.innerHTML = `
      <div style="padding: 20px; color: red; font-family: sans-serif; max-width: 800px; margin: 0 auto;">
        <h1>Application Error</h1>
        <p><strong>Unhandled Promise Rejection:</strong></p>
        <pre style="background: #f5f5f5; padding: 10px; overflow-x: auto;">${event.reason?.message || event.reason}</pre>
        <button onclick="window.location.reload()" style="padding: 10px 20px; cursor: pointer;">Reload Page</button>
      </div>
    `;
  }
};

// Debug logging
console.log('Starting Test Plan AI Agent...');
console.log('Root element:', document.getElementById('root'));

try {
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error('Root element not found - DOM not ready');
  }
  
  console.log('Creating React root...');
  const root = ReactDOM.createRoot(rootElement);
  
  console.log('Rendering app...');
  root.render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>,
  );
  console.log('App rendered successfully');
} catch (error) {
  console.error('Failed to render app:', error);
  const root = document.getElementById('root');
  if (root) {
    root.innerHTML = `
      <div style="padding: 20px; color: red; font-family: sans-serif; max-width: 800px; margin: 0 auto;">
        <h1>Failed to load application</h1>
        <p><strong>Error:</strong> ${error instanceof Error ? error.message : String(error)}</p>
        <pre style="background: #f5f5f5; padding: 10px; overflow-x: auto;">${error instanceof Error ? error.stack : ''}</pre>
        <button onclick="window.location.reload()" style="padding: 10px 20px; cursor: pointer;">Reload Page</button>
      </div>
    `;
  }
}
