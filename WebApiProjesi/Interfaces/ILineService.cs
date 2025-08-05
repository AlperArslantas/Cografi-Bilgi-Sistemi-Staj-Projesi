using WebApiProjesi.Models.DTOs;
using WebApiProjesi.Models;
using WebApiProjesi.Interfaces;

namespace WebApiProjesi.Services;

public interface ILineService : IGenericService<GeoLine, CreateLineDto, LineResponseDto>
{
    Task<PagedResponseDto<LineResponseDto>> GetAllPagedAsync(int page, int pageSize);
    Task<PagedResponseDto<LineResponseDto>> SearchPagedAsync(string? name, string? description, int page, int pageSize);
    Task<ApiResponse<List<LineResponseDto>>> SearchAsync(string? name, string? description);
} 