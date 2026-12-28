using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace WEBDATAVN.Data.Migrations
{
    /// <inheritdoc />
    public partial class ConsultRequests : Migration
    {
        private static readonly (string Old, string New)[] ConsultTexts =
        [
            ("Bản mẫu không gửi hay lưu thông tin. Vui lòng dùng dữ liệu giả lập.", "Để lại thông tin, Data Việt sẽ liên hệ tư vấn cho bạn."),
            ("Thử gửi yêu cầu", "Gửi yêu cầu"),
            ("Đã hoàn tất thao tác mẫu", "Đã gửi yêu cầu"),
            ("Không có yêu cầu nào được gửi.", "Cảm ơn bạn. Data Việt sẽ liên hệ lại với bạn.")
        ];

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ConsultRequests",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    FullName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Phone = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Answers = table.Column<string>(type: "jsonb", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ConsultRequests", x => x.Id);
                });

            // Popup tư vấn trong trang mẫu trước đây ghi là không lưu thông tin. Từ bản này điều đó không còn đúng,
            // nên sửa cả trong các thiết kế đã lưu. Chỉ thay đúng câu chữ của trang mẫu, câu đã tự sửa thì giữ nguyên.
            foreach (var (oldText, newText) in ConsultTexts)
            {
                migrationBuilder.Sql($"""
                    UPDATE "SitePages" SET "Design" = replace("Design"::text, '{oldText}', '{newText}')::json
                    WHERE "Design"::text LIKE '%{oldText}%';
                    UPDATE "SitePageVersions" SET
                        "Design" = replace("Design"::text, '{oldText}', '{newText}')::json,
                        "Html" = replace("Html", '{oldText}', '{newText}')
                    WHERE "Design"::text LIKE '%{oldText}%' OR "Html" LIKE '%{oldText}%';
                    """);
            }
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ConsultRequests");
        }
    }
}
