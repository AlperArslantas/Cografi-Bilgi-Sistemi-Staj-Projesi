using Microsoft.EntityFrameworkCore;
using WebApiProjesi.Data;
using WebApiProjesi.Interfaces;
using WebApiProjesi.Models.Base;

namespace WebApiProjesi.Services;

public class GeometryRepository<T> : GenericRepository<T>, IGeometryRepository<T> where T : BaseEntity
{
    public GeometryRepository(ApplicationDbContext context) : base(context)
    {



    }


}