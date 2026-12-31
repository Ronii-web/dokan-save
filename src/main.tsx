import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { WarehouseProvider } from './store/WarehouseContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <WarehouseProvider>
      <App />
    </WarehouseProvider>
  </React.StrictMode>,
);
