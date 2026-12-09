// Trang chủ Read. Feel. Write. (khi chưa mở tab nào): giống cửa sổ "Máy của tôi" — lối tắt dạng icon pixel, ghi chú gần đây
// dạng tệp, và "mẩu nhỏ hôm nay" trong khung viền nét đứt.
import { useMemo } from "react";
import { Icon } from "./Icons.tsx";
import { Mascot, PixelIcon } from "./PixelArt.tsx";
import type { PixelName } from "./PixelArt.tsx";
import type { Folder, LocalNote } from "../lib/types.ts";

interface Props {
  username: string;
  notes: LocalNote[];
  folders: Folder[];
  tagCount: number;
  theme: "dark" | "light";
  onNew: () => void;
  onSwitcher: () => void;
  onGraph: () => void;
  onUpload: () => void;
  onChat: () => void;
  onOpenKey: (key: string) => void;
}

const TIPS = [
  "Viết một ý nhỏ mỗi ngày, kho tri thức sẽ lớn lên từ những mẩu như thế.",
  "Không cần hoàn hảo: cứ ghi trước, sắp xếp sau.",
  "Mở Graph view xem hôm nay các ý tưởng của bạn đang nối với nhau ra sao.",
  "Một liên kết [[ ]] nhỏ hôm nay giúp bạn của tương lai tìm lại đường cũ.",
  "Duyệt gợi ý liên kết bằng ✓ / ✗ để graph chỉ giữ những gì có ý nghĩa với bạn.",
  "Bấm vào chú cá để hỏi: câu trả lời luôn kèm ghi chú nguồn.",
  "Thả một ghi chú cũ xuống nước, đọc lại xem. Biết đâu lại nảy ra ý mới.",
];

function greeting(h: number): string {
  if (h < 5) return "Khuya rồi";
  if (h < 11) return "Chào buổi sáng";
  if (h < 13) return "Chào buổi trưa";
  if (h < 18) return "Chào buổi chiều";
  return "Chào buổi tối";
}

function ago(ms: number, now: number): string {
  const m = Math.max(0, Math.round((now - ms) / 60000));
  if (m < 1) return "vừa xong";
  if (m < 60) return `${m} phút trước`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} ngày trước`;
  return new Date(ms).toLocaleDateString("vi-VN");
}

function snippet(md: string): string {
  return md.replace(/^#{1,6}\s+/gm, "").replace(/^\s*[-*+]\s+(\[[ xX]\]\s*)?/gm, "").replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, "$1").replace(/[*_`>#~]/g, "")
    .replace(/\s+/g, " ").trim().slice(0, 90);
}

export default function Home(p: Props) {
  const now = Date.now();
  const d = new Date(now);
  const dayIndex = Math.floor(now / 86400000);
  const tip = TIPS[dayIndex % TIPS.length];
  const recent = useMemo(
    () => p.notes.filter((n) => !n.deleted).sort((a, b) => b.updated_ms - a.updated_ms).slice(0, 6),
    [p.notes],
  );
  const folderName = useMemo(() => new Map(p.folders.map((f) => [f.id, f.name])), [p.folders]);
  const dateText = d.toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "long" });
  const shortcuts: { label: string; icon: PixelName; hint?: string; run: () => void }[] = [
    { label: "Ghi chú mới", icon: "newnote", hint: "Ctrl+N", run: p.onNew },
    { label: "Mở nhanh", icon: "search", hint: "Ctrl+O", run: p.onSwitcher },
    { label: "Graph view", icon: "graph", hint: "Ctrl+G", run: p.onGraph },
    { label: "Hỏi đáp", icon: "fish", run: p.onChat },
    { label: "Tải lên .md / .pdf", icon: "upload", run: p.onUpload },
  ];

  return (
    <div className="home">
      <div className="home-scroll">
        <div className="home-inner">
          <header className="home-hello">
            <Mascot size={70} />
            <div>
              <h1>{greeting(d.getHours())}, {p.username}</h1>
              <div className="home-date">{dateText.charAt(0).toUpperCase() + dateText.slice(1)} · Hôm nay bạn muốn ghi lại điều gì?</div>
              <div className="home-stats">
                <span><Icon name="leaf" size={14} /> {p.notes.length} ghi chú</span>
                <span><Icon name="folder" size={14} /> {p.folders.length} thư mục</span>
                <span><Icon name="tag" size={14} /> {p.tagCount} thẻ</span>
              </div>
            </div>
          </header>

          <section>
            <h2 className="home-h2">Lối tắt</h2>
            <div className="file-grid">
              {shortcuts.map((s) => (
                <button key={s.label} className="file-tile" onClick={s.run} title={s.hint ? `${s.label} (${s.hint})` : s.label}>
                  <PixelIcon name={s.icon} size={48} />
                  <span className="ft-name">{s.label}</span>
                  {s.hint && <kbd>{s.hint}</kbd>}
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className="home-h2">Ghi chú gần đây</h2>
            {recent.length === 0 && <div className="home-empty">Chưa có ghi chú nào. Bắt đầu bằng một dòng thôi cũng được.</div>}
            <div className="file-grid recent">
              {recent.map((n) => (
                <button key={n.key} className="file-tile" onClick={() => p.onOpenKey(n.key)} title={snippet(n.content) || n.title}>
                  <PixelIcon name={n.source === "pdf" ? "pdf" : "note"} size={48} />
                  <span className="ft-name">{n.title || "Chưa đặt tên"}</span>
                  <span className="ft-meta">
                    {n.folder_id != null && folderName.has(n.folder_id) ? `${folderName.get(n.folder_id)} · ` : ""}{ago(n.updated_ms, now)}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <aside className="home-note">
            <PixelIcon name="guide" size={44} />
            <div className="hn-text">
              <div className="muted small">Hôm nay dưới biển có…</div>
              <h2>Mẩu nhỏ hôm nay</h2>
              <p>{tip}</p>
            </div>
            <button onClick={p.onNew}>Ghi lại ngay</button>
          </aside>
        </div>
      </div>
    </div>
  );
}
