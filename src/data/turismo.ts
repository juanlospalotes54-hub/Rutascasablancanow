import type { Idioma } from "@/hooks/idioma-context";

export type LatLng = [number, number];

export type Ruta = {
  id: string;
  nombre: string;
  tipo: "Cicloturismo" | "Gastronomía" | "Senderismo" | "Costa";
  km: number;
  duracion: string;
  nivel: "Fácil" | "Intermedia" | "Difícil";
  color: string;
  imagen: string;
  resumen: string;
  trazado: LatLng[];
};

const RUTA_I18N: Record<Exclude<Idioma, "es">, Record<string, Partial<Pick<Ruta, "nombre" | "tipo" | "duracion" | "nivel" | "resumen">>>> = {
  en: {
    "vuelta-al-valle": { nombre: "Valley Loop", tipo: "Cicloturismo", duracion: "2 h 15 min", nivel: "Intermedia", resumen: "Bike circuit through rural roads, vineyards and the historic downtown." },
    "ruta-del-vino": { nombre: "Wine Route", tipo: "Gastronomía", duracion: "4 h 30 min", nivel: "Fácil", resumen: "Wineries, guided tastings and countryside lunches among the vines." },
    "sendero-la-vinilla": { nombre: "La Vinilla Trail", tipo: "Senderismo", duracion: "3 h", nivel: "Intermedia", resumen: "Native forest and viewpoints overlooking the whole valley." },
    "costa-quintay-tunquen": { nombre: "Quintay–Tunquén Coast", tipo: "Costa", duracion: "3 h 30 min", nivel: "Intermedia", resumen: "Fishing cove, old whaling station and beach with a coastal wetland." },
  },
  fr: {
    "vuelta-al-valle": { nombre: "Boucle de la vallée", tipo: "Cicloturismo", duracion: "2 h 15 min", nivel: "Intermedia", resumen: "Circuit à vélo sur les chemins ruraux, les vignobles et le centre historique." },
    "ruta-del-vino": { nombre: "Route des vins", tipo: "Gastronomía", duracion: "4 h 30 min", nivel: "Fácil", resumen: "Caves, dégustations guidées et déjeuners champêtres entre les vignes." },
    "sendero-la-vinilla": { nombre: "Sentier La Vinilla", tipo: "Senderismo", duracion: "3 h", nivel: "Intermedia", resumen: "Forêt native et belvédères offrant une vue sur toute la vallée." },
    "costa-quintay-tunquen": { nombre: "Côte Quintay–Tunquén", tipo: "Costa", duracion: "3 h 30 min", nivel: "Intermedia", resumen: "Calanque, ancienne station baleinière et plage près d'une zone humide." },
  },
  zh: {
    "vuelta-al-valle": { nombre: "山谷环线", tipo: "Cicloturismo", duracion: "2小时15分钟", nivel: "Intermedia", resumen: "沿乡村道路、葡萄园和历史市中心骑行的环线路线。" },
    "ruta-del-vino": { nombre: "葡萄酒路线", tipo: "Gastronomía", duracion: "4小时30分钟", nivel: "Fácil", resumen: "葡萄藤间的酒庄、导览品酒和乡村午餐。" },
    "sendero-la-vinilla": { nombre: "拉维尼亚步道", tipo: "Senderismo", duracion: "3小时", nivel: "Intermedia", resumen: "原生森林和俯瞰整个山谷的观景台。" },
    "costa-quintay-tunquen": { nombre: "昆泰—通肯海岸", tipo: "Costa", duracion: "3小时30分钟", nivel: "Intermedia", resumen: "渔港、旧捕鲸站以及太平洋湿地海滩。" },
  },
  pt: {
    "vuelta-al-valle": { nombre: "Circuito do Vale", tipo: "Cicloturismo", duracion: "2 h 15 min", nivel: "Intermedia", resumen: "Circuito de bicicleta por caminhos rurais, vinhedos e o centro histórico." },
    "ruta-del-vino": { nombre: "Rota do Vinho", tipo: "Gastronomía", duracion: "4 h 30 min", nivel: "Fácil", resumen: "Vinícolas, degustações guiadas e refeições no campo entre parreiras." },
    "sendero-la-vinilla": { nombre: "Trilha La Vinilla", tipo: "Senderismo", duracion: "3 h", nivel: "Intermedia", resumen: "Mata nativa e mirantes com vista para todo o vale." },
    "costa-quintay-tunquen": { nombre: "Costa Quintay–Tunquén", tipo: "Costa", duracion: "3 h 30 min", nivel: "Intermedia", resumen: "Enseada, antiga estação baleeira e praia com área úmida costeira." },
  },
};

export function traducirRuta(ruta: Ruta, idioma: Idioma): Ruta {
  if (idioma === "es") return ruta;
  return { ...ruta, ...RUTA_I18N[idioma][ruta.id] };
}

