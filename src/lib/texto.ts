export function normalizarTexto(valor: string): string {
	return valor.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function normalizarTextoOpcional(valor: string | null | undefined): string | null {
	if (valor === null || valor === undefined) return null;
	const normalizado = normalizarTexto(valor);
	return normalizado === '' ? null : normalizado;
}

export function formatearTextoVisible(valor: string | null | undefined): string {
	if (!valor) return '';
	const texto = valor.trim();
	if (texto === '') return '';
	return texto.charAt(0).toLocaleUpperCase('es') + texto.slice(1);
}

export function prepararBusqueda(valor: string): string {
	const base = normalizarTexto(valor)
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '');
	return base.replace(/[\\%_]/g, (caracter) => `\\${caracter}`);
}
