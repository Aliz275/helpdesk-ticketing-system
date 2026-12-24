namespace Helpdesk.Models;

// The shape the ticket list returns. Added in lesson 2.3 so the list can carry
// the customer name without shipping the whole Customer record.
public class TicketListItem
{
    public int Id { get; set; }
    public string Subject { get; set; } = "";
    public string Status { get; set; } = "";
    public bool IsUrgent { get; set; }
    public string CustomerName { get; set; } = "";
    public DateTime CreatedAt { get; set; }
}
