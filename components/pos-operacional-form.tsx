"use client"

import Image from "next/image";
import { useRef, useState, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, Bus, Calendar, Check, ChevronDown, Clock, FileText, Loader2, LogIn, LogOut, Route, Send, ShieldX, Upload, X } from "lucide-react";
import { VtLockedField, VtNotice, VtStepFooter, vtInputClass, vtPrimaryButtonClass } from "@/components/ui/vt";

type Empleado = {
  id: number;
  nombre: string;
  contrato: string;
  agreement_id: number | null;
  puesto_trabajo: string;
  telefono_movil_laboral: string;
  codigo_pin: string | null;
  documento?: string | null;
};

type Vehiculo = {
  id: number;
  nombre: string;
  matricula: string;
  numero_interno: string;
  modelo: string;
  ultimo_odometro: number;
  conductor: string;
  estado: string;
  contrato?: string;
  tipo_solicitud?: string;
  capacidad_pasajeros?: number;
  tipo_combustible?: string;
  anio_modelo?: string;
};

const ADMIN_PIN = "2039625899";

export default function PosOperacionalForm() {
  const searchParams = useSearchParams();
  const telegramId = searchParams.get("telegram_id");
  const isAdmin = telegramId === ADMIN_PIN;

  // Estados para empleados y vehículos
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [empleadoSeleccionado, setEmpleadoSeleccionado] = useState<Empleado | null>(null);
  const [loadingEmpleados, setLoadingEmpleados] = useState(true);

  const [vehiculoSel, setVehiculoSel] = useState<Vehiculo | null>(null);
  const [loadingVehiculo, setLoadingVehiculo] = useState(false);


  // Token de autenticación (se obtiene de las respuestas de API)
  const [authToken, setAuthToken] = useState<string>("");

  // Nombre del usuario de Telegram (autollenado)
  const [nombreUsuarioTelegram, setNombreUsuarioTelegram] = useState<string>("");
  const [loadingUsuario, setLoadingUsuario] = useState(true);

  // Estado de autorización del usuario
  const [usuarioAutorizado, setUsuarioAutorizado] = useState<boolean | null>(null); // null = cargando, true = autorizado, false = no autorizado
  const [errorAutorizacion, setErrorAutorizacion] = useState<string>("");

  // Estado de envío del formulario
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form
  const [fechaEntrada, setFechaEntrada] = useState("");
  const [fechaSalida, setFechaSalida] = useState("");
  const [kmInicial, setKmInicial] = useState("");
  const [kmFinal, setKmFinal] = useState("");
  const [kmPlaceholder, setKmPlaceholder] = useState("0"); // Placeholder para los campos de KM
  const [observaciones, setObservaciones] = useState("");

  // Archivos
  const planillaInputRef = useRef<HTMLInputElement>(null);
  const [planillaFile, setPlanillaFile] = useState<File | null>(null);
  const [planillaError, setPlanillaError] = useState("");

  // Solo se acepta la planilla en PDF
  const esPdf = (file: File) =>
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

  const handlePlanillaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file && !esPdf(file)) {
      setPlanillaFile(null);
      setPlanillaError("Solo se permiten archivos PDF");
      e.target.value = ""; // permite volver a escoger
      return;
    }
    setPlanillaError("");
    setPlanillaFile(file);
  };

  const quitarPlanilla = () => {
    setPlanillaFile(null);
    setPlanillaError("");
    if (planillaInputRef.current) planillaInputRef.current.value = "";
  };

  // Fecha en el cliente (evita diferencias entre servidor y navegador)
  const [fechaHoy, setFechaHoy] = useState("");
  useEffect(() => {
    const f = new Date().toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" });
    setFechaHoy(f.charAt(0).toUpperCase() + f.slice(1));
  }, []);

  // Combustible
  const [showFuelSection, setShowFuelSection] = useState(false);
  const combustibleInputRef = useRef<HTMLInputElement>(null);
  const [combustibleFiles, setCombustibleFiles] = useState<FileList | null>(null);
  const [tipoCombustible, setTipoCombustible] = useState("");
  const [kmFinalCombustible, setKmFinalCombustible] = useState("");
  const [tanqueoGastos, setTanqueoGastos] = useState(false);
  const [galonesTanqueados, setGalonesTanqueados] = useState("");
  const [totalFacturasCombustible, setTotalFacturasCombustible] = useState("");

  // Gastos
  const [showExpensesSection, setShowExpensesSection] = useState(false);
  const alimentacionInputRef = useRef<HTMLInputElement>(null);
  const hospedajeInputRef = useRef<HTMLInputElement>(null);
  const peajesInputRef = useRef<HTMLInputElement>(null);
  const otrosInputRef = useRef<HTMLInputElement>(null);

  const [alimentacionFiles, setAlimentacionFiles] = useState<FileList | null>(null);
  const [hospedajeFiles, setHospedajeFiles] = useState<FileList | null>(null);
  const [peajesFiles, setPeajesFiles] = useState<FileList | null>(null);
  const [otrosFiles, setOtrosFiles] = useState<FileList | null>(null);

  const [totalFacturaAlimentacion, setTotalFacturaAlimentacion] = useState("");
  const [totalFacturaHospedaje, setTotalFacturaHospedaje] = useState("");
  const [totalFacturaPeajes, setTotalFacturaPeajes] = useState("");
  const [totalFacturaOtros, setTotalFacturaOtros] = useState("");

  // 1. Cargar y validar usuario de Telegram por telegram_id
  useEffect(() => {
    if (!telegramId) {
      setLoadingUsuario(false);
      setUsuarioAutorizado(false);
      setErrorAutorizacion("No se proporcionó un ID de Telegram válido");
      return;
    }

    setLoadingUsuario(true);
    setUsuarioAutorizado(null); // Estado de carga

    fetch(`/api/usuario?telegram_id=${encodeURIComponent(telegramId)}`)
      .then(async (res) => {
        const data = await res.json();

        if (res.ok && data?.nombre) {
          // Conductor encontrado y autorizado
          setNombreUsuarioTelegram(data.nombre);
          setUsuarioAutorizado(true);
          setErrorAutorizacion("");
          console.log("✅ Conductor autorizado:", data.nombre);
        } else if (res.status === 404) {
          // No se encontró un Conductor con ese codigo_pin
          setUsuarioAutorizado(false);
          setErrorAutorizacion("No se encontró un Conductor registrado con este código. Contacta al administrador.");
          console.log("❌ No se encontró Conductor con este codigo_pin");
        } else {
          // Otro error
          setUsuarioAutorizado(false);
          setErrorAutorizacion(data?.error || "Error al validar usuario");
          console.error("❌ Error validando usuario:", data?.error);
        }
      })
      .catch((err) => {
        console.error("❌ Error de conexión:", err);
        setUsuarioAutorizado(false);
        setErrorAutorizacion("Error de conexión. Intenta nuevamente.");
      })
      .finally(() => setLoadingUsuario(false));
  }, [telegramId]);

  // 2. Cargar lista de empleados al iniciar
  useEffect(() => {
    setLoadingEmpleados(true);
    fetch("/api/empleados")
      .then((res) => res.json())
      .then((data) => {
        if (data?.empleados) {
          setEmpleados(data.empleados);
        }
        // Guardar el token para uso posterior
        if (data?.token) {
          setAuthToken(data.token);
        }
      })
      .catch((err) => console.error("Error cargando empleados:", err))
      .finally(() => setLoadingEmpleados(false));
  }, []);

  // 3. Cuando se carga el nombre del usuario y la lista de empleados,
  //    auto-seleccionar el empleado que coincida con el nombre
  useEffect(() => {
    if (loadingUsuario || loadingEmpleados || !nombreUsuarioTelegram || empleados.length === 0) {
      return;
    }

    // Normalizar para comparación
    const normalize = (str: string) =>
      str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

    const nombreNormalizado = normalize(nombreUsuarioTelegram);

    // Buscar empleado por nombre
    const empleadoEncontrado = empleados.find(
      (emp) => normalize(emp.nombre) === nombreNormalizado
    );

    if (empleadoEncontrado) {
      // Auto-seleccionar el empleado
      setEmpleadoSeleccionado(empleadoEncontrado);
    } else {
      console.warn(
        `No se encontró empleado con nombre: "${nombreUsuarioTelegram}"`
      );
    }
  }, [nombreUsuarioTelegram, empleados, loadingUsuario, loadingEmpleados]);

  // 4. Cuando se tiene telegram_id, cargar el vehículo asignado (solo para conductores)
  useEffect(() => {
    if (!telegramId || isAdmin) {
      return;
    }

    if (loadingVehiculo) {
      console.log("⏳ Ya se está cargando el vehículo, esperando...");
      return;
    }

    console.log("🚗 Iniciando carga de vehículo para telegram_id:", telegramId);
    setLoadingVehiculo(true);

    fetch(`/api/vehiculo-asignado?telegram_id=${encodeURIComponent(telegramId)}`)
      .then((res) => res.json())
      .then((data) => {
        console.log("📦 Respuesta del API vehiculo-asignado:", data);

        if (data?.vehiculo) {
          console.log("✅ Vehículo encontrado:", data.vehiculo);
          setVehiculoSel(data.vehiculo);
          // Usar el último odómetro solo como placeholder (no auto-llenar)
          if (data.vehiculo.ultimo_odometro) {
            setKmPlaceholder(String(data.vehiculo.ultimo_odometro));
            console.log("📊 Odómetro configurado:", data.vehiculo.ultimo_odometro);
          }
        } else if (data?.error) {
          console.error("❌ Error obteniendo vehículo asignado:", data.error);
          alert(`No se pudo cargar el vehículo: ${data.error}`);
        }

        // Actualizar token si viene uno nuevo
        if (data?.token) {
          setAuthToken(data.token);
          console.log("🔑 Token actualizado");
        }
      })
      .catch((err) => {
        console.error("❌ Error cargando vehículo asignado:", err);
        alert("Error al cargar el vehículo asignado. Por favor recarga la página.");
      })
      .finally(() => {
        setLoadingVehiculo(false);
        console.log("✅ Finalizada carga de vehículo");
      });
  }, [telegramId]);


  // Función para convertir archivo a base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        // Extraer solo el contenido base64 sin el prefijo "data:application/pdf;base64,"
        const result = reader.result as string;
        const base64 = result.split(",")[1];
        resolve(base64);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Prevenir múltiples envíos
    if (isSubmitting) {
      console.log("⚠️ Formulario ya está siendo enviado, ignorando click");
      return;
    }

    // Validaciones básicas
    if (!empleadoSeleccionado) {
      alert("Por favor selecciona un empleado");
      return;
    }

    if (!vehiculoSel) {
      alert("Por favor selecciona un vehículo");
      return;
    }

    if (!fechaEntrada || !fechaSalida) {
      alert("Por favor completa las fechas de entrada y salida");
      return;
    }

    // Validar que la fecha de entrada no sea mayor que la de salida
    const entrada = new Date(fechaEntrada);
    const salida = new Date(fechaSalida);

    if (entrada > salida) {
      alert("La fecha de entrada no puede ser mayor que la fecha de salida");
      return;
    }

    if (!authToken) {
      alert("Token de autenticación no disponible. Recarga la página.");
      return;
    }

    // Formatear fechas al formato requerido por Odoo: "YYYY-MM-DD HH:MM:SS"
    // Sumar 5 horas para compensar la diferencia de zona horaria
    const formatDateTime = (isoString: string) => {
      if (!isoString) return "";

      // Parsear la fecha y hora ingresada por el usuario
      const [date, time] = isoString.split("T");
      const timeFormatted = time || "00:00";

      // Crear objeto Date con la fecha y hora ingresada
      const dateTime = new Date(`${date}T${timeFormatted}:00`);

      // Sumar 5 horas (5 * 60 * 60 * 1000 milisegundos)
      dateTime.setTime(dateTime.getTime() + (5 * 60 * 60 * 1000));

      // Formatear al formato de Odoo: YYYY-MM-DD HH:MM:SS
      const year = dateTime.getFullYear();
      const month = String(dateTime.getMonth() + 1).padStart(2, '0');
      const day = String(dateTime.getDate()).padStart(2, '0');
      const hours = String(dateTime.getHours()).padStart(2, '0');
      const minutes = String(dateTime.getMinutes()).padStart(2, '0');
      const seconds = String(dateTime.getSeconds()).padStart(2, '0');

      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    };

    // Calcular km recorridos
    const kmStart = kmInicial ? parseFloat(kmInicial) : 0;
    const kmEnd = kmFinal ? parseFloat(kmFinal) : 0;
    const kmTraveled = kmEnd - kmStart;

    // Convertir PDF a base64 si existe
    let pdfBase64: string | false = false;
    if (planillaFile && !esPdf(planillaFile)) {
      alert("Solo se permiten archivos PDF");
      return;
    }
    if (planillaFile) {
      try {
        pdfBase64 = await fileToBase64(planillaFile);
      } catch (error) {
        console.error("Error al convertir PDF a base64:", error);
        alert("Error al procesar el archivo PDF");
        setIsSubmitting(false);
        return;
      }
    }

    // Preparar body en formato Odoo
    const body = {
      token: authToken,
      employee_id: empleadoSeleccionado.id,
      conductor: empleadoSeleccionado.nombre,
      vehicle_id: vehiculoSel.id,
      agreement_id: empleadoSeleccionado.agreement_id || 36, // Usar agreement_id del empleado o valor por defecto

      check_in: formatDateTime(fechaEntrada),
      check_out: formatDateTime(fechaSalida),

      lunch_hour: 1.0,
      km_start: kmStart,
      km_end: kmEnd,
      km_traveled: kmTraveled,
      cost_id: observaciones || "",

      fuel_type: tipoCombustible || "diesel",
      fuel: false, // booleano, no PDF
      fuel_value: showFuelSection && totalFacturasCombustible ? parseFloat(totalFacturasCombustible) : 0,
      fuel_expenses: showFuelSection && tanqueoGastos,
      km_fuel: showFuelSection && kmFinalCombustible ? parseFloat(kmFinalCombustible) : kmEnd,
      gallons: showFuelSection && galonesTanqueados ? parseFloat(galonesTanqueados) : 0,

      feeding_value: showExpensesSection && totalFacturaAlimentacion ? parseFloat(totalFacturaAlimentacion) : 0,
      feeding: showExpensesSection && !!totalFacturaAlimentacion,
      lodging_value: showExpensesSection && totalFacturaHospedaje ? parseFloat(totalFacturaHospedaje) : 0,
      lodging: showExpensesSection && !!totalFacturaHospedaje,
      tolls_value: showExpensesSection && totalFacturaPeajes ? parseFloat(totalFacturaPeajes) : 0,
      tolls: showExpensesSection && !!totalFacturaPeajes,
      others_value: showExpensesSection && totalFacturaOtros ? parseFloat(totalFacturaOtros) : 0,
      others: showExpensesSection && !!totalFacturaOtros,

      observations: observaciones || "",
      notes: observaciones || "",

      // Archivo adjunto (PDF o JPG)
      attachment: pdfBase64,
      attachment_filename: planillaFile?.name || false,
      type_file: planillaFile?.type || false,

      // Campos adicionales, solo para Elasticsearch (no forman parte del payload de Odoo)
      telegram_id: empleadoSeleccionado.codigo_pin || "",
      cedula: empleadoSeleccionado.documento || "",
      telefono: empleadoSeleccionado.telefono_movil_laboral || "",
      contrato_empleado: empleadoSeleccionado.contrato || "",
      vehiculo: vehiculoSel.nombre || "",
      placa: vehiculoSel.matricula || "",
      numero_interno: vehiculoSel.numero_interno || "",
      modelo: vehiculoSel.anio_modelo || "",
      combustible: vehiculoSel.tipo_combustible || "",
      contrato_vehiculo: vehiculoSel.contrato || "",
    };

    // Bloquear el botón de envío
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/guardar-posoperacional", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const result = await res.json();

      if (res.ok) {
        alert("Formulario enviado correctamente a Odoo");
        window.location.reload();
      } else {
        alert(`Error al guardar: ${result.error || "Error desconocido"}`);
        console.error("Error details:", result);
      }
    } catch (error) {
      console.error("Error en submit:", error);
      alert("Error al enviar el formulario");
    } finally {
      // Siempre desbloquear el botón (excepto si se recarga la página)
      setIsSubmitting(false);
    }
  };

  // Encabezado común (logo + franja azul)
  const encabezado = (
    <>
      <header className="flex items-center justify-between border-b border-[#e4e5ee] bg-white px-4 py-2.5">
        <Image src="/viacotur 3.png" width={125} height={52} alt="Viacotur S.A. – Transporte especial y de carga" priority className="h-[52px] w-auto" />
        <span className="rounded-full bg-vt-soft px-2.5 py-1.5 text-xs font-semibold text-vt-navy">Pos-operacional</span>
      </header>
      <section className="flex flex-col gap-1 bg-vt-navy px-5 pb-[18px] pt-4 text-white">
        {fechaHoy && <span className="text-[13px] text-vt-lavender">{fechaHoy}</span>}
        <h1 className="font-display text-2xl font-extrabold leading-tight">Registro pos-operacional</h1>
        <p className="text-[13px] text-vt-lavender">Sistema de control operativo</p>
        {isAdmin && usuarioAutorizado && (
          <span className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-vt-accent px-3 py-1 text-xs font-bold text-vt-navy">
            Modo administrador
          </span>
        )}
      </section>
    </>
  );

  const contenedor = "mx-auto flex min-h-[var(--tg-viewport-stable-height,100dvh)] w-full max-w-md flex-col bg-vt-bg sm:shadow-lg";
  const tarjeta = "rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(12,0,62,.06)]";

  // Pantalla de carga mientras se valida el usuario
  if (loadingUsuario) {
    return (
      <div className={contenedor}>
        {encabezado}
        <div className="p-4">
          <div className={`${tarjeta} flex flex-col items-center gap-3 p-8 text-center`}>
            <Loader2 className="h-8 w-8 animate-spin text-vt-navy" aria-hidden="true" />
            <h2 className="text-[15px] font-semibold text-vt-ink">Validando acceso...</h2>
            <p className="text-sm text-vt-muted">Verificando que estés registrado como empleado en el sistema</p>
          </div>
        </div>
      </div>
    );
  }

  // Pantalla de acceso denegado si el usuario no está autorizado
  if (usuarioAutorizado === false) {
    return (
      <div className={contenedor}>
        {encabezado}
        <div className="p-4">
          <div className={`${tarjeta} flex flex-col items-center gap-3 p-6 text-center`}>
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">
              <ShieldX className="h-8 w-8" aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-extrabold text-vt-ink">Acceso denegado</h2>
            <p className="text-[15px] leading-snug text-vt-body">
              {errorAutorizacion || "No tienes permiso para acceder a este formulario."}
            </p>
            {telegramId && (
              <p className="rounded-lg bg-vt-bg px-2.5 py-1 text-xs text-vt-muted">ID: {telegramId}</p>
            )}
            <div className="flex w-full items-start gap-2.5 rounded-xl bg-vt-warnbg px-3.5 py-3 text-left">
              <AlertTriangle className="mt-px h-[18px] w-[18px] shrink-0 text-vt-warn" aria-hidden="true" />
              <div className="text-xs leading-snug text-vt-warntext">
                <p className="font-semibold text-[#7a2a08]">¿Crees que esto es un error?</p>
                <p className="mt-1">
                  Contacta al administrador para verificar que tu código PIN de Telegram
                  esté correctamente registrado en el sistema de empleados.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const kmRecorridos =
    kmInicial && kmFinal && parseFloat(kmFinal) > parseFloat(kmInicial)
      ? (parseFloat(kmFinal) - parseFloat(kmInicial)).toFixed(1)
      : null;
  const fechasInvalidas = fechaEntrada && fechaSalida && new Date(fechaEntrada) > new Date(fechaSalida);
  const iniciales = (nombre: string) =>
    nombre.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

  // Selector de conductor (modo administrador)
  const seleccionarConductor = (id: string) => {
    const found = empleados.find((emp) => emp.id.toString() === id);
    setEmpleadoSeleccionado(found || null);
    setVehiculoSel(null);
    setKmPlaceholder("0");
    if (found?.codigo_pin) {
      setLoadingVehiculo(true);
      fetch(`/api/vehiculo-asignado?telegram_id=${encodeURIComponent(found.codigo_pin)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data?.vehiculo) {
            setVehiculoSel(data.vehiculo);
            if (data.vehiculo.ultimo_odometro) setKmPlaceholder(String(data.vehiculo.ultimo_odometro));
          }
          if (data?.token) setAuthToken(data.token);
        })
        .catch((err) => console.error("Error cargando vehículo del conductor:", err))
        .finally(() => setLoadingVehiculo(false));
    }
  };

  return (
    <div className={contenedor}>
      {encabezado}

      <form onSubmit={handleSubmit} className="flex min-w-0 flex-1 flex-col px-4 pt-4">
        <div className="flex flex-col gap-3.5">
        {/* Información del Personal */}
        <TituloSeccion>Información del personal</TituloSeccion>
        <div className={`${tarjeta} flex flex-col gap-4`}>
          {isAdmin ? (
            <div>
              <label htmlFor="conductor" className="mb-2 block text-sm font-semibold text-vt-ink">Empleado</label>
              <div className="relative">
                <select
                  id="conductor"
                  value={empleadoSeleccionado?.id?.toString() || ""}
                  onChange={(e) => seleccionarConductor(e.target.value)}
                  className={`${vtInputClass} appearance-none pr-10`}
                  disabled={loadingEmpleados}
                >
                  <option value="">{loadingEmpleados ? "Cargando conductores..." : "— Selecciona un conductor —"}</option>
                  {empleados
                    .filter((emp) => emp.puesto_trabajo === "Conductor")
                    .map((emp) => (
                      <option key={emp.id} value={emp.id.toString()}>
                        {emp.nombre}
                      </option>
                    ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-4 h-[18px] w-[18px] text-vt-muted" aria-hidden="true" />
              </div>
              {empleadoSeleccionado && (
                <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-vt-ok">
                  <Check className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden="true" />
                  Conductor seleccionado
                </p>
              )}
            </div>
          ) : empleadoSeleccionado ? (
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-vt-navy font-display text-lg font-bold text-white">
                {iniciales(empleadoSeleccionado.nombre)}
              </div>
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-xs font-medium text-vt-muted">Empleado</span>
                <span className="break-words text-base font-bold text-vt-ink">{empleadoSeleccionado.nombre}</span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-vt-ok">
                  <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.6} aria-hidden="true" />
                  Usuario validado desde Telegram
                </span>
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="empleado" className="mb-2 block text-sm font-semibold text-vt-ink">Empleado</label>
              <VtLockedField
                id="empleado"
                value={loadingEmpleados ? "Cargando empleados..." : "No se encontró empleado"}
              />
            </div>
          )}

          {/* Contrato (read-only, se llena automáticamente) */}
          <div>
            <label htmlFor="contrato" className="mb-2 block text-sm font-semibold text-vt-ink">Contrato</label>
            <VtLockedField id="contrato" value={empleadoSeleccionado?.contrato || ""} placeholder="Se llenará automáticamente" />
          </div>
        </div>

        {/* Información del Vehículo */}
        <TituloSeccion>Información del vehículo</TituloSeccion>
        <div className={`${tarjeta} flex flex-col gap-4`}>
          <div>
            <span className="mb-2 block text-sm font-semibold text-vt-ink">Vehículo asignado</span>
            {loadingVehiculo ? (
              <div className="flex items-center gap-2 py-2 text-sm text-vt-muted">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Cargando vehículo asignado...
              </div>
            ) : vehiculoSel ? (
              <>
                <div className="flex items-center gap-3 rounded-xl border-[1.5px] border-[#e2dff3] bg-[#f4f2fc] p-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-vt-navy text-white">
                    <Bus className="h-[22px] w-[22px]" aria-hidden="true" />
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-base font-bold tracking-wide text-vt-ink">{vehiculoSel.matricula}</span>
                    <span className="break-words text-[13px] text-vt-muted">
                      {vehiculoSel.nombre.split("/").slice(0, 2).join("/")} · N.º interno {vehiculoSel.numero_interno}
                    </span>
                  </span>
                </div>
                {vehiculoSel.ultimo_odometro ? (
                  <p className="mt-2 text-xs font-semibold text-vt-ok">
                    Último odómetro registrado: {vehiculoSel.ultimo_odometro} km
                  </p>
                ) : null}
              </>
            ) : (
              <VtLockedField
                id="vehiculo"
                value={isAdmin && !empleadoSeleccionado ? "Selecciona primero un conductor" : "No hay vehículo asignado"}
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <CampoKm id="km-inicial" label="KM inicial" value={kmInicial} onChange={setKmInicial} placeholder={kmPlaceholder} />
            <CampoKm id="km-final" label="KM final" value={kmFinal} onChange={setKmFinal} placeholder={kmPlaceholder} />
          </div>

          {kmRecorridos && (
            <div className="flex items-center gap-2.5 rounded-xl bg-vt-okbg px-3.5 py-3 text-sm text-vt-oktext">
              <Route className="h-[18px] w-[18px] shrink-0 text-vt-ok" aria-hidden="true" />
              <span>
                <strong>KM recorridos:</strong> {kmRecorridos} km
              </span>
            </div>
          )}
        </div>

        {/* Fechas y Horarios */}
        <TituloSeccion>Fechas y horarios</TituloSeccion>
        <div className={`${tarjeta} flex flex-col gap-4`}>
          <CampoFechaHora
            titulo="Entrada"
            icono={<LogIn className="h-4 w-4" aria-hidden="true" />}
            valor={fechaEntrada}
            onChange={setFechaEntrada}
          />
          <CampoFechaHora
            titulo="Salida"
            icono={<LogOut className="h-4 w-4" aria-hidden="true" />}
            valor={fechaSalida}
            onChange={setFechaSalida}
          />

          {/* Validación visual de fechas */}
          {fechasInvalidas && (
            <VtNotice tone="error">La fecha de entrada no puede ser mayor que la fecha de salida</VtNotice>
          )}
        </div>

        {/* Servicios y Verificaciones */}
        {/* <SectionCard title="Servicios y Verificaciones" icon={FileText} tone="bg-amber-50"> */}
          {/* <div className="space-y-6"> */}
            {/* Planilla */}
            {/* <div> */}
              {/* <label className="mb-1 block text-sm">Planilla de Servicios</label>
              <div className="flex items-center gap-2">
                <input
                  type="file"
                  ref={planillaInputRef}
                  onChange={(e) => setPlanillaFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <Button type="button" variant="outline" onClick={() => planillaInputRef.current?.click()}>
                  Seleccionar archivo
                </Button>
                <div className="flex-1 truncate rounded-md border bg-slate-50 px-3 py-2 text-sm text-slate-500">
                  {planillaFile ? planillaFile.name : "Ningún archivo seleccionado"} */}
                {/* </div> */}
              {/* </div> */}
            {/* </div> */}

            {/* Toggles */}
            {/* <div className="grid gap-4 md:grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl bg-sky-50 p-3">
                <Checkbox id="chkComb" checked={showFuelSection} onCheckedChange={(v) => setShowFuelSection(Boolean(v))} />
                <label htmlFor="chkComb" className="select-none text-sm flex items-center gap-2">
                  <Fuel className="h-4 w-4" />
                  ¿Tanqueaste Combustible?
                </label>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-3">
                <Checkbox
                  id="chkGastos"
                  checked={showExpensesSection}
                  onCheckedChange={(v) => setShowExpensesSection(Boolean(v))}
                />
                <label htmlFor="chkGastos" className="select-none text-sm flex items-center gap-2">
                  <HandCoins className="h-4 w-4" />
                  ¿Tienes Gastos Operacionales?
                </label>
              </div>
            </div> */}

            {/* Combustible */}
            {/* {showFuelSection && (
              <div className="space-y-5 rounded-xl border border-sky-200 bg-sky-100 p-4">
                <h3 className="text-sm font-semibold text-sky-800">COMBUSTIBLES</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm">Tipo de Combustible</label>
                    <Input value={tipoCombustible} onChange={(e) => setTipoCombustible(e.target.value)} placeholder="Diesel, Gasolina..." />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm">KM Final</label>
                    <Input value={kmFinalCombustible} onChange={(e) => setKmFinalCombustible(e.target.value)} placeholder="125286" />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Checkbox id="tanqueoGastos" checked={tanqueoGastos} onCheckedChange={(v) => setTanqueoGastos(Boolean(v))} />
                  <label htmlFor="tanqueoGastos" className="text-sm">¿Tanqueo para gastos operacionales?</label>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm">Galones/m³ tanqueados</label>
                    <Input value={galonesTanqueados} onChange={(e) => setGalonesTanqueados(e.target.value)} placeholder="11.286" />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm">Valor total facturas combustible</label>
                    <Input value={totalFacturasCombustible} onChange={(e) => setTotalFacturasCombustible(e.target.value)} placeholder="98625" />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-sm">Facturas de Combustible</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      multiple
                      ref={combustibleInputRef}
                      onChange={(e) => setCombustibleFiles(e.target.files)}
                      className="hidden"
                    />
                    <Button type="button" variant="outline" onClick={() => combustibleInputRef.current?.click()}>
                      Seleccionar archivo
                    </Button>
                    <div className="flex-1 truncate rounded-md border bg-slate-50 px-3 py-2 text-sm text-slate-500">
                      {getFileNames(combustibleFiles)}
                    </div>
                  </div>
                </div>
              </div>
            )} */}

            {/* Gastos Operacionales */}
            {/* {showExpensesSection && (
              <div className="space-y-5 rounded-xl border border-emerald-200 bg-sky-100 p-4">
                <h3 className="text-sm font-semibold text-emerald-800">GASTOS OPERACIONALES PARA REEMBOLSO</h3>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm">Valor total facturas alimentación</label>
                    <Input value={totalFacturaAlimentacion} onChange={(e) => setTotalFacturaAlimentacion(e.target.value)} placeholder="98625" />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm">Facturas alimentación</label>
                    <div className="flex items-center gap-2">
                      <input type="file" multiple ref={alimentacionInputRef} onChange={(e) => setAlimentacionFiles(e.target.files)} className="hidden" />
                      <Button type="button" variant="outline" onClick={() => alimentacionInputRef.current?.click()}>
                        Seleccionar archivo
                      </Button>
                      <div className="flex-1 truncate rounded-md border bg-slate-50 px-3 py-2 text-sm text-slate-500">
                        {getFileNames(alimentacionFiles)}
                      </div>
                    </div>
                  </div>
                </div> */}

                {/* <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm">Valor total facturas hospedaje</label>
                    <Input value={totalFacturaHospedaje} onChange={(e) => setTotalFacturaHospedaje(e.target.value)} placeholder="98625" />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm">Facturas hospedaje</label>
                    <div className="flex items-center gap-2">
                      <input type="file" multiple ref={hospedajeInputRef} onChange={(e) => setHospedajeFiles(e.target.files)} className="hidden" />
                      <Button type="button" variant="outline" onClick={() => hospedajeInputRef.current?.click()}>
                        Seleccionar archivo
                      </Button>
                      <div className="flex-1 truncate rounded-md border bg-slate-50 px-3 py-2 text-sm text-slate-500">
                        {getFileNames(hospedajeFiles)}
                      </div>
                    </div>
                  </div>
                </div> */}

                {/* <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm">Valor total facturas peajes</label>
                    <Input value={totalFacturaPeajes} onChange={(e) => setTotalFacturaPeajes(e.target.value)} placeholder="98625" />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm">Facturas peajes</label>
                    <div className="flex items-center gap-2">
                      <input type="file" multiple ref={peajesInputRef} onChange={(e) => setPeajesFiles(e.target.files)} className="hidden" />
                      <Button type="button" variant="outline" onClick={() => peajesInputRef.current?.click()}>
                        Seleccionar archivo
                      </Button>
                      <div className="flex-1 truncate rounded-md border bg-slate-50 px-3 py-2 text-sm text-slate-500">
                        {getFileNames(peajesFiles)}
                      </div>
                    </div>
                  </div>
                </div> */}

                {/* <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm">Valor total otros imprevistos</label>
                    <Input value={totalFacturaOtros} onChange={(e) => setTotalFacturaOtros(e.target.value)} placeholder="98625" />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm">Facturas otros imprevistos</label>
                    <div className="flex items-center gap-2">
                      <input type="file" multiple ref={otrosInputRef} onChange={(e) => setOtrosFiles(e.target.files)} className="hidden" />
                      <Button type="button" variant="outline" onClick={() => otrosInputRef.current?.click()}>
                        Seleccionar archivo
                      </Button>
                      <div className="flex-1 truncate rounded-md border bg-slate-50 px-3 py-2 text-sm text-slate-500">
                        {getFileNames(otrosFiles)}
                      </div>
                    </div>
                  </div>
                </div>
              </div> */}
            {/* )} */}
          {/* </div> */}
        {/* </SectionCard> */}

        {/* Planilla de Servicios (solo PDF) */}
        <TituloSeccion>Planilla de servicios</TituloSeccion>
        <div className={`${tarjeta} flex flex-col gap-3`}>
          <span className="text-sm font-semibold text-vt-ink">Cargar planilla (solo PDF)</span>
          <input
            type="file"
            accept=".pdf,application/pdf"
            ref={planillaInputRef}
            onChange={handlePlanillaChange}
            className="hidden"
          />
          {planillaFile && (
            <div className="flex items-center gap-3 rounded-xl bg-vt-okbg p-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-white text-vt-ok">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-sm font-semibold text-vt-oktext">{planillaFile.name}</span>
                <span className="text-xs text-vt-oktext">{(planillaFile.size / 1024).toFixed(1)} KB</span>
              </span>
              <button
                type="button"
                onClick={quitarPlanilla}
                aria-label="Quitar archivo"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-vt-oktext active:bg-white/60"
              >
                <X className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            </div>
          )}
          {planillaError && <VtNotice tone="error">{planillaError}</VtNotice>}
          <button
            type="button"
            onClick={() => planillaInputRef.current?.click()}
            className="flex h-[50px] items-center justify-center gap-2 rounded-xl border-[1.5px] border-vt-line bg-white text-[15px] font-semibold text-vt-navy active:bg-vt-bg"
          >
            <Upload className="h-[18px] w-[18px]" aria-hidden="true" />
            {planillaFile ? "Cambiar PDF" : "Seleccionar PDF"}
          </button>
        </div>

        {/* Observaciones */}
        <TituloSeccion>Observaciones</TituloSeccion>
        <div className={tarjeta}>
          <textarea
            aria-label="Observaciones"
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            placeholder="Ingrese sus observaciones aquí..."
            rows={4}
            className="w-full resize-none rounded-xl border-[1.5px] border-vt-line p-3 text-base text-vt-ink outline-none focus:border-vt-navy focus:ring-2 focus:ring-vt-navy/15"
          />
        </div>
        </div>

        {/* Enviar */}
        <div className="mt-auto">
          <VtStepFooter>
            <button type="submit" className={vtPrimaryButtonClass} disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden="true" />
                  Enviando...
                </>
              ) : (
                <>
                  Enviar
                  <Send className="h-[18px] w-[18px]" aria-hidden="true" />
                </>
              )}
            </button>
          </VtStepFooter>
        </div>
      </form>
    </div>
  );
}

// ─── Piezas visuales ─────────────────────────────────────────────────────────

function TituloSeccion({ children }: { children: React.ReactNode }) {
  return <h2 className="px-1 pt-1 text-xs font-bold uppercase tracking-wider text-vt-muted">{children}</h2>;
}

function CampoKm({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-vt-ink">{label}</label>
      <div className="flex h-[50px] items-center gap-1.5 rounded-xl border-[1.5px] border-vt-line bg-white px-3 focus-within:border-vt-navy focus-within:ring-2 focus-within:ring-vt-navy/15">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full min-w-0 flex-1 bg-transparent text-[17px] font-semibold text-vt-ink outline-none placeholder:font-normal placeholder:text-vt-muted"
        />
        <span className="text-[13px] font-medium text-vt-muted">km</span>
      </div>
    </div>
  );
}

/** Fecha + hora en un solo valor "YYYY-MM-DDTHH:MM" (mismo formato que antes). */
function CampoFechaHora({
  titulo,
  icono,
  valor,
  onChange,
}: {
  titulo: string;
  icono: React.ReactNode;
  valor: string;
  onChange: (v: string) => void;
}) {
  const [fecha, hora] = [valor.split("T")[0] || "", valor.split("T")[1] || ""];
  const caja =
    "flex h-[50px] min-w-0 items-center gap-2 rounded-xl border-[1.5px] border-vt-line bg-white px-3 focus-within:border-vt-navy focus-within:ring-2 focus-within:ring-vt-navy/15";
  return (
    <div>
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-vt-ink">
        {icono}
        {titulo}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className={caja}>
          <Calendar className="h-4 w-4 shrink-0 text-vt-muted" aria-hidden="true" />
          <input
            type="date"
            aria-label={`Fecha de ${titulo.toLowerCase()}`}
            value={fecha}
            onChange={(e) => onChange(e.target.value ? `${e.target.value}T${hora}` : "")}
            className="w-full min-w-0 flex-1 bg-transparent text-base text-vt-ink outline-none"
          />
        </div>
        <div className={caja}>
          <Clock className="h-4 w-4 shrink-0 text-vt-muted" aria-hidden="true" />
          <input
            type="time"
            aria-label={`Hora de ${titulo.toLowerCase()}`}
            value={hora}
            onChange={(e) => onChange(fecha ? `${fecha}T${e.target.value}` : `T${e.target.value}`)}
            className="w-full min-w-0 flex-1 bg-transparent text-base text-vt-ink outline-none"
          />
        </div>
      </div>
    </div>
  );
}
