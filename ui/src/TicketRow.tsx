import { Ticket } from './types';

interface Props {
  ticket: Ticket;
  onClose: (id: number) => void;
}

export function TicketRow({ ticket, onClose }: Props) {
  return (
    <tr>
      <td>{ticket.id}</td>
      <td>{ticket.subject}</td>
      <td>{ticket.status}</td>
      <td>{ticket.isUrgent ? 'urgent' : ''}</td>
      <td>
        {ticket.status === 'open' && (
          <button onClick={() => onClose(ticket.id)}>Close</button>
        )}
      </td>
    </tr>
  );
}
