<script lang="ts">
  import SeccionFutura from '#lib/components/SeccionFutura.svelte'
  import { navegacion } from '#lib/config/navegacion.js'
  import type { PageProps } from './$types'

  let { params, data }: PageProps = $props()

  let idSeccion = $derived(params.seccion)
  let seccion = $derived(navegacion.find((item) => item.id === idSeccion))
  let titulo = $derived(seccion?.titulo ?? 'Sección')
</script>

<SeccionFutura {idSeccion} {titulo} usuario={data.usuario} />
