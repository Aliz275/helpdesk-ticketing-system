using Helpdesk.Models;

namespace Helpdesk.Services;

public class TicketService
{
    // Lesson 6.4. One store for everything. The list reads through the
    // repository, so create and close must change the same tickets.
    private readonly TicketRepository _repo = new();
    private List<Ticket> _tickets => _repo.All();

    public List<Ticket> GetAll() => _tickets;

    public Ticket? GetById(int id)
    {
        return _tickets.FirstOrDefault(t => t.Id == id);
    }

    // Lesson 1.2: the loop used to stop one short. Fixed.
    public int GetOpenTicketCount(int customerId)
    {
        return _tickets.Count(t => t.CustomerId == customerId && t.Status == "open");
    }

    public Ticket CreateTicket(int customerId, string subject, string body)
    {
        var ticket = new Ticket
        {
            Id = _tickets.Count + 1,
            CustomerId = customerId,
            Subject = subject,
            Body = body,
            Status = "open",
            CreatedAt = DateTime.UtcNow
        };

        _tickets.Add(ticket);
        return ticket;
    }

    // Find, validate, act, return. A missing ticket throws KeyNotFoundException,
    // which the controller turns into a 404.
    public Ticket CloseTicket(int id)
    {
        var ticket = _tickets.FirstOrDefault(t => t.Id == id);

        if (ticket == null)
            throw new KeyNotFoundException($"No ticket with id {id}");

        // BUG-1043, fixed in week 2. The mobile app retries a close when the
        // network drops, so the same close can arrive twice. A repeat close is
        // a no-op that keeps the original ClosedAt. It is not an error.
        if (ticket.Status == "closed")
            return ticket;

        ticket.Status = "closed";
        ticket.ClosedAt = DateTime.UtcNow;
        return ticket;
    }

    // ── Lesson 2.3, built with an agent ──────────────────────────────────────
    // Three features, specified separately so each could be reviewed on its own.

    public Ticket? Assign(int id, string agent)
    {
        var ticket = GetById(id);
        if (ticket == null) return null;
        if (ticket.Status == "closed") return null;

        ticket.AssignedTo = agent;
        return ticket;
    }

    public Ticket? Reopen(int id)
    {
        var ticket = GetById(id);
        if (ticket == null) return null;
        if (ticket.Status != "closed") return null;

        ticket.Status = "open";
        ticket.ClosedAt = null;
        return ticket;
    }

    // Lesson 3.2. Four fixes, in the order they cost the most:
    //  1. filter BEFORE building the list, not after. Was: build 100,000 rows,
    //     then throw away 99,900.
    //  2. one lookup for every customer needed, not one per ticket. Was: one
    //     round trip per row, so a 100,000 row page meant 100,000 queries.
    //  3. a hard ceiling on size. Was: ?size=1000000 and the process dies.
    //  4. order before paging. Was: page 2 could repeat rows from page 1.
    //
    //  CREATE INDEX ix_tickets_status_created ON Tickets (Status, CreatedAt DESC);
    public List<TicketListItem> List(string? status, bool? urgent, int page, int size)
    {
        var capped = Math.Clamp(size, 1, 100);

        var query = _repo.All().AsEnumerable();
        if (status != null) query = query.Where(t => t.Status == status);
        if (urgent != null) query = query.Where(t => t.IsUrgent == urgent);

        var pageOfTickets = query
            .OrderByDescending(t => t.CreatedAt)
            .ThenBy(t => t.Id)
            .Skip((page - 1) * capped)
            .Take(capped)
            .ToList();

        var names = _repo
            .GetCustomers(pageOfTickets.Select(t => t.CustomerId).Distinct().ToList())
            .ToDictionary(c => c.Id, c => c.Name);

        return pageOfTickets.Select(t => new TicketListItem
        {
            Id = t.Id,
            Subject = t.Subject,
            Status = t.Status,
            IsUrgent = t.IsUrgent,
            CustomerName = names.TryGetValue(t.CustomerId, out var n) ? n : "unknown",
            CreatedAt = t.CreatedAt
        }).ToList();
    }
}
