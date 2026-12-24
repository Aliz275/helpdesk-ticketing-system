using Helpdesk.Models;
using Helpdesk.Services;
using Microsoft.AspNetCore.Mvc;

namespace Helpdesk.Controllers;

[ApiController]
[Route("api/tickets")]
public class TicketsController : ControllerBase
{
    private readonly TicketService _service;
    private readonly TriageClient _triage;

    public TicketsController(TicketService service, TriageClient triage)
    {
        _service = service;
        _triage = triage;
    }

    [HttpGet]
    public IActionResult GetAll()
    {
        return Ok(_service.GetAll());
    }

    [HttpGet("{id}")]
    public IActionResult GetById(int id)
    {
        var ticket = _service.GetById(id);
        if (ticket == null) return NotFound();
        return Ok(ticket);
    }

    [HttpGet("customer/{customerId}/open-count")]
    public IActionResult GetOpenCount(int customerId)
    {
        return Ok(new { count = _service.GetOpenTicketCount(customerId) });
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateTicketRequest request)
    {
        var ticket = _service.CreateTicket(request.CustomerId, request.Subject, request.Body);

        // Lesson 6.4. The suggestion is optional. When TriageClient returns null
        // the ticket is still created and a human decides the urgency.
        ticket.SuggestedUrgency = await _triage.SuggestUrgencyAsync(ticket.Subject, ticket.Body);

        return Ok(ticket);
    }

    // Lesson 1.4. The rules about closing live in the service, not here. The
    // controller only turns the answer into a response: a missing ticket
    // (KeyNotFoundException) becomes 404 Not Found.
    [HttpPost("{id}/close")]
    public IActionResult Close(int id)
    {
        try
        {
            return Ok(_service.CloseTicket(id));
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
    }

    // Lesson 2.3. Three endpoints, each specified and reviewed separately.
    [HttpGet("list")]
    public IActionResult List([FromQuery] string? status, [FromQuery] bool? urgent,
                              [FromQuery] int page = 1, [FromQuery] int size = 20)
    {
        return Ok(_service.List(status, urgent, page, size));
    }

    [HttpPost("{id}/assign")]
    public IActionResult Assign(int id, [FromBody] AssignRequest request)
    {
        var ticket = _service.Assign(id, request.Agent);
        if (ticket == null) return BadRequest(new { error = "not found, or already closed" });
        return Ok(ticket);
    }

    [HttpPost("{id}/reopen")]
    public IActionResult Reopen(int id)
    {
        var ticket = _service.Reopen(id);
        if (ticket == null) return BadRequest(new { error = "not found, or not closed" });
        return Ok(ticket);
    }
}

public class AssignRequest
{
    public string Agent { get; set; } = "";
}

public class CreateTicketRequest
{
    public int CustomerId { get; set; }
    public string Subject { get; set; } = "";
    public string Body { get; set; } = "";
}
