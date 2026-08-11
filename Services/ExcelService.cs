using OfficeOpenXml;
using InventorySystem.Models;
using Microsoft.EntityFrameworkCore;
using InventorySystem.Data;
using System.ComponentModel;

namespace InventorySystem.Services
{
    public class ExcelService
    {
        private readonly AppDbContext _context;

        public ExcelService(AppDbContext context)
        {
            _context = context;
        }

        public async Task ProcesarArchivoExcel(IFormFile archivo)
        {
            
            ExcelPackage.LicenseContext = OfficeOpenXml.LicenseContext.NonCommercial;

            using (var stream = new MemoryStream())
            {
                await archivo.CopyToAsync(stream);
                using (var package = new ExcelPackage(stream))
                {
                    var worksheet = package.Workbook.Worksheets[0];
                    var rowCount = worksheet.Dimension.Rows;

                    for (int row = 2; row <= rowCount; row++)
                    {
                        var codigo = worksheet.Cells[row, 1].Text;
                        var nombre = worksheet.Cells[row, 2].Text;

                        if (string.IsNullOrWhiteSpace(codigo)) continue;

                        int cantidad = 0;
                        decimal precio = 0;

                        int.TryParse(worksheet.Cells[row, 3].Text, out cantidad);
                        decimal.TryParse(worksheet.Cells[row, 4].Text, out precio);

                        // Buscamos si el código ya existe en la base de datos
                        var productoExistente = await _context.Productos
                            .FirstOrDefaultAsync(p => p.Codigo == codigo);

                        if (productoExistente != null)
                        {
                            // Si existe, guardar
                            productoExistente.Nombre = nombre;
                            productoExistente.Cantidad = cantidad;
                            productoExistente.Precio = precio;

                            _context.Productos.Update(productoExistente);
                        }
                        else
                        {
                            // Insertar
                            var nuevoProducto = new Product
                            {
                                Codigo = codigo,
                                Nombre = nombre,
                                Cantidad = cantidad,
                                Precio = precio
                            };
                            _context.Productos.Add(nuevoProducto);
                        }
                    }

                    // Guardamos todos los cambios
                    await _context.SaveChangesAsync();
                }
            }
        }

        public async Task<List<Product>> ObtenerTodosLosProductos()
        {
            return await _context.Productos.ToListAsync();
        }

        public async Task<bool> ActualizarProductoIndividual(int id, Product datosActualizados)
        {
            var producto = await _context.Productos.FindAsync(id);
            if (producto == null) return false;

            producto.Codigo = datosActualizados.Codigo;
            producto.Nombre = datosActualizados.Nombre;
            producto.Cantidad = datosActualizados.Cantidad;
            producto.Precio = datosActualizados.Precio;

            _context.Productos.Update(producto);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<byte[]> GenerarExcelDescarga()
        {
            ExcelPackage.LicenseContext = OfficeOpenXml.LicenseContext.NonCommercial;

            var productos = await _context.Productos.ToListAsync();

            using (var package = new ExcelPackage())
            {
                var worksheet = package.Workbook.Worksheets.Add("InventarioActualizado");

                worksheet.Cells[1, 1].Value = "Código";
                worksheet.Cells[1, 2].Value = "Nombre";
                worksheet.Cells[1, 3].Value = "Cantidad";
                worksheet.Cells[1, 4].Value = "Precio";

                int row = 2;
                foreach (var p in productos)
                {
                    worksheet.Cells[row, 1].Value = p.Codigo;
                    worksheet.Cells[row, 2].Value = p.Nombre;
                    worksheet.Cells[row, 3].Value = p.Cantidad;
                    worksheet.Cells[row, 4].Value = p.Precio;
                    row++;
                }

                
                worksheet.Cells.AutoFitColumns();

                return await package.GetAsByteArrayAsync();
            }
        }

    }
}