using WebApiProjesi.Models;
using WebApiProjesi.Interfaces;
using WebApiProjesi.Data;
using Microsoft.EntityFrameworkCore;
using NetTopologySuite.Geometries;

namespace WebApiProjesi.Services;

public class LineRepository : GeometryRepository<GeoLine>, ILineRepository
{
    public LineRepository(ApplicationDbContext context) : base(context)
    {
    }




} 