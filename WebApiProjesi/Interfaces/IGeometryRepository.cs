using WebApiProjesi.Models.Base;

namespace WebApiProjesi.Interfaces;

public interface IGeometryRepository<T> : IGenericRepository<T> where T : BaseEntity
{
    // Şimdilik sadece temel CRUD metodları
    // Geometri özel metodlar ileride eklenecek
} 