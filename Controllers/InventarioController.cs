using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using InventorySystem.Services;

namespace InventorySystem.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class InventarioController : ControllerBase
    {
        private readonly ExcelService _excelService;

        // Solo un constructor, limpio y conectado al servicio
        public InventarioController(ExcelService excelService)
        {
            _excelService = excelService;
        }

        [HttpPost("subir-excel")]
        public async Task<IActionResult> SubirExcel(IFormFile archivo)
        {
            if (archivo == null || archivo.Length == 0)
            {
                return BadRequest("Por favor, sube un archivo válido.");
            }

            if (!archivo.FileName.EndsWith(".xlsx"))
            {
                return BadRequest("Solo se permiten archivos de Excel (.xlsx).");
            }

            try
            {
                await _excelService.ProcesarArchivoExcel(archivo);
                return Ok(new { mensaje = "Archivo procesado y datos guardados correctamente en MySQL." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error interno: {ex.Message}");
            }
        }

        //Ruta para obtener productos React
        [HttpGet("listar-productos")]
        public async Task<IActionResult> ObtenerProductos()
        {
            try
            {
                // Le pedimos al servicio que traiga la lista
                var productos = await _excelService.ObtenerTodosLosProductos();
                return Ok(productos);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error interno del servidor: {ex.Message}");
            }
        }

        [HttpPut("actualizar-producto/{id}")]
        public async Task<IActionResult> ActualizarProducto(int id, [FromBody] InventorySystem.Models.Product productoActualizado)
        {
            try
            {
                var exito = await _excelService.ActualizarProductoIndividual(id, productoActualizado);

                if (exito)
                {
                    return Ok(new { mensaje = "Producto actualizado correctamente." });
                }
                else
                {
                    return NotFound(new { mensaje = "Producto no encontrado en la base de datos." });
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error interno: {ex.Message}");
            }
        }

        [HttpGet("descargar-excel")]
        public async Task<IActionResult> DescargarExcel()
        {
            try
            {
                var archivoExcel = await _excelService.GenerarExcelDescarga();
                var nombreArchivo = $"Inventario_{DateTime.Now:yyyyMMdd}.xlsx";

                return File(archivoExcel, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", nombreArchivo);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error interno: {ex.Message}");
            }
        }
    }
}