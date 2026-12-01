using System.Net;
using System.Net.Http.Json;
using backend.DTOs;

namespace backend.Tests;

public class ProjectsControllerTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;

    public ProjectsControllerTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
    }

    private static ProjectCreateDto SampleProject() => new()
    {
        Titel = "Portfolio Backend",
        Beschrijving = "ASP.NET Core API met EF Core",
        Categorie = "Web",
        GitHubUrl = "https://github.com/example/repo",
        Datum = new DateTime(2026, 1, 1)
    };

    [Fact]
    public async Task GetProjects_IsPublic_ReturnsOkWithoutAuthentication()
    {
        // Arrange
        var client = _factory.CreateClient();

        // Act
        var response = await client.GetAsync("/api/projects");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var projects = await response.Content.ReadFromJsonAsync<List<ProjectDto>>();
        Assert.NotNull(projects);
    }

    [Fact]
    public async Task GetProjectById_WithUnknownId_ReturnsNotFound()
    {
        // Arrange
        var client = _factory.CreateClient();

        // Act
        var response = await client.GetAsync("/api/projects/999999");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task PostProject_WithoutAuthentication_ReturnsUnauthorized()
    {
        // Arrange
        var client = _factory.CreateClient();

        // Act
        var response = await client.PostAsJsonAsync("/api/projects", SampleProject());

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task PostProject_AsGast_ReturnsForbidden()
    {
        // Arrange
        var client = _factory.CreateClient();
        await TestAuthHelper.RegisterLoginAndAuthenticateAsync(
            client, _factory, TestAuthHelper.UniqueEmail("gast"), "Test123!");

        // Act
        var response = await client.PostAsJsonAsync("/api/projects", SampleProject());

        // Assert
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task PostProject_WithMissingRequiredField_ReturnsBadRequest()
    {
        // Arrange
        var client = _factory.CreateClient();
        await TestAuthHelper.RegisterLoginAndAuthenticateAsync(
            client, _factory, TestAuthHelper.UniqueEmail("editor"), "Test123!", role: "Editor");
        var invalid = new { Beschrijving = "Ontbreekt Titel", Categorie = "Web", GitHubUrl = "https://x", Datum = DateTime.UtcNow };

        // Act
        var response = await client.PostAsJsonAsync("/api/projects", invalid);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task PostProject_AsEditor_CreatesProjectVisibleViaGet()
    {
        // Arrange
        var client = _factory.CreateClient();
        await TestAuthHelper.RegisterLoginAndAuthenticateAsync(
            client, _factory, TestAuthHelper.UniqueEmail("editor"), "Test123!", role: "Editor");
        var dto = SampleProject();

        // Act
        var postResponse = await client.PostAsJsonAsync("/api/projects", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);
        var created = await postResponse.Content.ReadFromJsonAsync<ProjectDto>();
        Assert.NotNull(created);
        Assert.True(created!.Id > 0);
        Assert.Equal(dto.Titel, created.Titel);

        var getResponse = await client.GetAsync($"/api/projects/{created.Id}");
        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
        var fetched = await getResponse.Content.ReadFromJsonAsync<ProjectDto>();
        Assert.Equal(dto.Titel, fetched!.Titel);
    }

    [Fact]
    public async Task PutProject_AsAdmin_UpdatesProjectAndGetReflectsChange()
    {
        // Arrange
        var client = _factory.CreateClient();
        await TestAuthHelper.RegisterLoginAndAuthenticateAsync(
            client, _factory, TestAuthHelper.UniqueEmail("admin"), "Test123!", role: "Admin");
        var created = await (await client.PostAsJsonAsync("/api/projects", SampleProject()))
            .Content.ReadFromJsonAsync<ProjectDto>();
        var update = SampleProject();
        update.Titel = "Bijgewerkte Titel";

        // Act
        var putResponse = await client.PutAsJsonAsync($"/api/projects/{created!.Id}", update);

        // Assert
        Assert.Equal(HttpStatusCode.NoContent, putResponse.StatusCode);
        var getResponse = await client.GetAsync($"/api/projects/{created.Id}");
        var fetched = await getResponse.Content.ReadFromJsonAsync<ProjectDto>();
        Assert.Equal("Bijgewerkte Titel", fetched!.Titel);
    }

    [Fact]
    public async Task PutProject_WithUnknownId_ReturnsNotFound()
    {
        // Arrange
        var client = _factory.CreateClient();
        await TestAuthHelper.RegisterLoginAndAuthenticateAsync(
            client, _factory, TestAuthHelper.UniqueEmail("editor"), "Test123!", role: "Editor");

        // Act
        var response = await client.PutAsJsonAsync("/api/projects/999999", SampleProject());

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task DeleteProject_AsEditor_RemovesProjectSoSubsequentGetReturns404()
    {
        // Arrange
        var client = _factory.CreateClient();
        await TestAuthHelper.RegisterLoginAndAuthenticateAsync(
            client, _factory, TestAuthHelper.UniqueEmail("editor"), "Test123!", role: "Editor");
        var created = await (await client.PostAsJsonAsync("/api/projects", SampleProject()))
            .Content.ReadFromJsonAsync<ProjectDto>();

        // Act
        var deleteResponse = await client.DeleteAsync($"/api/projects/{created!.Id}");

        // Assert
        Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);
        var getResponse = await client.GetAsync($"/api/projects/{created.Id}");
        Assert.Equal(HttpStatusCode.NotFound, getResponse.StatusCode);
    }

    [Fact]
    public async Task DeleteProject_WithUnknownId_ReturnsNotFound()
    {
        // Arrange
        var client = _factory.CreateClient();
        await TestAuthHelper.RegisterLoginAndAuthenticateAsync(
            client, _factory, TestAuthHelper.UniqueEmail("admin"), "Test123!", role: "Admin");

        // Act
        var response = await client.DeleteAsync("/api/projects/999999");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
