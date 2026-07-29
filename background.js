chrome.action.onClicked.addListener(async tab => {
  if (!tab.id) {
    return;
  }

  if (!tab.url?.startsWith("https://www.bilibili.com/")) {
    console.warn("请在 Bilibili 页面中使用该扩展");
    return;
  }

  try {
    await chrome.tabs.sendMessage(tab.id, {
      type: "TOGGLE_SUBTITLE_PANEL"
    });
  } catch (error) {
    console.error("无法打开字幕面板：", error);
  }
});