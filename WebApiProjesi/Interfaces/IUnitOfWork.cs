using System.Threading.Tasks;
using WebApiProjesi.Data;

namespace WebApiProjesi.Interfaces
{
    public interface IUnitOfWork
    {
        IPointRepository PointRepository { get; }
        ILineRepository LineRepository { get; }
        IPolygonRepository PolygonRepository { get; }
        ApplicationDbContext Context { get; }
        Task<int> SaveChangesAsync();
    }
} 