export function traducirTipo(tipo: Ruta["tipo"], idioma: Idioma): string {
  if (tipo === "Cicloturismo") return idioma === "en" ? "Cycling" : idioma === "fr" ? "Cyclotourisme" : idioma === "pt" ? "Cicloturismo" : idioma === "zh" ? "骑行" : tipo;
  if (tipo === "Gastronomía") return idioma === "en" ? "Food and wine" : idioma === "fr" ? "Gastronomie" : idioma === "pt" ? "Gastronomia" : idioma === "zh" ? "美食与葡萄酒" : tipo;
  if (tipo === "Senderismo") return idioma === "en" ? "Hiking" : idioma === "fr" ? "Randonnée" : idioma === "pt" ? "Trilhas" : idioma === "zh" ? "徒步" : tipo;
  return idioma === "en" ? "Coast" : idioma === "fr" ? "Côte" : idioma === "pt" ? "Costa" : idioma === "zh" ? "海岸" : tipo;
}

export function traducirNivel(nivel: Ruta["nivel"], idioma: Idioma): string {
  if (idioma === "es") return nivel;
  if (idioma === "en") return nivel === "Fácil" ? "Easy" : nivel === "Intermedia" ? "Moderate" : "Difficult";
  if (idioma === "fr") return nivel === "Fácil" ? "Facile" : nivel === "Intermedia" ? "Intermédiaire" : "Difficile";
  if (idioma === "zh") return nivel === "Fácil" ? "容易" : nivel === "Intermedia" ? "中等" : "困难";
  return nivel === "Fácil" ? "Fácil" : nivel === "Intermedia" ? "Intermediário" : "Difícil";
}

export const RUTAS: Ruta[] = [
  {
    id: "vuelta-al-valle",
    nombre: "Vuelta al Valle",
    tipo: "Cicloturismo",
    km: 24.8,
    duracion: "2 h 15 min",
    nivel: "Intermedia",
    color: "#e4572e",
    imagen: "/images/ciclo.jpg",
    resumen: "Circuito en bicicleta por caminos rurales, viñedos y el centro histórico.",
    trazado: [[-33.3197, -71.4096], [-33.305, -71.39], [-33.29, -71.37], [-33.285, -71.345], [-33.3, -71.33], [-33.322, -71.34], [-33.34, -71.36], [-33.338, -71.39], [-33.3197, -71.4096]],
  },
  {
    id: "ruta-del-vino",
    nombre: "Ruta del Vino",
    tipo: "Gastronomía",
    km: 18.2,
    duracion: "4 h 30 min",
    nivel: "Fácil",
    color: "#9b1d4a",
    imagen: "/images/vino.jpg",
    resumen: "Bodegas, catas guiadas y almuerzos campestres entre parras.",
    trazado: [[-33.3197, -71.4096], [-33.31, -71.43], [-33.3, -71.45], [-33.29, -71.47], [-33.305, -71.49], [-33.32, -71.47], [-33.33, -71.44]],
  },
  {
    id: "sendero-la-vinilla",
    nombre: "Sendero La Vinilla",
    tipo: "Senderismo",
    km: 9.6,
    duracion: "3 h",
    nivel: "Intermedia",
    color: "#2f7d4f",
    imagen: "/images/naturaleza.jpg",
    resumen: "Bosque nativo y miradores con vista a todo el valle.",
    trazado: [[-33.355, -71.38], [-33.362, -71.37], [-33.37, -71.362], [-33.378, -71.355], [-33.385, -71.36], [-33.39, -71.35]],
  },
  {
    id: "costa-quintay-tunquen",
    nombre: "Costa Quintay – Tunquén",
    tipo: "Costa",
    km: 14.5,
    duracion: "3 h 30 min",
    nivel: "Intermedia",
    color: "#0b7fab",
    imagen: "/images/mar.jpg",
    resumen: "Caleta, antigua ballenera y playa con humedal frente al Pacífico.",
    trazado: [[-33.1925, -71.6975], [-33.2, -71.69], [-33.215, -71.68], [-33.235, -71.675], [-33.255, -71.668], [-33.272, -71.66]],
  },
];

export type Categoria = "MAR" | "CABANAS" | "HISTORICO" | "VINAS" | "NATURALEZA";
export const CATEGORIAS: Record<Categoria, { nombre: string; color: string; icono: string }> = {
  MAR: { nombre: "Mar", color: "#0b7fab", icono: "🌊" },
  CABANAS: { nombre: "Cabañas", color: "#d98b1f", icono: "🏡" },
  HISTORICO: { nombre: "Histórico", color: "#7a4fb5", icono: "🏛️" },
  VINAS: { nombre: "Viñas", color: "#9b1d4a", icono: "🍇" },
  NATURALEZA: { nombre: "Naturaleza", color: "#2f7d4f", icono: "🌿" },
};

