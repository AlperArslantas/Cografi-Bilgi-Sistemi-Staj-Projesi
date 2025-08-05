using WebApiProjesi.Interfaces;
using WebApiProjesi.Models;
using WebApiProjesi.Models.DTOs;
using NetTopologySuite.Geometries;
using NetTopologySuite.IO;
using NetTopologySuite;
using WebApiProjesi.Resources;
using Microsoft.EntityFrameworkCore;
using System.Data;
using WebApiProjesi.Data;
using Microsoft.EntityFrameworkCore;

namespace WebApiProjesi.Services;

public class PolygonService : GenericService<GeoPolygon, CreatePolygonDto, PolygonResponseDto>, IPolygonService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ApplicationDbContext _context;
    public PolygonService(IUnitOfWork unitOfWork, ApplicationDbContext context) : base(unitOfWork.PolygonRepository)
    {
        _unitOfWork = unitOfWork;
        _context = context;
    }

    protected override GeoPolygon MapToEntity(CreatePolygonDto createDto)
    {
        if (createDto.Coordinates.Count < 4)
            throw new ArgumentException(ErrorMessages.MinimumFourPointsRequired);

        // İlk ve son nokta aynı olmalı (kapalı poligon)
        var firstPoint = createDto.Coordinates.First();
        var lastPoint = createDto.Coordinates.Last();
        
        if (firstPoint.X != lastPoint.X || firstPoint.Y != lastPoint.Y)
            throw new ArgumentException(ErrorMessages.FirstLastPointMustBeSame);

        var geometryFactory = NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326);
        var coordinates = createDto.Coordinates.Select(c => new Coordinate(c.X, c.Y)).ToArray();
        var linearRing = geometryFactory.CreateLinearRing(coordinates);
        var polygonGeometry = geometryFactory.CreatePolygon(linearRing);
        
        var wktWriter = new WKTWriter();
        string wkt = wktWriter.Write(polygonGeometry);
        var wktReader = new WKTReader();
        var geometry = wktReader.Read(wkt) as Polygon;
        
        if (geometry == null)
            throw new ArgumentException(ErrorMessages.InvalidPolygon);

        geometry.SRID = 4326;
        return new GeoPolygon
        {
            Geometry = geometry,
            Name = createDto.Name,
            Description = createDto.Description,
            Category = createDto.Category
        };
    }

  

    protected override PolygonResponseDto MapToResponse(GeoPolygon entity)
    {
    int pointCount = _context.Points.Count(p => entity.Geometry.Contains(p.Geometry));
    double area = entity.Geometry.Area; // derece²
    double perimeter = entity.Geometry.Length; // derece

    return new PolygonResponseDto
    {
        Id = entity.Id,
        Name = entity.Name,
        Description = entity.Description,
        Category = entity.Category,
        Wkt = _wktWriter.Write(entity.Geometry),
        PointCount = pointCount,
        Area = area,
        Perimeter = perimeter
    };
    }

    protected override GeoPolygon MapToEntityForUpdate(GeoPolygon existing, CreatePolygonDto updateDto)
    {
        if (updateDto.Coordinates.Count < 4)
            throw new ArgumentException(ErrorMessages.MinimumFourPointsRequired);

        // İlk ve son nokta aynı olmalı (kapalı poligon)
        var firstPoint = updateDto.Coordinates.First();
        var lastPoint = updateDto.Coordinates.Last();
        if (firstPoint.X != lastPoint.X || firstPoint.Y != lastPoint.Y)
            throw new ArgumentException(ErrorMessages.FirstLastPointMustBeSame);

        var geometryFactory = NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326);
        var coordinates = updateDto.Coordinates.Select(c => new Coordinate(c.X, c.Y)).ToArray();
        var linearRing = geometryFactory.CreateLinearRing(coordinates);
        var polygonGeometry = geometryFactory.CreatePolygon(linearRing);

        var wktWriter = new WKTWriter();
        string wkt = wktWriter.Write(polygonGeometry);
        var wktReader = new WKTReader();
        var geometry = wktReader.Read(wkt) as Polygon;

        if (geometry == null)
            throw new ArgumentException(ErrorMessages.InvalidPolygon);

        geometry.SRID = 4326;

        // Kendi kaydını hariç tutarak diğer poligonlarla difference uygula
        var allPolygons = _unitOfWork.PolygonRepository.GetAllAsync().Result;
        var newGeom = geometry;
        foreach (var other in allPolygons)
        {
            if (other.Id == existing.Id) continue; // Kendi kaydını atla
            if (newGeom.Intersects(other.Geometry))
            {
                var diffGeom = newGeom.Difference(other.Geometry);
                if (diffGeom == null || diffGeom.IsEmpty)
                    throw new ArgumentException("Güncellenen poligon, mevcut poligon(lar) ile tamamen kesişiyor. Kayıt yapılmadı.");
                else if (diffGeom is Polygon poly)
                    newGeom = poly;
                else if (diffGeom is MultiPolygon multiPoly && multiPoly.NumGeometries == 1)
                    newGeom = (Polygon)multiPoly.GetGeometryN(0);
                else
                    throw new ArgumentException("Kesişim sonrası birden fazla poligon oluştu veya beklenmeyen geometri tipi.");
            }
        }

        if (newGeom == null || newGeom.IsEmpty)
            throw new ArgumentException("Güncellenen poligon, mevcut poligon(lar) ile tamamen kesişiyor. Kayıt yapılmadı.");

        existing.Geometry = newGeom;
        existing.Name = updateDto.Name;
        existing.Description = updateDto.Description;
        existing.Category = updateDto.Category;
        return existing;
    }

 

    public async Task<PagedResponseDto<PolygonResponseDto>> GetAllPagedAsync(int page, int pageSize)
    {
        var query = _unitOfWork.PolygonRepository.Query();
        var totalCount = query.Count();
        var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);
        var data = query.Skip((page - 1) * pageSize).Take(pageSize).ToList();
        var response = data.Select(MapToResponse).ToList();
        return new PagedResponseDto<PolygonResponseDto>
        {
            Data = response,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
            TotalPages = totalPages
        };
    }

    public async Task<PagedResponseDto<PolygonResponseDto>> SearchPagedAsync(string? name, string? category, string? description, int page, int pageSize)
    {
        var query = _unitOfWork.PolygonRepository.Query();
        bool hasName = !string.IsNullOrWhiteSpace(name);
        bool hasCategory = !string.IsNullOrWhiteSpace(category);
        bool hasDescription = !string.IsNullOrWhiteSpace(description);

        if (hasName || hasCategory || hasDescription)
        {
            string nameLower = name?.ToLower() ?? "";
            string catLower = category?.ToLower() ?? "";
            string descLower = description?.ToLower() ?? "";
            query = query.Where(p =>
                (hasName && p.Name != null && p.Name.ToLower().Contains(nameLower)) ||
                (hasCategory && p.Category != null && p.Category.ToLower().Contains(catLower)) ||
                (hasDescription && p.Description != null && p.Description.ToLower().Contains(descLower))
            );
        }
        var totalCount = query.Count();
        var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);
        var data = query.Skip((page - 1) * pageSize).Take(pageSize).ToList();
        var response = data.Select(MapToResponse).ToList();
        return new PagedResponseDto<PolygonResponseDto>
        {
            Data = response,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
            TotalPages = totalPages
        };
    }

    public async Task<ApiResponse<List<PolygonResponseDto>>> SearchAsync(string? name, string? category, string? description)
    {
        var query = _unitOfWork.PolygonRepository.Query();
        bool hasName = !string.IsNullOrWhiteSpace(name);
        bool hasCategory = !string.IsNullOrWhiteSpace(category);
        bool hasDescription = !string.IsNullOrWhiteSpace(description);

        if (hasName || hasCategory || hasDescription)
        {
            string nameLower = name?.ToLower() ?? "";
            string catLower = category?.ToLower() ?? "";
            string descLower = description?.ToLower() ?? "";
            query = query.Where(p =>
                (hasName && p.Name != null && p.Name.ToLower().Contains(nameLower)) ||
                (hasCategory && p.Category != null && p.Category.ToLower().Contains(catLower)) ||
                (hasDescription && p.Description != null && p.Description.ToLower().Contains(descLower))
            );
        }
        var result = query.ToList();
        var response = result.Select(MapToResponse).ToList();
        return new ApiResponse<List<PolygonResponseDto>>
        {
            Data = response,
            Message = $"{response.Count} sonuç bulundu.",
            Success = true
        };
    }

    // Yeni poligon eklenirken, mevcut poligonlarla kesişen kısmı difference ile çıkaran özel AddAsync metodu
   public override async Task<ApiResponse<PolygonResponseDto>> AddAsync(CreatePolygonDto createDto)
{
    try
    {
        var newEntity = MapToEntity(createDto);
        var newGeom = newEntity.Geometry;

        var existingPolygons = await _unitOfWork.PolygonRepository.GetAllAsync();
        foreach (var existing in existingPolygons)
        {
            if (newGeom.Intersects(existing.Geometry))
            {
                var diffGeom = newGeom.Difference(existing.Geometry);
                if (diffGeom == null || diffGeom.IsEmpty)
                {
                    return new ApiResponse<PolygonResponseDto>
                    {
                        Data = null,
                        Message = "Yeni poligon, mevcut poligon(lar) ile tamamen kesişiyor. Kayıt yapılmadı.",
                        Success = false
                    };
                }
                else if (diffGeom is Polygon poly)
                {
                    newGeom = poly;
                }
                else if (diffGeom is MultiPolygon multiPoly && multiPoly.NumGeometries == 1)
                {
                    newGeom = (Polygon)multiPoly.GetGeometryN(0);
                }
                else
                {
                    return new ApiResponse<PolygonResponseDto>
                    {
                        Data = null,
                        Message = "Kesişim sonrası birden fazla poligon oluştu veya beklenmeyen geometri tipi.",
                        Success = false
                    };
                }
            }
        }

        if (newGeom == null || newGeom.IsEmpty)
        {
            return new ApiResponse<PolygonResponseDto>
            {
                Data = null,
                Message = "Yeni poligon, mevcut poligon(lar) ile tamamen kesişiyor. Kayıt yapılmadı.",
                Success = false
            };
        }

        newEntity.Geometry = newGeom;
        var addedEntity = await _unitOfWork.PolygonRepository.AddAsync(newEntity);
        var response = MapToResponse(addedEntity);
        return new ApiResponse<PolygonResponseDto>
        {
            Data = response,
            Message = "Poligon başarıyla eklendi (kesişen alanlar çıkarıldı)",
            Success = true
        };
    }
 catch (Exception ex)
{
    var inner = ex.InnerException != null ? ex.InnerException.ToString() : "";
    return new ApiResponse<PolygonResponseDto>
    {
        Data = null,
        Message = $"Bir hata oluştu: {ex.Message} - {ex.StackTrace} {inner}",
        Success = false
    };
}
}}