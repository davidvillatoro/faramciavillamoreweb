import * as XLSX from 'xlsx'

export type ExportCell = string | number | boolean | null

export type ExportSheet = {
	name: string
	headers: string[]
	rows: ExportCell[][]
}

const TIPO_CSV = 'text/csv; charset=utf-8'
const TIPO_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

function textoSeguro(valor: string): string {
	return valor
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-zA-Z0-9_-]+/g, '_')
		.replace(/_+/g, '_')
		.replace(/^_+|_+$/g, '')
		.toLowerCase()
}

function formatearFechaArchivo(fecha: Date): string {
	const año = fecha.getFullYear()
	const mes = String(fecha.getMonth() + 1).padStart(2, '0')
	const dia = String(fecha.getDate()).padStart(2, '0')
	const hora = String(fecha.getHours()).padStart(2, '0')
	const minuto = String(fecha.getMinutes()).padStart(2, '0')
	return `${año}-${mes}-${dia}_${hora}-${minuto}`
}

export function nombreArchivo(reporte: string, extension: 'csv' | 'xlsx', fecha = new Date()): string {
	const nombreReporte = textoSeguro(reporte) || 'reporte'
	return `${nombreReporte}_${formatearFechaArchivo(fecha)}.${extension}`
}

function normalizarCelda(valor: ExportCell): string | number | boolean {
	if (valor === null || valor === undefined) return ''
	return valor
}

function escaparCsv(valor: ExportCell): string {
	if (valor === null || valor === undefined) return ''
	const texto = String(valor)
	if (/[",\n\r]/.test(texto)) {
		return `"${texto.replace(/"/g, '""')}"`
	}
	return texto
}

export function generarCsv(headers: string[], rows: ExportCell[][]): string {
	const lineas = [headers, ...rows].map((fila) => fila.map((celda) => escaparCsv(celda)).join(','))
	// BOM UTF-8 para compatibilidad con Excel
	return `\uFEFF${lineas.join('\r\n')}`
}

function nombreHojaSeguro(nombre: string, indice: number): string {
	const limpio = nombre.trim().replace(/[\\/?*:[\]]/g, ' ').trim()
	const base = limpio === '' ? `Hoja${indice + 1}` : limpio
	return base.slice(0, 31)
}

export function generarXlsx(hojas: ExportSheet[]): Uint8Array {
	const libro = XLSX.utils.book_new()
	const hojasSeguras = hojas.length > 0 ? hojas : [{ name: 'Reporte', headers: ['Sin datos'], rows: [] }]

	hojasSeguras.forEach((hoja, indice) => {
		const datos = [hoja.headers, ...hoja.rows].map((fila) => fila.map((celda) => normalizarCelda(celda)))
		const worksheet = XLSX.utils.aoa_to_sheet(datos)
		XLSX.utils.book_append_sheet(libro, worksheet, nombreHojaSeguro(hoja.name, indice))
	})

	return XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' }) as Uint8Array
}

export function respuestaCsv(nombre: string, headers: string[], rows: ExportCell[][]): Response {
	const cuerpo = generarCsv(headers, rows)
	return new Response(cuerpo, {
		headers: {
			'Content-Type': TIPO_CSV,
			'Content-Disposition': `attachment; filename="${nombre}"`,
		},
	})
}

export function respuestaXlsx(nombre: string, hojas: ExportSheet[]): Response {
	const cuerpo = generarXlsx(hojas)
	const bytes = new Uint8Array(cuerpo)
	return new Response(bytes, {
		headers: {
			'Content-Type': TIPO_XLSX,
			'Content-Disposition': `attachment; filename="${nombre}"`,
			'Content-Length': String(bytes.byteLength),
		},
	})
}