export type Punto = { nombre: string; cat: Categoria; pos: LatLng; descripcion: string };
export const PUNTOS: Punto[] = [
  { nombre: "Caleta de Quintay", cat: "MAR", pos: [-33.1940, -71.7008], descripcion: "Puerto de pescadores, paseos en bote y restaurantes frente al mar." },
  { nombre: "Playa Grande de Quintay", cat: "MAR", pos: [-33.1767, -71.6896], descripcion: "Playa amplia y sector costero junto a la caleta de Quintay." },
  { nombre: "Playa de Tunquén", cat: "MAR", pos: [-33.2720, -71.6470], descripcion: "Playa natural protegida con humedal, dunas y acceso desde la costa." },

  { nombre: "Viña Casas del Bosque", cat: "VINAS", pos: [-33.3188, -71.4362], descripcion: "Viña con recorridos, degustaciones y restaurante en Casablanca." },
  { nombre: "Viña Idomita", cat: "VINAS", pos: [-33.3595, -71.3445], descripcion: "Viñedo turístico con paisajes rurales y experiencias de vino." },
  { nombre: "Viña Veramonte", cat: "VINAS", pos: [-33.3090, -71.2990], descripcion: "Viña del valle con arquitectura, jardines y experiencias de degustación." },
  { nombre: "Viña Polkowin", cat: "VINAS", pos: [-33.3040, -71.3830], descripcion: "Viña local con viñedos y propuestas gastronómicas en Casablanca." },
  { nombre: "Casa Viñamar", cat: "VINAS", pos: [-33.2450, -71.3950], descripcion: "Viñedos y casa histórica vinculada a espumantes y gastronomía." },

  { nombre: "Plaza de Armas de Casablanca", cat: "HISTORICO", pos: [-33.3197, -71.4110], descripcion: "Centro histórico de la comuna, rodeado de arquitectura tradicional." },
  { nombre: "Iglesia Santo Domingo de Casablanca", cat: "HISTORICO", pos: [-33.3202, -71.4108], descripcion: "Templo tradicional del centro histórico de Casablanca." },
  { nombre: "Antigua Estación de Ferrocarriles", cat: "HISTORICO", pos: [-33.3250, -71.4150], descripcion: "Edificio ferroviario histórico ubicado cerca del centro de Casablanca." },
  { nombre: "Ballenera de Quintay", cat: "HISTORICO", pos: [-33.1985, -71.7065], descripcion: "Complejo patrimonial de la antigua industria ballenera de Quintay." },

  { nombre: "Cabañas Tunquén", cat: "CABANAS", pos: [-33.2700, -71.6450], descripcion: "Alojamiento cercano a playa y humedal de Tunquén." },
  { nombre: "Cabañas entre viñedos", cat: "CABANAS", pos: [-33.3400, -71.3600], descripcion: "Alojamiento rural dentro del sector vitivinícola." },
  { nombre: "Cabañas de Tapihue", cat: "CABANAS", pos: [-33.2900, -71.3450], descripcion: "Sector de alojamiento rural y cicloturismo en el valle." },

  { nombre: "Humedal de Tunquén", cat: "NATURALEZA", pos: [-33.2690, -71.6560], descripcion: "Humedal costero protegido con aves y vegetación nativa." },
  { nombre: "Reserva Lago Peñuelas", cat: "NATURALEZA", pos: [-33.1500, -71.5300], descripcion: "Reserva natural con senderos, observación de aves y picnic." },
  { nombre: "Sendero La Vinilla", cat: "NATURALEZA", pos: [-33.3700, -71.3620], descripcion: "Sendero natural de aproximadamente 9,6 km con miradores del valle." },
];

export type NegocioDemo = {
  id: string;
  nombre: string;
  rubro: string;
  imagen: string;
  latitud: number;
  longitud: number;
  descripcion: string;
  detalle: string;
  horario: string;
  ubicacion: string;
  telefono: string;
};

