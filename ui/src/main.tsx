import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { TicketList } from './TicketList';

// The whole interface is the ticket list from lesson 3.3.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <h1>Helpdesk</h1>
    <TicketList />
  </StrictMode>,
);
