// Archivos de mapas (piloto de mapas) que necesita cada sitio. Se usan para la descarga sin internet.
// Los genera el paquete de ChatGPT; el test scripts/tests/atlas-piloto.test.mjs revisa que coincidan con public/atlas/.
export const ATLAS_ARCHIVOS: Record<string, string[]> = {
  "basilica_guadalupe": [
    "basilica-nueva-interior.svg",
    "basilica_guadalupe.json",
    "basilica_guadalupe.svg",
    "basilica_guadalupe.webp",
    "logo.svg"
  ],
  "centro_historico": [
    "centro_historico.json",
    "centro_historico.svg",
    "centro_historico.webp",
    "logo.svg"
  ],
  "chacchoben": [
    "chacchoben.json",
    "chacchoben.svg",
    "chacchoben.webp",
    "logo.svg"
  ],
  "chalcatzingo": [
    "chalcatzingo-museo.svg",
    "chalcatzingo.json",
    "chalcatzingo.svg",
    "chalcatzingo.webp",
    "logo.svg"
  ],
  "chapultepec": [
    "chap-pa.svg",
    "chap-pb.svg",
    "chapultepec.json",
    "chapultepec.svg",
    "chapultepec.webp",
    "logo.svg"
  ],
  "chichen_itza": [
    "chichen_itza.json",
    "chichen_itza.svg",
    "chichen_itza.webp",
    "logo.svg"
  ],
  "coyoacan": [
    "coyoacan.json",
    "coyoacan.svg",
    "coyoacan.webp",
    "logo.svg"
  ],
  "cuernavaca_historica": [
    "cuernavaca_historica.json",
    "cuernavaca_historica.svg",
    "cuernavaca_historica.webp",
    "logo.svg",
    "palacio-cortes-pa.svg",
    "palacio-cortes-pb.svg"
  ],
  "mna": [
    "logo.svg",
    "mna-pa.svg",
    "mna-pb.svg",
    "mna.json",
    "mna.svg",
    "mna.webp"
  ],
  "museo_frida_kahlo": [
    "casa-azul-pa.svg",
    "casa-azul-pb.svg",
    "logo.svg",
    "museo_frida_kahlo.json",
    "museo_frida_kahlo.svg",
    "museo_frida_kahlo.webp"
  ],
  "tacos": [
    "logo.svg",
    "tacos.json",
    "tacos.svg",
    "tacos.webp"
  ],
  "templo_mayor_catedral": [
    "logo.svg",
    "templo_mayor_catedral.json",
    "templo_mayor_catedral.svg",
    "templo_mayor_catedral.webp",
    "tmc-catedral.svg",
    "tmc-museo.svg"
  ],
  "teotihuacan": [
    "logo.svg",
    "teotihuacan.json",
    "teotihuacan.svg",
    "teotihuacan.webp"
  ],
  "tulum": [
    "logo.svg",
    "tulum.json",
    "tulum.svg",
    "tulum.webp"
  ],
  "uxmal": [
    "logo.svg",
    "uxmal.json",
    "uxmal.svg",
    "uxmal.webp"
  ],
  "xochicalco": [
    "logo.svg",
    "xochicalco-museo.svg",
    "xochicalco.json",
    "xochicalco.svg",
    "xochicalco.webp"
  ]
};
