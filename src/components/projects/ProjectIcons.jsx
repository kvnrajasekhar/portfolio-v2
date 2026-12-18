import {
  SiPython,
  SiFastapi,
  SiPostgresql,
  SiDocker,
  SiGooglegemini,
  SiReact,
  SiWhatsapp,
  SiExpo,
  SiTypescript,
  SiNestjs,
  SiMongodb,
  SiRedis,
  SiApachekafka,
  SiSocketdotio,
} from "react-icons/si";
import {
  LuCpu,
  LuShieldCheck,
  LuDatabase,
  LuFileText,
  LuMic,
  LuLayers,
  LuServer,
  LuSmartphone,
  LuActivity,
  LuCloud,
  LuNetwork,
} from "react-icons/lu";

const ICON_MAP = {
  python: SiPython,
  fastapi: SiFastapi,
  postgres: SiPostgresql,
  docker: SiDocker,
  aws: LuCloud,
  gemini: SiGooglegemini,
  react: SiReact,
  whatsapp: SiWhatsapp,
  expo: SiExpo,
  typescript: SiTypescript,
  nestjs: SiNestjs,
  mongodb: SiMongodb,
  redis: SiRedis,
  kafka: SiApachekafka,
  socketio: SiSocketdotio,
  cpu: LuCpu,
  shield: LuShieldCheck,
  database: LuDatabase,
  file: LuFileText,
  mic: LuMic,
  layers: LuLayers,
  server: LuServer,
  smartphone: LuSmartphone,
  activity: LuActivity,
  network: LuNetwork,
};

export function ProjectIcon({ name, color, size = 15 }) {
  const Icon = ICON_MAP[name] || LuLayers;
  return <Icon size={size} style={{ color, flexShrink: 0 }} aria-hidden="true" />;
}
