import { normalizarTexto } from '#lib/texto.js';

export type DatosUsuarioFormulario = {
	nombre: string;
	email: string;
	rol: 'ADMIN' | 'CAJERO' | 'FARMACEUTICO';
	activo: boolean;
};

export type ErroresUsuario = Partial<
	Record<'nombre' | 'email' | 'password' | 'confirmacion' | 'rol', string>
>;

export const ROLES_USUARIO = ['ADMIN', 'CAJERO', 'FARMACEUTICO'] as const;
export type RolUsuario = (typeof ROLES_USUARIO)[number];

function leerTexto(formData: FormData, clave: string): string {
	const valor = formData.get(clave);
	return typeof valor === 'string' ? valor.trim() : '';
}

export function normalizarEmail(email: string): string {
	return email.trim().toLowerCase();
}

export function esEmailValido(email: string): boolean {
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function esRolValido(rol: string): rol is RolUsuario {
	return (ROLES_USUARIO as readonly string[]).includes(rol);
}

export function validarUsuario(formData: FormData): {
	datos: DatosUsuarioFormulario;
	errores: ErroresUsuario;
} {
	const nombre = normalizarTexto(leerTexto(formData, 'nombre'));
	const email = normalizarEmail(leerTexto(formData, 'email'));
	const rolEntrada = leerTexto(formData, 'rol');
	const activo = formData.get('activo') !== 'false';

	const errores: ErroresUsuario = {};

	if (nombre.length < 2 || nombre.length > 100) {
		errores.nombre = 'El nombre debe tener entre 2 y 100 caracteres.';
	}

	if (!email) {
		errores.email = 'El correo es obligatorio.';
	} else if (!esEmailValido(email)) {
		errores.email = 'Ingresa un correo electrónico válido.';
	}

	if (!esRolValido(rolEntrada)) {
		errores.rol = 'Selecciona un rol válido.';
	}

	return {
		datos: {
			nombre,
			email,
			rol: esRolValido(rolEntrada) ? rolEntrada : 'CAJERO',
			activo
		},
		errores
	};
}

export function validarPasswordNueva(formData: FormData): {
	password: string;
	confirmacion: string;
	errores: ErroresUsuario;
} {
	const password =
		typeof formData.get('password') === 'string' ? (formData.get('password') as string) : '';
	const confirmacion =
		typeof formData.get('confirmacion') === 'string'
			? (formData.get('confirmacion') as string)
			: '';
	const errores: ErroresUsuario = {};

	if (password.length < 8 || password.length > 100) {
		errores.password = 'La contraseña debe tener entre 8 y 100 caracteres.';
	}

	if (password !== confirmacion) {
		errores.confirmacion = 'Las contraseñas no coinciden.';
	}

	return { password, confirmacion, errores };
}
