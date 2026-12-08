import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import KasirPage from './features/kasir/KasirPage.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <KasirPage />
  </StrictMode>,
);
