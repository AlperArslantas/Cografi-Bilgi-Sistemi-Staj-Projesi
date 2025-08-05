using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using NetTopologySuite.Geometries;
using WebApiProjesi.Models.Base;

namespace WebApiProjesi.Models;

[Table("geopolygons")]
public class GeoPolygon : BaseEntity
{   
    [Column("geometry")]
    public Polygon Geometry { get; set; } = null!;
    
    [Column("category")]
    [Required]
    [StringLength(50)]
    public string Category { get; set; } = string.Empty;
} 