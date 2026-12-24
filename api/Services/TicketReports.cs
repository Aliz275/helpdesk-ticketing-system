using Helpdesk.Models;

namespace Helpdesk.Services;

// Lesson 1.3: the three manual loops are now LINQ. NewestTicket used to throw on
// an empty list because it read tickets[0] before checking there was one.
public static class TicketReports
{
    public static int CountUrgent(List<Ticket> tickets) =>
        tickets.Count(t => t.IsUrgent);

    public static List<string> OpenSubjects(List<Ticket> tickets) =>
        tickets.Where(t => t.Status == "open").Select(t => t.Subject).ToList();

    public static Ticket? NewestTicket(List<Ticket> tickets) =>
        tickets.OrderByDescending(t => t.CreatedAt).FirstOrDefault();
}
