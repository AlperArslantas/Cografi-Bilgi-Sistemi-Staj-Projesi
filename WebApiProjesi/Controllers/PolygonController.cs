using Microsoft.AspNetCore.Mvc;
using WebApiProjesi.Models;
using WebApiProjesi.Interfaces;
using WebApiProjesi.Models.DTOs;
using WebApiProjesi.Services;

namespace WebApiProjesi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PolygonController : ControllerBase 
    {
        private readonly IPolygonService _polygonService;

        public PolygonController(IPolygonService polygonService)
        {
            _polygonService = polygonService;
        }

        [HttpGet]
        public async Task<PagedResponseDto<PolygonResponseDto>> GetAll([FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            return await _polygonService.GetAllPagedAsync(page, pageSize);
        }

        [HttpGet("all")]
        public async Task<List<PolygonResponseDto>> GetAllNoPaging()
        {
            var result = await _polygonService.GetAllAsync();
            return result.Data;
        }

        [HttpGet("{id}")]
        public async Task<ApiResponse<PolygonResponseDto>> GetById(int id)
        {
            return await _polygonService.GetByIdAsync(id);
        }

        [HttpGet("search")]
        public async Task<PagedResponseDto<PolygonResponseDto>> Search([FromQuery] string? name, [FromQuery] string? category, [FromQuery] string? description, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            return await _polygonService.SearchPagedAsync(name, category, description, page, pageSize);
        }

        [HttpGet("search/all")]
        public async Task<List<PolygonResponseDto>> SearchAll([FromQuery] string? name, [FromQuery] string? category, [FromQuery] string? description)
        {
            var result = await _polygonService.SearchAsync(name, category, description);
            return result.Data;
        }

        [HttpPost]
        public async Task<ApiResponse<PolygonResponseDto>> Add([FromBody] CreatePolygonDto dto)
        {
            return await _polygonService.AddAsync(dto);
        }

        [HttpDelete("{id}")]
        public async Task<ApiResponse<object>> Delete(int id)
        {
            return await _polygonService.DeleteAsync(id);
        }

        [HttpDelete("bulk")]
        public async Task<ApiResponse<object>> BulkDelete([FromBody] List<int> ids)
        {
            return await _polygonService.BulkDeleteAsync(ids);
        }

        [HttpPut("{id}")]
        public async Task<ApiResponse<PolygonResponseDto>> Update(int id, [FromBody] CreatePolygonDto updatedPolygon)
        {
            return await _polygonService.UpdateAsync(id, updatedPolygon);
        }
    }
} 