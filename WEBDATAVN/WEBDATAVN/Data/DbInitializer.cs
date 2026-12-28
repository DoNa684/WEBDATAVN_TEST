using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace WEBDATAVN.Data;

public static class DbInitializer
{
    public const string DefaultUserName = "admin";
    public const string DefaultPassword = "Abc@123";

    /// <summary>
    /// Chạy lúc khởi động: tạo database và bảng nếu chưa có,
    /// tạo tài khoản admin mặc định nếu chưa có tài khoản nào, và tạo trang chủ nếu chưa có.
    /// </summary>
    public static async Task InitializeAsync(WebApplication app)
    {
        await using var scope = app.Services.CreateAsyncScope();

        try
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            if ((await db.Database.GetPendingMigrationsAsync()).Any())
            {
                await db.Database.MigrateAsync();
            }

            await CreateDefaultAdminAsync(scope.ServiceProvider, app.Logger);
            await CreateHomePageAsync(db);
        }
        catch (Exception ex) when (IsConnectionError(ex) || IsConnectionError(ex.InnerException))
        {
            throw new InvalidOperationException(
                "Không kết nối được PostgreSQL. Kiểm tra PostgreSQL đã bật chưa, "
                + "và mật khẩu trong ConnectionStrings:Default ở appsettings.Development.json đã đúng chưa.", ex);
        }
    }

    private static async Task CreateDefaultAdminAsync(IServiceProvider services, ILogger logger)
    {
        var users = services.GetRequiredService<UserManager<AdminUser>>();
        if (await users.Users.AnyAsync())
        {
            return;
        }

        var admin = new AdminUser { UserName = DefaultUserName, MustChangePassword = true };
        var result = await users.CreateAsync(admin, DefaultPassword);
        if (!result.Succeeded)
        {
            throw new InvalidOperationException(
                "Không tạo được tài khoản admin: " + string.Join(" ", result.Errors.Select(e => e.Description)));
        }

        logger.LogWarning("Đã tạo tài khoản {UserName} với mật khẩu mặc định. Hãy đăng nhập và đổi mật khẩu ngay.", DefaultUserName);
    }

    private static async Task CreateHomePageAsync(AppDbContext db)
    {
        if (await db.SitePages.AnyAsync(p => p.Slug == SitePage.HomeSlug))
        {
            return;
        }

        db.SitePages.Add(new SitePage { Slug = SitePage.HomeSlug, Title = "Trang chủ", UpdatedAt = DateTime.UtcNow });
        await db.SaveChangesAsync();
    }

    // Không tới được máy chủ, hoặc máy chủ từ chối tài khoản/mật khẩu.
    private static bool IsConnectionError(Exception? ex) => ex switch
    {
        PostgresException postgres => postgres.SqlState is PostgresErrorCodes.InvalidPassword
            or PostgresErrorCodes.InvalidAuthorizationSpecification,
        NpgsqlException => true,
        _ => false
    };
}