export const NEGOCIOS_DEMO: NegocioDemo[] = [
  {
    id: "cabanas-tunquen",
    nombre: "Cabañas Tunquén",
    rubro: "Alojamiento",
    imagen: "/images/mar.jpg",
    latitud: -33.2685,
    longitud: -71.6575,
    descripcion: "Cabañas frente al humedal y la playa, con vista al Pacífico.",
    detalle: "Ejemplo de alojamiento ecológico cerca de Tunquén. La propuesta combina cabañas acogedoras, acceso a senderos naturales y espacios para descansar frente al mar.",
    horario: "Recepción: 24 horas",
    ubicacion: "Tunquén, Casablanca",
    telefono: "Ejemplo: +56 9 0000 0001",
  },
  {
    id: "meson-casablanca",
    nombre: "Mesón del Valle",
    rubro: "Gastronomía",
    imagen: "/images/vino.jpg",
    latitud: -33.3157,
    longitud: -71.4136,
    descripcion: "Restaurante campestre con cocina local y productos de temporada.",
    detalle: "Ejemplo de restaurante de campo inspirado en los sabores del valle. Ofrecería cocina chilena contemporánea, maridajes con vinos locales y desayuno o almuerzo a grupos.",
    horario: "Lunes a domingo: 10:00–22:00",
    ubicacion: "Ruta del Vino, Casablanca",
    telefono: "Ejemplo: +56 9 0000 0002",
  },
  {
    id: "taza-del-valle",
    nombre: "La Taza del Valle",
    rubro: "Gastronomía",
    imagen: "/images/la-taza-del-valle-cafeteria.jpg",
    latitud: -33.3185,
    longitud: -71.4108,
    descripcion: "Cafetería ficticia con café de especialidad y repostería casera, inspirada en los sabores del valle.",
    detalle: "Negocio de muestra creado para fines educativos. Representa una cafetería que podría ofrecer cafés, infusiones y repostería en un ambiente acogedor. No corresponde a un local real.",
    horario: "Ejemplo: lunes a sábado, 09:00–18:00",
    ubicacion: "Casablanca, Chile (ubicación ficticia)",
    telefono: "No disponible (ejemplo)",
  },
  {
    id: "playa-quintay",
    nombre: "Arena & Mar Quintay",
    rubro: "Servicios de playa",
    imagen: "/images/hero.jpg",
    latitud: -33.1953,
    longitud: -71.6982,
    descripcion: "Actividades, paseos y servicios junto a la costa de Quintay.",
    detalle: "Ejemplo de emprendimiento costero para actividades recreativas en Quintay. Incluiría paseos guiados por la caleta, kayak, fotografía y recomendaciones de lugares seguros.",
    horario: "Martes a domingo: 09:00–18:00",
    ubicacion: "Caleta Quintay, Casablanca",
    telefono: "Ejemplo: +56 9 0000 0003",
  },
];

