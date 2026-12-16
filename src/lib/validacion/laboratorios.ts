import {
	emailNormalizadoONulo,
	errorEmail,
	errorMaximo,
	errorNombre,
	leerTexto,
	leerTextoNormalizado,
	textoNormalizadoONulo
} from './campos.js';

export type DatosLaboratorio = {
	nombre: string;
	pais: string | null;
	contacto: string | null;
	telefono: string | null;
	email: string | null;
};

export type ErroresLaboratorio = Partial<Record<keyof DatosLaboratorio, string>>;

const TELEFONO_MAXIMO = 30;

export function validarLaboratorio(formData: FormData): {
	datos: DatosLaboratorio;
	errores: ErroresLaboratorio;
} {
	const datos: DatosLaboratorio = {
		nombre: leerTextoNormalizado(formData, 'nombre'),
		pais: textoNormalizadoONulo(formData, 'pais'),
		contacto: textoNormalizadoONulo(formData, 'contacto'),
		telefono: (() => {
			const texto = leerTexto(formData, 'telefono');
			return texto === '' ? null : texto;
		})(),
		email: emailNormalizadoONulo(formData, 'email')
	};

	const errores: ErroresLaboratorio = {};
	const errorNom = errorNombre(datos.nombre);
	const errorTel = errorMaximo(datos.telefono, 'El teléfono', TELEFONO_MAXIMO);
	const errorCorreo = errorEmail(datos.email);

	if (errorNom) errores.nombre = errorNom;
	if (errorTel) errores.telefono = errorTel;
	if (errorCorreo) errores.email = errorCorreo;

	return { datos, errores };
}
