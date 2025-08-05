using Microsoft.EntityFrameworkCore;
using WebApiProjesi.Models;

namespace WebApiProjesi.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
    {
    }

    public DbSet<GeoPoint> Points { get; set; }
    public DbSet<GeoLine> GeoLines { get; set; }
    public DbSet<GeoPolygon> GeoPolygons { get; set; }
    public DbSet<GeometryType> GeometryTypes { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // GeometryType entity konfigürasyonu
        modelBuilder.Entity<GeometryType>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).ValueGeneratedOnAdd();
            entity.Property(e => e.Code).IsRequired().HasMaxLength(10);
            entity.Property(e => e.Name).IsRequired().HasMaxLength(100);
            entity.Property(e => e.Color).HasMaxLength(7);
            entity.Property(e => e.IsActive).HasDefaultValue(true);
            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            
            // Unique constraint on Code
            entity.HasIndex(e => e.Code).IsUnique();
        });

        // GeoPoint entity konfigürasyonu
        modelBuilder.Entity<GeoPoint>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).ValueGeneratedOnAdd();
            entity.Property(e => e.Name).IsRequired().HasMaxLength(50);
            entity.Property(e => e.Description).HasMaxLength(200);
            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.UpdatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.Geometry).HasColumnType("geometry(Point,4326)");
            entity.Property(e => e.TypeId).HasDefaultValue(1);
            
            // Foreign key relationship
            entity.HasOne(e => e.Type)
                  .WithMany(t => t.Points)
                  .HasForeignKey(e => e.TypeId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // GeoLine entity konfigürasyonu
        modelBuilder.Entity<GeoLine>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).ValueGeneratedOnAdd();
            entity.Property(e => e.Name).IsRequired().HasMaxLength(50);
            entity.Property(e => e.Description).HasMaxLength(200);
            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.UpdatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.Geometry).HasColumnType("geometry(LineString,4326)");
            entity.Property(e => e.TypeId).HasDefaultValue(1);
            
            // Foreign key relationship
            entity.HasOne(e => e.Type)
                  .WithMany(t => t.Lines)
                  .HasForeignKey(e => e.TypeId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // GeoPolygon entity konfigürasyonu
        modelBuilder.Entity<GeoPolygon>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).ValueGeneratedOnAdd();
            entity.Property(e => e.Name).IsRequired().HasMaxLength(50);
            entity.Property(e => e.Description).HasMaxLength(200);
            entity.Property(e => e.Category).IsRequired().HasMaxLength(50);
            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.UpdatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.Geometry).HasColumnType("geometry(Polygon,4326)");
        });
    }
} 