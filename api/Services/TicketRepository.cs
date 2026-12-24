using Helpdesk.Models;

namespace Helpdesk.Services;

// Stands in for the database from week 3. Every method here is ONE round trip.
// Treat a call to this class the way you would treat a query.
public class TicketRepository
{
    private readonly List<Ticket> _tickets = SeedData.Tickets();
    private readonly List<Customer> _customers = SeedData.Customers();

    public List<Ticket> All() => _tickets;

    public Customer? GetCustomer(int id) =>
        _customers.FirstOrDefault(c => c.Id == id);

    // Lesson 3.2. One round trip for the whole page, instead of one per row.
    public List<Customer> GetCustomers(List<int> ids) =>
        _customers.Where(c => ids.Contains(c.Id)).ToList();
}
