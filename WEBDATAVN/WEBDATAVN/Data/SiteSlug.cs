using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Routing.Patterns;
using Microsoft.EntityFrameworkCore;

namespace WEBDATAVN.Data;

/// <summary>Đường dẫn của trang con, ví dụ "gioi-thieu" cho địa chỉ /gioi-thieu.</summary>
public static partial class SiteSlug
{
    /// <summary>Bỏ dấu tiếng Việt và thay mọi ký tự khác chữ, số bằng dấu gạch ngang.</summary>
    public static string FromTitle(string title)
    {
        var letters = title.ToLowerInvariant().Replace('đ', 'd').Normalize(NormalizationForm.FormD)
            .Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark);
        return NotSlugPattern().Replace(string.Concat(letters), "-").Trim('-');
    }

    /// <summary>Bỏ khoảng trắng và dấu / người dùng gõ thừa ở hai đầu.</summary>
    public static string Clean(string? slug) => (slug ?? "").Trim().Trim('/').ToLowerInvariant();

    /// <summary>Trả về lý do không dùng được đường dẫn này, hoặc null nếu dùng được.</summary>
    public static async Task<string?> FindErrorAsync(string slug, int pageId, AppDbContext db, EndpointDataSource endpoints)
    {
        if (slug.Length > SitePage.MaxSlugLength || !SlugPattern().IsMatch(slug))
        {
            return "Đường dẫn chỉ gồm chữ thường không dấu, số và dấu gạch ngang, ví dụ gioi-thieu.";
        }

        // Tránh các địa chỉ có sẵn như /admin. Trang con trùng tên sẽ không bao giờ mở được.
        var isReserved = slug == SitePage.HomeSlug || endpoints.Endpoints.OfType<RouteEndpoint>().Any(e =>
            e.RoutePattern.PathSegments is [{ IsSimple: true } first, ..]
            && first.Parts[0] is RoutePatternLiteralPart literal
            && literal.Content.Equals(slug, StringComparison.OrdinalIgnoreCase));
        if (isReserved)
        {
            return $"Đường dẫn /{slug} đã được hệ thống dùng. Hãy chọn đường dẫn khác.";
        }

        return await db.SitePages.AnyAsync(p => p.Slug == slug && p.Id != pageId)
            ? $"Đã có trang dùng đường dẫn /{slug}. Hãy chọn đường dẫn khác."
            : null;
    }

    [GeneratedRegex("^[a-z0-9]+(-[a-z0-9]+)*$")]
    private static partial Regex SlugPattern();

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NotSlugPattern();
}
