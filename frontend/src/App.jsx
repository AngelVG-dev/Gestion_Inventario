import { useState, useEffect } from 'react'
import 'bootstrap/dist/css/bootstrap.min.css'

function App() {
    const [archivo, setArchivo] = useState(null)
    const [mensaje, setMensaje] = useState("")
    const [tipoAlerta, setTipoAlerta] = useState("info")
    const [productos, setProductos] = useState([])

    const [busqueda, setBusqueda] = useState("")
    const [productoSeleccionado, setProductoSeleccionado] = useState(null)

    const [modalAbierto, setModalAbierto] = useState(false)
    const [productoEditado, setProductoEditado] = useState({ codigo: '', nombre: '', cantidad: 0, precio: 0 })

    const obtenerDatosDelServidor = async () => {
        try {
            const respuesta = await fetch("https://localhost:7033/api/Inventario/listar-productos");
            if (respuesta.ok) {
                const datosCrudos = await respuesta.json();
                const productosUnicos = [];
                const codigosVistos = new Set();
                for (const item of datosCrudos) {
                    if (!codigosVistos.has(item.codigo)) {
                        codigosVistos.add(item.codigo);
                        productosUnicos.push(item);
                    }
                }
                return productosUnicos;
            }
        } catch (error) {
            console.error("Error al cargar productos:", error);
        }
        return [];
    }

    useEffect(() => {
        obtenerDatosDelServidor().then(datos => {
            setProductos(datos);
        });
    }, []);

    const manejarCambioArchivo = (e) => {
        setArchivo(e.target.files[0])
        setMensaje("")
    }

    const subirArchivo = async () => {
        if (!archivo) {
            setMensaje("Por favor, selecciona un archivo primero.")
            setTipoAlerta("warning")
            return
        }

        const formData = new FormData()
        formData.append("archivo", archivo)

        try {
            setMensaje("Procesando subida...")
            setTipoAlerta("info")

            const respuesta = await fetch("https://localhost:7033/api/Inventario/subir-excel", {
                method: "POST",
                body: formData
            })

            if (respuesta.ok) {
                setMensaje("¡Catalogo cargado y sincronizado con exito!")
                setTipoAlerta("success")
                const nuevosDatos = await obtenerDatosDelServidor();
                setProductos(nuevosDatos);
            } else {
                setMensaje("Hubo un error al procesar el archivo.")
                setTipoAlerta("danger")
            }
        } catch (error) {
            console.error("Error en subida:", error)
            setMensaje("Error de conexion con el servidor.")
            setTipoAlerta("danger")
        }
    }

    const descargarExcel = async () => {
        try {
            setMensaje("Generando archivo Excel...");
            setTipoAlerta("info");

            const respuesta = await fetch("https://localhost:7033/api/Inventario/descargar-excel");

            if (respuesta.ok) {
                const blob = await respuesta.blob();
                const url = window.URL.createObjectURL(blob);
                const enlace = document.createElement('a');
                enlace.href = url;
                enlace.setAttribute('download', 'Inventario_ERP.xlsx');
                document.body.appendChild(enlace);
                enlace.click();
                enlace.parentNode.removeChild(enlace);

                setMensaje("¡Excel descargado con exito!");
                setTipoAlerta("success");
            } else {
                setMensaje("Hubo un error al generar el archivo.");
                setTipoAlerta("danger");
            }
        } catch (error) {
            console.error("Error al descargar:", error);
            setMensaje("Error de conexion al servidor.");
            setTipoAlerta("danger");
        }
    }

    const manejarBusqueda = (e) => {
        const texto = e.target.value;
        setBusqueda(texto);
        if (productoSeleccionado && texto !== productoSeleccionado.nombre) {
            setProductoSeleccionado(null);
        }
    }

    const seleccionarFila = (item) => {
        setProductoSeleccionado(item);
        setBusqueda(item.nombre);
    }

    const abrirModalEdicion = () => {
        if (productoSeleccionado) {
            setProductoEditado({ ...productoSeleccionado });
            setModalAbierto(true);
        }
    }

    const manejarCambioEdicion = (e) => {
        const { name, value } = e.target;
        setProductoEditado({
            ...productoEditado,
            [name]: value
        });
    }

    const confirmarYGuardar = async () => {
        const confirmacion = window.confirm(
            "¿Estas seguro de guardar los cambios de este producto?\nEsta accion modificara la base de datos."
        );

        if (confirmacion) {
            try {
                const respuesta = await fetch(`https://localhost:7033/api/Inventario/actualizar-producto/${productoEditado.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(productoEditado)
                });

                if (respuesta.ok) {
                    setMensaje("Producto actualizado correctamente.")
                    setTipoAlerta("success")
                    setModalAbierto(false)
                    setProductoSeleccionado(null)
                    setBusqueda("")

                    const nuevosDatos = await obtenerDatosDelServidor();
                    setProductos(nuevosDatos);
                } else {
                    alert("Hubo un error al guardar en el servidor.");
                }
            } catch (error) {
                console.error("Fallo la conexion o el servidor:", error);
                alert("Modo desarrollo: El backend aun no tiene el metodo para actualizar.");
                setModalAbierto(false);
            }
        }
    }

    const productosFiltrados = productos.filter((item) =>
        item.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        item.codigo.toLowerCase().includes(busqueda.toLowerCase())
    );

    return (
        <>
            <style>{`
        body, html, #root {
          margin: 0;
          padding: 0;
          background-color: rgba(249, 246, 238, 0.95); 
          width: 100%;
          min-height: 100vh;
        }
        .tabla-limpia {
          width: 100%;
          border-collapse: collapse;
        }
        .tabla-limpia th {
          background-color: #fbc02d; 
          color: black;
          padding: 15px;
          text-transform: uppercase;
          font-weight: bold;
          font-size: 0.9rem;
          border-top: 2px solid #e2a820; 
          border-bottom: 2px solid #e2a820; 
        }
        .tabla-limpia td {
          padding: 12px 15px;
          border-bottom: 1px solid #e0e0e0; 
          vertical-align: middle;
        }
        .fila-interactiva:hover {
          background-color: rgba(128, 128, 128, 0.08) !important;
        }
        .fila-activa {
          background-color: rgba(128, 128, 128, 0.20) !important; 
        }
        
        .modal-fondo {
          position: fixed;
          top: 0; left: 0; width: 100%; height: 100%;
          background-color: rgba(0, 0, 0, 0.6);
          z-index: 1050;
          display: flex;
          justify-content: center;
          align-items: center;
        }
        .modal-caja {
          background-color: white;
          width: 100%;
          max-width: 500px;
          border-radius: 12px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.2);
          overflow: hidden;
        }
      `}</style>

            {modalAbierto && (
                <div className="modal-fondo">
                    <div className="modal-caja">
                        <div className="bg-dark text-white p-3 d-flex justify-content-between align-items-center">
                            <h5 className="m-0 fw-bold">Editar Producto</h5>
                            <button className="btn btn-sm btn-outline-light" onClick={() => setModalAbierto(false)}>X</button>
                        </div>
                        <div className="p-4">
                            <div className="mb-3">
                                <label className="form-label fw-bold">Codigo del Producto</label>
                                <input type="text" name="codigo" className="form-control" value={productoEditado.codigo} onChange={manejarCambioEdicion} />
                            </div>
                            <div className="mb-3">
                                <label className="form-label fw-bold">Nombre del Producto</label>
                                <input type="text" name="nombre" className="form-control" value={productoEditado.nombre} onChange={manejarCambioEdicion} />
                            </div>
                            <div className="row">
                                <div className="col-6 mb-3">
                                    <label className="form-label fw-bold">Cantidad</label>
                                    <input type="number" name="cantidad" className="form-control" value={productoEditado.cantidad} onChange={manejarCambioEdicion} />
                                </div>
                                <div className="col-6 mb-3">
                                    <label className="form-label fw-bold">Precio </label>
                                    <input type="number" step="0.01" name="precio" className="form-control" value={productoEditado.precio} onChange={manejarCambioEdicion} />
                                </div>
                            </div>
                            <div className="d-flex justify-content-end gap-2 mt-4">
                                <button className="btn btn-secondary" onClick={() => setModalAbierto(false)}>Cancelar</button>
                                <button className="btn btn-success fw-bold" onClick={confirmarYGuardar}>Guardar Cambios</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className="container-fluid m-0 p-0">

                <div className="row m-0 p-4 align-items-center" style={{ borderBottom: '1px solid #e0e0e0', backgroundColor: '#fff' }}>
                    <div className="col-12 col-xl-5 mb-3 mb-xl-0">
                        <h2 className="fw-bold m-0" style={{ color: '#1a1a1a' }}>Inventario Principal</h2>
                        <p className="text-muted m-0">Sincronizado a base de datos real</p>
                    </div>

                    <div className="col-12 col-xl-7">
                        <div className="row g-2 justify-content-xl-end align-items-center">
                            <div className="col-12 col-md-6 col-xl-5">
                                <input type="file" className="form-control w-100" accept=".xlsx" onChange={manejarCambioArchivo} />
                            </div>
                            <div className="col-12 col-md-6 col-xl-auto d-flex gap-2">
                                <button className="btn btn-primary fw-bold flex-grow-1" onClick={subirArchivo}>
                                    Subir Excel
                                </button>
                                <button className="btn btn-success fw-bold flex-grow-1" onClick={descargarExcel}>
                                    Descargar Reporte
                                </button>
                            </div>
                        </div>
                        {mensaje && (
                            <div className="text-end mt-2">
                                <span className={`badge bg-${tipoAlerta === 'success' ? 'success' : 'danger'} py-2 px-3 fs-6`}>
                                    {mensaje}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="p-4">
                    <div className="row mb-4 align-items-center">

                        <div className="col-12 col-md-8 mb-3 mb-md-0">
                            <div className="input-group">
                                <span className="input-group-text bg-white border-end-0">🔍</span>
                                <input
                                    type="text"
                                    className="form-control border-start-0 ps-0 form-control-lg"
                                    placeholder="Buscar producto o selecciona uno de la tabla..."
                                    value={busqueda}
                                    onChange={manejarBusqueda}
                                />
                                <button
                                    className="btn btn-warning fw-bold px-4"
                                    disabled={!productoSeleccionado}
                                    onClick={abrirModalEdicion}
                                    style={{ borderLeft: '1px solid #ccc' }}
                                >
                                    Editar Seleccionado
                                </button>
                            </div>
                        </div>

                        <div className="col-12 col-md-4 text-md-end">
                            <span className="badge bg-dark px-3 py-2 rounded-pill fs-6">
                                Total: {productosFiltrados.length} articulos
                            </span>
                        </div>
                    </div>

                    <div className="table-responsive">
                        <table className="tabla-limpia text-center" style={{ backgroundColor: 'white' }}>
                            <thead>
                                <tr>
                                    <th>Codigo</th>
                                    <th>Nombre del Producto</th>
                                    <th>Cantidad</th>
                                    <th>Precio</th>
                                </tr>
                            </thead>
                            <tbody>
                                {productosFiltrados.length > 0 ? (
                                    productosFiltrados.map((item) => (
                                        <tr
                                            key={item.id}
                                            className={`fila-interactiva ${productoSeleccionado && productoSeleccionado.id === item.id ? 'fila-activa' : ''}`}
                                            onClick={() => seleccionarFila(item)}
                                            style={{ cursor: 'pointer' }}
                                        >
                                            <td className="fw-bold text-dark">{item.codigo}</td>
                                            <td className="text-secondary">{item.nombre}</td>
                                            <td>
                                                <span className={`badge rounded-pill ${item.cantidad < 20 ? 'bg-danger' : 'bg-success'}`} style={{ width: '60px' }}>
                                                    {item.cantidad}
                                                </span>
                                            </td>
                                            <td className="fw-bold text-dark">${item.precio.toFixed(2)}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="4" className="text-muted py-5 text-center">
                                            No se encontraron resultados.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

            </div>
        </>
    )
}

export default App