import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataProvider';
import ErrorBoundary from './components/ErrorBoundary';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

// Prevent multiple createRoot calls in development (e.g., due to hot reloading)
declare global {
  var __root__: ReactDOM.Root | undefined;
}

if (!globalThis.__root__) {
  globalThis.__root__ = ReactDOM.createRoot(rootElement);
}

globalThis.__root__.render(
  <React.StrictMode>
    <AuthProvider>
      <DataProvider>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </DataProvider>
    </AuthProvider>
  </React.StrictMode>
);
