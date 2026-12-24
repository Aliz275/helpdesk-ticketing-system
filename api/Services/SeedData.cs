using Helpdesk.Models;

namespace Helpdesk.Services;

// A tiny in-memory store so the project runs without a database.
// Week 3 replaces this with real SQL.
public static class SeedData
{
    public static List<Customer> Customers() => new()
    {
        // PasswordHash is AuthService.HashPassword("priya-pass").
        new Customer { Id = 1, Name = "Priya Raman", Email = "priya@example.com", Role = "customer",
                       PasswordHash = "4B5DC658412119B97F8D32FE670A0086060CF66E08F7CF0929AF91A263D9A62F" },
        // PasswordHash is AuthService.HashPassword("tom-pass").
        new Customer { Id = 2, Name = "Tom Okafor",  Email = "tom@example.com", Role = "admin",
                       PasswordHash = "FF67F63667DF8B0AD65C2677E4862603E0AAF221D0DEEB03B95BB574FE905C56" },
    };

    public static List<Ticket> Tickets() => new()
    {
        new Ticket { Id = 1, CustomerId = 1, Subject = "Cannot log in",
                     Body = "Password reset email never arrives.",
                     Status = "open", IsUrgent = true,
                     CreatedAt = new DateTime(2026, 8, 10, 9, 15, 0) },

        new Ticket { Id = 2, CustomerId = 1, Subject = "Invoice is wrong",
                     Body = "Charged twice for August.",
                     Status = "open", IsUrgent = false,
                     CreatedAt = new DateTime(2026, 8, 11, 14, 2, 0) },

        new Ticket { Id = 3, CustomerId = 1, Subject = "Export is slow",
                     Body = "CSV export takes over a minute.",
                     Status = "open", IsUrgent = false,
                     CreatedAt = new DateTime(2026, 8, 12, 8, 40, 0) },

        new Ticket { Id = 4, CustomerId = 2, Subject = "Feature request",
                     Body = "Please add dark mode.",
                     Status = "closed", IsUrgent = false,
                     CreatedAt = new DateTime(2026, 8, 3, 11, 0, 0),
                     ClosedAt  = new DateTime(2026, 8, 4, 16, 30, 0) },
    };
}
