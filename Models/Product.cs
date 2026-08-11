
using System.ComponentModel.DataAnnotations.Schema;

namespace InventorySystem.Models
{
    public class Product
    {
        public int Id { get; set; } 
        public string Codigo { get; set; } 
        public string Nombre { get; set; } 
        public int Cantidad { get; set; } 

        [Column(TypeName = "decimal(10,2)")]
        public decimal Precio { get; set; }
    }
}
