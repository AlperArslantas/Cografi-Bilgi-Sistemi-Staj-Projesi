using WebApiProjesi.Models;
using WebApiProjesi.Models.DTOs;

namespace WebApiProjesi.Interfaces;

public interface IPolygonService : IGenericService<GeoPolygon, CreatePolygonDto, PolygonResponseDto>
{
    Task<PagedResponseDto<PolygonResponseDto>> GetAllPagedAsync(int page, int pageSize);
    Task<PagedResponseDto<PolygonResponseDto>> SearchPagedAsync(string? name, string? category, string? description, int page, int pageSize);
    Task<ApiResponse<List<PolygonResponseDto>>> SearchAsync(string? name, string? category, string? description);
} 