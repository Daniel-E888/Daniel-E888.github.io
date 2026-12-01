using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;

namespace backend.Tests;

public class AuthTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;

    public AuthTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Register_WithValidData_AssignsGastRole()
    {
        // Arrange
        var client = _factory.CreateClient();
        var email = TestAuthHelper.UniqueEmail("register");

        // Act
        var response = await client.PostAsJsonAsync("/api/auth/register", new { email, password = "Test123!" });

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var scope = _factory.Services.CreateScope();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<IdentityUser>>();
        var user = await userManager.FindByEmailAsync(email);
        Assert.NotNull(user);
        Assert.True(await userManager.IsInRoleAsync(user!, "Gast"));
        Assert.False(await userManager.IsInRoleAsync(user!, "Editor"));
        Assert.False(await userManager.IsInRoleAsync(user!, "Admin"));
    }

    [Fact]
    public async Task Register_WithDuplicateEmail_ReturnsBadRequest()
    {
        // Arrange
        var client = _factory.CreateClient();
        var email = TestAuthHelper.UniqueEmail("duplicate");
        await client.PostAsJsonAsync("/api/auth/register", new { email, password = "Test123!" });

        // Act
        var response = await client.PostAsJsonAsync("/api/auth/register", new { email, password = "Test123!" });

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Login_WithValidCredentials_ReturnsOkAndSetsAuthCookie()
    {
        // Arrange
        var client = _factory.CreateClient();
        var email = TestAuthHelper.UniqueEmail("login");
        var password = "Test123!";
        await client.PostAsJsonAsync("/api/auth/register", new { email, password });

        // Act
        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password });

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(response.Headers.Contains("Set-Cookie"));
        Assert.Contains(response.Headers.GetValues("Set-Cookie"), c => c.Contains(".AspNetCore.Identity.Application"));
    }

    [Fact]
    public async Task Login_WithInvalidPassword_ReturnsUnauthorized()
    {
        // Arrange
        var client = _factory.CreateClient();
        var email = TestAuthHelper.UniqueEmail("wrongpw");
        await client.PostAsJsonAsync("/api/auth/register", new { email, password = "Test123!" });

        // Act
        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password = "WrongPassword!" });

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
