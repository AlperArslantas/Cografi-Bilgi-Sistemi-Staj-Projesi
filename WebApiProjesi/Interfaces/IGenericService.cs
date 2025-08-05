using WebApiProjesi.Models;
using WebApiProjesi.Models.Base;

namespace WebApiProjesi.Interfaces;

public interface IGenericService<TEntity, TCreateDto, TResponseDto> 
    where TEntity : BaseEntity
{
    Task<ApiResponse<List<TResponseDto>>> GetAllAsync();
    Task<ApiResponse<TResponseDto>> GetByIdAsync(int id);
    Task<ApiResponse<TResponseDto>> AddAsync(TCreateDto createDto);
    Task<ApiResponse<TResponseDto>> UpdateAsync(int id, TCreateDto updateDto);
    Task<ApiResponse<object>> DeleteAsync(int id);
    // Toplu silme
    Task<ApiResponse<object>> BulkDeleteAsync(List<int> ids);
} 