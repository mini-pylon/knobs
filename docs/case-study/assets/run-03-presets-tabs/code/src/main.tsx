import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Knobs } from './Knobs';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <>
    <App />
    <Knobs />
  </>,
);
