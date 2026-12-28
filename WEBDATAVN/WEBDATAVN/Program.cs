using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using WEBDATAVN.Api;
using WEBDATAVN.Client.Pages;
using WEBDATAVN.Components;
using WEBDATAVN.Data;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddRazorComponents()
    .AddInteractiveWebAssemblyComponents();

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

// Đăng nhập trang Admin. Không có trang đăng ký, nên mọi tài khoản đều là quản trị viên.
builder.Services.AddCascadingAuthenticationState();
builder.Services.AddAuthentication(IdentityConstants.ApplicationScheme)
    .AddIdentityCookies(cookies => cookies.ApplicationCookie!.Configure(options =>
    {
        options.LoginPath = "/admin/login";
        // Đã đăng nhập mà vẫn bị chặn nghĩa là chưa đổi mật khẩu mặc định.
        options.AccessDeniedPath = "/admin/doi-mat-khau";
        options.ReturnUrlParameter = "returnUrl";
    }));
builder.Services.AddAuthorizationBuilder()
    // [Authorize] mặc định: phải đăng nhập và đã đổi mật khẩu.
    .SetDefaultPolicy(new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .RequireAssertion(context => !context.User.HasClaim(c => c.Type == AdminClaimsFactory.MustChangePasswordClaim))
        .Build())
    .AddPolicy("SignedIn", policy => policy.RequireAuthenticatedUser());
builder.Services.AddIdentityCore<AdminUser>()
    .AddEntityFrameworkStores<AppDbContext>()
    .AddSignInManager()
    .AddClaimsPrincipalFactory<AdminClaimsFactory>();

builder.Services.AddConsultRateLimit();

var app = builder.Build();

await DbInitializer.InitializeAsync(app);

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseWebAssemblyDebugging();
}
else
{
    app.UseExceptionHandler("/Error", createScopeForErrors: true);
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
}
app.UseStatusCodePagesWithReExecute("/not-found", createScopeForStatusCodePages: true);
app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();
app.UseAntiforgery();
app.UseRateLimiter();

app.MapStaticAssets();
app.MapDesignerApi();
app.MapConsultApi();
app.MapRazorComponents<App>()
    .AddInteractiveWebAssemblyRenderMode()
    .AddAdditionalAssemblies(typeof(WEBDATAVN.Client._Imports).Assembly);

app.Run();
