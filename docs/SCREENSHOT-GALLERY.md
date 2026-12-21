# Real screenshot gallery

The README gallery uses real TV captures for Home, the app dock, Continue Watching and the streaming picker. The phone remote view shows the live interface rendered in a phone-sized browser viewport.

## Gallery views

| View | What to show | Caption guidance |
| --- | --- | --- |
| Home | The full Home screen and favourite apps dock | Explain the layout visible in the capture. |
| Apps | The app dock or input selector | Describe the selected view and navigation focus. |
| Continue Watching | A progress row using non-private example titles | Mention that rows depend on configured integrations. |
| Where to watch | The provider picker for a public example title | Explain the available choices shown. |
| Phone remote | The live remote interface at phone width | Show controls with pairing details and private input hidden. |

## Review before publishing

Use an existing authorised capture method without changing TV settings. Avoid playback and protected video surfaces. If a display capture is unavailable, ask the owner to provide a photograph or enable an already authorised mirror. Do not install services or change the TV.

Keep originals outside the repository. Crop or fully obscure QR codes, pairing URLs, account details, private titles, network addresses, location and reflections. Strip metadata and inspect the final pixels at full size and at mobile and desktop thumbnail widths.

Place only reviewed images in `docs/screenshots/`. Use the verified Home image as the README hero and add smaller views with descriptive alt text and accurate captions. Include the model and firmware only when verified and approved for publication. Keep the setup prompt, risk notice and optional donation link intact.

Run `bash tests/check.sh` and check relative Markdown image links before submitting the gallery for review.

The included captures conceal the pairing QR and location. Continue Watching titles are concealed. No device model or firmware claim is made. The phone remote image excludes pairing details and active app information.
