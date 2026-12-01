using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using backend.Data;

namespace backend.Tests;

/// <summary>
/// Boots the real API with its real Identity configuration, but swaps PortfolioDbContext
/// for an isolated in-memory database (unique per factory instance) so tests never touch
/// the real SQL Server PortfolioDb.
/// </summary>
public class CustomWebApplicationFactory : WebApplicationFactory<Program>
{
    private readonly string _databaseName = $"TestDb_{Guid.NewGuid()}";

    protected override void ConfigureWebHost(Microsoft.AspNetCore.Hosting.IWebHostBuilder builder)
    {
        builder.ConfigureServices(services =>
        {
            var descriptor = services.SingleOrDefault(
                d => d.ServiceType == typeof(DbContextOptions<PortfolioDbContext>));
            if (descriptor != null)
            {
                services.Remove(descriptor);
            }

            // Gets its own internal EF Core service provider so the InMemory provider
            // doesn't collide with the SQL Server provider Program.cs already registered.
            var inMemoryProvider = new ServiceCollection()
                .AddEntityFrameworkInMemoryDatabase()
                .BuildServiceProvider();

            services.AddDbContext<PortfolioDbContext>(options =>
            {
                options.UseInMemoryDatabase(_databaseName);
                options.UseInternalServiceProvider(inMemoryProvider);
            });
        });
    }
}
