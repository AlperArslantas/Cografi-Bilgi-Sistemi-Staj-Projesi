using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using NetTopologySuite.Geometries;
using WebApiProjesi.Models.Base;

namespace WebApiProjesi.Models;

[Table("geolines")]
public class GeoLine : BaseEntity
{   
    [Column("geometry")]
    public LineString Geometry { get; set; } = null!;
    
    [Column("type_id")]
    public int TypeId { get; set; } = 1; // Varsayılan A tipi
    
    [ForeignKey("TypeId")]
    public virtual GeometryType Type { get; set; } = null!;
} 