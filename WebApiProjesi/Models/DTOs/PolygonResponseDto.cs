namespace WebApiProjesi.Models.DTOs;

public class PolygonResponseDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Category { get; set; } = string.Empty;
    public string Wkt { get; set; } = string.Empty;
    public int PointCount { get; set; }
    public double Area { get; set; }
    public double Perimeter { get; set; }
} 