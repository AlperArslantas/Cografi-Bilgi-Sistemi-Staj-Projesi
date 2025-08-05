using WebApiProjesi.Models.Base;

namespace WebApiProjesi.Interfaces;

public interface IGenericRepository<T> where T : class
{
    // Temel CRUD operasyonları
    Task<T?> GetByIdAsync(int id);
    Task<IEnumerable<T>> GetAllAsync();
    Task<T> AddAsync(T entity);
    Task<T> UpdateAsync(T entity);
    Task<bool> DeleteAsync(int id);
    // Toplu silme
    Task<int> BulkDeleteAsync(List<int> ids);
    
    // Yardımcı metodlar
    Task<bool> ExistsAsync(int id);
    Task<int> CountAsync();
    Task<IEnumerable<T>> GetByIdsAsync(IEnumerable<int> ids);
    IQueryable<T> Query();
} 