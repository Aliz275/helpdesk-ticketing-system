namespace Helpdesk.Models;

public class Customer
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";

    // Added with login. The hash is whatever AuthService.HashPassword produces.
    public string PasswordHash { get; set; } = "";

    // "customer" or "admin". Stored with the account, not sent by the client.
    public string Role { get; set; } = "customer";
}
