import { mountLineArtMWC4 } from "./widget.js";

const root = document.querySelector("#mwc4-lineart-root");

if (root) {
  mountLineArtMWC4(root).catch((error) => {
    console.error(error);
    root.innerHTML = `
      <div style="padding:24px;font-family:Nunito,sans-serif;color:#1a181c">
        <h1 style="margin:0 0 8px;font-size:20px">Load Error</h1>
        <p style="margin:0;max-width:34rem;line-height:1.5">
          The line-art Magic Wheelchair scene could not start. Check the browser console for details.
        </p>
      </div>
    `;
  });
}
