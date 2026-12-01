import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/main.css';
import App from './App';
import { NotFound } from './NotFound';

const rawPath = (() => {
  try {
    return decodeURIComponent(window.location.pathname);
  } catch {
    return window.location.pathname;
  }
})();
const path = (rawPath.replace(/\/+$/, '') || '/').toLowerCase();
const known = ['/', '/index.html', '/carne-seca', '/collection', '/kool-aid', '/shop', '/showcase'].includes(path);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {known ? <App /> : <NotFound name='Antojos Locos' source='antojoslocos.levelup-ecosystem.com' bg='#f1ede8' fg='#1d1a17' accent='#c8102e' />}
  </StrictMode>
);
