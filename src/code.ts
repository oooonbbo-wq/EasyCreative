/// <reference types="@figma/plugin-typings" />

// ── 메시지 타입 정의 ─────────────────────────────────────────────────────────

type PluginToUI =
  | { type: "FIGMA_CONTEXT"; payload: FigmaContext }
  | { type: "INSERT_SUCCESS"; payload: { frameName: string } }
  | { type: "INSERT_ERROR"; payload: { message: string } };

type UIToPlugin =
  | { type: "INSERT_CONTENT"; payload: InsertPayload }
  | { type: "CLOSE" };

interface FigmaContext {
  pageName: string;
  selectedFrames: { id: string; name: string; width: number; height: number }[];
}

interface InsertPayload {
  keyword: string;
  platform: "INSTAGRAM" | "YOUTUBE";
  titles: string[];   // AI 생성 제목 목록 (최대 10개)
  script: string;     // 30초 쇼츠 구성안
}

// ── 초기화 ───────────────────────────────────────────────────────────────────

figma.showUI(__html__, { width: 420, height: 680, title: "EasyCreative" });

sendFigmaContext();

// 선택 변경 시 컨텍스트 업데이트 (선택 프레임 정보를 UI에 실시간 전달)
figma.on("selectionchange", sendFigmaContext);

// ── UI → 플러그인 메시지 처리 ────────────────────────────────────────────────

figma.ui.onmessage = async (msg: UIToPlugin) => {
  switch (msg.type) {
    case "INSERT_CONTENT":
      await handleInsertContent(msg.payload);
      break;

    case "CLOSE":
      figma.closePlugin();
      break;
  }
};

// ── 핸들러 ───────────────────────────────────────────────────────────────────

function sendFigmaContext() {
  const selection = figma.currentPage.selection;
  const ctx: FigmaContext = {
    pageName: figma.currentPage.name,
    selectedFrames: selection
      .filter((n): n is FrameNode => n.type === "FRAME")
      .map((n) => ({ id: n.id, name: n.name, width: n.width, height: n.height })),
  };
  postToUI({ type: "FIGMA_CONTEXT", payload: ctx });
}

async function handleInsertContent(payload: InsertPayload) {
  try {
    await figma.loadFontAsync({ family: "Inter", style: "Regular" });
    await figma.loadFontAsync({ family: "Inter", style: "Bold" });

    const frame = buildContentFrame(payload);
    figma.currentPage.appendChild(frame);
    figma.viewport.scrollAndZoomIntoView([frame]);

    postToUI({ type: "INSERT_SUCCESS", payload: { frameName: frame.name } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "알 수 없는 오류";
    postToUI({ type: "INSERT_ERROR", payload: { message } });
  }
}

// ── 캔버스 프레임 생성 ───────────────────────────────────────────────────────

function buildContentFrame(payload: InsertPayload): FrameNode {
  const { keyword, platform, titles, script } = payload;

  const PADDING = 24;
  const WIDTH = 640;
  const LINE_HEIGHT_TITLE = 32;
  const LINE_HEIGHT_SCRIPT = 20;

  const frame = figma.createFrame();
  frame.name = `EasyCreative / ${platform} / ${keyword}`;
  frame.fills = [{ type: "SOLID", color: { r: 0.98, g: 0.98, b: 1 } }];
  frame.cornerRadius = 12;

  let y = PADDING;

  // 플랫폼 배지
  const badge = makeText(`${platform}`, 11, { family: "Inter", style: "Bold" });
  badge.fills = [{ type: "SOLID", color: platformColor(platform) }];
  badge.x = PADDING;
  badge.y = y;
  frame.appendChild(badge);
  y += 24;

  // 키워드 헤더
  const header = makeText(`# ${keyword}`, 22, { family: "Inter", style: "Bold" });
  header.x = PADDING;
  header.y = y;
  frame.appendChild(header);
  y += 36;

  // 구분선
  y += 8;
  const divider = figma.createRectangle();
  divider.resize(WIDTH - PADDING * 2, 1);
  divider.x = PADDING;
  divider.y = y;
  divider.fills = [{ type: "SOLID", color: { r: 0.88, g: 0.88, b: 0.92 } }];
  frame.appendChild(divider);
  y += 16;

  // AI 생성 제목 목록 (최대 10개)
  const sectionLabel = makeText("AI 추천 제목", 12, { family: "Inter", style: "Bold" });
  sectionLabel.fills = [{ type: "SOLID", color: { r: 0.5, g: 0.5, b: 0.6 } }];
  sectionLabel.x = PADDING;
  sectionLabel.y = y;
  frame.appendChild(sectionLabel);
  y += 20;

  titles.slice(0, 10).forEach((title, i) => {
    const t = makeText(`${i + 1}. ${title}`, 14, { family: "Inter", style: "Regular" });
    t.x = PADDING;
    t.y = y;
    t.resize(WIDTH - PADDING * 2, t.height);
    t.textAutoResize = "HEIGHT";
    frame.appendChild(t);
    y += LINE_HEIGHT_TITLE;
  });

  y += 8;

  // 구성안
  if (script) {
    const scriptLabel = makeText("30초 쇼츠 구성안", 12, { family: "Inter", style: "Bold" });
    scriptLabel.fills = [{ type: "SOLID", color: { r: 0.5, g: 0.5, b: 0.6 } }];
    scriptLabel.x = PADDING;
    scriptLabel.y = y;
    frame.appendChild(scriptLabel);
    y += 20;

    const scriptText = makeText(script, 13, { family: "Inter", style: "Regular" });
    scriptText.x = PADDING;
    scriptText.y = y;
    scriptText.resize(WIDTH - PADDING * 2, scriptText.height);
    scriptText.textAutoResize = "HEIGHT";
    frame.appendChild(scriptText);
    y += scriptText.height + LINE_HEIGHT_SCRIPT;
  }

  frame.resize(WIDTH, y + PADDING);
  return frame;
}

// ── 유틸 ─────────────────────────────────────────────────────────────────────

function makeText(
  content: string,
  fontSize: number,
  fontName: FontName
): TextNode {
  const node = figma.createText();
  node.fontName = fontName;
  node.fontSize = fontSize;
  node.characters = content;
  return node;
}

function platformColor(platform: "INSTAGRAM" | "YOUTUBE"): RGB {
  return platform === "INSTAGRAM"
    ? { r: 0.83, g: 0.22, b: 0.55 }   // 인스타 핑크
    : { r: 1, g: 0.17, b: 0.17 };      // 유튜브 레드
}

function postToUI(msg: PluginToUI) {
  figma.ui.postMessage(msg);
}
