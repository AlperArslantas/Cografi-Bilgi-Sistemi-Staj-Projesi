using WebApiProjesi.Interfaces;
using WebApiProjesi.Models;
using WebApiProjesi.Models.DTOs;
using NetTopologySuite.Geometries;
using NetTopologySuite.IO;
using NetTopologySuite;
using WebApiProjesi.Resources;

namespace WebApiProjesi.Services;

public class PointService : GenericService<GeoPoint, CreatePointDto, PointResponseDto>, IPointService
{
    private readonly IUnitOfWork _unitOfWork;
    
    public PointService(IUnitOfWork unitOfWork) : base(unitOfWork.PointRepository)
    {
        _unitOfWork = unitOfWork;
    }

    protected override GeoPoint MapToEntity(CreatePointDto createDto)
    {
        var geometryFactory = NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326);
        var pointGeometry = geometryFactory.CreatePoint(new Coordinate(createDto.X, createDto.Y));
        var wktWriter = new WKTWriter();
        string wkt = wktWriter.Write(pointGeometry);
        var wktReader = new WKTReader();
        var geometry = wktReader.Read(wkt) as Point;
        
        if (geometry == null)
            throw new ArgumentException(ErrorMessages.InvalidCoordinates);

        // Poligon kontrolü - nokta herhangi bir poligonun içinde olmalı
        var polygons = _unitOfWork.PolygonRepository.Query().ToList();
        if (polygons.Any())
        {
            bool isInAnyPolygon = polygons.Any(polygon => polygon.Geometry.Contains(geometry));
            if (!isInAnyPolygon)
            {
                throw new ArgumentException("Nokta bir poligonun içinde olmalıdır!");
            }
        }
        else
        {
            throw new ArgumentException("Hiç poligon bulunmuyor. Önce bir poligon ekleyin!");
        }

        // Tip validasyonu
        var geometryType = _unitOfWork.Context.GeometryTypes.Find(createDto.TypeId);
        if (geometryType == null)
            throw new ArgumentException("Geçersiz tip ID!");

        // Tip kuralları kontrolü
        ValidatePointTypeRules(geometry, createDto.TypeId);

