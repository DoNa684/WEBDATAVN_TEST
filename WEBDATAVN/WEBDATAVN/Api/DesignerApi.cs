using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WEBDATAVN.Data;

namespace WEBDATAVN.Api;

/// <summary>Nơi trang thiết kế /admin/pagedesign đọc và lưu dữ liệu, và nơi trang công khai lấy ảnh.</summary>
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

        var page = admin.MapGroup("/pages/{pageId:int}");
        page.MapGet("", GetPageAsync);
        page.MapPut("", SaveDraftAsync);
        page.MapPost("/publish", PublishAsync);
        page.MapGet("/versions", GetVersionsAsync);
        page.MapGet("/versions/{id:int}", GetVersionAsync);

        admin.MapGet("/images", GetImagesAsync);
        admin.MapPost("/images", UploadImagesAsync);

        app.MapGet("/media/{id:guid}", GetImageFileAsync);
    }

    private static async Task<IResult> GetPageAsync(int pageId, AppDbContext db)
    {
        var page = await db.SitePages.AsNoTracking().FirstOrDefaultAsync(p => p.Id == pageId);
        return page is null
            ? TypedResults.NotFound()
            : TypedResults.Ok(new PageResponse(
                page.Revision == 0 ? null : ParseJson(page.Design), page.Revision, page.Title, page.Description));
    }

    private static Task<IResult> SaveDraftAsync(int pageId, DraftRequest request, AppDbContext db, EndpointDataSource endpoints) =>
        SaveAsync(pageId, request, db, endpoints);

    private static Task<IResult> PublishAsync(
        int pageId, DraftRequest request, AppDbContext db, EndpointDataSource endpoints, ClaimsPrincipal user) =>
        SaveAsync(pageId, request, db, endpoints, page => page.Versions.Add(new SitePageVersion
        {
            Title = page.Title,
            Description = page.Description,
            Design = page.Design,
            Html = page.Html,
            Css = page.Css,
            // Trùng giờ lưu nháp, nhờ vậy danh sách trang biết còn thay đổi chưa xuất bản hay không.
            PublishedAt = page.UpdatedAt,
            PublishedBy = user.Identity?.Name
        }));

    private static async Task<IResult> SaveAsync(
        int pageId, DraftRequest request, AppDbContext db, EndpointDataSource endpoints, Action<SitePage>? beforeSave = null)
    {
        var page = await db.SitePages.FirstOrDefaultAsync(p => p.Id == pageId);
        if (page is null)
        {
            return TypedResults.NotFound();
        }

        // Trang đã được lưu từ cửa sổ khác.
        if (page.Revision != request.Revision)
        {
            return TypedResults.Conflict();
        }

        // Trang chủ luôn ở địa chỉ gốc nên không đổi đường dẫn.
        if (!page.IsHome)
        {
            var slug = SiteSlug.Clean(request.Slug);
            if (await SiteSlug.FindErrorAsync(slug, pageId, db, endpoints) is { } error)
            {
                return TypedResults.Problem(error, statusCode: StatusCodes.Status400BadRequest);
            }

            page.Slug = slug;
        }

        page.Title = request.Title.Trim();
        page.Description = request.Description.Trim();
        page.Design = request.Design.GetRawText();
        page.Html = request.Html;
        page.Css = request.Css;
        page.Revision++;
        page.UpdatedAt = DateTime.UtcNow;
        beforeSave?.Invoke(page);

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

    private static async Task<IResult> GetVersionsAsync(int pageId, AppDbContext db) =>
        TypedResults.Ok(await db.SitePageVersions
            .Where(v => v.PageId == pageId)
            .OrderByDescending(v => v.Id)
            .Take(50)
            .Select(v => new VersionResponse(v.Id, v.Title, v.PublishedAt, v.PublishedBy))
            .ToListAsync());

    private static async Task<IResult> GetVersionAsync(int pageId, int id, AppDbContext db)
    {
        var version = await db.SitePageVersions.AsNoTracking()
            .FirstOrDefaultAsync(v => v.Id == id && v.PageId == pageId);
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

    private record DraftRequest(
        JsonElement Design, int Revision, string? Slug, string Title, string Description, string Html, string Css);

    private record PageResponse(JsonElement? Design, int Revision, string Title, string Description);
    private record SavedResponse(int Revision);
    private record VersionResponse(int Id, string Title, DateTime PublishedAt, string? PublishedBy);
    private record VersionDesignResponse(JsonElement Design, string Title, string Description);
    private record ImageResponse(string Src, string Name);
}
