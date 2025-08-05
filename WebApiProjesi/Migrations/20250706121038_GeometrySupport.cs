using Microsoft.EntityFrameworkCore.Migrations;
using NetTopologySuite.Geometries;

#nullable disable

namespace WebApiProjesi.Migrations
{
    /// <inheritdoc />
    public partial class GeometrySupport : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "wkt",
                table: "points");

            migrationBuilder.DropColumn(
                name: "wkt",
                table: "geolines");

            migrationBuilder.AlterDatabase()
                .Annotation("Npgsql:PostgresExtension:postgis", ",,");

            migrationBuilder.AddColumn<Point>(
                name: "geometry",
                table: "points",
                type: "geometry(Point,4326)",
                nullable: false);

            migrationBuilder.AddColumn<LineString>(
                name: "geometry",
                table: "geolines",
                type: "geometry(LineString,4326)",
                nullable: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "geometry",
                table: "points");

            migrationBuilder.DropColumn(
                name: "geometry",
                table: "geolines");

            migrationBuilder.AlterDatabase()
                .OldAnnotation("Npgsql:PostgresExtension:postgis", ",,");

            migrationBuilder.AddColumn<string>(
                name: "wkt",
                table: "points",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "wkt",
                table: "geolines",
                type: "text",
                nullable: false,
                defaultValue: "");
        }
    }
}
