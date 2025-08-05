using System.Threading.Tasks;
using WebApiProjesi.Data;
using WebApiProjesi.Interfaces;

namespace WebApiProjesi.Services
{
    public class UnitOfWork : IUnitOfWork
    {
        private readonly ApplicationDbContext _context;
        private IPointRepository? _pointRepository;
        private ILineRepository? _lineRepository;
        private IPolygonRepository? _polygonRepository;

        public UnitOfWork(ApplicationDbContext context)
        {
            _context = context;
        }

        public IPointRepository PointRepository => _pointRepository ??= new PointRepository(_context);
        public ILineRepository LineRepository => _lineRepository ??= new LineRepository(_context);
        public IPolygonRepository PolygonRepository => _polygonRepository ??= new PolygonRepository(_context);
        public ApplicationDbContext Context => _context;

        public async Task<int> SaveChangesAsync()
        {
            return await _context.SaveChangesAsync();
        }
    }
} 