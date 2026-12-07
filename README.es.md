<p align="center">
  <img src="assets/logo.svg" alt="pricehawk" width="360">
</p>

<p align="center">
  <b>Un equipo de agentes de IA open source para vendedores de e-commerce.</b><br>
  Vigila a tu competencia, protege tus márgenes cuando el proveedor cambia precios y encuentra productos que vale la pena vender.<br>
  Corre en tu compu, con el plan de Claude que ya pagas.
</p>

<p align="center"><a href="README.md">English</a></p>

<p align="center">
  <img src="assets/tour.gif" alt="Recorrido por el dashboard de Pricehawk" width="900">
  <br>
  <sub>Datos reales: cuatro tiendas Shopify públicas (1.993 productos) vigiladas durante dos días en diciembre de 2026.</sub>
</p>

---

Vender online significa revisar una docena de pestañas cada mañana. ¿La competencia bajó precios? ¿Mi proveedor de AliExpress subió el costo sin avisar? ¿Este producto todavía deja ganancia después del envío, las comisiones y los anuncios? ¿Qué está vendiendo todo el mundo de repente?

**Pricehawk hace esas revisiones por ti.** Un equipo pequeño de agentes trabaja con un horario, detecta qué cambió y te escribe un resumen corto con lo primero que tienes que arreglar. Tú tienes el control: nunca cambia tu tienda ni compra nada.

```bash
npx pricehawk demo
```

Eso abre el dashboard con tres semanas de actividad de tres tiendas ficticias. No necesitas tienda, API key ni configuración.

## El equipo

| | Agente | Qué hace |
|---|---|---|
| 🕵️ | **Spy** | Descarga los catálogos de la competencia y avisa de productos nuevos, bajadas y subidas de precio, agotados, reabastecidos, productos retirados y descuentos falsos ("antes $69"). |
| 🛡️ | **Margin Guard** | Revisa el precio y el stock de tu proveedor, recalcula tu ganancia real después de envío, comisiones y anuncios, y te dice a qué precio vender cuando el margen cae por debajo de tu mínimo. |
| 🔭 | **Scout** | Encuentra productos que tu competencia ya está validando: los venden varias tiendas, se agotan, se reabastecen, suben de precio. Con Claude, además juzga si encajan con tu nicho y sugiere precio y siguiente paso. |
| 📰 | **Brief** | Lo convierte todo en una nota corta que empieza por el problema más caro. |
| 🦅 | **Planner** | Decide el siguiente paso cada minuto: qué tienda revisar, qué proveedor volver a mirar, cuándo buscar productos y cuándo escribir. |

### Lo que detectó en sus dos primeros días

Vigilando a Satechi, Spigen, ESR y Mous (1.993 productos), Pricehawk reportó:

- **Subidas de precio:** Satechi subió una base de carga Qi2 de $90.99 a $129.99 (+43%) y un cargador de escritorio de 240W de $119.99 a $149.99 (+25%).
- **Bajadas de precio:** tres productos de Satechi bajaron entre 20 y 25%, entre ellos un teclado de $119.99 a $95.99.
- **Agotados y reposiciones** en Spigen, Satechi y Mous, descartando los cambios de stock de pocas horas.
- **Oportunidades** que encontró el Scout, cada una con precio objetivo y siguiente paso:

<p align="center">
  <img src="assets/dashboard-opportunities-es.png" alt="Oportunidades del Scout escritas por Claude en español" width="900">
</p>

## ¿Todavía no tienes tienda? Mejor

La mayoría de la gente que quiere empezar a vender nunca pasa de "¿qué vendo y de verdad dejaría ganancia?". Pricehawk responde las dos cosas sin tener tienda:

- Vigila las tiendas con las que competirías. El **Scout** te muestra qué se les está vendiendo.
- Pega el link de un proveedor con el precio al que venderías: `pricehawk watch <link-aliexpress> --sell 29.99 --shipping 3 --ad 6`. **Margin Guard** te dice el margen real y lo sigue revisando.

## Cómo piensa: tu plan de Claude, sin cobros extra

Pricehawk es un programa normal en tu compu que recolecta los datos (catálogos, precios, stock, historial). Cuando necesita criterio, le pregunta a Claude a través de Claude Code con la sesión de tu plan Pro o Max. También funciona con una API key de Anthropic o sin IA (con reglas). Cada persona lo corre con su propia cuenta.

## Empezar

**Windows** (PowerShell):
```powershell
irm https://raw.githubusercontent.com/st9ven/pricehawk/master/install.ps1 | iex
```

**macOS / Linux**:
```bash
curl -fsSL https://raw.githubusercontent.com/st9ven/pricehawk/master/install.sh | bash
```

El instalador revisa que tengas Node.js 18+ (y te ofrece instalarlo) y abre en tu navegador una página de configuración: tu nicho, tu competencia y los productos a vigilar. En Windows también crea un acceso directo en el escritorio.

¿Ya tienes Node? `npx pricehawk demo` para ver el demo, o `npx pricehawk run` para empezar.

¿Prefieres Claude Code? Clona el repo, abre `claude` dentro y escribe **"configura Pricehawk por mí"**.

## Qué puede leer

| Fuente | Para qué | Estado |
|---|---|---|
| Tiendas **Shopify** | Catálogos completos de la competencia | ✅ Estable |
| **Cualquier tienda con datos schema.org** (WooCommerce, Tiendanube, Wix…) | Precio y stock de un producto | ✅ Estable |
| **AliExpress** | Costo y stock del proveedor | 🧪 Experimental |
| **Amazon** | Precio de productos | 🧪 Experimental |

¿Falta tu marketplace (Mercado Libre, Temu, Shopee…)? Agregarlo suele ser un archivo pequeño. Mira [docs/ADAPTERS.md](docs/ADAPTERS.md) y [CONTRIBUTING.md](CONTRIBUTING.md). Las contribuciones en español son bienvenidas.

## Licencia

MIT.
