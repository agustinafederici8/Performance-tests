# Performance Report — dev.adiumpro.com

**Fecha:** 2026-03-12
**Usuarios testeados:** USER_AR (Argentina), USER_ARUBA (Aruba), USER_HN (Honduras)
**Páginas:** /posts, /courses, /specialties, /products, /events
**Metodología:** Test real con browser autenticado + warm cache (reporte manual) / Lighthouse mobile throttled + cold cache (reportes HTML)

---

## Resumen ejecutivo

El sitio funciona aceptablemente con warm cache (sesión real), pero tiene problemas de performance serios en condiciones reales de primera carga. Los 3 usuarios exhiben el mismo patrón, con USER_AR consistentemente más lento.

---

## Problemas críticos

### 1. LCP catastrófico en primera carga
Lighthouse (cold cache, mobile) mide **15–18 segundos** de LCP. El umbral "bueno" es 2.5s. El sitio depende casi completamente del cache caliente para ser usable.

### 2. CLS severo en /posts (0.41–0.44)
Los tres usuarios tienen Layout Shift muy alto en /posts. Algo se reordena visualmente después de cargar — probablemente contenido dinámico que llega tarde (imágenes sin dimensiones, ads, o el iframe de Google Campaign Manager).

### 3. /api/user-events/track falla al 100%
Falla persistente para los 3 usuarios. Si es analytics/tracking crítico, hay que revisar auth o CORS.

### 4. RSC prefetch abortados en /posts
Los requests `?_rsc=...` que abortan generan ruido de errores y pueden indicar una feature de personalización geográfica inestable.

---

## Métricas por usuario (Lighthouse — cold cache, mobile throttled)

### USER_AR
| Página       | TTFB  | FCP   | LCP     | TBT    | SI     | CLS   | Perf |
|--------------|-------|-------|---------|--------|--------|-------|------|
| /posts       | 857ms | 961ms | 18050ms | 4498ms | 7434ms | 0.412 | 19%  |
| /courses     | 559ms | 885ms | 17481ms | 3227ms | 7577ms | 0.000 | 38%  |
| /specialties | 568ms | 901ms | 16135ms | 2519ms | 5228ms | 0.001 | 42%  |
| /products    | 638ms | 869ms | 16524ms | 3327ms | 5393ms | 0.000 | 41%  |
| /events      | 521ms | 856ms | 16033ms | 3570ms | 5843ms | 0.008 | 40%  |

### USER_ARUBA
| Página       | TTFB  | FCP   | LCP     | TBT    | SI     | CLS   | Perf |
|--------------|-------|-------|---------|--------|--------|-------|------|
| /posts       | 384ms | 966ms | 17174ms | 3665ms | 5028ms | 0.436 | 22%  |
| /courses     | 355ms | 883ms | 16807ms | 3272ms | 7275ms | 0.001 | 39%  |
| /specialties | 348ms | 943ms | 15077ms | 2267ms | 5842ms | 0.074 | 40%  |
| /products    | 363ms | 868ms | 15494ms | 3670ms | 4785ms | 0.000 | 42%  |
| /events      | 368ms | 953ms | 15830ms | 3788ms | 5775ms | 0.008 | 40%  |

### USER_HN
| Página       | TTFB  | FCP   | LCP     | TBT    | SI     | CLS   | Perf |
|--------------|-------|-------|---------|--------|--------|-------|------|
| /posts       | 365ms | 965ms | 16317ms | 3115ms | 5143ms | 0.413 | 23%  |
| /courses     | 348ms | 893ms | 16046ms | 3177ms | 6208ms | 0.000 | 40%  |
| /specialties | 373ms | 892ms | 15241ms | 2354ms | 4667ms | 0.000 | 43%  |
| /products    | 426ms | 867ms | 15353ms | 3383ms | 3547ms | 0.000 | 44%  |
| /events      | 344ms | 959ms | 15883ms | 3236ms | 5717ms | 0.014 | 41%  |

---

## Métricas por usuario (browser real — warm cache)

- **TTFB general:** ~350ms (ARUBA y HN) / 547–763ms (AR en /posts y /events)
- **LCP:** 400–850ms — muy por debajo del umbral de 2500ms
- **DOM Content Loaded:** ~70ms después del LCP — sin recursos bloqueantes pesados
- **JS Heap:** 37–40MB estable en todas las páginas y usuarios — sin memory leaks
- **Transfer total:** ~3KB por página — bundle JS completamente cacheado
- **Recursos por página:** ~49 (27 scripts, 8 fetch, 7 link, 4 XHR, 2 img, 1 iframe)

---

## Diferencias entre metodologías

| Métrica           | Browser real (warm cache) | Lighthouse (cold cache, mobile) |
|-------------------|--------------------------|----------------------------------|
| LCP               | 400–850ms                | 15.000–18.050ms                 |
| Transfer          | ~3KB                     | 1.464–1.810KB                   |
| Requests          | ~49                      | 92–128                          |
| Requests fallidas | Muchas (RSC, Strapi)     | 1 (GA analytics, USER_HN)       |

> Las diferencias se explican por metodología distinta, no por inconsistencia. Ambos resultados son válidos en su contexto.

---

## Accionables

### Alta prioridad

- [ ] **Investigar LCP en cold load.** Revisar las filmstrips de los reportes Lighthouse para identificar qué elemento es el LCP y por qué tarda 15–18s. Probablemente hay un componente que espera datos del servidor antes de renderizar.
- [ ] **Corregir CLS en /posts (0.41–0.44).** Agregar dimensiones fijas a imágenes, evitar que contenido dinámico (ads, RSC, iframe) empuje el layout después del primer paint.
- [ ] **Fixear `/api/user-events/track`.** Falla al 100% en los 3 usuarios. Verificar si el endpoint existe en el entorno `dev`, si requiere autenticación diferente, o si hay un problema de CORS.

### Media prioridad

- [ ] **Investigar TTFB elevado en USER_AR.** USER_AR tiene TTFB 521–857ms vs 344–426ms de los otros usuarios en todas las páginas. Puede ser routing geográfico, un CDN edge diferente para AR, o lógica server-side que tarda más para ese país.
- [ ] **Revisar RSC prefetch abortados en /posts.** Si siempre falla, deshabilitar o corregir la feature de personalización geográfica. Si se cancela porque el usuario navega antes de que termine, puede ser aceptable.

### Baja prioridad

- [ ] **Reducir TBT (2.200–4.500ms en Lighthouse).** El bundle JS bloquea el hilo principal en primera carga. Evaluar code splitting o diferir scripts no críticos. No impacta sesiones con warm cache.
- [ ] **Auditar el iframe de Google Campaign Manager.** Aparece en todas las páginas — validar si es necesario en todas o solo en algunas específicas.
