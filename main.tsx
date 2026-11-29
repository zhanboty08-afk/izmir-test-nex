import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import './index.css';
import { ThemeProvider } from './hooks/useTheme';
import { LanguageProvider } from './i18n/translations';
import { ToastProvider } from './components/Toast';
import { MenuDataProvider } from './context/MenuDataContext';
import { NotepadProvider } from './context/NotepadContext';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <LanguageProvider>
          <ToastProvider>
            <MenuDataProvider>
              <NotepadProvider>
                <App />
              </NotepadProvider>
            </MenuDataProvider>
          </ToastProvider>
        </LanguageProvider>
      </ThemeProvider>
    </MotionConfig>
  </StrictMode>,
);
