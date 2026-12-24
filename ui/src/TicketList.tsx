import { useEffect, useState } from 'react';
import { API_BASE_URL } from './config';
import { Ticket, TicketStatus } from './types';
import { TicketRow } from './TicketRow';

type Filter = 'all' | TicketStatus;

// Lesson 3.3, with one change for 6.4: every request starts from API_BASE_URL,
// because the page and the API now run on different ports.
export function TicketList() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');

  async function load(current: Filter) {
    setLoading(true);
    setError(null);
    try {
      // The server does the filtering. Nothing is filtered in the browser.
      const query = current === 'all' ? '' : `?status=${encodeURIComponent(current)}`;
      const res = await fetch(`${API_BASE_URL}/api/tickets/list${query}`);
      if (!res.ok) throw new Error(`Could not load tickets (HTTP ${res.status})`);
      setTickets(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load tickets');
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(filter);
  }, [filter]);

  async function closeTicket(id: number) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/tickets/${id}/close`, { method: 'POST' });
      if (!res.ok) throw new Error(`Could not close ticket ${id} (HTTP ${res.status})`);
      await load(filter);
    } catch (e) {
      setError(e instanceof Error ? e.message : `Could not close ticket ${id}`);
    }
  }

  const filterControl = (
    <label>
      Status{' '}
      <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
        <option value="all">All</option>
        <option value="open">Open</option>
        <option value="closed">Closed</option>
      </select>
    </label>
  );

  if (loading) {
    return <div>{filterControl}<p role="status">Loading tickets...</p></div>;
  }

  if (error) {
    return (
      <div>
        {filterControl}
        <p role="alert">{error}</p>
        <button onClick={() => load(filter)}>Try again</button>
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <div>
        {filterControl}
        <p>{filter === 'all' ? 'No tickets yet.' : `No ${filter} tickets.`}</p>
      </div>
    );
  }

  return (
    <div>
      {filterControl}
      <table>
        <thead>
          <tr><th>#</th><th>Subject</th><th>Status</th><th>Urgent</th><th></th></tr>
        </thead>
        <tbody>
          {tickets.map((t) => (
            <TicketRow key={t.id} ticket={t} onClose={closeTicket} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
