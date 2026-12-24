import React from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import UauaWakeupCutscene from '../components/UauaWakeupCutscene';
createRoot(document.getElementById('root')!).render(<UauaWakeupCutscene allowSkip={false} onEnd={() => ((window as any).__end = 1)} />);
