"""Vẽ icon PWA "Read. Feel. Write." (chủ đề biển, con cá pixel san hô của app) rồi xuất PNG.

Chạy lại khi muốn đổi icon (cần Python + Playwright: `pip install playwright && playwright install chromium`):
    python frontend/scripts/make_icons.py
Tạo ra:
    public/icon.svg                  favicon (cùng hình với icon-512)
    public/icons/icon-192.png        icon thường (góc bo, nền trong suốt ở góc)
    public/icons/icon-512.png
    public/icons/icon-maskable-512.png  kín nền, hình chính nằm trong vùng an toàn (vòng tròn 80%)
    public/icons/apple-touch-icon.png   180x180, kín nền (iOS tự bo góc)
Màu lấy theo giao diện sáng (styles.css, :root[data-theme="light"]) và bảng màu pixel (lib/pixelIcons.ts).
"""
from pathlib import Path

from playwright.sync_api import sync_playwright

PUBLIC = Path(__file__).resolve().parents[1] / "public"

# Con cá trong lib/pixelIcons.ts (lưới 16x16, chỉ dùng hàng 5..13 có hình)
FISH = [
    "......kkkk......",
    "kk...kOOOOkkk...",
    "kOk.kooooooooook",
    "kOOkoooooooowkok",
    "kOOkoooooooooook",
    "kOk.kooppppppook",
    "kk...kooooookk..",
    "......kOOk......",
    ".......kk.......",
]
PAL = {"k": "#24504c", "w": "#ffffff", "o": "#f2875c", "O": "#d96a43", "p": "#f8c3b0"}


def fish(x0: float, y0: float, px: float) -> str:
    rects = []
    for y, row in enumerate(FISH):
        for x, ch in enumerate(row):
            if ch in PAL:
                rects.append(f'<rect x="{x}" y="{y}" width="1.02" height="1.02" fill="{PAL[ch]}"/>')
    return (f'<g transform="translate({x0} {y0}) scale({px})" shape-rendering="crispEdges">'
            + "".join(rects) + "</g>")


def svg(kind: str) -> str:
    """kind: "any" (góc bo), "square" (kín nền, cá to: apple-touch-icon), "maskable" (kín nền, cá trong vùng an toàn)."""
    rounded = kind == "any"
    small = kind == "maskable"
    px = 16 if small else 22               # cỡ một "điểm ảnh" của con cá
    fw, fh = 16 * px, 9 * px
    fx, fy = (512 - fw) / 2, (250 if small else 232) - fh / 2
    clip = '<clipPath id="c"><rect width="512" height="512" rx="112"/></clipPath>' if rounded else ""
    g_open = '<g clip-path="url(#c)">' if rounded else "<g>"
    sand_y = 400 if small else 392
    bubbles = ([(352, 150, 13), (382, 112, 9), (366, 82, 6)] if small
               else [(420, 140, 16), (452, 92, 11), (432, 56, 7)])
    weed_l = 112 if small else 70
    weed_r = 398 if small else 446
    border = ('<rect x="6" y="6" width="500" height="500" rx="107" fill="none" stroke="#4a9790" stroke-width="12"/>'
              if rounded else "")
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<defs>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#e8f8f5"/><stop offset="0.55" stop-color="#c3eae4"/><stop offset="1" stop-color="#9cd8d1"/>
  </linearGradient>
  <linearGradient id="ray" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffffff" stop-opacity="0.55"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
  </linearGradient>
  {clip}
</defs>
{g_open}
  <rect width="512" height="512" fill="url(#sea)"/>
  <g fill="url(#ray)">
    <path d="M60 0 h70 L60 340 h-70 Z"/><path d="M230 0 h50 L190 320 h-50 Z"/><path d="M400 0 h60 L350 300 h-60 Z"/>
  </g>
  <path d="M0 {sand_y} Q130 {sand_y - 34} 260 {sand_y - 6} T512 {sand_y - 14} V512 H0 Z" fill="#f1e4bd"/>
  <path d="M0 {sand_y + 42} Q170 {sand_y + 18} 340 {sand_y + 38} T512 {sand_y + 30} V512 H0 Z" fill="#e6d4a3"/>
  <g fill="none" stroke="#6fbfa6" stroke-width="{11 if small else 14}" stroke-linecap="round">
    <path d="M{weed_l} {sand_y + 8} q-22 -40 0 -72 q22 -34 -4 -74"/>
    <path d="M{weed_l + 22} {sand_y + 6} q18 -30 -4 -56 q-18 -26 6 -54"/>
    <path d="M{weed_r} {sand_y + 2} q20 -36 0 -64 q-20 -30 4 -62"/>
  </g>
  <g fill="#ffffff" fill-opacity="0.55" stroke="#3f9a92" stroke-width="{4 if small else 5}">
    {"".join(f'<circle cx="{x}" cy="{y}" r="{r}"/>' for x, y, r in bubbles)}
  </g>
  {fish(fx, fy, px)}
</g>
{border}
</svg>"""


def main() -> None:
    (PUBLIC / "icons").mkdir(parents=True, exist_ok=True)
    (PUBLIC / "icon.svg").write_text(svg("any"), encoding="utf-8")
    jobs = [("any", 192, "icon-192.png"), ("any", 512, "icon-512.png"),
            ("maskable", 512, "icon-maskable-512.png"), ("square", 180, "apple-touch-icon.png")]
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for kind, size, name in jobs:
            page = browser.new_page(viewport={"width": size, "height": size}, device_scale_factor=1)
            body = svg(kind).replace('width="512" height="512"', f'width="{size}" height="{size}"', 1)
            page.set_content(f'<html><body style="margin:0;background:transparent">{body}</body></html>')
            page.screenshot(path=str(PUBLIC / "icons" / name), omit_background=True,
                            clip={"x": 0, "y": 0, "width": size, "height": size})
            page.close()
            print("wrote", name)
        browser.close()


if __name__ == "__main__":
    main()