const NEGOCIOS_I18N: Record<Exclude<Idioma, "es">, Record<string, Partial<NegocioDemo>>> = {
  en: {
    "cabanas-tunquen": { nombre: "Tunquén Cabins", rubro: "Accommodation", descripcion: "Cabins near the wetland and beach, with Pacific Ocean views.", detalle: "Example of an eco-friendly stay near Tunquén. The proposal combines cozy cabins, natural-trail access and spaces to rest facing the sea.", horario: "Reception: 24 hours", ubicacion: "Tunquén, Casablanca", telefono: "Example: +56 9 0000 0001" },
    "meson-casablanca": { nombre: "Valley Table", rubro: "Dining", descripcion: "Country restaurant with local cuisine and seasonal products.", detalle: "Example of a country restaurant inspired by valley flavors. It would offer contemporary Chilean cuisine, local wine pairings and meals for groups.", horario: "Monday to Sunday: 10:00–22:00", ubicacion: "Wine Route, Casablanca", telefono: "Example: +56 9 0000 0002" },
    "taza-del-valle": { nombre: "Valley Cup", rubro: "Café", descripcion: "Fictional café serving specialty coffee and homemade pastries inspired by the valley.", detalle: "Fictional business created for educational use. It represents a café that might serve coffee, tea and pastries in a welcoming setting. It is not a real location.", horario: "Example: Monday to Saturday, 09:00–18:00", ubicacion: "Casablanca, Chile (fictional location)", telefono: "Not available (example)" },
    "playa-quintay": { nombre: "Sand & Sea Quintay", rubro: "Beach services", descripcion: "Activities, tours and services along the Quintay coast.", detalle: "Example of a coastal business for recreational activities in Quintay. It would include guided cove tours, kayaking, photography and safe-place recommendations.", horario: "Tuesday to Sunday: 09:00–18:00", ubicacion: "Quintay Cove, Casablanca", telefono: "Example: +56 9 0000 0003" },
  },
  fr: {
    "cabanas-tunquen": { nombre: "Cabanes Tunquén", rubro: "Hébergement", descripcion: "Cabanes près de la zone humide et de la plage, avec vue sur le Pacifique.", detalle: "Exemple d'hébergement écologique près de Tunquén. Cette offre combine des cabanes accueillantes, des sentiers naturels et des espaces face à la mer.", horario: "Réception : 24 heures", ubicacion: "Tunquén, Casablanca", telefono: "Exemple : +56 9 0000 0001" },
    "meson-casablanca": { nombre: "Table de la vallée", rubro: "Restauration", descripcion: "Restaurant campagnard proposant une cuisine locale et des produits de saison.", detalle: "Exemple de restaurant de campagne inspiré des saveurs de la vallée. Il proposerait une cuisine chilienne contemporaine, des accords vins locaux et des repas de groupe.", horario: "Lundi au dimanche : 10 h 00–22 h 00", ubicacion: "Route des vins, Casablanca", telefono: "Exemple : +56 9 0000 0002" },
    "taza-del-valle": { nombre: "La Tasse de la Vallée", rubro: "Café", descripcion: "Café fictif proposant du café de spécialité et des pâtisseries maison inspirés de la vallée.", detalle: "Commerce fictif créé à des fins pédagogiques. Il représente un café qui pourrait servir cafés, infusions et pâtisseries dans un cadre chaleureux. Ce lieu n'existe pas.", horario: "Exemple : du lundi au samedi, 9 h 00–18 h 00", ubicacion: "Casablanca, Chili (lieu fictif)", telefono: "Non disponible (exemple)" },
    "playa-quintay": { nombre: "Sable & Mer Quintay", rubro: "Services de plage", descripcion: "Activités, excursions et services sur la côte de Quintay.", detalle: "Exemple d'entreprise côtière pour les activités de loisirs à Quintay. Elle proposerait des visites guidées de la crique, du kayak, la photographie et des lieux recommandés.", horario: "Du mardi au dimanche : 9 h 00–18 h 00", ubicacion: "Crique de Quintay, Casablanca", telefono: "Exemple : +56 9 0000 0003" },
  },
  pt: {
    "cabanas-tunquen": { nombre: "Chalés Tunquén", rubro: "Hospedagem", descripcion: "Chalés perto do humedal e da praia, com vista para o Pacífico.", detalle: "Exemplo de hospedagem ecológica perto de Tunquén. A proposta combina chalés aconchegantes, acesso a trilhas naturais e espaços para descansar diante do mar.", horario: "Recepção: 24 horas", ubicacion: "Tunquén, Casablanca", telefono: "Exemplo: +56 9 0000 0001" },
    "meson-casablanca": { nombre: "Mesa do Vale", rubro: "Gastronomia", descripcion: "Restaurante campestre com cozinha local e produtos sazonais.", detalle: "Exemplo de restaurante no campo inspirado nos sabores do vale. Ofereceria cozinha chilena contemporânea, harmonizações com vinhos locais e refeições em grupo.", horario: "Segunda a domingo: 10:00–22:00", ubicacion: "Rota do Vinho, Casablanca", telefono: "Exemplo: +56 9 0000 0002" },
    "taza-del-valle": { nombre: "A Xícara do Vale", rubro: "Cafeteria", descripcion: "Cafeteria fictícia com cafés especiais e doces caseiros inspirados nos sabores do vale.", detalle: "Negócio fictício criado para fins educativos. Representa uma cafeteria que poderia oferecer cafés, chás e doces em um ambiente acolhedor. Não corresponde a um local real.", horario: "Exemplo: segunda a sábado, 09:00–18:00", ubicacion: "Casablanca, Chile (localização fictícia)", telefono: "Indisponível (exemplo)" },
    "playa-quintay": { nombre: "Areia & Mar Quintay", rubro: "Serviços de praia", descripcion: "Atividades, passeios e serviços na costa de Quintay.", detalle: "Exemplo de empreendimento costeiro para atividades recreativas em Quintay. Incluiria passeios guiados pela enseada, caiaque, fotografia e recomendações de locais seguros.", horario: "Terça a domingo: 09:00–18:00", ubicacion: "Enseada de Quintay, Casablanca", telefono: "Exemplo: +56 9 0000 0003" },
  },
  zh: {
    "cabanas-tunquen": { nombre: "通肯木屋", rubro: "住宿", descripcion: "靠近湿地和海滩的木屋，可欣赏太平洋景色。", detalle: "通肯附近生态住宿的示例。该方案结合舒适木屋、自然步道和面向大海的休息空间。", horario: "前台：24小时", ubicacion: "智利卡萨布兰卡通肯", telefono: "示例：+56 9 0000 0001" },
    "meson-casablanca": { nombre: "山谷餐桌", rubro: "餐饮", descripcion: "乡村餐厅，提供当地美食和时令产品。", detalle: "受山谷风味启发的乡村餐厅示例。将提供现代智利料理、当地葡萄酒搭配及团体餐饮。", horario: "周一至周日：10:00–22:00", ubicacion: "卡萨布兰卡葡萄酒之路", telefono: "示例：+56 9 0000 0002" },
    "taza-del-valle": { nombre: "山谷茶杯", rubro: "咖啡馆", descripcion: "虚构咖啡馆，提供受山谷风味启发的精品咖啡和手工糕点。", detalle: "为教学演示创建的虚构商家，展示一家可能供应咖啡、茶饮和糕点的温馨咖啡馆。该地点并非真实存在。", horario: "示例：周一至周六，09:00–18:00", ubicacion: "智利卡萨布兰卡（虚构地点）", telefono: "暂无（示例）" },
    "playa-quintay": { nombre: "昆泰沙滩与海洋", rubro: "海滩服务", descripcion: "昆泰海岸的活动、观光和服务。", detalle: "昆泰休闲活动海岸企业示例，包括海湾导览、皮划艇、摄影以及安全地点推荐。", horario: "周二至周日：09:00–18:00", ubicacion: "卡萨布兰卡昆泰海湾", telefono: "示例：+56 9 0000 0003" },
  },
};

