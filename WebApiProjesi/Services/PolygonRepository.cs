using WebApiProjesi.Interfaces;
using WebApiProjesi.Models;
using WebApiProjesi.Data;
using Microsoft.EntityFrameworkCore;
using NetTopologySuite.Geometries;
using NetTopologySuite.IO;

namespace WebApiProjesi.Services;

public class PolygonRepository : GenericRepository<GeoPolygon>, IPolygonRepository
{
    public PolygonRepository(ApplicationDbContext context) : base(context)
    {
    }
   

   
} 