namespace WEBDATAVN.Data;

/// <summary>Một lần khách gửi biểu mẫu trên trang công khai.</summary>
public class ConsultRequest
{
    public const int MaxNameLength = 200;
    public const int MaxPhoneLength = 50;

    public int Id { get; set; }
    public DateTime CreatedAt { get; set; }
    public required string FullName { get; set; }
    public required string Phone { get; set; }

    /// <summary>
    /// Các ô còn lại của biểu mẫu, theo đúng thứ tự trên trang.
    /// Ô nào có trong biểu mẫu là do người thiết kế quyết định ở /admin, nên không tách thành cột riêng.
    /// </summary>
    public List<ConsultAnswer> Answers { get; set; } = [];
}

public class ConsultAnswer
{
    public required string Label { get; set; }
    public required string Value { get; set; }
}