        return new GeoPoint
        {
            Geometry = geometry,
            Name = createDto.Name,
            Description = createDto.Description,
            TypeId = createDto.TypeId
        };
    }

    protected override PointResponseDto MapToResponse(GeoPoint entity)
    {
        var wktWriter = new WKTWriter();
        
        // Type bilgilerini manuel olarak yükle
        var geometryType = _unitOfWork.Context.GeometryTypes.Find(entity.TypeId);
        
        return new PointResponseDto
        {
            Id = entity.Id,
            Name = entity.Name,
            Description = entity.Description,
            Wkt = wktWriter.Write(entity.Geometry),
            TypeId = entity.TypeId,
            TypeCode = geometryType?.Code ?? "A",
            TypeName = geometryType?.Name ?? "Serbest",
            TypeColor = geometryType?.Color ?? "#4CAF50",
            CreatedAt = entity.CreatedAt,
            UpdatedAt = entity.UpdatedAt
        };
    }

    protected override GeoPoint MapToEntityForUpdate(GeoPoint existing, CreatePointDto updateDto)
    {
        var geometryFactory = NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326);
        var pointGeometry = geometryFactory.CreatePoint(new Coordinate(updateDto.X, updateDto.Y));
        var wktWriter = new WKTWriter();
        string wkt = wktWriter.Write(pointGeometry);
        var wktReader = new WKTReader();
        var geometry = wktReader.Read(wkt) as Point;
        
        if (geometry == null)
            throw new ArgumentException(ErrorMessages.InvalidCoordinates);

        // Poligon kontrolü - nokta herhangi bir poligonun içinde olmalı
        var polygons = _unitOfWork.PolygonRepository.Query().ToList();
        if (polygons.Any())
        {
            bool isInAnyPolygon = polygons.Any(polygon => polygon.Geometry.Contains(geometry));
            if (!isInAnyPolygon)
            {
                throw new ArgumentException("Nokta bir poligonun içinde olmalıdır!");
            }
        }
        else
        {
            throw new ArgumentException("Hiç poligon bulunmuyor. Önce bir poligon ekleyin!");
        }

        // Tip validasyonu
        var geometryType = _unitOfWork.Context.GeometryTypes.Find(updateDto.TypeId);
        if (geometryType == null)
            throw new ArgumentException("Geçersiz tip ID!");

        // Tip kuralları kontrolü
        ValidatePointTypeRules(geometry, updateDto.TypeId);

        existing.Geometry = geometry;
        existing.Name = updateDto.Name;
        existing.Description = updateDto.Description;
        existing.TypeId = updateDto.TypeId;
        existing.UpdatedAt = DateTime.UtcNow;

        return existing;
    }

    private void ValidatePointTypeRules(Point geometry, int typeId)
    {
        var typeCode = _unitOfWork.Context.GeometryTypes.Find(typeId)?.Code;
        
        switch (typeCode)
        {
            case "A": // Serbest - herhangi bir kural yok
                break;
                
            case "B": // Bağlantılı - A tipi objelerin başlangıç/bitiş noktalarıyla kesişmeli
                var typeAPoints = _unitOfWork.PointRepository.Query()
                    .Where(p => p.TypeId == 1) // A tipi noktalar
                    .ToList();
                var typeALines = _unitOfWork.LineRepository.Query()
                    .Where(l => l.TypeId == 1) // A tipi çizgiler
                    .ToList();
                
                bool isValidForTypeB = false;
                
                // A tipi noktalarla kesişim kontrolü
                foreach (var typeAPoint in typeAPoints)
                {
                    if (geometry.Intersects(typeAPoint.Geometry))
                    {
                        isValidForTypeB = true;
                        break;
                    }
                }
                
                // A tipi çizgilerin başlangıç/bitiş noktalarıyla kesişim kontrolü
                foreach (var typeALine in typeALines)
                {
                    var lineString = typeALine.Geometry as LineString;
                    if (lineString != null)
                    {
                        var startPoint = lineString.StartPoint;
                        var endPoint = lineString.EndPoint;
                        
                        if (geometry.Intersects(startPoint) || geometry.Intersects(endPoint))
                        {
                            isValidForTypeB = true;
                            break;
                        }
                    }
                }
                
                if (!isValidForTypeB)
                {
                    throw new ArgumentException("B tipi nokta, A tipi objelerin başlangıç/bitiş noktalarıyla kesişmelidir!");
                }
                break;
                
            case "C": // İzole - A tipi objelerle kesişmemeli, B tipi objelerin üzerine çizilebilir
                var allTypeAPoints = _unitOfWork.PointRepository.Query()
                    .Where(p => p.TypeId == 1)
                    .ToList();
                var allTypeALines = _unitOfWork.LineRepository.Query()
                    .Where(l => l.TypeId == 1)
                    .ToList();
                
                // A tipi objelerle kesişim kontrolü
                foreach (var typeAPoint in allTypeAPoints)
                {
                    if (geometry.Intersects(typeAPoint.Geometry))
                    {
                        throw new ArgumentException("C tipi nokta, A tipi objelerle kesişmemelidir!");
                    }
                }
                
                foreach (var typeALine in allTypeALines)
                {
                    if (geometry.Intersects(typeALine.Geometry))
                    {
                        throw new ArgumentException("C tipi nokta, A tipi objelerle kesişmemelidir!");
                    }
                }
                
                // B tipi objelerle kesişim kontrolü (opsiyonel - B tipi üzerine çizilebilir)
                var typeBPoints = _unitOfWork.PointRepository.Query()
                    .Where(p => p.TypeId == 2)
                    .ToList();
                var typeBLines = _unitOfWork.LineRepository.Query()
                    .Where(l => l.TypeId == 2)
                    .ToList();
                
                bool hasValidConnection = false;
                
                // B tipi noktalarla kesişim
                foreach (var typeBPoint in typeBPoints)
                {
                    if (geometry.Intersects(typeBPoint.Geometry))
                    {
                        hasValidConnection = true;
                        break;
                    }
                }
                
                // B tipi çizgilerle kesişim
                foreach (var typeBLine in typeBLines)
                {
                    if (geometry.Intersects(typeBLine.Geometry))
                    {
                        hasValidConnection = true;
                        break;
                    }
                }
                
                // Eğer hiç B tipi obje yoksa, serbest çizilebilir
                if (!typeBPoints.Any() && !typeBLines.Any())
                {
                    hasValidConnection = true;
                }
                
                if (!hasValidConnection)
                {
                    throw new ArgumentException("C tipi nokta, B tipi objelerle kesişmeli veya hiç B tipi obje olmamalı!");
                }
                break;
                
            default:
                throw new ArgumentException("Geçersiz tip kodu!");
        }
    }

    public async Task<PagedResponseDto<PointResponseDto>> GetAllPagedAsync(int page, int pageSize)
    {
        var query = _unitOfWork.PointRepository.Query();
        var totalCount = query.Count();
        var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);
        var data = query.Skip((page - 1) * pageSize).Take(pageSize).ToList();
        
        // Type bilgilerini yükle
        foreach (var point in data)
        {
            point.Type = _unitOfWork.Context.GeometryTypes.Find(point.TypeId);
        }
        
        var response = data.Select(MapToResponse).ToList();
        return new PagedResponseDto<PointResponseDto>
        {
            Data = response,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
            TotalPages = totalPages
        };
    }

    public async Task<PagedResponseDto<PointResponseDto>> SearchPagedAsync(string? name, string? description, int page, int pageSize)
    {
        var query = _unitOfWork.PointRepository.Query();
        
        if (!string.IsNullOrWhiteSpace(name))
        {
            query = query.Where(p => p.Name.ToLower().Contains(name.ToLower()) || 
                                   (p.Description != null && p.Description.ToLower().Contains(name.ToLower())));
        }
        
        var totalCount = query.Count();
        var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);
        var data = query.Skip((page - 1) * pageSize).Take(pageSize).ToList();
        
        // Type bilgilerini yükle
        foreach (var point in data)
        {
            point.Type = _unitOfWork.Context.GeometryTypes.Find(point.TypeId);
        }
        
        var response = data.Select(MapToResponse).ToList();
        return new PagedResponseDto<PointResponseDto>
        {
            Data = response,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
            TotalPages = totalPages
        };
    }

    public async Task<ApiResponse<List<PointResponseDto>>> SearchAsync(string? name, string? description)
    {
        try
        {
            var query = _unitOfWork.PointRepository.Query();
            
            if (!string.IsNullOrWhiteSpace(name))
            {
                query = query.Where(p => p.Name.ToLower().Contains(name.ToLower()) || 
                                       (p.Description != null && p.Description.ToLower().Contains(name.ToLower())));
            }
            
            var data = query.ToList();
            
            // Type bilgilerini yükle
            foreach (var point in data)
            {
                point.Type = _unitOfWork.Context.GeometryTypes.Find(point.TypeId);
            }
            
            var response = data.Select(MapToResponse).ToList();
            
            return new ApiResponse<List<PointResponseDto>>
            {
                Data = response,
                Message = "Arama başarılı"
            };
        }
        catch (Exception ex)
        {
            return new ApiResponse<List<PointResponseDto>>
            {
                Data = new List<PointResponseDto>(),
                Message = $"Arama hatası: {ex.Message}"
            };
        }
    }

    public override async Task<ApiResponse<PointResponseDto>> GetByIdAsync(int id)
    {
        try
        {
            var entity = await _unitOfWork.PointRepository.GetByIdAsync(id);
            if (entity == null)
            {
                return new ApiResponse<PointResponseDto>
                {
                    Data = default,
                    Message = "GeoPoint bulunamadı",
                    Success = false
                };
            }

            // Type bilgilerini yükle
            entity.Type = _unitOfWork.Context.GeometryTypes.Find(entity.TypeId);

            var response = MapToResponse(entity);
            return new ApiResponse<PointResponseDto>
            {
                Data = response,
                Message = "GeoPoint başarıyla getirildi",
                Success = true
            };
        }
        catch (Exception ex)
        {
            return new ApiResponse<PointResponseDto>
            {
                Data = default,
                Message = $"Bir hata oluştu: {ex.Message}",
                Success = false
            };
        }
    }
}