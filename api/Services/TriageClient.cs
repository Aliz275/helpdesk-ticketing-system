using System.Net.Http;
using System.Text;
using System.Text.Json;

namespace Helpdesk.Services;

public class TriageClient
{
    private readonly HttpClient _http;

    private readonly string _url = GetTriageUrl();

    private static string GetTriageUrl()
    {
        var url = Environment.GetEnvironmentVariable("TRIAGE_URL");
        if (!string.IsNullOrWhiteSpace(url))
        {
            var endpoint = new UriBuilder(url);
            var path = endpoint.Path.TrimEnd('/');
            if (!path.EndsWith("/triage", StringComparison.OrdinalIgnoreCase))
            {
                endpoint.Path = $"{path}/triage";
            }

            return endpoint.Uri.AbsoluteUri;
        }

        return "http://localhost:5179/triage";
    }

    public TriageClient(HttpClient http)
    {
        _http = http;

        // Stop waiting if the AI service takes too long.
        _http.Timeout = TimeSpan.FromSeconds(5);
    }

    // Returns the suggested urgency, or null if the AI service fails.
    public async Task<string?> SuggestUrgencyAsync(string subject, string body)
    {
        try
        {
            // Convert the subject and body into JSON.
            var json = JsonSerializer.Serialize(new { subject, body });

            var content = new StringContent(
                json,
                Encoding.UTF8,
                "application/json"
            );

            // Send the POST request to the AI service.
            var response = await _http.PostAsync(_url, content);

            // If the AI service returns an error, use the fallback.
            if (!response.IsSuccessStatusCode)
            {
                return null;
            }

            // Read the response JSON.
            var responseBody = await response.Content.ReadAsStringAsync();

            var document = JsonDocument.Parse(responseBody);

            // Extract the urgency field.
            if (!document.RootElement.TryGetProperty("urgency", out var urgency))
            {
                return null;
            }

            if (urgency.ValueKind != JsonValueKind.String)
            {
                return null;
            }

            var value = urgency.GetString();

            // Only accept valid urgency values.
            if (value is "low" or "medium" or "high")
            {
                return value;
            }

            return null;
        }
        catch (Exception ex)
        {
            // AI failure must never prevent ticket creation.
            Console.WriteLine($"Triage request failed: {ex.Message}");
            return null;
        }
    }
}
