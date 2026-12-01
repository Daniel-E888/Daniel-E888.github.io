using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;

namespace backend.Tests;

public static class TestAuthHelper
{
    /// <summary>
    /// Registers a user (always gets Gast), optionally promotes them directly through
    /// Identity's RoleManager/UserManager (the in-test equivalent of the local AssignRole.sql
    /// procedure, since that script targets the real SQL Server database, not the isolated
    /// test database), logs in, and attaches the resulting auth cookie to the client.
    /// </summary>
    public static async Task<string> RegisterLoginAndAuthenticateAsync(
        HttpClient client,
        CustomWebApplicationFactory factory,
        string email,
        string password,
        string? role = null)
    {
        await client.PostAsJsonAsync("/api/auth/register", new { email, password });

        if (role != null)
        {
            using var scope = factory.Services.CreateScope();
            var userManager = scope.ServiceProvider.GetRequiredService<UserManager<IdentityUser>>();
            var user = await userManager.FindByEmailAsync(email);
            if (user != null)
            {
                await userManager.AddToRoleAsync(user, role);
            }
        }

        var loginResponse = await client.PostAsJsonAsync("/api/auth/login", new { email, password });
        var setCookie = loginResponse.Headers.GetValues("Set-Cookie").First();
        var cookie = setCookie.Split(';')[0];

        client.DefaultRequestHeaders.Remove("Cookie");
        client.DefaultRequestHeaders.Add("Cookie", cookie);

        return cookie;
    }

    public static string UniqueEmail(string prefix) => $"{prefix}_{Guid.NewGuid():N}@example.com";
}
