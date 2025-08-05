using WebApiProjesi.Models;

namespace WebApiProjesi.Interfaces;

public interface ILineRepository : IGeometryRepository<GeoLine>
{
    // Line'a özel metodlar buraya eklenebilir
    // Örneğin: Task<IEnumerable<GeoLine>> GetByRoadTypeAsync(string roadType);
} 