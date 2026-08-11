using Microsoft.EntityFrameworkCore;
using InventorySystem.Models; 

namespace InventorySystem.Data

{
    public class AppDbContext : DbContext
    {
        // Constructor que recibe la conexión de appsettings.json
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        // Esta línea es la que crea la tabla llamada Productos
        public DbSet<Product> Productos { get; set; }
    }
}
