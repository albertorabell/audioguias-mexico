import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { applyTextScale } from './utils/textSize';
import App from './App.tsx';
import { ThemeProvider } from './utils/ThemeContext';
import { LanguageProvider } from './utils/LanguageContext';
import './index.css';
import { activarAntiCopia } from './utils/antiCopia';
import { direccionSinWww } from './utils/dominio';

// www.xolotli.com pasa a xolotli.com con la misma ruta (respaldo de la regla de Cloudflare)
const sinWww = direccionSinWww(window.location.href);
if (sinWww) window.location.replace(sinWww);

activarAntiCopia();

applyTextScale();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </ThemeProvider>
  </StrictMode>,
);
