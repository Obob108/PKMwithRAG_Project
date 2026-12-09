// Hình trang trí nhỏ chủ đề biển cho thanh bên (RFW 96): rong biển + vỏ sò ở góc, cá pixel cho ô trống.
import { PixelIcon } from "./PixelArt.tsx";

/** Góc đáy biển nhỏ ở cuối thanh bên trái (chỉ để trang trí, không bắt chuột). */
export function PlantCorner() {
  return (
    <svg className="cozy-plant" viewBox="0 0 120 90" aria-hidden>
      <path d="M0 84 Q30 74 60 82 T120 78 V90 H0 Z" className="cz-sand" />
      <g className="cz-sway" style={{ transformOrigin: "22px 84px" }}>
        <path d="M22 84 q-10 -16 0 -30 q10 -14 -2 -30" className="cz-weed" />
        <path d="M30 84 q8 -12 -2 -24 q-8 -10 4 -22" className="cz-weed" />
      </g>
      <g className="cz-sway slow" style={{ transformOrigin: "100px 82px" }}>
        <path d="M100 82 q-8 -14 2 -26 q8 -12 -4 -24" className="cz-weed" />
      </g>
      <path d="M58 80 q10 -16 20 0 z" className="cz-shell" />
      <path d="M62 80 l6 -11 M68 80 v-12 M74 80 l-6 -11" className="cz-shell-line" />
      <circle cx="46" cy="40" r="3" className="cz-bubble" />
      <circle cx="52" cy="26" r="2" className="cz-bubble" />
    </svg>
  );
}

/** Ô trống dễ thương: chú cá nhỏ + lời nhắn. */
export function CozyEmpty({ text }: { text: string }) {
  return (
    <div className="cozy-empty">
      <span className="cz-fish"><PixelIcon name="fish" size={56} tailCols={4} /></span>
      <span>{text}</span>
    </div>
  );
}
