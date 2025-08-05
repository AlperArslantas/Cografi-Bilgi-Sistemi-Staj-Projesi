using System.ComponentModel.DataAnnotations;

namespace WebApiProjesi.Models.DTOs;

public class CreateLineDto
{
    [Required(ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "CoordinatesRequired")]
    [MinLength(2, ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "MinimumTwoPointsRequired")]
    [MaxLength(15, ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "MaximumFifteenPointsAllowed")]
    public List<CoordinateDto> Coordinates { get; set; } = new();
    
    [Required(ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "NameRequired")]
    [StringLength(50, MinimumLength = 2, ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "NameLengthValidation")]
    public string Name { get; set; } = string.Empty;
    
    [StringLength(200, ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "DescriptionLengthValidation")]
    public string? Description { get; set; }
    
    [Required(ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "TypeRequired")]
    [Range(1, 3, ErrorMessage = "Tip ID 1, 2 veya 3 olmalıdır")]
    public int TypeId { get; set; } = 1; // Varsayılan A tipi
}

public class CoordinateDto
{
    [Range(-180, 180, ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "XCoordinateRange")]
    public double X { get; set; }

    [Range(-90, 90, ErrorMessageResourceType = typeof(WebApiProjesi.Resources.ErrorMessages), ErrorMessageResourceName = "YCoordinateRange")]
    public double Y { get; set; }
} 