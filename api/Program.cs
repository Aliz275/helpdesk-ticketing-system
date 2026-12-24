using Helpdesk.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddSingleton<TicketService>();

// Lesson 6.4. The framework owns the HttpClient; TriageClient just uses it.
builder.Services.AddHttpClient<TriageClient>();

// Lesson 6.4. The interface is served from its own port, 5173, so the browser
// treats it as a different site and blocks its calls to this API unless the API
// says that site is allowed. That permission is called CORS. UI_ORIGIN sets the
// allowed address, or several separated by commas. Unset means the local Vite
// address.
var uiOrigins = (Environment.GetEnvironmentVariable("UI_ORIGIN") ?? "http://localhost:5173")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
builder.Services.AddCors(options =>
    options.AddPolicy("ui", policy => policy.WithOrigins(uiOrigins).AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

app.UseCors("ui");
app.MapControllers();
app.Run();
