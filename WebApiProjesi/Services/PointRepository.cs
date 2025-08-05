using WebApiProjesi.Models;
using WebApiProjesi.Interfaces;
using WebApiProjesi.Data;
using Microsoft.EntityFrameworkCore;
using NetTopologySuite.Geometries;

namespace WebApiProjesi.Services;

public class PointRepository : GeometryRepository<GeoPoint>, IPointRepository
{
    public PointRepository(ApplicationDbContext context) : base(context)
    {
    }




}