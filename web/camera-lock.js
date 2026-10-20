// "Camera off" is a promise to the parent, so the page never hands out a camera, whatever the call
// UI asks for. The embed has no setting that locks the camera (camera-on-start only picks how the call
// starts), so the lock lives here, and it loads before the embed so the embed only ever sees this version.
(() => {
  const media = navigator.mediaDevices;
  if (!media) return;

  const getUserMedia = media.getUserMedia.bind(media);
  media.getUserMedia = (constraints = {}) => {
    if (!constraints.audio) return Promise.reject(new DOMException("The camera is off for Paws.", "NotAllowedError"));
    return getUserMedia({ ...constraints, video: false });
  };

  // No cameras listed means no camera picker either.
  const enumerateDevices = media.enumerateDevices.bind(media);
  media.enumerateDevices = async () => (await enumerateDevices()).filter((d) => d.kind !== "videoinput");

  // And no button that looks like it could turn one on.
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`button[aria-label="Enable camera"], button[aria-label="Turn camera on"],
    button[aria-label="Turn camera off"], [aria-label="Select camera"] { display: none !important; }`);
  customElements.whenDefined("tavus-embed").then(() => {
    const root = document.querySelector("tavus-embed")?.shadowRoot;
    if (root) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  });
})();
