using Microsoft.AspNetCore.Mvc;
using WebApiProjesi.Models;
using WebApiProjesi.Interfaces;
using WebApiProjesi.Models.DTOs;
using WebApiProjesi.Services;

namespace WebApiProjesi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PointController : ControllerBase 
    {
        private readonly IPointService _pointService;

        public PointController(IPointService pointService)
        {
            _pointService = pointService;
        }

        [HttpGet]
        public async Task<PagedResponseDto<PointResponseDto>> GetAll([FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            return await _pointService.GetAllPagedAsync(page, pageSize);
        }

        [HttpGet("search")]
        public async Task<PagedResponseDto<PointResponseDto>> Search([FromQuery] string? name, [FromQuery] string? description, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            return await _pointService.SearchPagedAsync(name, description, page, pageSize);
        }

        [HttpGet("{id}")]
        public async Task<ApiResponse<PointResponseDto>> GetById(int id)
        {
            return await _pointService.GetByIdAsync(id);
        }

        [HttpPost]
        public async Task<ApiResponse<PointResponseDto>> Add([FromBody] CreatePointDto dto)
        {
            return await _pointService.AddAsync(dto);
        }

        [HttpDelete("{id}")]
        public async Task<ApiResponse<object>> Delete(int id)
        {
            return await _pointService.DeleteAsync(id);
        }

        [HttpDelete("bulk")]
        public async Task<ApiResponse<object>> BulkDelete([FromBody] List<int> ids)
        {
            return await _pointService.BulkDeleteAsync(ids);
        }

        [HttpPut("{id}")]
        public async Task<ApiResponse<PointResponseDto>> Update(int id, [FromBody] CreatePointDto updatedPoint)
        {
            return await _pointService.UpdateAsync(id, updatedPoint);
        }

        [HttpGet("all")]
        public async Task<List<PointResponseDto>> GetAllNoPaging()
        {
            var result = await _pointService.GetAllAsync();
            return result.Data;
        }

        [HttpGet("search/all")]
        public async Task<List<PointResponseDto>> SearchAll([FromQuery] string? name, [FromQuery] string? description)
        {
            var result = await _pointService.SearchAsync(name, description);
            return result.Data;
        }
    }
}
