import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CC_SWITCH_PROXY_URL =
  process.env.CC_SWITCH_PROXY_URL ?? "http://127.0.0.1:15721";
const CC_SWITCH_MODEL =
  process.env.CC_SWITCH_MODEL?.trim() ||
  process.env.OPENAI_MODEL?.trim() ||
  "gpt-5.4";
const REQUEST_TIMEOUT_MS = Number(process.env.CC_SWITCH_TIMEOUT_MS ?? "45000");

type ContinueRequest = {
  title?: string;
  content?: string;
};

function buildPrompt(title: string, content: string) {
  return [
    "你是一个专业的中文写作助手。",
    "请基于用户已有内容继续写，不要解释你的思路。",
    "要求：",
    "- 直接输出可接在正文后的续写内容",
    "- 延续现有语气和表达密度",
    "- 不要重复用户已经写过的句子",
    "- 不要添加标题、列表或额外说明",
    "- 控制在 120 到 220 字",
    "",
    `标题：${title || "未命名文档"}`,
    "",
    "当前正文：",
    content || "（空）",
  ].join("\n");
}

async function readErrorMessage(response: Response) {
  const fallbackMessage = `CC Switch 代理请求失败（${response.status}）`;

  try {
    const payload = (await response.json()) as {
      error?: { message?: string };
      message?: string;
    };

    return payload.error?.message || payload.message || fallbackMessage;
  } catch {
    try {
      const text = await response.text();
      return text || fallbackMessage;
    } catch {
      return fallbackMessage;
    }
  }
}

function extractTextFromChatFrame(frame: string) {
  const dataLines = frame
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trim())
    .filter(Boolean);

  if (dataLines.length === 0) {
    return "";
  }

  const payload = dataLines.join("\n");
  if (payload === "[DONE]") {
    return "";
  }

  try {
    const event = JSON.parse(payload) as {
      choices?: Array<{
        delta?: { content?: string | Array<{ text?: string }> };
        message?: { content?: string };
      }>;
    };

    const choice = event.choices?.[0];
    const content = choice?.delta?.content ?? choice?.message?.content ?? "";

    if (typeof content === "string") {
      return content;
    }

    if (Array.isArray(content)) {
      return content
        .map((item) => item.text ?? "")
        .join("");
    }

    return "";
  } catch {
    return "";
  }
}

export async function POST(request: Request) {
  let payload: ContinueRequest;

  try {
    payload = (await request.json()) as ContinueRequest;
  } catch {
    return NextResponse.json(
      { error: "请求体不是合法 JSON。" },
      { status: 400 }
    );
  }

  const title = payload.title?.trim() ?? "";
  const content = payload.content?.trim() ?? "";

  if (!content) {
    return NextResponse.json(
      { error: "请先输入一些正文，再继续生成。" },
      { status: 400 }
    );
  }

  const upstreamAbortController = new AbortController();
  const timeoutId = setTimeout(() => {
    upstreamAbortController.abort("timeout");
  }, REQUEST_TIMEOUT_MS);

  const abortUpstream = () => {
    if (!upstreamAbortController.signal.aborted) {
      upstreamAbortController.abort("client-aborted");
    }
  };

  request.signal.addEventListener("abort", abortUpstream);

  try {
    const upstreamResponse = await fetch(
      `${CC_SWITCH_PROXY_URL}/v1/chat/completions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...(CC_SWITCH_MODEL ? { model: CC_SWITCH_MODEL } : {}),
          stream: true,
          messages: [
            {
              role: "system",
              content:
                "你是专业中文写作助手。只输出续写后的正文内容，不要解释。",
            },
            {
              role: "user",
              content: buildPrompt(title, content),
            },
          ],
        }),
        signal: upstreamAbortController.signal,
        cache: "no-store",
      }
    );

    if (!upstreamResponse.ok) {
      const errorMessage = await readErrorMessage(upstreamResponse);
      return NextResponse.json(
        { error: errorMessage },
        { status: upstreamResponse.status }
      );
    }

    if (!upstreamResponse.body) {
      return NextResponse.json(
        { error: "CC Switch 没有返回可读取的数据流。" },
        { status: 502 }
      );
    }

    const reader = upstreamResponse.body.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let buffer = "";

        try {
          while (true) {
            const { done, value } = await reader.read();

            if (done) {
              break;
            }

            buffer += decoder.decode(value, { stream: true });
            const frames = buffer.split(/\r?\n\r?\n/g);
            buffer = frames.pop() ?? "";

            for (const frame of frames) {
              const chunk = extractTextFromChatFrame(frame);
              if (chunk) {
                controller.enqueue(encoder.encode(chunk));
              }
            }
          }

          const tailChunk = extractTextFromChatFrame(buffer);
          if (tailChunk) {
            controller.enqueue(encoder.encode(tailChunk));
          }

          controller.close();
        } catch (error) {
          controller.error(error);
        } finally {
          clearTimeout(timeoutId);
          request.signal.removeEventListener("abort", abortUpstream);
          reader.releaseLock();
        }
      },
      cancel() {
        abortUpstream();
        clearTimeout(timeoutId);
        request.signal.removeEventListener("abort", abortUpstream);
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    clearTimeout(timeoutId);
    request.signal.removeEventListener("abort", abortUpstream);

    const message =
      error instanceof Error && error.name === "AbortError"
        ? "CC Switch 请求超时或已取消。"
        : "连接 CC Switch 代理失败，请检查本机代理和 provider 状态。";

    return NextResponse.json({ error: message }, { status: 503 });
  }
}