export function traducirNegocioDemo(negocio: NegocioDemo, idioma: Idioma): NegocioDemo {
  if (idioma === "es") return negocio;
  return { ...negocio, ...NEGOCIOS_I18N[idioma][negocio.id] };
}

export type Noticia = { id: string; titulo: string; resumen: string; contenido: string; categoria: string; imagen: string; fecha: string };

const NOTICIA_I18N: Record<Exclude<Idioma, "es">, Record<string, Partial<Pick<Noticia, "titulo" | "resumen" | "contenido" | "categoria" | "fecha">>>> = {
  en: {
    "ciclovia-rural": { titulo: "Casablanca opens new rural cycle path among vineyards", categoria: "Community", fecha: "December 11, 2026", resumen: "The new section connects downtown with the Tapihue area.", contenido: "The project includes signage and rest areas. It is expected to welcome more than one thousand cyclists per month." },
    "feria-sabores": { titulo: "Valley flavors: local producers fair this weekend", categoria: "Events", fecha: "December 10, 2026", resumen: "Cheese, honey, wine and local cuisine in the main square.", contenido: "More than 40 producers will attend from 11:00, with live music and free entry." },
    "quintay-temporada": { titulo: "Quintay prepares for the season with new harbor tours", categoria: "Coast and sea", fecha: "December 9, 2026", resumen: "Local fishermen will offer boat trips and tastings.", contenido: "The cove adds signage, public toilets and a pedestrian route along the sea." },
    "limpieza-vinilla": { titulo: "Neighbors clean the La Vinilla trail", categoria: "Community", fecha: "December 8, 2026", resumen: "More than 80 volunteers removed waste along the trail.", contenido: "New bins and benches were installed along the 9.6-km route." },
    "plaza-casablanca": { titulo: "Casablanca renovates its square with a cultural space", categoria: "Community", fecha: "December 7, 2026", resumen: "The historic center adds cultural activities and gathering areas.", contenido: "The renovation includes improved lighting, benches and a calendar of performances for locals and visitors." },
    "bodegas-panoramicas": { titulo: "Wineries offer new panoramic routes", categoria: "Vineyards", fecha: "December 6, 2026", resumen: "New tours combine tastings, scenery and local cuisine.", contenido: "Wineries are offering guided vineyard and viewpoint experiences with advance reservations." },
    "wikipedia-casablanca": { titulo: "Casablanca: History and Heritage in the Valley", categoria: "Community", fecha: "December 5, 2026", resumen: "Discover the origins, valleys, and culture of Casablanca commune according to historical references.", contenido: "Casablanca is a Chilean commune and city in the Valparaíso Region, founded in 1753. Known for its agricultural tradition, wine valleys, and strategic location between Santiago and Valparaíso. Read more on the official <a href=\"https://es.wikipedia.org/wiki/Casablanca_(Chile)\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"text-primary underline font-medium\">Wikipedia article about Casablanca</a>." },
  },
  fr: {
    "ciclovia-rural": { titulo: "Casablanca inaugure une nouvelle piste cyclable rurale entre les vignobles", categoria: "Communauté", fecha: "11 décembre 2026", resumen: "Le nouveau tronçon relie le centre au secteur de Tapihue.", contenido: "Les travaux comprennent la signalisation et des aires de repos. Plus de mille cyclistes sont attendus chaque mois." },
    "feria-sabores": { titulo: "Saveurs de la vallée : foire des producteurs ce week-end", categoria: "Événements", fecha: "10 décembre 2026", resumen: "Fromages, miels, vins et cuisine locale sur la place centrale.", contenido: "Plus de 40 producteurs seront présents dès 11 h, avec musique live et entrée libre." },
    "quintay-temporada": { titulo: "Quintay prépare la saison avec de nouvelles excursions au port", categoria: "Côte et mer", fecha: "9 décembre 2026", resumen: "Des pêcheurs locaux proposeront des sorties en bateau et des dégustations.", contenido: "La crique ajoute une signalisation, des sanitaires publics et un circuit piétonnier en bord de mer." },
    "limpieza-vinilla": { titulo: "Les habitants nettoient le sentier La Vinilla", categoria: "Communauté", fecha: "8 décembre 2026", resumen: "Plus de 80 bénévoles ont retiré les déchets du sentier.", contenido: "De nouvelles poubelles et bancs ont été installés sur les 9,6 km du parcours." },
    "plaza-casablanca": { titulo: "Casablanca rénove sa place avec un espace culturel", categoria: "Communauté", fecha: "7 décembre 2026", resumen: "Le centre historique accueille des activités culturelles et des lieux de rencontre.", contenido: "Les travaux ajoutent un meilleur éclairage, des bancs et un calendrier de spectacles pour les habitants et visiteurs." },
    "bodegas-panoramicas": { titulo: "Les caves proposent de nouveaux parcours panoramiques", categoria: "Vignobles", fecha: "6 décembre 2026", resumen: "Les nouveaux parcours associent dégustations, paysages et gastronomie locale.", contenido: "Les caves proposent des visites guidées des vignobles et des belvédères sur réservation." },
    "wikipedia-casablanca": { titulo: "Casablanca : Histoire et patrimoine de la vallée", categoria: "Communauté", fecha: "5 décembre 2026", resumen: "Découvrez les origines, les vallées et la culture de la commune de Casablanca selon les références historiques.", contenido: "Casablanca est une commune et ville chilienne de la région de Valparaíso, fondée en 1753. Connue pour sa tradition agricole, ses vallées viticoles et sa situation stratégique entre Santiago et Valparaíso. Pour en savoir plus, consultez l'article officiel de <a href=\"https://es.wikipedia.org/wiki/Casablanca_(Chile)\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"text-primary underline font-medium\">Wikipedia sur Casablanca</a>." },
  },
  zh: {
    "ciclovia-rural": { titulo: "卡萨布兰卡开通葡萄园间的新农村自行车道", categoria: "社区", fecha: "2026年12月11日", resumen: "新路段连接市中心与塔皮韦地区。", contenido: "工程包括路标和休息区，预计每月接待一千多名骑行者。" },
    "feria-sabores": { titulo: "山谷美味：本周末举办农产品市集", categoria: "活动", fecha: "2026年12月10日", resumen: "市政广场提供奶酪、蜂蜜、葡萄酒和当地美食。", contenido: "超过40家生产者将从11点开始参展，并提供现场音乐和免费入场。" },
    "quintay-temporada": { titulo: "昆泰迎新季并推出港口新线路", categoria: "海岸与大海", fecha: "2026年12月9日", resumen: "当地渔民提供观光船和品尝体验。", contenido: "渔港新增路标、公共卫生间和海滨步行路线。" },
    "limpieza-vinilla": { titulo: "居民共同清理拉维尼亚步道", categoria: "社区", fecha: "2026年12月8日", resumen: "80多名志愿者清除了步道上的废弃物。", contenido: "沿9.6公里路线新设垃圾箱和长椅。" },
    "plaza-casablanca": { titulo: "卡萨布兰卡翻新广场并增设文化空间", categoria: "社区", fecha: "2026年12月7日", resumen: "历史中心增添文化活动和聚会区域。", contenido: "翻新工程包括改善照明、设置长椅以及面向居民和游客的演出日历。" },
    "bodegas-panoramicas": { titulo: "酒庄推出全景新路线", categoria: "葡萄园", fecha: "2026年12月6日", resumen: "新线路结合品酒、风景和当地美食。", contenido: "酒庄提供葡萄园和观景台导览体验，可提前预约。" },
  },
  pt: {
    "ciclovia-rural": { titulo: "Casablanca inaugura nova ciclovia rural entre vinhedos", categoria: "Comunidade", fecha: "11 de dezembro de 2026", resumen: "O novo trecho liga o centro ao setor de Tapihue.", contenido: "A obra inclui sinalização e pontos de descanso. Esperam-se mais de mil ciclistas por mês." },
    "wikipedia-casablanca": { titulo: "卡萨布兰卡：山谷的历史与遗产", categoria: "社区", fecha: "2026年12月5日", resumen: "根据历史资料探索卡萨布兰卡市镇的起源、山谷与文化。", contenido: "卡萨布兰卡是智利瓦尔paraiso大区的市镇和城市，建于1753年。以其农业传统、葡萄酒山谷以及位于圣地亚哥和瓦尔帕莱索之间的战略位置而闻名。了解更多信息，请访问官方 <a href=\"https://es.wikipedia.org/wiki/Casablanca_(Chile)\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"text-primary underline font-medium\">维基百科上的卡萨布兰卡页面</a>。" },
    "feria-sabores": { titulo: "Sabores do vale: feira de produtores neste fim de semana", categoria: "Eventos", fecha: "10 de dezembro de 2026", resumen: "Queijos, mel, vinhos e cozinha local na praça principal.", contenido: "Mais de 40 produtores participarão a partir das 11h, com música ao vivo e entrada gratuita." },
    "quintay-temporada": { titulo: "Quintay prepara a temporada com novos passeios na enseada", categoria: "Costa e mar", fecha: "9 de dezembro de 2026", resumen: "Pescadores locais oferecerão passeios de barco e degustações.", contenido: "A enseada ganha sinalização, banheiros públicos e um circuito para pedestres diante do mar." },
    "limpieza-vinilla": { titulo: "Moradores limpam a trilha La Vinilla", categoria: "Comunidade", fecha: "8 de dezembro de 2026", resumen: "Mais de 80 voluntários retiraram resíduos da trilha.", contenido: "Novas lixeiras e bancos foram instalados ao longo dos 9,6 km do percurso." },
    "plaza-casablanca": { titulo: "Casablanca reforma sua praça com espaço cultural", categoria: "Comunidade", fecha: "7 de dezembro de 2026", resumen: "O centro histórico ganha atividades culturais e áreas de encontro.", contenido: "A reforma inclui nova iluminação, bancos e uma programação de apresentações para moradores e visitantes." },
    "bodegas-panoramicas": { titulo: "Vinícolas oferecem novos roteiros panorâmicos", categoria: "Vinhedos", fecha: "6 de dezembro de 2026", resumen: "Os novos passeios combinam degustações, paisagens e gastronomia local.", contenido: "As vinícolas oferecem experiências guiadas pelos vinhedos e mirantes mediante reserva." },
  },
};

