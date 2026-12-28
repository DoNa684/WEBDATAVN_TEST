using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Mvc;
using WEBDATAVN.Data;

namespace WEBDATAVN.Api;

/// <summary>Nơi biểu mẫu trên trang công khai gửi thông tin khách về. Ai cũng gọi được, không cần đăng nhập.</summary>
public static class ConsultApi
{
    private const string RateLimitPolicy = "consult";
    private const int MaxRequestBytes = 32 * 1024;
    private const int MaxAnswers = 30;

    /// <summary>Giới hạn số lần gửi của mỗi địa chỉ IP, để không ai làm đầy danh sách khách bằng thông tin rác.</summary>
    public static void AddConsultRateLimit(this IServiceCollection services) =>
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.AddPolicy(RateLimitPolicy, http => RateLimitPartition.GetFixedWindowLimiter(
                http.Connection.RemoteIpAddress,
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(1) }));
        });

    // Chỉ nhận JSON, nên trang web khác không thể gửi thay khách bằng một biểu mẫu thường.
    public static void MapConsultApi(this IEndpointRouteBuilder app) =>
        app.MapPost("/api/tu-van", CreateAsync)
            .RequireRateLimiting(RateLimitPolicy)
            .WithMetadata(new RequestSizeLimitAttribute(MaxRequestBytes))
            // Trả đúng mã lỗi cho JavaScript, thay vì trang báo lỗi.
            .WithMetadata(new SkipStatusCodePagesAttribute());

    private static async Task<IResult> CreateAsync(ConsultForm form, AppDbContext db)
    {
        var request = new ConsultRequest
        {
            CreatedAt = DateTime.UtcNow,
            FullName = Clean(form.FullName),
            Phone = Clean(form.Phone),
            Answers = [.. (form.Answers ?? [])
                .Select(a => new ConsultAnswer { Label = Clean(a?.Label), Value = Clean(a?.Value) })
                .Where(a => a.Value != "")]
        };

        if (request is { FullName: "", Phone: "", Answers: [] })
        {
            return Invalid("Bạn chưa nhập thông tin.");
        }

        if (request.FullName.Length > ConsultRequest.MaxNameLength
            || request.Phone.Length > ConsultRequest.MaxPhoneLength
            || request.Answers.Count > MaxAnswers)
        {
            return Invalid("Thông tin bạn nhập dài quá. Vui lòng rút gọn rồi gửi lại.");
        }

        db.ConsultRequests.Add(request);
        await db.SaveChangesAsync();
        return TypedResults.NoContent();
    }

    // PostgreSQL không lưu được ký tự rỗng '\0'.
    private static string Clean(string? value) => (value ?? "").Replace("\0", "").Trim();

    private static IResult Invalid(string message) =>
        TypedResults.Problem(message, statusCode: StatusCodes.Status400BadRequest);

    private record ConsultForm(string? FullName, string? Phone, List<ConsultFormAnswer?>? Answers);

    private record ConsultFormAnswer(string? Label, string? Value);
}
