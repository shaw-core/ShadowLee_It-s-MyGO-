import React from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { Memory } from '../components/Interlude';
createRoot(document.getElementById('root')!).render(<Memory index={0} onExit={() => console.log('exit')} />);
