import { ilike, or, sql, type SQL } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';

function normalizarParaBusqueda(termino: string): string {
	return termino
		.trim()
		.toLowerCase()
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.replace(/[\\%_]/g, (caracter) => `\\${caracter}`);
}

export function prepararPatronBusqueda(termino: string): string {
	const preparado = normalizarParaBusqueda(termino);
	return `%${preparado}%`;
}

export function normalizarTerminoBusqueda(termino: string): string {
	return normalizarParaBusqueda(termino);
}

export function columnaBusquedaNormalizada(columna: PgColumn | SQL): SQL {
	return sql`lower(${columna})`;
}

export function condicionBusquedaFuzzy(columna: PgColumn | SQL, termino: string): SQL | undefined {
	const preparado = normalizarTerminoBusqueda(termino);
	if (preparado === '') return undefined;
	const patron = `%${preparado}%`;
	// Búsqueda segura (sin depender de extensiones). Coincide por minúsculas y también por texto normalizado básico.
	return or(ilike(columna, patron), sql`lower(${columna}) like ${patron}`);
}

export function condicionBusquedaFuzzyVariasColumnas(
	columnas: Array<PgColumn | SQL>,
	termino: string
): SQL | undefined {
	const condiciones = columnas
		.map((columna) => condicionBusquedaFuzzy(columna, termino))
		.filter((condicion): condicion is SQL => condicion !== undefined);
	if (condiciones.length === 0) return undefined;
	return or(...condiciones);
}

export function ordenSimilitudBusqueda(columna: PgColumn | SQL, termino: string): SQL {
	const preparado = normalizarTerminoBusqueda(termino);
	// Orden simple y seguro: primero coincidencias que empiezan por el término.
	return sql`case when lower(${columna}) like ${`${preparado}%`} then 0 else 1 end asc, lower(${columna}) asc`;
}
