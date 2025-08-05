using WebApiProjesi.Models.DTOs;
using WebApiProjesi.Models;
using WebApiProjesi.Interfaces;

namespace WebApiProjesi.Services;

public interface IPointService : IGenericService<GeoPoint, CreatePointDto, PointResponseDto>
{
    Task<PagedResponseDto<PointResponseDto>> GetAllPagedAsync(int page, int pageSize);
    Task<PagedResponseDto<PointResponseDto>> SearchPagedAsync(string? name, string? description, int page, int pageSize);
    Task<ApiResponse<List<PointResponseDto>>> SearchAsync(string? name, string? description);
}