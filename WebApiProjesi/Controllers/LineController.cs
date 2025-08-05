using Microsoft.AspNetCore.Mvc;
using WebApiProjesi.Models;
using WebApiProjesi.Interfaces;
using WebApiProjesi.Models.DTOs;
using WebApiProjesi.Services;

namespace WebApiProjesi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class LineController : ControllerBase 
    {
        private readonly ILineService _lineService;

        public LineController(ILineService lineService)
        {
            _lineService = lineService;
        }

        [HttpGet]
        public async Task<PagedResponseDto<LineResponseDto>> GetAll([FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            return await _lineService.GetAllPagedAsync(page, pageSize);
        }

        [HttpGet("search")]
        public async Task<PagedResponseDto<LineResponseDto>> Search([FromQuery] string? name, [FromQuery] string? description, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            return await _lineService.SearchPagedAsync(name, description, page, pageSize);
        }

        [HttpGet("{id}")]
        public async Task<ApiResponse<LineResponseDto>> GetById(int id)
        {
            return await _lineService.GetByIdAsync(id);
        }

        [HttpPost]
        public async Task<ApiResponse<LineResponseDto>> Add([FromBody] CreateLineDto dto)
        {
            return await _lineService.AddAsync(dto);
        }

        [HttpDelete("{id}")]
        public async Task<ApiResponse<object>> Delete(int id)
        {
            return await _lineService.DeleteAsync(id);
        }

        [HttpPut("{id}")]
        public async Task<ApiResponse<LineResponseDto>> Update(int id, [FromBody] CreateLineDto updatedLine)
        {
            return await _lineService.UpdateAsync(id, updatedLine);
        }

        [HttpGet("all")]
        public async Task<List<LineResponseDto>> GetAllNoPaging()
        {
            var result = await _lineService.GetAllAsync();
            return result.Data;
        }

        [HttpGet("search/all")]
        public async Task<List<LineResponseDto>> SearchAll([FromQuery] string? name, [FromQuery] string? description)
        {
            var result = await _lineService.SearchAsync(name, description);
            return result.Data;
        }

        [HttpDelete("bulk")]
        public async Task<ApiResponse<object>> BulkDelete([FromBody] List<int> ids)
        {
            return await _lineService.BulkDeleteAsync(ids);
        }
    }
} 