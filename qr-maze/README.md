# QR Maze Studio

Enter a public web address and the page builds a movable 3D maze from its QR pattern. Viewed from above, the dark raised walls form the code. At maze level, those same modules become corridors and walls.

## Features

- The maze walls are the QR modules; there is no separate QR tile on the board.
- The QR is generated in the browser and is not sent to a QR service.
- Use Orbit, Above, or Inside the maze to inspect its two readings.
- Download a high-contrast QR PNG or copy the encoded link.

## Run locally

This page imports Three.js as an ES module. Run a local web server from the repository root, then open http://localhost:8000/qr-maze/:

    python -m http.server 8000

The project also works as a static GitHub Pages folder. It loads Three.js and QRCode.js from pinned CDN versions, so the browser needs internet access to load those libraries. The entered link itself stays in the browser.

## Libraries

- [Three.js](https://threejs.org/), including its OrbitControls addon.
- [QRCode.js](https://github.com/davidshimjs/qrcodejs), MIT licensed.