export function traducirNoticia(noticia: Noticia, idioma: Idioma): Noticia {
  if (idioma === "es") return noticia;
  return { ...noticia, ...NOTICIA_I18N[idioma][noticia.id] };
}
export const NOTICIAS: Noticia[] = [
  { id: "ciclovia-rural", titulo: "Casablanca abre nueva ciclovía rural entre viñedos", categoria: "Comunidad", imagen: "/images/ciclo.jpg", fecha: "11 dic 2026", resumen: "El nuevo tramo conecta el centro con el sector de Tapihue.", contenido: "La obra incluye señalética y puntos de descanso. Se espera recibir a más de mil ciclistas por mes." },
  { id: "feria-sabores", titulo: "Sabores del valle: feria de productores este fin de semana", categoria: "Panoramas", imagen: "/images/vino.jpg", fecha: "10 dic 2026", resumen: "Quesos, mieles, vinos y cocina local en la plaza de armas.", contenido: "Más de 40 productores participarán desde las 11:00, con música en vivo y entrada liberada." },
  { id: "quintay-temporada", titulo: "Quintay prepara su temporada con nuevos paseos en caleta", categoria: "Costa y mar", imagen: "/images/mar.jpg", fecha: "9 dic 2026", resumen: "Pescadores locales ofrecerán recorridos en bote y degustaciones.", contenido: "La caleta suma señalética, baños públicos y un circuito peatonal frente al mar." },
  { id: "limpieza-vinilla", titulo: "Vecinos limpian el sendero La Vinilla", categoria: "Comunidad", imagen: "/images/naturaleza.jpg", fecha: "8 dic 2026", resumen: "Más de 80 voluntarios retiraron residuos del sendero.", contenido: "Se instalaron nuevos basureros y bancas a lo largo de los 9,6 km del recorrido." },
  { id: "plaza-casablanca", titulo: "Casablanca renueva su plaza con espacio cultural", categoria: "Comunidad", imagen: "/images/plaza-casablanca.jpg", fecha: "7 dic 2026", resumen: "El centro histórico suma actividades culturales y zonas de encuentro.", contenido: "La renovación contempla mejor iluminación, bancas y un calendario de presentaciones para vecinos y visitantes." },
  { id: "bodegas-panoramicas", titulo: "Bodegas ofrecen nuevas rutas panorámicas", categoria: "Viñedos", imagen: "/images/bodegas-casablanca.jpg", fecha: "6 dic 2026", resumen: "Nuevos recorridos combinan catas, paisajes y gastronomía local.", contenido: "Las bodegas habilitan experiencias guiadas por viñedos y miradores con reserva anticipada." },
  { id: "wikipedia-casablanca", titulo: "Casablanca: Historia, geografía y tradiciones según Wikipedia", categoria: "Comunidad", imagen: "/images/hero.jpg", fecha: "5 dic 2026", resumen: "Conoce más sobre la comuna y ciudad chilena de la Región de Valparaíso fundada en 1753.", contenido: "Casablanca es una comuna y ciudad chilena situada en la Provincia de Valparaíso, dentro de la Región de Valparaíso. Es ampliamente reconocida por sus valles vitivinícolas, su rica historia colonial desde su fundación en 1753, y su ubicación privilegiada en la ruta entre Santiago y Valparaíso. Puedes leer más detalles en el artículo oficial de <a href=\"https://es.wikipedia.org/wiki/Casablanca_(Chile)\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"text-primary underline font-medium\">Wikipedia sobre Casablanca</a>." },
];

/** Distancia en km entre dos coordenadas (fórmula de haversine). */
export function distanciaKm(a: LatLng, b: LatLng): number {
  const r = (x: number) => (x * Math.PI) / 180;
  const q = Math.sin(r(b[0] - a[0]) / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(r(b[1] - a[1]) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(q));
}
