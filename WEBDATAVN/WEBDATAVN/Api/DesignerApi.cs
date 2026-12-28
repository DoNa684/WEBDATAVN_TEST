using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WEBDATAVN.Data;

namespace WEBDATAVN.Api;

/// <summary>Nơi trang thiết kế /admin đọc và lưu dữ liệu, và nơi trang công khai lấy ảnh.</summary>
public static class DesignerApi
{
    private const int MaxImageBytes = 5 * 1024 * 1024;

    public static void MapDesignerApi(this IEndpointRouteBuilder app)
    {
        var admin = app.MapGroup("/api/admin")
            .RequireAuthorization()
            // Trả đúng mã lỗi cho JavaScript, thay vì chuyển sang trang đăng nhập hay trang báo lỗi.
            .DisableCookieRedirect()
            .WithMetadata(new SkipStatusCodePagesAttribute())
            .AddEndpointFilter(ValidateAntiforgeryAsync);

        admin.MapGet("/home", GetHomeAsync);
        admin.MapPut("/home", SaveDraftAsync);
        admin.MapPost("/home/publish", PublishAsync);
        admin.MapGet("/home/versions", GetVersionsAsync);
        admin.MapGet("/home/versions/{id:int}", GetVersionAsync);
        admin.MapGet("/images", GetImagesAsync);
        admin.MapPost("/images", UploadImagesAsync);

        app.MapGet("/media/{id:guid}", GetImageFileAsync);
    }

    private static async Task<IResult> GetHomeAsync(AppDbContext db)
    {
        var page = await db.SitePages.AsNoTracking().FirstOrDefaultAsync(p => p.Slug == SitePage.HomeSlug);
        return page is null
            ? TypedResults.Ok(new PageResponse(null, 0, "", ""))
            : TypedResults.Ok(new PageResponse(ParseJson(page.Design), page.Revision, page.Title, page.Description));
    }

    private static async Task<IResult> SaveDraftAsync(DraftRequest request, AppDbContext db)
    {
        var page = await ApplyDraftAsync(request, db);
        return await SaveAsync(page, db);
    }

    private static async Task<IResult> PublishAsync(PublishRequest request, AppDbContext db, ClaimsPrincipal user)
    {
        var page = await ApplyDraftAsync(request, db);
        page?.Versions.Add(new SitePageVersion
        {
            Title = page.Title,
            Description = page.Description,
            Design = page.Design,
            Html = request.Html,
            Css = request.Css,
            PublishedAt = page.UpdatedAt,
            PublishedBy = user.Identity?.Name
        });
        return await SaveAsync(page, db);
    }

    /// <summary>Chép nội dung nháp vào trang chủ. Trả về null khi trang đã được lưu từ cửa sổ khác.</summary>
    private static async Task<SitePage?> ApplyDraftAsync(DraftRequest request, AppDbContext db)
    {
        var page = await db.SitePages.FirstOrDefaultAsync(p => p.Slug == SitePage.HomeSlug);
        if (page is null)
        {
            page = new SitePage { Slug = SitePage.HomeSlug };
            db.SitePages.Add(page);
        }

        if (page.Revision != request.Revision)
        {
            return null;
        }

        page.Title = request.Title.Trim();
        page.Description = request.Description.Trim();
        page.Design = request.Design.GetRawText();
        page.Revision++;
        page.UpdatedAt = DateTime.UtcNow;
        return page;
    }

    private static async Task<IResult> SaveAsync(SitePage? page, AppDbContext db)
    {
        if (page is null)
        {
            return TypedResults.Conflict();
        }

        try
        {
            await db.SaveChangesAsync();
            return TypedResults.Ok(new SavedResponse(page.Revision));
        }
        catch (DbUpdateConcurrencyException)
        {
            return TypedResults.Conflict();
        }
    }

    private static async Task<IResult> GetVersionsAsync(AppDbContext db) =>
        TypedResults.Ok(await db.SitePageVersions
            .Where(v => v.Page.Slug == SitePage.HomeSlug)
            .OrderByDescending(v => v.Id)
            .Take(50)
            .Select(v => new VersionResponse(v.Id, v.Title, v.PublishedAt, v.PublishedBy))
            .ToListAsync());

