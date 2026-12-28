import './styles/index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import AuthGate from './components/AuthGate';
import { DialogProvider } from './components/DialogContext';
import { ToastProvider } from './components/ui';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <DialogProvider>
        <AuthGate>
          <App />
        </AuthGate>
      </DialogProvider>
    </ToastProvider>
  </StrictMode>,
);
