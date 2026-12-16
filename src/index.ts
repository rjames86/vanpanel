import "./cards/header";
import "./cards/panel";
import "./cards/stat";
import "./cards/ring";
import "./cards/list";
import "./cards/toggle";
import "./cards/tank";
import "./cards/power-flow";
import "./cards/history";
import "./cards/banner";
import "./cards/tabs";
import { PREFIX } from "./name";
import { VERSION } from "./version";

export { VERSION };

console.info(
  "%c " + PREFIX.toUpperCase() + " %c v" + VERSION + " ",
  "color:#fff;background:#3b82f6;font-weight:700;border-radius:3px 0 0 3px",
  "color:#3b82f6;background:#e5e7eb;font-weight:700;border-radius:0 3px 3px 0",
);
