using System.Net;
using System.Net.Http.Json;
using backend.DTOs;

namespace backend.Tests;

public class BlogpostsControllerTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;

    public BlogpostsControllerTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
    }

    private static BlogpostCreateDto SampleBlogpost() => new()
    {
        Titel = "Testblogpost",
        Inhoud = "Inhoud van de testblogpost.",
        Publicatiedatum = new DateTime(2026, 1, 1)
    };

    [Fact]
    public async Task GetBlogposts_IsPublic_ReturnsOkWithoutAuthentication()
    {
        // Arrange
        var client = _factory.CreateClient();

        // Act
        var response = await client.GetAsync("/api/blogposts");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var blogposts = await response.Content.ReadFromJsonAsync<List<BlogpostDto>>();
        Assert.NotNull(blogposts);
    }

    [Fact]
    public async Task GetBlogpostById_WithUnknownId_ReturnsNotFound()
    {
        // Arrange
        var client = _factory.CreateClient();

        // Act
        var response = await client.GetAsync("/api/blogposts/999999");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task PostBlogpost_WithoutAuthentication_ReturnsUnauthorized()
    {
        // Arrange
        var client = _factory.CreateClient();

        // Act
        var response = await client.PostAsJsonAsync("/api/blogposts", SampleBlogpost());

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task PostBlogpost_AsGast_ReturnsForbidden()
    {
        // Arrange
        var client = _factory.CreateClient();
        await TestAuthHelper.RegisterLoginAndAuthenticateAsync(
            client, _factory, TestAuthHelper.UniqueEmail("gast"), "Test123!");

        // Act
        var response = await client.PostAsJsonAsync("/api/blogposts", SampleBlogpost());

        // Assert
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task PostBlogpost_WithMissingRequiredField_ReturnsBadRequest()
    {
        // Arrange
        var client = _factory.CreateClient();
        await TestAuthHelper.RegisterLoginAndAuthenticateAsync(
            client, _factory, TestAuthHelper.UniqueEmail("editor"), "Test123!", role: "Editor");
        var invalid = new { Publicatiedatum = DateTime.UtcNow }; // Titel en Inhoud ontbreken

        // Act
        var response = await client.PostAsJsonAsync("/api/blogposts", invalid);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task PostBlogpost_AsEditor_CreatesBlogpostVisibleViaGet()
    {
        // Arrange
        var client = _factory.CreateClient();
        await TestAuthHelper.RegisterLoginAndAuthenticateAsync(
            client, _factory, TestAuthHelper.UniqueEmail("editor"), "Test123!", role: "Editor");
        var dto = SampleBlogpost();

        // Act
        var postResponse = await client.PostAsJsonAsync("/api/blogposts", dto);

        // Assert
        Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);
        var created = await postResponse.Content.ReadFromJsonAsync<BlogpostDto>();
        Assert.NotNull(created);
        Assert.True(created!.Id > 0);
        Assert.Equal(dto.Titel, created.Titel);

        var getResponse = await client.GetAsync($"/api/blogposts/{created.Id}");
        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
        var fetched = await getResponse.Content.ReadFromJsonAsync<BlogpostDto>();
        Assert.Equal(dto.Titel, fetched!.Titel);
    }

    [Fact]
    public async Task PutBlogpost_AsAdmin_UpdatesBlogpostAndGetReflectsChange()
    {
        // Arrange
        var client = _factory.CreateClient();
        await TestAuthHelper.RegisterLoginAndAuthenticateAsync(
            client, _factory, TestAuthHelper.UniqueEmail("admin"), "Test123!", role: "Admin");
        var created = await (await client.PostAsJsonAsync("/api/blogposts", SampleBlogpost()))
            .Content.ReadFromJsonAsync<BlogpostDto>();
        var update = SampleBlogpost();
        update.Titel = "Bijgewerkte Blogpost";

        // Act
        var putResponse = await client.PutAsJsonAsync($"/api/blogposts/{created!.Id}", update);

        // Assert
        Assert.Equal(HttpStatusCode.NoContent, putResponse.StatusCode);
        var getResponse = await client.GetAsync($"/api/blogposts/{created.Id}");
        var fetched = await getResponse.Content.ReadFromJsonAsync<BlogpostDto>();
        Assert.Equal("Bijgewerkte Blogpost", fetched!.Titel);
    }

    [Fact]
    public async Task PutBlogpost_WithUnknownId_ReturnsNotFound()
    {
        // Arrange
        var client = _factory.CreateClient();
        await TestAuthHelper.RegisterLoginAndAuthenticateAsync(
            client, _factory, TestAuthHelper.UniqueEmail("editor"), "Test123!", role: "Editor");

        // Act
        var response = await client.PutAsJsonAsync("/api/blogposts/999999", SampleBlogpost());

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task DeleteBlogpost_AsEditor_RemovesBlogpostSoSubsequentGetReturns404()
    {
        // Arrange
        var client = _factory.CreateClient();
        await TestAuthHelper.RegisterLoginAndAuthenticateAsync(
            client, _factory, TestAuthHelper.UniqueEmail("editor"), "Test123!", role: "Editor");
        var created = await (await client.PostAsJsonAsync("/api/blogposts", SampleBlogpost()))
            .Content.ReadFromJsonAsync<BlogpostDto>();

        // Act
        var deleteResponse = await client.DeleteAsync($"/api/blogposts/{created!.Id}");

        // Assert
        Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);
        var getResponse = await client.GetAsync($"/api/blogposts/{created.Id}");
        Assert.Equal(HttpStatusCode.NotFound, getResponse.StatusCode);
    }

    [Fact]
    public async Task DeleteBlogpost_WithUnknownId_ReturnsNotFound()
    {
        // Arrange
        var client = _factory.CreateClient();
        await TestAuthHelper.RegisterLoginAndAuthenticateAsync(
            client, _factory, TestAuthHelper.UniqueEmail("admin"), "Test123!", role: "Admin");

        // Act
        var response = await client.DeleteAsync("/api/blogposts/999999");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
