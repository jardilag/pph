# Convive · Mirador del Valle

Demo de convivencia para una copropiedad ficticia de Medellín. **Abre [demo/Convive.html](demo/Convive.html) en Chrome** para presentar sin conexión. La primera pantalla es el panel del administrador. En celular, el menú se abre desde la esquina superior izquierda.

## Guion de tres minutos

1. **0–40 segundos.** Elige **Cambiar perfil → Vigilante → Completar ejemplo B-504**. Revisa la foto y pulsa **Registrar novedad**. En una demo recién restablecida obtendrás R-1053.
2. **40–90 segundos.** Usa **Cambiar perfil → Administrador**. Abre C-1053 en Novedades recientes. Pulsa **Vincular reportes → Seleccionar todos → Vincular 3 reportes**. Los tres originales quedan en un expediente.
3. **90–130 segundos.** Pulsa **Preparar aviso**, revisa los correos y marca la verificación. Elige **Aprobar y simular envío → Responder como residente**. Escribe «Ya retiramos las cajas del pasillo». Envía la respuesta y vuelve a administración.
4. **130–160 segundos.** Pulsa **Cerrar sin multa**, confirma la corrección e indica «Vigilancia verificó que el pasillo quedó libre». Confirma el cierre. En **Imprimir / PDF** puedes elegir **Guardar como PDF**.
5. **160–180 segundos.** En **Informe mensual** selecciona el mes actual, **Zonas comunes** y **Torre B · Apto. 504**. Se ven 3 reportes, 1 caso cerrado y 0 multas. Usa **Restablecer demo** para repetir el recorrido.

Para mostrar una multa documentada, elige el mes anterior en el informe y abre **C-1010**. Puedes registrar una impugnación y su resultado. Para registrar otra decisión, busca **Pendiente de decisión** en la bandeja.

## Desarrollo y pruebas

Se usaron Node.js 24, npm y Chrome. El código está en `src/`. La aplicación usa React, TypeScript, Vite, Material UI y Recharts.

En una instalación nueva, ejecuta `npm ci` una vez. Para iniciar la demo desde la carpeta del proyecto, usa `npm run start` o `npm start`. Abre la dirección que muestre Vite, normalmente [http://127.0.0.1:5174/](http://127.0.0.1:5174/). Detén el servidor con **Ctrl+C**.

Para ejecutar las pruebas y generar las dos versiones, usa estos comandos en otra terminal.

```sh
npm test
npm run build
npm run test:e2e
npm run portable
npm run test:portable
```

Vite muestra la dirección local al iniciar. Las pruebas de Playwright usan Chrome instalado en el equipo. La compilación web queda en `dist/` y el empaquetado portátil regenera `demo/Convive.html`. En PowerShell puedes usar `npm.cmd` si la ejecución de scripts está restringida.

## Alcance

- Usa datos ficticios y direcciones `@example.com`. El acceso, los permisos y el correo se simulan en el navegador. No hay servidor de datos, autenticación real, envíos ni cobros.
- Los registros se guardan en localStorage y los archivos en IndexedDB. Usa el mismo navegador y la misma dirección o ruta del archivo durante toda la presentación. La versión portátil y el servidor local mantienen datos separados.
- Los casos abiertos incluyen los que esperan respuesta. Se cuentan los reportes por mes de recepción y los casos por apertura, conservando la apertura más antigua al vincular. La reincidencia se determina por persona y categoría con antecedentes confirmados. Ninguna alerta genera una multa.
- La foto de ejemplo está en [src/assets/pasillo.png](src/assets/pasillo.png). Se creó con el generador de imágenes integrado. [Ver instrucción de generación](IMAGEN.md).

## Comprobaciones

Pasaron la compilación, las cinco pruebas de datos y los tres recorridos de Chrome tanto con Vite como con el HTML sin conexión. Se comprobó el conteo de B-504, la vista limitada del residente, la persistencia de adjuntos e historial al recargar, el restablecimiento, las multas y las impugnaciones. También se generó un PDF de tres páginas. La revisión móvil se hizo con tamaños de pantalla simulados en Chrome. Quedan sin probar la cámara de un teléfono físico, la impresión en papel y otros navegadores.
# pph
