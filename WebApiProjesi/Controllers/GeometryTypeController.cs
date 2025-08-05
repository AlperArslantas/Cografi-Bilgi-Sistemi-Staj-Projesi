using Microsoft.AspNetCore.Mvc;
using WebApiProjesi.Models;
using WebApiProjesi.Models.DTOs;
using WebApiProjesi.Data;
using Microsoft.EntityFrameworkCore;

namespace WebApiProjesi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class GeometryTypeController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public GeometryTypeController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<List<GeometryTypeDto>>> GetAll()
        {
            var types = await _context.GeometryTypes
                .Where(t => t.IsActive)
                .Select(t => new GeometryTypeDto
                {
                    Id = t.Id,
                    Code = t.Code,
                    Name = t.Name,
                    Description = t.Description,
                    Color = t.Color,
                    IsActive = t.IsActive,
                    CreatedAt = t.CreatedAt
                })
                .ToListAsync();

            return Ok(types);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<GeometryTypeDto>> GetById(int id)
        {
            var type = await _context.GeometryTypes
                .Where(t => t.Id == id && t.IsActive)
                .Select(t => new GeometryTypeDto
                {
                    Id = t.Id,
                    Code = t.Code,
                    Name = t.Name,
                    Description = t.Description,
                    Color = t.Color,
                    IsActive = t.IsActive,
                    CreatedAt = t.CreatedAt
                })
                .FirstOrDefaultAsync();

            if (type == null)
                return NotFound("Tip bulunamadı");

            return Ok(type);
        }
    }
} 