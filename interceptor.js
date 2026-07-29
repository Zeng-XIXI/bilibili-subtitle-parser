(() => {
  if (window.__BILIBILI_SUBTITLE_INTERCEPTOR_INSTALLED__) {
    return;
  }

  window.__BILIBILI_SUBTITLE_INTERCEPTOR_INSTALLED__ = true;

  function tryParseJson(text) {
    if (typeof text !== "string" || !text.trim()) {
      return null;
    }

    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  }

  function isSubtitleObject(data) {
    return (
      data &&
      typeof data === "object" &&
      Array.isArray(data.body) &&
      data.body.some(item => {
        return (
          item &&
          typeof item === "object" &&
          typeof item.content === "string"
        );
      })
    );
  }

  function extractSubtitle(data) {
    if (!isSubtitleObject(data)) {
      return "";
    }

    return data.body
      .map(item => item?.content)
      .filter(content => typeof content === "string")
      .map(content => content.trim())
      .filter(Boolean)
      .join("\n");
  }

  function publishSubtitle(data, requestUrl) {
    const text = extractSubtitle(data);

    if (!text) {
      return;
    }

    window.__BILIBILI_SUBTITLE_TEXT__ = text;
    window.__BILIBILI_SUBTITLE_DATA__ = data;

    window.dispatchEvent(
      new CustomEvent("bilibili-subtitle-captured", {
        detail: {
          text,
          url: requestUrl || "",
          capturedAt: Date.now()
        }
      })
    );

    console.log("[B站字幕提取器] 已捕获字幕：\n" + text);
  }

  /*
   * 拦截 fetch
   */
  const originalFetch = window.fetch;

  window.fetch = async function (...args) {
    const response = await originalFetch.apply(this, args);

    try {
      const request = args[0];

      const requestUrl =
        typeof request === "string"
          ? request
          : request instanceof Request
            ? request.url
            : "";

      const clonedResponse = response.clone();

      clonedResponse
        .text()
        .then(text => {
          const data = tryParseJson(text);

          if (data) {
            publishSubtitle(data, requestUrl);
          }
        })
        .catch(() => {
          // 忽略不可读取的响应。
        });
    } catch (error) {
      console.debug("[B站字幕提取器] fetch 解析失败：", error);
    }

    return response;
  };

  /*
   * 拦截 XMLHttpRequest
   */
  const originalOpen = XMLHttpRequest.prototype.open;
  const originalSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (
    method,
    url,
    ...rest
  ) {
    this.__subtitleRequestUrl = String(url || "");

    return originalOpen.call(
      this,
      method,
      url,
      ...rest
    );
  };

  XMLHttpRequest.prototype.send = function (...args) {
    this.addEventListener("load", function () {
      try {
        let data = null;

        if (
          this.responseType === "json" &&
          this.response &&
          typeof this.response === "object"
        ) {
          data = this.response;
        } else if (
          this.responseType === "" ||
          this.responseType === "text"
        ) {
          data = tryParseJson(this.responseText);
        }

        if (data) {
          publishSubtitle(
            data,
            this.__subtitleRequestUrl
          );
        }
      } catch (error) {
        console.debug(
          "[B站字幕提取器] XHR 解析失败：",
          error
        );
      }
    });

    return originalSend.apply(this, args);
  };

  console.log("[B站字幕提取器] 字幕拦截器已启动");
})();