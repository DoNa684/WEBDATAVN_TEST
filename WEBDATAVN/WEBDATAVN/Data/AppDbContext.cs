using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace WEBDATAVN.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityUserContext<AdminUser>(options)
{
    public DbSet<SitePage> SitePages => Set<SitePage>();
    public DbSet<SitePageVersion> SitePageVersions => Set<SitePageVersion>();
    public DbSet<SiteImage> SiteImages => Set<SiteImage>();
    public DbSet<ConsultRequest> ConsultRequests => Set<ConsultRequest>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<SitePage>(page =>
        {
            page.Property(p => p.Slug).HasMaxLength(SitePage.MaxSlugLength);
            page.HasIndex(p => p.Slug).IsUnique();
            page.Property(p => p.Title).HasMaxLength(SitePage.MaxTitleLength);
            page.Property(p => p.Description).HasMaxLength(500);
            // Dùng json thay vì jsonb, vì jsonb đổi thứ tự khóa mà thứ tự thuộc tính CSS có ý nghĩa.
            page.Property(p => p.Design).HasColumnType("json");
            page.Property(p => p.Revision).IsConcurrencyToken();
        });

        builder.Entity<SitePageVersion>(version =>
        {
            version.HasOne(v => v.Page).WithMany(p => p.Versions).HasForeignKey(v => v.PageId);
            version.Property(v => v.Title).HasMaxLength(200);
            version.Property(v => v.Description).HasMaxLength(500);
            version.Property(v => v.Design).HasColumnType("json");
            version.Property(v => v.PublishedBy).HasMaxLength(256);
        });

        builder.Entity<SiteImage>(image =>
        {
            image.Property(i => i.FileName).HasMaxLength(255);
            image.Property(i => i.ContentType).HasMaxLength(50);
        });

        builder.Entity<ConsultRequest>(request =>
        {
            request.Property(r => r.FullName).HasMaxLength(ConsultRequest.MaxNameLength);
            request.Property(r => r.Phone).HasMaxLength(ConsultRequest.MaxPhoneLength);
            request.ComplexCollection(r => r.Answers, answers => answers.ToJson());
        });
    }
}
