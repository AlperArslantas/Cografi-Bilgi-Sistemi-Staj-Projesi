using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace WebApiProjesi.Models.Base;

public abstract class BaseEntity
{
    [Key]
    [Column("id")]
    public int Id { get; set; }
    
    [Column("name")]
    [Required]
    [StringLength(50)]
    public string Name { get; set; } = string.Empty;
    
    [Column("description")]
    [StringLength(200)]
    public string? Description { get; set; }
    
    [Column("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    [Column("updated_at")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
} 