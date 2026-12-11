import '@fontsource/mitr/latin-500.css';
import '@fontsource/mitr/latin-600.css';
import '@fontsource/mitr/thai-500.css';
import '@fontsource/mitr/thai-600.css';
import '@fontsource-variable/anuphan';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';

createRoot(document.getElementById('root')!).render(<App />);
