/**
 * Dev-only stand-in for HA's `<ha-icon>` (which only exists inside Home Assistant). It draws a
 * small inline glyph for the icons the preview pages use, so tiles keep their real spacing;
 * the shapes are approximations, not the Material Design Icons artwork.
 */
const GLYPHS: Record<string, string> = {
  "mdi:flash": "M7,2V13H10V22L17,10H13L17,2H7Z",
  "mdi:power":
    "M16.56,5.44L15.11,6.89C16.84,7.94 18,9.83 18,12A6,6 0 0,1 12,18A6,6 0 0,1 6,12C6,9.83 7.16,7.94 8.88,6.88L7.44,5.44C5.36,6.88 4,9.28 4,12A8,8 0 0,0 12,20A8,8 0 0,0 20,12C20,9.28 18.64,6.88 16.56,5.44M13,3H11V13H13",
  "mdi:battery":
    "M16.67,4H15V2H9V4H7.33A1.33,1.33 0 0,0 6,5.33V20.67C6,21.4 6.6,22 7.33,22H16.67A1.33,1.33 0 0,0 18,20.67V5.33C18,4.6 17.4,4 16.67,4Z",
  "mdi:power-plug": "M16,7V3H14V7H10V3H8V7C7,7 6,8 6,9V14.5L9.5,18V21H14.5V18L18,14.5V9C18,8 17,7 16,7Z",
  "mdi:current-dc": "M2,9H22V11H2V9M2,13H6V15H2V13M10,13H14V15H10V13M18,13H22V15H18V13Z",
  "mdi:current-ac":
    "M2,13C3.5,8 6.5,8 8,11.5C9.5,15 11,16 12,16C13,16 14.5,15 16,11.5C17.5,8 20.5,8 22,13H20C19,10.5 18,10.5 17.5,12.2C16,16 14,18 12,18C10,18 8,16 6.5,12.2C6,10.5 5,10.5 4,13H2Z",
  "mdi:solar-panel":
    "M4,2H20L22,14H2L4,2M5.6,4L5.2,7H11V4H5.6M13,4V7H18.8L18.4,4H13M4.9,9L4.5,12H11V9H4.9M13,9V12H19.5L19.1,9H13M11,15H13V19H16V21H8V19H11V15Z",
};
const FALLBACK = "M12,4A8,8 0 1,0 12,20A8,8 0 1,0 12,4Z";

class DevHaIcon extends HTMLElement {
  private _icon = "";

  get icon(): string {
    return this._icon;
  }

  set icon(v: string) {
    this._icon = v;
    this.draw();
  }

  connectedCallback(): void {
    this.draw();
  }

  private draw(): void {
    const root = this.shadowRoot ?? this.attachShadow({ mode: "open" });
    const d = GLYPHS[this._icon] ?? FALLBACK;
    root.innerHTML = `<style>
      :host { display: inline-flex; width: var(--mdc-icon-size, 24px); height: var(--mdc-icon-size, 24px); vertical-align: middle; }
      svg { width: 100%; height: 100%; fill: currentColor; }
    </style><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"></path></svg>`;
  }
}

if (!customElements.get("ha-icon")) customElements.define("ha-icon", DevHaIcon);
