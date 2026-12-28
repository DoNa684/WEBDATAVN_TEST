using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace WEBDATAVN.Data.Migrations
{
    /// <inheritdoc />
    public partial class SitePagePreview : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Css",
                table: "SitePages",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Html",
                table: "SitePages",
                type: "text",
                nullable: false,
                defaultValue: "");

            // Bản nháp chưa sửa gì từ lần xuất bản gần nhất thì lấy luôn HTML đã xuất bản để xem trước.
            // Bản nháp có thay đổi sẽ có hình xem trước sau lần lưu tới.
            migrationBuilder.Sql("""
                UPDATE "SitePages" AS page SET "Html" = version."Html", "Css" = version."Css"
                FROM "SitePageVersions" AS version
                WHERE version."PageId" = page."Id" AND version."PublishedAt" = page."UpdatedAt";
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Css",
                table: "SitePages");

            migrationBuilder.DropColumn(
                name: "Html",
                table: "SitePages");
        }
    }
}
