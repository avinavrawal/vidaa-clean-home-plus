# Risks — read this first

This project modifies software on your television. That carries real, permanent
risks. By using it you accept them. **No warranty is provided** (see LICENSE).

## You can brick your TV
The install replaces the launcher bundle. Models and firmware differ. If the
integration is wrong for your device, the TV can fail to boot its home screen.
Mitigations built in — but not guarantees:
- The swap script **fails closed** unless your stock bundle hash matches, so it
  won't overwrite a file it doesn't recognise.
- It backs up your stock launcher and offers a one-command **rollback**.
- It writes only to writable areas and never touches the recovery/boot chain.

Still: only proceed if you are comfortable recovering a TV over SSH, and start
from a device you can afford to experiment on.

## It may void your warranty
Gaining root and modifying system software typically voids the manufacturer
warranty and may breach the TV's terms of service.

## Legality is on you
- **Rooting / circumvention.** Obtaining root on a device may implicate
  anti-circumvention law in your country (e.g. DMCA §1201 in the US, equivalents
  in the EU and India). This project does not provide the exploit; what you do to
  gain access is your responsibility.
- **The streaming apps are not included and not endorsed.** Stremio, Nuvio,
  AIOStreams and similar tools can be used to access content you are not licensed
  to view. Only stream what you have the right to. This project is a home screen,
  not a content source, and takes no position of legitimising unlicensed streaming.

## Privacy
The control server and phone remote are meant for your **local network only**.
Don't expose their ports to the internet. See [PRIVACY.md](PRIVACY.md).

## No commercial use / no reselling
The code is noncommercial-licensed. Don't sell it, sell a product built from it,
or bundle it into a paid device/service without the copyright holders' permission.
Donations for your own time/hosting are fine; a price on the software is not.

## This is community software
It is not affiliated with, endorsed by, or supported by Hisense or VIDAA.
If it breaks, there is no vendor to call. Use at your own risk.
