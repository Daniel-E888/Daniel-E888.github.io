using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using backend.Models;

namespace backend.Data;

public class PortfolioDbContext : IdentityDbContext<IdentityUser>
{
    public PortfolioDbContext(DbContextOptions<PortfolioDbContext> options) : base(options)
    {
    }

    public DbSet<Project> Projects { get; set; } = null!;
    public DbSet<Blogpost> Blogposts { get; set; } = null!;

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // These are plain business dates ("datum", "publicatiedatum"), not
        // timezone-sensitive instants, and the API accepts them from clients
        // without a UTC offset (e.g. "2026-12-08T00:00:00"). PostgreSQL's default
        // "timestamp with time zone" column requires a UTC-kind DateTime, which
        // would reject that input; "timestamp without time zone" doesn't care
        // about DateTimeKind at all, matching SQL Server's datetime2 behaviour.
        modelBuilder.Entity<Project>()
            .Property(p => p.Datum)
            .HasColumnType("timestamp without time zone");

        modelBuilder.Entity<Blogpost>()
            .Property(b => b.Publicatiedatum)
            .HasColumnType("timestamp without time zone");

        modelBuilder.Entity<Blogpost>().HasData(
            new Blogpost
            {
                Id = 1,
                Titel = "Blogpost 1",
                Inhoud = "Inhoud van eerste blogpost.",
                Publicatiedatum = new DateTime(2025, 1, 10)
            },
            new Blogpost
            {
                Id = 2,
                Titel = "Blogpost 2",
                Inhoud = "Inhoud van tweede blogpost.",
                Publicatiedatum = new DateTime(2025, 2, 5)
            }
        );
    }
}
