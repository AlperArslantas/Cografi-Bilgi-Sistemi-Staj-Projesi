using System.ComponentModel.DataAnnotations;

namespace WebApiProjesi.Models.DTOs;

public class CreatePolygonDto
{
    [Required(ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "MinimumFourPointsRequired")]
    [MinLength(4, ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "MinimumFourPointsRequired")]
    [MaxLength(15, ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "MaximumFifteenPointsAllowed")]
    public List<CoordinateDto> Coordinates { get; set; } = new();
    
    [Required(ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "NameRequired")]
    [StringLength(50, MinimumLength = 2, ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "NameLengthValidation")]
    public string Name { get; set; } = string.Empty;
    
    [StringLength(200, ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "DescriptionLengthValidation")]
    public string? Description { get; set; }
    
    [Required(ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "CategoryRequired")]
    [StringLength(50, MinimumLength = 2, ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "CategoryLengthValidation")]
    public string Category { get; set; } = string.Empty;
} 