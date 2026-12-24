namespace Helpdesk.Models;

public class Ticket
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public string Subject { get; set; } = "";
    public string Body { get; set; } = "";
    public string Status { get; set; } = "open";
    public bool IsUrgent { get; set; }
    public DateTime CreatedAt { get; set; }

    // Nullable on purpose: an open ticket has not been closed, so it has no
    // closing time yet.
    public DateTime? ClosedAt { get; set; }

    // Nullable on purpose: a ticket nobody has picked up yet has no agent. That
    // is a real state, not a missing value.
    public string? AssignedTo { get; set; }

    // Lesson 6.4. What the AI service suggested, or null when it could not say.
    // A suggestion, not a decision: a human can still change it.
    public string? SuggestedUrgency { get; set; }
}
