import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from '@/app/App';
import { initI18n, isLanguage } from '@/i18n/config';
import { usePreferencesStore } from '@/stores/preferencesStore';
import '@/styles/tokens.css';
import '@/styles/global.css';
import '@/styles/components.css';

const stored = usePreferencesStore.getState().language;
initI18n(isLanguage(stored) ? stored : 'en');

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
