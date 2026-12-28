using Microsoft.AspNetCore.Identity;

namespace WEBDATAVN.Data;

public class AdminUser : IdentityUser
{
    /// <summary>Tài khoản còn dùng mật khẩu mặc định, phải đổi mới vào được trang Admin.</summary>
    public bool MustChangePassword { get; set; }
}
