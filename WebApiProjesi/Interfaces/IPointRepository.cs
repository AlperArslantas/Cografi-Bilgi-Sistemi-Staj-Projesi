using WebApiProjesi.Models;

namespace WebApiProjesi.Interfaces;

public interface IPointRepository : IGeometryRepository<GeoPoint>
{
    // Point'e özel metodlar buraya eklenebilir
    // Örneğin: Task<IEnumerable<GeoPoint>> GetByCityAsync(string cityName);
} 