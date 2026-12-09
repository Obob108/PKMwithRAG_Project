// Icon pixel kiểu hệ điều hành thập niên 90, chủ đề biển (RFW 96). Mỗi icon là lưới 16×16 ký tự, mỗi ký tự một màu;
// vẽ thành <rect> với shape-rendering="crispEdges" nên phóng to vẫn sắc nét, không cần file ảnh.
import { memo } from "react";
import { useEffect, useRef, useState } from "react";
import { MASCOT, MASCOT_EAR_ROWS, PAL, PIXEL_ICONS } from "../lib/pixelIcons.ts";
import type { PixelName } from "../lib/pixelIcons.ts";

export type { PixelName };


/** Vẽ một icon pixel. `tailCols` > 0: các cột đầu (đuôi cá) tách thành nhóm riêng để CSS vẫy đuôi. */
export const PixelIcon = memo(function PixelIcon({ name, size = 32, tailCols = 0, className }: {
  name: PixelName; size?: number; tailCols?: number; className?: string;
}) {
  const grid = PIXEL_ICONS[name];
  const body: JSX.Element[] = [];
  const tail: JSX.Element[] = [];
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const fill = PAL[row[x]];
      if (!fill) continue;
      const r = <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={fill} />;
      (x < tailCols ? tail : body).push(r);
    }
  });
  return (
    <svg className={"px-icon" + (className ? " " + className : "")} viewBox="0 0 16 16" width={size} height={size}
         shapeRendering="crispEdges" aria-hidden="true">
      {tail.length > 0 && <g className="px-tail">{tail}</g>}
      {body}
    </svg>
  );
});

/** Vẽ lưới pixel bất kỳ; các hàng < splitRow tách thành nhóm `px-top` (vd. tai thỏ) để CSS cử động riêng. */
function PixelGrid({ grid, width, splitRow = 0 }: { grid: string[]; width: number; splitRow?: number }) {
  const top: JSX.Element[] = [];
  const rest: JSX.Element[] = [];
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const fill = PAL[row[x]];
      if (fill) (y < splitRow ? top : rest).push(<rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={fill} />);
    }
  });
  return (
    <svg className="px-icon" viewBox={`0 0 ${grid[0].length} ${grid.length}`} width={width}
         height={(width * grid.length) / grid[0].length} shapeRendering="crispEdges" aria-hidden="true">
      {top.length > 0 && <g className="px-top">{top}</g>}
      {rest}
    </svg>
  );
}

const CHEERS = ["Read. Feel. Write.!", "Viết một dòng thôi cũng được!", "Hôm nay đọc gì vậy?", "Ghi lại kẻo quên nè!", "Bấm vào chú cá để hỏi nhé!"];

/** Linh vật: chú thỏ biển luôn nhún nhảy tại chỗ. Bấm vào thì nhảy cao + nói một câu. */
export function Mascot({ size = 64, className, talk = true }: { size?: number; className?: string; talk?: boolean }) {
  const [say, setSay] = useState<string | null>(null);
  const [big, setBig] = useState(0);
  const n = useRef(0);
  useEffect(() => {
    if (!say) return;
    const id = window.setTimeout(() => setSay(null), 2600);
    return () => window.clearTimeout(id);
  }, [say]);
  const poke = () => {
    setBig((b) => b + 1);
    if (talk) setSay(CHEERS[n.current++ % CHEERS.length]);
  };
  return (
    <button type="button" className={"mascot" + (className ? " " + className : "")} onClick={poke}
            aria-label="Thỏ biển: bấm để chào" title="Bấm để chào thỏ biển">
      {say && <span className="mascot-say" role="status">{say}</span>}
      <span key={big} className={"mascot-hop" + (big ? " big" : "")}>
        <PixelGrid grid={MASCOT} width={size} splitRow={MASCOT_EAR_ROWS} />
      </span>
      <span className="mascot-shadow" aria-hidden="true" />
    </button>
  );
}
