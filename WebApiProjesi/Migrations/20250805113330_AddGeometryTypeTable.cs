using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace WebApiProjesi.Migrations
{
    /// <inheritdoc />
    public partial class AddGeometryTypeTable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Önce geometry_types tablosunu oluştur
            migrationBuilder.CreateTable(
                name: "geometry_types",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    code = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    description = table.Column<string>(type: "text", nullable: true),
                    color = table.Column<string>(type: "character varying(7)", maxLength: 7, nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_geometry_types", x => x.id);
                });

            // Seed data for geometry types
            migrationBuilder.InsertData(
                table: "geometry_types",
                columns: new[] { "id", "code", "name", "description", "color", "is_active", "created_at" },
                values: new object[,]
                {
                    { 1, "A", "Serbest", "Polygon içinde her yere çizilebilir", "#4CAF50", true, DateTime.UtcNow },
                    { 2, "B", "Bağlantılı", "A tipi objelerin başlangıç/bitiş noktalarıyla kesişmeli", "#2196F3", true, DateTime.UtcNow },
                    { 3, "C", "İzole", "A tipi objelerle kesişmemeli, B tipi üzerine çizilebilir", "#FF9800", true, DateTime.UtcNow }
                });

            // Sonra type_id kolonlarını ekle
            migrationBuilder.AddColumn<int>(
                name: "type_id",
                table: "points",
                type: "integer",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<int>(
                name: "type_id",
                table: "geolines",
                type: "integer",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.CreateIndex(
                name: "IX_points_type_id",
                table: "points",
                column: "type_id");

            migrationBuilder.CreateIndex(
                name: "IX_geolines_type_id",
                table: "geolines",
                column: "type_id");

            migrationBuilder.CreateIndex(
                name: "IX_geometry_types_code",
                table: "geometry_types",
                column: "code",
                unique: true);

            // En son foreign key constraint'leri ekle
            migrationBuilder.AddForeignKey(
                name: "FK_points_geometry_types_type_id",
                table: "points",
                column: "type_id",
                principalTable: "geometry_types",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_geolines_geometry_types_type_id",
                table: "geolines",
                column: "type_id",
                principalTable: "geometry_types",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_geolines_geometry_types_type_id",
                table: "geolines");

            migrationBuilder.DropForeignKey(
                name: "FK_points_geometry_types_type_id",
                table: "points");

            migrationBuilder.DropTable(
                name: "geometry_types");

            migrationBuilder.DropIndex(
                name: "IX_points_type_id",
                table: "points");

            migrationBuilder.DropIndex(
                name: "IX_geolines_type_id",
                table: "geolines");

            migrationBuilder.DropColumn(
                name: "type_id",
                table: "points");

            migrationBuilder.DropColumn(
                name: "type_id",
                table: "geolines");
        }
    }
}