    private static async Task<IResult> GetVersionAsync(int id, AppDbContext db)
    {
        var version = await db.SitePageVersions.AsNoTracking()
            .FirstOrDefaultAsync(v => v.Id == id && v.Page.Slug == SitePage.HomeSlug);
        return version is null
            ? TypedResults.NotFound()
            : TypedResults.Ok(new VersionDesignResponse(ParseJson(version.Design), version.Title, version.Description));
    }

    private static async Task<IResult> GetImagesAsync(AppDbContext db) =>
        TypedResults.Ok(await db.SiteImages
            .OrderByDescending(i => i.UploadedAt)
            .Select(i => new ImageResponse($"/media/{i.Id}", i.FileName))
            .ToListAsync());

    // GrapesJS cần kết quả tải ảnh nằm trong trường "data".
    private static async Task<IResult> UploadImagesAsync(IFormFileCollection files, AppDbContext db)
    {
        var images = new List<SiteImage>();
        foreach (var file in files)
        {
            if (file.Length > MaxImageBytes)
            {
                return TypedResults.Problem($"Ảnh {file.FileName} lớn hơn 5 MB.", statusCode: StatusCodes.Status400BadRequest);
            }

            using var buffer = new MemoryStream();
            await file.CopyToAsync(buffer);
            var data = buffer.ToArray();
            if (DetectImageType(data) is not { } contentType)
            {
                return TypedResults.Problem($"{file.FileName} không phải ảnh PNG, JPEG, GIF hoặc WebP.", statusCode: StatusCodes.Status400BadRequest);
            }

            var name = Path.GetFileName(file.FileName);
            images.Add(new SiteImage
            {
                Id = Guid.NewGuid(),
                FileName = name.Length > 255 ? name[..255] : name,
                ContentType = contentType,
                Data = data,
                UploadedAt = DateTime.UtcNow
            });
        }

        db.SiteImages.AddRange(images);
        await db.SaveChangesAsync();
        return TypedResults.Ok(new { data = images.Select(i => new ImageResponse($"/media/{i.Id}", i.FileName)) });
    }

    private static async Task<IResult> GetImageFileAsync(Guid id, AppDbContext db, HttpResponse response)
    {
        var image = await db.SiteImages.AsNoTracking().FirstOrDefaultAsync(i => i.Id == id);
        if (image is null)
        {
            return TypedResults.NotFound();
        }

        // Ảnh không bao giờ đổi nội dung dưới cùng một mã, nên trình duyệt được giữ lại lâu dài.
        response.Headers.CacheControl = "public, max-age=31536000, immutable";
        response.Headers.XContentTypeOptions = "nosniff";
        return TypedResults.File(image.Data, image.ContentType);
    }

    // Nhận dạng theo nội dung file, không tin phần đuôi. SVG không được nhận vì có thể chứa mã chạy được.
    private static string? DetectImageType(ReadOnlySpan<byte> data)
    {
        if (data.StartsWith((ReadOnlySpan<byte>)[0x89, (byte)'P', (byte)'N', (byte)'G'])) return "image/png";
        if (data.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF])) return "image/jpeg";
        if (data.StartsWith("GIF8"u8)) return "image/gif";
        if (data.StartsWith("RIFF"u8) && data.Length > 12 && data[8..].StartsWith("WEBP"u8)) return "image/webp";
        return null;
    }

    private static async ValueTask<object?> ValidateAntiforgeryAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var http = context.HttpContext;
        if (!HttpMethods.IsGet(http.Request.Method)
            && !await http.RequestServices.GetRequiredService<IAntiforgery>().IsRequestValidAsync(http))
        {
            return TypedResults.BadRequest();
        }

        return await next(context);
    }

    private static JsonElement ParseJson(string json) => JsonElement.Parse(json);

    private record DraftRequest(JsonElement Design, int Revision, string Title, string Description);

    private record PublishRequest(JsonElement Design, int Revision, string Title, string Description, string Html, string Css)
        : DraftRequest(Design, Revision, Title, Description);

    private record PageResponse(JsonElement? Design, int Revision, string Title, string Description);
    private record SavedResponse(int Revision);
    private record VersionResponse(int Id, string Title, DateTime PublishedAt, string? PublishedBy);
    private record VersionDesignResponse(JsonElement Design, string Title, string Description);
    private record ImageResponse(string Src, string Name);
}
