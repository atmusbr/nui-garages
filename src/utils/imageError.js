/**
 * Fallback das imagens de veículos: catálogo público do FiveM, configuração
 * local do vRP e, por último, o placeholder da própria NUI.
 * @param {Event} event
 */
export default function imageError(event) {
  const img = event.target;

  if (img.src.includes("docs.fivem.net")) {
    const filename = img.src.split("/").pop();
    img.src = `nui://vrp/config/vehicles/${filename}`;
  } else if (!img.src.includes("vehicle-unknown")) {
    img.src = "./images/vehicle-unknown.webp";
  }
}
