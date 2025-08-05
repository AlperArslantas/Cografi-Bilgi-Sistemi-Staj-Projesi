using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace WebApiProjesi.Models;

[Table("geometry_types")]
public class GeometryType
{
    [Key]
    [Column("id")]
    public int Id { get; set; }
    
    [Column("code")]
    [Required]
    [StringLength(10)]
    public string Code { get; set; } = string.Empty;
    
    [Column("name")]
    [Required]
    [StringLength(100)]
    public string Name { get; set; } = string.Empty;
    
    [Column("description")]
    public string? Description { get; set; }
    
    [Column("color")]
    [StringLength(7)]
    public string Color { get; set; } = "#000000";
    
    [Column("is_active")]
    public bool IsActive { get; set; } = true;
    
    [Column("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    // Navigation properties
    public virtual ICollection<GeoPoint> Points { get; set; } = new List<GeoPoint>();
    public virtual ICollection<GeoLine> Lines { get; set; } = new List<GeoLine>();
} 