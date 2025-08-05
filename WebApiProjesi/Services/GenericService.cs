using WebApiProjesi.Interfaces;
using WebApiProjesi.Models;
using WebApiProjesi.Models.Base;
using NetTopologySuite.IO;

namespace WebApiProjesi.Services;

public abstract class GenericService<TEntity, TCreateDto, TResponseDto> : IGenericService<TEntity, TCreateDto, TResponseDto>
    where TEntity : BaseEntity
{
    protected readonly IGenericRepository<TEntity> _repository;
    protected readonly WKTWriter _wktWriter;

    protected GenericService(IGenericRepository<TEntity> repository)
    {
        _repository = repository;
        _wktWriter = new WKTWriter();
    }

    public virtual async Task<ApiResponse<List<TResponseDto>>> GetAllAsync()
    {
        try
        {
            var entities = await _repository.GetAllAsync();
            var response = entities.Select(MapToResponse).ToList();
            
            return new ApiResponse<List<TResponseDto>>
            {
                Data = response,
                Message = $"Tüm {typeof(TEntity).Name} verileri başarıyla getirildi",
                Success = true
            };
        }
        catch (Exception ex)
        {
            return new ApiResponse<List<TResponseDto>>
            {
                Data = null,
                Message = $"Bir hata oluştu: {ex.Message}",
                Success = false
            };
        }
    }

    public virtual async Task<ApiResponse<TResponseDto>> GetByIdAsync(int id)
    {
        try
        {
            var entity = await _repository.GetByIdAsync(id);
            if (entity == null)
            {
                return new ApiResponse<TResponseDto>
                {
                    Data = default,
                    Message = $"{typeof(TEntity).Name} bulunamadı",
                    Success = false
                };
            }

            var response = MapToResponse(entity);
            return new ApiResponse<TResponseDto>
            {
                Data = response,
                Message = $"{typeof(TEntity).Name} başarıyla getirildi",
                Success = true
            };
        }
        catch (Exception ex)
        {
            return new ApiResponse<TResponseDto>
            {
                Data = default,
                Message = $"Bir hata oluştu: {ex.Message}",
                Success = false
            };
        }
    }

    public virtual async Task<ApiResponse<TResponseDto>> AddAsync(TCreateDto createDto)
    {
        try
        {
            var entity = MapToEntity(createDto);
            var addedEntity = await _repository.AddAsync(entity);
            var response = MapToResponse(addedEntity);
            
            return new ApiResponse<TResponseDto>
            {
                Data = response,
                Message = $"{typeof(TEntity).Name} başarıyla eklendi",
                Success = true
            };
        }
        catch (Exception ex)
        {
            return new ApiResponse<TResponseDto>
            {
                Data = default,
                Message = $"Bir hata oluştu: {ex.Message}",
                Success = false
            };
        }
    }

    public virtual async Task<ApiResponse<TResponseDto>> UpdateAsync(int id, TCreateDto updateDto)
    {
        try
        {
            var existingEntity = await _repository.GetByIdAsync(id);
            if (existingEntity == null)
            {
                return new ApiResponse<TResponseDto>
                {
                    Data = default,
                    Message = $"{typeof(TEntity).Name} bulunamadı",
                    Success = false
                };
            }

            var updatedEntity = MapToEntityForUpdate(existingEntity, updateDto);
            var result = await _repository.UpdateAsync(updatedEntity);
            var response = MapToResponse(result);
            
            return new ApiResponse<TResponseDto>
            {
                Data = response,
                Message = $"{typeof(TEntity).Name} başarıyla güncellendi",
                Success = true
            };
        }
        catch (Exception ex)
        {
            return new ApiResponse<TResponseDto>
            {
                Data = default,
                Message = $"Bir hata oluştu: {ex.Message}",
                Success = false
            };
        }
    }

    public virtual async Task<ApiResponse<object>> DeleteAsync(int id)
    {
        try
        {
            var deleted = await _repository.DeleteAsync(id);
            if (!deleted)
            {
                return new ApiResponse<object>
                {
                    Data = null,
                    Message = $"{typeof(TEntity).Name} bulunamadı veya silinemedi",
                    Success = false
                };
            }

            return new ApiResponse<object>
            {
                Data = null,
                Message = $"{typeof(TEntity).Name} başarıyla silindi",
                Success = true
            };
        }
        catch (Exception ex)
        {
            return new ApiResponse<object>
            {
                Data = null,
                Message = $"Bir hata oluştu: {ex.Message}",
                Success = false
            };
        }
    }

    public virtual async Task<ApiResponse<object>> BulkDeleteAsync(List<int> ids)
    {
        try
        {
            var deletedCount = await _repository.BulkDeleteAsync(ids);
            if (deletedCount > 0)
            {
                return new ApiResponse<object>
                {
                    Data = null,
                    Message = $"{deletedCount} kayıt başarıyla silindi.",
                    Success = true
                };
            }
            else
            {
                return new ApiResponse<object>
                {
                    Data = null,
                    Message = "Hiçbir kayıt silinmedi.",
                    Success = false
                };
            }
        }
        catch (Exception ex)
        {
            return new ApiResponse<object>
            {
                Data = null,
                Message = $"Toplu silme sırasında hata: {ex.Message}",
                Success = false
            };
        }
    }

    // Abstract methods that must be implemented by derived classes
    protected abstract TEntity MapToEntity(TCreateDto createDto); //DTO'yu entity'ye çevirir
    protected abstract TResponseDto MapToResponse(TEntity entity); // entity'yi DTO'ya çevirir
    protected abstract TEntity MapToEntityForUpdate(TEntity existing, TCreateDto updateDto);//Mevcut entity'yi günceller

 
}
