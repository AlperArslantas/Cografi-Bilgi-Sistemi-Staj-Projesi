using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using NetTopologySuite.Geometries;
using WebApiProjesi.Models.Base;

namespace WebApiProjesi.Models;

[Table("points")]
public class GeoPoint : BaseEntity
{   
    [Column("geometry")]
    public Point Geometry { get; set; } = null!;
    
    [Column("type_id")]
    public int TypeId { get; set; } = 1; // Varsayılan A tipi
    
    [ForeignKey("TypeId")]
    public virtual GeometryType Type { get; set; } = null!;
}





