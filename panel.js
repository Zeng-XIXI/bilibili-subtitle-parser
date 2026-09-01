(() => {
  if (window.__BILIBILI_SUBTITLE_PANEL_INSTALLED__) {
    return;
  }

  window.__BILIBILI_SUBTITLE_PANEL_INSTALLED__ = true;

  const PANEL_ID = "bilibili-subtitle-extension-panel";
  const OPEN_CLASS = "bilibili-subtitle-panel-open";

  let latestSubtitleText = "";
  let latestSubtitleUrl = "";

  function getPanel() {
    return document.getElementById(PANEL_ID);
  }

  function createPanel() {
    const existingPanel = getPanel();

    if (existingPanel) {
      return existingPanel;
    }

    const panel = document.createElement("aside");
    panel.id = PANEL_ID;

    panel.innerHTML = `
      <div class="bsp-header">
        <div class="bsp-title-wrapper">
          <div class="bsp-icon">字</div>

          <div>
            <div class="bsp-title">字幕提取器</div>
            <div class="bsp-subtitle">Bilibili Subtitle Extractor</div>
          </div>
        </div>

        <button
          type="button"
          class="bsp-close-button"
          aria-label="关闭字幕面板"
          title="关闭"
        >
          ×
        </button>
      </div>

      <div class="bsp-content">
        <div class="bsp-notice" data-status="waiting">
          <div class="bsp-notice-icon">💬</div>

          <div class="bsp-notice-content">
            <div class="bsp-notice-title">
              等待获取字幕
            </div>

            <div class="bsp-notice-description">
              请在视频播放器中点击字幕按钮，或切换一次字幕语言。
              捕获成功后，字幕文本会自动显示在下方。
            </div>
          </div>
        </div>

        <div class="bsp-toolbar">
          <span class="bsp-count">
            当前共 0 个字符
          </span>

          <div class="bsp-toolbar-buttons">
            <button
              type="button"
              class="bsp-action-button bsp-copy-button"
            >
              复制
            </button>

            <button
              type="button"
              class="bsp-action-button bsp-clear-button"
            >
              清空
            </button>
          </div>
        </div>

        <div class="bsp-prompt-section">
          <label
            class="bsp-field-label"
            for="bsp-summary-prompt"
          >
            总结提示词
          </label>

          <textarea
            id="bsp-summary-prompt"
            class="bsp-prompt-textarea"
            placeholder="正在从 prompt.txt 读取提示词……"
            spellcheck="false"
          ></textarea>
        </div>

        <div class="bsp-field-label bsp-subtitle-label">
          字幕内容
        </div>

        <textarea
          class="bsp-textarea"
          placeholder="字幕文本将在这里显示……"
          spellcheck="false"
        ></textarea>

        <div class="bsp-subtitle-actions">
          <button
            type="button"
            class="bsp-action-button bsp-subtitle-export-button"
          >
            导出字幕
          </button>

          <button
            type="button"
            class="bsp-action-button bsp-export-button"
          >
            导出全部
          </button>
        </div>

        <div class="bsp-request-info" hidden>
          <div class="bsp-request-label">
            字幕请求地址
          </div>

          <div class="bsp-request-url"></div>
        </div>

        <div class="bsp-footer">
          文本框右下角可以拖动调节高度
        </div>
      </div>
    `;

    document.documentElement.appendChild(panel);

    const closeButton = panel.querySelector(
      ".bsp-close-button"
    );

    const copyButton = panel.querySelector(
      ".bsp-copy-button"
    );

    const exportButton = panel.querySelector(
      ".bsp-export-button"
    );

    const subtitleExportButton = panel.querySelector(
      ".bsp-subtitle-export-button"
    );

    const clearButton = panel.querySelector(
      ".bsp-clear-button"
    );

    const promptTextarea = panel.querySelector(
      ".bsp-prompt-textarea"
    );

    const textarea = panel.querySelector(
      ".bsp-textarea"
    );

    closeButton.addEventListener("click", closePanel);

    copyButton.addEventListener("click", async () => {
      const text = textarea.value.trim();

      if (!text) {
        showTemporaryButtonText(
          copyButton,
          "暂无内容"
        );

        return;
      }

      try {
        await navigator.clipboard.writeText(text);

        showTemporaryButtonText(
          copyButton,
          "已复制"
        );
      } catch {
        textarea.focus();
        textarea.select();

        document.execCommand("copy");

        showTemporaryButtonText(
          copyButton,
          "已复制"
        );
      }
    });

    exportButton.addEventListener("click", () => {
      const subtitleText = textarea.value;

      if (!subtitleText.trim()) {
        showTemporaryButtonText(
          exportButton,
          "暂无字幕"
        );

        return;
      }

      const fullText = combinePromptAndSubtitle(
        promptTextarea.value,
        subtitleText
      );

      downloadTextFile(
        fullText,
        createExportFileName("B站字幕与提示词")
      );

      showTemporaryButtonText(
        exportButton,
        "已导出"
      );
    });

    subtitleExportButton.addEventListener("click", () => {
      const subtitleText = textarea.value;

      if (!subtitleText.trim()) {
        showTemporaryButtonText(
          subtitleExportButton,
          "暂无字幕"
        );

        return;
      }

      downloadTextFile(
        subtitleText,
        createExportFileName("B站字幕")
      );

      showTemporaryButtonText(
        subtitleExportButton,
        "已导出"
      );
    });

    clearButton.addEventListener("click", () => {
      latestSubtitleText = "";
      latestSubtitleUrl = "";

      updatePanelContent();
    });

    textarea.addEventListener("input", () => {
      latestSubtitleText = textarea.value;
      updateCharacterCount();
    });

    updatePanelContent();
    loadSummaryPrompt(promptTextarea);

    return panel;
  }

  async function loadSummaryPrompt(promptTextarea) {
    try {
      const promptUrl = chrome.runtime.getURL("prompt.txt");
      const response = await fetch(promptUrl, {
        cache: "no-store"
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const promptText = await response.text();

      promptTextarea.value = promptText
        .replace(/^\uFEFF/, "")
        .trim();
    } catch (error) {
      promptTextarea.placeholder =
        "无法读取 prompt.txt，你仍然可以在这里手动输入提示词。";

      console.error(
        "[B站字幕提取器] 提示词读取失败：",
        error
      );
    }
  }

  function combinePromptAndSubtitle(prompt, subtitle) {
    const sections = [];

    if (prompt.trim()) {
      sections.push(prompt.trim());
    }

    if (subtitle.trim()) {
      sections.push(subtitle);
    }

    return sections.join("\n\n");
  }

  function downloadTextFile(text, fileName) {
    const blob = new Blob(["\uFEFF", text], {
      type: "text/plain;charset=utf-8"
    });

    const downloadUrl = URL.createObjectURL(blob);
    const downloadLink = document.createElement("a");

    downloadLink.href = downloadUrl;
    downloadLink.download = fileName;
    downloadLink.hidden = true;

    document.documentElement.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(downloadUrl);
    }, 1000);
  }

  function createExportFileName(prefix) {
    const now = new Date();

    const date = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0")
    ].join("");

    const time = [
      String(now.getHours()).padStart(2, "0"),
      String(now.getMinutes()).padStart(2, "0"),
      String(now.getSeconds()).padStart(2, "0")
    ].join("");

    return `${prefix}_${date}_${time}.txt`;
  }

  function showTemporaryButtonText(button, text) {
    const originalText =
      button.dataset.originalText ||
      button.textContent;

    button.dataset.originalText = originalText;
    button.textContent = text;
    button.disabled = true;

    window.setTimeout(() => {
      button.textContent = originalText;
      button.disabled = false;
    }, 1200);
  }

  function updateCharacterCount() {
    const panel = getPanel();

    if (!panel) {
      return;
    }

    const textarea = panel.querySelector(
      ".bsp-textarea"
    );

    const countElement = panel.querySelector(
      ".bsp-count"
    );

    const text = textarea.value;

    const lineCount = text
      ? text.split(/\r?\n/).length
      : 0;

    countElement.textContent =
      `当前共 ${text.length} 个字符，${lineCount} 行`;
  }

  function updatePanelContent() {
    const panel = getPanel();

    if (!panel) {
      return;
    }

    const textarea = panel.querySelector(
      ".bsp-textarea"
    );

    const notice = panel.querySelector(
      ".bsp-notice"
    );

    const noticeTitle = panel.querySelector(
      ".bsp-notice-title"
    );

    const noticeDescription = panel.querySelector(
      ".bsp-notice-description"
    );

    const requestInfo = panel.querySelector(
      ".bsp-request-info"
    );

    const requestUrlElement = panel.querySelector(
      ".bsp-request-url"
    );

    textarea.value = latestSubtitleText;

    if (latestSubtitleText) {
      notice.dataset.status = "success";
      noticeTitle.textContent = "字幕获取成功";

      noticeDescription.textContent =
        "字幕已经自动填入下方文本框，你可以继续编辑、复制、导出或清空。";
    } else {
      notice.dataset.status = "waiting";
      noticeTitle.textContent = "等待获取字幕";

      noticeDescription.textContent =
        "请在视频播放器中点击字幕按钮，或切换一次字幕语言。捕获成功后，字幕文本会自动显示在下方。";
    }

    if (latestSubtitleUrl) {
      requestInfo.hidden = false;
      requestUrlElement.textContent =
        latestSubtitleUrl;
      requestUrlElement.title =
        latestSubtitleUrl;
    } else {
      requestInfo.hidden = true;
      requestUrlElement.textContent = "";
    }

    updateCharacterCount();
  }

  function openPanel() {
    const panel = createPanel();

    requestAnimationFrame(() => {
      panel.classList.add(OPEN_CLASS);
    });
  }

  function closePanel() {
    const panel = getPanel();

    if (!panel) {
      return;
    }

    panel.classList.remove(OPEN_CLASS);
  }

  function togglePanel() {
    const panel = createPanel();

    if (panel.classList.contains(OPEN_CLASS)) {
      closePanel();
    } else {
      openPanel();
    }
  }

  /*
   * 接收扩展图标点击消息
   */
  chrome.runtime.onMessage.addListener(message => {
    if (message?.type === "TOGGLE_SUBTITLE_PANEL") {
      togglePanel();
    }
  });

  /*
   * 接收 MAIN 环境 interceptor.js 发出的字幕事件
   */
  window.addEventListener(
    "bilibili-subtitle-captured",
    event => {
      const detail = event.detail;

      if (
        !detail ||
        typeof detail.text !== "string"
      ) {
        return;
      }

      latestSubtitleText = detail.text;
      latestSubtitleUrl =
        typeof detail.url === "string"
          ? detail.url
          : "";

      updatePanelContent();

      /*
       * 捕获字幕后自动展开面板。
       * 不需要自动打开时，可以删除这一行。
       */
      openPanel();
    }
  );
})();
