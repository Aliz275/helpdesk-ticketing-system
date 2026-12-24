using Helpdesk.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddSingleton<TicketService>();

// Lesson 6.4. The framework owns the HttpClient; TriageClient just uses it.
builder.Services.AddHttpClient<TriageClient>();

// The interface is served from its own origin, so the browser blocks its calls
// to this API unless the API allows that origin through CORS. UI_ORIGIN sets the
// allowed address, or several separated by commas. Unset means local Vite.
var uiOrigins = (Environment.GetEnvironmentVariable("UI_ORIGIN") ?? "http://localhost:5173")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
builder.Services.AddCors(options =>
    options.AddPolicy("ui", policy => policy.WithOrigins(uiOrigins).AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

app.UseCors("ui");
app.MapControllers();
app.Run();
