# Carpeta de Activos (Assets)

De acuerdo a tus instrucciones de mantener toda la nomenclatura en español, esta carpeta `activos/` cumple la función de la tradicional carpeta `assets/`.

## Estructura actual:
* `/imagenes`: Para logotipos (ej. logo de la AGSCh, logo del Grupo), fondos y fotografías.
* `/iconos`: Para íconos SVG personalizados o favicon (ej. la flor de lis).
* `/fuentes`: Para fuentes tipográficas locales si decides dejar de usar Google Fonts.

Actualmente el proyecto web obtiene sus recursos visuales (iconos y tipografías) directamente mediante CDN (FontAwesome y Google Fonts) en el archivo `index.html`, por lo que no requiere archivos estáticos locales para funcionar, pero la estructura está lista para cuando decidas agregar logos o imágenes.
