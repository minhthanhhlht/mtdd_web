import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { InternationalizationProvider } from '@astryxdesign/core/i18n';
import viVN from '@astryxdesign/core/locales/vi-VN.generated.js';
import App from './App';
import AuthGate from './components/AuthGate';
import { DialogProvider } from './components/DialogContext';
import { ThemeModeProvider } from './components/ThemeModeContext';
import { ToastProvider } from './components/Toast';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeModeProvider>
      <InternationalizationProvider locale="vi-VN" messages={{ 'vi-VN': viVN }}>
        <ToastProvider>
          <DialogProvider>
            <AuthGate>
              <App />
            </AuthGate>
          </DialogProvider>
        </ToastProvider>
      </InternationalizationProvider>
    </ThemeModeProvider>
  </StrictMode>,
);
