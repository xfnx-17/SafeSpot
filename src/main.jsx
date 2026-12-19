import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'leaflet/dist/leaflet.css';
import './styles/app.css';
import './styles/symbols.css';
import { ThemeProvider } from './components/ThemeContext';
import NetworkStatus from './components/NetworkStatus';
import App from './App';
import './styles/dark-mode.css';
import { registerServiceWorker } from './utils/registerSW';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <App />
      <NetworkStatus />
    </ThemeProvider>
  </StrictMode>
);

registerServiceWorker();