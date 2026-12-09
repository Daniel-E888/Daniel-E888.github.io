using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using backend.Data;
using backend.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddDbContext<PortfolioDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddIdentity<IdentityUser, IdentityRole>()
    .AddEntityFrameworkStores<PortfolioDbContext>()
    .AddDefaultTokenProviders();

builder.Services.ConfigureApplicationCookie(options =>
{
    // API only: return 401/403 instead of redirecting to a login page that doesn't exist server-side.
    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    };
    options.Events.OnRedirectToAccessDenied = context =>
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        return Task.CompletedTask;
    };

    // Explicit (ASP.NET Core Identity already defaults to this): never readable
    // from JavaScript, only ever sent over the wire.
    options.Cookie.HttpOnly = true;

    // CSRF-bescherming: de frontend en API zijn in elke omgeving same-origin
    // voor de browser (lokaal via de Vite-proxy, op Azure via de nginx-proxy
    // in de frontend-container) - er is dus nooit een legitieme cross-site
    // reden om dit cookie mee te sturen. Strict zorgt dat de browser dat ook
    // nooit doet, wat het klassieke CSRF-scenario (een andere site die een
    // schrijfverzoek met het cookie laat meesturen) volledig blokkeert.
    options.Cookie.SameSite = SameSiteMode.Strict;

    // SecurePolicy blijft op de default (SameAsRequest) in plaats van Always:
    // lokaal draait alles nog over gewone HTTP (dotnet run / Vite dev-server),
    // terwijl op Azure al het verkeer al HTTPS is. SameAsRequest geeft daardoor
    // in beide gevallen het juiste gedrag: geen Secure-cookie die een browser
    // over HTTP zou weigeren lokaal, wél een Secure-cookie op Azure.
});

builder.Services.AddCors(options =>
{
    // Frontend is viewed via VS Code Live Server during local development.
    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins("http://127.0.0.1:5500", "http://localhost:5500")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services.AddScoped<ProjectService>();
builder.Services.AddScoped<BlogpostService>();
builder.Services.AddSwaggerGen();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    await RoleSeeder.SeedAsync(scope.ServiceProvider);
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("Frontend");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.Run();

// Exposes Program for WebApplicationFactory<Program> in the backend.Tests project.
public partial class Program { }
