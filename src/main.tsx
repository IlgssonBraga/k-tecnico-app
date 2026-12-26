import { createRoot } from 'react-dom/client';
import '@fontsource-variable/archivo/wdth.css';
import './ui/estilo.css';
import './ui/largo.css';
import { App } from './ui/App';
import { ligarSons } from './audio/sons';
ligarSons();
createRoot(document.getElementById('root')!).render(<App />);
