using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

namespace WEBDATAVN.Data;

/// <summary>Ghi vào cookie đăng nhập việc tài khoản còn phải đổi mật khẩu.</summary>
public class AdminClaimsFactory(UserManager<AdminUser> userManager, IOptions<IdentityOptions> options)
    : UserClaimsPrincipalFactory<AdminUser>(userManager, options)
{
    public const string MustChangePasswordClaim = "must_change_password";

    protected override async Task<ClaimsIdentity> GenerateClaimsAsync(AdminUser user)
    {
        var identity = await base.GenerateClaimsAsync(user);
        if (user.MustChangePassword)
        {
            identity.AddClaim(new Claim(MustChangePasswordClaim, "true"));
        }

        return identity;
    }
}
