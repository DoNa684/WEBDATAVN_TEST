namespace WEBDATAVN.Data;

/// <summary>Một trang của website và bản nháp đang thiết kế trong /admin.</summary>
public class SitePage
{
    public const string HomeSlug = "home";
    public const int MaxSlugLength = 200;
    public const int MaxTitleLength = 200;

    public int Id { get; set; }

    /// <summary>Đường dẫn trên trang web, không có dấu / ở đầu. Trang chủ luôn là <see cref="HomeSlug"/>.</summary>
    public required string Slug { get; set; }
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";

    /// <summary>Thiết kế nháp, dạng JSON của GrapesJS. Khách không thấy bản này.</summary>
    public string Design { get; set; } = "{}";

    /// <summary>HTML và CSS dựng từ bản nháp, để xem trước mà không phải mở trang thiết kế.</summary>
    public string Html { get; set; } = "";
    public string Css { get; set; } = "";

    /// <summary>Tăng sau mỗi lần lưu, để hai cửa sổ cùng mở không ghi đè lên nhau. Bằng 0 là chưa lưu thiết kế nào.</summary>
    public int Revision { get; set; }

    public DateTime UpdatedAt { get; set; }

    public bool IsHome => Slug == HomeSlug;

    public List<SitePageVersion> Versions { get; } = [];
}

/// <summary>Một lần xuất bản. Trang công khai hiển thị bản mới nhất, các bản cũ giữ lại để khôi phục.</summary>
public class SitePageVersion
{
    public int Id { get; set; }
    public int PageId { get; set; }
    public SitePage Page { get; set; } = null!;

    public required string Title { get; set; }
    public required string Description { get; set; }
    public required string Design { get; set; }

    /// <summary>HTML và CSS đã dựng sẵn từ thiết kế, trang công khai chỉ việc in ra.</summary>
    public required string Html { get; set; }
    public required string Css { get; set; }

    public DateTime PublishedAt { get; set; }
    public string? PublishedBy { get; set; }
}

/// <summary>Ảnh tải lên từ trang thiết kế, hiển thị ở /media/{id}.</summary>
public class SiteImage
{
    public Guid Id { get; set; }
    public required string FileName { get; set; }
    public required string ContentType { get; set; }
    public required byte[] Data { get; set; }
    public DateTime UploadedAt { get; set; }
}
