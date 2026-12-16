<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Search from 'lucide-svelte/icons/search';
	import X from 'lucide-svelte/icons/x';

	let {
		valor = $bindable(''),
		nombre = 'q',
		placeholder = 'Buscar...',
		etiqueta = 'Buscar',
		minimo = 2,
		retrasoMs = 300
	}: {
		valor?: string;
		nombre?: string;
		placeholder?: string;
		etiqueta?: string;
		minimo?: number;
		retrasoMs?: number;
	} = $props();

	let temporizador: ReturnType<typeof setTimeout> | undefined;

	function construirUrl(termino: string): string {
		const url = new URL(page.url.href);
		if (termino === '') {
			url.searchParams.delete(nombre);
		} else {
			url.searchParams.set(nombre, termino);
		}
		url.searchParams.delete('pagina');
		return `${url.pathname}${url.search}`;
	}

	async function aplicarBusqueda(termino: string): Promise<void> {
		const terminoNormalizado = termino.trim();
		const actual = (page.url.searchParams.get(nombre) ?? '').trim();
		if (terminoNormalizado === actual) return;
		if (terminoNormalizado !== '' && terminoNormalizado.length < minimo) return;

		await goto(construirUrl(terminoNormalizado), {
			replace: true,
			reset: false
		});
	}

	function programarBusqueda(): void {
		clearTimeout(temporizador);
		const termino = valor;
		temporizador = setTimeout(() => {
			void aplicarBusqueda(termino);
		}, retrasoMs);
	}

	function alEscribir(evento: Event): void {
		valor = (evento.currentTarget as HTMLInputElement).value;
		programarBusqueda();
	}

	function limpiar(): void {
		clearTimeout(temporizador);
		valor = '';
		void aplicarBusqueda('');
	}
</script>

<div class="relative w-full">
	<Search
		size={16}
		strokeWidth={1.8}
		class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
		aria-hidden="true"
	/>
	<label class="sr-only" for={nombre}>{etiqueta}</label>
	<input
		id={nombre}
		name={nombre}
		type="search"
		{placeholder}
		value={valor}
		oninput={alEscribir}
		autocomplete="off"
		class="w-full rounded-lg border bg-background py-2 pl-9 pr-9 text-sm outline-none ring-ring transition focus-visible:ring-2"
	/>
	{#if valor !== ''}
		<button
			type="button"
			aria-label="Limpiar búsqueda"
			title="Limpiar búsqueda"
			onclick={limpiar}
			class="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition hover:bg-accent hover:text-accent-foreground"
		>
			<X size={14} strokeWidth={1.8} />
		</button>
	{/if}
</div>
